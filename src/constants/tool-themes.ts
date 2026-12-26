export type ToolThemeColor =
  | "blue"
  | "violet"
  | "pink"
  | "amber"
  | "emerald"
  | "orange"
  | "teal"
  | "indigo"
  | "lime"
  | "slate"
  | "cyan"
  | "green"
  | "rose"
  | "purple"
  | "yellow"
  | "sky"
  | "documentSlate"
  | "neutral";

export interface ToolCardTheme {
  color: ToolThemeColor;
  cardBg: string;
  cardBorder: string;
  hoverBorder: string;
  hoverShadow: string;
  focusRing: string;
  iconBg: string;
  iconColor: string;
  actionText: string;
}

/**
 * Statically discoverable Tailwind CSS theme presets for tool cards.
 * Light mode uses full-surface pastel fills (-100) and matching borders (-300);
 * dark mode uses muted dark-tinted surfaces with WCAG AA-compliant foreground contrast.
 */
export const TOOL_COLOR_THEMES: Record<ToolThemeColor, ToolCardTheme> = {
  blue: {
    color: "blue",
    cardBg: "bg-blue-100 dark:bg-blue-950",
    cardBorder: "border-blue-300 dark:border-blue-800/60",
    hoverBorder: "hover:border-blue-400 dark:hover:border-blue-600/80",
    hoverShadow: "hover:shadow-blue-500/15 dark:hover:shadow-blue-950/50",
    focusRing: "focus:ring-blue-500 dark:focus:ring-blue-400",
    iconBg: "bg-white/85 border-blue-200/90 dark:bg-blue-900/55 dark:border-blue-700/60",
    iconColor: "text-blue-700 dark:text-blue-300",
    actionText: "text-blue-700 group-hover:text-blue-900 dark:text-blue-300 dark:group-hover:text-blue-200",
  },
  violet: {
    color: "violet",
    cardBg: "bg-violet-100 dark:bg-violet-950",
    cardBorder: "border-violet-300 dark:border-violet-800/60",
    hoverBorder: "hover:border-violet-400 dark:hover:border-violet-600/80",
    hoverShadow: "hover:shadow-violet-500/15 dark:hover:shadow-violet-950/50",
    focusRing: "focus:ring-violet-500 dark:focus:ring-violet-400",
    iconBg: "bg-white/85 border-violet-200/90 dark:bg-violet-900/55 dark:border-violet-700/60",
    iconColor: "text-violet-700 dark:text-violet-300",
    actionText: "text-violet-700 group-hover:text-violet-900 dark:text-violet-300 dark:group-hover:text-violet-200",
  },
  pink: {
    color: "pink",
    cardBg: "bg-pink-100 dark:bg-pink-950",
    cardBorder: "border-pink-300 dark:border-pink-800/60",
    hoverBorder: "hover:border-pink-400 dark:hover:border-pink-600/80",
    hoverShadow: "hover:shadow-pink-500/15 dark:hover:shadow-pink-950/50",
    focusRing: "focus:ring-pink-500 dark:focus:ring-pink-400",
    iconBg: "bg-white/85 border-pink-200/90 dark:bg-pink-900/55 dark:border-pink-700/60",
    iconColor: "text-pink-700 dark:text-pink-300",
    actionText: "text-pink-700 group-hover:text-pink-900 dark:text-pink-300 dark:group-hover:text-pink-200",
  },
  amber: {
    color: "amber",
    cardBg: "bg-amber-100 dark:bg-amber-950",
    cardBorder: "border-amber-300 dark:border-amber-800/60",
    hoverBorder: "hover:border-amber-400 dark:hover:border-amber-600/80",
    hoverShadow: "hover:shadow-amber-500/15 dark:hover:shadow-amber-950/50",
    focusRing: "focus:ring-amber-500 dark:focus:ring-amber-400",
    iconBg: "bg-white/85 border-amber-200/90 dark:bg-amber-900/55 dark:border-amber-700/60",
    iconColor: "text-amber-700 dark:text-amber-300",
    actionText: "text-amber-800 group-hover:text-amber-950 dark:text-amber-300 dark:group-hover:text-amber-200",
  },
  emerald: {
    color: "emerald",
    cardBg: "bg-emerald-100 dark:bg-emerald-950",
    cardBorder: "border-emerald-300 dark:border-emerald-800/60",
    hoverBorder: "hover:border-emerald-400 dark:hover:border-emerald-600/80",
    hoverShadow: "hover:shadow-emerald-500/15 dark:hover:shadow-emerald-950/50",
    focusRing: "focus:ring-emerald-500 dark:focus:ring-emerald-400",
    iconBg: "bg-white/85 border-emerald-200/90 dark:bg-emerald-900/55 dark:border-emerald-700/60",
    iconColor: "text-emerald-700 dark:text-emerald-300",
    actionText: "text-emerald-700 group-hover:text-emerald-900 dark:text-emerald-300 dark:group-hover:text-emerald-200",
  },
  orange: {
    color: "orange",
    cardBg: "bg-orange-100 dark:bg-orange-950",
    cardBorder: "border-orange-300 dark:border-orange-800/60",
    hoverBorder: "hover:border-orange-400 dark:hover:border-orange-600/80",
    hoverShadow: "hover:shadow-orange-500/15 dark:hover:shadow-orange-950/50",
    focusRing: "focus:ring-orange-500 dark:focus:ring-orange-400",
    iconBg: "bg-white/85 border-orange-200/90 dark:bg-orange-900/55 dark:border-orange-700/60",
    iconColor: "text-orange-700 dark:text-orange-300",
    actionText: "text-orange-700 group-hover:text-orange-900 dark:text-orange-300 dark:group-hover:text-orange-200",
  },
  teal: {
    color: "teal",
    cardBg: "bg-teal-100 dark:bg-teal-950",
    cardBorder: "border-teal-300 dark:border-teal-800/60",
    hoverBorder: "hover:border-teal-400 dark:hover:border-teal-600/80",
    hoverShadow: "hover:shadow-teal-500/15 dark:hover:shadow-teal-950/50",
    focusRing: "focus:ring-teal-500 dark:focus:ring-teal-400",
    iconBg: "bg-white/85 border-teal-200/90 dark:bg-teal-900/55 dark:border-teal-700/60",
    iconColor: "text-teal-700 dark:text-teal-300",
    actionText: "text-teal-700 group-hover:text-teal-900 dark:text-teal-300 dark:group-hover:text-teal-200",
  },
  indigo: {
    color: "indigo",
    cardBg: "bg-indigo-100 dark:bg-indigo-950",
    cardBorder: "border-indigo-300 dark:border-indigo-800/60",
    hoverBorder: "hover:border-indigo-400 dark:hover:border-indigo-600/80",
    hoverShadow: "hover:shadow-indigo-500/15 dark:hover:shadow-indigo-950/50",
    focusRing: "focus:ring-indigo-500 dark:focus:ring-indigo-400",
    iconBg: "bg-white/85 border-indigo-200/90 dark:bg-indigo-900/55 dark:border-indigo-700/60",
    iconColor: "text-indigo-700 dark:text-indigo-300",
    actionText: "text-indigo-700 group-hover:text-indigo-900 dark:text-indigo-300 dark:group-hover:text-indigo-200",
  },
  lime: {
    color: "lime",
    cardBg: "bg-lime-100 dark:bg-lime-950",
    cardBorder: "border-lime-300 dark:border-lime-800/60",
    hoverBorder: "hover:border-lime-400 dark:hover:border-lime-600/80",
    hoverShadow: "hover:shadow-lime-500/15 dark:hover:shadow-lime-950/50",
    focusRing: "focus:ring-lime-600 dark:focus:ring-lime-400",
    iconBg: "bg-white/85 border-lime-200/90 dark:bg-lime-900/55 dark:border-lime-700/60",
    iconColor: "text-lime-700 dark:text-lime-300",
    actionText: "text-lime-800 group-hover:text-lime-950 dark:text-lime-300 dark:group-hover:text-lime-200",
  },
  slate: {
    color: "slate",
    cardBg: "bg-slate-100 dark:bg-slate-900",
    cardBorder: "border-slate-300 dark:border-slate-700/70",
    hoverBorder: "hover:border-slate-400 dark:hover:border-slate-500/80",
    hoverShadow: "hover:shadow-slate-500/15 dark:hover:shadow-slate-950/50",
    focusRing: "focus:ring-slate-500 dark:focus:ring-slate-400",
    iconBg: "bg-white/85 border-slate-200/90 dark:bg-slate-800/80 dark:border-slate-600/70",
    iconColor: "text-slate-700 dark:text-slate-200",
    actionText: "text-slate-700 group-hover:text-slate-900 dark:text-slate-300 dark:group-hover:text-slate-100",
  },
  documentSlate: {
    color: "documentSlate",
    cardBg: "bg-slate-200 dark:bg-slate-800",
    cardBorder: "border-slate-400 dark:border-slate-600/80",
    hoverBorder: "hover:border-slate-500 dark:hover:border-slate-500",
    hoverShadow: "hover:shadow-slate-500/15 dark:hover:shadow-slate-950/50",
    focusRing: "focus:ring-slate-600 dark:focus:ring-slate-400",
    iconBg: "bg-white/90 border-slate-300 dark:bg-slate-800/90 dark:border-slate-600",
    iconColor: "text-slate-800 dark:text-slate-200",
    actionText: "text-slate-800 group-hover:text-slate-950 dark:text-slate-200 dark:group-hover:text-white",
  },
  cyan: {
    color: "cyan",
    cardBg: "bg-cyan-100 dark:bg-cyan-950",
    cardBorder: "border-cyan-300 dark:border-cyan-800/60",
    hoverBorder: "hover:border-cyan-400 dark:hover:border-cyan-600/80",
    hoverShadow: "hover:shadow-cyan-500/15 dark:hover:shadow-cyan-950/50",
    focusRing: "focus:ring-cyan-500 dark:focus:ring-cyan-400",
    iconBg: "bg-white/85 border-cyan-200/90 dark:bg-cyan-900/55 dark:border-cyan-700/60",
    iconColor: "text-cyan-700 dark:text-cyan-300",
    actionText: "text-cyan-800 group-hover:text-cyan-950 dark:text-cyan-300 dark:group-hover:text-cyan-200",
  },
  green: {
    color: "green",
    cardBg: "bg-green-100 dark:bg-green-950",
    cardBorder: "border-green-300 dark:border-green-800/60",
    hoverBorder: "hover:border-green-400 dark:hover:border-green-600/80",
    hoverShadow: "hover:shadow-green-500/15 dark:hover:shadow-green-950/50",
    focusRing: "focus:ring-green-500 dark:focus:ring-green-400",
    iconBg: "bg-white/85 border-green-200/90 dark:bg-green-900/55 dark:border-green-700/60",
    iconColor: "text-green-700 dark:text-green-300",
    actionText: "text-green-700 group-hover:text-green-900 dark:text-green-300 dark:group-hover:text-green-200",
  },
  rose: {
    color: "rose",
    cardBg: "bg-rose-100 dark:bg-rose-950",
    cardBorder: "border-rose-300 dark:border-rose-800/60",
    hoverBorder: "hover:border-rose-400 dark:hover:border-rose-600/80",
    hoverShadow: "hover:shadow-rose-500/15 dark:hover:shadow-rose-950/50",
    focusRing: "focus:ring-rose-500 dark:focus:ring-rose-400",
    iconBg: "bg-white/85 border-rose-200/90 dark:bg-rose-900/55 dark:border-rose-700/60",
    iconColor: "text-rose-700 dark:text-rose-300",
    actionText: "text-rose-700 group-hover:text-rose-900 dark:text-rose-300 dark:group-hover:text-rose-200",
  },
  purple: {
    color: "purple",
    cardBg: "bg-purple-100 dark:bg-purple-950",
    cardBorder: "border-purple-300 dark:border-purple-800/60",
    hoverBorder: "hover:border-purple-400 dark:hover:border-purple-600/80",
    hoverShadow: "hover:shadow-purple-500/15 dark:hover:shadow-purple-950/50",
    focusRing: "focus:ring-purple-500 dark:focus:ring-purple-400",
    iconBg: "bg-white/85 border-purple-200/90 dark:bg-purple-900/55 dark:border-purple-700/60",
    iconColor: "text-purple-700 dark:text-purple-300",
    actionText: "text-purple-700 group-hover:text-purple-900 dark:text-purple-300 dark:group-hover:text-purple-200",
  },
  yellow: {
    color: "yellow",
    cardBg: "bg-yellow-100 dark:bg-yellow-950",
    cardBorder: "border-yellow-300 dark:border-yellow-800/60",
    hoverBorder: "hover:border-yellow-400 dark:hover:border-yellow-600/80",
    hoverShadow: "hover:shadow-yellow-500/15 dark:hover:shadow-yellow-950/50",
    focusRing: "focus:ring-yellow-500 dark:focus:ring-yellow-400",
    iconBg: "bg-white/85 border-yellow-200/90 dark:bg-yellow-900/55 dark:border-yellow-700/60",
    iconColor: "text-yellow-700 dark:text-yellow-300",
    actionText: "text-yellow-800 group-hover:text-yellow-950 dark:text-yellow-300 dark:group-hover:text-yellow-200",
  },
  sky: {
    color: "sky",
    cardBg: "bg-sky-100 dark:bg-sky-950",
    cardBorder: "border-sky-300 dark:border-sky-800/60",
    hoverBorder: "hover:border-sky-400 dark:hover:border-sky-600/80",
    hoverShadow: "hover:shadow-sky-500/15 dark:hover:shadow-sky-950/50",
    focusRing: "focus:ring-sky-500 dark:focus:ring-sky-400",
    iconBg: "bg-white/85 border-sky-200/90 dark:bg-sky-900/55 dark:border-sky-700/60",
    iconColor: "text-sky-700 dark:text-sky-300",
    actionText: "text-sky-700 group-hover:text-sky-900 dark:text-sky-300 dark:group-hover:text-sky-200",
  },
  neutral: {
    color: "neutral",
    cardBg: "bg-white dark:bg-surface-900",
    cardBorder: "border-surface-200/90 dark:border-surface-800",
    hoverBorder: "hover:border-surface-300 dark:hover:border-surface-700",
    hoverShadow: "hover:shadow-surface-500/10 dark:hover:shadow-black/30",
    focusRing: "focus:ring-brand-500 dark:focus:ring-brand-400",
    iconBg: "bg-surface-100 border-surface-200/70 dark:bg-surface-800 dark:border-surface-700",
    iconColor: "text-surface-700 dark:text-surface-200",
    actionText: "text-brand-600 group-hover:text-brand-700 dark:text-brand-400 dark:group-hover:text-brand-300",
  },
};

/**
 * Explicit mapping from registered tool IDs to their assigned colour themes.
 */
export const TOOL_ID_THEME_MAP: Record<string, ToolThemeColor> = {
  "photo-studio": "blue",
  "background-remover": "violet",
  "photo-editor": "pink",
  "multiple-photo-maker": "amber",
  "pan-card-crop": "emerald",
  "aadhaar-card-crop": "orange",
  "ration-card-crop": "teal",
  "resume-maker": "indigo",
  "voter-id-crop": "lime",
  "custom-document-crop": "slate",
  "document-straightener": "cyan",
  "raw-image-to-pdf": "green",
  "design-studio": "rose",
  "project-cover-maker": "purple",
  "letterhead-maker": "blue",
  "bulk-id-card-maker": "indigo",
  "bulk-card-crop": "purple",
  "question-paper-maker": "yellow",
  "image-resizer-compressor": "sky",
  "document-studio": "documentSlate",
  "family-tree-maker": "violet",
};

/**
 * Resolve the visual theme for a tool by its registered ID,
 * returning a neutral fallback theme for unconfigured tools.
 */
export function getToolCardTheme(toolId: string): ToolCardTheme {
  const colorKey = TOOL_ID_THEME_MAP[toolId];
  return colorKey ? TOOL_COLOR_THEMES[colorKey] : TOOL_COLOR_THEMES.neutral;
}
