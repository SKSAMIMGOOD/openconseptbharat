/**
 * Question Paper Maker — Structured Document, Section & Question Translator
 *
 * Extracts only translatable text fields across all 16 question types,
 * sections, and exam metadata, processes them through a controlled queue
 * with progress, cancellation, and stale-source protection, and writes
 * results back into optional secondary-language fields.
 */

import type {
  ExaminationInfo,
  QuestionAttachment,
  QuestionOption,
  QuestionPaperDocument,
  QuestionRecord,
  QuestionSection,
  RichContent,
  SubQuestion,
} from "../../types/document.ts";
import type {
  FieldTranslationMeta,
  LanguageId,
} from "../../types/language.ts";
import { computeSourceFingerprint } from "./protected-tokens.ts";
import { translationService } from "./service.ts";
import type {
  BatchTranslationSummary,
  TranslationProgressInfo,
  TranslationScopeMode,
} from "./types.ts";

interface TranslatableTask {
  key: string;
  sourceText: string;
  existingSecondary?: string;
  existingMeta?: FieldTranslationMeta;
  apply: (
    doc: QuestionPaperDocument,
    result: {
      ok: boolean;
      translatedText?: string;
      skippedSymbolic?: boolean;
      errorMessage?: string;
    },
    targetLanguage: LanguageId,
    fingerprint: string
  ) => QuestionPaperDocument;
}

function shouldSkipTask(
  task: TranslatableTask,
  mode: TranslationScopeMode,
  targetLanguage: LanguageId
): boolean {
  if (!task.sourceText.trim()) return true;
  if (mode === "missing-only") {
    const hasSecondary = Boolean(task.existingSecondary?.trim());
    const status = task.existingMeta?.status;
    const sameLang =
      !task.existingMeta?.targetLanguage ||
      task.existingMeta.targetLanguage === targetLanguage;
    if (
      hasSecondary &&
      sameLang &&
      (status === "translated" || status === "manually-edited")
    ) {
      return true;
    }
  }
  return false;
}

function buildMeta(
  ok: boolean,
  targetLanguage: LanguageId,
  fingerprint: string,
  errorMessage?: string
): FieldTranslationMeta {
  return {
    status: ok ? "translated" : "failed",
    targetLanguage,
    sourceFingerprint: fingerprint,
    errorMessage: ok ? undefined : errorMessage,
    updatedAt: Date.now(),
  };
}

function applyRichContentResult(
  rc: RichContent,
  result: {
    ok: boolean;
    translatedText?: string;
    skippedSymbolic?: boolean;
    errorMessage?: string;
  },
  targetLanguage: LanguageId,
  fingerprint: string
): RichContent {
  if (!result.ok) {
    return {
      ...rc,
      translationMeta: buildMeta(
        false,
        targetLanguage,
        fingerprint,
        result.errorMessage
      ),
    };
  }
  // Do not duplicate pure numerical/symbolic text into secondaryText
  const nextSecondary = result.skippedSymbolic ? "" : result.translatedText ?? "";
  return {
    ...rc,
    secondaryText: nextSecondary,
    translationMeta: buildMeta(true, targetLanguage, fingerprint),
  };
}

function updateQuestionInDoc(
  doc: QuestionPaperDocument,
  sectionId: string,
  questionId: string,
  updater: (q: QuestionRecord) => QuestionRecord
): QuestionPaperDocument {
  return {
    ...doc,
    sections: doc.sections.map((sec) =>
      sec.id !== sectionId
        ? sec
        : {
            ...sec,
            questions: sec.questions.map((q) =>
              q.id !== questionId ? q : updater(q)
            ),
          }
    ),
  };
}

function collectOptionTasks(
  prefix: string,
  options: readonly QuestionOption[] | undefined,
  getOptions: (q: QuestionRecord) => readonly QuestionOption[] | undefined,
  setOptions: (q: QuestionRecord, next: QuestionOption[]) => QuestionRecord,
  sectionId: string,
  questionId: string
): TranslatableTask[] {
  if (!options || options.length === 0) return [];
  return options.map((opt, idx) => ({
    key: `${prefix}.opt.${opt.id}`,
    sourceText: opt.content.text,
    existingSecondary: opt.content.secondaryText,
    existingMeta: opt.content.translationMeta,
    apply: (doc, res, lang, fp) =>
      updateQuestionInDoc(doc, sectionId, questionId, (q) => {
        const current = getOptions(q);
        if (!current) return q;
        const next = current.map((o, i) =>
          i === idx || o.id === opt.id
            ? { ...o, content: applyRichContentResult(o.content, res, lang, fp) }
            : o
        );
        return setOptions(q, next);
      }),
  }));
}

function collectAttachmentTasks(
  prefix: string,
  attachments: readonly QuestionAttachment[],
  getAttachments: (q: QuestionRecord) => readonly QuestionAttachment[],
  setAttachments: (
    q: QuestionRecord,
    next: QuestionAttachment[]
  ) => QuestionRecord,
  sectionId: string,
  questionId: string
): TranslatableTask[] {
  const tasks: TranslatableTask[] = [];
  attachments.forEach((att, idx) => {
    if (att.caption?.trim()) {
      tasks.push({
        key: `${prefix}.att.${att.id}.caption`,
        sourceText: att.caption,
        existingSecondary: att.secondaryCaption,
        existingMeta: att.translationMeta?.caption,
        apply: (doc, res, lang, fp) =>
          updateQuestionInDoc(doc, sectionId, questionId, (q) => {
            const list = getAttachments(q);
            const next = list.map((a, i) =>
              i === idx || a.id === att.id
                ? {
                    ...a,
                    secondaryCaption: res.ok
                      ? res.skippedSymbolic
                        ? ""
                        : res.translatedText ?? ""
                      : a.secondaryCaption,
                    translationMeta: {
                      ...a.translationMeta,
                      caption: buildMeta(res.ok, lang, fp, res.errorMessage),
                    },
                  }
                : a
            );
            return setAttachments(q, next);
          }),
      });
    }
    if (att.labels && att.labels.length > 0) {
      att.labels.forEach((label, lIdx) => {
        if (!label.trim()) return;
        tasks.push({
          key: `${prefix}.att.${att.id}.label.${lIdx}`,
          sourceText: label,
          existingSecondary: att.secondaryLabels?.[lIdx],
          existingMeta: att.translationMeta?.[`label.${lIdx}`],
          apply: (doc, res, lang, fp) =>
            updateQuestionInDoc(doc, sectionId, questionId, (q) => {
              const list = getAttachments(q);
              const next = list.map((a, i) => {
                if (i !== idx && a.id !== att.id) return a;
                const nextLabels = [...(a.secondaryLabels ?? [])];
                if (res.ok) {
                  nextLabels[lIdx] = res.skippedSymbolic
                    ? ""
                    : res.translatedText ?? "";
                }
                return {
                  ...a,
                  secondaryLabels: nextLabels,
                  translationMeta: {
                    ...a.translationMeta,
                    [`label.${lIdx}`]: buildMeta(
                      res.ok,
                      lang,
                      fp,
                      res.errorMessage
                    ),
                  },
                };
              });
              return setAttachments(q, next);
            }),
        });
      });
    }
  });
  return tasks;
}

function collectSubQuestionTasks(
  prefix: string,
  subQuestions: readonly SubQuestion[] | undefined,
  getSubs: (q: QuestionRecord) => readonly SubQuestion[] | undefined,
  setSubs: (q: QuestionRecord, next: SubQuestion[]) => QuestionRecord,
  sectionId: string,
  questionId: string
): TranslatableTask[] {
  if (!subQuestions || subQuestions.length === 0) return [];
  const tasks: TranslatableTask[] = [];
  subQuestions.forEach((sq, sIdx) => {
    tasks.push({
      key: `${prefix}.sq.${sq.id}.prompt`,
      sourceText: sq.prompt.text,
      existingSecondary: sq.prompt.secondaryText,
      existingMeta: sq.prompt.translationMeta,
      apply: (doc, res, lang, fp) =>
        updateQuestionInDoc(doc, sectionId, questionId, (q) => {
          const subs = getSubs(q);
          if (!subs) return q;
          return setSubs(
            q,
            subs.map((item, i) =>
              i === sIdx || item.id === sq.id
                ? { ...item, prompt: applyRichContentResult(item.prompt, res, lang, fp) }
                : item
            )
          );
        }),
    });

    if (sq.options && sq.options.length > 0) {
      sq.options.forEach((opt, oIdx) => {
        tasks.push({
          key: `${prefix}.sq.${sq.id}.opt.${opt.id}`,
          sourceText: opt.content.text,
          existingSecondary: opt.content.secondaryText,
          existingMeta: opt.content.translationMeta,
          apply: (doc, res, lang, fp) =>
            updateQuestionInDoc(doc, sectionId, questionId, (q) => {
              const subs = getSubs(q);
              if (!subs) return q;
              return setSubs(
                q,
                subs.map((item, i) =>
                  i === sIdx || item.id === sq.id
                    ? {
                        ...item,
                        options: (item.options ?? []).map((o, oi) =>
                          oi === oIdx || o.id === opt.id
                            ? {
                                ...o,
                                content: applyRichContentResult(
                                  o.content,
                                  res,
                                  lang,
                                  fp
                                ),
                              }
                            : o
                        ),
                      }
                    : item
                )
              );
            }),
        });
      });
    }

    if (sq.answerKey?.explanation?.text.trim()) {
      tasks.push({
        key: `${prefix}.sq.${sq.id}.explanation`,
        sourceText: sq.answerKey.explanation.text,
        existingSecondary: sq.answerKey.explanation.secondaryText,
        existingMeta: sq.answerKey.explanation.translationMeta,
        apply: (doc, res, lang, fp) =>
          updateQuestionInDoc(doc, sectionId, questionId, (q) => {
            const subs = getSubs(q);
            if (!subs) return q;
            return setSubs(
              q,
              subs.map((item, i) =>
                (i === sIdx || item.id === sq.id) && item.answerKey?.explanation
                  ? {
                      ...item,
                      answerKey: {
                        ...item.answerKey,
                        explanation: applyRichContentResult(
                          item.answerKey.explanation,
                          res,
                          lang,
                          fp
                        ),
                      },
                    }
                  : item
              )
            );
          }),
      });
    }
  });
  return tasks;
}

export function collectQuestionTasks(
  sectionId: string,
  q: QuestionRecord
): TranslatableTask[] {
  const tasks: TranslatableTask[] = [];
  const prefix = `sec.${sectionId}.q.${q.id}`;

  // 1. Primary prompt
  tasks.push({
    key: `${prefix}.prompt`,
    sourceText: q.prompt.text,
    existingSecondary: q.prompt.secondaryText,
    existingMeta: q.prompt.translationMeta,
    apply: (doc, res, lang, fp) =>
      updateQuestionInDoc(doc, sectionId, q.id, (curr) => ({
        ...curr,
        prompt: applyRichContentResult(curr.prompt, res, lang, fp),
      })),
  });

  // 2. Type-specific fields across all 16 question types
  if (
    q.type === "mcq" ||
    q.type === "multiple-correct" ||
    q.type === "image-based" ||
    q.type === "custom"
  ) {
    tasks.push(
      ...collectOptionTasks(
        prefix,
        q.options,
        (curr) => ("options" in curr ? curr.options : undefined),
        (curr, next) => ({ ...curr, options: next } as QuestionRecord),
        sectionId,
        q.id
      )
    );
  }

  if (q.type === "assertion-reason") {
    tasks.push({
      key: `${prefix}.assertion`,
      sourceText: q.assertion.text,
      existingSecondary: q.assertion.secondaryText,
      existingMeta: q.assertion.translationMeta,
      apply: (doc, res, lang, fp) =>
        updateQuestionInDoc(doc, sectionId, q.id, (curr) =>
          curr.type === "assertion-reason"
            ? {
                ...curr,
                assertion: applyRichContentResult(curr.assertion, res, lang, fp),
              }
            : curr
        ),
    });
    tasks.push({
      key: `${prefix}.reason`,
      sourceText: q.reason.text,
      existingSecondary: q.reason.secondaryText,
      existingMeta: q.reason.translationMeta,
      apply: (doc, res, lang, fp) =>
        updateQuestionInDoc(doc, sectionId, q.id, (curr) =>
          curr.type === "assertion-reason"
            ? {
                ...curr,
                reason: applyRichContentResult(curr.reason, res, lang, fp),
              }
            : curr
        ),
    });
    tasks.push(
      ...collectOptionTasks(
        prefix,
        q.options,
        (curr) => (curr.type === "assertion-reason" ? curr.options : undefined),
        (curr, next) =>
          curr.type === "assertion-reason" ? { ...curr, options: next } : curr,
        sectionId,
        q.id
      )
    );
  }

  if (q.type === "true-false") {
    if (q.trueLabel?.trim()) {
      tasks.push({
        key: `${prefix}.trueLabel`,
        sourceText: q.trueLabel,
        existingSecondary: q.secondaryTrueLabel,
        existingMeta: q.secondaryFieldMeta?.trueLabel,
        apply: (doc, res, lang, fp) =>
          updateQuestionInDoc(doc, sectionId, q.id, (curr) =>
            curr.type === "true-false"
              ? {
                  ...curr,
                  secondaryTrueLabel: res.ok
                    ? res.translatedText ?? ""
                    : curr.secondaryTrueLabel,
                  secondaryFieldMeta: {
                    ...curr.secondaryFieldMeta,
                    trueLabel: buildMeta(res.ok, lang, fp, res.errorMessage),
                  },
                }
              : curr
          ),
      });
    }
    if (q.falseLabel?.trim()) {
      tasks.push({
        key: `${prefix}.falseLabel`,
        sourceText: q.falseLabel,
        existingSecondary: q.secondaryFalseLabel,
        existingMeta: q.secondaryFieldMeta?.falseLabel,
        apply: (doc, res, lang, fp) =>
          updateQuestionInDoc(doc, sectionId, q.id, (curr) =>
            curr.type === "true-false"
              ? {
                  ...curr,
                  secondaryFalseLabel: res.ok
                    ? res.translatedText ?? ""
                    : curr.secondaryFalseLabel,
                  secondaryFieldMeta: {
                    ...curr.secondaryFieldMeta,
                    falseLabel: buildMeta(res.ok, lang, fp, res.errorMessage),
                  },
                }
              : curr
          ),
      });
    }
  }

  if (q.type === "match-columns") {
    q.pairs.forEach((pair, pIdx) => {
      tasks.push({
        key: `${prefix}.pair.${pair.id}.left`,
        sourceText: pair.left.text,
        existingSecondary: pair.left.secondaryText,
        existingMeta: pair.left.translationMeta,
        apply: (doc, res, lang, fp) =>
          updateQuestionInDoc(doc, sectionId, q.id, (curr) =>
            curr.type === "match-columns"
              ? {
                  ...curr,
                  pairs: curr.pairs.map((p, i) =>
                    i === pIdx || p.id === pair.id
                      ? {
                          ...p,
                          left: applyRichContentResult(p.left, res, lang, fp),
                        }
                      : p
                  ),
                }
              : curr
          ),
      });
      tasks.push({
        key: `${prefix}.pair.${pair.id}.right`,
        sourceText: pair.right.text,
        existingSecondary: pair.right.secondaryText,
        existingMeta: pair.right.translationMeta,
        apply: (doc, res, lang, fp) =>
          updateQuestionInDoc(doc, sectionId, q.id, (curr) =>
            curr.type === "match-columns"
              ? {
                  ...curr,
                  pairs: curr.pairs.map((p, i) =>
                    i === pIdx || p.id === pair.id
                      ? {
                          ...p,
                          right: applyRichContentResult(p.right, res, lang, fp),
                        }
                      : p
                  ),
                }
              : curr
          ),
      });
    });

    if (q.leftItems) {
      tasks.push(
        ...collectOptionTasks(
          `${prefix}.leftItems`,
          q.leftItems,
          (curr) => (curr.type === "match-columns" ? curr.leftItems : undefined),
          (curr, next) =>
            curr.type === "match-columns" ? { ...curr, leftItems: next } : curr,
          sectionId,
          q.id
        )
      );
    }
    if (q.rightItems) {
      tasks.push(
        ...collectOptionTasks(
          `${prefix}.rightItems`,
          q.rightItems,
          (curr) => (curr.type === "match-columns" ? curr.rightItems : undefined),
          (curr, next) =>
            curr.type === "match-columns" ? { ...curr, rightItems: next } : curr,
          sectionId,
          q.id
        )
      );
    }
  }

  if (q.type === "comprehension") {
    if (q.passageTitle?.trim()) {
      tasks.push({
        key: `${prefix}.passageTitle`,
        sourceText: q.passageTitle,
        existingSecondary: q.secondaryPassageTitle,
        existingMeta: q.secondaryFieldMeta?.passageTitle,
        apply: (doc, res, lang, fp) =>
          updateQuestionInDoc(doc, sectionId, q.id, (curr) =>
            curr.type === "comprehension"
              ? {
                  ...curr,
                  secondaryPassageTitle: res.ok
                    ? res.translatedText ?? ""
                    : curr.secondaryPassageTitle,
                  secondaryFieldMeta: {
                    ...curr.secondaryFieldMeta,
                    passageTitle: buildMeta(res.ok, lang, fp, res.errorMessage),
                  },
                }
              : curr
          ),
      });
    }
    tasks.push({
      key: `${prefix}.passage`,
      sourceText: q.passage.text,
      existingSecondary: q.passage.secondaryText,
      existingMeta: q.passage.translationMeta,
      apply: (doc, res, lang, fp) =>
        updateQuestionInDoc(doc, sectionId, q.id, (curr) =>
          curr.type === "comprehension"
            ? {
                ...curr,
                passage: applyRichContentResult(curr.passage, res, lang, fp),
              }
            : curr
        ),
    });
  }

  if (q.type === "case-study") {
    if (q.caseTitle?.trim()) {
      tasks.push({
        key: `${prefix}.caseTitle`,
        sourceText: q.caseTitle,
        existingSecondary: q.secondaryCaseTitle,
        existingMeta: q.secondaryFieldMeta?.caseTitle,
        apply: (doc, res, lang, fp) =>
          updateQuestionInDoc(doc, sectionId, q.id, (curr) =>
            curr.type === "case-study"
              ? {
                  ...curr,
                  secondaryCaseTitle: res.ok
                    ? res.translatedText ?? ""
                    : curr.secondaryCaseTitle,
                  secondaryFieldMeta: {
                    ...curr.secondaryFieldMeta,
                    caseTitle: buildMeta(res.ok, lang, fp, res.errorMessage),
                  },
                }
              : curr
          ),
      });
    }
    tasks.push({
      key: `${prefix}.caseText`,
      sourceText: q.caseText.text,
      existingSecondary: q.caseText.secondaryText,
      existingMeta: q.caseText.translationMeta,
      apply: (doc, res, lang, fp) =>
        updateQuestionInDoc(doc, sectionId, q.id, (curr) =>
          curr.type === "case-study"
            ? {
                ...curr,
                caseText: applyRichContentResult(curr.caseText, res, lang, fp),
              }
            : curr
        ),
    });
  }

  if (q.type === "numerical" && q.givenValues?.trim()) {
    tasks.push({
      key: `${prefix}.givenValues`,
      sourceText: q.givenValues,
      existingSecondary: q.secondaryGivenValues,
      existingMeta: q.secondaryFieldMeta?.givenValues,
      apply: (doc, res, lang, fp) =>
        updateQuestionInDoc(doc, sectionId, q.id, (curr) =>
          curr.type === "numerical"
            ? {
                ...curr,
                secondaryGivenValues: res.ok
                  ? res.skippedSymbolic
                    ? ""
                    : res.translatedText ?? ""
                  : curr.secondaryGivenValues,
                secondaryFieldMeta: {
                  ...curr.secondaryFieldMeta,
                  givenValues: buildMeta(res.ok, lang, fp, res.errorMessage),
                },
              }
            : curr
        ),
    });
  }

  if (q.type === "diagram" && q.diagramInstruction?.trim()) {
    tasks.push({
      key: `${prefix}.diagramInstruction`,
      sourceText: q.diagramInstruction,
      existingSecondary: q.secondaryDiagramInstruction,
      existingMeta: q.secondaryFieldMeta?.diagramInstruction,
      apply: (doc, res, lang, fp) =>
        updateQuestionInDoc(doc, sectionId, q.id, (curr) =>
          curr.type === "diagram"
            ? {
                ...curr,
                secondaryDiagramInstruction: res.ok
                  ? res.translatedText ?? ""
                  : curr.secondaryDiagramInstruction,
                secondaryFieldMeta: {
                  ...curr.secondaryFieldMeta,
                  diagramInstruction: buildMeta(
                    res.ok,
                    lang,
                    fp,
                    res.errorMessage
                  ),
                },
              }
            : curr
        ),
    });
  }

  if (q.type === "arrange-order") {
    tasks.push(
      ...collectOptionTasks(
        `${prefix}.items`,
        q.items,
        (curr) => (curr.type === "arrange-order" ? curr.items : undefined),
        (curr, next) =>
          curr.type === "arrange-order" ? { ...curr, items: next } : curr,
        sectionId,
        q.id
      )
    );
  }

  if (q.type === "custom" && q.customTypeLabel.trim()) {
    tasks.push({
      key: `${prefix}.customTypeLabel`,
      sourceText: q.customTypeLabel,
      existingSecondary: q.secondaryCustomTypeLabel,
      existingMeta: q.secondaryFieldMeta?.customTypeLabel,
      apply: (doc, res, lang, fp) =>
        updateQuestionInDoc(doc, sectionId, q.id, (curr) =>
          curr.type === "custom"
            ? {
                ...curr,
                secondaryCustomTypeLabel: res.ok
                  ? res.translatedText ?? ""
                  : curr.secondaryCustomTypeLabel,
                secondaryFieldMeta: {
                  ...curr.secondaryFieldMeta,
                  customTypeLabel: buildMeta(
                    res.ok,
                    lang,
                    fp,
                    res.errorMessage
                  ),
                },
              }
            : curr
        ),
    });
  }

  // 3. Attachments (captions & editable diagram labels)
  tasks.push(
    ...collectAttachmentTasks(
      prefix,
      q.attachments,
      (curr) => curr.attachments,
      (curr, next) => ({ ...curr, attachments: next }),
      sectionId,
      q.id
    )
  );

  // 4. Sub-questions
  tasks.push(
    ...collectSubQuestionTasks(
      prefix,
      q.subQuestions,
      (curr) => curr.subQuestions,
      (curr, next) => ({ ...curr, subQuestions: next }),
      sectionId,
      q.id
    )
  );

  // 5. Answer explanation
  if (q.answerKey?.explanation?.text.trim()) {
    tasks.push({
      key: `${prefix}.explanation`,
      sourceText: q.answerKey.explanation.text,
      existingSecondary: q.answerKey.explanation.secondaryText,
      existingMeta: q.answerKey.explanation.translationMeta,
      apply: (doc, res, lang, fp) =>
        updateQuestionInDoc(doc, sectionId, q.id, (curr) =>
          curr.answerKey?.explanation
            ? {
                ...curr,
                answerKey: {
                  ...curr.answerKey,
                  explanation: applyRichContentResult(
                    curr.answerKey.explanation,
                    res,
                    lang,
                    fp
                  ),
                },
              }
            : curr
        ),
    });
  }

  // 6. Internal OR alternative
  if (q.orAlternative) {
    tasks.push({
      key: `${prefix}.or.prompt`,
      sourceText: q.orAlternative.prompt.text,
      existingSecondary: q.orAlternative.prompt.secondaryText,
      existingMeta: q.orAlternative.prompt.translationMeta,
      apply: (doc, res, lang, fp) =>
        updateQuestionInDoc(doc, sectionId, q.id, (curr) =>
          curr.orAlternative
            ? {
                ...curr,
                orAlternative: {
                  ...curr.orAlternative,
                  prompt: applyRichContentResult(
                    curr.orAlternative.prompt,
                    res,
                    lang,
                    fp
                  ),
                },
              }
            : curr
        ),
    });
    tasks.push(
      ...collectAttachmentTasks(
        `${prefix}.or`,
        q.orAlternative.attachments,
        (curr) => curr.orAlternative?.attachments ?? [],
        (curr, next) =>
          curr.orAlternative
            ? {
                ...curr,
                orAlternative: { ...curr.orAlternative, attachments: next },
              }
            : curr,
        sectionId,
        q.id
      )
    );
    tasks.push(
      ...collectSubQuestionTasks(
        `${prefix}.or`,
        q.orAlternative.subQuestions,
        (curr) => curr.orAlternative?.subQuestions,
        (curr, next) =>
          curr.orAlternative
            ? {
                ...curr,
                orAlternative: { ...curr.orAlternative, subQuestions: next },
              }
            : curr,
        sectionId,
        q.id
      )
    );
  }

  return tasks;
}

export function collectSectionTasks(sec: QuestionSection): TranslatableTask[] {
  const tasks: TranslatableTask[] = [];

  if (sec.customTitle.trim()) {
    tasks.push({
      key: `sec.${sec.id}.customTitle`,
      sourceText: sec.customTitle,
      existingSecondary: sec.secondaryCustomTitle,
      existingMeta: sec.translationMeta?.customTitle,
      apply: (doc, res, lang, fp) => ({
        ...doc,
        sections: doc.sections.map((s) =>
          s.id !== sec.id
            ? s
            : {
                ...s,
                secondaryCustomTitle: res.ok
                  ? res.translatedText ?? ""
                  : s.secondaryCustomTitle,
                translationMeta: {
                  ...s.translationMeta,
                  customTitle: buildMeta(res.ok, lang, fp, res.errorMessage),
                },
              }
        ),
      }),
    });
  }

  if (sec.instructions.trim()) {
    tasks.push({
      key: `sec.${sec.id}.instructions`,
      sourceText: sec.instructions,
      existingSecondary: sec.secondaryInstructions,
      existingMeta: sec.translationMeta?.instructions,
      apply: (doc, res, lang, fp) => ({
        ...doc,
        sections: doc.sections.map((s) =>
          s.id !== sec.id
            ? s
            : {
                ...s,
                secondaryInstructions: res.ok
                  ? res.translatedText ?? ""
                  : s.secondaryInstructions,
                translationMeta: {
                  ...s.translationMeta,
                  instructions: buildMeta(res.ok, lang, fp, res.errorMessage),
                },
              }
        ),
      }),
    });
  }

  for (const q of sec.questions) {
    tasks.push(...collectQuestionTasks(sec.id, q));
  }

  return tasks;
}

export function collectDocumentTasks(
  doc: QuestionPaperDocument
): TranslatableTask[] {
  const tasks: TranslatableTask[] = [];

  if (doc.exam.examinationName.trim()) {
    tasks.push({
      key: "exam.examinationName",
      sourceText: doc.exam.examinationName,
      existingSecondary: doc.exam.secondaryExaminationName,
      existingMeta: doc.exam.translationMeta?.examinationName,
      apply: (d, res, lang, fp) => ({
        ...d,
        exam: {
          ...d.exam,
          secondaryExaminationName: res.ok
            ? res.translatedText ?? ""
            : d.exam.secondaryExaminationName,
          translationMeta: {
            ...d.exam.translationMeta,
            examinationName: buildMeta(res.ok, lang, fp, res.errorMessage),
          },
        },
      }),
    });
  }

  if (doc.exam.subject.trim()) {
    tasks.push({
      key: "exam.subject",
      sourceText: doc.exam.subject,
      existingSecondary: doc.exam.secondarySubject,
      existingMeta: doc.exam.translationMeta?.subject,
      apply: (d, res, lang, fp) => ({
        ...d,
        exam: {
          ...d.exam,
          secondarySubject: res.ok
            ? res.translatedText ?? ""
            : d.exam.secondarySubject,
          translationMeta: {
            ...d.exam.translationMeta,
            subject: buildMeta(res.ok, lang, fp, res.errorMessage),
          },
        },
      }),
    });
  }

  doc.exam.generalInstructions.forEach((inst, idx) => {
    if (!inst.trim()) return;
    tasks.push({
      key: `exam.generalInstructions.${idx}`,
      sourceText: inst,
      existingSecondary: doc.exam.secondaryGeneralInstructions?.[idx],
      existingMeta: doc.exam.translationMeta?.[`generalInstructions.${idx}`],
      apply: (d, res, lang, fp) => {
        const nextList = [...(d.exam.secondaryGeneralInstructions ?? [])];
        if (res.ok) {
          nextList[idx] = res.translatedText ?? "";
        }
        return {
          ...d,
          exam: {
            ...d.exam,
            secondaryGeneralInstructions: nextList,
            translationMeta: {
              ...d.exam.translationMeta,
              [`generalInstructions.${idx}`]: buildMeta(
                res.ok,
                lang,
                fp,
                res.errorMessage
              ),
            },
          },
        };
      },
    });
  });

  for (const sec of doc.sections) {
    tasks.push(...collectSectionTasks(sec));
  }

  return tasks;
}

async function runTranslationQueue(params: {
  document: QuestionPaperDocument;
  tasks: TranslatableTask[];
  sourceLanguage: LanguageId;
  targetLanguage: LanguageId;
  mode: TranslationScopeMode;
  signal?: AbortSignal;
  onProgress?: (info: TranslationProgressInfo) => void;
}): Promise<{
  updatedDocument: QuestionPaperDocument;
  summary: BatchTranslationSummary;
}> {
  const {
    document,
    tasks,
    sourceLanguage,
    targetLanguage,
    mode,
    signal,
    onProgress,
  } = params;

  onProgress?.({
    providerId: "none",
    stage: "checking",
    completedItems: 0,
    totalItems: tasks.length,
    message: "Checking translation support...",
  });

  const avail = await new Promise<
    Awaited<ReturnType<typeof translationService.checkAvailability>>
  >((resolve) => {
    if (signal?.aborted) {
      resolve({
        availability: "unsupported",
        providerId: "none",
        reason: "Translation cancelled.",
      });
      return;
    }
    const onAbort = () =>
      resolve({
        availability: "unsupported",
        providerId: "none",
        reason: "Translation cancelled.",
      });
    signal?.addEventListener("abort", onAbort, { once: true });
    translationService
      .checkAvailability(sourceLanguage, targetLanguage)
      .then((res) => {
        signal?.removeEventListener("abort", onAbort);
        resolve(res);
      });
  });

  if (signal?.aborted) {
    onProgress?.({
      providerId: "none",
      stage: "cancelled",
      completedItems: 0,
      totalItems: tasks.length,
      message: "Translation cancelled.",
    });
    return {
      updatedDocument: document,
      summary: {
        status: "cancelled",
        totalFields: tasks.length,
        translatedCount: 0,
        skippedCount: tasks.length,
        failedCount: 0,
      },
    };
  }

  if (avail.availability === "unsupported") {
    onProgress?.({
      providerId: "none",
      stage: "error",
      completedItems: 0,
      totalItems: tasks.length,
      message:
        avail.reason ??
        "Automatic translation is not supported in this browser.",
    });
    return {
      updatedDocument: document,
      summary: {
        status: "unsupported",
        totalFields: tasks.length,
        translatedCount: 0,
        skippedCount: tasks.length,
        failedCount: 0,
        unsupportedReason: avail.reason,
      },
    };
  }

  const actionable: TranslatableTask[] = [];
  let skippedCount = 0;
  for (const t of tasks) {
    if (shouldSkipTask(t, mode, targetLanguage)) {
      skippedCount += 1;
    } else {
      actionable.push(t);
    }
  }

  if (actionable.length === 0) {
    onProgress?.({
      providerId: avail.providerId,
      stage: "completed",
      completedItems: 0,
      totalItems: 0,
      message: "All translatable fields are already up to date.",
    });
    return {
      updatedDocument: document,
      summary: {
        status: "completed",
        totalFields: tasks.length,
        translatedCount: 0,
        skippedCount,
        failedCount: 0,
      },
    };
  }

  let currentDoc = document;
  let translatedCount = 0;
  let failedCount = 0;

  for (let i = 0; i < actionable.length; i++) {
    if (signal?.aborted) {
      onProgress?.({
        providerId: avail.providerId,
        stage: "cancelled",
        completedItems: i,
        totalItems: actionable.length,
        message: `Translation cancelled (${translatedCount} of ${actionable.length} fields completed).`,
      });
      return {
        updatedDocument: currentDoc,
        summary: {
          status: "cancelled",
          totalFields: tasks.length,
          translatedCount,
          skippedCount,
          failedCount,
        },
      };
    }

    const task = actionable[i];
    const fingerprint = computeSourceFingerprint(task.sourceText);

    onProgress?.({
      providerId: avail.providerId,
      stage: "translating",
      completedItems: i,
      totalItems: actionable.length,
      message: `Translating field ${i + 1} of ${actionable.length}...`,
    });

    const res = await translationService.translateProtectedText(
      task.sourceText,
      sourceLanguage,
      targetLanguage,
      {
        signal,
        onDownloadProgress: (progress01) => {
          onProgress?.({
            providerId: avail.providerId,
            stage: "downloading-model",
            completedItems: i,
            totalItems: actionable.length,
            modelDownloadProgress: progress01,
            message: `Downloading on-device language model (${Math.round(
              progress01 * 100
            )}%)...`,
          });
        },
      }
    );

    if (signal?.aborted) {
      onProgress?.({
        providerId: avail.providerId,
        stage: "cancelled",
        completedItems: i,
        totalItems: actionable.length,
        message: `Translation cancelled (${translatedCount} of ${actionable.length} fields completed).`,
      });
      return {
        updatedDocument: currentDoc,
        summary: {
          status: "cancelled",
          totalFields: tasks.length,
          translatedCount,
          skippedCount,
          failedCount,
        },
      };
    }

    currentDoc = task.apply(currentDoc, res, targetLanguage, fingerprint);
    if (res.ok) {
      translatedCount += 1;
    } else {
      failedCount += 1;
    }

    // Yield to UI event loop so editor remains responsive
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  onProgress?.({
    providerId: avail.providerId,
    stage: "completed",
    completedItems: actionable.length,
    totalItems: actionable.length,
    message: `Translated ${translatedCount} of ${actionable.length} fields.`,
  });

  return {
    updatedDocument: currentDoc,
    summary: {
      status: "completed",
      totalFields: tasks.length,
      translatedCount,
      skippedCount,
      failedCount,
    },
  };
}

export async function translateQuestionInDocument(params: {
  document: QuestionPaperDocument;
  sectionId: string;
  questionId: string;
  sourceLanguage: LanguageId;
  targetLanguage: LanguageId;
  mode?: TranslationScopeMode;
  signal?: AbortSignal;
  onProgress?: (info: TranslationProgressInfo) => void;
}) {
  const sec = params.document.sections.find((s) => s.id === params.sectionId);
  const q = sec?.questions.find((item) => item.id === params.questionId);
  if (!sec || !q) {
    return {
      updatedDocument: params.document,
      summary: {
        status: "error" as const,
        totalFields: 0,
        translatedCount: 0,
        skippedCount: 0,
        failedCount: 0,
        unsupportedReason: "Question not found.",
      },
    };
  }
  const tasks = collectQuestionTasks(sec.id, q);
  return runTranslationQueue({
    document: params.document,
    tasks,
    sourceLanguage: params.sourceLanguage,
    targetLanguage: params.targetLanguage,
    mode: params.mode ?? "all",
    signal: params.signal,
    onProgress: params.onProgress,
  });
}

export async function translateSectionInDocument(params: {
  document: QuestionPaperDocument;
  sectionId: string;
  sourceLanguage: LanguageId;
  targetLanguage: LanguageId;
  mode?: TranslationScopeMode;
  signal?: AbortSignal;
  onProgress?: (info: TranslationProgressInfo) => void;
}) {
  const sec = params.document.sections.find((s) => s.id === params.sectionId);
  if (!sec) {
    return {
      updatedDocument: params.document,
      summary: {
        status: "error" as const,
        totalFields: 0,
        translatedCount: 0,
        skippedCount: 0,
        failedCount: 0,
        unsupportedReason: "Section not found.",
      },
    };
  }
  const tasks = collectSectionTasks(sec);
  return runTranslationQueue({
    document: params.document,
    tasks,
    sourceLanguage: params.sourceLanguage,
    targetLanguage: params.targetLanguage,
    mode: params.mode ?? "all",
    signal: params.signal,
    onProgress: params.onProgress,
  });
}

export async function translateEntirePaper(params: {
  document: QuestionPaperDocument;
  sourceLanguage: LanguageId;
  targetLanguage: LanguageId;
  mode?: TranslationScopeMode;
  signal?: AbortSignal;
  onProgress?: (info: TranslationProgressInfo) => void;
}) {
  const tasks = collectDocumentTasks(params.document);
  return runTranslationQueue({
    document: params.document,
    tasks,
    sourceLanguage: params.sourceLanguage,
    targetLanguage: params.targetLanguage,
    mode: params.mode ?? "all",
    signal: params.signal,
    onProgress: params.onProgress,
  });
}

/**
 * Updates primary text on RichContent while preserving existing secondaryText
 * and marking it as "source-updated" if the primary text changed.
 */
export function updateRichContentPrimaryText(
  prev: RichContent,
  nextText: string
): RichContent {
  const nextFp = computeSourceFingerprint(nextText);
  const hadSecondary = Boolean(prev.secondaryText?.trim());
  const prevFp = prev.translationMeta?.sourceFingerprint;

  if (hadSecondary && prevFp && prevFp !== nextFp) {
    return {
      ...prev,
      text: nextText,
      translationMeta: {
        ...prev.translationMeta,
        status: "source-updated",
      },
    };
  }

  return {
    ...prev,
    text: nextText,
  };
}

/**
 * Updates secondary text manually by the user and marks status as "manually-edited".
 */
export function updateRichContentSecondaryText(
  prev: RichContent,
  nextSecondaryText: string,
  targetLanguage: LanguageId
): RichContent {
  return {
    ...prev,
    secondaryText: nextSecondaryText,
    translationMeta: {
      status: nextSecondaryText.trim() ? "manually-edited" : "not-translated",
      targetLanguage,
      sourceFingerprint: computeSourceFingerprint(prev.text),
      updatedAt: Date.now(),
    },
  };
}

function clearRichContentTranslation(rc: RichContent): RichContent {
  const { secondaryText: _s, translationMeta: _m, ...rest } = rc;
  return rest;
}

export function clearQuestionTranslations(q: QuestionRecord): QuestionRecord {
  const base: QuestionRecord = {
    ...q,
    prompt: clearRichContentTranslation(q.prompt),
    attachments: q.attachments.map((a) => ({
      ...a,
      secondaryCaption: undefined,
      secondaryLabels: undefined,
      translationMeta: undefined,
    })),
    subQuestions: q.subQuestions.map((sq) => ({
      ...sq,
      prompt: clearRichContentTranslation(sq.prompt),
      options: sq.options?.map((o) => ({
        ...o,
        content: clearRichContentTranslation(o.content),
      })),
      answerKey: sq.answerKey
        ? {
            ...sq.answerKey,
            explanation: sq.answerKey.explanation
              ? clearRichContentTranslation(sq.answerKey.explanation)
              : undefined,
          }
        : null,
    })),
    answerKey: q.answerKey
      ? {
          ...q.answerKey,
          explanation: q.answerKey.explanation
            ? clearRichContentTranslation(q.answerKey.explanation)
            : undefined,
        }
      : null,
    orAlternative: q.orAlternative
      ? {
          ...q.orAlternative,
          prompt: clearRichContentTranslation(q.orAlternative.prompt),
          attachments: q.orAlternative.attachments.map((a) => ({
            ...a,
            secondaryCaption: undefined,
            secondaryLabels: undefined,
            translationMeta: undefined,
          })),
          subQuestions: q.orAlternative.subQuestions?.map((sq) => ({
            ...sq,
            prompt: clearRichContentTranslation(sq.prompt),
          })),
        }
      : null,
    secondaryFieldMeta: undefined,
  };

  if ("options" in base && Array.isArray(base.options)) {
    (base as { options: QuestionOption[] }).options = base.options.map((o) => ({
      ...o,
      content: clearRichContentTranslation(o.content),
    }));
  }
  if (base.type === "assertion-reason") {
    base.assertion = clearRichContentTranslation(base.assertion);
    base.reason = clearRichContentTranslation(base.reason);
  } else if (base.type === "true-false") {
    base.secondaryTrueLabel = undefined;
    base.secondaryFalseLabel = undefined;
  } else if (base.type === "match-columns") {
    base.pairs = base.pairs.map((p) => ({
      ...p,
      left: clearRichContentTranslation(p.left),
      right: clearRichContentTranslation(p.right),
    }));
    base.leftItems = base.leftItems?.map((o) => ({
      ...o,
      content: clearRichContentTranslation(o.content),
    }));
    base.rightItems = base.rightItems?.map((o) => ({
      ...o,
      content: clearRichContentTranslation(o.content),
    }));
  } else if (base.type === "comprehension") {
    base.secondaryPassageTitle = undefined;
    base.passage = clearRichContentTranslation(base.passage);
  } else if (base.type === "case-study") {
    base.secondaryCaseTitle = undefined;
    base.caseText = clearRichContentTranslation(base.caseText);
  } else if (base.type === "numerical") {
    base.secondaryGivenValues = undefined;
  } else if (base.type === "diagram") {
    base.secondaryDiagramInstruction = undefined;
  } else if (base.type === "arrange-order") {
    base.items = base.items.map((o) => ({
      ...o,
      content: clearRichContentTranslation(o.content),
    }));
  } else if (base.type === "custom") {
    base.secondaryCustomTypeLabel = undefined;
  }

  return base;
}

export function clearDocumentTranslations(
  doc: QuestionPaperDocument
): QuestionPaperDocument {
  const nextExam: ExaminationInfo = {
    ...doc.exam,
    secondaryExaminationName: undefined,
    secondarySubject: undefined,
    secondaryGeneralInstructions: undefined,
    translationMeta: undefined,
  };

  return {
    ...doc,
    institution: {
      ...doc.institution,
      secondaryName: undefined,
      secondaryAddress: undefined,
    },
    exam: nextExam,
    sections: doc.sections.map((sec) => ({
      ...sec,
      secondaryCustomTitle: undefined,
      secondaryInstructions: undefined,
      translationMeta: undefined,
      questions: sec.questions.map(clearQuestionTranslations),
    })),
  };
}
