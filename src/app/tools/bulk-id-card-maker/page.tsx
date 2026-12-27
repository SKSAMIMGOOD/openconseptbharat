"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import type { DesignDocument } from "@/types/design-studio";
import { TemplateGallery } from "@/components/design-studio/TemplateGallery";
import { ModuleLayout } from "@/components/layout/ModuleLayout";
import { TOOLS } from "@/constants/tools";

const BulkIdCardWorkspace = dynamic(
  () => import("@/components/bulk-id-card/BulkIdCardWorkspace").then((m) => m.BulkIdCardWorkspace),
  { ssr: false }
);

export default function BulkIdCardMakerPage() {
  const [initialMasterDoc, setInitialMasterDoc] = useState<DesignDocument | null>(
    null
  );
  const tool = useMemo(
    () => TOOLS.find((t) => t.id === "bulk-id-card-maker")!,
    []
  );

  if (initialMasterDoc) {
    return (
      <BulkIdCardWorkspace
        initialMasterDocument={initialMasterDoc}
        onExitToTemplates={() => setInitialMasterDoc(null)}
      />
    );
  }

  return (
    <ModuleLayout tool={tool}>
      <TemplateGallery
        initialCategory="id-card"
        allowedCategories={["id-card"]}
        eyebrowText="Step 1 • Bulk ID Card Master Design"
        headingText="Choose an ID Card Template or Blank Canvas"
        subtitleText="Pick a standard CR80 ID card template or start from a custom size. Customize your shared master design, then import Excel or CSV records and match photographs locally in your browser."
        onOpenDocument={(doc) => setInitialMasterDoc(doc)}
        className="min-h-0 rounded-xl border border-surface-200 dark:border-surface-800"
      />
    </ModuleLayout>
  );
}
