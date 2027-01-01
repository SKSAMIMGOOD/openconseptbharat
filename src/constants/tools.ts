import type { CategoryMetadata, ToolCategory, ToolMetadata } from "@/types/tools";
import { FAMILY_TREE_MAKER_TOOL_METADATA } from "../lib/family-tree-maker/constants/tool-metadata.ts";
import { RESUME_TEMPLATES } from "./resume-defaults.ts";

export const TOOL_CATEGORIES: CategoryMetadata[] = [
  {
    id: "photo-studio",
    title: "Photo Studio",
    subtitle: "Passport, visa & biometric photo studio",
    description:
      "Generate compliant passport photos, visa portraits, and stamp-size prints with standard biometric dimensions and customizable backdrops.",
    iconName: "Camera",
    toolCount: 1,
  },
  {
    id: "image-tools",
    title: "Image Tools",
    subtitle: "AI background removal & photo enhancement",
    description:
      "Remove image backgrounds with local neural networks, crop, rotate, adjust tone, and compress pictures in browser memory.",
    iconName: "Scissors",
    toolCount: 3,
  },
  {
    id: "photo-printing",
    title: "Photo Printing",
    subtitle: "Passport sheets & print layouts",
    description:
      "Tile identical or mixed passport photos on standard print paper sizes (A4, 4×6, 5×7) with customizable spacing and cutting guide marks.",
    iconName: "Printer",
    toolCount: 1,
  },
  {
    id: "utilities",
    title: "Utilities",
    subtitle: "Government ID card crops & ATS resume builder",
    description:
      "Crop PAN, Aadhaar, and Ration cards to strict ISO ID-1 physical card proportions for laminated printing, and craft ATS-ready resumes.",
    iconName: "SlidersHorizontal",
    toolCount: 10,
  },
  {
    id: "design-studio",
    title: "Design Studio",
    subtitle: "Cards, project covers, letterheads & bulk IDs",
    description:
      "Create professional visiting cards, wedding invitations, project covers, letterheads, and ID cards using customizable templates.",
    iconName: "Palette",
    toolCount: 4,
  },
];

export const TOOLS: ToolMetadata[] = [
  {
    id: "photo-studio",
    name: "Free Passport Photo Studio",
    category: "photo-studio",
    categories: ["photo-studio", "photo-printing", "photo"],
    shortDescription:
      "Generate standard Indian passport, visa, and stamp-size photos with customizable backdrops.",
    description:
      "Configure passport and visa photos matching official Indian and international standard dimensions with instant crop presets, uniform background colors, and fine print calibration.",
    route: "/tools/photo-studio",
    status: "ready",
    badge: "Passport & Visa",
    iconName: "Camera",
    features: [
      "Indian Passport (35×45 mm)",
      "US & Schengen Visa presets",
      "300 DPI resolution rendering",
      "Name & Date imprint footer",
    ],
    fileAccept: ["image/jpeg", "image/png", "image/webp"],
    maxFileSizeMB: 20,
  },
  {
    id: "background-remover",
    name: "Free Background Remover",
    category: "image-tools",
    categories: ["image-tools", "photo-studio", "photo"],
    shortDescription:
      "Remove image backgrounds automatically using local in-browser AI processing.",
    description:
      "Isolate subjects and eliminate backgrounds with high precision using browser-compiled AI neural networks without sending any image bytes across the web.",
    route: "/tools/background-remover",
    status: "ready",
    badge: "Local AI",
    iconName: "Scissors",
    features: [
      "100% on-device AI model execution",
      "Clean edge detection around hair & clothing",
      "Replace with transparent, solid, or custom backdrop",
      "Zero API fees, zero upload latency",
    ],
    fileAccept: ["image/jpeg", "image/png", "image/webp"],
    maxFileSizeMB: 25,
  },
  {
    id: "image-resizer-compressor",
    name: "Free Image Resizer & Compressor",
    category: "image-tools",
    categories: ["image-tools", "photo"],
    shortDescription:
      "Crop, resize and compress images to exact dimensions or KB size.",
    description:
      "Resize, crop and compress JPG, PNG and WebP images to exact dimensions (px, cm, mm, inch) and target KB file size directly in your browser.",
    route: "/tools/image-resizer-compressor",
    status: "ready",
    badge: "Universal",
    iconName: "Maximize2",
    features: [
      "Flexible 8-handle rectangular crop",
      "Exact px, mm, cm & inch resize with DPI",
      "Smart target-KB & range compression",
      "100% browser-based with zero file uploads",
    ],
    fileAccept: ["image/jpeg", "image/png", "image/webp"],
    maxFileSizeMB: 25,
  },
  {
    id: "photo-editor",
    name: "Free Advanced Photo Editor",
    category: "image-tools",
    categories: ["image-tools", "photo"],
    shortDescription:
      "Crop, rotate, adjust tone, and compress photos to exact target file sizes in browser memory.",
    description:
      "A fast, privacy-focused image editor offering essential enhancements, curve corrections, aspect ratio cropping, and compression control.",
    route: "/tools/photo-editor",
    status: "ready",
    badge: "Canvas Editor",
    iconName: "SlidersHorizontal",
    features: [
      "Non-destructive client-side adjustments",
      "Brightness, contrast, saturation & sharpness",
      "Aspect ratio cropping presets",
      "Target file-size compressor (e.g. <50KB for govt forms)",
    ],
    fileAccept: ["image/jpeg", "image/png", "image/webp"],
    maxFileSizeMB: 25,
  },
  {
    id: "multiple-photo-maker",
    name: "Free Multiple Photo Maker",
    category: "photo-printing",
    categories: ["photo-printing", "photo-studio", "photo", "pdf"],
    shortDescription:
      "Arrange multiple passport copies on A4, 4×6, or 5×7 photo sheets ready for printing.",
    description:
      "Tile identical or mixed passport photos on standard print paper sizes with automatic spacing, cutting guide marks, and print margin configuration.",
    route: "/tools/multiple-photo-maker",
    status: "ready",
    badge: "Print Sheets",
    iconName: "Printer",
    features: [
      "Auto-fill A4, 4×6 inch, 5×7 inch sheets",
      "Adjustable horizontal & vertical gaps",
      "Cutting line markers for shears/cutters",
      "Direct 1:1 scale high-res print export",
    ],
    fileAccept: ["image/jpeg", "image/png", "image/webp"],
    maxFileSizeMB: 20,
  },
  {
    id: "pan-card-crop",
    name: "Free PAN Card Crop Tool",
    category: "utilities",
    categories: ["utilities", "document", "pdf"],
    shortDescription:
      "Extract front and back PAN card sections from scanned PDFs or images into standard size.",
    description:
      "Quickly crop front and back sides of scanned e-PAN or physical PAN documents to exact standard card dimensions (85.6 × 53.98 mm) formatted for direct print or PVC card making.",
    route: "/tools/pan-card-crop",
    status: "ready",
    badge: "ISO ID-1",
    iconName: "CreditCard",
    features: [
      "Fixed ISO/IEC 7810 ID-1 card proportions",
      "Auto dual-side front & back crop workflow",
      "PDF & high-res image input support",
      "One-click printable A4 layout generation",
    ],
    fileAccept: ["application/pdf", "image/jpeg", "image/png"],
    maxFileSizeMB: 30,
  },
  {
    id: "aadhaar-card-crop",
    name: "Free Aadhaar Card Crop Tool",
    category: "utilities",
    categories: ["utilities", "document", "pdf"],
    shortDescription:
      "Crop e-Aadhaar letters or scans into standardized front/back printable wallet card format.",
    description:
      "Process password-protected or unprotected e-Aadhaar PDF documents locally to isolate front and back card segments with calibrated 300 DPI print output.",
    route: "/tools/aadhaar-card-crop",
    status: "ready",
    badge: "Encrypted PDF",
    iconName: "Fingerprint",
    features: [
      "Standard Aadhaar card aspect ratio locking",
      "Local browser PDF rendering with password unlock",
      "Sharpening filter for text & QR code clarity",
      "Single-page front & back combined layout",
    ],
    fileAccept: ["application/pdf", "image/jpeg", "image/png"],
    maxFileSizeMB: 30,
  },
  {
    id: "ration-card-crop",
    name: "Free Ration Card Crop Tool",
    category: "utilities",
    categories: ["utilities", "document", "pdf"],
    shortDescription:
      "Crop and reformat digitized Ration Card documents for clean laminated printouts.",
    description:
      "Crop and standardize digital Ration Card printouts, booklet pages, or e-Ration slips with high contrast enhancement for legible text and barcode retention.",
    route: "/tools/ration-card-crop",
    status: "ready",
    badge: "Card Tool",
    iconName: "FileCheck",
    features: [
      "Preset crop boundaries for state e-Ration formats",
      "Greyscale & contrast boost for thermal text",
      "Side-by-side folding card layout",
      "Direct client-side PDF generation",
    ],
    fileAccept: ["application/pdf", "image/jpeg", "image/png"],
    maxFileSizeMB: 30,
  },
  {
    id: "resume-maker",
    name: "Free Resume / CV Maker",
    category: "utilities",
    categories: ["utilities", "resume", "pdf"],
    shortDescription: `Create professional resumes, CVs, and biodata with ${RESUME_TEMPLATES.length} customizable templates and instant vector PDF download.`,
    description: `Build clean, structured resumes, academic CVs, and formal biodata using ${RESUME_TEMPLATES.length} searchable templates, a resizable live preview workspace, custom fonts and colors, and client-side vector PDF export with zero data uploads.`,
    route: "/tools/resume-maker",
    status: "ready",
    badge: `${RESUME_TEMPLATES.length} Templates`,
    iconName: "FileText",
    features: [
      `${RESUME_TEMPLATES.length} categorized & searchable resume templates`,
      "Resizable split-screen workspace with live preview",
      "Custom fonts, colors, spacing & multi-page support",
      "Client-side vector PDF export with selectable text",
    ],
    fileAccept: [],
    maxFileSizeMB: 5,
  },
  {
    id: "document-studio",
    name: "Free Document Studio",
    category: "utilities",
    categories: ["utilities", "document", "pdf"],
    shortDescription:
      "Upload, manage, and process standard identity documents and card sides in browser memory.",
    description:
      "Privacy-first document processing workspace for Aadhaar, PAN, Voter ID, Ration cards, and custom IDs with dual-side support.",
    route: "/tools/document-studio",
    status: "ready",
    badge: "Card & Doc Studio",
    iconName: "FileCheck",
    features: [
      "Aadhaar, PAN, Voter ID & Ration Card presets",
      "Independent Front & Back side upload workspace",
      "Zero-upload client-side memory processing",
      "JPG, PNG & multi-page PDF rendering",
    ],
    fileAccept: ["application/pdf", "image/jpeg", "image/png", "image/webp"],
    maxFileSizeMB: 30,
  },
  {
    id: "document-straightener",
    name: "Free Document Straightener",
    category: "utilities",
    categories: ["utilities", "document", "image-tools"],
    shortDescription:
      "Straighten crooked, tilted, or perspective-distorted document photographs into clean rectangular images.",
    description:
      "Correct perspective distortion in smartphone or WhatsApp document photos using precision 4-corner homography with high-resolution magnifying loupe and dual-side processing.",
    route: "/tools/document-straightener",
    status: "ready",
    badge: "Perspective Correction",
    iconName: "Maximize2",
    features: [
      "4-corner independent perspective warping",
      "Precision circular magnification loupe",
      "Independent Front & Back side processing",
      "Export to High-Res PNG, JPEG & Print PDF",
    ],
    fileAccept: ["image/jpeg", "image/png", "image/webp"],
    maxFileSizeMB: 30,
  },
  {
    id: "raw-image-to-pdf",
    name: "Free WhatsApp Image to Clean PDF",
    category: "utilities",
    categories: ["utilities", "document", "image-tools", "pdf"],
    shortDescription:
      "Convert WhatsApp document images, smartphone photos, notes and receipts into clean, straightened, print-ready PDFs for free.",
    description:
      "Upload up to 20 WhatsApp document images, gallery pictures, or raw smartphone photos to straighten perspective distortion, enhance contrast and readability, annotate, and compile into a single print-ready A4 PDF in browser memory.",
    route: "/tools/whatsapp-image-to-clean-pdf",
    status: "ready",
    badge: "Multi-Image PDF",
    iconName: "FileText",
    features: [
      "Upload up to 20 document photos",
      "Memory-safe lightweight thumbnail previews",
      "Interactive page reordering & replacement",
      "100% in-browser client-side execution",
    ],
    fileAccept: ["image/jpeg", "image/png", "image/webp"],
    maxFileSizeMB: 20,
  },
  {
    id: "design-studio",
    name: "Free Design Studio",
    category: "design-studio",
    categories: ["design-studio", "document"],
    shortDescription:
      "Create professional visiting cards, wedding invitations, project covers, ID cards and letterheads using customizable templates.",
    description:
      "Create professional visiting cards, wedding invitations, project covers, ID cards and letterheads using customizable templates with vector PDF export, cut marks and multi-copy print sheet generation.",
    route: "/tools/design-studio",
    status: "ready",
    badge: "New",
    iconName: "Palette",
    features: [
      "Visiting Cards, Wedding Cards, Project Covers, ID Cards & Letterheads",
      "Interactive Konva Canvas with Text, Shapes & Images",
      "100% In-Browser Privacy — 0 Bytes Uploaded",
      "Vector PDF, High-Res PNG & Multi-Copy A4 Print Sheets",
    ],
    fileAccept: ["image/jpeg", "image/png", "image/webp"],
    maxFileSizeMB: 20,
  },
  {
    id: "project-cover-maker",
    name: "Free School/College Project Cover Maker",
    category: "design-studio",
    categories: ["design-studio", "document"],
    shortDescription:
      "Create professional school and college project cover pages with customizable templates, curved text, decorative borders, photos, logos and multilingual typing. Download print-ready PDF or PNG files for free.",
    description:
      "Design school, college, and university project front pages, assignment covers, and practical file title sheets in standard A4 (210 × 297 mm) format. Customize 16 editable templates with Quick Edit or Advanced Design, curved headings, smart borders, photo/logo placeholders, 15-language typing, Ink Saver Mode, and instant client-side PDF or PNG downloads.",
    route: "/tools/project-cover-maker",
    status: "ready",
    badge: "A4 Print Ready",
    iconName: "BookOpen",
    features: [
      "Free",
      "A4 Print Ready",
      "15 Languages",
      "Editable Templates",
      "PDF & PNG",
    ],
    searchAliases: [
      "project cover",
      "project front page",
      "assignment cover",
      "practical file cover",
      "school project cover",
      "college project cover",
      "bengali project cover",
      "hindi project cover",
    ],
    fileAccept: ["image/jpeg", "image/png", "image/webp", "image/svg+xml"],
    maxFileSizeMB: 20,
  },
  {
    id: "letterhead-maker",
    name: "Free Letterhead Maker",
    category: "design-studio",
    categories: ["design-studio", "document"],
    shortDescription:
      "Create professional letterheads for businesses, schools, organizations, and personal use with 8 editable templates, custom logos, brand colors, and PDF/PNG export.",
    description:
      "Design professional company, school, and organization letterheads online for free. Choose from 8 editable templates or a blank canvas, enter organization details with real-time two-way sync, upload your logo, customize brand colors, adapt across A4, US Letter, A5, 8×10 in, or custom dimensions, and download print-ready PDF or PNG files.",
    route: "/tools/letterhead-maker",
    status: "ready",
    badge: "PDF & PNG",
    iconName: "FileText",
    features: [
      "Free",
      "8 Templates",
      "Custom Logo",
      "A4, Letter & A5",
      "PDF & PNG",
    ],
    searchAliases: [
      "letterhead maker",
      "online letterhead maker",
      "company letterhead maker",
      "business letterhead design",
      "a4 letterhead maker",
      "school letterhead maker",
      "free letterhead templates",
      "printable letterhead",
      "letterhead pdf download",
    ],
    fileAccept: ["image/jpeg", "image/png", "image/webp", "image/svg+xml"],
    maxFileSizeMB: 20,
  },
  {
    id: "bulk-id-card-maker",
    name: "Free Bulk ID Card Maker",
    category: "design-studio",
    categories: ["design-studio", "document"],
    shortDescription:
      "Create personalized student, employee and event ID cards in bulk from Excel or CSV data with automatic photo matching.",
    description:
      "Create personalized student, employee and event ID cards in bulk from Excel or CSV data with automatic photograph matching. Download print-ready A4/4×6 PDFs or individual ID cards in ZIP format—100% in your browser.",
    route: "/tools/bulk-id-card-maker",
    status: "ready",
    badge: "New",
    iconName: "CreditCard",
    features: [
      "Excel (.xlsx, .xls) & CSV import with flexible columns",
      "Automatic photograph matching (Folder, ZIP & multi-image)",
      "Individual record review, corrections & exclusions",
      "Print-ready A4/4×6 Duplex PDFs & Individual PNG/PDF ZIPs",
    ],
    searchAliases: [
      "bulk id card",
      "id card maker",
      "id card generator",
      "excel to id card",
      "csv to id card",
      "student id card",
      "school id card",
      "employee id card",
      "staff id card",
      "event id card",
      "bulk photo id card",
      "id card printing",
      "bulk id card pdf",
      "id card zip download",
    ],
    fileAccept: [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
      "text/csv",
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/zip",
    ],
    maxFileSizeMB: 25,
  },
  {
    id: "bulk-card-crop",
    name: "Free Bulk Card Crop",
    category: "utilities",
    categories: ["utilities", "document", "pdf"],
    shortDescription:
      "Upload and classify multiple Aadhaar, PAN (UTIITSL & NSDL), Voter ID, Ration Card, and custom document files in browser memory.",
    description:
      "Batch workspace for uploading multiple PDF, JPG, JPEG, and PNG identity documents with isolated per-file validation, password unlocking, and filename-suggested document types.",
    route: "/tools/bulk-card-crop",
    status: "ready",
    badge: "Bulk Batch",
    iconName: "FileCheck",
    features: [
      "Multiple PDF, JPG, JPEG & PNG uploads",
      "Aadhaar, UTIITSL PAN, NSDL PAN, Voter, Ration & Custom types",
      "Per-file validation & PDF password unlocking",
      "100% browser-only isolated memory processing",
    ],
    fileAccept: ["application/pdf", "image/jpeg", "image/png"],
    maxFileSizeMB: 30,
  },
  {
    id: "question-paper-maker",
    name: "Question Paper Maker",
    category: "utilities",
    categories: ["utilities", "document"],
    shortDescription:
      "Create professional examination papers with automatic marks, multilingual typing, customizable templates and print-ready PDF downloads.",
    description:
      "Create professional school, college, and university examination papers with 16 question types, 6 templates, 15 supported languages, automatic marks calculation, answer keys, and print-ready PDF/PNG/JPG/ZIP exports directly in browser memory.",
    route: "/question-paper-maker",
    status: "ready",
    badge: "New",
    iconName: "FileText",
    features: [
      "16 question types & visual math equations",
      "6 professional templates (School to University)",
      "15 languages with offline phonetic typing",
      "Automatic marks, Answer Keys & Exam Sets",
      "Print-ready PDF, PNG, JPG, ZIP & Print",
      "100% browser-only with zero uploads",
    ],
    fileAccept: [],
    maxFileSizeMB: 20,
  },
  FAMILY_TREE_MAKER_TOOL_METADATA,
];

/**
 * Look up a tool by its unique identifier.
 */
export function getToolById(id: string): ToolMetadata | undefined {
  return TOOLS.find((t) => t.id === id);
}

/**
 * Filter tools by category. Pass "all" to retrieve all available tools.
 */
export function getToolsByCategory(category: ToolCategory | "all"): ToolMetadata[] {
  if (category === "all") return [...TOOLS];
  return TOOLS.filter(
    (t) => t.category === category || (t.categories && t.categories.includes(category))
  );
}

/**
 * Search tools across name, description, features, badge, and categories.
 */
export function searchTools(query: string, category: ToolCategory | "all" = "all"): ToolMetadata[] {
  const normalizedQuery = query.trim().toLowerCase();
  const categoryFiltered = getToolsByCategory(category);

  if (!normalizedQuery) {
    return categoryFiltered;
  }

  return categoryFiltered.filter((tool) => {
    const inName = tool.name.toLowerCase().includes(normalizedQuery);
    const inShortDesc = tool.shortDescription.toLowerCase().includes(normalizedQuery);
    const inDesc = tool.description.toLowerCase().includes(normalizedQuery);
    const inFeatures = tool.features.some((f) => f.toLowerCase().includes(normalizedQuery));
    const inBadge = tool.badge?.toLowerCase().includes(normalizedQuery) || false;
    const inId = tool.id.toLowerCase().includes(normalizedQuery);
    return inName || inShortDesc || inDesc || inFeatures || inBadge || inId;
  });
}

/**
 * Retrieve curated featured tools for spotlight and hero navigation.
 */
export function getFeaturedTools(): ToolMetadata[] {
  const featuredIds = [
    "photo-studio",
    "background-remover",
    "multiple-photo-maker",
    "photo-editor",
    "pan-card-crop",
  ];
  return featuredIds
    .map((id) => getToolById(id))
    .filter((t): t is ToolMetadata => Boolean(t));
}

/**
 * Get category metadata by category identifier.
 */
export function getCategoryMetadata(categoryId: ToolCategory): CategoryMetadata | undefined {
  return TOOL_CATEGORIES.find((c) => c.id === categoryId);
}
