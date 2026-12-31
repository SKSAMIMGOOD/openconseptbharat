/**
 * Document Straightener — Native File Sharing Utilities (Web Share API)
 *
 * 100% client-side native sharing of generated PNG and PDF File objects.
 * Never uploads documents to any server, never creates public URLs, and never
 * hardcodes browser/manufacturer names.
 */

export type ShareFormat = "png" | "pdf";

export type DocumentShareStatus =
  | "idle"
  | "preparing"
  | "ready"
  | "opening"
  | "shared"
  | "cancelled"
  | "unsupported"
  | "error";

export interface DocumentShareResult {
  status: "shared" | "cancelled" | "unsupported" | "activation-expired" | "error";
  message?: string;
}

export const SHARE_UNSUPPORTED_MESSAGE =
  "Direct sharing isn't supported on this browser. Download your document and share it using your favourite app.";

/**
 * Wraps a generated PNG or PDF Blob into a generic, privacy-safe File object
 * with the exact MIME type and generic filename.
 */
export function createShareableDocumentFile(
  blob: Blob,
  format: ShareFormat
): File {
  const isPdf = format === "pdf";
  const fileName = isPdf
    ? "straightened-document.pdf"
    : "straightened-document.png";
  const mimeType = isPdf ? "application/pdf" : "image/png";

  return new File([blob], fileName, {
    type: mimeType,
    lastModified: Date.now(),
  });
}

/**
 * Capability-based detection for native file sharing (`navigator.share` + `navigator.canShare`).
 * Verifies file-sharing support specifically (never assumes URL share support means file share support).
 */
export function canShareDocumentFile(
  fileOrFormat?: File | ShareFormat
): boolean {
  if (
    typeof navigator === "undefined" ||
    typeof navigator.share !== "function" ||
    typeof navigator.canShare !== "function" ||
    typeof File === "undefined"
  ) {
    return false;
  }

  try {
    let probeFile: File;
    if (fileOrFormat instanceof File) {
      probeFile = fileOrFormat;
    } else if (fileOrFormat === "png") {
      probeFile = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], "straightened-document.png", {
        type: "image/png",
      });
    } else {
      probeFile = new File([new Uint8Array([0x25, 0x50, 0x44, 0x46])], "straightened-document.pdf", {
        type: "application/pdf",
      });
    }

    return navigator.canShare({ files: [probeFile] });
  } catch {
    return false;
  }
}

/**
 * Invokes `navigator.share` with the actual generated PNG or PDF File attached.
 * Handles AbortError (user cancellation) neutrally and NotAllowedError (expired user activation)
 * so the caller can present an explicit "Share Now" button.
 */
export async function shareDocumentFileNative(
  file: File
): Promise<DocumentShareResult> {
  if (!canShareDocumentFile(file)) {
    return {
      status: "unsupported",
      message: SHARE_UNSUPPORTED_MESSAGE,
    };
  }

  try {
    await navigator.share({
      files: [file],
      title: file.name,
    });
    return {
      status: "shared",
      message: "Document handed over for sharing.",
    };
  } catch (err) {
    const name = err instanceof Error ? err.name : "";
    if (name === "AbortError") {
      return {
        status: "cancelled",
        message: "Sharing cancelled. Your document edits are preserved.",
      };
    }
    if (name === "NotAllowedError") {
      return {
        status: "activation-expired",
        message: "Your document is ready to share!",
      };
    }
    if (name === "InvalidStateError") {
      return {
        status: "error",
        message:
          "Another share action is currently active. Please wait a moment and try again.",
      };
    }
    if (name === "TypeError" || name === "DataError") {
      return {
        status: "unsupported",
        message: SHARE_UNSUPPORTED_MESSAGE,
      };
    }
    return {
      status: "error",
      message:
        err instanceof Error && err.message
          ? err.message
          : "Couldn't prepare your document. Please try again.",
    };
  }
}
