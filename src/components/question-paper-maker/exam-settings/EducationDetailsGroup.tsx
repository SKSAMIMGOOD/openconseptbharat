"use client";

import React from "react";
import {
  EDUCATION_CATEGORIES,
  getClassesOrCoursesForLevel,
  getEducationCategory,
  getSemesterOptions,
  getYearOptions,
  HIGHER_SECONDARY_STREAMS,
  SCHOOL_SUBJECT_SUGGESTIONS,
  type EducationLevelId,
  type ExaminationInfo,
  type StreamId,
  type YearOrSemesterType,
} from "@/lib/question-paper-maker";

export interface EducationDetailsGroupProps {
  exam: ExaminationInfo;
  onUpdateExam: (patch: Partial<ExaminationInfo>, transactionId?: string) => void;
}

export const EducationDetailsGroup: React.FC<EducationDetailsGroupProps> = ({
  exam,
  onUpdateExam,
}) => {
  const category = getEducationCategory(exam.educationLevelId);
  const classOptions = getClassesOrCoursesForLevel(exam.educationLevelId);
  const selectedCourse = classOptions.find((c) => c.id === exam.classOrCourseId);
  const isCustomClassOrCourse =
    exam.educationLevelId === "custom" || Boolean(selectedCourse?.isCustom);

  const termType: YearOrSemesterType = exam.termType ?? "none";
  const showTermControls =
    exam.educationLevelId === "undergraduate" ||
    exam.educationLevelId === "postgraduate" ||
    exam.educationLevelId === "diploma-vocational" ||
    exam.educationLevelId === "custom";

  const handleEducationLevelChange = (nextLevelId: EducationLevelId) => {
    const nextCategory = getEducationCategory(nextLevelId);
    const firstOption = nextCategory.classesOrCourses[0];
    const nextTermType: YearOrSemesterType =
      firstOption?.progressionType ?? nextCategory.defaultProgressionType;

    // Atomic update: resets incompatible category-specific fields while
    // preserving common exam fields (exam name, subject, date, duration, etc.)
    // and all question content.
    onUpdateExam({
      educationLevelId: nextLevelId,
      classOrCourseId: firstOption?.id ?? "",
      customEducationLabel:
        nextLevelId === "custom" ? exam.customEducationLabel : "",
      customClassOrCourseLabel: "",
      streamId: nextCategory.supportsStream ? exam.streamId ?? "none" : "none",
      customStreamLabel: nextCategory.supportsStream
        ? exam.customStreamLabel ?? ""
        : "",
      schoolSection: nextCategory.supportsSchoolSection
        ? exam.schoolSection ?? ""
        : "",
      department: nextCategory.supportsDepartment ? exam.department : "",
      termType: nextTermType,
      yearOrSemesterId: "",
      customYearOrSemesterLabel: "",
    });
  };

  const handleClassOrCourseChange = (nextCourseId: string) => {
    const option = classOptions.find((c) => c.id === nextCourseId);
    const nextTermType: YearOrSemesterType = option
      ? option.progressionType
      : category.defaultProgressionType;

    onUpdateExam({
      classOrCourseId: nextCourseId,
      customClassOrCourseLabel: option?.isCustom
        ? exam.customClassOrCourseLabel
        : "",
      termType: showTermControls ? nextTermType : "none",
      yearOrSemesterId: "",
      customYearOrSemesterLabel: "",
    });
  };

  const yearOptions = getYearOptions(6);
  const semesterOptions = getSemesterOptions(12);

  return (
    <fieldset className="space-y-2.5">
      <legend className="text-xs font-semibold uppercase tracking-wider text-surface-500 dark:text-surface-400">
        Education Details
      </legend>

      {/* Education Level & Class/Course */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="space-y-1">
          <label
            htmlFor="qpm-education-level"
            className="block text-xs font-medium text-surface-700 dark:text-surface-300"
          >
            Education Level
          </label>
          <select
            id="qpm-education-level"
            value={exam.educationLevelId}
            onChange={(e) =>
              handleEducationLevelChange(e.target.value as EducationLevelId)
            }
            className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            {EDUCATION_CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="qpm-class-course"
            className="block text-xs font-medium text-surface-700 dark:text-surface-300"
          >
            {exam.educationLevelId === "competitive-exam"
              ? "Examination Category"
              : category.institutionLabelMode === "higher-ed"
              ? "Degree / Course"
              : "Class / Course"}
          </label>
          <select
            id="qpm-class-course"
            value={exam.classOrCourseId}
            onChange={(e) => handleClassOrCourseChange(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            {classOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Custom Education Level label */}
      {exam.educationLevelId === "custom" && (
        <div className="space-y-1">
          <label
            htmlFor="qpm-custom-education-level"
            className="block text-xs font-medium text-surface-700 dark:text-surface-300"
          >
            Custom Education Level
          </label>
          <input
            id="qpm-custom-education-level"
            type="text"
            value={exam.customEducationLabel}
            onChange={(e) =>
              onUpdateExam(
                { customEducationLabel: e.target.value },
                "custom-edu-label"
              )
            }
            placeholder="e.g. Coaching Foundation, Olympiad..."
            className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      )}

      {/* Custom Class / Course label */}
      {isCustomClassOrCourse && (
        <div className="space-y-1">
          <label
            htmlFor="qpm-custom-class-course"
            className="block text-xs font-medium text-surface-700 dark:text-surface-300"
          >
            Custom Class / Course Name
          </label>
          <input
            id="qpm-custom-class-course"
            type="text"
            value={exam.customClassOrCourseLabel}
            onChange={(e) =>
              onUpdateExam(
                { customClassOrCourseLabel: e.target.value },
                "custom-class-label"
              )
            }
            placeholder="Enter class or course name..."
            className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      )}

      {/* Optional School Section (for school categories) */}
      {category.supportsSchoolSection && (
        <div className="space-y-1">
          <label
            htmlFor="qpm-school-section"
            className="block text-xs font-medium text-surface-700 dark:text-surface-300"
          >
            Section{" "}
            <span className="text-surface-400 font-normal">(Optional)</span>
          </label>
          <input
            id="qpm-school-section"
            type="text"
            value={exam.schoolSection ?? ""}
            onChange={(e) =>
              onUpdateExam({ schoolSection: e.target.value }, "school-section")
            }
            placeholder="e.g. A, B, Morning..."
            className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      )}

      {/* Optional Stream selector (Higher Secondary) */}
      {category.supportsStream && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="space-y-1">
            <label
              htmlFor="qpm-stream"
              className="block text-xs font-medium text-surface-700 dark:text-surface-300"
            >
              Stream{" "}
              <span className="text-surface-400 font-normal">(Optional)</span>
            </label>
            <select
              id="qpm-stream"
              value={exam.streamId ?? "none"}
              onChange={(e) =>
                onUpdateExam({
                  streamId: e.target.value as StreamId,
                  customStreamLabel:
                    e.target.value === "custom" ? exam.customStreamLabel : "",
                })
              }
              className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              {HIGHER_SECONDARY_STREAMS.map((stream) => (
                <option key={stream.id} value={stream.id}>
                  {stream.label}
                </option>
              ))}
            </select>
          </div>

          {exam.streamId === "custom" && (
            <div className="space-y-1">
              <label
                htmlFor="qpm-custom-stream"
                className="block text-xs font-medium text-surface-700 dark:text-surface-300"
              >
                Custom Stream
              </label>
              <input
                id="qpm-custom-stream"
                type="text"
                value={exam.customStreamLabel ?? ""}
                onChange={(e) =>
                  onUpdateExam(
                    { customStreamLabel: e.target.value },
                    "custom-stream"
                  )
                }
                placeholder="Enter stream..."
                className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          )}
        </div>
      )}

      {/* Year / Semester selection (for applicable categories) */}
      {showTermControls && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="space-y-1">
            <label
              htmlFor="qpm-term-type"
              className="block text-xs font-medium text-surface-700 dark:text-surface-300"
            >
              Term Type
            </label>
            <select
              id="qpm-term-type"
              value={termType}
              onChange={(e) =>
                onUpdateExam({
                  termType: e.target.value as YearOrSemesterType,
                  yearOrSemesterId: "",
                  customYearOrSemesterLabel: "",
                })
              }
              className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="none">Not applicable</option>
              <option value="year">Academic Year</option>
              <option value="semester">Semester</option>
              <option value="custom">Custom</option>
            </select>
          </div>

          {termType === "year" && (
            <div className="space-y-1">
              <label
                htmlFor="qpm-year-select"
                className="block text-xs font-medium text-surface-700 dark:text-surface-300"
              >
                Academic Year
              </label>
              <select
                id="qpm-year-select"
                value={exam.yearOrSemesterId}
                onChange={(e) =>
                  onUpdateExam({
                    yearOrSemesterId: e.target.value,
                    customYearOrSemesterLabel:
                      e.target.value === "custom"
                        ? exam.customYearOrSemesterLabel
                        : "",
                  })
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="">Select Year</option>
                {yearOptions.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.label}
                  </option>
                ))}
                <option value="custom">Custom</option>
              </select>
            </div>
          )}

          {termType === "semester" && (
            <div className="space-y-1">
              <label
                htmlFor="qpm-semester-select"
                className="block text-xs font-medium text-surface-700 dark:text-surface-300"
              >
                Semester
              </label>
              <select
                id="qpm-semester-select"
                value={exam.yearOrSemesterId}
                onChange={(e) =>
                  onUpdateExam({
                    yearOrSemesterId: e.target.value,
                    customYearOrSemesterLabel:
                      e.target.value === "custom"
                        ? exam.customYearOrSemesterLabel
                        : "",
                  })
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="">Select Semester</option>
                {semesterOptions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
                <option value="custom">Custom</option>
              </select>
            </div>
          )}

          {(termType === "custom" || exam.yearOrSemesterId === "custom") && (
            <div className="space-y-1 sm:col-span-2">
              <label
                htmlFor="qpm-custom-term"
                className="block text-xs font-medium text-surface-700 dark:text-surface-300"
              >
                Custom Year / Semester / Term
              </label>
              <input
                id="qpm-custom-term"
                type="text"
                value={exam.customYearOrSemesterLabel}
                onChange={(e) =>
                  onUpdateExam(
                    { customYearOrSemesterLabel: e.target.value },
                    "custom-term"
                  )
                }
                placeholder="e.g. Trimester 2, Part II..."
                className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          )}
        </div>
      )}

      {/* Subject (searchable datalist combobox) & Subject Code */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="space-y-1">
          <label
            htmlFor="qpm-subject"
            className="block text-xs font-medium text-surface-700 dark:text-surface-300"
          >
            Subject
          </label>
          <input
            id="qpm-subject"
            type="text"
            list="qpm-subject-suggestions"
            value={exam.subject}
            onChange={(e) =>
              onUpdateExam({ subject: e.target.value }, "exam-subject")
            }
            placeholder="Type or pick subject..."
            className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          <datalist id="qpm-subject-suggestions">
            {SCHOOL_SUBJECT_SUGGESTIONS.map((subj) => (
              <option key={subj} value={subj} />
            ))}
          </datalist>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="qpm-subject-code"
            className="block text-xs font-medium text-surface-700 dark:text-surface-300"
          >
            Subject / Paper Code{" "}
            <span className="text-surface-400 font-normal">(Optional)</span>
          </label>
          <input
            id="qpm-subject-code"
            type="text"
            value={exam.subjectCode}
            onChange={(e) =>
              onUpdateExam({ subjectCode: e.target.value }, "subject-code")
            }
            placeholder="e.g. SCI-101, CS302..."
            className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      </div>
    </fieldset>
  );
};
