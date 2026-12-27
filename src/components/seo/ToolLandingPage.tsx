import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  ListOrdered,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { getToolSeoData } from "@/constants/tool-seo";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { isValidBreadcrumbListSchema, safeJsonLdStringify, SITE_URL } from "@/lib/seo/breadcrumbs";
import {
  buildStructuredDataGraph,
  getLandingPageWebPageData,
  getToolFaqStructuredData,
  getToolSoftwareApplicationData,
} from "@/lib/seo/structured-data";
import type { ToolMetadata } from "@/types/tools";

export interface ToolLandingPageProps {
  toolId: string;
  routePath: string;
  workspaceHref: string;
  workspaceLabel: string;
  parentBreadcrumb: { label: string; href: string };
  breadcrumbLabel: string;
  badgeText: string;
  accentClass: string;
  applicationCategory: "BusinessApplication" | "DesignApplication";
  highlights: Array<{ title: string; value: string; description: string }>;
  disclaimer?: string;
}

export const ToolLandingPage: React.FC<ToolLandingPageProps> = ({
  toolId,
  routePath,
  workspaceHref,
  workspaceLabel,
  parentBreadcrumb,
  breadcrumbLabel,
  badgeText,
  accentClass,
  applicationCategory,
  highlights,
  disclaimer,
}) => {
  const seo = getToolSeoData(toolId)!;
  const cleanBase = SITE_URL.replace(/\/+$/, "");
  const pageUrl = `${cleanBase}${routePath}`;

  const syntheticTool: ToolMetadata = {
    id: toolId,
    name: seo.h1,
    category: applicationCategory === "DesignApplication" ? "design-studio" : "utilities",
    categories: [applicationCategory === "DesignApplication" ? "design-studio" : "utilities"],
    shortDescription: seo.metaDescription,
    description: seo.intro,
    route: routePath,
    status: "ready",
    iconName: "FileText",
    features: highlights.map((h) => `${h.title}: ${h.value}`),
    fileAccept: [],
    maxFileSizeMB: 30,
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": `${pageUrl}#breadcrumb`,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: cleanBase },
      {
        "@type": "ListItem",
        position: 2,
        name: parentBreadcrumb.label,
        item: `${cleanBase}${parentBreadcrumb.href}`,
      },
      { "@type": "ListItem", position: 3, name: breadcrumbLabel, item: pageUrl },
    ],
  };

  const softwareJsonLd = {
    ...getToolSoftwareApplicationData(syntheticTool, cleanBase),
    "@id": `${pageUrl}#software`,
    applicationCategory,
  };
  const webPageJsonLd = getLandingPageWebPageData({
    path: routePath,
    name: seo.seoTitle,
    description: seo.metaDescription,
    baseUrl: cleanBase,
  });
  const faqJsonLd = getToolFaqStructuredData(toolId);

  const structuredDataGraph = buildStructuredDataGraph([
    softwareJsonLd,
    webPageJsonLd,
    isValidBreadcrumbListSchema(breadcrumbJsonLd) ? breadcrumbJsonLd : null,
    faqJsonLd,
  ]);

  return (
    <div className="min-h-screen bg-surface-50 dark:bg-surface-950 text-surface-900 dark:text-surface-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(structuredDataGraph) }}
      />

      {/* Breadcrumb Bar */}
      <div className="bg-white dark:bg-surface-900 border-b border-surface-200 dark:border-surface-800 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-3">
          <Breadcrumb items={[parentBreadcrumb, { label: breadcrumbLabel }]} />
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>100% In-Browser • Zero File Uploads</span>
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <section className="bg-white dark:bg-surface-900 border-b border-surface-200 dark:border-surface-800 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${accentClass}`}>
              <Sparkles className="w-3.5 h-3.5" />
              <span>{badgeText}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-surface-900 dark:text-white leading-tight">
              {seo.h1}
            </h1>

            <p className="text-base sm:text-lg text-surface-600 dark:text-surface-300 leading-relaxed max-w-2xl">
              {seo.intro}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={workspaceHref}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-sm transition-all"
              >
                <span>{workspaceLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 hover:bg-surface-100 dark:hover:bg-surface-700 text-surface-800 dark:text-surface-100 font-semibold text-sm transition-colors"
              >
                <span>View Workflow</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-surface-50 dark:bg-surface-800/60 border border-surface-200 dark:border-surface-700 p-6 space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-surface-700 dark:text-surface-200">
                Supported Specifications
              </h2>
              <div className="space-y-3">
                {highlights.map((item) => (
                  <div
                    key={item.title}
                    className="p-3.5 rounded-xl bg-white dark:bg-surface-900 border border-surface-200/80 dark:border-surface-700/80"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-surface-900 dark:text-white flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        {item.title}
                      </span>
                      <span className="text-[11px] font-mono text-brand-700 dark:text-brand-300 font-semibold">
                        {item.value}
                      </span>
                    </div>
                    <p className="text-xs text-surface-600 dark:text-surface-400 mt-1">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
              {disclaimer && (
                <p className="text-[11px] text-surface-500 dark:text-surface-400 italic">
                  {disclaimer}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        {/* Step-by-step Workflow */}
        <section id="how-it-works" className="space-y-6">
          <div className="flex items-center gap-2.5">
            <ListOrdered className="w-5 h-5 text-brand-600" />
            <h2 className="text-2xl font-extrabold text-surface-900 dark:text-white">
              How It Works
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {seo.howToUse.map((step) => (
              <div
                key={step.step}
                className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-2xl p-5 space-y-2"
              >
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-brand-100 dark:bg-brand-900/60 text-brand-700 dark:text-brand-300 font-bold text-xs">
                  {step.step}
                </span>
                <h3 className="text-sm font-bold text-surface-900 dark:text-white">
                  {step.title}
                </h3>
                <p className="text-xs text-surface-600 dark:text-surface-400 leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* FAQs */}
        <section className="space-y-6">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="w-5 h-5 text-emerald-600" />
            <h2 className="text-2xl font-extrabold text-surface-900 dark:text-white">
              Frequently Asked Questions
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {seo.faqs.map((faq) => (
              <div
                key={faq.question}
                className="p-5 rounded-xl bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 space-y-1.5"
              >
                <h3 className="text-sm font-bold text-surface-900 dark:text-white">
                  {faq.question}
                </h3>
                <p className="text-xs text-surface-600 dark:text-surface-400 leading-relaxed">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Related Tools */}
        <section className="space-y-5 pt-4 border-t border-surface-200 dark:border-surface-800">
          <h2 className="text-xl font-extrabold text-surface-900 dark:text-white">
            Related Free Tools
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {seo.relatedTools.map((rel) => (
              <Link
                key={rel.toolId}
                href={rel.href}
                className="p-4 rounded-xl bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 hover:border-brand-400 transition-all space-y-1.5 flex flex-col justify-between"
              >
                <div>
                  <h3 className="text-sm font-bold text-surface-900 dark:text-white">
                    {rel.title}
                  </h3>
                  <p className="text-xs text-surface-500 dark:text-surface-400 mt-1">
                    {rel.description}
                  </p>
                </div>
                <span className="text-xs font-semibold text-brand-600 dark:text-brand-400 inline-flex items-center gap-1 pt-2">
                  <span>Open Tool</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};
