/**
 * Bulk ID Card Maker — Personalized Print Sheet Preview Renderer
 *
 * Renders a single `BulkPrintSheet` at bounded screen DPI using:
 * - Lazy per-record `materializeCardDocument()`
 * - Existing `renderPageToCanvas()` from `raster-adapter.ts`
 * - Existing `drawCanvasCutGuides()` from `sheet-compiler.ts`
 * - Record-specific LRU canvas cache (never keyed by DesignPage ID alone)
 */

import type { DesignAsset, DesignDocument } from "../../types/design-studio";
import type { PlacedCardPosition } from "../../types/design-print-sheet";
import type {
  BulkDataset,
  BulkPrintConfig,
  BulkPrintLayoutResult,
  BulkPrintSheet,
  BulkRecord,
  BulkRecordOverride,
  FieldBindingMap,
  PhotoAssetEntry,
  PhotoMatchAssignment,
} from "../../types/bulk-id-card";
import { mmToPixels } from "../../constants/design-dimensions.ts";
import { materializeCardDocument } from "./binding-engine.ts";
import { releaseCanvasBuffer } from "../utils/memory.ts";

/**
 * Generates a deterministic cache key that uniquely identifies a personalized
 * card render for a specific record, page, master revision, bindings, overrides,
 * photograph asset, and DPI.
 */
export function buildBulkRenderCacheKey(params: {
  recordId: string;
  designPageId: string;
  masterUpdatedAt: string;
  bindingsSignature: string;
  override?: BulkRecordOverride;
  effectivePhotoId?: string | null;
  photoSizeBytes?: number;
  dpi: number;
}): string {
  return JSON.stringify([
    params.recordId,
    params.designPageId,
    params.masterUpdatedAt,
    params.bindingsSignature,
    params.override || null,
    params.effectivePhotoId || null,
    params.photoSizeBytes || 0,
    params.dpi,
  ]);
}

/**
 * Bounded LRU cache for rendered personalized card canvases.
 * Releases GPU/bitmap memory via `releaseCanvasBuffer` upon eviction or disposal.
 */
export class BulkCardCanvasCache {
  private map = new Map<string, HTMLCanvasElement>();
  private maxEntries: number;

  constructor(maxEntries: number = 40) {
    this.maxEntries = Math.max(4, maxEntries);
  }

  public get(key: string): HTMLCanvasElement | undefined {
    const hit = this.map.get(key);
    if (hit) {
      // Refresh LRU order
      this.map.delete(key);
      this.map.set(key, hit);
    }
    return hit;
  }

  public set(key: string, canvas: HTMLCanvasElement): void {
    if (this.map.has(key)) {
      const old = this.map.get(key)!;
      if (old !== canvas) releaseCanvasBuffer(old);
      this.map.delete(key);
    } else if (this.map.size >= this.maxEntries) {
      const oldestKey = this.map.keys().next().value;
      if (oldestKey !== undefined) {
        const oldestCanvas = this.map.get(oldestKey);
        if (oldestCanvas) releaseCanvasBuffer(oldestCanvas);
        this.map.delete(oldestKey);
      }
    }
    this.map.set(key, canvas);
  }

  public get size(): number {
    return this.map.size;
  }

  public clear(): void {
    this.map.forEach((canvas) => releaseCanvasBuffer(canvas));
    this.map.clear();
  }
}

export interface RenderBulkSheetInput {
  masterDoc: DesignDocument;
  dataset: BulkDataset;
  bindings: FieldBindingMap;
  photos: Record<string, PhotoAssetEntry>;
  photoAssignments: Record<string, PhotoMatchAssignment>;
  recordOverrides: Record<string, BulkRecordOverride>;
  layout: BulkPrintLayoutResult;
  sheet: BulkPrintSheet;
  config: BulkPrintConfig;
  cache: BulkCardCanvasCache;
  signal?: AbortSignal;
}

/**
 * Renders a single BulkPrintSheet onto an HTMLCanvasElement for live preview.
 */
export async function renderBulkSheetToCanvas(
  input: RenderBulkSheetInput
): Promise<HTMLCanvasElement> {
  const {
    masterDoc,
    dataset,
    bindings,
    photos,
    photoAssignments,
    recordOverrides,
    layout,
    sheet,
    config,
    cache,
    signal,
  } = input;

  if (typeof window === "undefined") {
    throw new Error("Sheet canvas rendering requires a browser environment.");
  }

  const [{ renderBulkCardPageToCanvas }, { drawCanvasCutGuides }] = await Promise.all([
    import("./bulk-card-renderer.ts"),
    import("../design-studio/print-sheet/sheet-compiler.ts"),
  ]);

  const dpi = Math.max(72, Math.min(300, config.previewDpi || 144));
  const scale = dpi / 72;

  const paperWidthPx = mmToPixels(layout.paperWidthMm, dpi);
  const paperHeightPx = mmToPixels(layout.paperHeightMm, dpi);

  const sheetCanvas = window.document.createElement("canvas");
  sheetCanvas.width = paperWidthPx;
  sheetCanvas.height = paperHeightPx;

  const ctx = sheetCanvas.getContext("2d");
  if (!ctx) {
    throw new Error("Unable to obtain 2D context for bulk print sheet preview.");
  }

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, paperWidthPx, paperHeightPx);

  const recordMap = new Map<string, BulkRecord>(
    dataset.records.map((r) => [r.id, r])
  );
  const bindingsSignature = JSON.stringify(bindings);

  for (const placement of sheet.placements) {
    if (signal?.aborted) {
      releaseCanvasBuffer(sheetCanvas);
      throw new Error("Sheet preview rendering cancelled.");
    }

    const record = recordMap.get(placement.recordId);
    if (!record) continue;

    const override = recordOverrides[record.id];
    const effectivePhotoId =
      override?.photoAssetIdOverride !== undefined
        ? override.photoAssetIdOverride
        : photoAssignments[record.id]?.photoAssetId;
    const photoEntry = effectivePhotoId ? photos[effectivePhotoId] : undefined;

    const cacheKey = buildBulkRenderCacheKey({
      recordId: record.id,
      designPageId: placement.designPageId,
      masterUpdatedAt: masterDoc.metadata.updatedAt,
      bindingsSignature,
      override,
      effectivePhotoId,
      photoSizeBytes: photoEntry?.sizeBytes,
      dpi,
    });

    let cardCanvas = cache.get(cacheKey);
    if (!cardCanvas) {
      const resolvedAssets: Record<string, DesignAsset> = {};
      if (photoEntry) {
        resolvedAssets[photoEntry.id] = {
          id: photoEntry.id,
          name: photoEntry.fileName,
          type: "image",
          mimeType: photoEntry.mimeType,
          url: photoEntry.objectUrl,
          width: photoEntry.width,
          height: photoEntry.height,
          sizeBytes: photoEntry.sizeBytes,
        };
      }

      const personalizedDoc = materializeCardDocument(
        masterDoc,
        record,
        bindings,
        override,
        resolvedAssets,
        photoEntry?.id || null
      );

      const targetPage =
        personalizedDoc.pages.find((p) => p.id === placement.designPageId) ||
        personalizedDoc.pages[0];

      if (targetPage) {
        cardCanvas = await renderBulkCardPageToCanvas(personalizedDoc, targetPage, dpi);
        cache.set(cacheKey, cardCanvas);
      }
    }

    if (!cardCanvas) continue;

    const x = placement.xPt * scale;
    const y = placement.yPt * scale;
    const w = placement.widthPt * scale;
    const h = placement.heightPt * scale;

    ctx.save();
    if (placement.isRotated) {
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate((90 * Math.PI) / 180);
      ctx.drawImage(cardCanvas, -h / 2, -w / 2, h, w);
    } else {
      ctx.drawImage(cardCanvas, x, y, w, h);
    }
    ctx.restore();

    // Reuse existing cut guide drawer
    const posShim: PlacedCardPosition = {
      row: placement.row,
      col: placement.col,
      sheetIndex: placement.sheetIndex,
      xMm: placement.xMm,
      yMm: placement.yMm,
      widthMm: placement.widthMm,
      heightMm: placement.heightMm,
      xPt: placement.xPt,
      yPt: placement.yPt,
      widthPt: placement.widthPt,
      heightPt: placement.heightPt,
      isRotated: placement.isRotated,
      designPageId: placement.designPageId,
    };
    drawCanvasCutGuides(ctx, posShim, scale, config.cutGuides);
  }

  return sheetCanvas;
}
