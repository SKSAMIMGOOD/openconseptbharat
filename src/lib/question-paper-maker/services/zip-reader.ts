/**
 * Question Paper Maker — Safe Bounded PKWare STORE ZIP Reader
 *
 * Companion reader for `createZipArchive` (`src/lib/utils/zip.ts`).
 * Enforces strict archive size, entry count, and path-traversal guards.
 */

export const MAX_ZIP_ENTRIES = 200;
export const MAX_ZIP_TOTAL_BYTES = 50 * 1024 * 1024; // 50 MB

export interface ReadZipEntry {
  name: string;
  data: Uint8Array;
}

export function isZipMagicBytes(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04
  );
}

function isSafeArchivePath(name: string): boolean {
  if (!name || name.length > 200) return false;
  if (name.startsWith("/") || name.startsWith("\\")) return false;
  if (name.includes("..") || name.includes("\\") || /[\x00-\x1F]/.test(name)) {
    return false;
  }
  return true;
}

export function readStoreZipArchive(bytes: Uint8Array): Map<string, Uint8Array> {
  if (bytes.length > MAX_ZIP_TOTAL_BYTES) {
    throw new Error("Project archive exceeds maximum allowed size (50 MB).");
  }
  if (!isZipMagicBytes(bytes)) {
    throw new Error("Invalid ZIP archive signature.");
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const entries = new Map<string, Uint8Array>();

  let offset = 0;
  let totalUncompressed = 0;

  while (offset + 30 <= bytes.length) {
    const sig = view.getUint32(offset, true);
    if (sig !== 0x04034b50) {
      // Reached Central Directory (0x02014b50) or end of local headers
      break;
    }

    if (entries.size >= MAX_ZIP_ENTRIES) {
      throw new Error("Archive contains too many entries.");
    }

    const compressionMethod = view.getUint16(offset + 8, true);
    if (compressionMethod !== 0) {
      throw new Error(
        `Unsupported ZIP compression method (${compressionMethod}). Only STORE (0) is supported.`
      );
    }

    const compressedSize = view.getUint32(offset + 18, true);
    const uncompressedSize = view.getUint32(offset + 22, true);
    const nameLength = view.getUint16(offset + 26, true);
    const extraLength = view.getUint16(offset + 28, true);

    if (compressedSize !== uncompressedSize) {
      throw new Error("Corrupted STORE ZIP entry size mismatch.");
    }

    const nameStart = offset + 30;
    const dataStart = nameStart + nameLength + extraLength;
    const dataEnd = dataStart + compressedSize;

    if (dataEnd > bytes.length) {
      throw new Error("Truncated ZIP archive entry.");
    }

    totalUncompressed += uncompressedSize;
    if (totalUncompressed > MAX_ZIP_TOTAL_BYTES) {
      throw new Error("Decompressed archive exceeds maximum memory budget.");
    }

    const name = decoder.decode(bytes.subarray(nameStart, nameStart + nameLength));
    if (!isSafeArchivePath(name)) {
      throw new Error(`Unsafe archive entry path "${name}".`);
    }

    const data = bytes.slice(dataStart, dataEnd);
    entries.set(name, data);
    offset = dataEnd;
  }

  if (entries.size === 0) {
    throw new Error("Archive contains no readable entries.");
  }

  return entries;
}
