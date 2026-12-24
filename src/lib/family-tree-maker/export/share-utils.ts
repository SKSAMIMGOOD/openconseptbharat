/**
 * Free Family Tree Maker — Browser Capability-Detected Native File Sharing
 *
 * Uses `navigator.share` + `navigator.canShare` when supported by the browser.
 * Never uploads documents to external sharing servers and never creates public URLs.
 */

export function canShareFilesNatively(mimeType: string = "application/pdf"): boolean {
  if (
    typeof navigator === "undefined" ||
    typeof navigator.share !== "function" ||
    typeof navigator.canShare !== "function" ||
    typeof File === "undefined"
  ) {
    return false;
  }

  try {
    const probe = new File([new Uint8Array([0])], "probe", { type: mimeType });
    return navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

export async function shareDocumentFile(params: {
  blob: Blob;
  fileName: string;
  title: string;
}): Promise<{ shared: boolean; cancelled: boolean; error?: string }> {
  const { blob, fileName, title } = params;

  if (
    typeof navigator === "undefined" ||
    typeof navigator.share !== "function" ||
    typeof navigator.canShare !== "function"
  ) {
    return {
      shared: false,
      cancelled: false,
      error: "Native file sharing is not supported in this browser.",
    };
  }

  const file = new File([blob], fileName, {
    type: blob.type || "application/octet-stream",
  });

  try {
    if (!navigator.canShare({ files: [file] })) {
      return {
        shared: false,
        cancelled: false,
        error: "This file type cannot be shared natively in this browser.",
      };
    }

    await navigator.share({
      title,
      files: [file],
    });
    return { shared: true, cancelled: false };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return { shared: false, cancelled: true };
    }
    return {
      shared: false,
      cancelled: false,
      error: err instanceof Error ? err.message : "Sharing failed.",
    };
  }
}
