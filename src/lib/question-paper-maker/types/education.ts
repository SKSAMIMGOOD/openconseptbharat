/**
 * Question Paper Maker — Education Level & Category Types
 *
 * Uses stable internal identifiers rather than localized display labels
 * as stored values so documents remain portable across interface languages.
 */

export type EducationLevelId =
  | "pre-primary"
  | "primary"
  | "middle-school"
  | "secondary"
  | "higher-secondary"
  | "undergraduate"
  | "postgraduate"
  | "diploma-vocational"
  | "competitive-exam"
  | "custom";

export type YearOrSemesterType = "none" | "year" | "semester" | "custom";

export type StreamId =
  | "none"
  | "science"
  | "arts-humanities"
  | "commerce"
  | "vocational"
  | "custom";

export type InstitutionLabelMode = "school" | "higher-ed" | "institution";

export interface ClassOrCourseOption {
  /** Stable internal identifier (e.g. "class-10", "btech", "nursery") */
  readonly id: string;
  /** Default English display label */
  readonly label: string;
  /** Whether this option represents a user-entered custom course/class */
  readonly isCustom?: boolean;
  /** Supported year/semester progression model for dependent dropdowns */
  readonly progressionType: YearOrSemesterType;
  /** Number of years or semesters when progressionType is not "none" */
  readonly progressionCount?: number;
}

export interface YearOrSemesterOption {
  readonly id: string;
  readonly label: string;
  readonly index: number;
  readonly type: "year" | "semester" | "custom";
}

export interface EducationCategoryDefinition {
  readonly id: EducationLevelId;
  readonly label: string;
  readonly description: string;
  readonly institutionLabelMode: InstitutionLabelMode;
  readonly supportsStream: boolean;
  readonly supportsSchoolSection: boolean;
  readonly supportsDepartment: boolean;
  readonly allowCustomClassOrCourse: boolean;
  readonly defaultProgressionType: YearOrSemesterType;
  readonly classesOrCourses: readonly ClassOrCourseOption[];
}
