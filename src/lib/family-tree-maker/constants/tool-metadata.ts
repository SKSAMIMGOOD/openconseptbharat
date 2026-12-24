/**
 * Free Family Tree Maker — Centralized Tool Registry Metadata
 */

import type { ToolThemeColor } from "../../../constants/tool-themes.ts";
import type { ToolMetadata } from "../../../types/tools.ts";

export const FAMILY_TREE_MAKER_THEME_COLOR: ToolThemeColor = "violet";

export const FAMILY_TREE_MAKER_TOOL_METADATA: ToolMetadata = {
  id: "family-tree-maker",
  name: "Free Family Tree Maker",
  category: "utilities",
  categories: ["utilities", "document", "pdf"],
  shortDescription:
    "Create professional family genealogy charts with smart automatic layouts, editable member boxes, multilingual typing and print-ready PDF export.",
  description:
    "Create formal family genealogy charts for administrative documentation, office use, and personal family relationship records with smart automatic layouts, manual box editing, multilingual phonetic typing, and print-ready PDF export—100% locally in your browser.",
  route: "/family-tree-maker",
  status: "ready",
  badge: "Free",
  iconName: "Network",
  features: [
    "Smart automatic layout and manual editing",
    "Multilingual and phonetic typing",
    "PDF, PNG and direct printing",
  ],
  searchAliases: [
    "family tree",
    "family tree maker",
    "family genealogy",
    "genealogy chart",
    "family relationship chart",
    "printable family tree",
    "family tree pdf",
    "family hierarchy",
    "lineage chart",
    "ancestry chart",
    "vanshavali",
    "vanshavali maker",
    "পারিবারিক বংশতালিকা",
    "বংশলতিকা",
    "पारिवारिक वंशावली",
    "वंशावली",
  ],
  fileAccept: ["application/json"],
  maxFileSizeMB: 10,
};
