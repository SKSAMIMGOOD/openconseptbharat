import React from "react";
import { ToolLandingPage } from "@/components/seo/ToolLandingPage";

export default function WeddingCardMakerPage() {
  return (
    <ToolLandingPage
      toolId="wedding-card-maker"
      routePath="/tools/wedding-card-maker"
      workspaceHref="/tools/design-studio?category=wedding-card"
      workspaceLabel="Start Designing Wedding Card"
      parentBreadcrumb={{ label: "Design Studio", href: "/tools/design-studio" }}
      breadcrumbLabel="Wedding Card Maker"
      badgeText="30 Templates • 15 Languages"
      accentClass="bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300"
      applicationCategory="DesignApplication"
      highlights={[
        {
          title: "Indian & Modern Templates",
          value: "30 Templates",
          description: "Royal, Floral, Traditional, Minimal, Modern, and Festive invitation styles.",
        },
        {
          title: "Adaptive Print Sizes",
          value: "5×7, A4, A5 & Custom",
          description: "Supports 5×7, A4, A5, 4×6, 6×8, 8×10, Square 6×6, and custom dimensions.",
        },
        {
          title: "Regional Typography",
          value: "15 Languages",
          description: "Offline phonetic typing and script rendering for Bengali, Hindi, Urdu, Tamil, and more.",
        },
      ]}
    />
  );
}
