"use client";

import React, { useMemo, useState } from "react";
import { Download, Eye, Layers, Lock, X } from "lucide-react";
import {
  buildPaperFilename,
  composeAnswerKeyDocumentLayout,
  composeDocumentLayout,
  createImmutableExportSnapshot,
  generateAllExaminationSets,
  generatePdfBytesFromSnapshot,
  triggerBlobDownload,
  type ExamSetConfiguration,
  type GeneratedExamSet,
  type QuestionPaperDocument,
  type SessionAssetReference,
} from "@/lib/question-paper-maker";
import { createZipArchive } from "@/lib/utils/zip";
import { Button } from "@/components/common/Button";

export interface ExamSetsDialogProps {
  isOpen: boolean;
  document: QuestionPaperDocument;
  getSessionAssetsMap: () => Map<string, SessionAssetReference>;
  onSaveSetConfig: (config: ExamSetConfiguration) => void;
  onPreviewSet: (setDoc: QuestionPaperDocument | null, isAnswerKey?: boolean) => void;
  onClose: () => void;
}

export const ExamSetsDialog: React.FC<ExamSetsDialogProps> = ({
  isOpen,
  document,
  getSessionAssetsMap,
  onSaveSetConfig,
  onPreviewSet,
  onClose,
}) => {
  const initial = document.examSetConfig ?? {
    setCount: 4,
    setLabels: ["Set A", "Set B", "Set C", "Set D"],
    seed: 1042,
    shuffleQuestions: true,
    shuffleOptions: true,
  };

  const [setCount, setSetCount] = useState(initial.setCount);
  const [seed, setSeed] = useState(initial.seed);
  const [shuffleQuestions, setShuffleQuestions] = useState(initial.shuffleQuestions);
  const [shuffleOptions, setShuffleOptions] = useState(initial.shuffleOptions);
  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const config: ExamSetConfiguration = useMemo(
    () => ({
      setCount,
      setLabels: Array.from({ length: setCount }, (_, i) =>
        initial.setLabels[i]?.trim() || `Set ${String.fromCharCode(65 + i)}`
      ),
      seed,
      shuffleQuestions,
      shuffleOptions,
    }),
    [setCount, seed, shuffleQuestions, shuffleOptions, initial.setLabels]
  );

  const generatedSets: GeneratedExamSet[] = useMemo(() => {
    if (!isOpen) return [];
    return generateAllExaminationSets(document, config);
  }, [isOpen, document, config]);

  if (!isOpen) return null;

  const handleBatchExportZip = async (includeAnswerKeysOnly: boolean) => {
    setIsExporting(true);
    setExportStatus("Preparing sets sequentially...");
    try {
      const assetsMap = getSessionAssetsMap();
      const entries: Array<{ name: string; data: Uint8Array }> = [];

      for (let i = 0; i < generatedSets.length; i++) {
        const setItem = generatedSets[i];
        setExportStatus(
          `Rendering ${setItem.setLabel} (${i + 1}/${generatedSets.length})...`
        );

        const targetLayout = includeAnswerKeysOnly
          ? composeAnswerKeyDocumentLayout(setItem.document, {
              mode: "compact",
              setLabel: setItem.setLabel,
            })
          : composeDocumentLayout(setItem.document, setItem.marks);

        const snapshot = createImmutableExportSnapshot({
          document: setItem.document,
          paperMarks: setItem.marks,
          documentLayout: targetLayout,
          sessionAssets: assetsMap,
          options: {
            format: "pdf",
            dpi: 300,
            jpgQuality: 0.92,
            pageRangeMode: "all",
            customPageRange: "",
            currentPageIndex: 0,
          },
        });

        const pageIndices = targetLayout.pages.map((_, idx) => idx);
        const pdfRes = await generatePdfBytesFromSnapshot(snapshot, pageIndices);
        if (!pdfRes.bytes) continue;
        const suffix = includeAnswerKeysOnly
          ? `${setItem.setLabel.replace(/\s+/g, "_")}_Answer_Key`
          : setItem.setLabel.replace(/\s+/g, "_");
        const pdfName = buildPaperFilename(setItem.document, "pdf", suffix);
        entries.push({ name: pdfName, data: pdfRes.bytes });
      }

      const zipBlob = createZipArchive(entries);
      const zipName = buildPaperFilename(
        document,
        "zip",
        includeAnswerKeysOnly ? "Answer_Keys_CONFIDENTIAL" : "All_Sets"
      );
      triggerBlobDownload(zipBlob, zipName);
      setExportStatus(`Downloaded ${zipName}`);
    } catch (err) {
      setExportStatus(err instanceof Error ? err.message : "Batch export failed.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-surface-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qpm-sets-title"
    >
      <div className="w-full max-w-xl rounded-xl border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 shadow-xl flex flex-col max-h-[85vh] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-surface-200 dark:border-surface-800">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-brand-600" />
            <div>
              <h2 id="qpm-sets-title" className="text-sm font-semibold text-surface-900 dark:text-surface-100">
                Examination Set Generator (Set A–H)
              </h2>
              <p className="text-[11px] text-surface-500">
                Deterministic shuffling preserves marks, passages, OR groups, and option-dependent choices.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Exam Sets"
            className="p-1 rounded text-surface-500 hover:bg-surface-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 overflow-y-auto">
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-xs">
              <span className="font-medium text-surface-700 dark:text-surface-300">
                Number of Sets (2–8)
              </span>
              <input
                type="number"
                min={2}
                max={8}
                value={setCount}
                onChange={(e) =>
                  setSetCount(Math.max(2, Math.min(8, Number(e.target.value) || 2)))
                }
                className="w-full h-8 px-2 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
              />
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-medium text-surface-700 dark:text-surface-300">
                Reproducible Seed
              </span>
              <input
                type="number"
                value={seed}
                onChange={(e) => setSeed(Number(e.target.value) || 1)}
                className="w-full h-8 px-2 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-4 text-xs">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={shuffleQuestions}
                onChange={(e) => setShuffleQuestions(e.target.checked)}
              />
              <span>Shuffle questions within sections</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={shuffleOptions}
                onChange={(e) => setShuffleOptions(e.target.checked)}
              />
              <span>Shuffle MCQ options</span>
            </label>
          </div>

          {/* Generated Sets List */}
          <div className="space-y-1.5">
            {generatedSets.map((s) => (
              <div
                key={s.setLabel}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-surface-200 dark:border-surface-700 p-2.5 bg-surface-50/50 dark:bg-surface-950/30"
              >
                <div>
                  <div className="text-xs font-semibold text-surface-900 dark:text-surface-100">
                    {s.setLabel}
                  </div>
                  <div className="text-[11px] text-surface-500">
                    Questions: {s.marks.totalPopulatedQuestions} • Full Marks:{" "}
                    {s.marks.effectiveDisplayedFullMarks ?? "—"} • Answers:{" "}
                    {s.answerKeySummary.answersProvided}/{s.answerKeySummary.totalQuestions}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      onSaveSetConfig(config);
                      onPreviewSet(s.document, false);
                      onClose();
                    }}
                  >
                    <Eye className="w-3 h-3 mr-1" />
                    Preview Paper
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      onSaveSetConfig(config);
                      onPreviewSet(s.document, true);
                      onClose();
                    }}
                  >
                    <Lock className="w-3 h-3 mr-1" />
                    Preview Key
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {exportStatus && (
            <p className="text-xs font-medium text-brand-700 dark:text-brand-300">
              {exportStatus}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-t border-surface-200 dark:border-surface-800 bg-surface-50 dark:bg-surface-900">
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              variant="primary"
              size="sm"
              disabled={isExporting}
              onClick={() => handleBatchExportZip(false)}
            >
              <Download className="w-3.5 h-3.5 mr-1" />
              All Student Sets (ZIP)
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={isExporting}
              onClick={() => handleBatchExportZip(true)}
            >
              <Lock className="w-3.5 h-3.5 mr-1" />
              Teacher Answer Keys (ZIP)
            </Button>
          </div>
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
};
