/**
 * Native PDF File Sharing Utilities (Web Share API)
 * Phase 07: 100% client-side native sharing of generated PDF File objects.
 */

export interface PdfShareResult {
  status: "shared" | "cancelled" | "unsupported" | "error";
  message?: string;
}

/**
 * Ensures a sanitized `.pdf` filename and constructs a `File` with `application/pdf` MIME type.
 */
export function createShareablePdfFile(blob: Blob, rawFileName: string): File {
  const trimmed = (rawFileName || "clean-document.pdf").trim();
  const safeBase = trimmed.replace(/[<>:"/\\|?*\x00-\x1F]/g, "_");
  const finalName = safeBase.toLowerCase().endsWith(".pdf")
    ? safeBase
    : `${safeBase}.pdf`;

  return new File([blob], finalName, {
    type: "application/pdf",
    lastModified: Date.now(),
  });
}

/**
 * Capability-based detection for native PDF file sharing (`navigator.share` + `navigator.canShare`).
 */
export function canSharePdfFile(file?: File): boolean {
  if (typeof navigator === "undefined") return false;
  if (
    typeof navigator.share !== "function" ||
    typeof navigator.canShare !== "function"
  ) {
    return false;
  }

  try {
    const probeFile =
      file ||
      new File([new Uint8Array([0x25, 0x50, 0x44, 0x46])], "document.pdf", {
        type: "application/pdf",
      });
    return navigator.canShare({ files: [probeFile] });
  } catch {
    return false;
  }
}

/**
 * Invokes `navigator.share` with the actual generated PDF File attached.
 * Handles AbortError (user cancellation) gracefully without treating it as a failure.
 */
export async function sharePdfFile(file: File): Promise<PdfShareResult> {
  if (!canSharePdfFile(file)) {
    return {
      status: "unsupported",
      message:
        "Native PDF file sharing is not supported in this browser. Download the PDF and attach it manually in WhatsApp or another app.",
    };
  }

  try {
    await navigator.share({
      files: [file],
      title: file.name,
    });
    return { status: "shared" };
  } catch (err) {
    const name = err instanceof Error ? err.name : "";
    if (name === "AbortError") {
      return { status: "cancelled" };
    }
    if (name === "NotAllowedError") {
      return {
        status: "error",
        message:
          "Share permission or user activation expired. Tap 'Share Ready PDF' to open your device's share menu.",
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
        message:
          "This browser or operating system cannot attach PDF files via Web Share. Download the PDF instead.",
      };
    }
    return {
      status: "error",
      message:
        err instanceof Error && err.message
          ? err.message
          : "Unable to share PDF file.",
    };
  }
}
