/**
 * Design Studio — Shared Semantic Action Color System
 *
 * Centralizes full static Tailwind class strings for toolbar actions,
 * sidebar tabs, object insertion controls, page switchers, and layer actions.
 * Works across both light and dark themes without dynamic class construction.
 */

export const STUDIO_FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-brand-500";

export const TOOLBAR_ACTION_COLORS = {
  templates:
    "text-[#2563EB] bg-[#EFF6FF] hover:bg-blue-100 border border-blue-200/80 dark:text-blue-300 dark:bg-blue-950/60 dark:hover:bg-blue-900/70 dark:border-blue-800/70",
  languageContainer:
    "text-[#7C3AED] bg-[#F5F3FF] border border-violet-200/80 dark:text-violet-300 dark:bg-violet-950/50 dark:border-violet-800/70",
  languageSelect:
    "bg-transparent text-xs font-medium text-[#7C3AED] dark:text-violet-200 focus:outline-none py-0.5 max-w-[115px]",
  typingKeyboardInactive:
    "text-[#9333EA] bg-[#FAF5FF] hover:bg-purple-100 dark:text-purple-300 dark:bg-purple-950/60 dark:hover:bg-purple-900/70",
  typingKeyboardActive:
    "bg-[#9333EA] text-white hover:bg-purple-700 dark:bg-purple-600 dark:text-white",
  undo:
    "text-[#0369A1] bg-[#E0F2FE] hover:bg-sky-200/70 active:bg-sky-200 dark:text-sky-300 dark:bg-sky-950/60 dark:hover:bg-sky-900/70 disabled:opacity-40 disabled:bg-transparent disabled:text-surface-400 dark:disabled:text-surface-500 disabled:pointer-events-none",
  redo:
    "text-[#0F766E] bg-[#F0FDFA] hover:bg-teal-100 active:bg-teal-200/70 dark:text-teal-300 dark:bg-teal-950/60 dark:hover:bg-teal-900/70 disabled:opacity-40 disabled:bg-transparent disabled:text-surface-400 dark:disabled:text-surface-500 disabled:pointer-events-none",
  quickEditInactive:
    "text-[#15803D] bg-[#DCFCE7] hover:bg-green-200/70 dark:text-green-300 dark:bg-green-950/50 dark:hover:bg-green-900/60",
  quickEditActive:
    "bg-[#15803D] text-white shadow-xs dark:bg-green-700 dark:text-white",
  advancedDesignInactive:
    "text-[#4338CA] bg-[#EEF2FF] hover:bg-indigo-100 dark:text-indigo-300 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/60",
  advancedDesignActive:
    "bg-[#4338CA] text-white shadow-xs dark:bg-indigo-600 dark:text-white",
  bordersInactive:
    "text-[#B45309] bg-[#FEF3C7] hover:bg-amber-200/70 dark:text-amber-300 dark:bg-amber-950/50 dark:hover:bg-amber-900/60",
  bordersActive:
    "bg-[#B45309] text-white shadow-xs dark:bg-amber-600 dark:text-white",
  elementsInactive:
    "text-[#BE185D] bg-[#FCE7F3] hover:bg-pink-200/70 dark:text-pink-300 dark:bg-pink-950/50 dark:hover:bg-pink-900/60",
  elementsActive:
    "bg-[#BE185D] text-white shadow-xs dark:bg-pink-600 dark:text-white",
  zoomContainer:
    "bg-[#ECFEFF] border border-cyan-200/80 dark:bg-cyan-950/40 dark:border-cyan-800/60",
  zoomControl:
    "text-[#0E7490] hover:bg-cyan-100 active:bg-cyan-200/70 dark:text-cyan-300 dark:hover:bg-cyan-900/60 disabled:opacity-40 disabled:pointer-events-none",
  fullscreen:
    "text-[#475569] bg-[#F1F5F9] hover:bg-slate-200 active:bg-slate-300/70 dark:text-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700",
  addToCollection:
    "bg-[#EDE9FE] hover:bg-violet-200/70 text-[#6D28D9] border border-violet-300/80 dark:bg-violet-950/50 dark:hover:bg-violet-900/60 dark:text-violet-300 dark:border-violet-800",
  printSheet:
    "bg-[#166534] hover:bg-[#14532D] active:bg-[#052E16] text-white border border-[#14532D] dark:bg-green-800 dark:hover:bg-green-700 dark:border-green-700",
  downloadExport:
    "bg-[#047857] hover:bg-[#065F46] active:bg-[#064E3B] text-white border border-[#065F46] dark:bg-emerald-700 dark:hover:bg-emerald-600 dark:border-emerald-600",
} as const;

export const SIDEBAR_TAB_COLORS = {
  objects: {
    active: "bg-[#4338CA] text-white shadow-xs dark:bg-indigo-600 dark:text-white",
    inactive:
      "text-[#4338CA] bg-[#EEF2FF] hover:bg-indigo-100 dark:text-indigo-300 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/60",
  },
  borders: {
    active: "bg-[#B45309] text-white shadow-xs dark:bg-amber-600 dark:text-white",
    inactive:
      "text-[#B45309] bg-[#FEF3C7] hover:bg-amber-200/70 dark:text-amber-300 dark:bg-amber-950/50 dark:hover:bg-amber-900/60",
  },
  elements: {
    active: "bg-[#BE185D] text-white shadow-xs dark:bg-pink-600 dark:text-white",
    inactive:
      "text-[#BE185D] bg-[#FCE7F3] hover:bg-pink-200/70 dark:text-pink-300 dark:bg-pink-950/50 dark:hover:bg-pink-900/60",
  },
} as const;

export const INSERT_OBJECT_COLORS = {
  text: "text-[#4338CA] bg-[#EEF2FF] hover:bg-indigo-100 active:bg-indigo-200/70 dark:text-indigo-300 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/60",
  banner:
    "text-[#7C3AED] bg-[#F5F3FF] hover:bg-violet-100 active:bg-violet-200/70 dark:text-violet-300 dark:bg-violet-950/50 dark:hover:bg-violet-900/60",
  photoFrame:
    "text-[#047857] bg-[#ECFDF5] hover:bg-emerald-100 active:bg-emerald-200/70 dark:text-emerald-300 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/60",
  rectangle:
    "text-[#2563EB] bg-[#EFF6FF] hover:bg-blue-100 active:bg-blue-200/70 dark:text-blue-300 dark:bg-blue-950/50 dark:hover:bg-blue-900/60",
  circle:
    "text-[#0F766E] bg-[#F0FDFA] hover:bg-teal-100 active:bg-teal-200/70 dark:text-teal-300 dark:bg-teal-950/50 dark:hover:bg-teal-900/60",
  line: "text-[#475569] bg-[#F1F5F9] hover:bg-slate-200 active:bg-slate-300/70 dark:text-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700",
  triangle:
    "text-[#B45309] bg-[#FEF3C7] hover:bg-amber-200/70 active:bg-amber-200 dark:text-amber-300 dark:bg-amber-950/50 dark:hover:bg-amber-900/60",
  uploadImage:
    "text-[#9333EA] bg-[#FAF5FF] hover:bg-purple-100 active:bg-purple-200/70 dark:text-purple-300 dark:bg-purple-950/50 dark:hover:bg-purple-900/60",
} as const;

export function getPageTabColorClasses(index: number, isActive: boolean): string {
  if (index === 0) {
    return isActive
      ? "bg-[#4338CA] border-[#4338CA] text-white shadow-xs dark:bg-indigo-600 dark:border-indigo-500"
      : "bg-[#EEF2FF] border-indigo-200 text-[#4338CA] hover:bg-indigo-100 dark:bg-indigo-950/40 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-900/60";
  }
  if (index === 1) {
    return isActive
      ? "bg-[#7C3AED] border-[#7C3AED] text-white shadow-xs dark:bg-violet-600 dark:border-violet-500"
      : "bg-[#F5F3FF] border-violet-200 text-[#7C3AED] hover:bg-violet-100 dark:bg-violet-950/40 dark:border-violet-800 dark:text-violet-300 dark:hover:bg-violet-900/60";
  }
  return isActive
    ? "bg-[#0F766E] border-[#0F766E] text-white shadow-xs dark:bg-teal-600 dark:border-teal-500"
    : "bg-[#F0FDFA] border-teal-200 text-[#0F766E] hover:bg-teal-100 dark:bg-teal-950/40 dark:border-teal-800 dark:text-teal-300 dark:hover:bg-teal-900/60";
}

export const LAYER_ACTION_COLORS = {
  edit: "text-blue-600/80 hover:text-blue-700 hover:bg-blue-50 dark:text-blue-400/80 dark:hover:text-blue-300 dark:hover:bg-blue-950/40",
  visible:
    "text-teal-600/80 hover:text-teal-700 hover:bg-teal-50 dark:text-teal-400/80 dark:hover:text-teal-300 dark:hover:bg-teal-950/40",
  hidden:
    "text-amber-600 bg-amber-50 hover:bg-amber-100 dark:text-amber-400 dark:bg-amber-950/40 dark:hover:bg-amber-900/60",
  locked:
    "text-amber-600 bg-amber-50 hover:bg-amber-100 dark:text-amber-400 dark:bg-amber-950/40 dark:hover:bg-amber-900/60",
  unlocked:
    "text-amber-600/75 hover:text-amber-700 hover:bg-amber-50 dark:text-amber-400/75 dark:hover:text-amber-300 dark:hover:bg-amber-950/40",
  duplicate:
    "text-purple-600/80 hover:text-purple-700 hover:bg-purple-50 dark:text-purple-400/80 dark:hover:text-purple-300 dark:hover:bg-purple-950/40",
  delete:
    "text-red-600/80 hover:text-red-700 hover:bg-red-50 dark:text-red-400/80 dark:hover:text-red-300 dark:hover:bg-red-950/40",
} as const;
