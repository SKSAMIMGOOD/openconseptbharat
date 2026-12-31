import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Download,
  Globe2,
  Layers,
  Palette,
  Printer,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { TOOLS } from "@/constants/tools";
import { getToolSeoData } from "@/constants/tool-seo";
import { PROJECT_COVER_TEMPLATES } from "@/lib/design-studio/template-registry";
import { LANGUAGE_REGISTRY } from "@/lib/question-paper-maker/constants/languages";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { EducationalGuideBanner } from "@/components/seo/EducationalGuideBanner";
import {
  getToolBreadcrumbListSchema,
  getToolVisualBreadcrumbs,
  isValidBreadcrumbListSchema,
  safeJsonLdStringify,
} from "@/lib/seo/breadcrumbs";
import {
  buildStructuredDataGraph,
  getProjectCoverWebPageData,
  getToolFaqStructuredData,
  getToolSoftwareApplicationData,
} from "@/lib/seo/structured-data";

export default function ProjectCoverMakerLandingPage() {
  const tool = TOOLS.find((t) => t.id === "project-cover-maker")!;
  const seo = getToolSeoData("project-cover-maker")!;
  const visualBreadcrumbs = getToolVisualBreadcrumbs(tool);

  const softwareJsonLd = getToolSoftwareApplicationData(tool);
  const webPageJsonLd = getProjectCoverWebPageData();
  const breadcrumbJsonLd = getToolBreadcrumbListSchema(tool);
  const faqJsonLd = getToolFaqStructuredData("project-cover-maker");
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

      {/* Top Breadcrumb Bar */}
      <div className="bg-white dark:bg-surface-900 border-b border-surface-200 dark:border-surface-800 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-3">
          <Breadcrumb items={visualBreadcrumbs} />
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>100% Free • Zero Server Uploads</span>
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <section className="bg-gradient-to-b from-purple-50/80 via-white to-surface-50 dark:from-purple-950/20 dark:via-surface-950 dark:to-surface-950 border-b border-surface-200 dark:border-surface-800 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 text-xs font-bold uppercase tracking-wider">
              <BookOpen className="w-3.5 h-3.5" />
              <span>A4 Project Front Page &amp; Assignment Cover Maker</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-surface-900 dark:text-white leading-tight">
              {seo.h1}
            </h1>

            <p className="text-base sm:text-lg text-surface-600 dark:text-surface-300 leading-relaxed max-w-2xl">
              Create customizable school project front pages, college assignment covers, and
              practical file title pages online in minutes. Personalize 16 A4 templates with
              Quick Edit or Advanced Design, add your school logo and student photo, type in 15
              languages, and download print-ready PDF or PNG files for free.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/tools/design-studio?category=project-cover"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm shadow-lg shadow-purple-500/25 transition-all"
              >
                <Sparkles className="w-4 h-4" />
                <span>Start Designing</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#templates"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700 hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-800 dark:text-surface-100 font-semibold text-sm transition-colors"
              >
                <span>Browse 16 Templates</span>
              </a>
            </div>

            <div className="flex flex-wrap gap-2 pt-2 text-xs text-surface-600 dark:text-surface-400">
              {tool.features.map((feat) => (
                <span
                  key={feat}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 font-medium"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                  {feat}
                </span>
              ))}
            </div>
          </div>

          {/* Lightweight Visual Summary Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-white dark:bg-surface-900 border-2 border-purple-200 dark:border-purple-900/60 p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-surface-100 dark:border-surface-800 pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                  Standard ISO A4 Portrait
                </span>
                <span className="text-xs font-mono text-surface-500">210 × 297 mm</span>
              </div>
              <div className="space-y-2.5 text-xs text-surface-600 dark:text-surface-300">
                <div className="flex items-start gap-2.5">
                  <Layers className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Quick Edit &amp; Advanced Design:</strong> Fill a single form or fine-tune
                    every layer, border, curve, and photo mask.
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Globe2 className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>15 Languages:</strong> English, Bengali, Hindi, Assamese, Odia, Urdu,
                    Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Sanskrit &amp; Nepali.
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Download className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Full-Page Export:</strong> 1:1 A4 PDF (0 mm added margins) and 150 / 300 /
                    600 DPI PNG or JPEG.
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Printer className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Ink Saver Mode:</strong> One-click low-ink mode for clean monochrome school
                    printing.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Ready-Made Project Cover Templates */}
      <section id="templates" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-surface-900 dark:text-white">
              Ready-Made A4 Project Cover Templates
            </h2>
            <p className="text-sm text-surface-600 dark:text-surface-400 mt-1">
              Pick any school, college, practical, or subject cover below to open it directly in the
              Design Studio editor.
            </p>
          </div>
          <Link
            href="/tools/design-studio?category=project-cover"
            className="text-xs font-bold text-purple-700 dark:text-purple-400 hover:underline inline-flex items-center gap-1"
          >
            <span>Open Full Template Gallery</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {PROJECT_COVER_TEMPLATES.map((tpl) => (
            <div
              key={tpl.id}
              className="flex flex-col justify-between rounded-xl bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 p-4 shadow-xs hover:shadow-md transition-shadow"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-semibold text-purple-700 dark:text-purple-300">
                  <span>A4 Portrait (210 × 297 mm)</span>
                  <BookOpen className="w-3.5 h-3.5" />
                </div>
                <h3 className="text-sm font-bold text-surface-900 dark:text-white">
                  {tpl.title}
                </h3>
                <p className="text-xs text-surface-500 dark:text-surface-400 line-clamp-2">
                  {tpl.description}
                </p>
                <div className="flex flex-wrap gap-1 pt-1">
                  {tpl.tags.slice(0, 4).map((tag) => (
                    <span
                      key={tag}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-400"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>

              <Link
                href={`/tools/design-studio?category=project-cover&template=${encodeURIComponent(tpl.id)}`}
                className="mt-4 w-full py-2 px-3 rounded-lg bg-purple-50 hover:bg-purple-600 text-purple-700 hover:text-white dark:bg-purple-950/40 dark:hover:bg-purple-600 dark:text-purple-300 dark:hover:text-white text-xs font-semibold text-center transition-colors border border-purple-200 dark:border-purple-800"
              >
                Customize Template
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* How to Create a Project Cover Page */}
      <section className="bg-white dark:bg-surface-900 border-y border-surface-200 dark:border-surface-800 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <h2 className="text-2xl font-bold text-surface-900 dark:text-white">
            How to Create a Project Cover Page Online
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {seo.howToUse.map((step) => (
              <div
                key={step.step}
                className="rounded-xl border border-surface-200 dark:border-surface-800 p-4 bg-surface-50/70 dark:bg-surface-950/40 space-y-2"
              >
                <div className="w-7 h-7 rounded-full bg-purple-600 text-white text-xs font-bold flex items-center justify-center">
                  {step.step}
                </div>
                <h3 className="text-sm font-bold text-surface-900 dark:text-white">
                  {step.title}
                </h3>
                <p className="text-xs text-surface-600 dark:text-surface-400 leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features & Use Cases */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-surface-900 dark:text-white">
            Features Built for Students &amp; Educators
          </h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-surface-700 dark:text-surface-300">
            {[
              "16 ready-made academic & school templates",
              "Quick Edit form mode & Advanced Design canvas",
              "Curved text (Arch, Circular, Wave, Diagonal) & banners",
              "12 Smart Page Borders with mm edge insets",
              "95+ built-in vector elements & decorative dividers",
              "Student photo & school logo placeholders",
              "13 non-destructive image mask shapes & Edit Crop",
              "9 Global Color Themes & custom role colors",
              "15-language Design & Typing Language controls",
              "Ink Saver Mode for low-ink monochrome printing",
              "Full-page A4 PDF (210 × 297 mm) & PNG/JPEG export",
              "Template switching without re-entering student details",
            ].map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 p-2.5 rounded-lg bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800"
              >
                <CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-surface-900 dark:text-white">
            School &amp; College Use Cases
          </h2>
          <p className="text-sm text-surface-600 dark:text-surface-400">
            Whether you need a neat front page for a class assignment or a formal university
            report cover, every template adapts to your subject and institution:
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs font-medium">
            {[
              "School Projects",
              "College Assignments",
              "Practical Files",
              "Laboratory Records",
              "Science Projects",
              "Mathematics Projects",
              "Geography Projects",
              "Computer Science Projects",
              "Academic & Thesis Reports",
            ].map((useCase) => (
              <div
                key={useCase}
                className="p-3 rounded-lg bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 text-surface-800 dark:text-surface-200"
              >
                {useCase}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Multilingual Support & Print Information */}
      <section className="bg-white dark:bg-surface-900 border-y border-surface-200 dark:border-surface-800 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-3">
            <h2 className="text-xl font-bold text-surface-900 dark:text-white flex items-center gap-2">
              <Globe2 className="w-5 h-5 text-purple-600" />
              <span>Multilingual Project Cover Maker (15 Languages)</span>
            </h2>
            <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-400 leading-relaxed">
              Switch the Design Language to localize template labels automatically while keeping
              your edited text, or use the Typing Language phonetic engine to type naturally in
              regional scripts. Curved-path text effects apply to Latin scripts, while Diagonal,
              Outline, Shadow, Highlight, and Gradient styles support all 15 scripts with proper
              shaping and right-to-left Urdu rendering.
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {LANGUAGE_REGISTRY.map((lang) => (
                <span
                  key={lang.id}
                  className="px-2.5 py-1 rounded-full text-xs bg-purple-50 dark:bg-purple-950/40 text-purple-800 dark:text-purple-200 border border-purple-200 dark:border-purple-800"
                >
                  {lang.englishName} ({lang.nativeName})
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-xl font-bold text-surface-900 dark:text-white flex items-center gap-2">
              <Palette className="w-5 h-5 text-purple-600" />
              <span>A4 Print &amp; Download Specifications</span>
            </h2>
            <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-400 leading-relaxed">
              All Project Cover templates use standard ISO A4 portrait dimensions (210 × 297 mm)
              with safe binding margins. Full-page PDF downloads preserve exact physical document
              dimensions with 0 mm extra margins and 1:1 scaling. You can also export PNG or JPEG
              images at 150, 300, or 600 DPI, or create custom-sized covers in Design Studio.
            </p>
            <Link
              href="/tools/design-studio?category=project-cover"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-700 dark:text-purple-400 hover:underline pt-1"
            >
              <span>Launch Project Cover Maker in Design Studio</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Educational Guide Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <EducationalGuideBanner
          slug="design-school-college-project-front-page"
          title="How to Create a School & College Project Cover Page Online"
        />
      </section>

      {/* Frequently Asked Questions */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <h2 className="text-2xl font-bold text-surface-900 dark:text-white">
          Frequently Asked Questions
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {seo.faqs.map((faq) => (
            <div
              key={faq.question}
              className="rounded-xl bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 p-4 space-y-1.5"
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

      {/* Related Free Tools */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14 space-y-4">
        <h2 className="text-xl font-bold text-surface-900 dark:text-white">
          Related Free Tools
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {seo.relatedTools.map((rel) => (
            <Link
              key={rel.toolId}
              href={rel.href}
              className="rounded-xl bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 p-4 hover:border-purple-400 transition-colors flex flex-col justify-between gap-2"
            >
              <div>
                <h3 className="text-xs font-bold text-surface-900 dark:text-white">
                  {rel.title}
                </h3>
                <p className="text-[11px] text-surface-500 dark:text-surface-400 mt-1">
                  {rel.description}
                </p>
              </div>
              <span className="text-[11px] font-semibold text-purple-700 dark:text-purple-400 inline-flex items-center gap-1">
                Open Tool <ArrowRight className="w-3 h-3" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
