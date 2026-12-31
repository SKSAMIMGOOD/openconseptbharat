import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  HelpCircle,
  Info,
  Lightbulb,
  ShieldCheck,
  Sparkles,
  User,
  Wrench,
  XCircle,
  FileCheck,
  Table,
  Layers,
  FileText,
  Lock,
  AlertTriangle,
  List,
} from "lucide-react";
import { GUIDES, getGuideBySlug } from "@/constants/guides";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { Badge } from "@/components/common/Badge";
import { VisualGuide } from "@/components/guides/VisualGuide";
import { LANGUAGE_REGISTRY } from "@/lib/question-paper-maker/constants/languages";
import {
  getGuideBreadcrumbSchema,
  getGuideArticleSchema,
  getGuideHowToSchema,
  getGuideFaqSchema,
} from "@/lib/seo/guide-structured-data";
import { safeJsonLdStringify } from "@/lib/seo/breadcrumbs";

export interface GuidePageProps {
  params: {
    slug: string;
  };
}

export function generateStaticParams() {
  return GUIDES.map((guide) => ({
    slug: guide.slug,
  }));
}

export function generateMetadata({ params }: GuidePageProps): Metadata {
  const guide = getGuideBySlug(params.slug);

  if (!guide) {
    return {
      title: "Guide Not Found | Print Ready Designs",
    };
  }

  const guideUrl = `/guides/${guide.slug}`;
  const ogImage = guide.visualGuide
    ? {
        url: guide.visualGuide.src,
        width: guide.visualGuide.width,
        height: guide.visualGuide.height,
        alt: guide.visualGuide.alt,
      }
    : guide.visualGuideGroup && guide.visualGuideGroup.items.length > 0
      ? {
          url: guide.visualGuideGroup.items[0].src,
          width: guide.visualGuideGroup.items[0].width,
          height: guide.visualGuideGroup.items[0].height,
          alt: guide.visualGuideGroup.items[0].alt,
        }
      : {
          url: "/og-image.png",
          width: 1200,
          height: 630,
          alt: guide.seoTitle,
        };

  return {
    title: {
      absolute: guide.seoTitle,
    },
    description: guide.metaDescription,
    keywords: [
      guide.primaryKeyword,
      guide.title.toLowerCase(),
      `${guide.category.toLowerCase()} guide`,
      "print ready designs tutorial",
    ],
    alternates: {
      canonical: guideUrl,
    },
    openGraph: {
      title: guide.seoTitle,
      description: guide.metaDescription,
      url: guideUrl,
      type: "article",
      siteName: "Print Ready Designs",
      publishedTime: guide.publishedAt,
      modifiedTime: guide.updatedAt,
      authors: [guide.author],
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title: guide.seoTitle,
      description: guide.metaDescription,
      images: [ogImage.url],
    },
  };
}

export default function GuidePage({ params }: GuidePageProps) {
  const guide = getGuideBySlug(params.slug);

  if (!guide) {
    notFound();
  }

  const breadcrumbSchema = getGuideBreadcrumbSchema(guide);
  const articleSchema = getGuideArticleSchema(guide);
  const howToSchema = getGuideHowToSchema(guide);
  const faqSchema = getGuideFaqSchema(guide);

  const relatedGuideItems = guide.relatedGuides
    .map((slug) => getGuideBySlug(slug))
    .filter((g): g is NonNullable<typeof g> => Boolean(g));

  return (
    <article className="min-h-[calc(100vh-4rem)] bg-surface-50 dark:bg-surface-950 flex flex-col">
      {/* Schema.org Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLdStringify(breadcrumbSchema),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLdStringify(articleSchema),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLdStringify(howToSchema),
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

      {/* Guide Header & Navigation Bar */}
      <header className="bg-white dark:bg-surface-900 border-b border-surface-200/90 dark:border-surface-800 py-6 sm:py-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Breadcrumbs */}
          <div className="flex items-center gap-3 mb-6">
            <Link
              href="/guides"
              className="inline-flex items-center text-xs font-semibold text-surface-500 dark:text-surface-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors gap-1.5 p-1 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800"
              title="Back to Guides directory"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Guides</span>
            </Link>
            <span className="text-surface-300 dark:text-surface-700">|</span>
            <Breadcrumb
              items={[
                { label: "Guides", href: "/guides" },
                { label: guide.title },
              ]}
            />
          </div>

          {/* Badges & Meta Info */}
          <div className="flex flex-wrap items-center gap-3 mb-4 text-xs">
            <Badge variant="brand" size="sm">
              {guide.category}
            </Badge>

            {guide.difficulty && (
              <Badge variant="neutral" size="sm">
                {guide.difficulty}
              </Badge>
            )}

            <span className="flex items-center gap-1 text-surface-500 dark:text-surface-400 font-medium">
              <Clock className="w-3.5 h-3.5 text-surface-400" />
              <span>{guide.readTime}</span>
            </span>

            <span className="text-surface-300 dark:text-surface-700">•</span>

            <span className="flex items-center gap-1 text-surface-500 dark:text-surface-400 font-medium">
              <Calendar className="w-3.5 h-3.5 text-surface-400" />
              <span>Updated {guide.updatedAt}</span>
            </span>

            <span className="text-surface-300 dark:text-surface-700">•</span>

            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>100% Client-Side Privacy</span>
            </span>
          </div>

          {/* Primary H1 */}
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-surface-900 dark:text-surface-100 tracking-tight leading-tight mb-4">
            {guide.title}
          </h1>

          <p className="text-xs sm:text-sm text-surface-500 dark:text-surface-400 flex items-center gap-2">
            <User className="w-3.5 h-3.5 text-surface-400" />
            <span>By {guide.author}</span>
          </p>

          {guide.tags && guide.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 mt-3">
              {guide.tags.map((tag) => (
                <Badge key={tag} variant="neutral" size="sm">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* Main Guide Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 w-full space-y-12">
        {/* Top Companion Tool or Website Launch Callout */}
        {guide.slug === "install-mobile-app" ? (
          <section
            aria-label="Open Print Ready Designs"
            className="rounded-2xl bg-gradient-to-r from-brand-50 to-indigo-50/70 dark:from-brand-950/50 dark:to-indigo-950/40 border border-brand-200 dark:border-brand-800/80 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-700 dark:text-brand-300">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Print Ready Designs Web App</span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-surface-900 dark:text-surface-100">
                Add Print Ready Designs to Your Home Screen
              </h2>
              <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-300 max-w-xl leading-relaxed">
                Add Print Ready Designs to your home screen today and keep your favorite free tools just one tap away.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0 w-full sm:w-auto">
              <Link
                href="/"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs shadow-sm transition-all duration-150 flex-1 sm:flex-initial"
              >
                <span>Open Print Ready Designs</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/tools"
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white dark:bg-surface-800 hover:bg-surface-50 dark:hover:bg-surface-700 text-surface-800 dark:text-surface-100 border border-surface-200 dark:border-surface-700 font-semibold text-xs transition-all duration-150"
              >
                <span>Explore All Free Tools</span>
              </Link>
            </div>
          </section>
        ) : (
          <section
            aria-label="Companion Utility"
            className="rounded-2xl bg-gradient-to-r from-brand-50 to-indigo-50/70 dark:from-brand-950/50 dark:to-indigo-950/40 border border-brand-200 dark:border-brand-800/80 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-700 dark:text-brand-300">
                <Wrench className="w-3.5 h-3.5" />
                <span>Official Free Online Tool</span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-surface-900 dark:text-surface-100">
                {guide.relatedTool.name}
              </h2>
              <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-300 max-w-xl leading-relaxed">
                {guide.relatedTool.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0 w-full sm:w-auto">
              <Link
                href={guide.relatedTool.route}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs shadow-sm transition-all duration-150 flex-1 sm:flex-initial"
              >
                <span>
                  {guide.slug === "whatsapp-image-to-clean-pdf"
                    ? "Convert WhatsApp Images to PDF — Free"
                    : guide.slug === "design-school-college-project-front-page"
                      ? "Create Your Project Cover — Free"
                      : guide.slug === "create-bengali-question-paper-english-keyboard"
                        ? "Create Multilingual Question Paper — Free"
                        : "Open Tool Now"}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              {(guide.slug === "whatsapp-image-to-clean-pdf" ||
                guide.slug === "design-school-college-project-front-page") && (
                <Link
                  href="/tools"
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white dark:bg-surface-800 hover:bg-surface-50 dark:hover:bg-surface-700 text-surface-800 dark:text-surface-100 border border-surface-200 dark:border-surface-700 font-semibold text-xs transition-all duration-150"
                >
                  <span>
                    {guide.slug === "design-school-college-project-front-page"
                      ? "Explore More Free Design Tools"
                      : "Explore More Free Document Tools"}
                  </span>
                </Link>
              )}
            </div>
          </section>
        )}

        {/* Introduction */}
        <section className="prose dark:prose-invert max-w-none space-y-3">
          {guide.introductionHeading && (
            <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
              {guide.introductionHeading}
            </h2>
          )}
          {guide.introductionParagraphs && guide.introductionParagraphs.length > 0 ? (
            guide.introductionParagraphs.map((para, idx) => (
              <p
                key={idx}
                className="text-base sm:text-lg text-surface-700 dark:text-surface-300 leading-relaxed font-normal"
              >
                {para}
              </p>
            ))
          ) : (
            <p className="text-base sm:text-lg text-surface-700 dark:text-surface-300 leading-relaxed font-normal">
              {guide.introduction}
            </p>
          )}
        </section>

        {/* Visual Step-by-Step Guide Image (After Intro — Default) */}
        {guide.visualGuide && guide.visualGuidePlacement !== "after-specs" && (
          <VisualGuide
            src={guide.visualGuide.src}
            width={guide.visualGuide.width}
            height={guide.visualGuide.height}
            alt={guide.visualGuide.alt}
            heading={guide.visualGuide.heading}
            description={guide.visualGuide.description}
            caption={guide.visualGuide.caption}
            enableFullscreen={guide.visualGuide.enableFullscreen}
          />
        )}

        {/* Table of Contents (When Present) */}
        {guide.tableOfContents && guide.tableOfContents.length > 0 && (
          <nav
            aria-label="Table of Contents"
            className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-3"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-surface-900 dark:text-surface-100">
              <List className="w-4 h-4 text-brand-600 dark:text-brand-400" />
              <span>On This Page</span>
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm">
              {guide.tableOfContents.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="inline-flex items-center gap-1.5 text-surface-600 dark:text-surface-300 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                  >
                    <ChevronRight className="w-3.5 h-3.5 text-brand-500 shrink-0" />
                    <span>{item.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {/* What You Can Do With This Tool (When Present) */}
        {guide.capabilities && guide.capabilities.length > 0 && (
          <section
            id="what-you-can-do"
            aria-label="What You Can Do With This Tool"
            className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-6 shadow-xs space-y-4"
          >
            <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
              What You Can Do With This Tool
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm text-surface-700 dark:text-surface-300">
              {guide.capabilities.map((cap, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>{cap}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Before You Get Started (When Present) */}
        {guide.beforeYouStart && (
          <section
            id="before-you-get-started"
            aria-label="Before You Get Started"
            className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-6 shadow-xs space-y-4"
          >
            <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
              Before You Get Started
            </h2>
            <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-300 leading-relaxed">
              {guide.beforeYouStart.summary}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="bg-surface-50 dark:bg-surface-800/60 p-3.5 rounded-xl border border-surface-200/60 dark:border-surface-700/60">
                <dt className="text-[11px] uppercase tracking-wider font-semibold text-surface-400">
                  Supported Image Formats
                </dt>
                <dd className="text-xs sm:text-sm font-semibold text-surface-900 dark:text-surface-100 mt-1">
                  {guide.beforeYouStart.supportedFormats.join(", ")}
                </dd>
              </div>
              <div className="bg-surface-50 dark:bg-surface-800/60 p-3.5 rounded-xl border border-surface-200/60 dark:border-surface-700/60">
                <dt className="text-[11px] uppercase tracking-wider font-semibold text-surface-400">
                  Maximum File Size
                </dt>
                <dd className="text-xs sm:text-sm font-semibold text-surface-900 dark:text-surface-100 mt-1">
                  {guide.beforeYouStart.maxFileSize}
                </dd>
              </div>
              <div className="bg-surface-50 dark:bg-surface-800/60 p-3.5 rounded-xl border border-surface-200/60 dark:border-surface-700/60">
                <dt className="text-[11px] uppercase tracking-wider font-semibold text-surface-400">
                  Maximum Batch
                </dt>
                <dd className="text-xs sm:text-sm font-semibold text-surface-900 dark:text-surface-100 mt-1">
                  {guide.beforeYouStart.maxBatch}
                </dd>
              </div>
            </div>
            {guide.beforeYouStart.note && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>{guide.beforeYouStart.note}</span>
              </p>
            )}
          </section>
        )}

        {/* Perspective Explanation Section (When Present) */}
        {guide.perspectiveExplanation && (
          <section
            aria-label="Perspective Geometry Explanation"
            className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-5"
          >
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                Core Geometry Concepts
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
                {guide.perspectiveExplanation.heading}
              </h2>
              <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-300 leading-relaxed">
                {guide.perspectiveExplanation.description}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              {guide.perspectiveExplanation.differences.map((diff, idx) => (
                <div
                  key={idx}
                  className="bg-surface-50 dark:bg-surface-800/60 p-4 sm:p-5 rounded-xl border border-surface-200/70 dark:border-surface-700/70 space-y-2"
                >
                  <h3 className="text-sm font-bold text-surface-900 dark:text-surface-100">
                    {diff.title}
                  </h3>
                  <p className="text-xs text-surface-600 dark:text-surface-400 leading-relaxed">
                    {diff.explanation}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Visual Workflow Diagram Pipeline (When Present) */}
        {guide.visualDiagrams && guide.visualDiagrams.length > 0 && (
          <section
            aria-label="Visual Processing Pipeline"
            className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6"
          >
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                Visual Inspection
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
                Document Straightening Visual Workflow
              </h2>
              <p className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">
                How four-point projective geometry maps angled smartphone camera pixels into a calibrated flat document rectangle:
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {guide.visualDiagrams.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-surface-50 dark:bg-surface-800/60 p-4 rounded-xl border border-surface-200/70 dark:border-surface-700/70 flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-brand-600 dark:text-brand-400">
                        {item.step}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-surface-200 dark:bg-surface-700 text-surface-700 dark:text-surface-300">
                        {item.badge}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-surface-900 dark:text-surface-100">
                      {item.title}
                    </h3>
                    <p className="text-xs text-surface-600 dark:text-surface-400 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Key Specifications Grid */}
        {guide.keySpecs && guide.keySpecs.length > 0 && (
          <section
            aria-label="Technical Specifications"
            className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-6 shadow-xs space-y-4"
          >
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-brand-600 dark:text-brand-400" />
              <h2 className="text-base sm:text-lg font-bold text-surface-900 dark:text-surface-100">
                Key Standards & Specifications
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {guide.keySpecs.map((spec, i) => (
                <div
                  key={i}
                  className="bg-surface-50 dark:bg-surface-800/60 p-3.5 rounded-xl border border-surface-200/60 dark:border-surface-700/60"
                >
                  <dt className="text-[11px] uppercase tracking-wider font-semibold text-surface-400 dark:text-surface-400">
                    {spec.label}
                  </dt>
                  <dd className="text-xs sm:text-sm font-semibold text-surface-900 dark:text-surface-100 mt-1">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Visual Step-by-Step Guide Image (After Specs) */}
        {guide.visualGuide && guide.visualGuidePlacement === "after-specs" && (
          <div className="space-y-4">
            <VisualGuide
              src={guide.visualGuide.src}
              width={guide.visualGuide.width}
              height={guide.visualGuide.height}
              alt={guide.visualGuide.alt}
              heading={guide.visualGuide.heading}
              description={guide.visualGuide.description}
              caption={guide.visualGuide.caption}
              enableFullscreen={guide.visualGuide.enableFullscreen}
            />
            {guide.visualGuideClarification && (
              <div className="flex items-start gap-2.5 p-4 rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/60 text-xs sm:text-sm text-amber-900 dark:text-amber-300 leading-relaxed">
                <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-semibold block">
                    {guide.visualGuideClarification.title}
                  </strong>
                  <span>{guide.visualGuideClarification.description}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Understand the Four Language Controls (When Present) */}
        {guide.languageControls && (
          <section
            aria-label={guide.languageControls.heading}
            className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-5"
          >
            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
                {guide.languageControls.heading}
              </h2>
              {guide.languageControls.description && (
                <p className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">
                  {guide.languageControls.description}
                </p>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {guide.languageControls.items.map((ctrl, idx) => (
                <div
                  key={idx}
                  className="bg-surface-50 dark:bg-surface-800/60 p-4 sm:p-5 rounded-xl border border-surface-200/70 dark:border-surface-700/70 space-y-1.5"
                >
                  <h3 className="text-sm font-bold text-surface-900 dark:text-surface-100">
                    {ctrl.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-300 leading-relaxed">
                    {ctrl.description}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Supported Languages Registry List (When Present) */}
        {guide.supportedLanguagesSection && (
          <section
            aria-label={guide.supportedLanguagesSection.heading}
            className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-4"
          >
            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
                {guide.supportedLanguagesSection.heading}
              </h2>
              {guide.supportedLanguagesSection.description && (
                <p className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">
                  {guide.supportedLanguagesSection.description}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {LANGUAGE_REGISTRY.map((lang) => (
                <span
                  key={lang.id}
                  className="px-2.5 py-1 rounded-full text-xs font-medium bg-brand-50 dark:bg-brand-950/50 text-brand-800 dark:text-brand-200 border border-brand-200/80 dark:border-brand-800/70"
                >
                  {lang.englishName} ({lang.nativeName})
                </span>
              ))}
            </div>
            {guide.supportedLanguagesSection.note && (
              <p className="text-xs text-surface-500 dark:text-surface-400 leading-relaxed">
                {guide.supportedLanguagesSection.note}
              </p>
            )}
          </section>
        )}

        {/* Visual Step-by-Step Guide Group (After Specs) */}
        {guide.visualGuideGroup &&
          guide.visualGuideGroup.placement === "after-specs" &&
          guide.visualGuideGroup.items.length > 0 && (
            <section
              aria-label={guide.visualGuideGroup.heading}
              className="space-y-6"
            >
              <div className="space-y-1.5">
                <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
                  {guide.visualGuideGroup.heading}
                </h2>
                {guide.visualGuideGroup.description && (
                  <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-400 leading-relaxed">
                    {guide.visualGuideGroup.description}
                  </p>
                )}
                <p className="text-xs font-medium text-brand-700 dark:text-brand-300">
                  Tap or click any image to zoom and view detailed instructions.
                </p>
              </div>

              <div className="space-y-6">
                {guide.visualGuideGroup.items.map((item, idx) => (
                  <VisualGuide
                    key={idx}
                    src={item.src}
                    width={item.width}
                    height={item.height}
                    alt={item.alt}
                    heading={item.title}
                    caption={item.caption}
                    enableFullscreen={item.enableFullscreen}
                  />
                ))}
              </div>
            </section>
          )}

        {/* Platform-Specific Install Guides (When Present) */}
        {guide.platformGuides && guide.platformGuides.length > 0 ? (
          <div className="space-y-8">
            {guide.platformGuides.map((platform, pIdx) => (
              <section key={pIdx} aria-label={platform.heading} className="space-y-4">
                <div className="space-y-1">
                  <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
                    {platform.heading}
                  </h2>
                  {platform.description && (
                    <p className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">
                      {platform.description}
                    </p>
                  )}
                </div>

                <div className="space-y-4">
                  {platform.steps.map((step, sIdx) => (
                    <div
                      key={sIdx}
                      className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-2.5"
                    >
                      <h3 className="text-base sm:text-lg font-bold text-surface-900 dark:text-surface-100">
                        {step.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-300 leading-relaxed">
                        {step.description}
                      </p>
                      {step.bullets && step.bullets.length > 0 && (
                        <ul className="list-disc list-inside space-y-1 text-xs sm:text-sm text-surface-600 dark:text-surface-300 pt-1">
                          {step.bullets.map((b, bIdx) => (
                            <li key={bIdx}>{b}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          /* Step-by-Step Instructions */
          <section id="step-by-step-instructions" aria-label="Step by Step Instructions" className="space-y-6">
          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
              Step-by-Step Instructions
            </h2>
            <p className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">
              Follow these practical steps to prepare and export your files with high accuracy.
            </p>
          </div>

          <div className="space-y-6">
            {guide.steps.map((step) => (
              <div
                key={step.stepNumber}
                className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-6 shadow-xs space-y-4 relative"
              >
                <div className="flex items-start gap-4">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-brand-600 text-white font-extrabold text-sm shrink-0 shadow-xs">
                    {step.stepNumber}
                  </span>
                  <div className="space-y-2 flex-1">
                    <h3 className="text-base sm:text-lg font-bold text-surface-900 dark:text-surface-100">
                      {step.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-300 leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </div>

                {step.tip && (
                  <div className="ml-12 flex items-start gap-2.5 p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-300 leading-relaxed">
                    <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="font-semibold">Pro Tip: </strong>
                      <span>{step.tip}</span>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {guide.saveReminder && (
            <div className="rounded-2xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 p-5 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-amber-900 dark:text-amber-200">
                  {guide.saveReminder.heading}
                </h3>
                <p className="text-xs sm:text-sm text-amber-800 dark:text-amber-300 leading-relaxed">
                  {guide.saveReminder.description}
                </p>
              </div>
            </div>
          )}

          {guide.slug === "whatsapp-image-to-clean-pdf" && (
            <div className="rounded-2xl bg-surface-100/80 dark:bg-surface-900 border border-surface-200 dark:border-surface-800 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <p className="text-xs sm:text-sm font-medium text-surface-700 dark:text-surface-300">
                Ready to try these six steps on your own WhatsApp document photos?
              </p>
              <Link
                href={guide.relatedTool.route}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs shadow-sm transition-all duration-150 shrink-0"
              >
                <span>Convert WhatsApp Images to PDF — Free</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </section>
        )}

        {/* Phonetic Input Examples Table (When Present) */}
        {guide.phoneticExamples && (
          <section
            aria-label={guide.phoneticExamples.heading}
            className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-4"
          >
            <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
              {guide.phoneticExamples.heading}
            </h2>
            <div className="overflow-x-auto rounded-xl border border-surface-200/80 dark:border-surface-800">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-surface-100 dark:bg-surface-800/80 text-surface-700 dark:text-surface-300 font-bold border-b border-surface-200/80 dark:border-surface-800">
                  <tr>
                    <th scope="col" className="p-3.5 sm:p-4">Language</th>
                    <th scope="col" className="p-3.5 sm:p-4">Phonetic input</th>
                    <th scope="col" className="p-3.5 sm:p-4">Intended output</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-100 dark:divide-surface-800/60">
                  {guide.phoneticExamples.rows.map((row, idx) => (
                    <tr
                      key={idx}
                      className={idx % 2 === 0 ? "bg-white dark:bg-surface-900" : "bg-surface-50/60 dark:bg-surface-850"}
                    >
                      <td className="p-3.5 sm:p-4 font-semibold text-surface-900 dark:text-surface-100">
                        {row.language}
                      </td>
                      <td className="p-3.5 sm:p-4 font-mono text-surface-600 dark:text-surface-300">
                        {row.input}
                      </td>
                      <td className="p-3.5 sm:p-4 font-semibold text-brand-700 dark:text-brand-300">
                        {row.output}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {guide.phoneticExamples.note && (
              <p className="text-xs text-surface-500 dark:text-surface-400">
                {guide.phoneticExamples.note}
              </p>
            )}
          </section>
        )}

        {/* Bilingual Question Paper Workflow & Examples (When Present) */}
        {guide.bilingualWorkflow && (
          <section
            aria-label={guide.bilingualWorkflow.heading}
            className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6"
          >
            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
                {guide.bilingualWorkflow.heading}
              </h2>
              {guide.bilingualWorkflow.description && (
                <p className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">
                  {guide.bilingualWorkflow.description}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {guide.bilingualWorkflow.steps.map((bStep, idx) => (
                <div
                  key={idx}
                  className="bg-surface-50 dark:bg-surface-800/60 p-4 sm:p-5 rounded-xl border border-surface-200/70 dark:border-surface-700/70 space-y-1.5"
                >
                  <h3 className="text-sm font-bold text-surface-900 dark:text-surface-100">
                    {bStep.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-300 leading-relaxed">
                    {bStep.description}
                  </p>
                </div>
              ))}
            </div>

            <div className="space-y-3 pt-2 border-t border-surface-100 dark:border-surface-800">
              <h3 className="text-base font-bold text-surface-900 dark:text-surface-100">
                {guide.bilingualWorkflow.examples.heading}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {guide.bilingualWorkflow.examples.items.map((ex, idx) => (
                  <div
                    key={idx}
                    className="bg-surface-50 dark:bg-surface-800/60 p-4 rounded-xl border border-surface-200/70 dark:border-surface-700/70 space-y-1.5 text-xs sm:text-sm"
                  >
                    <p className="font-bold text-surface-900 dark:text-surface-100">{ex.label}</p>
                    <p className="text-surface-800 dark:text-surface-200">{ex.primary}</p>
                    <p className="text-brand-700 dark:text-brand-300 font-medium">{ex.secondary}</p>
                    <p className="text-xs text-surface-500 dark:text-surface-400 pt-1">{ex.note}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Preserved Bengali-Specific Instructions (When Present) */}
        {guide.bengaliSection && (
          <section
            aria-label={guide.bengaliSection.heading}
            className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-4"
          >
            <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
              {guide.bengaliSection.heading}
            </h2>
            <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-300 leading-relaxed">
              {guide.bengaliSection.description}
            </p>
            <ul className="space-y-2 text-xs sm:text-sm text-surface-700 dark:text-surface-300">
              {guide.bengaliSection.points.map((pt, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Additional Features Explained (When Present) */}
        {guide.additionalFeatures && guide.additionalFeatures.items.length > 0 && (
          <section
            aria-label={guide.additionalFeatures.heading}
            className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6"
          >
            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
                {guide.additionalFeatures.heading}
              </h2>
              {guide.additionalFeatures.description && (
                <p className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">
                  {guide.additionalFeatures.description}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {guide.additionalFeatures.items.map((feat, idx) => (
                <div
                  key={idx}
                  className="bg-surface-50 dark:bg-surface-800/60 p-4 sm:p-5 rounded-xl border border-surface-200/70 dark:border-surface-700/70 space-y-2"
                >
                  <h3 className="text-sm font-bold text-surface-900 dark:text-surface-100">
                    {feat.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-300 leading-relaxed">
                    {feat.description}
                  </p>
                  {feat.bullets && feat.bullets.length > 0 && (
                    <ul className="list-disc list-inside space-y-1 text-xs text-surface-600 dark:text-surface-400 pt-1">
                      {feat.bullets.map((b, bIdx) => (
                        <li key={bIdx}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>

            {guide.additionalFeatures.reminder && (
              <div className="flex items-start gap-2.5 p-4 rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/60 text-xs sm:text-sm text-amber-900 dark:text-amber-300">
                <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <strong className="font-semibold block">
                    {guide.additionalFeatures.reminder.title}
                  </strong>
                  <ul className="list-disc list-inside space-y-0.5">
                    {guide.additionalFeatures.reminder.points.map((pt, pIdx) => (
                      <li key={pIdx}>{pt}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Printer Configuration Section (When Present) */}
        {guide.printerSetupSection && (
          <section
            aria-label={guide.printerSetupSection.heading}
            className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6"
          >
            <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
              {guide.printerSetupSection.heading}
            </h2>

            <div className="space-y-4">
              {guide.printerSetupSection.steps.map((pStep, idx) => (
                <div
                  key={idx}
                  className="bg-surface-50 dark:bg-surface-800/60 p-4 sm:p-5 rounded-xl border border-surface-200/70 dark:border-surface-700/70 space-y-1.5"
                >
                  <h3 className="text-sm sm:text-base font-bold text-surface-900 dark:text-surface-100">
                    {pStep.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-300 leading-relaxed">
                    {pStep.description}
                  </p>
                  {pStep.note && (
                    <p className="text-xs text-surface-500 dark:text-surface-400 italic pt-1">
                      {pStep.note}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {/* Paper Size Matching Table */}
            <div className="space-y-2">
              <div className="overflow-x-auto rounded-xl border border-surface-200/80 dark:border-surface-800">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-surface-100 dark:bg-surface-800/80 text-surface-700 dark:text-surface-300 font-bold border-b border-surface-200/80 dark:border-surface-800">
                    <tr>
                      <th scope="col" className="p-3.5 sm:p-4">Downloaded PDF sheet</th>
                      <th scope="col" className="p-3.5 sm:p-4">Required printer paper size</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-100 dark:divide-surface-800/60">
                    {guide.printerSetupSection.paperSizeTable.rows.map((row, idx) => (
                      <tr
                        key={idx}
                        className={idx % 2 === 0 ? "bg-white dark:bg-surface-900" : "bg-surface-50/60 dark:bg-surface-850"}
                      >
                        <td className="p-3.5 sm:p-4 font-semibold text-surface-900 dark:text-surface-100">
                          {row.pdfSheet}
                        </td>
                        <td className="p-3.5 sm:p-4 text-surface-600 dark:text-surface-300">
                          {row.printerPaperSize}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {guide.printerSetupSection.paperSizeTable.note && (
                <p className="text-xs text-surface-500 dark:text-surface-400">
                  {guide.printerSetupSection.paperSizeTable.note}
                </p>
              )}
            </div>

            {/* Final Printing Check */}
            <div className="bg-surface-50 dark:bg-surface-800/60 p-5 rounded-xl border border-surface-200/70 dark:border-surface-700/70 space-y-3">
              <h3 className="text-sm sm:text-base font-bold text-surface-900 dark:text-surface-100">
                {guide.printerSetupSection.finalChecklist.heading}
              </h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm text-surface-700 dark:text-surface-300">
                {guide.printerSetupSection.finalChecklist.items.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              {guide.printerSetupSection.finalChecklist.notes.length > 0 && (
                <div className="pt-2 border-t border-surface-200/70 dark:border-surface-700/70 space-y-1 text-xs text-surface-600 dark:text-surface-400">
                  {guide.printerSetupSection.finalChecklist.notes.map((n, idx) => (
                    <p key={idx}>{n}</p>
                  ))}
                </div>
              )}
            </div>

            {/* Important Printing Tip */}
            <div className="flex items-start gap-2.5 p-4 rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/60 text-xs sm:text-sm text-amber-900 dark:text-amber-300 leading-relaxed">
              <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong className="font-semibold">{guide.printerSetupSection.importantTip.title}: </strong>
                <span>{guide.printerSetupSection.importantTip.description}</span>
              </div>
            </div>

            {/* Official Printing References */}
            <div className="pt-2 border-t border-surface-100 dark:border-surface-800 space-y-1.5 text-xs">
              <p className="font-semibold text-surface-700 dark:text-surface-300">
                Official Printing References:
              </p>
              <ul className="space-y-1">
                {guide.printerSetupSection.references.map((ref, idx) => (
                  <li key={idx}>
                    <a
                      href={ref.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-brand-600 dark:text-brand-400 hover:underline"
                    >
                      {ref.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* Benefits Feature Cards (When Present) */}
        {guide.benefits && guide.benefits.items.length > 0 && (
          <section aria-label={guide.benefits.heading} className="space-y-4">
            <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
              {guide.benefits.heading}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {guide.benefits.items.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-5 shadow-xs space-y-1.5"
                >
                  <h3 className="text-sm font-bold text-surface-900 dark:text-surface-100 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0" />
                    <span>{item.title}</span>
                  </h3>
                  <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-400 leading-relaxed pl-6">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Quick Edit vs Advanced Design Comparison (When Present) */}
        {guide.modeComparison && (
          <section
            aria-label={guide.modeComparison.heading}
            className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-4"
          >
            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
                {guide.modeComparison.heading}
              </h2>
              {guide.modeComparison.description && (
                <p className="text-xs sm:text-sm text-surface-500 dark:text-surface-400 leading-relaxed">
                  {guide.modeComparison.description}
                </p>
              )}
            </div>

            <div className="overflow-x-auto rounded-xl border border-surface-200/80 dark:border-surface-800">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-surface-100 dark:bg-surface-800/80 text-surface-700 dark:text-surface-300 font-bold border-b border-surface-200/80 dark:border-surface-800">
                  <tr>
                    <th scope="col" className="p-3.5 sm:p-4">{guide.modeComparison.leftTitle}</th>
                    <th scope="col" className="p-3.5 sm:p-4 text-brand-600 dark:text-brand-400">
                      {guide.modeComparison.rightTitle}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-100 dark:divide-surface-800/60">
                  {guide.modeComparison.rows.map((row, idx) => (
                    <tr
                      key={idx}
                      className={idx % 2 === 0 ? "bg-white dark:bg-surface-900" : "bg-surface-50/60 dark:bg-surface-850"}
                    >
                      <td className="p-3.5 sm:p-4 text-surface-700 dark:text-surface-200">
                        {row.left}
                      </td>
                      <td className="p-3.5 sm:p-4 text-surface-700 dark:text-surface-200">
                        {row.right}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Supported Use Cases (When Present) */}
        {guide.useCases && guide.useCases.items.length > 0 && (
          <section
            aria-label={guide.useCases.heading}
            className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-4"
          >
            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
                {guide.useCases.heading}
              </h2>
              {guide.useCases.description && (
                <p className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">
                  {guide.useCases.description}
                </p>
              )}
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm text-surface-700 dark:text-surface-300">
              {guide.useCases.items.map((item, idx) => (
                <li key={idx} className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Helpful Design & Printing Tips (When Present) */}
        {guide.helpfulTips && guide.helpfulTips.items.length > 0 && (
          <section
            aria-label={guide.helpfulTips.heading}
            className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-4"
          >
            <div className="flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-amber-500 shrink-0" />
              <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
                {guide.helpfulTips.heading}
              </h2>
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm text-surface-700 dark:text-surface-300">
              {guide.helpfulTips.items.map((tip, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Multilingual Design Support (When Present) */}
        {guide.multilingualSupport && (
          <section
            aria-label={guide.multilingualSupport.heading}
            className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-6 shadow-xs space-y-2"
          >
            <h2 className="text-lg sm:text-xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
              {guide.multilingualSupport.heading}
            </h2>
            <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-300 leading-relaxed">
              {guide.multilingualSupport.description}
            </p>
          </section>
        )}

        {/* Best Settings for Different Document Types (When Present) */}
        {guide.documentTypeSettings && (
          <section
            id="best-settings-document-types"
            aria-label={guide.documentTypeSettings.heading}
            className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-4"
          >
            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
                {guide.documentTypeSettings.heading}
              </h2>
              {guide.documentTypeSettings.description && (
                <p className="text-xs sm:text-sm text-surface-500 dark:text-surface-400 leading-relaxed">
                  {guide.documentTypeSettings.description}
                </p>
              )}
            </div>

            <div className="overflow-x-auto rounded-xl border border-surface-200/80 dark:border-surface-800">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-surface-100 dark:bg-surface-800/80 text-surface-700 dark:text-surface-300 font-bold border-b border-surface-200/80 dark:border-surface-800">
                  <tr>
                    <th scope="col" className="p-3.5 sm:p-4">Document type</th>
                    <th scope="col" className="p-3.5 sm:p-4">Recommended approach</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-100 dark:divide-surface-800/60">
                  {guide.documentTypeSettings.rows.map((row, idx) => (
                    <tr
                      key={idx}
                      className={idx % 2 === 0 ? "bg-white dark:bg-surface-900" : "bg-surface-50/60 dark:bg-surface-850"}
                    >
                      <td className="p-3.5 sm:p-4 font-semibold text-surface-900 dark:text-surface-100">
                        {row.documentType}
                      </td>
                      <td className="p-3.5 sm:p-4 text-surface-600 dark:text-surface-300">
                        {row.recommendedApproach}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Original PDF vs Compressed PDF (When Present) */}
        {guide.pdfComparison && (
          <section
            id="original-vs-compressed-pdf"
            aria-label={guide.pdfComparison.heading}
            className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-5"
          >
            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
                {guide.pdfComparison.heading}
              </h2>
              {guide.pdfComparison.description && (
                <p className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">
                  {guide.pdfComparison.description}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-surface-50 dark:bg-surface-800/60 p-5 rounded-xl border border-surface-200/70 dark:border-surface-700/70 space-y-3">
                <h3 className="text-base font-bold text-surface-900 dark:text-surface-100">
                  {guide.pdfComparison.original.title}
                </h3>
                <p className="text-xs font-semibold uppercase tracking-wider text-surface-500 dark:text-surface-400">
                  Best for:
                </p>
                <ul className="space-y-1.5 text-xs sm:text-sm text-surface-600 dark:text-surface-300">
                  {guide.pdfComparison.original.bestFor.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-surface-50 dark:bg-surface-800/60 p-5 rounded-xl border border-surface-200/70 dark:border-surface-700/70 space-y-3">
                <h3 className="text-base font-bold text-surface-900 dark:text-surface-100">
                  {guide.pdfComparison.compressed.title}
                </h3>
                <p className="text-xs font-semibold uppercase tracking-wider text-surface-500 dark:text-surface-400">
                  Best for:
                </p>
                <ul className="space-y-1.5 text-xs sm:text-sm text-surface-600 dark:text-surface-300">
                  {guide.pdfComparison.compressed.bestFor.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-surface-500 dark:text-surface-400 pt-2 border-t border-surface-200/70 dark:border-surface-700/70 leading-relaxed">
                  {guide.pdfComparison.compressed.note}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Common Problems & Solutions (When Present) */}
        {guide.troubleshooting && guide.troubleshooting.items.length > 0 && (
          <section id="common-problems-solutions" aria-label={guide.troubleshooting.heading} className="space-y-4">
            <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
              {guide.troubleshooting.heading}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {guide.troubleshooting.items.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-5 shadow-xs space-y-2"
                >
                  <h3 className="text-sm font-bold text-surface-900 dark:text-surface-100">
                    {item.problem}
                  </h3>
                  <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-400 leading-relaxed">
                    {item.solution}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Supported Documents & Use Cases (When Present) */}
        {guide.supportedDocuments && (
          <section
            aria-label="Supported Documents"
            className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-5"
          >
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                Document Formats
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
                {guide.supportedDocuments.heading}
              </h2>
              <p className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">
                {guide.supportedDocuments.description}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
              {guide.supportedDocuments.items.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-surface-50 dark:bg-surface-800/60 p-4 rounded-xl border border-surface-200/70 dark:border-surface-700/70 space-y-1.5"
                >
                  <h3 className="text-xs sm:text-sm font-bold text-surface-900 dark:text-surface-100 flex items-center gap-2">
                    <FileCheck className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0" />
                    <span>{item.name}</span>
                  </h3>
                  <p className="text-xs text-surface-600 dark:text-surface-400 leading-relaxed pl-6">
                    {item.useCase}
                  </p>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-surface-400 dark:text-surface-500 italic pt-2 border-t border-surface-100 dark:border-surface-800">
              {guide.supportedDocuments.disclaimer}
            </p>
          </section>
        )}

        {/* Comparison Table: Ordinary Crop vs Perspective Correction (When Present) */}
        {guide.comparisonTable && (
          <section
            aria-label="Comparison Table"
            className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-5"
          >
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                Feature Comparison
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
                {guide.comparisonTable.heading}
              </h2>
              <p className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">
                {guide.comparisonTable.description}
              </p>
            </div>

            <div className="overflow-x-auto rounded-xl border border-surface-200/80 dark:border-surface-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-100 dark:bg-surface-800/80 text-surface-700 dark:text-surface-300 font-bold border-b border-surface-200/80 dark:border-surface-800">
                  <tr>
                    <th scope="col" className="p-3.5 sm:p-4">Editing Challenge</th>
                    <th scope="col" className="p-3.5 sm:p-4">Ordinary Image Crop</th>
                    <th scope="col" className="p-3.5 sm:p-4 text-brand-600 dark:text-brand-400">4-Corner Homography</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-100 dark:divide-surface-800/60">
                  {guide.comparisonTable.rows.map((row, idx) => (
                    <tr
                      key={idx}
                      className={idx % 2 === 0 ? "bg-white dark:bg-surface-900" : "bg-surface-50/60 dark:bg-surface-850"}
                    >
                      <td className="p-3.5 sm:p-4 font-semibold text-surface-900 dark:text-surface-100">
                        {row.feature}
                      </td>
                      <td className="p-3.5 sm:p-4 text-surface-600 dark:text-surface-400">
                        {row.ordinaryCrop}
                      </td>
                      <td className="p-3.5 sm:p-4 font-medium text-emerald-700 dark:text-emerald-400">
                        {row.perspectiveCorrection}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Common Mistakes & Practical Tips */}
        {guide.commonMistakes && guide.commonMistakes.length > 0 && (
          <section aria-label="Common Mistakes" className="space-y-5">
            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
                Common Mistakes to Avoid
              </h2>
              <p className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">
                Ensure perfect print results and official compliance by avoiding these frequent pitfalls.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {guide.commonMistakes.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-rose-600 dark:text-rose-400">
                      <XCircle className="w-4 h-4 shrink-0" />
                      <span>Mistake</span>
                    </div>
                    <p className="text-xs font-semibold text-surface-900 dark:text-surface-100">
                      {item.mistake}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-surface-100 dark:border-surface-800/80 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>The Fix</span>
                    </div>
                    <p className="text-xs text-surface-600 dark:text-surface-400 leading-relaxed">
                      {item.fix}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Output Formats & Quality Section (When Present) */}
        {guide.outputAndQuality && (
          <section
            aria-label="Output Formats and Quality"
            className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-5"
          >
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                Technical Output Specifications
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
                {guide.outputAndQuality.heading}
              </h2>
              <p className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">
                {guide.outputAndQuality.description}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {guide.outputAndQuality.formats.map((fmt, idx) => (
                <div
                  key={idx}
                  className="bg-surface-50 dark:bg-surface-800/60 p-4 sm:p-5 rounded-xl border border-surface-200/70 dark:border-surface-700/70 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                    <h3 className="text-sm font-bold text-surface-900 dark:text-surface-100">
                      {fmt.format}
                    </h3>
                  </div>
                  <p className="text-xs text-surface-600 dark:text-surface-400 leading-relaxed">
                    {fmt.details}
                  </p>
                  <p className="text-[11px] font-semibold text-brand-700 dark:text-brand-300">
                    {fmt.suitability}
                  </p>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-surface-100/80 dark:bg-surface-800/80 border border-surface-200/80 dark:border-surface-700/80 text-xs text-surface-700 dark:text-surface-300 leading-relaxed flex items-start gap-2.5">
              <Info className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0 mt-0.5" />
              <span>{guide.outputAndQuality.searchableTextNote}</span>
            </div>
          </section>
        )}

        {/* Privacy & In-Browser Processing (When Present) */}
        {guide.privacyAndProcessing && (
          <section
            id="privacy-and-security"
            aria-label="Client-Side Privacy"
            className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-5"
          >
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Architectural Privacy Guarantee
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
                {guide.privacyAndProcessing.heading}
              </h2>
              <p className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">
                {guide.privacyAndProcessing.description}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {guide.privacyAndProcessing.points.map((pt, idx) => (
                <div
                  key={idx}
                  className="bg-emerald-50/40 dark:bg-emerald-950/20 p-4 sm:p-5 rounded-xl border border-emerald-200/60 dark:border-emerald-800/60 space-y-2"
                >
                  <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300 font-bold text-xs">
                    <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>{pt.title}</span>
                  </div>
                  <p className="text-xs text-surface-600 dark:text-surface-400 leading-relaxed">
                    {pt.detail}
                  </p>
                </div>
              ))}
            </div>

            {guide.slug === "whatsapp-image-to-clean-pdf" && (
              <p className="text-xs text-surface-500 dark:text-surface-400 pt-2 border-t border-surface-100 dark:border-surface-800 leading-relaxed">
                Local document processing applies to the converter workspace itself and is distinct from standard website navigation or third-party scripts. Read our{" "}
                <Link href="/privacy" className="font-semibold text-brand-600 dark:text-brand-400 hover:underline">
                  Privacy Policy
                </Link>{" "}
                for full details.
              </p>
            )}
          </section>
        )}

        {/* Frequently Asked Questions */}
        {guide.faqs && guide.faqs.length > 0 && (
          <section id="frequently-asked-questions" aria-label="Frequently Asked Questions" className="space-y-5">
            <div className="flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {guide.faqs.map((faq, i) => (
                <div
                  key={i}
                  className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-5 shadow-xs space-y-2"
                >
                  <h3 className="text-xs sm:text-sm font-bold text-surface-900 dark:text-surface-100 flex items-start gap-2">
                    <span className="text-brand-600 dark:text-brand-400 font-extrabold shrink-0">Q:</span>
                    <span>{faq.question}</span>
                  </h3>
                  <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-400 leading-relaxed pl-5">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Bottom CTA Block */}
        {guide.slug === "install-mobile-app" ? (
          <section
            aria-label="Open Print Ready Designs"
            className="rounded-2xl bg-gradient-to-r from-brand-600 to-indigo-600 text-white p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6"
          >
            <div className="space-y-1.5 text-center sm:text-left">
              <h2 className="text-lg sm:text-xl font-bold">
                Add Print Ready Designs to your home screen today
              </h2>
              <p className="text-xs sm:text-sm text-brand-100 max-w-lg leading-relaxed">
                Add Print Ready Designs to your home screen today and keep your favorite free tools just one tap away.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
              <Link
                href="/"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-surface-50 text-brand-700 font-bold text-xs sm:text-sm shadow-xs transition-all duration-150 shrink-0"
              >
                <span>Open Print Ready Designs</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/tools"
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs sm:text-sm transition-all duration-150 shrink-0"
              >
                <span>Explore All Free Tools</span>
              </Link>
            </div>
          </section>
        ) : (
          <section
            aria-label="Ready to Start"
            className="rounded-2xl bg-gradient-to-r from-brand-600 to-indigo-600 text-white p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6"
          >
            <div className="space-y-1.5 text-center sm:text-left">
              <h2 className="text-lg sm:text-xl font-bold">
                Ready to process your {guide.category.toLowerCase()}?
              </h2>
              <p className="text-xs sm:text-sm text-brand-100 max-w-lg leading-relaxed">
                Use our 100% free, private online tool. No account required, zero software installation, and zero file uploads.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
              <Link
                href={guide.relatedTool.route}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-surface-50 text-brand-700 font-bold text-xs sm:text-sm shadow-xs transition-all duration-150 shrink-0"
              >
                <span>
                  {guide.slug === "whatsapp-image-to-clean-pdf"
                    ? "Convert WhatsApp Images to PDF — Free"
                    : guide.slug === "design-school-college-project-front-page"
                      ? "Create Your Project Cover — Free"
                      : guide.slug === "create-bengali-question-paper-english-keyboard"
                        ? "Create Multilingual Question Paper — Free"
                        : `Launch ${guide.relatedTool.name}`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              {(guide.slug === "whatsapp-image-to-clean-pdf" ||
                guide.slug === "design-school-college-project-front-page") && (
                <Link
                  href="/tools"
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs sm:text-sm transition-all duration-150 shrink-0"
                >
                  <span>
                    {guide.slug === "design-school-college-project-front-page"
                      ? "Explore More Free Design Tools"
                      : "Explore More Free Document Tools"}
                  </span>
                </Link>
              )}
            </div>
          </section>
        )}

        {/* Official Supporting References (When Present) */}
        {guide.supportingReferences && guide.supportingReferences.links.length > 0 && (
          <section
            aria-label={guide.supportingReferences.heading}
            className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-6 shadow-xs space-y-3"
          >
            <h2 className="text-base sm:text-lg font-bold text-surface-900 dark:text-surface-100">
              {guide.supportingReferences.heading}
            </h2>
            <ul className="space-y-2 text-xs sm:text-sm">
              {guide.supportingReferences.links.map((refLink, idx) => (
                <li key={idx}>
                  <a
                    href={refLink.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-brand-600 dark:text-brand-400 hover:underline font-medium"
                  >
                    {refLink.label}
                  </a>
                </li>
              ))}
            </ul>
            {guide.supportingReferences.note && (
              <p className="text-xs text-surface-500 dark:text-surface-400">
                {guide.supportingReferences.note}
              </p>
            )}
          </section>
        )}

        {/* Related Tools List (When Present) */}
        {guide.relatedToolsList && guide.relatedToolsList.length > 0 && (
          <section aria-label="Related Document Tools" className="space-y-4">
            <h2 className="text-lg sm:text-xl font-bold text-surface-900 dark:text-surface-100">
              Related Document Tools
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {guide.relatedToolsList.map((tool) => (
                <Link
                  key={tool.id}
                  href={tool.route}
                  className="group bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 hover:border-brand-500 rounded-2xl p-5 shadow-xs transition-all duration-200 flex flex-col justify-between space-y-2"
                >
                  <div>
                    <h3 className="text-sm font-bold text-surface-900 dark:text-surface-100 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                      {tool.name}
                    </h3>
                    <p className="text-xs text-surface-500 dark:text-surface-400 mt-1 leading-relaxed">
                      {tool.description}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 dark:text-brand-400">
                    <span>Open Tool</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Related Guides / Next Reading */}
        {relatedGuideItems.length > 0 && (
          <section aria-label="Related Guides" className="space-y-5 pt-6 border-t border-surface-200/80 dark:border-surface-800">
            <div className="flex items-center justify-between">
              <h2 className="text-lg sm:text-xl font-bold text-surface-900 dark:text-surface-100">
                Related Printing Guides & Tutorials
              </h2>
              <Link
                href="/guides"
                className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-1"
              >
                <span>View all guides</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {relatedGuideItems.map((relGuide) => (
                <Link
                  key={relGuide.slug}
                  href={`/guides/${relGuide.slug}`}
                  className="group bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 hover:border-brand-500 rounded-2xl p-5 shadow-xs transition-all duration-200 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="text-[11px] font-semibold text-brand-600 dark:text-brand-400 uppercase tracking-wider">
                        {relGuide.category}
                      </span>
                      <span className="text-[11px] text-surface-400">
                        {relGuide.readTime}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-surface-900 dark:text-surface-100 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors leading-snug">
                      {relGuide.title}
                    </h3>

                    <p className="text-xs text-surface-500 dark:text-surface-400 mt-1.5 line-clamp-2 leading-relaxed">
                      {relGuide.summary}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-surface-100 dark:border-surface-800/80 flex items-center text-xs font-semibold text-brand-600 dark:text-brand-400 gap-1 group-hover:gap-1.5 transition-all">
                    <span>Read Guide</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </article>
  );
}
