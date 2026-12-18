"use client";

import React from "react";
import { ModuleLayout } from "@/components/layout/ModuleLayout";
import { TOOLS } from "@/constants/tools";
import { ImageResizerWorkspace } from "@/components/image-resizer/ImageResizerWorkspace";
import { ImageResizerSeoContent } from "@/components/image-resizer/ImageResizerSeoContent";

export default function ImageResizerCompressorPage() {
  const tool = TOOLS.find((t) => t.id === "image-resizer-compressor")!;

  return (
    <ModuleLayout tool={tool}>
      <ImageResizerWorkspace />
      <ImageResizerSeoContent />
    </ModuleLayout>
  );
}
