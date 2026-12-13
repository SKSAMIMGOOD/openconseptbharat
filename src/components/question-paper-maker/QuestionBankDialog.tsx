"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Download,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  cloneBankItemForPaper,
  createBankItemFromQuestion,
  filterQuestionBankItems,
  importQuestionBankFromBytes,
  mergeQuestionBankItems,
  serializeQuestionBankToBlob,
  triggerBlobDownload,
  type QuestionBankItemV1,
  type QuestionDifficulty,
  type QuestionPaperDocument,
  type QuestionRecord,
  type QuestionType,
} from "@/lib/question-paper-maker";
import { Button } from "@/components/common/Button";

export interface QuestionBankDialogProps {
  isOpen: boolean;
  bankItems: QuestionBankItemV1[];
  onChangeBankItems: (next: QuestionBankItemV1[]) => void;
  activeDocument: QuestionPaperDocument;
  onInsertQuestionsIntoPaper: (questions: QuestionRecord[]) => void;
  onClose: () => void;
}

export const QuestionBankDialog: React.FC<QuestionBankDialogProps> = ({
  isOpen,
  bankItems,
  onChangeBankItems,
  activeDocument,
  onInsertQuestionsIntoPaper,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<QuestionType | "all">("all");
  const [diffFilter, setDiffFilter] = useState<QuestionDifficulty | "all">("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [importMode, setImportMode] = useState<"merge" | "replace">("merge");
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      filterQuestionBankItems(bankItems, {
        query,
        questionType: typeFilter,
        difficulty: diffFilter,
      }),
    [bankItems, query, typeFilter, diffFilter]
  );

  if (!isOpen) return null;

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAllFiltered = () => {
    if (filtered.every((it) => selectedIds.has(it.id))) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((it) => it.id)));
    }
  };

  const handleAddFromPaper = () => {
    const incoming: QuestionBankItemV1[] = [];
    for (const sec of activeDocument.sections) {
      for (const q of sec.questions) {
        if (q.prompt.text.trim() || q.attachments.length > 0) {
          incoming.push(createBankItemFromQuestion(q, activeDocument));
        }
      }
    }
    if (incoming.length === 0) {
      setNotice("No populated questions found in the current paper.");
      return;
    }
    const merged = mergeQuestionBankItems(bankItems, incoming);
    onChangeBankItems(merged);
    setNotice(`Added questions from current paper (total in bank: ${merged.length}).`);
  };

  const handleExportBank = () => {
    const blob = serializeQuestionBankToBlob({
      bankTitle: activeDocument.exam.subject || "Question Bank",
      items: bankItems,
    });
    const safeName = (activeDocument.exam.subject || "Question_Bank").replace(
      /[<>:"/\\|?*]/g,
      "_"
    );
    triggerBlobDownload(blob, `${safeName}.qbank`);
    setNotice("Downloaded .qbank file to your device (stored in browser memory only until saved).");
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const res = importQuestionBankFromBytes(bytes);
    if (!res.isValid || !res.bank) {
      setNotice(res.errors[0] || "Invalid .qbank file.");
      return;
    }
    if (importMode === "replace") {
      onChangeBankItems(res.bank.items);
      setSelectedIds(new Set());
      setNotice(`Replaced bank with ${res.bank.items.length} imported questions.`);
    } else {
      const merged = mergeQuestionBankItems(bankItems, res.bank.items);
      onChangeBankItems(merged);
      setNotice(`Merged ${res.bank.items.length} questions (total: ${merged.length}).`);
    }
  };

  const handleInsertSelected = () => {
    const chosen = bankItems.filter((it) => selectedIds.has(it.id));
    if (chosen.length === 0) return;
    const clones = chosen.map(cloneBankItemForPaper);
    onInsertQuestionsIntoPaper(clones);
    setNotice(`Inserted ${clones.length} question(s) into the active paper.`);
  };

  const handleDeleteSelected = () => {
    if (selectedIds.size === 0) return;
    onChangeBankItems(bankItems.filter((it) => !selectedIds.has(it.id)));
    setSelectedIds(new Set());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-surface-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qpm-qbank-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 shadow-xl flex flex-col max-h-[85vh] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-surface-200 dark:border-surface-800">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-brand-600" />
            <div>
              <h2 id="qpm-qbank-title" className="text-sm font-semibold text-surface-900 dark:text-surface-100">
                Temporary Question Bank ({bankItems.length})
              </h2>
              <p className="text-[11px] text-surface-500">
                Held in browser memory only. Export .qbank to keep reusable collections.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Question Bank"
            className="p-1 rounded text-surface-500 hover:bg-surface-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="p-3 border-b border-surface-200 dark:border-surface-800 space-y-2 bg-surface-50/70 dark:bg-surface-950/30">
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-3.5 h-3.5 text-surface-400 absolute left-2.5 top-2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search questions, subject, topic..."
                className="w-full h-7 pl-8 pr-2 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
              />
            </div>

            <select
              aria-label="Filter by question type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as QuestionType | "all")}
              className="h-7 px-2 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
            >
              <option value="all">All Types</option>
              <option value="mcq">MCQ</option>
              <option value="multiple-correct">Multiple Correct</option>
              <option value="fill-in-blanks">Fill Blanks</option>
              <option value="true-false">True / False</option>
              <option value="short-answer">Short Answer</option>
              <option value="long-answer">Long Answer</option>
              <option value="numerical">Numerical</option>
              <option value="assertion-reason">Assertion-Reason</option>
              <option value="one-word">One Word</option>
            </select>

            <select
              aria-label="Filter by difficulty"
              value={diffFilter}
              onChange={(e) => setDiffFilter(e.target.value as QuestionDifficulty | "all")}
              className="h-7 px-2 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
            >
              <option value="all">All Difficulty</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Button variant="outline" size="sm" onClick={handleAddFromPaper}>
                <Plus className="w-3.5 h-3.5 mr-1" />
                Add from Current Paper
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".qbank,application/json"
                className="hidden"
                onChange={handleImportFile}
              />
              <select
                aria-label="Import mode"
                value={importMode}
                onChange={(e) => setImportMode(e.target.value as "merge" | "replace")}
                className="h-7 px-1.5 rounded border border-surface-300 bg-white text-[11px]"
              >
                <option value="merge">Merge on Import</option>
                <option value="replace">Replace on Import</option>
              </select>
              <Button
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="w-3.5 h-3.5 mr-1" />
                Import .qbank
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={bankItems.length === 0}
                onClick={handleExportBank}
              >
                <Download className="w-3.5 h-3.5 mr-1" />
                Export .qbank
              </Button>
            </div>
          </div>

          {notice && (
            <p className="text-[11px] text-brand-700 dark:text-brand-300">{notice}</p>
          )}
        </div>

        {/* Item list */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-surface-500">
              No questions in bank matching your filters. Click &ldquo;Add from Current Paper&rdquo; or import a .qbank file.
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between pb-1">
                <button
                  type="button"
                  onClick={handleSelectAllFiltered}
                  className="text-[11px] font-medium text-brand-600 hover:underline"
                >
                  {filtered.every((it) => selectedIds.has(it.id))
                    ? "Deselect All"
                    : `Select All (${filtered.length})`}
                </button>
                <span className="text-[11px] text-surface-500">
                  {selectedIds.size} selected
                </span>
              </div>

              {filtered.map((item) => (
                <label
                  key={item.id}
                  className="flex items-start gap-2 rounded-lg border border-surface-200 dark:border-surface-700 p-2 cursor-pointer hover:bg-surface-50 dark:hover:bg-surface-800/50"
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.has(item.id)}
                    onChange={() => toggleSelect(item.id)}
                    className="mt-0.5"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-surface-900 dark:text-surface-100 line-clamp-2">
                      {item.question.prompt.text || "(Untitled / Attachment Question)"}
                    </div>
                    <div className="flex flex-wrap gap-2 mt-0.5 text-[10px] text-surface-500">
                      <span className="uppercase font-semibold">{item.questionType}</span>
                      <span>• {item.subject}</span>
                      <span>• {item.difficulty}</span>
                      {item.answerKey && <span>• Answer key included</span>}
                    </div>
                  </div>
                </label>
              ))}
            </>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-t border-surface-200 dark:border-surface-800 bg-surface-50 dark:bg-surface-900">
          <Button
            variant="outline"
            size="sm"
            disabled={selectedIds.size === 0}
            onClick={handleDeleteSelected}
          >
            <Trash2 className="w-3.5 h-3.5 mr-1 text-red-600" />
            Delete Selected
          </Button>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Close
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={selectedIds.size === 0}
              onClick={handleInsertSelected}
            >
              Insert Selected ({selectedIds.size})
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
