import React from "react";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { BreadcrumbJsonLd } from "@/components/seo/BreadcrumbJsonLd";
import {
  FamilyTreeSeoContent,
  FamilyTreeWorkspace,
} from "@/components/family-tree-maker";
import { TOOLS } from "@/constants/tools";
import { getToolSeoData } from "@/constants/tool-seo";
import {
  getBreadcrumbListSchema,
  safeJsonLdStringify,
} from "@/lib/seo/breadcrumbs";
import {
  getFamilyTreeWebPageData,
  getToolFaqStructuredData,
  getToolSoftwareApplicationData,
  SITE_URL,
} from "@/lib/seo/structured-data";

export default function FamilyTreeMakerPage() {
  const tool = TOOLS.find((t) => t.id === "family-tree-maker")!;
  const seoData = getToolSeoData("family-tree-maker");

  const breadcrumbSchema = {
    ...getBreadcrumbListSchema(
      [
        { name: "All Tools", path: "/tools" },
        { name: "Free Family Tree Maker", path: "/family-tree-maker" },
      ],
      SITE_URL
    ),
    "@id": `${SITE_URL}/family-tree-maker#breadcrumb`,
  };

  const softwareAppSchema = getToolSoftwareApplicationData(tool, SITE_URL);
  const webPageSchema = getFamilyTreeWebPageData(SITE_URL);
  const faqSchema = getToolFaqStructuredData("family-tree-maker");

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col bg-surface-50 dark:bg-surface-950">
      <BreadcrumbJsonLd schema={breadcrumbSchema} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLdStringify(softwareAppSchema),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLdStringify(webPageSchema),
        }}
      />
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: safeJsonLdStringify(faqSchema),
          }}
        />
      )}

      {/* Server-rendered Breadcrumb & Primary H1 Header */}
      <div className="bg-white dark:bg-surface-900 border-b border-surface-200/90 dark:border-surface-800 py-3">
        <div className="max-w-[1920px] mx-auto px-3 sm:px-5 lg:px-6 space-y-1">
          <Breadcrumb
            items={[
              { label: "Tools", href: "/tools" },
              { label: "Family Tree Maker" },
            ]}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-lg sm:text-xl font-extrabold text-surface-900 dark:text-surface-100 tracking-tight">
              {seoData?.h1 || tool.name}
            </h1>
            <p className="text-xs text-surface-600 dark:text-surface-400 max-w-2xl">
              {seoData?.intro || tool.shortDescription}
            </p>
          </div>
        </div>
      </div>

      <main className="flex-1 flex flex-col max-w-[1920px] w-full mx-auto px-3 sm:px-5 lg:px-6 py-4">
        <FamilyTreeWorkspace />
      </main>

      <FamilyTreeSeoContent />
    </div>
  );
}
