"use client";

import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { ResumeData } from "@/types/resume";
import { ensureEditorFontsLoaded } from "@/lib/utils/editor-fonts";
import { ModernProfessionalTemplate } from "./templates/ModernProfessionalTemplate";
import { MinimalAtsTemplate } from "./templates/MinimalAtsTemplate";
import { ClassicCorporateTemplate } from "./templates/ClassicCorporateTemplate";
import { ModernTwoColumnTemplate } from "./templates/ModernTwoColumnTemplate";
import { ExecutiveTemplate } from "./templates/ExecutiveTemplate";
import { CreativeTemplate } from "./templates/CreativeTemplate";
import { StudentFresherTemplate } from "./templates/StudentFresherTemplate";
import { ElegantMinimalTemplate } from "./templates/ElegantMinimalTemplate";
import { AcademicCvTemplate } from "./templates/AcademicCvTemplate";
import { TechnicalProTemplate } from "./templates/TechnicalProTemplate";
import { HealthcareProTemplate } from "./templates/HealthcareProTemplate";
import { GraduateStarterTemplate } from "./templates/GraduateStarterTemplate";
import { PremiumExecutiveTemplate } from "./templates/PremiumExecutiveTemplate";
import { ProfessionalBiodataTemplate } from "./templates/ProfessionalBiodataTemplate";
import { HospitalityServiceTemplate } from "./templates/HospitalityServiceTemplate";
import { ModernPortfolioTemplate } from "./templates/ModernPortfolioTemplate";
import { generateResumePdf, downloadPdfBuffer } from "@/lib/resume/resume-pdf";
import { DEFAULT_TYPOGRAPHY, getTemplateDefaultColors, hexToRgba } from "@/constants/resume-defaults";

function getFontFamilyCss(fontFamily?: string): string {
  switch (fontFamily) {
    case "Roboto":
      return "'Roboto', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    case "Arial":
      return "Arial, Helvetica, sans-serif";
    case "Lato":
      return "'Lato', -apple-system, BlinkMacSystemFont, sans-serif";
    case "Open Sans":
      return "'Open Sans', -apple-system, BlinkMacSystemFont, sans-serif";
    case "Georgia":
      return "Georgia, 'Times New Roman', serif";
    case "Merriweather":
      return "'Merriweather', Georgia, 'Times New Roman', serif";
    case "Poppins":
      return "'Poppins', -apple-system, BlinkMacSystemFont, sans-serif";
    case "Inter":
    default:
      return "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  }
}
import {
  Download,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  FileText,
  ShieldCheck,
  CheckCircle2,
  Loader2,
  X,
  MoveHorizontal,
  Scan,
} from "lucide-react";

const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;
const MIN_ZOOM_PCT = 40;
const MAX_ZOOM_PCT = 200;

type ZoomMode = "fit-width" | "fit-page" | "manual";

export interface ResumePreviewProps {
  data: ResumeData;
  onNotify?: (message: { type: "info" | "success" | "warning" | "error"; title: string; message?: string }) => void;
}

export const ResumePreview: React.FC<ResumePreviewProps> = ({ data, onNotify }) => {
  const [zoomMode, setZoomMode] = useState<ZoomMode>("fit-width");
  const [manualZoomPct, setManualZoomPct] = useState<number>(100);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const [fullscreenStageSize, setFullscreenStageSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const [sheetHeight, setSheetHeight] = useState<number>(A4_HEIGHT_PX);

  const containerRef = useRef<HTMLDivElement>(null);
  const fullscreenContainerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const fullscreenSheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ensureEditorFontsLoaded();
  }, []);

  // Observe inline preview stage dimensions
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const update = () => {
      setStageSize((prev) =>
        prev.width === el.clientWidth && prev.height === el.clientHeight
          ? prev
          : { width: el.clientWidth, height: el.clientHeight }
      );
    };
    update();

    const observer = new ResizeObserver(() => update());
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Observe fullscreen stage dimensions when open
  useEffect(() => {
    if (!isFullscreen) return;
    const el = fullscreenContainerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const update = () => {
      setFullscreenStageSize((prev) =>
        prev.width === el.clientWidth && prev.height === el.clientHeight
          ? prev
          : { width: el.clientWidth, height: el.clientHeight }
      );
    };
    update();

    const observer = new ResizeObserver(() => update());
    observer.observe(el);
    return () => observer.disconnect();
  }, [isFullscreen]);

  // Observe rendered A4 sheet height (supports multi-page resumes accurately)
  useEffect(() => {
    const el = isFullscreen ? fullscreenSheetRef.current : sheetRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const updateHeight = () => {
      const next = Math.max(A4_HEIGHT_PX, el.scrollHeight || el.offsetHeight || A4_HEIGHT_PX);
      setSheetHeight((prev) => (prev === next ? prev : next));
    };
    updateHeight();

    const observer = new ResizeObserver(() => updateHeight());
    observer.observe(el);
    return () => observer.disconnect();
  }, [isFullscreen, data]);

  // Close fullscreen on Escape & lock body scroll while open
  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsFullscreen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isFullscreen]);

  const computeScale = useCallback(
    (availWidth: number, availHeight: number, paddingPx: number) => {
      if (zoomMode === "manual") {
        return manualZoomPct / 100;
      }
      if (availWidth <= 0) {
        return 0.75;
      }
      const usableWidth = Math.max(240, availWidth - paddingPx);
      const widthScale = usableWidth / A4_WIDTH_PX;

      if (zoomMode === "fit-width") {
        return Math.min(1.5, Math.max(0.35, widthScale));
      }

      // fit-page
      const usableHeight = Math.max(320, (availHeight || 700) - paddingPx);
      const heightScale = usableHeight / A4_HEIGHT_PX;
      return Math.min(1.5, Math.max(0.3, Math.min(widthScale, heightScale)));
    },
    [zoomMode, manualZoomPct]
  );

  const activeScale = useMemo(() => {
    if (isFullscreen) {
      return computeScale(fullscreenStageSize.width, fullscreenStageSize.height, 32);
    }
    return computeScale(stageSize.width, stageSize.height, 20);
  }, [isFullscreen, fullscreenStageSize, stageSize, computeScale]);

  const displayedZoomPct = Math.round(activeScale * 100);

  const handleZoomIn = () => {
    const basePct = zoomMode === "manual" ? manualZoomPct : Math.round((activeScale * 100) / 5) * 5;
    setZoomMode("manual");
    setManualZoomPct(Math.min(MAX_ZOOM_PCT, basePct + 10));
  };

  const handleZoomOut = () => {
    const basePct = zoomMode === "manual" ? manualZoomPct : Math.round((activeScale * 100) / 5) * 5;
    setZoomMode("manual");
    setManualZoomPct(Math.max(MIN_ZOOM_PCT, basePct - 10));
  };

  const handleActualSize = () => {
    setZoomMode("manual");
    setManualZoomPct(100);
  };

  const handleFitWidth = () => {
    setZoomMode("fit-width");
  };

  const handleFitPage = () => {
    setZoomMode("fit-page");
  };

  const handleDownloadPdf = async () => {
    if (isExporting) return;
    try {
      setIsExporting(true);
      const pdfBytes = await generateResumePdf(data);
      const fileName = data.personalInfo.fullName
        ? `${data.personalInfo.fullName.trim().replace(/\s+/g, "_")}_Resume.pdf`
        : "Resume.pdf";

      downloadPdfBuffer(pdfBytes, fileName);

      onNotify?.({
        type: "success",
        title: "Download Complete",
        message: "PDF downloaded successfully.",
      });
    } catch (err) {
      console.error("Failed to generate vector resume PDF:", err);
      onNotify?.({
        type: "error",
        title: "Generation Error",
        message: "Failed to generate PDF.",
      });
    } finally {
      setIsExporting(false);
    }
  };

  // Select active template
  const renderTemplate = () => {
    switch (data.templateId) {
      case "minimal-ats":
        return <MinimalAtsTemplate data={data} />;
      case "classic-corporate":
        return <ClassicCorporateTemplate data={data} />;
      case "modern-two-column":
        return <ModernTwoColumnTemplate data={data} />;
      case "executive":
        return <ExecutiveTemplate data={data} />;
      case "creative":
        return <CreativeTemplate data={data} />;
      case "student-fresher":
        return <StudentFresherTemplate data={data} />;
      case "elegant-minimal":
        return <ElegantMinimalTemplate data={data} />;
      case "academic-cv":
        return <AcademicCvTemplate data={data} />;
      case "technical-pro":
        return <TechnicalProTemplate data={data} />;
      case "healthcare-pro":
        return <HealthcareProTemplate data={data} />;
      case "graduate-starter":
        return <GraduateStarterTemplate data={data} />;
      case "premium-executive":
        return <PremiumExecutiveTemplate data={data} />;
      case "professional-biodata":
        return <ProfessionalBiodataTemplate data={data} />;
      case "hospitality-service":
        return <HospitalityServiceTemplate data={data} />;
      case "modern-portfolio":
        return <ModernPortfolioTemplate data={data} />;
      case "modern-professional":
      default:
        return <ModernProfessionalTemplate data={data} />;
    }
  };

  const colors = data.colors || getTemplateDefaultColors(data.templateId);

  const scaledWidth = Math.round(A4_WIDTH_PX * activeScale);
  const scaledHeight = Math.round(sheetHeight * activeScale);

  const renderToolbar = (fullscreenView: boolean) => (
    <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 mb-2.5 border-b border-surface-200/80 dark:border-surface-800 shrink-0">
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-brand-50 dark:bg-brand-950/50 text-brand-600 dark:text-brand-400 flex items-center justify-center border border-brand-100 dark:border-brand-900">
          <FileText className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-xs font-bold text-surface-900 dark:text-surface-100 flex items-center gap-1.5">
            <span>Live Resume Preview</span>
            <span className="text-[10px] font-mono font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-1.5 py-0.2 rounded border border-emerald-200 dark:border-emerald-800">
              A4 Vector
            </span>
          </h3>
          <p className="text-[11px] text-surface-500 hidden sm:block">
            Updates in real-time as you type
          </p>
        </div>
      </div>

      {/* Action Buttons: Zoom Controls, Fullscreen & Download PDF */}
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        {/* Zoom Controls */}
        <div className="inline-flex items-center bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-surface-700 p-0.5 shadow-subtle text-xs">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoomMode === "manual" && manualZoomPct <= MIN_ZOOM_PCT}
            className="p-1.5 rounded-lg text-surface-600 hover:text-surface-900 hover:bg-surface-100 dark:text-surface-400 dark:hover:text-surface-100 dark:hover:bg-surface-700 transition-colors disabled:opacity-40"
            title="Zoom out"
            aria-label="Zoom out preview"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span
            className="px-1.5 sm:px-2 text-[11px] font-mono font-medium text-surface-700 dark:text-surface-300 min-w-[42px] text-center tabular-nums"
            title="Current preview scale"
          >
            {displayedZoomPct}%
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoomMode === "manual" && manualZoomPct >= MAX_ZOOM_PCT}
            className="p-1.5 rounded-lg text-surface-600 hover:text-surface-900 hover:bg-surface-100 dark:text-surface-400 dark:hover:text-surface-100 dark:hover:bg-surface-700 transition-colors disabled:opacity-40"
            title="Zoom in"
            aria-label="Zoom in preview"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <div className="w-px h-4 bg-surface-200 dark:bg-surface-700 mx-0.5" />

          <button
            type="button"
            onClick={handleActualSize}
            className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
              zoomMode === "manual" && manualZoomPct === 100
                ? "bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300"
                : "text-surface-600 hover:text-surface-900 hover:bg-surface-100 dark:text-surface-400 dark:hover:text-surface-100 dark:hover:bg-surface-700"
            }`}
            title="Actual Size (100%)"
            aria-label="Actual Size 100%"
          >
            100%
          </button>

          <button
            type="button"
            onClick={handleFitWidth}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
              zoomMode === "fit-width"
                ? "bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300"
                : "text-surface-600 hover:text-surface-900 hover:bg-surface-100 dark:text-surface-400 dark:hover:text-surface-100 dark:hover:bg-surface-700"
            }`}
            title="Fit to Width"
            aria-label="Fit preview to width"
          >
            <MoveHorizontal className="w-3 h-3 hidden sm:inline" />
            <span>Fit Width</span>
          </button>

          <button
            type="button"
            onClick={handleFitPage}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
              zoomMode === "fit-page"
                ? "bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300"
                : "text-surface-600 hover:text-surface-900 hover:bg-surface-100 dark:text-surface-400 dark:hover:text-surface-100 dark:hover:bg-surface-700"
            }`}
            title="Fit to Page"
            aria-label="Fit preview to page"
          >
            <Scan className="w-3 h-3 hidden sm:inline" />
            <span>Fit Page</span>
          </button>

          <div className="w-px h-4 bg-surface-200 dark:bg-surface-700 mx-0.5" />

          <button
            type="button"
            onClick={() => setIsFullscreen(!fullscreenView)}
            className="p-1.5 rounded-lg text-surface-600 hover:text-surface-900 hover:bg-surface-100 dark:text-surface-400 dark:hover:text-surface-100 dark:hover:bg-surface-700 transition-colors"
            title={fullscreenView ? "Exit Fullscreen (Esc)" : "Fullscreen Preview"}
            aria-label={fullscreenView ? "Exit fullscreen preview" : "Open fullscreen preview"}
          >
            {fullscreenView ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* Single Prominent Action: Download PDF */}
        <button
          type="button"
          onClick={handleDownloadPdf}
          disabled={isExporting}
          className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-bold bg-brand-600 text-white hover:bg-brand-700 active:bg-brand-800 transition-all shadow-sm hover:shadow disabled:opacity-60 disabled:cursor-not-allowed"
          title="Download vector resume PDF"
        >
          {isExporting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Generating PDF...</span>
            </>
          ) : (
            <>
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </>
          )}
        </button>

        {fullscreenView && (
          <button
            type="button"
            onClick={() => setIsFullscreen(false)}
            className="p-1.5 rounded-xl bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-300 hover:bg-surface-200 dark:hover:bg-surface-700 border border-surface-200 dark:border-surface-700 transition-colors"
            title="Close Fullscreen (Esc)"
            aria-label="Close fullscreen preview"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );

  const renderScaledSheet = (targetSheetRef: React.RefObject<HTMLDivElement>) => (
    <div
      style={{
        width: `${scaledWidth}px`,
        height: `${scaledHeight}px`,
      }}
      className="mx-auto shrink-0 relative"
    >
      <div
        style={{
          width: `${A4_WIDTH_PX}px`,
          transform: `scale(${activeScale})`,
          transformOrigin: "top left",
          transition: "transform 0.12s ease-out",
        }}
      >
        {/* A4 Sheet Frame (Shadow & Pure White Surface) */}
        <div
          ref={targetSheetRef}
          className="resume-typography-root resume-color-root bg-white rounded-md shadow-float border border-surface-300/80 w-[794px] min-h-[1123px] overflow-hidden select-text"
          style={{
            fontFamily: getFontFamilyCss(data.typography?.fontFamily),
            lineHeight: data.typography?.lineSpacing || DEFAULT_TYPOGRAPHY.lineSpacing,
          }}
        >
          <style
            dangerouslySetInnerHTML={{
              __html: `
                .resume-typography-root,
                .resume-typography-root * {
                  font-family: ${getFontFamilyCss(data.typography?.fontFamily)} !important;
                }
                .resume-typography-root header h1 {
                  font-size: ${data.typography?.nameSize || DEFAULT_TYPOGRAPHY.nameSize}px !important;
                  line-height: 1.15 !important;
                }
                .resume-typography-root header p {
                  font-size: ${data.typography?.titleSize || DEFAULT_TYPOGRAPHY.titleSize}px !important;
                }
                .resume-typography-root header a,
                .resume-typography-root header span {
                  font-size: ${data.typography?.contactSize || DEFAULT_TYPOGRAPHY.contactSize}px !important;
                }
                .resume-typography-root h2 {
                  font-size: ${data.typography?.headingSize || DEFAULT_TYPOGRAPHY.headingSize}px !important;
                }
                .resume-typography-root p,
                .resume-typography-root li,
                .resume-typography-root section span {
                  font-size: ${data.typography?.bodySize || DEFAULT_TYPOGRAPHY.bodySize}px;
                  line-height: ${data.typography?.lineSpacing || DEFAULT_TYPOGRAPHY.lineSpacing};
                }
                .resume-typography-root section {
                  margin-bottom: ${data.typography?.sectionSpacing || DEFAULT_TYPOGRAPHY.sectionSpacing}px !important;
                }
                .resume-typography-root p + p,
                .resume-typography-root ul {
                  margin-top: ${data.typography?.paragraphSpacing || DEFAULT_TYPOGRAPHY.paragraphSpacing}px;
                }

                /* ============================================================ */
                /* Dynamic Colour & Theme Styling                               */
                /* ============================================================ */
                .resume-color-root header h1 {
                  color: ${colors.nameColor} !important;
                }
                .resume-color-root header p,
                .resume-color-root header .resume-job-title {
                  color: ${colors.titleColor} !important;
                }
                .resume-color-root h2,
                .resume-color-root h2 span,
                .resume-color-root h3.text-violet-800 {
                  color: ${colors.headingColor} !important;
                }
                .resume-color-root p,
                .resume-color-root li {
                  color: ${colors.bodyColor};
                }
                .resume-color-root .text-surface-500,
                .resume-color-root .text-surface-600,
                .resume-color-root .text-slate-500,
                .resume-color-root .text-slate-600,
                .resume-color-root .text-stone-500,
                .resume-color-root .text-stone-600,
                .resume-color-root .text-neutral-500,
                .resume-color-root .text-neutral-600 {
                  color: ${colors.secondaryColor};
                }
                .resume-color-root hr,
                .resume-color-root header {
                  border-color: ${colors.dividerColor} !important;
                }
                .resume-color-root h2 {
                  border-color: ${colors.dividerColor} !important;
                }
                .resume-color-root .border-brand-600,
                .resume-color-root .border-brand-500,
                .resume-color-root .border-slate-800,
                .resume-color-root .border-slate-900,
                .resume-color-root .border-violet-500,
                .resume-color-root .border-teal-600,
                .resume-color-root .border-stone-300,
                .resume-color-root .border-stone-800,
                .resume-color-root .border-slate-300,
                .resume-color-root .border-neutral-900 {
                  border-color: ${colors.dividerColor} !important;
                }
                .resume-color-root .border-brand-200,
                .resume-color-root .border-violet-200,
                .resume-color-root .border-violet-300,
                .resume-color-root .border-teal-400 {
                  border-color: ${hexToRgba(colors.dividerColor, 0.45)} !important;
                }
                .resume-color-root .border-brand-100\/60,
                .resume-color-root .border-violet-100,
                .resume-color-root .border-teal-100 {
                  border-color: ${hexToRgba(colors.primaryAccent, 0.2)} !important;
                }
                .resume-color-root svg.lucide:not(.text-white) {
                  color: ${colors.primaryAccent} !important;
                  stroke: ${colors.primaryAccent} !important;
                }
                .resume-color-root svg.lucide.text-white {
                  color: #ffffff !important;
                  stroke: #ffffff !important;
                }
                .resume-color-root .text-brand-600,
                .resume-color-root .text-brand-700,
                .resume-color-root .text-brand-800,
                .resume-color-root .text-violet-600,
                .resume-color-root .text-violet-700,
                .resume-color-root .text-violet-800,
                .resume-color-root .text-violet-900,
                .resume-color-root .text-teal-600,
                .resume-color-root .text-teal-700,
                .resume-color-root .text-teal-800,
                .resume-color-root .text-teal-900 {
                  color: ${colors.primaryAccent} !important;
                }
                .resume-color-root .bg-violet-600,
                .resume-color-root .bg-brand-600,
                .resume-color-root .bg-teal-600 {
                  background-color: ${colors.primaryAccent} !important;
                }
                .resume-color-root .bg-violet-100,
                .resume-color-root .bg-violet-50,
                .resume-color-root .bg-brand-50 {
                  background-color: ${hexToRgba(colors.primaryAccent, 0.1)} !important;
                }
                .resume-color-root .bg-violet-50\/40,
                .resume-color-root .bg-teal-50\/40,
                .resume-color-root .bg-brand-50\/40,
                .resume-color-root .bg-brand-50\/50 {
                  background-color: ${hexToRgba(colors.primaryAccent, 0.06)} !important;
                }
              `,
            }}
          />
          {renderTemplate()}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <div className="flex flex-col h-full bg-surface-100/70 dark:bg-surface-900/60 rounded-2xl border border-surface-200 dark:border-surface-800 p-2.5 sm:p-3.5 overflow-hidden">
        {/* Top Preview Controls Toolbar */}
        {renderToolbar(false)}

        {/* Scrollable Stage Container */}
        <div
          ref={containerRef}
          className="flex-1 min-h-[420px] max-h-[75vh] lg:max-h-none overflow-auto p-2 sm:p-2.5 bg-surface-200/50 dark:bg-surface-950/40 rounded-xl overscroll-contain"
        >
          {renderScaledSheet(sheetRef)}
        </div>

        {/* Stage Bottom Quality Guarantee */}
        <div className="mt-2.5 pt-2.5 border-t border-surface-200/80 dark:border-surface-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-surface-500 shrink-0">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>True Vector Text: Crisp at any zoom, 100% ATS searchable</span>
          </div>
          <div className="flex items-center gap-1.5 font-mono text-[10px]">
            <ShieldCheck className="w-3 h-3 text-brand-600" />
            <span>Zero-Upload Guarantee</span>
          </div>
        </div>
      </div>

      {/* Fullscreen Preview Overlay */}
      {isFullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Fullscreen Resume Preview"
          className="fixed inset-0 z-50 bg-surface-950/90 backdrop-blur-sm flex flex-col p-2 sm:p-4"
        >
          <div className="flex flex-col h-full w-full max-w-[1600px] mx-auto bg-surface-100 dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-800 p-3 sm:p-4 shadow-2xl overflow-hidden">
            {renderToolbar(true)}
            <div
              ref={fullscreenContainerRef}
              className="flex-1 overflow-auto p-3 sm:p-6 bg-surface-200/60 dark:bg-surface-950/60 rounded-xl overscroll-contain"
            >
              {renderScaledSheet(fullscreenSheetRef)}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
