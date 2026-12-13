"use client";

import React from "react";
import type {
  ExaminationInfo,
  InstitutionInfo,
  PaperMarksResult,
  QuestionPaperDocument,
  StudentFieldsLayoutMode,
  StudentInfoField,
} from "@/lib/question-paper-maker";
import { InstitutionDetailsGroup } from "./exam-settings/InstitutionDetailsGroup";
import { EducationDetailsGroup } from "./exam-settings/EducationDetailsGroup";
import { ExaminationDetailsGroup } from "./exam-settings/ExaminationDetailsGroup";
import { StudentInfoSettingsGroup } from "./exam-settings/StudentInfoSettingsGroup";
import { GeneralInstructionsGroup } from "./exam-settings/GeneralInstructionsGroup";

export interface ExamInformationTabProps {
  document: QuestionPaperDocument;
  paperMarks: PaperMarksResult;
  logoObjectUrl?: string;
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
}

export const ExamInformationTab: React.FC<ExamInformationTabProps> = ({
  document,
  paperMarks,
  logoObjectUrl,
  onUpdateInstitution,
  onUpdateExam,
  onUpdateStudentFields,
  onUploadLogo,
  onRemoveLogo,
}) => {
  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-blue-200/80 border-l-4 border-l-blue-500 bg-blue-50/35 dark:border-blue-900/60 dark:border-l-blue-400 dark:bg-blue-950/15 p-2.5">
        <InstitutionDetailsGroup
          institution={document.institution}
          educationLevelId={document.exam.educationLevelId}
          department={document.exam.department}
          logoObjectUrl={logoObjectUrl}
          onUpdateInstitution={onUpdateInstitution}
          onUpdateDepartment={(department) =>
            onUpdateExam({ department }, "exam-department")
          }
          onUploadLogo={onUploadLogo}
          onRemoveLogo={onRemoveLogo}
        />
      </div>

      <div className="rounded-lg border border-emerald-200/80 border-l-4 border-l-emerald-500 bg-emerald-50/35 dark:border-emerald-900/60 dark:border-l-emerald-400 dark:bg-emerald-950/15 p-2.5">
        <EducationDetailsGroup
          exam={document.exam}
          onUpdateExam={onUpdateExam}
        />
      </div>

      <div className="rounded-lg border border-purple-200/80 border-l-4 border-l-purple-500 bg-purple-50/35 dark:border-purple-900/60 dark:border-l-purple-400 dark:bg-purple-950/15 p-2.5">
        <ExaminationDetailsGroup
          exam={document.exam}
          paperMarks={paperMarks}
          onUpdateExam={onUpdateExam}
        />
      </div>

      <div className="rounded-lg border border-teal-200/80 border-l-4 border-l-teal-500 bg-teal-50/35 dark:border-teal-900/60 dark:border-l-teal-400 dark:bg-teal-950/15 p-2.5">
        <StudentInfoSettingsGroup
          studentFields={document.studentFields}
          layoutMode={document.studentFieldsLayout ?? "multi-row"}
          onUpdateStudentFields={onUpdateStudentFields}
        />
      </div>

      <div className="rounded-lg border border-slate-200/90 border-l-4 border-l-slate-400 bg-slate-50/60 dark:border-surface-800 dark:border-l-slate-500 dark:bg-surface-900/40 p-2.5">
        <GeneralInstructionsGroup
          instructions={document.exam.generalInstructions}
          visible={document.exam.showGeneralInstructions !== false}
          onUpdateExam={onUpdateExam}
        />
      </div>
    </div>
  );
};
