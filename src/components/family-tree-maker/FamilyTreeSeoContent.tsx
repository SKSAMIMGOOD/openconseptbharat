import React from "react";
import Link from "next/link";
import {
  FileText,
  Globe2,
  LayoutTemplate,
  Move,
  Printer,
  ShieldCheck,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { getToolSeoData } from "@/constants/tool-seo";

export const FamilyTreeSeoContent: React.FC = () => {
  const seo = getToolSeoData("family-tree-maker");
  if (!seo) return null;

  return (
    <section
      aria-label="About Free Family Tree Maker"
      className="bg-white dark:bg-surface-900 border-t border-surface-200 dark:border-surface-800 py-12"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-12">
        {/* Overview */}
        <div className="space-y-3">
          <h2 className="text-2xl font-extrabold text-surface-900 dark:text-surface-100">
            Create Professional Family Genealogy Charts Online
          </h2>
          <p className="text-sm text-surface-600 dark:text-surface-300 leading-relaxed">
            Free Family Tree Maker is a browser-based utility built for formal
            administrative documentation, office records, and personal family
            relationship charts (including regional Vanshavali, বংশলতিকা, and
            वंशावली formats). Instead of decorative collages, it produces clean,
            monochrome, print-ready genealogy documents with automatic
            relationship layout, customizable member boxes, and optional member
            detail tables.
          </p>
        </div>

        {/* How to Create */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-surface-900 dark:text-surface-100 flex items-center gap-2">
            <FileText className="w-5 h-5 text-violet-600 dark:text-violet-400" />
            <span>How to Create a Family Tree</span>
          </h2>
          <ol className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {seo.howToUse.map((step) => (
              <li
                key={step.step}
                className="rounded-xl border border-surface-200 dark:border-surface-800 bg-surface-50/70 dark:bg-surface-950/60 p-4 space-y-1"
              >
                <div className="text-xs font-bold text-violet-700 dark:text-violet-300">
                  Step {step.step}
                </div>
                <h3 className="text-sm font-bold text-surface-900 dark:text-surface-100">
                  {step.title}
                </h3>
                <p className="text-xs text-surface-600 dark:text-surface-400 leading-relaxed">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>
        </div>

        {/* Smart Layout, Customization & Templates */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-xl border border-surface-200 dark:border-surface-800 p-5 space-y-2">
            <Sparkles className="w-5 h-5 text-violet-600 dark:text-violet-400" />
            <h2 className="text-base font-bold text-surface-900 dark:text-surface-100">
              Smart Automatic Family Tree Layout
            </h2>
            <p className="text-xs text-surface-600 dark:text-surface-400 leading-relaxed">
              Smart Auto arranges multi-generation branches, folds wide sibling
              groups into balanced rows, optimizes portrait or landscape
              orientation (automatically using landscape for 10 or more planned
              members when unlocked), and supports multipage pagination when a
              large family exceeds a single sheet.
            </p>
          </div>

          <div className="rounded-xl border border-surface-200 dark:border-surface-800 p-5 space-y-2">
            <Move className="w-5 h-5 text-violet-600 dark:text-violet-400" />
            <h2 className="text-base font-bold text-surface-900 dark:text-surface-100">
              Customize Your Family Tree
            </h2>
            <p className="text-xs text-surface-600 dark:text-surface-400 leading-relaxed">
              Drag and resize member boxes with alignment guides, lock box
              positions, customize per-member typography and borders, add
              custom relationship labels or additional text inside boxes, and
              place independent text notes anywhere on the page.
            </p>
          </div>
        </div>

        {/* Templates, Multilingual & Print */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-xl border border-surface-200 dark:border-surface-800 p-5 space-y-2">
            <LayoutTemplate className="w-5 h-5 text-violet-600 dark:text-violet-400" />
            <h2 className="text-base font-bold text-surface-900 dark:text-surface-100">
              Formal Genealogy Templates
            </h2>
            <p className="text-xs text-surface-600 dark:text-surface-400 leading-relaxed">
              Switch anytime between Standard Genealogy, Horizontal Genealogy,
              Compact Genealogy, and Genealogy with Member Details without
              altering your recorded family relationships.
            </p>
          </div>

          <div className="rounded-xl border border-surface-200 dark:border-surface-800 p-5 space-y-2">
            <Globe2 className="w-5 h-5 text-violet-600 dark:text-violet-400" />
            <h2 className="text-base font-bold text-surface-900 dark:text-surface-100">
              Multilingual and Phonetic Typing
            </h2>
            <p className="text-xs text-surface-600 dark:text-surface-400 leading-relaxed">
              Full localized document headings and relationship labels are
              available for English, Bengali, and Hindi, alongside direct
              keyboard entry and built-in phonetic transliteration for supported
              languages. Personal names are never translated automatically.
            </p>
          </div>

          <div className="rounded-xl border border-surface-200 dark:border-surface-800 p-5 space-y-2">
            <Printer className="w-5 h-5 text-violet-600 dark:text-violet-400" />
            <h2 className="text-base font-bold text-surface-900 dark:text-surface-100">
              Download, Print and Save Your Project
            </h2>
            <p className="text-xs text-surface-600 dark:text-surface-400 leading-relaxed">
              Export A4, A3, Legal, Letter, or Custom-sized PDFs, 150/300/600
              DPI PNG images (or multipage PNG ZIP archives), print directly,
              and save editable .project.json backups.
            </p>
          </div>
        </div>

        {/* Privacy & Administrative Note */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-5 space-y-2">
            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-bold text-sm">
              <ShieldCheck className="w-4 h-4" />
              <h2>Local Processing and Privacy</h2>
            </div>
            <p className="text-xs text-surface-700 dark:text-surface-300 leading-relaxed">
              Your family members, relationships, and addresses remain strictly
              in browser memory. Nothing is uploaded to a server or stored
              automatically—use Save Project to keep an editable local copy.
            </p>
          </div>

          <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 p-5 space-y-2">
            <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-bold text-sm">
              <AlertCircle className="w-4 h-4" />
              <h2>Administrative Usage</h2>
            </div>
            <p className="text-xs text-surface-700 dark:text-surface-300 leading-relaxed">
              Generated genealogy charts are user-prepared supporting documents.
              Official requirements may vary by office, and this tool does not
              issue government-certified genealogy documents or legal heir
              certificates.
            </p>
          </div>
        </div>

        {/* Visible FAQ Section */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-surface-900 dark:text-surface-100">
            Frequently Asked Questions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {seo.faqs.map((faq, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-surface-200 dark:border-surface-800 p-4 space-y-1.5"
              >
                <h3 className="text-sm font-bold text-surface-900 dark:text-surface-100">
                  {faq.question}
                </h3>
                <p className="text-xs text-surface-600 dark:text-surface-400 leading-relaxed">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Related Document Utilities */}
        <div className="space-y-3 pt-4 border-t border-surface-200 dark:border-surface-800">
          <h2 className="text-base font-bold text-surface-900 dark:text-surface-100">
            Related Document Utilities
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {seo.relatedTools.map((rel) => (
              <Link
                key={rel.toolId}
                href={rel.href}
                className="rounded-xl border border-surface-200 dark:border-surface-800 p-3.5 hover:border-violet-400 dark:hover:border-violet-600 transition-colors space-y-1"
              >
                <div className="text-xs font-bold text-surface-900 dark:text-surface-100">
                  {rel.title}
                </div>
                <p className="text-[11px] text-surface-500 dark:text-surface-400 leading-snug">
                  {rel.description}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
