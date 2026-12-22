/**
 * Design Studio — Traditional & Modern Wedding Decorative Vector Ornaments
 *
 * Reuses existing `wedding-traditional` assets from `vector-library.ts` first,
 * and provides original, sanitized, lightweight SVG vector motifs for:
 * - Hindu Traditional (Ganesha, Lotus, Mango Leaf Toran, Marigold Garland, Peacock, Mandap)
 * - Muslim Nikah (Crescent & Lantern, Arabesque Arch, Islamic Geometric Star)
 * - Bengali Traditional (Alpana Corner, Topor & Mukut)
 * - Floral & Botanical (Rose Corner, Eucalyptus Branch, Lavender Sprig, Tropical Leaf)
 * - Royal & Modern (Art Deco Corner, Ornate Divider)
 *
 * Zero external URLs; all SVGs are sanitized and encoded as local data URLs.
 */

import type { DesignAsset, ImageDesignElement } from "../../../types/design-studio.ts";
import {
  VECTOR_ELEMENTS_LIBRARY,
  renderVectorSvg,
  sanitizeSvgMarkup,
  svgToDataUrl,
  type VectorElementDefinition,
} from "../vector-library.ts";
import { CUSTOM_WEDDING_VECTORS } from "../decorative-assets/legacy-wedding-vectors.ts";

export { CUSTOM_WEDDING_VECTORS };

export type WeddingOrnamentId = string;

function findVectorDefinition(ornamentId: WeddingOrnamentId): VectorElementDefinition {
  if (CUSTOM_WEDDING_VECTORS[ornamentId]) {
    return CUSTOM_WEDDING_VECTORS[ornamentId];
  }
  const existing = VECTOR_ELEMENTS_LIBRARY.find((item) => item.id === ornamentId);
  if (existing) return existing;
  return CUSTOM_WEDDING_VECTORS["orn-ornate-divider"];
}

export interface PlaceOrnamentOptions {
  id: string;
  name: string;
  ornamentId: WeddingOrnamentId;
  primaryColor: string;
  secondaryColor: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  opacity?: number;
  flipX?: boolean;
  flipY?: boolean;
  rotation?: number;
  decorationRole?: ImageDesignElement["decorationRole"];
  decorationZone?: ImageDesignElement["decorationZone"];
  elementSource?: ImageDesignElement["elementSource"];
}

/**
 * Generates an inline sanitized SVG asset and matching ImageDesignElement
 * so ornaments remain 100% client-side, scalable, and independently editable.
 */
export function createWeddingOrnament(
  assets: Record<string, DesignAsset>,
  opts: PlaceOrnamentOptions
): ImageDesignElement {
  const def = findVectorDefinition(opts.ornamentId);
  const svgMarkup = sanitizeSvgMarkup(
    renderVectorSvg(def, opts.primaryColor, opts.secondaryColor)
  );
  const assetId = `asset-${opts.ornamentId}-${opts.primaryColor.replace("#", "")}-${opts.secondaryColor.replace("#", "")}`;

  if (!assets[assetId]) {
    assets[assetId] = {
      id: assetId,
      name: def.name,
      type: "svg",
      mimeType: "image/svg+xml",
      url: svgToDataUrl(svgMarkup),
      width: def.width,
      height: def.height,
    };
  }

  return {
    id: opts.id,
    name: opts.name,
    type: "image",
    assetId,
    fit: "contain",
    opacity: opts.opacity ?? 1,
    locked: false,
    visible: true,
    zIndex: opts.zIndex,
    flipX: opts.flipX,
    flipY: opts.flipY,
    decorationRole: opts.decorationRole ?? "vector-element",
    decorationZone: opts.decorationZone,
    elementSource: opts.elementSource ?? "template",
    transform: {
      x: opts.x,
      y: opts.y,
      width: opts.width,
      height: opts.height,
      rotation: opts.rotation ?? 0,
      scaleX: 1,
      scaleY: 1,
    },
  };
}

/**
 * Places 4 symmetrical mirrored corner ornaments on a 360×504 canonical canvas.
 */
export function makeWeddingCornerSet(
  assets: Record<string, DesignAsset>,
  opts: {
    idPrefix: string;
    ornamentId: string;
    primaryColor: string;
    secondaryColor: string;
    inset?: number;
    size?: number;
    zIndexStart?: number;
    opacity?: number;
  }
): ImageDesignElement[] {
  const inset = opts.inset ?? 18;
  const size = opts.size ?? 44;
  const z0 = opts.zIndexStart ?? 3;
  const corners = [
    { key: "tl", x: inset, y: inset, flipX: false, flipY: false },
    { key: "tr", x: 360 - inset - size, y: inset, flipX: true, flipY: false },
    { key: "bl", x: inset, y: 504 - inset - size, flipX: false, flipY: true },
    { key: "br", x: 360 - inset - size, y: 504 - inset - size, flipX: true, flipY: true },
  ];

  return corners.map((c, idx) =>
    createWeddingOrnament(assets, {
      id: `${opts.idPrefix}-${c.key}`,
      name: `Corner Ornament (${c.key.toUpperCase()})`,
      ornamentId: opts.ornamentId,
      primaryColor: opts.primaryColor,
      secondaryColor: opts.secondaryColor,
      x: c.x,
      y: c.y,
      width: size,
      height: size,
      zIndex: z0 + idx,
      opacity: opts.opacity,
      flipX: c.flipX,
      flipY: c.flipY,
      decorationRole: "corner-ornament",
      decorationZone: "corner",
      elementSource: "template",
    })
  );
}
