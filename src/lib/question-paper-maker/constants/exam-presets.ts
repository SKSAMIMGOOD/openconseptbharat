/**
 * Question Paper Maker — Examination Presets, Duration & Subject Suggestions
 */

export interface ExaminationNamePreset {
  readonly id: string;
  readonly label: string;
}

export const EXAMINATION_NAME_PRESETS: readonly ExaminationNamePreset[] = [
  { id: "annual-exam", label: "Annual Examination" },
  { id: "half-yearly-exam", label: "Half-Yearly Examination" },
  { id: "quarterly-exam", label: "Quarterly Examination" },
  { id: "monthly-test", label: "Monthly Test" },
  { id: "unit-test", label: "Unit Test" },
  { id: "first-terminal-exam", label: "First Terminal Examination" },
  { id: "second-terminal-exam", label: "Second Terminal Examination" },
  { id: "final-exam", label: "Final Examination" },
  { id: "summative-assessment", label: "Summative Assessment" },
  { id: "formative-assessment", label: "Formative Assessment" },
  { id: "midterm-exam", label: "Midterm Examination" },
  { id: "semester-exam", label: "Semester Examination" },
  { id: "internal-assessment", label: "Internal Assessment" },
  { id: "practical-exam", label: "Practical Examination" },
  { id: "entrance-exam", label: "Entrance Examination" },
  { id: "mock-test", label: "Mock Test" },
  { id: "practice-test", label: "Practice Test" },
  { id: "class-test", label: "Class Test" },
  { id: "worksheet", label: "Worksheet" },
  { id: "custom", label: "Custom Examination" },
];

export interface DurationPreset {
  readonly id: string;
  readonly label: string;
  readonly totalMinutes: number;
}

export const DURATION_PRESETS: readonly DurationPreset[] = [
  { id: "30m", label: "30 Minutes", totalMinutes: 30 },
  { id: "45m", label: "45 Minutes", totalMinutes: 45 },
  { id: "1h", label: "1 Hour", totalMinutes: 60 },
  { id: "1h30m", label: "1 Hour 30 Minutes", totalMinutes: 90 },
  { id: "2h", label: "2 Hours", totalMinutes: 120 },
  { id: "2h30m", label: "2 Hours 30 Minutes", totalMinutes: 150 },
  { id: "3h", label: "3 Hours", totalMinutes: 180 },
];

export function formatDurationMinutes(totalMinutes: number | null): string {
  if (totalMinutes === null || !Number.isFinite(totalMinutes) || totalMinutes <= 0) {
    return "";
  }
  const normalized = Math.round(totalMinutes);
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;

  const parts: string[] = [];
  if (hours > 0) {
    parts.push(`${hours} ${hours === 1 ? "Hour" : "Hours"}`);
  }
  if (minutes > 0) {
    parts.push(`${minutes} ${minutes === 1 ? "Minute" : "Minutes"}`);
  }
  return parts.join(" ");
}

export const SCHOOL_SUBJECT_SUGGESTIONS: readonly string[] = [
  "English",
  "Bengali",
  "Hindi",
  "Mathematics",
  "Environmental Studies",
  "General Science",
  "Physical Science",
  "Life Science",
  "History",
  "Geography",
  "Social Science",
  "Computer Science",
  "General Knowledge",
  "Sanskrit",
  "Urdu",
  "Physics",
  "Chemistry",
  "Biology",
  "Accountancy",
  "Economics",
  "Business Studies",
  "Political Science",
  "Education",
];
