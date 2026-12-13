/**
 * Question Paper Maker — Education Level & Category Registry
 *
 * Covers Pre-primary through Postgraduate, Diploma/Vocational, Competitive
 * Examinations, and Custom levels with dependent dropdown helpers.
 */

import type {
  ClassOrCourseOption,
  EducationCategoryDefinition,
  EducationLevelId,
  StreamId,
  YearOrSemesterOption,
} from "../types/education.ts";

export interface StreamOption {
  readonly id: StreamId;
  readonly label: string;
}

export const HIGHER_SECONDARY_STREAMS: readonly StreamOption[] = [
  { id: "none", label: "Not applicable" },
  { id: "science", label: "Science" },
  { id: "arts-humanities", label: "Arts / Humanities" },
  { id: "commerce", label: "Commerce" },
  { id: "vocational", label: "Vocational" },
  { id: "custom", label: "Other / Custom" },
];

export const EDUCATION_CATEGORIES: readonly EducationCategoryDefinition[] = [
  {
    id: "pre-primary",
    label: "Pre-primary",
    description: "Early childhood levels from Playgroup to Kindergarten.",
    institutionLabelMode: "school",
    supportsStream: false,
    supportsSchoolSection: true,
    supportsDepartment: false,
    allowCustomClassOrCourse: true,
    defaultProgressionType: "none",
    classesOrCourses: [
      { id: "playgroup", label: "Playgroup", progressionType: "none" },
      { id: "nursery", label: "Nursery", progressionType: "none" },
      { id: "lkg", label: "LKG", progressionType: "none" },
      { id: "ukg", label: "UKG", progressionType: "none" },
      { id: "kindergarten", label: "Kindergarten", progressionType: "none" },
      { id: "pre-primary-level", label: "Pre-primary", progressionType: "none" },
      { id: "pre-primary-custom", label: "Custom", isCustom: true, progressionType: "none" },
    ],
  },
  {
    id: "primary",
    label: "Primary School",
    description: "Primary school classes (Class 1 to Class 5).",
    institutionLabelMode: "school",
    supportsStream: false,
    supportsSchoolSection: true,
    supportsDepartment: false,
    allowCustomClassOrCourse: true,
    defaultProgressionType: "none",
    classesOrCourses: [
      { id: "class-1", label: "Class 1", progressionType: "none" },
      { id: "class-2", label: "Class 2", progressionType: "none" },
      { id: "class-3", label: "Class 3", progressionType: "none" },
      { id: "class-4", label: "Class 4", progressionType: "none" },
      { id: "class-5", label: "Class 5", progressionType: "none" },
      { id: "primary-custom", label: "Custom", isCustom: true, progressionType: "none" },
    ],
  },
  {
    id: "middle-school",
    label: "Middle School",
    description: "Middle school classes (Class 6 to Class 8).",
    institutionLabelMode: "school",
    supportsStream: false,
    supportsSchoolSection: true,
    supportsDepartment: false,
    allowCustomClassOrCourse: true,
    defaultProgressionType: "none",
    classesOrCourses: [
      { id: "class-6", label: "Class 6", progressionType: "none" },
      { id: "class-7", label: "Class 7", progressionType: "none" },
      { id: "class-8", label: "Class 8", progressionType: "none" },
      { id: "middle-custom", label: "Custom", isCustom: true, progressionType: "none" },
    ],
  },
  {
    id: "secondary",
    label: "Secondary School",
    description: "Secondary school board classes (Class 9 and Class 10).",
    institutionLabelMode: "school",
    supportsStream: false,
    supportsSchoolSection: true,
    supportsDepartment: false,
    allowCustomClassOrCourse: true,
    defaultProgressionType: "none",
    classesOrCourses: [
      { id: "class-9", label: "Class 9", progressionType: "none" },
      { id: "class-10", label: "Class 10", progressionType: "none" },
      { id: "secondary-custom", label: "Custom", isCustom: true, progressionType: "none" },
    ],
  },
  {
    id: "higher-secondary",
    label: "Higher Secondary",
    description: "Higher secondary / +2 classes (Class 11 and Class 12).",
    institutionLabelMode: "school",
    supportsStream: true,
    supportsSchoolSection: true,
    supportsDepartment: false,
    allowCustomClassOrCourse: true,
    defaultProgressionType: "none",
    classesOrCourses: [
      { id: "class-11", label: "Class 11", progressionType: "none" },
      { id: "class-12", label: "Class 12", progressionType: "none" },
      { id: "hs-custom", label: "Custom", isCustom: true, progressionType: "none" },
    ],
  },
  {
    id: "undergraduate",
    label: "Undergraduate",
    description: "Bachelor degree programs and custom undergraduate courses.",
    institutionLabelMode: "higher-ed",
    supportsStream: false,
    supportsSchoolSection: false,
    supportsDepartment: true,
    allowCustomClassOrCourse: true,
    defaultProgressionType: "semester",
    classesOrCourses: [
      { id: "ba", label: "BA", progressionType: "semester", progressionCount: 6 },
      { id: "bsc", label: "BSc", progressionType: "semester", progressionCount: 6 },
      { id: "bcom", label: "BCom", progressionType: "semester", progressionCount: 6 },
      { id: "bca", label: "BCA", progressionType: "semester", progressionCount: 6 },
      { id: "bba", label: "BBA", progressionType: "semester", progressionCount: 6 },
      { id: "btech", label: "BTech", progressionType: "semester", progressionCount: 8 },
      { id: "be", label: "BE", progressionType: "semester", progressionCount: 8 },
      { id: "bed", label: "BEd", progressionType: "semester", progressionCount: 4 },
      { id: "llb", label: "LLB", progressionType: "semester", progressionCount: 6 },
      { id: "mbbs", label: "MBBS", progressionType: "year", progressionCount: 5 },
      { id: "bpharm", label: "BPharm", progressionType: "semester", progressionCount: 8 },
      { id: "bfa", label: "BFA", progressionType: "semester", progressionCount: 8 },
      { id: "bsw", label: "BSW", progressionType: "semester", progressionCount: 6 },
      { id: "barch", label: "BArch", progressionType: "semester", progressionCount: 10 },
      {
        id: "ug-custom",
        label: "Other / Custom Course",
        isCustom: true,
        progressionType: "semester",
        progressionCount: 12,
      },
    ],
  },
  {
    id: "postgraduate",
    label: "Postgraduate",
    description: "Master degree programs and custom postgraduate courses.",
    institutionLabelMode: "higher-ed",
    supportsStream: false,
    supportsSchoolSection: false,
    supportsDepartment: true,
    allowCustomClassOrCourse: true,
    defaultProgressionType: "semester",
    classesOrCourses: [
      { id: "ma", label: "MA", progressionType: "semester", progressionCount: 4 },
      { id: "msc", label: "MSc", progressionType: "semester", progressionCount: 4 },
      { id: "mcom", label: "MCom", progressionType: "semester", progressionCount: 4 },
      { id: "mca", label: "MCA", progressionType: "semester", progressionCount: 4 },
      { id: "mba", label: "MBA", progressionType: "semester", progressionCount: 4 },
      { id: "mtech", label: "MTech", progressionType: "semester", progressionCount: 4 },
      { id: "me", label: "ME", progressionType: "semester", progressionCount: 4 },
      { id: "med", label: "MEd", progressionType: "semester", progressionCount: 4 },
      { id: "llm", label: "LLM", progressionType: "semester", progressionCount: 2 },
      { id: "mpharm", label: "MPharm", progressionType: "semester", progressionCount: 4 },
      { id: "msw", label: "MSW", progressionType: "semester", progressionCount: 4 },
      {
        id: "pg-custom",
        label: "Other / Custom Course",
        isCustom: true,
        progressionType: "semester",
        progressionCount: 12,
      },
    ],
  },
  {
    id: "diploma-vocational",
    label: "Diploma & Vocational",
    description: "ITI, Polytechnic, Diploma, and vocational training programs.",
    institutionLabelMode: "institution",
    supportsStream: false,
    supportsSchoolSection: false,
    supportsDepartment: true,
    allowCustomClassOrCourse: true,
    defaultProgressionType: "semester",
    classesOrCourses: [
      { id: "iti", label: "ITI", progressionType: "year", progressionCount: 2 },
      {
        id: "polytechnic",
        label: "Polytechnic",
        progressionType: "semester",
        progressionCount: 6,
      },
      {
        id: "diploma",
        label: "Diploma",
        progressionType: "semester",
        progressionCount: 6,
      },
      {
        id: "vocational-course",
        label: "Vocational Course",
        progressionType: "year",
        progressionCount: 3,
      },
      {
        id: "certificate-course",
        label: "Certificate Course",
        progressionType: "none",
      },
      {
        id: "vocational-other",
        label: "Other / Custom",
        isCustom: true,
        progressionType: "semester",
        progressionCount: 6,
      },
    ],
  },
  {
    id: "competitive-exam",
    label: "Competitive Examination",
    description: "Entrance, recruitment, scholarship, mock, and practice papers.",
    institutionLabelMode: "institution",
    supportsStream: false,
    supportsSchoolSection: false,
    supportsDepartment: false,
    allowCustomClassOrCourse: true,
    defaultProgressionType: "none",
    classesOrCourses: [
      { id: "entrance-exam", label: "Entrance Examination", progressionType: "none" },
      { id: "recruitment-exam", label: "Recruitment Examination", progressionType: "none" },
      { id: "mock-test", label: "Mock Test", progressionType: "none" },
      { id: "practice-paper", label: "Practice Test", progressionType: "none" },
      { id: "scholarship-exam", label: "Scholarship Examination", progressionType: "none" },
      { id: "competitive-custom", label: "Other / Custom", isCustom: true, progressionType: "none" },
    ],
  },
  {
    id: "custom",
    label: "Custom",
    description: "Manually entered education levels, classes, or courses.",
    institutionLabelMode: "institution",
    supportsStream: false,
    supportsSchoolSection: false,
    supportsDepartment: true,
    allowCustomClassOrCourse: true,
    defaultProgressionType: "custom",
    classesOrCourses: [
      {
        id: "custom-course",
        label: "Custom Class / Course",
        isCustom: true,
        progressionType: "custom",
      },
    ],
  },
];

export const EDUCATION_CATEGORY_MAP: Record<
  EducationLevelId,
  EducationCategoryDefinition
> = EDUCATION_CATEGORIES.reduce(
  (acc, category) => {
    acc[category.id] = category;
    return acc;
  },
  {} as Record<EducationLevelId, EducationCategoryDefinition>
);

export function getEducationCategory(
  levelId: EducationLevelId
): EducationCategoryDefinition {
  return EDUCATION_CATEGORY_MAP[levelId] ?? EDUCATION_CATEGORY_MAP["custom"];
}

export function getInstitutionNameFieldLabel(levelId: EducationLevelId): string {
  const mode = getEducationCategory(levelId).institutionLabelMode;
  if (mode === "school") return "School Name";
  if (mode === "higher-ed") return "College / University Name";
  return "Institution Name";
}

export function getClassesOrCoursesForLevel(
  levelId: EducationLevelId
): readonly ClassOrCourseOption[] {
  return getEducationCategory(levelId).classesOrCourses;
}

export function getYearOptions(maxYears: number = 6): YearOrSemesterOption[] {
  const options: YearOrSemesterOption[] = [];
  for (let i = 1; i <= maxYears; i++) {
    options.push({
      id: `year-${i}`,
      label: `Year ${i}`,
      index: i,
      type: "year",
    });
  }
  return options;
}

export function getSemesterOptions(maxSemesters: number = 12): YearOrSemesterOption[] {
  const options: YearOrSemesterOption[] = [];
  for (let i = 1; i <= maxSemesters; i++) {
    options.push({
      id: `semester-${i}`,
      label: `Semester ${i}`,
      index: i,
      type: "semester",
    });
  }
  return options;
}

export function getYearSemesterOptionsForCourse(
  levelId: EducationLevelId,
  classOrCourseId: string
): YearOrSemesterOption[] {
  const category = getEducationCategory(levelId);
  const course = category.classesOrCourses.find((c) => c.id === classOrCourseId);
  if (!course || course.progressionType === "none" || course.progressionType === "custom") {
    return [];
  }

  const count =
    course.progressionCount ?? (course.progressionType === "year" ? 6 : 12);
  return course.progressionType === "year"
    ? getYearOptions(count)
    : getSemesterOptions(count);
}
