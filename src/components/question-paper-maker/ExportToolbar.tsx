"use client";

import React from "react";
import { Download, FileImage, Printer, Sparkles } from "lucide-react";
import { Button } from "@/components/common/Button";
import type { ExportFormat, LanguageId } from "@/lib/question-paper-maker";

export type SamplePaperChoice =
  | LanguageId
  | "kids-worksheet"
  | "math"
  | "university"
  | "coaching";

export interface ExportToolbarProps {
  onLoadSample: (sample: SamplePaperChoice) => void;
  onOpenExport: (format: ExportFormat) => void;
  onPrint: () => void;
  isLayoutReady: boolean;
  isPrinting?: boolean;
}

export const ExportToolbar: React.FC<ExportToolbarProps> = ({
  onLoadSample,
  onOpenExport,
  onPrint,
  isLayoutReady,
  isPrinting = false,
}) => {
  return (
    <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-50/90 dark:bg-surface-900 border-t border-slate-200 dark:border-surface-800">
      {/* Sample Paper Loader */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-surface-600 dark:text-surface-400">
          <Sparkles className="w-3.5 h-3.5 text-brand-500" />
          Sample:
        </span>
        <select
          aria-label="Load localized sample question paper"
          defaultValue=""
          onChange={(e) => {
            const val = e.target.value as SamplePaperChoice | "";
            if (!val) return;
            e.target.value = "";
            onLoadSample(val);
          }}
          className="h-8 px-2.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-800 text-xs font-medium text-surface-800 dark:text-surface-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          <option value="" disabled>
            Load Sample Paper...
          </option>
          <option value="en">English Secondary (Science)</option>
          <option value="math">Mathematics (with Equations)</option>
          <option value="kids-worksheet">Primary Kids Worksheet</option>
          <option value="university">University Semester Exam</option>
          <option value="coaching">Coaching Mock Test (Set A)</option>
          <option value="bn">Bengali (বাংলা) Sample</option>
          <option value="hi">Hindi (हिन्दी) Sample</option>
          <option value="as">Assamese (অসমীয়া) Sample</option>
          <option value="or">Odia (ଓଡ଼ିଆ) Sample</option>
          <option value="ur">Urdu (اردو) Sample</option>
          <option value="ta">Tamil (தமிழ்) Sample</option>
          <option value="te">Telugu (తెలుగు) Sample</option>
          <option value="mr">Marathi (मराठी) Sample</option>
          <option value="gu">Gujarati (ગુજરાતી) Sample</option>
          <option value="kn">Kannada (ಕನ್ನಡ) Sample</option>
          <option value="ml">Malayalam (മലയാളം) Sample</option>
          <option value="pa">Punjabi (ਪੰਜਾਬੀ) Sample</option>
          <option value="sa">Sanskrit (संस्कृतम्) Sample</option>
          <option value="ne">Nepali (नेपाली) Sample</option>
        </select>
      </div>

      {/* Export Controls */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={!isLayoutReady}
          onClick={() => onOpenExport("pdf")}
          title="Export print-ready PDF document"
          className="shadow-xs"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download PDF</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!isLayoutReady}
          onClick={() => onOpenExport("png")}
          title="Export PNG images (ZIP for multi-page)"
          className="border-blue-300 bg-blue-50/80 text-blue-800 hover:bg-blue-100 dark:border-blue-800/70 dark:bg-blue-950/40 dark:text-blue-200 dark:hover:bg-blue-900/50"
        >
          <FileImage className="w-3.5 h-3.5" />
          <span>PNG</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!isLayoutReady}
          onClick={() => onOpenExport("jpg")}
          title="Export JPG images (ZIP for multi-page)"
          className="border-emerald-300 bg-emerald-50/80 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:bg-emerald-900/50"
        >
          <FileImage className="w-3.5 h-3.5" />
          <span>JPG</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!isLayoutReady || isPrinting}
          onClick={onPrint}
          title="Print question paper (uses authoritative page layout)"
          className="border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200 dark:border-surface-700 dark:bg-surface-800 dark:text-surface-200 dark:hover:bg-surface-700"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>{isPrinting ? "Preparing..." : "Print"}</span>
        </Button>
      </div>
    </div>
  );
};
