import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Download,
  FileText,
  GraduationCap,
  Layers,
  Maximize2,
  Palette,
  Printer,
  ShieldCheck,
  Sparkles,
  Store,
  Upload,
  User,
  Users,
} from "lucide-react";
import { TOOLS } from "@/constants/tools";
import { getToolSeoData } from "@/constants/tool-seo";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { isValidBreadcrumbListSchema, safeJsonLdStringify, SITE_URL } from "@/lib/seo/breadcrumbs";
import {
  buildStructuredDataGraph,
  getLetterheadMakerWebPageData,
  getToolFaqStructuredData,
  getToolSoftwareApplicationData,
} from "@/lib/seo/structured-data";

interface LetterheadPreviewCard {
  id: string;
  name: string;
  description: string;
  primary: string;
  secondary: string;
  accent: string;
  styleType: "corner" | "wave" | "navy-band" | "minimal" | "crimson" | "academic" | "geometric" | "green-band";
}

const TEMPLATE_SHOWCASE: readonly LetterheadPreviewCard[] = [
  {
    id: "lh-corporate-blue",
    name: "Corporate Blue Letterhead",
    description:
      "Clean corporate layout with blue corner accents, left-aligned organization header, logo placeholder, and structured footer.",
    primary: "#1e3a8a",
    secondary: "#2563eb",
    accent: "#93c5fd",
    styleType: "corner",
  },
  {
    id: "lh-emerald-wave",
    name: "Emerald Wave Letterhead",
    description:
      "Modern curved emerald header and matching wave footer with centered organization title and spacious writing area.",
    primary: "#087E73",
    secondary: "#065F58",
    accent: "#99E6D8",
    styleType: "wave",
  },
  {
    id: "lh-royal-navy-gold",
    name: "Royal Navy & Gold Letterhead",
    description:
      "Executive navy header with gold accent dividers, gold company title, and matching navy-and-gold footer.",
    primary: "#142B53",
    secondary: "#234A85",
    accent: "#C9A04B",
    styleType: "navy-band",
  },
  {
    id: "lh-minimal-professional",
    name: "Minimal Professional Letterhead",
    description:
      "Low-ink, economical printing design with subtle gray dividers, compact top-left logo, and maximum writing space.",
    primary: "#374151",
    secondary: "#64748B",
    accent: "#CBD5E1",
    styleType: "minimal",
  },
  {
    id: "lh-crimson-executive",
    name: "Crimson Executive Letterhead",
    description:
      "Bold asymmetric crimson and dark-red header blocks with blush dividers and matching bottom corner accents.",
    primary: "#A51D35",
    secondary: "#831843",
    accent: "#E8B4BC",
    styleType: "crimson",
  },
  {
    id: "lh-academic-classic",
    name: "Academic Classic Letterhead",
    description:
      "Traditional school and college layout with centered crest placeholder, double-line header divider, and safe-margin border.",
    primary: "#70432C",
    secondary: "#493023",
    accent: "#B89A61",
    styleType: "academic",
  },
  {
    id: "lh-modern-geometric",
    name: "Modern Geometric Letterhead",
    description:
      "Startup-friendly purple and lavender geometric corner blocks paired with clean asymmetric organization details.",
    primary: "#6545B5",
    secondary: "#4C1D95",
    accent: "#C4B5FD",
    styleType: "geometric",
  },
  {
    id: "lh-green-institutional",
    name: "Green Institutional Letterhead",
    description:
      "Clean green institutional layout for NGOs and organizations with left logo area and green footer contact band.",
    primary: "#276744",
    secondary: "#14532D",
    accent: "#86B99B",
    styleType: "green-band",
  },
];

function LightweightLetterheadThumb({ tpl }: { tpl: LetterheadPreviewCard }) {
  return (
    <div
      className="relative w-full aspect-[210/297] bg-white rounded-lg border border-surface-200 dark:border-surface-700 overflow-hidden shadow-xs select-none"
      aria-hidden="true"
    >
      {/* Top Header Decoration */}
      {tpl.styleType === "wave" ? (
        <div
          className="absolute inset-x-0 top-0 h-[16%] rounded-b-[45%]"
          style={{ backgroundColor: tpl.primary, borderBottom: `3px solid ${tpl.accent}` }}
        />
      ) : tpl.styleType === "navy-band" ? (
        <div
          className="absolute inset-x-0 top-0 h-[16%]"
          style={{ backgroundColor: tpl.primary, borderBottom: `3px solid ${tpl.accent}` }}
        />
      ) : tpl.styleType === "academic" ? (
        <div
          className="absolute inset-[5%] border"
          style={{ borderColor: tpl.accent }}
        />
      ) : tpl.styleType === "minimal" ? (
        <div
          className="absolute inset-x-[7%] top-[14%] h-[1px]"
          style={{ backgroundColor: tpl.accent }}
        />
      ) : tpl.styleType === "crimson" ? (
        <>
          <div className="absolute left-0 top-0 w-[38%] h-[2.5%]" style={{ backgroundColor: tpl.secondary }} />
          <div className="absolute right-0 top-0 w-[62%] h-[4%]" style={{ backgroundColor: tpl.primary }} />
          <div className="absolute left-0 top-[2.5%] w-[2.5%] h-[12%]" style={{ backgroundColor: tpl.primary }} />
        </>
      ) : tpl.styleType === "geometric" ? (
        <>
          <div className="absolute right-0 top-0 w-[14%] h-[9%]" style={{ backgroundColor: tpl.secondary }} />
          <div className="absolute right-[14%] top-0 w-[10%] h-[5%]" style={{ backgroundColor: tpl.primary }} />
          <div className="absolute right-[10%] top-[6.5%] w-2.5 h-2.5 rounded-full" style={{ backgroundColor: tpl.accent }} />
        </>
      ) : tpl.styleType === "green-band" ? (
        <div className="absolute inset-x-0 top-0 h-[2.5%]" style={{ backgroundColor: tpl.secondary }} />
      ) : (
        <>
          <div className="absolute inset-x-0 top-0 h-[2%]" style={{ backgroundColor: tpl.primary }} />
          <div className="absolute right-0 top-[2%] w-[22%] h-[3%]" style={{ backgroundColor: tpl.primary }} />
          <div className="absolute right-0 top-[5%] w-[14%] h-[2%]" style={{ backgroundColor: tpl.secondary }} />
        </>
      )}

      {/* Simulated Header Text Lines */}
      <div className="relative z-10 px-[8%] pt-[7%] flex items-center gap-2">
        {tpl.styleType !== "academic" && (
          <div
            className="w-6 h-6 rounded border shrink-0 flex items-center justify-center text-[6px] font-bold"
            style={{
              borderColor: tpl.styleType === "wave" || tpl.styleType === "navy-band" ? tpl.accent : tpl.primary,
              color: tpl.styleType === "wave" || tpl.styleType === "navy-band" ? tpl.accent : tpl.primary,
              backgroundColor: tpl.styleType === "navy-band" ? tpl.secondary : "#ffffff",
            }}
          >
            LOGO
          </div>
        )}
        <div className={`flex-1 space-y-1 ${tpl.styleType === "academic" ? "text-center pt-1" : ""}`}>
          <div
            className={`h-2 rounded-xs ${tpl.styleType === "academic" ? "mx-auto w-3/4" : "w-4/5"}`}
            style={{
              backgroundColor:
                tpl.styleType === "wave"
                  ? "#ffffff"
                  : tpl.styleType === "navy-band"
                    ? tpl.accent
                    : tpl.primary,
            }}
          />
          <div
            className={`h-1.5 rounded-xs opacity-70 ${tpl.styleType === "academic" ? "mx-auto w-1/2" : "w-3/5"}`}
            style={{
              backgroundColor:
                tpl.styleType === "wave" || tpl.styleType === "navy-band" ? "#ffffff" : tpl.secondary,
            }}
          />
        </div>
      </div>

      {/* Ref & Date placeholder */}
      <div className="px-[8%] pt-[7%] flex justify-between items-center">
        <div className="w-12 h-1 rounded-xs bg-slate-300" />
        <div className="w-10 h-1 rounded-xs bg-slate-300" />
      </div>

      {/* Bottom Footer Decoration */}
      {tpl.styleType === "wave" ? (
        <div
          className="absolute inset-x-0 bottom-0 h-[9%] rounded-t-[45%]"
          style={{ backgroundColor: tpl.primary, borderTop: `2px solid ${tpl.accent}` }}
        />
      ) : tpl.styleType === "navy-band" || tpl.styleType === "green-band" ? (
        <div
          className="absolute inset-x-0 bottom-0 h-[8%]"
          style={{ backgroundColor: tpl.primary, borderTop: `2px solid ${tpl.accent}` }}
        />
      ) : tpl.styleType === "crimson" ? (
        <>
          <div className="absolute left-0 bottom-0 w-[30%] h-[3%]" style={{ backgroundColor: tpl.secondary }} />
          <div className="absolute right-0 bottom-0 w-[30%] h-[3%]" style={{ backgroundColor: tpl.primary }} />
        </>
      ) : tpl.styleType === "geometric" ? (
        <>
          <div className="absolute left-0 bottom-0 w-[10%] h-[6%]" style={{ backgroundColor: tpl.secondary }} />
          <div className="absolute left-[10%] bottom-0 w-[9%] h-[3%]" style={{ backgroundColor: tpl.primary }} />
        </>
      ) : tpl.styleType === "corner" ? (
        <>
          <div className="absolute inset-x-0 bottom-0 h-[2%]" style={{ backgroundColor: tpl.primary }} />
          <div className="absolute left-0 bottom-[2%] w-[20%] h-[3%]" style={{ backgroundColor: tpl.primary }} />
        </>
      ) : (
        <div
          className="absolute inset-x-[7%] bottom-[8%] h-[1px]"
          style={{ backgroundColor: tpl.accent }}
        />
      )}
    </div>
  );
}

export default function LetterheadMakerLandingPage() {
  const tool = TOOLS.find((t) => t.id === "letterhead-maker")!;
  const seo = getToolSeoData("letterhead-maker")!;
  const cleanBase = SITE_URL.replace(/\/+$/, "");
  const pageUrl = `${cleanBase}/tools/letterhead-maker`;

  const visualBreadcrumbs = [
    { label: "Design Studio", href: "/tools/design-studio" },
    { label: "Letterhead Maker" },
  ];

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": `${pageUrl}#breadcrumb`,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: cleanBase },
      { "@type": "ListItem", position: 2, name: "Design Studio", item: `${cleanBase}/tools/design-studio` },
      { "@type": "ListItem", position: 3, name: "Letterhead Maker", item: pageUrl },
    ],
  };

  const softwareJsonLd = getToolSoftwareApplicationData(tool);
  const webPageJsonLd = getLetterheadMakerWebPageData();
  const faqJsonLd = getToolFaqStructuredData("letterhead-maker");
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
            <span>Free Online Tool • Browser-Based Processing</span>
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <section className="bg-gradient-to-b from-blue-50/80 via-white to-surface-50 dark:from-blue-950/20 dark:via-surface-950 dark:to-surface-950 border-b border-surface-200 dark:border-surface-800 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 text-xs font-bold uppercase tracking-wider">
              <FileText className="w-3.5 h-3.5" />
              <span>Free Letterhead Maker • A4, Letter, A5 &amp; Custom Sizes</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-surface-900 dark:text-white leading-tight">
              {seo.h1}
            </h1>

            <p className="text-base sm:text-lg text-surface-600 dark:text-surface-300 leading-relaxed max-w-2xl">
              Create professional letterheads for companies, shops, schools, organizations, and
              personal correspondence using editable templates. Add your logo, customize brand
              colors, enter organization details, and download print-ready PDF or PNG files.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/tools/design-studio?category=letterhead"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-lg shadow-brand-500/25 transition-all"
              >
                <Sparkles className="w-4 h-4" />
                <span>Start Designing</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#templates"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700 hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-800 dark:text-surface-100 font-semibold text-sm transition-colors"
              >
                <span>Browse 8 Templates</span>
              </a>
            </div>

            <div className="flex flex-wrap gap-2 pt-2 text-xs text-surface-600 dark:text-surface-400">
              {tool.features.map((feat) => (
                <span
                  key={feat}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 font-medium"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                  {feat}
                </span>
              ))}
            </div>
          </div>

          {/* Lightweight Visual Summary Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-white dark:bg-surface-900 border-2 border-blue-200 dark:border-blue-900/60 p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-surface-100 dark:border-surface-800 pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-brand-700 dark:text-brand-300">
                  Business &amp; Institutional Letterhead Studio
                </span>
                <span className="text-xs font-mono text-surface-500">300 DPI • PDF/PNG</span>
              </div>
              <div className="space-y-2.5 text-xs text-surface-600 dark:text-surface-300">
                <div className="flex items-start gap-2.5">
                  <Building2 className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Organization Details Panel:</strong> Update company name, tagline,
                    address, phone, email, website, Reg. No., GSTIN, reference, and date with
                    real-time canvas sync.
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Upload className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Custom Logo &amp; Brand Colors:</strong> Upload PNG, JPG, WebP, or SVG
                    logos and switch primary and secondary brand accents cleanly.
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Maximize2 className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Multi-Format Adaptation:</strong> Start with A4 Portrait or switch to US
                    Letter, A5, 8 × 10 in, Landscape, or custom dimensions.
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Printer className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>PDF, PNG &amp; Direct Print:</strong> Export full-page PDFs, 300 DPI PNGs,
                    or print directly from your browser.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
        {/* 2. Free Professional Letterhead Templates */}
        <section id="templates" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-surface-900 dark:text-white">
                Free Professional Letterhead Templates
              </h2>
              <p className="text-sm text-surface-600 dark:text-surface-400 mt-1">
                Choose from 8 editable letterhead templates or start from a blank canvas.
              </p>
            </div>
            <Link
              href="/tools/design-studio?category=letterhead"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 dark:text-brand-400 hover:underline"
            >
              <span>Open All Templates in Studio</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {TEMPLATE_SHOWCASE.map((tpl) => (
              <div
                key={tpl.id}
                className="flex flex-col bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl overflow-hidden shadow-xs hover:shadow-md hover:border-brand-400 transition-all"
              >
                <div className="p-4 bg-surface-100/70 dark:bg-surface-950/60">
                  <LightweightLetterheadThumb tpl={tpl} />
                </div>
                <div className="p-4 flex flex-col flex-1 justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-surface-900 dark:text-white">
                      {tpl.name}
                    </h3>
                    <p className="text-xs text-surface-500 dark:text-surface-400 mt-1 leading-relaxed">
                      {tpl.description}
                    </p>
                  </div>
                  <Link
                    href={`/tools/design-studio?category=letterhead&template=${tpl.id}`}
                    className="inline-flex items-center justify-center gap-1.5 w-full py-2 px-3 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition-colors"
                  >
                    <span>Customize Template</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 3. How to Create a Letterhead Online */}
        <section className="space-y-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-surface-900 dark:text-white">
              How to Create a Letterhead Online
            </h2>
            <p className="text-sm text-surface-600 dark:text-surface-400 mt-1">
              Follow these six steps to design and export your custom letterhead in minutes.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {seo.howToUse.map((step) => (
              <div
                key={step.step}
                className="p-5 rounded-xl bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 space-y-2"
              >
                <div className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-brand-600 text-white text-xs font-bold">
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
        </section>

        {/* 4. Customize Your Company Letterhead & 5. Multiple Paper Sizes */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 space-y-4">
            <div className="flex items-center gap-2 text-brand-600 dark:text-brand-400">
              <Palette className="w-5 h-5" />
              <h2 className="text-xl font-extrabold text-surface-900 dark:text-white">
                Customize Your Company Letterhead
              </h2>
            </div>
            <p className="text-sm text-surface-600 dark:text-surface-300 leading-relaxed">
              Every letterhead template updates in real time as you type in the Organization Details
              panel or edit objects directly on the canvas.
            </p>
            <ul className="space-y-2 text-xs text-surface-600 dark:text-surface-300">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                <span><strong>Organization Name &amp; Tagline:</strong> Editable title, subtitle, and font styling.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                <span><strong>Address &amp; Contact Information:</strong> Phone, email, website, and office address without orphaned separators.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                <span><strong>Logo &amp; Brand Colors:</strong> Upload PNG, JPG, WebP, or SVG logos and customize primary/secondary brand accents.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                <span><strong>Document &amp; Optional Fields:</strong> Reference number, date, registration number, GSTIN, plus Advanced Design layers and shapes.</span>
              </li>
            </ul>
          </div>

          <div className="p-6 rounded-2xl bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 space-y-4">
            <div className="flex items-center gap-2 text-brand-600 dark:text-brand-400">
              <Download className="w-5 h-5" />
              <h2 className="text-xl font-extrabold text-surface-900 dark:text-white">
                Multiple Paper Sizes and Print-Ready Output
              </h2>
            </div>
            <p className="text-sm text-surface-600 dark:text-surface-300 leading-relaxed">
              ISO A4 portrait (210 × 297 mm) is the default letterhead format, and every template
              intelligently adapts to other supported paper sizes and orientations.
            </p>
            <ul className="space-y-2 text-xs text-surface-600 dark:text-surface-300">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                <span><strong>Standard Paper Presets:</strong> ISO A4 (210 × 297 mm), US Letter (8.5 × 11 in), ISO A5 (148 × 210 mm), and Executive 8 × 10 in.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                <span><strong>Custom Dimensions &amp; Orientation:</strong> Portrait or Landscape orientation and custom sizes from 20 mm to 1000 mm.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                <span><strong>PDF &amp; High-Resolution PNG:</strong> Full-page PDF matching your selected paper dimensions and 72 / 150 / 300 / 600 DPI PNG/JPEG export (300 DPI default).</span>
              </li>
            </ul>
          </div>
        </section>

        {/* 6. Who Can Use This Letterhead Maker? */}
        <section className="space-y-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-surface-900 dark:text-white">
              Who Can Use This Letterhead Maker?
            </h2>
            <p className="text-sm text-surface-600 dark:text-surface-400 mt-1">
              Designed for official correspondence, notices, invoices, and formal letters across industries.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { icon: Building2, title: "Businesses & Startups", desc: "Official company correspondence, offer letters, proposals, and corporate memos." },
              { icon: Store, title: "Shops & Service Providers", desc: "Quotations, estimates, GSTIN headers, and customer service letters." },
              { icon: GraduationCap, title: "Schools & Colleges", desc: "Principal notices, circulars, bonafide certificates, and academic letters." },
              { icon: Users, title: "NGOs & Organizations", desc: "Trust letters, event invitations, donor acknowledgements, and society notices." },
              { icon: Layers, title: "Freelancers & Professionals", desc: "Consultants, advocates, doctors, and independent contractors sending formal letters." },
              { icon: User, title: "Personal Correspondence", desc: "Clean minimalist stationery for personal applications and formal letters." },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="p-4 rounded-xl bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 flex items-start gap-3"
                >
                  <Icon className="w-5 h-5 text-brand-600 dark:text-brand-400 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-bold text-surface-900 dark:text-white">{item.title}</h3>
                    <p className="text-xs text-surface-600 dark:text-surface-400 mt-1">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 7. Private Browser-Based Letterhead Designing */}
        <section className="p-6 sm:p-8 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/60 space-y-3">
          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="w-5 h-5" />
            <h2 className="text-xl font-extrabold text-surface-900 dark:text-white">
              Private Browser-Based Letterhead Designing
            </h2>
          </div>
          <p className="text-sm text-surface-700 dark:text-surface-300 leading-relaxed max-w-4xl">
            Your uploaded company logos, organization addresses, registration numbers, GSTIN details,
            and letterhead designs are processed locally in your browser using client-side canvas
            and PDF rendering. Design files and uploaded logos are not sent to a server for
            rendering or storage.
          </p>
        </section>

        {/* 8. Frequently Asked Questions */}
        <section className="space-y-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-surface-900 dark:text-white">
              Frequently Asked Questions
            </h2>
            <p className="text-sm text-surface-600 dark:text-surface-400 mt-1">
              Common questions about creating, customizing, and exporting letterheads online.
            </p>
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

        {/* 9. Related Tools */}
        <section className="space-y-5 pt-4 border-t border-surface-200 dark:border-surface-800">
          <h2 className="text-xl font-extrabold text-surface-900 dark:text-white">
            Related Print Ready Design Tools
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {seo.relatedTools.map((rel) => (
              <Link
                key={rel.toolId}
                href={rel.href}
                className="p-4 rounded-xl bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 hover:border-brand-400 transition-all space-y-1.5"
              >
                <h3 className="text-sm font-bold text-surface-900 dark:text-white">
                  {rel.title}
                </h3>
                <p className="text-xs text-surface-500 dark:text-surface-400">
                  {rel.description}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
