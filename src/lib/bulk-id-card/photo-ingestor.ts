/**
 * Bulk ID Card Maker — Client-Side Photograph Ingestion & Secure ZIP Extractor
 *
 * Supports:
 * - Multiple image file selection / drag-and-drop
 * - Folder selection (webkitdirectory) with relative path preservation
 * - STORE & DEFLATE ZIP archives via lazy-loaded `fflate` (0.8.4)
 * - Magic-byte validation for JPEG, PNG, and WebP (rejects SVG, scripts, executables)
 * - EXIF-corrected decoding via `decodeImage` + lightweight 160px thumbnails
 * - Bounded concurrency, AbortSignal cancellation, and scoped ObjectURL cleanup
 */

import type {
  PhotoAssetEntry,
  PhotoIngestLimits,
  PhotoIngestReport,
  PhotoIngestSkippedFile,
} from "../../types/bulk-id-card";
import {
  createTrackedObjectURL,
  releaseCanvasBuffer,
  revokeObjectUrlSafely,
} from "../utils/memory.ts";

export const DEFAULT_PHOTO_INGEST_LIMITS: PhotoIngestLimits = {
  maxFiles: 5000,
  maxZipArchiveBytes: 150 * 1024 * 1024, // 150 MB
  maxZipExpandedBytes: 300 * 1024 * 1024, // 300 MB
  maxSingleFileBytes: 25 * 1024 * 1024, // 25 MB
  maxImageDimensionPx: 10000,
};

const THUMBNAIL_MAX_PX = 160;
const DECODE_CONCURRENCY = 4;

export type SupportedPhotoMime = "image/jpeg" | "image/png" | "image/webp";

export interface RawPhotoCandidate {
  fileName: string;
  relativePath?: string;
  blob: Blob;
  sourceKind: "file" | "folder" | "zip";
}

export interface PhotoIngestProgress {
  processed: number;
  total: number;
  validCount: number;
}

/**
 * Normalizes a filename (strips extension, NFC Unicode, trims).
 */
export function normalizeBaseFilename(fileName: string): string {
  const base = (fileName || "").trim().replace(/\.[^/.]+$/, "");
  return base.normalize("NFC").trim().toLowerCase();
}

/**
 * Returns true if an archive entry or file is an OS metadata artifact to ignore silently.
 */
export function isIgnoredSystemArtifact(pathOrName: string): boolean {
  const normalized = (pathOrName || "").replace(/\\/g, "/");
  const segments = normalized.split("/");
  const base = segments[segments.length - 1] || "";
  if (segments.some((s) => s === "__MACOSX")) return true;
  if (
    base === ".DS_Store" ||
    base === "Thumbs.db" ||
    base === "desktop.ini" ||
    base.startsWith("._")
  ) {
    return true;
  }
  return false;
}

/**
 * Checks ZIP path safety against traversal, absolute paths, and control characters.
 */
export function isSafeZipEntryPath(entryPath: string): boolean {
  if (!entryPath || entryPath.length > 300) return false;
  if (entryPath.startsWith("/") || entryPath.startsWith("\\")) return false;
  if (/^[a-zA-Z]:/.test(entryPath)) return false;
  if (entryPath.includes("..") || /[\x00-\x1f]/.test(entryPath)) return false;
  return true;
}

/**
 * Inspects actual file header magic bytes for JPEG, PNG, or WebP.
 * Never trusts file extension or MIME string alone.
 */
export async function detectImageMimeFromBytes(
  blob: Blob
): Promise<SupportedPhotoMime | null> {
  if (!blob || blob.size < 12) return null;
  const buffer = await blob.slice(0, 16).arrayBuffer();
  const bytes = new Uint8Array(buffer);

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

function hasSupportedImageExtension(name: string): boolean {
  const lower = name.toLowerCase();
  return (
    lower.endsWith(".jpg") ||
    lower.endsWith(".jpeg") ||
    lower.endsWith(".png") ||
    lower.endsWith(".webp")
  );
}

/**
 * Extracts image candidates securely from a ZIP archive using lazy-loaded `fflate`.
 * Enforces entry count, single-entry size, total expanded size, and path-traversal guards
 * during extraction.
 */
export async function extractImagesFromZipBytes(
  zipBytes: Uint8Array,
  limits: PhotoIngestLimits = DEFAULT_PHOTO_INGEST_LIMITS
): Promise<{
  candidates: RawPhotoCandidate[];
  skipped: PhotoIngestSkippedFile[];
  warnings: string[];
}> {
  if (zipBytes.length > limits.maxZipArchiveBytes) {
    const maxMb = Math.round(limits.maxZipArchiveBytes / (1024 * 1024));
    throw new Error(`ZIP archive exceeds the ${maxMb} MB maximum size limit.`);
  }

  if (
    zipBytes.length < 4 ||
    zipBytes[0] !== 0x50 ||
    zipBytes[1] !== 0x4b ||
    (zipBytes[2] !== 0x03 && zipBytes[2] !== 0x05)
  ) {
    throw new Error("Invalid ZIP archive signature.");
  }

  const { unzip } = await import("fflate");
  const skipped: PhotoIngestSkippedFile[] = [];
  const warnings: string[] = [];
  let acceptedEntries = 0;
  let runningExpandedBytes = 0;
  let limitError: string | null = null;

  const extractedMap = await new Promise<Record<string, Uint8Array>>(
    (resolve, reject) => {
      unzip(
        zipBytes,
        {
          filter: (file) => {
            if (limitError) return false;

            const entryName = file.name || "";
            if (entryName.endsWith("/")) return false; // Directory entry
            if (isIgnoredSystemArtifact(entryName)) return false;

            if (!isSafeZipEntryPath(entryName)) {
              skipped.push({
                fileName: entryName,
                relativePath: entryName,
                reason: "Unsafe archive entry path.",
              });
              return false;
            }

            const baseName = entryName.split("/").pop() || entryName;
            if (baseName.toLowerCase().endsWith(".zip")) {
              skipped.push({
                fileName: baseName,
                relativePath: entryName,
                reason: "Nested ZIP archives are not extracted.",
              });
              return false;
            }

            if (!hasSupportedImageExtension(baseName)) {
              skipped.push({
                fileName: baseName,
                relativePath: entryName,
                reason: "Unsupported file type (allowed: JPG, JPEG, PNG, WebP).",
              });
              return false;
            }

            if (file.originalSize > limits.maxSingleFileBytes) {
              skipped.push({
                fileName: baseName,
                relativePath: entryName,
                reason: "Image exceeds maximum single-file size limit.",
              });
              return false;
            }

            acceptedEntries += 1;
            if (acceptedEntries > limits.maxFiles) {
              limitError = `ZIP archive exceeds maximum ${limits.maxFiles.toLocaleString()} image entries.`;
              return false;
            }

            runningExpandedBytes += file.originalSize;
            if (runningExpandedBytes > limits.maxZipExpandedBytes) {
              const maxExpMb = Math.round(limits.maxZipExpandedBytes / (1024 * 1024));
              limitError = `ZIP archive expanded size exceeds the ${maxExpMb} MB safety limit.`;
              return false;
            }

            return true;
          },
        },
        (err, data) => {
          if (limitError) {
            reject(new Error(limitError));
            return;
          }
          if (err) {
            reject(
              new Error(
                err.message || "Failed to extract ZIP archive (corrupted or encrypted)."
              )
            );
            return;
          }
          resolve(data);
        }
      );
    }
  );

  // Post-extraction byte verification (do not trust ZIP header metadata alone)
  let verifiedExpandedBytes = 0;
  const candidates: RawPhotoCandidate[] = [];

  for (const [entryPath, data] of Object.entries(extractedMap)) {
    verifiedExpandedBytes += data.byteLength;
    if (verifiedExpandedBytes > limits.maxZipExpandedBytes) {
      const maxExpMb = Math.round(limits.maxZipExpandedBytes / (1024 * 1024));
      throw new Error(
        `Extracted ZIP contents exceed the ${maxExpMb} MB safety limit.`
      );
    }
    if (data.byteLength > limits.maxSingleFileBytes) {
      const baseName = entryPath.split("/").pop() || entryPath;
      skipped.push({
        fileName: baseName,
        relativePath: entryPath,
        reason: "Decompressed file exceeds single-file size limit.",
      });
      continue;
    }

    const baseName = entryPath.split("/").pop() || entryPath;
    const bufferCopy = new Uint8Array(data.byteLength);
    bufferCopy.set(data);
    const blob = new Blob([bufferCopy.buffer]);
    candidates.push({
      fileName: baseName,
      relativePath: entryPath,
      blob,
      sourceKind: "zip",
    });
  }

  return { candidates, skipped, warnings };
}

/**
 * Decodes an image in browser to inspect EXIF-corrected dimensions and generate
 * a lightweight 160px thumbnail ObjectURL without retaining the decoded bitmap.
 */
async function inspectAndCreateThumbnail(
  blob: Blob,
  mimeType: SupportedPhotoMime,
  maxDimPx: number
): Promise<{ width: number; height: number; thumbnailUrl?: string }> {
  if (typeof window === "undefined") {
    // Non-DOM test environment fallback
    return { width: 400, height: 500 };
  }

  const { decodeImage } = await import("../image/decoder.ts");
  const decoded = await decodeImage(blob, { targetFormat: mimeType });
  try {
    if (decoded.width > maxDimPx || decoded.height > maxDimPx) {
      throw new Error(
        `Image dimensions (${decoded.width}×${decoded.height}) exceed ${maxDimPx}px limit.`
      );
    }

    let thumbnailUrl: string | undefined;
    try {
      const scale = Math.min(
        1,
        THUMBNAIL_MAX_PX / Math.max(decoded.width, decoded.height)
      );
      const thumbW = Math.max(1, Math.round(decoded.width * scale));
      const thumbH = Math.max(1, Math.round(decoded.height * scale));
      const canvas = window.document.createElement("canvas");
      canvas.width = thumbW;
      canvas.height = thumbH;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(decoded.source, 0, 0, thumbW, thumbH);
        const thumbBlob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), "image/jpeg", 0.78)
        );
        if (thumbBlob) {
          thumbnailUrl = createTrackedObjectURL(thumbBlob);
        }
      }
      releaseCanvasBuffer(canvas);
    } catch {
      // Thumbnail generation failure is non-fatal; original objectUrl remains usable
    }

    return {
      width: decoded.width,
      height: decoded.height,
      thumbnailUrl,
    };
  } finally {
    decoded.close();
  }
}

/**
 * Ingests a batch of raw photo candidates with bounded concurrency, validation,
 * EXIF dimension inspection, and thumbnail creation.
 */
export async function ingestPhotoCandidates(
  candidates: RawPhotoCandidate[],
  options?: {
    limits?: Partial<PhotoIngestLimits>;
    existingCount?: number;
    preSkipped?: PhotoIngestSkippedFile[];
    signal?: AbortSignal;
    onProgress?: (progress: PhotoIngestProgress) => void;
  }
): Promise<{
  assets: PhotoAssetEntry[];
  report: PhotoIngestReport;
}> {
  const limits: PhotoIngestLimits = {
    ...DEFAULT_PHOTO_INGEST_LIMITS,
    ...options?.limits,
  };

  const skippedFiles: PhotoIngestSkippedFile[] = [...(options?.preSkipped || [])];
  const warnings: string[] = [];
  const assets: PhotoAssetEntry[] = [];
  const existingCount = options?.existingCount || 0;

  let totalBytes = 0;
  let processed = 0;
  const total = candidates.length;

  const queue = [...candidates];
  const workerCount = Math.min(DECODE_CONCURRENCY, Math.max(1, queue.length));

  async function worker() {
    while (queue.length > 0) {
      if (options?.signal?.aborted) {
        throw new Error("Photograph import cancelled.");
      }

      const item = queue.shift();
      if (!item) break;

      if (existingCount + assets.length >= limits.maxFiles) {
        skippedFiles.push({
          fileName: item.fileName,
          relativePath: item.relativePath,
          reason: `Maximum ${limits.maxFiles.toLocaleString()} photographs reached.`,
        });
        processed++;
        options?.onProgress?.({ processed, total, validCount: assets.length });
        continue;
      }

      if (item.blob.size <= 0) {
        skippedFiles.push({
          fileName: item.fileName,
          relativePath: item.relativePath,
          reason: "File is empty (0 bytes).",
        });
        processed++;
        options?.onProgress?.({ processed, total, validCount: assets.length });
        continue;
      }

      if (item.blob.size > limits.maxSingleFileBytes) {
        skippedFiles.push({
          fileName: item.fileName,
          relativePath: item.relativePath,
          reason: "File exceeds single-photo size limit.",
        });
        processed++;
        options?.onProgress?.({ processed, total, validCount: assets.length });
        continue;
      }

      const detectedMime = await detectImageMimeFromBytes(item.blob);
      if (!detectedMime) {
        skippedFiles.push({
          fileName: item.fileName,
          relativePath: item.relativePath,
          reason: "Unsupported or invalid image content (only JPG, PNG, WebP allowed).",
        });
        processed++;
        options?.onProgress?.({ processed, total, validCount: assets.length });
        continue;
      }

      try {
        const typedBlob =
          item.blob.type === detectedMime
            ? item.blob
            : new Blob([item.blob], { type: detectedMime });

        const { width, height, thumbnailUrl } = await inspectAndCreateThumbnail(
          typedBlob,
          detectedMime,
          limits.maxImageDimensionPx
        );

        const objectUrl = createTrackedObjectURL(typedBlob);
        const id = `photo-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;

        assets.push({
          id,
          fileName: item.fileName,
          normalizedBaseName: normalizeBaseFilename(item.fileName),
          mimeType: detectedMime,
          sizeBytes: typedBlob.size,
          width,
          height,
          blob: typedBlob,
          objectUrl,
          thumbnailUrl,
          sourceKind: item.sourceKind,
          sourcePath: item.relativePath,
          relativePath: item.relativePath,
          validationStatus: "valid",
        });

        totalBytes += typedBlob.size;
      } catch (err) {
        skippedFiles.push({
          fileName: item.fileName,
          relativePath: item.relativePath,
          reason:
            err instanceof Error ? err.message : "Corrupted or unreadable image file.",
        });
      }

      processed++;
      options?.onProgress?.({ processed, total, validCount: assets.length });
    }
  }

  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  // Count duplicate filenames across the newly ingested batch
  const nameCounts = new Map<string, number>();
  for (const a of assets) {
    const key = a.fileName.toLowerCase();
    nameCounts.set(key, (nameCounts.get(key) || 0) + 1);
  }
  let duplicateFilenameCount = 0;
  nameCounts.forEach((c) => {
    if (c > 1) duplicateFilenameCount += c - 1;
  });

  if (duplicateFilenameCount > 0) {
    warnings.push(
      `${duplicateFilenameCount} photograph(s) share identical filenames across folders.`
    );
  }

  return {
    assets,
    report: {
      totalDiscovered: total + (options?.preSkipped?.length || 0),
      validCount: assets.length,
      invalidCount: skippedFiles.length,
      duplicateFilenameCount,
      totalBytes,
      skippedFiles,
      warnings,
    },
  };
}

/**
 * Ingests browser FileList / File[] (supports both multi-file and webkitdirectory folder uploads).
 */
export async function ingestUploadedPhotoFiles(
  files: File[],
  options?: {
    sourceKind?: "file" | "folder";
    limits?: Partial<PhotoIngestLimits>;
    existingCount?: number;
    signal?: AbortSignal;
    onProgress?: (progress: PhotoIngestProgress) => void;
  }
): Promise<{
  assets: PhotoAssetEntry[];
  report: PhotoIngestReport;
}> {
  const candidates: RawPhotoCandidate[] = [];
  const preSkipped: PhotoIngestSkippedFile[] = [];

  for (const file of files) {
    const relPath =
      (file as File & { webkitRelativePath?: string }).webkitRelativePath ||
      file.name;
    if (isIgnoredSystemArtifact(relPath)) continue;

    if (file.name.toLowerCase().endsWith(".zip")) {
      preSkipped.push({
        fileName: file.name,
        relativePath: relPath,
        reason: "Use the Upload ZIP button to extract ZIP archives.",
      });
      continue;
    }

    candidates.push({
      fileName: file.name,
      relativePath: relPath !== file.name ? relPath : undefined,
      blob: file,
      sourceKind:
        options?.sourceKind ||
        (relPath !== file.name ? "folder" : "file"),
    });
  }

  return ingestPhotoCandidates(candidates, {
    limits: options?.limits,
    existingCount: options?.existingCount,
    preSkipped,
    signal: options?.signal,
    onProgress: options?.onProgress,
  });
}

/**
 * Revokes ObjectURLs owned by a single PhotoAssetEntry.
 */
export function releasePhotoAssetEntry(entry: PhotoAssetEntry): void {
  if (entry.objectUrl) revokeObjectUrlSafely(entry.objectUrl);
  if (entry.thumbnailUrl) revokeObjectUrlSafely(entry.thumbnailUrl);
}

/**
 * Revokes ObjectURLs owned by a collection of PhotoAssetEntry items.
 */
export function releasePhotoCollection(
  photos: Record<string, PhotoAssetEntry>
): void {
  for (const entry of Object.values(photos)) {
    releasePhotoAssetEntry(entry);
  }
}
