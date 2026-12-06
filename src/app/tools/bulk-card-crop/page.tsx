"use client";

import React from "react";
import { ModuleLayout } from "@/components/layout/ModuleLayout";
import { TOOLS } from "@/constants/tools";
import { BulkCardCropWorkspace } from "@/components/bulk-card-crop/BulkCardCropWorkspace";

export default function BulkCardCropPage() {
  const tool = TOOLS.find((t) => t.id === "bulk-card-crop")!;

  return (
    <ModuleLayout tool={tool} fullWidth>
      <BulkCardCropWorkspace />
    </ModuleLayout>
  );
}
