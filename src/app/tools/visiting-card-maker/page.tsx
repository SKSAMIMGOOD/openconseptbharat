import React from "react";
import { ToolLandingPage } from "@/components/seo/ToolLandingPage";

export default function VisitingCardMakerPage() {
  return (
    <ToolLandingPage
      toolId="visiting-card-maker"
      routePath="/tools/visiting-card-maker"
      workspaceHref="/tools/design-studio?category=visiting-card"
      workspaceLabel="Start Designing Visiting Card"
      parentBreadcrumb={{ label: "Design Studio", href: "/tools/design-studio" }}
      breadcrumbLabel="Visiting Card Maker"
      badgeText="Front & Back • 300 DPI Print Sheets"
      accentClass="bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300"
      applicationCategory="DesignApplication"
      highlights={[
        {
          title: "Standard Business Card",
          value: "3.5 × 2.0 in",
          description: "88.9 × 50.8 mm standard proportions with bleed guides and alignment snapping.",
        },
        {
          title: "Double-Sided Canvas",
          value: "Front & Back",
          description: "Edit both sides with custom logos, typography, shapes, and brand colors.",
        },
        {
          title: "Multi-Copy A4 Sheets",
          value: "PDF & 300 DPI PNG",
          description: "Export single cards or tile multiple copies on A4 with precision cut marks.",
        },
      ]}
    />
  );
}
