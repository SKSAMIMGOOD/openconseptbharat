import React from "react";

export const ImageResizerSeoContent: React.FC = () => {
  return (
    <section
      aria-label="Image Resizer and Compressor Guide"
      className="mt-12 space-y-8 text-surface-700 dark:text-surface-300"
    >
      {/* Core Capabilities & Key Differentiator */}
      <div className="bg-white dark:bg-surface-900 rounded-2xl border border-surface-200/80 dark:border-surface-800 p-6 sm:p-8 shadow-xs space-y-4">
        <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
          Resize and compress images to exact requirements
        </h2>
        <p className="text-sm leading-relaxed">
          Instead of choosing from fixed exam or application presets, enter the exact dimensions
          and file-size requirement provided by the website or form you are using. You can enable{" "}
          <strong>Crop</strong>, <strong>Resize</strong>, and <strong>Compress</strong>{" "}
          independently—or combine all three in one workflow—to get the exact output you need:
        </p>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm list-disc list-inside">
          <li>Crop unwanted margins using 8 adjustable handles</li>
          <li>Specify exact dimensions in pixels, mm, cm, or inches</li>
          <li>Select DPI (72, 150, 200, 300, 600, or custom)</li>
          <li>Set a maximum KB limit or a min–max KB range</li>
          <li>Choose JPEG, PNG, or WebP output format</li>
          <li>Inspect the processed result and validation summary before downloading</li>
        </ul>
      </div>

      {/* Exact Dimensions & KB Compression */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-surface-900 rounded-2xl border border-surface-200/80 dark:border-surface-800 p-6 shadow-xs space-y-3">
          <h2 className="text-lg font-bold text-surface-900 dark:text-surface-100">
            Resize images in pixels, cm, mm or inches
          </h2>
          <p className="text-sm leading-relaxed">
            In <strong>px</strong> mode, your Width and Height define the exact pixel dimensions of
            the exported image regardless of DPI. When using physical units (<strong>mm</strong>,{" "}
            <strong>cm</strong>, or <strong>inch</strong>), your requested size is converted to
            exact pixels using your chosen DPI (for example, 3.5 × 4.5 cm at 300 DPI produces
            413 × 531 px).
          </p>
        </div>

        <div className="bg-white dark:bg-surface-900 rounded-2xl border border-surface-200/80 dark:border-surface-800 p-6 shadow-xs space-y-3">
          <h2 className="text-lg font-bold text-surface-900 dark:text-surface-100">
            Compress to a maximum KB size or KB range
          </h2>
          <p className="text-sm leading-relaxed">
            In <strong>Maximum size</strong> mode (such as Maximum 50 KB), Smart compression searches
            for the highest practical visual quality that stays within your limit. In{" "}
            <strong>Size range</strong> mode (such as 20 KB – 50 KB), it targets the highest quality
            inside your range—and if the highest-quality output is already smaller than your
            minimum, it keeps that result without artificially inflating the file.
          </p>
        </div>
      </div>

      {/* Quality & Privacy */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-surface-900 rounded-2xl border border-surface-200/80 dark:border-surface-800 p-6 shadow-xs space-y-3">
          <h2 className="text-lg font-bold text-surface-900 dark:text-surface-100">
            Resize images while preserving as much detail as practical
          </h2>
          <p className="text-sm leading-relaxed">
            Every export is generated directly from your original uploaded file rather than
            re-compressing previews. Resizing down removes pixel detail and JPEG/WebP compression
            is lossy, while PNG is lossless. When strict KB limits require strong compression, the
            tool warns you to zoom in and verify text or signature clarity before downloading.
          </p>
        </div>

        <div className="bg-white dark:bg-surface-900 rounded-2xl border border-surface-200/80 dark:border-surface-800 p-6 shadow-xs space-y-3">
          <h2 className="text-lg font-bold text-surface-900 dark:text-surface-100">
            Private browser-based processing
          </h2>
          <p className="text-sm leading-relaxed">
            Your image is processed entirely inside your browser memory rather than being uploaded
            to a server for processing. You can crop, resize, and compress sensitive photos,
            signatures, and documents without transmitting your files over the network.
          </p>
        </div>
      </div>

      {/* Common Use Cases */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-surface-900 rounded-2xl border border-surface-200/80 dark:border-surface-800 p-5 shadow-xs space-y-2.5">
          <h3 className="text-base font-bold text-surface-900 dark:text-surface-100">
            Resize a signature for an online form
          </h3>
          <ol className="text-xs sm:text-sm space-y-1 list-decimal list-inside leading-relaxed">
            <li>Upload your signature image.</li>
            <li>Enable Crop and frame only the signature area.</li>
            <li>Enable Resize and enter the required dimensions.</li>
            <li>Set a KB limit if required and process.</li>
            <li>Zoom in to check edge clarity, then download.</li>
          </ol>
        </div>

        <div className="bg-white dark:bg-surface-900 rounded-2xl border border-surface-200/80 dark:border-surface-800 p-5 shadow-xs space-y-2.5">
          <h3 className="text-base font-bold text-surface-900 dark:text-surface-100">
            Resize a photo for an application form
          </h3>
          <p className="text-xs sm:text-sm leading-relaxed">
            Upload your portrait photo, optionally crop to frame the head and shoulders, and enter
            the exact pixel or cm/mm dimensions and KB limit listed in your official application
            instructions.
          </p>
        </div>

        <div className="bg-white dark:bg-surface-900 rounded-2xl border border-surface-200/80 dark:border-surface-800 p-5 shadow-xs space-y-2.5">
          <h3 className="text-base font-bold text-surface-900 dark:text-surface-100">
            Resize or compress a scanned document image
          </h3>
          <p className="text-xs sm:text-sm leading-relaxed">
            Reduce large scanned certificate or ID images to meet portal upload limits. Because
            heavy compression can soften small text, always inspect the processed preview at 100%
            zoom before submitting.
          </p>
        </div>
      </div>
    </section>
  );
};
