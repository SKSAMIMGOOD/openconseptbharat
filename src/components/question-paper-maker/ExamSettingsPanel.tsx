"use client";

import React from "react";
import {
  getUiDictionary,
  type ExaminationInfo,
  type FontReadinessStatus,
  type InstitutionInfo,
  type LanguageConfiguration,
  type LanguageId,
  type PageLayoutConfig,
  type PaperMarksResult,
  type QuestionPaperDocument,
  type StudentFieldsLayoutMode,
  type StudentInfoField,
  type TemplateConfig,
  type TranslationProgressInfo,
  type TypographyConfig,
} from "@/lib/question-paper-maker";
import { cn } from "@/lib/utils/cn";
import { ExamInformationTab } from "./ExamInformationTab";
import { LanguageSettingsTab } from "./LanguageSettingsTab";
import { PageLayoutTab } from "./PageLayoutTab";
import { TemplateSelectionTab } from "./TemplateSelectionTab";

export type SettingsTabId = "exam" | "language" | "layout" | "templates";

export interface ExamSettingsPanelProps {
  document: QuestionPaperDocument;
  paperMarks: PaperMarksResult;
  activeTab: SettingsTabId;
  interfaceLanguage: LanguageId;
  typingLanguage: LanguageId;
  fontReadiness: Record<string, FontReadinessStatus>;
  logoObjectUrl?: string;
  onTabChange: (tab: SettingsTabId) => void;
  onChangeInterfaceLanguage: (lang: LanguageId) => void;
  onChangeTypingLanguage: (lang: LanguageId) => void;
  onUpdateDocumentLanguage: (patch: Partial<LanguageConfiguration>) => void;
  onUpdateFontFamily: (fontFamily: string) => void;
  onUpdatePageLayout: (patch: Partial<PageLayoutConfig>) => void;
  onUpdateTypography: (patch: Partial<TypographyConfig>) => void;
  onUpdateTemplate: (patch: Partial<TemplateConfig>) => void;
  onUpdateInstitution: (
    patch: Partial<InstitutionInfo>,
    transactionId?: string
  ) => void;
  onUpdateExam: (patch: Partial<ExaminationInfo>, transactionId?: string) => void;
  onUpdateStudentFields: (
    studentFields: StudentInfoField[],
    layoutMode?: StudentFieldsLayoutMode,
    transactionId?: string
  ) => void;
  onUploadLogo: (file: File) => Promise<{ ok: boolean; error?: string }>;
  onRemoveLogo: () => void;
  isTranslating?: boolean;
  translationProgress?: TranslationProgressInfo | null;
  onTranslateEntirePaper?: (mode: "all" | "missing-only") => void;
  onCancelTranslation?: () => void;
  onClearAllTranslations?: () => void;
}

const SETTINGS_TABS: readonly { id: SettingsTabId; label: string }[] = [
  { id: "exam", label: "Exam Info" },
  { id: "language", label: "Language" },
  { id: "layout", label: "Layout" },
  { id: "templates", label: "Templates" },
];

export const ExamSettingsPanel: React.FC<ExamSettingsPanelProps> = ({
  document,
  paperMarks,
  activeTab,
  interfaceLanguage,
  typingLanguage,
  fontReadiness,
  logoObjectUrl,
  onTabChange,
  onChangeInterfaceLanguage,
  onChangeTypingLanguage,
  onUpdateDocumentLanguage,
  onUpdateFontFamily,
  onUpdatePageLayout,
  onUpdateTypography,
  onUpdateTemplate,
  onUpdateInstitution,
  onUpdateExam,
  onUpdateStudentFields,
  onUploadLogo,
  onRemoveLogo,
  isTranslating,
  translationProgress,
  onTranslateEntirePaper,
  onCancelTranslation,
  onClearAllTranslations,
}) => {
  const ui = getUiDictionary(interfaceLanguage);
  const tabLabels: Record<SettingsTabId, string> = {
    exam: ui.tabExamInfo,
    language: ui.tabLanguage,
    layout: ui.tabLayout,
    templates: ui.tabTemplates,
  };

  return (
    <section
      aria-label={ui.examSettingsTitle}
      className="flex flex-col h-full min-h-0 min-w-0 bg-white dark:bg-surface-900 rounded-xl border border-slate-200/90 dark:border-surface-800 shadow-subtle overflow-hidden"
    >
      <div className="px-3.5 pt-3 pb-0 border-b border-slate-200 dark:border-surface-800 bg-slate-50/70 dark:bg-surface-900 shrink-0">
        <h2 className="text-sm font-semibold text-surface-900 dark:text-surface-100">
          {ui.examSettingsTitle}
        </h2>

        {/* Compact accessible tab list */}
        <div
          role="tablist"
          aria-label={ui.examSettingsTitle}
          className="mt-2.5 grid grid-cols-4 gap-1"
        >
          {SETTINGS_TABS.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`qpm-settings-tab-${tab.id}`}
                aria-selected={selected}
                aria-controls={`qpm-settings-panel-${tab.id}`}
                onClick={() => onTabChange(tab.id)}
                className={cn(
                  "px-2 py-1.5 text-[11px] font-medium border-b-2 transition-colors truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-t",
                  selected
                    ? "border-brand-600 text-brand-700 dark:text-brand-400 bg-brand-50/40 dark:bg-brand-950/30"
                    : "border-transparent text-surface-500 dark:text-surface-400 hover:text-surface-800 dark:hover:text-surface-200"
                )}
              >
                {tabLabels[tab.id]}
              </button>
            );
          })}
        </div>
      </div>

      <div
        role="tabpanel"
        id={`qpm-settings-panel-${activeTab}`}
        aria-labelledby={`qpm-settings-tab-${activeTab}`}
        tabIndex={0}
        className="flex-1 qpm-scroll-region p-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500"
      >
        {activeTab === "exam" && (
          <ExamInformationTab
            document={document}
            paperMarks={paperMarks}
            logoObjectUrl={logoObjectUrl}
            onUpdateInstitution={onUpdateInstitution}
            onUpdateExam={onUpdateExam}
            onUpdateStudentFields={onUpdateStudentFields}
            onUploadLogo={onUploadLogo}
            onRemoveLogo={onRemoveLogo}
          />
        )}
        {activeTab === "language" && (
          <LanguageSettingsTab
            interfaceLanguage={interfaceLanguage}
            typingLanguage={typingLanguage}
            languageConfig={document.languageConfig}
            fontFamily={document.typography.fontFamily}
            fontReadiness={fontReadiness}
            onChangeInterfaceLanguage={onChangeInterfaceLanguage}
            onChangeTypingLanguage={onChangeTypingLanguage}
            onUpdateDocumentLanguage={onUpdateDocumentLanguage}
            onUpdateFontFamily={onUpdateFontFamily}
            isTranslating={isTranslating}
            translationProgress={translationProgress}
            onTranslateEntirePaper={onTranslateEntirePaper}
            onCancelTranslation={onCancelTranslation}
            onClearAllTranslations={onClearAllTranslations}
          />
        )}
        {activeTab === "layout" && (
          <PageLayoutTab
            pageLayout={document.pageLayout}
            typography={document.typography}
            onUpdatePageLayout={onUpdatePageLayout}
            onUpdateTypography={onUpdateTypography}
          />
        )}
        {activeTab === "templates" && (
          <TemplateSelectionTab
            template={document.template}
            onSelectTemplate={onUpdateTemplate}
            onApplyTemplateDefaults={(typPatch, layoutPatch) => {
              onUpdateTypography(typPatch);
              onUpdatePageLayout(layoutPatch);
            }}
          />
        )}
      </div>
    </section>
  );
};
