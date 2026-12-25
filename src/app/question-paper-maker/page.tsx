import React from "react";
import { QuestionPaperWorkspace } from "@/components/question-paper-maker";
import { QuestionPaperSeoContent } from "@/components/question-paper-maker/QuestionPaperSeoContent";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { TOOLS } from "@/constants/tools";
import { getToolSeoData } from "@/constants/tool-seo";
import {
  getBreadcrumbListSchema,
  isValidBreadcrumbListSchema,
  safeJsonLdStringify,
} from "@/lib/seo/breadcrumbs";
import {
  buildStructuredDataGraph,
  getQuestionPaperWebPageData,
  getToolFaqStructuredData,
  getToolSoftwareApplicationData,
  SITE_URL,
} from "@/lib/seo/structured-data";

export default function QuestionPaperMakerPage() {
  const tool = TOOLS.find((t) => t.id === "question-paper-maker")!;
  const seoData = getToolSeoData("question-paper-maker");

  const breadcrumbSchema = {
    ...getBreadcrumbListSchema(
      [{ name: "Question Paper Maker", path: "/question-paper-maker" }],
      SITE_URL
    ),
    "@id": `${SITE_URL}/question-paper-maker#breadcrumb`,
  };

  const softwareAppSchema = getToolSoftwareApplicationData(tool, SITE_URL);
  const webPageSchema = getQuestionPaperWebPageData(SITE_URL);
  const faqSchema = getToolFaqStructuredData("question-paper-maker");
  const structuredDataGraph = buildStructuredDataGraph([
    softwareAppSchema,
    webPageSchema,
    isValidBreadcrumbListSchema(breadcrumbSchema) ? breadcrumbSchema : null,
    faqSchema,
  ]);

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col bg-surface-50 dark:bg-surface-950">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLdStringify(structuredDataGraph),
        }}
      />

      {/* Server-rendered Breadcrumb & Primary H1 Header */}
      <div className="bg-white dark:bg-surface-900 border-b border-surface-200/90 dark:border-surface-800 py-3 sm:py-3.5">
        <div className="max-w-[1920px] mx-auto px-3 sm:px-5 lg:px-6 space-y-1.5">
          <Breadcrumb items={[{ label: "Question Paper Maker" }]} />
          <div className="flex flex-col lg:flex-row lg:items-baseline lg:justify-between gap-1 lg:gap-6">
            <h1 className="text-xl sm:text-2xl font-extrabold text-surface-900 dark:text-surface-100 tracking-tight">
              {seoData?.h1 || "Free Online Question Paper Maker"}
            </h1>
            <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-400 max-w-3xl leading-snug">
              {seoData?.intro ||
                "Create professional school, college and university examination papers with customizable templates, multilingual typing, automatic marks calculation and print-ready downloads."}
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Browser-Side Three-Panel Workspace */}
      <QuestionPaperWorkspace />

      {/* Server-rendered Supporting SEO Content, FAQs & Internal Links */}
      <QuestionPaperSeoContent />
    </div>
  );
}
