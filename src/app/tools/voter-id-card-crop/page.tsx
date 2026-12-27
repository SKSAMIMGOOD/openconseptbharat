import React from "react";
import { ToolLandingPage } from "@/components/seo/ToolLandingPage";

export default function VoterIdCardCropPage() {
  return (
    <ToolLandingPage
      toolId="voter-id-card-crop"
      routePath="/tools/voter-id-card-crop"
      workspaceHref="/tools/document-studio?type=voter-id"
      workspaceLabel="Open Voter ID Cropper"
      parentBreadcrumb={{ label: "Document Studio", href: "/tools/document-studio" }}
      breadcrumbLabel="Voter ID Card Cropper"
      badgeText="e-EPIC • ISO ID-1 PVC Size"
      accentClass="bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300"
      applicationCategory="BusinessApplication"
      highlights={[
        {
          title: "Standard Wallet Size",
          value: "85.60 × 53.98 mm",
          description: "ISO/IEC 7810 ID-1 (CR80) proportions calibrated for PVC trays and lamination.",
        },
        {
          title: "Dual-Side Workflow",
          value: "Front & Back",
          description: "Crop front and back e-EPIC sides separately and combine on one A4 print sheet.",
        },
        {
          title: "Output Formats",
          value: "300 DPI PDF & PNG",
          description: "Export print-ready A4 PDFs with cutting guides or standalone PNGs locally.",
        },
      ]}
      disclaimer="Note: For formatting existing user-owned documents only. Not affiliated with the Election Commission of India."
    />
  );
}
