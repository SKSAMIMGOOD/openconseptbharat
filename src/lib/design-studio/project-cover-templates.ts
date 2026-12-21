/**
 * Design Studio — 12 Lightweight Editable School & College Project Cover Templates
 *
 * Standard A4 Portrait (210 × 297 mm = 595.28 × 841.89 pt) with >= 10 mm safe margins.
 * All text fields carry `templateRole` for safe Design Language switching across all
 * 15 supported languages, and all decorations use native vector shapes or compact local SVGs.
 */

import { getDefaultDimensionsForCategory } from "../../constants/design-dimensions.ts";
import type {
  DesignAsset,
  DesignDocument,
  DesignElement,
  DesignTemplateDefinition,
  ImageDesignElement,
  ShapeDesignElement,
  TemplateTextRole,
  TextDesignElement,
  TextEffectConfig,
} from "../../types/design-studio.ts";
import { PROJECT_COVER_DICTIONARY } from "./multilingual.ts";

function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

function makeSvgAsset(
  id: string,
  name: string,
  svg: string,
  width: number = 120,
  height: number = 120
): DesignAsset {
  return {
    id,
    name,
    type: "svg",
    mimeType: "image/svg+xml",
    url: svgDataUrl(svg),
    width,
    height,
  };
}

// ============================================================================
// Lightweight Reusable Local Vector SVG Assets (< 1 KB each)
// ============================================================================

const SVG_STUDENT_PHOTO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 140"><rect width="120" height="140" rx="8" fill="#f1f5f9" stroke="#94a3b8" stroke-width="2" stroke-dasharray="5 4"/><circle cx="60" cy="48" r="20" fill="#cbd5e1"/><path d="M26 112c0-18 15-30 34-30s34 12 34 30" fill="#cbd5e1"/><text x="60" y="130" font-family="sans-serif" font-size="10" fill="#64748b" text-anchor="middle">PHOTO</text></svg>`;

const SVG_SCHOOL_LOGO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><circle cx="60" cy="60" r="54" fill="#f8fafc" stroke="#64748b" stroke-width="3" stroke-dasharray="5 4"/><path d="M60 24l26 12v22c0 18-11 31-26 38-15-7-26-20-26-38V36l26-12z" fill="none" stroke="#64748b" stroke-width="3"/><path d="M44 56l16-8 16 8-16 8-16-8z" fill="#94a3b8"/><text x="60" y="106" font-family="sans-serif" font-size="10" fill="#64748b" text-anchor="middle">LOGO</text></svg>`;

const SVG_PENCIL = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g transform="rotate(-45 50 50)"><rect x="38" y="18" width="24" height="54" rx="3" fill="#a855f7" stroke="#6b21a8" stroke-width="3"/><rect x="38" y="12" width="24" height="10" rx="2" fill="#f472b6" stroke="#6b21a8" stroke-width="3"/><polygon points="38,72 62,72 50,92" fill="#fde68a" stroke="#6b21a8" stroke-width="3"/><polygon points="46,85 54,85 50,92" fill="#3b0764"/></g></svg>`;

const SVG_FLORAL = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g fill="#f472b6" stroke="#be185d" stroke-width="2"><circle cx="50" cy="24" r="14"/><circle cx="74" cy="42" r="14"/><circle cx="65" cy="70" r="14"/><circle cx="35" cy="70" r="14"/><circle cx="26" cy="42" r="14"/></g><circle cx="50" cy="50" r="11" fill="#fde047" stroke="#be185d" stroke-width="2"/><path d="M18 82c10-6 18-6 24 0" fill="none" stroke="#16a34a" stroke-width="3" stroke-linecap="round"/></svg>`;

const SVG_BOTANICAL = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M20 82C25 48 52 24 82 18c-6 30-30 56-62 64z" fill="#4ade80" stroke="#15803d" stroke-width="3"/><path d="M20 82L76 24" stroke="#15803d" stroke-width="2.5" stroke-linecap="round"/><path d="M44 58l14-4M54 46l12-3M38 66l14-3" stroke="#15803d" stroke-width="2" stroke-linecap="round"/></svg>`;

const SVG_ROYAL_CORNER = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M12 88V24c0-7 5-12 12-12h64" fill="none" stroke="#b45309" stroke-width="4"/><path d="M24 88V36c0-7 5-12 12-12h52" fill="none" stroke="#d97706" stroke-width="2"/><circle cx="24" cy="24" r="6" fill="#d97706"/><path d="M12 52c10 0 16-6 16-16M52 12c0 10-6 16-16 16" fill="none" stroke="#b45309" stroke-width="2.5"/></svg>`;

const SVG_ATOM = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><ellipse cx="60" cy="60" rx="46" ry="18" fill="none" stroke="#0284c7" stroke-width="3" transform="rotate(30 60 60)"/><ellipse cx="60" cy="60" rx="46" ry="18" fill="none" stroke="#0f766e" stroke-width="3" transform="rotate(-30 60 60)"/><ellipse cx="60" cy="60" rx="46" ry="18" fill="none" stroke="#0369a1" stroke-width="3" transform="rotate(90 60 60)"/><circle cx="60" cy="60" r="8" fill="#0f766e"/></svg>`;

const SVG_FLASK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M40 14h20M44 14v22L22 76c-3 5 1 12 7 12h42c6 0 10-7 7-12L56 36V14" fill="none" stroke="#0f766e" stroke-width="3.5" stroke-linejoin="round"/><path d="M28 66h44l7 10c2 3 0 8-5 8H26c-5 0-7-5-5-8l7-10z" fill="#2dd4bf" opacity="0.65"/><circle cx="46" cy="54" r="3" fill="#0f766e"/><circle cx="56" cy="48" r="2.5" fill="#0f766e"/></svg>`;

const SVG_MATH_SYMBOLS = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect x="8" y="8" width="104" height="104" rx="12" fill="#eef2ff" stroke="#4338ca" stroke-width="2.5"/><text x="36" y="48" font-family="serif" font-size="30" font-weight="bold" fill="#3730a3" text-anchor="middle">π</text><text x="84" y="48" font-family="serif" font-size="28" font-weight="bold" fill="#4f46e5" text-anchor="middle">∑</text><text x="36" y="92" font-family="serif" font-size="28" font-weight="bold" fill="#4f46e5" text-anchor="middle">√</text><text x="84" y="92" font-family="serif" font-size="28" font-weight="bold" fill="#3730a3" text-anchor="middle">∞</text></svg>`;

const SVG_GLOBE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><circle cx="60" cy="56" r="36" fill="#bae6fd" stroke="#0369a1" stroke-width="3"/><ellipse cx="60" cy="56" rx="18" ry="36" fill="none" stroke="#0369a1" stroke-width="2.2"/><path d="M24 56h72M30 38h60M30 74h60" stroke="#0369a1" stroke-width="2"/><path d="M40 100h40M60 92v8" stroke="#0369a1" stroke-width="3.5" stroke-linecap="round"/></svg>`;

const SVG_COMPASS = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="38" fill="#f0fdfa" stroke="#0d9488" stroke-width="3"/><polygon points="50,16 58,50 50,44 42,50" fill="#dc2626"/><polygon points="50,84 58,50 50,56 42,50" fill="#0f766e"/><circle cx="50" cy="50" r="4" fill="#0f172a"/></svg>`;

const SVG_CIRCUIT = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M10 20h34l12 12h28M10 46h22l10 10h20M22 80V58l14-14" fill="none" stroke="#06b6d4" stroke-width="3" stroke-linecap="round"/><circle cx="84" cy="32" r="5" fill="#0f172a" stroke="#06b6d4" stroke-width="2.5"/><circle cx="62" cy="56" r="5" fill="#0f172a" stroke="#06b6d4" stroke-width="2.5"/><circle cx="22" cy="80" r="5" fill="#0f172a" stroke="#06b6d4" stroke-width="2.5"/></svg>`;

const SVG_CODE_BADGE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80"><rect x="6" y="6" width="108" height="68" rx="10" fill="#0f172a" stroke="#06b6d4" stroke-width="3"/><text x="60" y="50" font-family="monospace" font-size="28" font-weight="bold" fill="#22d3ee" text-anchor="middle">&lt;/&gt;</text></svg>`;

const SVG_ALPONA_LOTUS = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100"><path d="M60 16c10 18 14 34 0 54-14-20-10-36 0-54z" fill="#fed7aa" stroke="#b91c1c" stroke-width="2.5"/><path d="M60 70C42 62 32 46 34 28c14 8 22 22 26 42z" fill="#fecaca" stroke="#b91c1c" stroke-width="2.5"/><path d="M60 70c18-8 28-24 26-42-14 8-22 22-26 42z" fill="#fecaca" stroke="#b91c1c" stroke-width="2.5"/><path d="M20 78c18 6 62 6 80 0" fill="none" stroke="#ea580c" stroke-width="2.5" stroke-linecap="round"/><circle cx="60" cy="84" r="3.5" fill="#b91c1c"/></svg>`;

// ============================================================================
// Element Builder Helpers
// ============================================================================

const EN = PROJECT_COVER_DICTIONARY.en;

function makeText(
  id: string,
  name: string,
  role: TemplateTextRole | undefined,
  text: string,
  opts: {
    x: number;
    y: number;
    width: number;
    height: number;
    fontSize: number;
    fontFamily?: string;
    fontWeight?: TextDesignElement["fontWeight"];
    fontStyle?: TextDesignElement["fontStyle"];
    fill?: string;
    align?: TextDesignElement["align"];
    letterSpacing?: number;
    textTransform?: TextDesignElement["textTransform"];
    textEffect?: TextEffectConfig;
    zIndex?: number;
    smartFieldKey?: string;
    themeRole?: TextDesignElement["themeRole"];
  }
): TextDesignElement {
  return {
    id,
    name,
    type: "text",
    templateRole: role,
    smartFieldKey: opts.smartFieldKey ?? role,
    themeRole:
      opts.themeRole ??
      (role === "institutionName" ||
      role === "projectHeading" ||
      role === "practicalHeading"
        ? "headingText"
        : "bodyText"),
    text,
    fontFamily: opts.fontFamily || "Inter",
    fontSize: opts.fontSize,
    fontWeight: opts.fontWeight || "normal",
    fontStyle: opts.fontStyle || "normal",
    fill: opts.fill || "#0f172a",
    align: opts.align || "center",
    verticalAlign: "top",
    lineHeight: 1.3,
    letterSpacing: opts.letterSpacing ?? 0,
    textDecoration: "none",
    textTransform: opts.textTransform || "none",
    textEffect: opts.textEffect,
    opacity: 1,
    locked: false,
    visible: true,
    zIndex: opts.zIndex ?? 10,
    transform: {
      x: opts.x,
      y: opts.y,
      width: opts.width,
      height: opts.height,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
    },
  };
}

function makeShape(
  id: string,
  name: string,
  shapeType: ShapeDesignElement["shapeType"],
  opts: {
    x: number;
    y: number;
    width: number;
    height: number;
    fill?: string;
    stroke?: string;
    strokeWidth?: number;
    cornerRadius?: number;
    strokeDashArray?: number[];
    rotation?: number;
    zIndex?: number;
    decorationRole?: ShapeDesignElement["decorationRole"];
    themeRole?: ShapeDesignElement["themeRole"];
    themeStrokeRole?: ShapeDesignElement["themeStrokeRole"];
  }
): ShapeDesignElement {
  return {
    id,
    name,
    type: "shape",
    shapeType,
    fill: opts.fill || "transparent",
    stroke: opts.stroke || "transparent",
    strokeWidth: opts.strokeWidth ?? 0,
    cornerRadius: opts.cornerRadius,
    strokeDashArray: opts.strokeDashArray,
    decorationRole: opts.decorationRole,
    themeRole: opts.themeRole,
    themeStrokeRole:
      opts.themeStrokeRole ??
      (opts.decorationRole === "page-border" ? "border" : undefined),
    opacity: 1,
    locked: false,
    visible: true,
    zIndex: opts.zIndex ?? 1,
    transform: {
      x: opts.x,
      y: opts.y,
      width: opts.width,
      height: opts.height,
      rotation: opts.rotation ?? 0,
      scaleX: 1,
      scaleY: 1,
    },
  };
}

function makeImage(
  id: string,
  name: string,
  assetId: string,
  opts: {
    x: number;
    y: number;
    width: number;
    height: number;
    placeholderRole?: ImageDesignElement["placeholderRole"];
    imageShape?: ImageDesignElement["imageShape"];
    borderColor?: string;
    borderWidth?: number;
    rotation?: number;
    zIndex?: number;
    fit?: ImageDesignElement["fit"];
    isPlaceholder?: boolean;
    smartFieldKey?: string;
    themeStrokeRole?: ImageDesignElement["themeStrokeRole"];
  }
): ImageDesignElement {
  return {
    id,
    name,
    type: "image",
    assetId,
    fit: opts.fit || "contain",
    imageShape: opts.imageShape || "rectangle",
    borderColor: opts.borderColor,
    borderWidth: opts.borderWidth,
    placeholderRole: opts.placeholderRole,
    isPlaceholder: opts.isPlaceholder,
    smartFieldKey:
      opts.smartFieldKey ??
      (opts.placeholderRole === "avatar"
        ? "studentPhoto"
        : opts.placeholderRole === "logo"
        ? "schoolLogo"
        : undefined),
    themeStrokeRole:
      opts.themeStrokeRole ?? (opts.isPlaceholder ? "border" : undefined),
    opacity: 1,
    locked: false,
    visible: true,
    zIndex: opts.zIndex ?? 5,
    transform: {
      x: opts.x,
      y: opts.y,
      width: opts.width,
      height: opts.height,
      rotation: opts.rotation ?? 0,
      scaleX: 1,
      scaleY: 1,
    },
  };
}

/**
 * Builds the standard editable student & teacher credential block inside safe margins.
 */
function buildStudentInfoElements(
  prefix: string,
  accentColor: string,
  fontFamily: string = "Inter",
  startY: number = 505,
  includeRegNo: boolean = true
): DesignElement[] {
  const els: DesignElement[] = [
    makeShape(`${prefix}-info-box`, "Student Info Frame", "rect", {
      x: 54,
      y: startY,
      width: 375,
      height: includeRegNo ? 175 : 150,
      fill: "#ffffff",
      stroke: accentColor,
      strokeWidth: 1.5,
      cornerRadius: 8,
      zIndex: 4,
    }),
    makeText(`${prefix}-student-name`, "Student Name", "studentName", EN.studentName, {
      x: 70,
      y: startY + 14,
      width: 345,
      height: 24,
      fontSize: 12,
      fontFamily,
      fontWeight: "bold",
      fill: "#0f172a",
      align: "left",
      zIndex: 12,
    }),
    makeText(`${prefix}-class`, "Class", "classLine", EN.classLine, {
      x: 70,
      y: startY + 42,
      width: 165,
      height: 22,
      fontSize: 11,
      fontFamily,
      fill: "#1e293b",
      align: "left",
      zIndex: 12,
    }),
    makeText(`${prefix}-section`, "Section", "sectionLine", EN.sectionLine, {
      x: 245,
      y: startY + 42,
      width: 165,
      height: 22,
      fontSize: 11,
      fontFamily,
      fill: "#1e293b",
      align: "left",
      zIndex: 12,
    }),
    makeText(`${prefix}-roll`, "Roll Number", "rollNumber", EN.rollNumber, {
      x: 70,
      y: startY + 68,
      width: 165,
      height: 22,
      fontSize: 11,
      fontFamily,
      fill: "#1e293b",
      align: "left",
      zIndex: 12,
    }),
  ];

  if (includeRegNo) {
    els.push(
      makeText(`${prefix}-reg`, "Registration Number", "registrationNumber", EN.registrationNumber, {
        x: 245,
        y: startY + 68,
        width: 170,
        height: 22,
        fontSize: 11,
        fontFamily,
        fill: "#1e293b",
        align: "left",
        zIndex: 12,
      })
    );
  }

  els.push(
    makeText(`${prefix}-submitted-to`, "Submitted To", "submittedTo", EN.submittedTo, {
      x: 70,
      y: startY + (includeRegNo ? 102 : 98),
      width: 345,
      height: 24,
      fontSize: 11,
      fontFamily,
      fontWeight: "600",
      fill: "#0f172a",
      align: "left",
      zIndex: 12,
    }),
    makeImage(`${prefix}-student-photo`, "Student Photo Placeholder", "asset-student-photo", {
      x: 444,
      y: startY + 4,
      width: 96,
      height: 114,
      fit: "cover",
      isPlaceholder: true,
      placeholderRole: "avatar",
      imageShape:
        prefix === "cls" || prefix === "prc"
          ? "rectangle"
          : prefix === "flr"
          ? "oval"
          : prefix === "eco"
          ? "circle"
          : prefix === "roy"
          ? "arch"
          : "rounded-rectangle",
      borderColor: accentColor,
      borderWidth: 1.5,
      zIndex: 8,
    }),
    makeText(`${prefix}-photo-label`, "Student Photo Label", "studentPhotoLabel", EN.studentPhotoLabel, {
      x: 442,
      y: startY + 124,
      width: 100,
      height: 18,
      fontSize: 9,
      fontFamily,
      fill: "#475569",
      align: "center",
      zIndex: 12,
    }),
    makeShape(`${prefix}-sig-line`, "Signature Line", "line", {
      x: 375,
      y: 745,
      width: 165,
      height: 2,
      stroke: accentColor,
      strokeWidth: 1.5,
      zIndex: 6,
    }),
    makeText(`${prefix}-teacher-sig`, "Teacher's Signature", "teacherSignature", EN.teacherSignature, {
      x: 375,
      y: 752,
      width: 165,
      height: 22,
      fontSize: 10.5,
      fontFamily,
      fontWeight: "600",
      fill: "#334155",
      align: "center",
      zIndex: 12,
    })
  );

  return els;
}

function createProjectCoverDoc(
  id: string,
  title: string,
  description: string,
  assets: Record<string, DesignAsset>,
  elements: DesignElement[]
): DesignDocument {
  const now = new Date().toISOString();
  return {
    schemaVersion: "1.0.0",
    id,
    category: "project-cover",
    metadata: {
      title,
      description,
      templateId: id.replace(/^tpl-/, ""),
      themeId: id.includes("pencil")
        ? "royal-purple"
        : id.includes("floral")
        ? "floral-pink"
        : id.includes("eco")
        ? "nature-green"
        : id.includes("royal")
        ? "royal-gold"
        : id.includes("science")
        ? "modern-teal"
        : id.includes("traditional")
        ? "traditional-red"
        : id.includes("practical")
        ? "monochrome"
        : "academic-blue",
      designLanguage: "en",
      typingLanguage: "en",
      createdAt: now,
      updatedAt: now,
    },
    dimensions: getDefaultDimensionsForCategory("project-cover"),
    orientation: "portrait",
    assets,
    pages: [
      {
        id: "page-cover",
        name: "Cover Page",
        background: { type: "solid", color: "#ffffff" },
        elements,
      },
    ],
  };
}

// ============================================================================
// 12 Lightweight Editable Project Cover Templates
// ============================================================================

export const SCHOOL_PROJECT_COVER_TEMPLATES: DesignTemplateDefinition[] = [
  // 1. Classic School Project
  {
    id: "proj-school-classic",
    category: "project-cover",
    title: "Classic School Project",
    description: "White A4 cover with navy top and bottom bands, school logo frame, and structured student details.",
    thumbnailUrl: "/thumbnails/proj-school-classic.png",
    tags: ["school", "project", "classic", "navy", "a4"],
    createDocument: () => {
      const assets: Record<string, DesignAsset> = {
        "asset-student-photo": makeSvgAsset("asset-student-photo", "Student Photo", SVG_STUDENT_PHOTO, 120, 140),
        "asset-school-logo": makeSvgAsset("asset-school-logo", "School Logo", SVG_SCHOOL_LOGO, 120, 120),
      };
      return createProjectCoverDoc("tpl-proj-school-classic", "Classic School Project", "Classic navy-bordered school project cover", assets, [
        makeShape("cls-top-band", "Top Navy Band", "rect", { x: 28, y: 28, width: 539, height: 22, fill: "#1e3a8a", zIndex: 2 }),
        makeShape("cls-bot-band", "Bottom Navy Band", "rect", { x: 28, y: 792, width: 539, height: 22, fill: "#1e3a8a", zIndex: 2 }),
        makeShape("cls-frame", "Outer Border", "rect", { x: 28, y: 28, width: 539, height: 786, stroke: "#1e3a8a", strokeWidth: 2, zIndex: 3 }),
        makeText("cls-inst", "School Name", "institutionName", EN.institutionName, { x: 52, y: 62, width: 491, height: 52, fontSize: 19, fontWeight: "bold", fill: "#1e3a8a", letterSpacing: 1.5, textEffect: { type: "arch-up", curvature: 32, direction: "up" }, zIndex: 10 }),
        makeText("cls-sess", "Academic Session", "academicSession", EN.academicSession, { x: 90, y: 106, width: 415, height: 22, fontSize: 11, fontWeight: "600", fill: "#475569", zIndex: 10 }),
        makeImage("cls-logo", "School Logo Placeholder", "asset-school-logo", { x: 252, y: 142, width: 90, height: 90, fit: "contain", isPlaceholder: true, placeholderRole: "logo", imageShape: "circle", borderColor: "#1e3a8a", borderWidth: 1.5, zIndex: 6 }),
        makeShape("cls-head-pill", "Heading Banner", "rect", { x: 118, y: 252, width: 359, height: 48, fill: "#eff6ff", stroke: "#1e3a8a", strokeWidth: 1.5, cornerRadius: 6, zIndex: 4 }),
        makeText("cls-heading", "Project Heading", "projectHeading", EN.projectHeading, { x: 128, y: 263, width: 339, height: 30, fontSize: 20, fontWeight: "bold", fill: "#1e3a8a", letterSpacing: 1.2, zIndex: 10 }),
        makeText("cls-subj", "Subject", "subjectLine", EN.subjectLine, { x: 64, y: 330, width: 467, height: 28, fontSize: 14, fontWeight: "bold", fill: "#0f172a", zIndex: 10 }),
        makeText("cls-topic", "Project Topic", "topicLine", EN.topicLine, { x: 64, y: 372, width: 467, height: 60, fontSize: 15, fontWeight: "600", fill: "#1e40af", zIndex: 10 }),
        ...buildStudentInfoElements("cls", "#1e3a8a", "Inter", 485, true),
      ]);
    },
  },

  // 2. Pencil Art
  {
    id: "proj-school-pencil",
    category: "project-cover",
    title: "Pencil Art",
    description: "Purple double rounded borders with editable corner pencil illustrations and student photo frame.",
    thumbnailUrl: "/thumbnails/proj-school-pencil.png",
    tags: ["school", "project", "pencil", "purple", "creative", "a4"],
    createDocument: () => {
      const assets: Record<string, DesignAsset> = {
        "asset-student-photo": makeSvgAsset("asset-student-photo", "Student Photo", SVG_STUDENT_PHOTO, 120, 140),
        "asset-pencil": makeSvgAsset("asset-pencil", "Pencil Illustration", SVG_PENCIL, 100, 100),
      };
      return createProjectCoverDoc("tpl-proj-school-pencil", "Pencil Art Project Cover", "Purple double-bordered school cover with corner pencils", assets, [
        makeShape("pen-outer", "Outer Purple Border", "rect", { x: 28, y: 28, width: 539, height: 786, stroke: "#7c3aed", strokeWidth: 3, cornerRadius: 16, zIndex: 2, decorationRole: "page-border" }),
        makeShape("pen-inner", "Inner Purple Border", "rect", { x: 38, y: 38, width: 519, height: 766, stroke: "#c4b5fd", strokeWidth: 1.5, cornerRadius: 12, zIndex: 2, decorationRole: "page-border" }),
        makeImage("pen-tl", "Top Left Pencil", "asset-pencil", { x: 44, y: 44, width: 46, height: 46, zIndex: 5 }),
        makeImage("pen-tr", "Top Right Pencil", "asset-pencil", { x: 505, y: 44, width: 46, height: 46, rotation: 90, zIndex: 5 }),
        makeImage("pen-bl", "Bottom Left Pencil", "asset-pencil", { x: 44, y: 752, width: 46, height: 46, rotation: 270, zIndex: 5 }),
        makeImage("pen-br", "Bottom Right Pencil", "asset-pencil", { x: 505, y: 752, width: 46, height: 46, rotation: 180, zIndex: 5 }),
        makeText("pen-inst", "School Name", "institutionName", EN.institutionName, { x: 96, y: 66, width: 403, height: 52, fontSize: 18, fontWeight: "bold", fill: "#5b21b6", textEffect: { type: "arch-up", curvature: 38, direction: "up" }, zIndex: 10 }),
        makeText("pen-sess", "Academic Session", "academicSession", EN.academicSession, { x: 110, y: 114, width: 375, height: 22, fontSize: 11, fill: "#6d28d9", zIndex: 10 }),
        makeShape("pen-banner", "Title Banner", "rect", { x: 105, y: 170, width: 385, height: 56, fill: "#f5f3ff", stroke: "#7c3aed", strokeWidth: 2, cornerRadius: 28, zIndex: 4 }),
        makeText("pen-heading", "Project Heading", "projectHeading", EN.projectHeading, { x: 120, y: 184, width: 355, height: 32, fontSize: 21, fontWeight: "bold", fill: "#6d28d9", letterSpacing: 1.5, zIndex: 10 }),
        makeText("pen-subj", "Subject", "subjectLine", EN.subjectLine, { x: 64, y: 275, width: 467, height: 28, fontSize: 14, fontWeight: "bold", fill: "#0f172a", zIndex: 10 }),
        makeText("pen-topic", "Project Topic", "topicLine", EN.topicLine, { x: 64, y: 325, width: 467, height: 64, fontSize: 15, fontWeight: "600", fill: "#5b21b6", zIndex: 10 }),
        ...buildStudentInfoElements("pen", "#7c3aed", "Inter", 480, true),
      ]);
    },
  },

  // 3. Floral Elegance
  {
    id: "proj-school-floral",
    category: "project-cover",
    title: "Floral Elegance",
    description: "Pink double borders with editable floral corner decorations and refined typography.",
    thumbnailUrl: "/thumbnails/proj-school-floral.png",
    tags: ["school", "project", "floral", "pink", "a4"],
    createDocument: () => {
      const assets: Record<string, DesignAsset> = {
        "asset-student-photo": makeSvgAsset("asset-student-photo", "Student Photo", SVG_STUDENT_PHOTO, 120, 140),
        "asset-floral": makeSvgAsset("asset-floral", "Floral Corner", SVG_FLORAL, 100, 100),
      };
      return createProjectCoverDoc("tpl-proj-school-floral", "Floral Elegance Project Cover", "Pink double-bordered cover with floral corners", assets, [
        makeShape("flr-outer", "Outer Pink Border", "rect", { x: 28, y: 28, width: 539, height: 786, stroke: "#db2777", strokeWidth: 2.5, cornerRadius: 10, zIndex: 2, decorationRole: "page-border" }),
        makeShape("flr-inner", "Inner Pink Border", "rect", { x: 36, y: 36, width: 523, height: 770, stroke: "#f9a8d4", strokeWidth: 1.5, cornerRadius: 6, zIndex: 2, decorationRole: "page-border" }),
        makeImage("flr-tl", "Top Left Flower", "asset-floral", { x: 42, y: 42, width: 52, height: 52, zIndex: 5 }),
        makeImage("flr-tr", "Top Right Flower", "asset-floral", { x: 501, y: 42, width: 52, height: 52, rotation: 90, zIndex: 5 }),
        makeImage("flr-bl", "Bottom Left Flower", "asset-floral", { x: 42, y: 748, width: 52, height: 52, rotation: 270, zIndex: 5 }),
        makeImage("flr-br", "Bottom Right Flower", "asset-floral", { x: 501, y: 748, width: 52, height: 52, rotation: 180, zIndex: 5 }),
        makeText("flr-inst", "School Name", "institutionName", EN.institutionName, { x: 100, y: 66, width: 395, height: 52, fontSize: 18, fontFamily: "Playfair Display", fontWeight: "bold", fill: "#9d174d", textEffect: { type: "arch-up", curvature: 36, direction: "up" }, zIndex: 10 }),
        makeText("flr-sess", "Academic Session", "academicSession", EN.academicSession, { x: 110, y: 118, width: 375, height: 22, fontSize: 11, fill: "#be185d", zIndex: 10 }),
        makeShape("flr-title-bg", "Heading Box", "rect", { x: 108, y: 180, width: 379, height: 54, fill: "#fdf2f8", stroke: "#f472b6", strokeWidth: 1.5, cornerRadius: 12, zIndex: 4 }),
        makeText("flr-heading", "Project Heading", "projectHeading", EN.projectHeading, { x: 120, y: 193, width: 355, height: 32, fontSize: 21, fontFamily: "Playfair Display", fontWeight: "bold", fill: "#9d174d", zIndex: 10 }),
        makeText("flr-subj", "Subject", "subjectLine", EN.subjectLine, { x: 64, y: 280, width: 467, height: 28, fontSize: 14, fontWeight: "bold", fill: "#0f172a", zIndex: 10 }),
        makeText("flr-topic", "Project Topic", "topicLine", EN.topicLine, { x: 64, y: 328, width: 467, height: 64, fontSize: 15, fontStyle: "italic", fontWeight: "600", fill: "#9d174d", zIndex: 10 }),
        ...buildStudentInfoElements("flr", "#db2777", "Inter", 480, false),
      ]);
    },
  },

  // 4. Eco Green
  {
    id: "proj-school-eco",
    category: "project-cover",
    title: "Eco Green",
    description: "Soft green rounded borders with editable botanical leaf decorations.",
    thumbnailUrl: "/thumbnails/proj-school-eco.png",
    tags: ["school", "project", "eco", "green", "botanical", "a4"],
    createDocument: () => {
      const assets: Record<string, DesignAsset> = {
        "asset-student-photo": makeSvgAsset("asset-student-photo", "Student Photo", SVG_STUDENT_PHOTO, 120, 140),
        "asset-leaf": makeSvgAsset("asset-leaf", "Botanical Leaf", SVG_BOTANICAL, 100, 100),
      };
      return createProjectCoverDoc("tpl-proj-school-eco", "Eco Green Project Cover", "Botanical green rounded-border project cover", assets, [
        makeShape("eco-outer", "Outer Green Border", "rect", { x: 28, y: 28, width: 539, height: 786, stroke: "#15803d", strokeWidth: 2.5, cornerRadius: 20, zIndex: 2, decorationRole: "page-border" }),
        makeShape("eco-inner", "Inner Sage Border", "rect", { x: 38, y: 38, width: 519, height: 766, stroke: "#86efac", strokeWidth: 1.5, cornerRadius: 14, zIndex: 2, decorationRole: "page-border" }),
        makeImage("eco-tl", "Top Left Leaf", "asset-leaf", { x: 46, y: 46, width: 50, height: 50, zIndex: 5 }),
        makeImage("eco-tr", "Top Right Leaf", "asset-leaf", { x: 499, y: 46, width: 50, height: 50, rotation: 90, zIndex: 5 }),
        makeImage("eco-bl", "Bottom Left Leaf", "asset-leaf", { x: 46, y: 746, width: 50, height: 50, rotation: 270, zIndex: 5 }),
        makeText("eco-inst", "School Name", "institutionName", EN.institutionName, { x: 100, y: 66, width: 395, height: 52, fontSize: 18, fontWeight: "bold", fill: "#14532d", textEffect: { type: "arch-up", curvature: 34, direction: "up" }, zIndex: 10 }),
        makeText("eco-sess", "Academic Session", "academicSession", EN.academicSession, { x: 110, y: 116, width: 375, height: 22, fontSize: 11, fill: "#15803d", zIndex: 10 }),
        makeShape("eco-pill", "Eco Heading Banner", "rect", { x: 112, y: 178, width: 371, height: 52, fill: "#dcfce7", stroke: "#16a34a", strokeWidth: 1.5, cornerRadius: 26, zIndex: 4 }),
        makeText("eco-heading", "Project Heading", "projectHeading", EN.projectHeading, { x: 122, y: 190, width: 351, height: 30, fontSize: 20, fontWeight: "bold", fill: "#14532d", letterSpacing: 1.2, zIndex: 10 }),
        makeText("eco-subj", "Subject", "subjectLine", EN.subjectLine, { x: 64, y: 276, width: 467, height: 28, fontSize: 14, fontWeight: "bold", fill: "#0f172a", zIndex: 10 }),
        makeText("eco-topic", "Project Topic", "topicLine", EN.topicLine, { x: 64, y: 324, width: 467, height: 60, fontSize: 15, fontWeight: "600", fill: "#15803d", zIndex: 10 }),
        ...buildStudentInfoElements("eco", "#16a34a", "Inter", 480, true),
      ]);
    },
  },

  // 5. Modern Geometry
  {
    id: "proj-school-geometric",
    category: "project-cover",
    title: "Modern Geometry",
    description: "Blue geometric corner patterns with a clean, structured academic layout.",
    thumbnailUrl: "/thumbnails/proj-school-geometric.png",
    tags: ["school", "project", "geometry", "modern", "blue", "a4"],
    createDocument: () => {
      const assets: Record<string, DesignAsset> = {
        "asset-student-photo": makeSvgAsset("asset-student-photo", "Student Photo", SVG_STUDENT_PHOTO, 120, 140),
        "asset-school-logo": makeSvgAsset("asset-school-logo", "School Logo", SVG_SCHOOL_LOGO, 120, 120),
      };
      return createProjectCoverDoc("tpl-proj-school-geometric", "Modern Geometry Project Cover", "Blue geometric corner-patterned academic cover", assets, [
        makeShape("geo-frame", "Outer Border", "rect", { x: 28, y: 28, width: 539, height: 786, stroke: "#1d4ed8", strokeWidth: 2, zIndex: 2 }),
        makeShape("geo-tri-tl", "Top Left Triangle", "triangle", { x: 28, y: 28, width: 70, height: 70, fill: "#1d4ed8", zIndex: 3 }),
        makeShape("geo-tri-br", "Bottom Right Triangle", "triangle", { x: 497, y: 744, width: 70, height: 70, fill: "#0ea5e9", rotation: 180, zIndex: 3 }),
        makeShape("geo-accent-bar", "Left Accent Bar", "rect", { x: 42, y: 165, width: 8, height: 140, fill: "#0ea5e9", zIndex: 3 }),
        makeImage("geo-logo", "School Logo Placeholder", "asset-school-logo", { x: 462, y: 50, width: 82, height: 82, fit: "contain", isPlaceholder: true, placeholderRole: "logo", imageShape: "circle", borderColor: "#1d4ed8", borderWidth: 1.5, zIndex: 6 }),
        makeText("geo-inst", "School Name", "institutionName", EN.institutionName, { x: 105, y: 66, width: 345, height: 34, fontSize: 18, fontWeight: "bold", fill: "#1e3a8a", align: "left", zIndex: 10 }),
        makeText("geo-sess", "Academic Session", "academicSession", EN.academicSession, { x: 105, y: 104, width: 345, height: 22, fontSize: 11, fill: "#0284c7", align: "left", zIndex: 10 }),
        makeText("geo-heading", "Project Heading", "projectHeading", EN.projectHeading, { x: 64, y: 182, width: 467, height: 36, fontSize: 24, fontWeight: "800", fill: "#1d4ed8", align: "left", letterSpacing: 1.5, zIndex: 10 }),
        makeText("geo-subj", "Subject", "subjectLine", EN.subjectLine, { x: 64, y: 236, width: 467, height: 28, fontSize: 14, fontWeight: "bold", fill: "#0f172a", align: "left", zIndex: 10 }),
        makeText("geo-topic", "Project Topic", "topicLine", EN.topicLine, { x: 64, y: 274, width: 467, height: 56, fontSize: 15, fontWeight: "600", fill: "#0369a1", align: "left", zIndex: 10 }),
        ...buildStudentInfoElements("geo", "#1d4ed8", "Inter", 480, true),
      ]);
    },
  },

  // 6. Royal Academic
  {
    id: "proj-school-royal",
    category: "project-cover",
    title: "Royal Academic",
    description: "Elegant golden double borders with ornamental corner filigree and classic crest frame.",
    thumbnailUrl: "/thumbnails/proj-school-royal.png",
    tags: ["school", "project", "royal", "gold", "academic", "a4"],
    createDocument: () => {
      const assets: Record<string, DesignAsset> = {
        "asset-student-photo": makeSvgAsset("asset-student-photo", "Student Photo", SVG_STUDENT_PHOTO, 120, 140),
        "asset-school-logo": makeSvgAsset("asset-school-logo", "School Logo", SVG_SCHOOL_LOGO, 120, 120),
        "asset-royal-corner": makeSvgAsset("asset-royal-corner", "Ornamental Corner", SVG_ROYAL_CORNER, 100, 100),
      };
      return createProjectCoverDoc("tpl-proj-school-royal", "Royal Academic Project Cover", "Golden double-bordered cover with ornamental corners", assets, [
        makeShape("roy-outer", "Outer Gold Border", "rect", { x: 28, y: 28, width: 539, height: 786, stroke: "#b45309", strokeWidth: 2.5, zIndex: 2, decorationRole: "page-border" }),
        makeShape("roy-inner", "Inner Gold Border", "rect", { x: 36, y: 36, width: 523, height: 770, stroke: "#f59e0b", strokeWidth: 1.5, zIndex: 2, decorationRole: "page-border" }),
        makeImage("roy-tl", "Top Left Filigree", "asset-royal-corner", { x: 38, y: 38, width: 48, height: 48, zIndex: 5 }),
        makeImage("roy-tr", "Top Right Filigree", "asset-royal-corner", { x: 509, y: 38, width: 48, height: 48, rotation: 90, zIndex: 5 }),
        makeImage("roy-bl", "Bottom Left Filigree", "asset-royal-corner", { x: 38, y: 756, width: 48, height: 48, rotation: 270, zIndex: 5 }),
        makeImage("roy-br", "Bottom Right Filigree", "asset-royal-corner", { x: 509, y: 756, width: 48, height: 48, rotation: 180, zIndex: 5 }),
        makeText("roy-inst", "School Name", "institutionName", EN.institutionName, { x: 90, y: 72, width: 415, height: 34, fontSize: 19, fontFamily: "Playfair Display", fontWeight: "bold", fill: "#78350f", zIndex: 10 }),
        makeText("roy-sess", "Academic Session", "academicSession", EN.academicSession, { x: 110, y: 110, width: 375, height: 22, fontSize: 11, fill: "#92400e", zIndex: 10 }),
        makeImage("roy-logo", "School Crest Placeholder", "asset-school-logo", { x: 252, y: 144, width: 90, height: 90, fit: "contain", isPlaceholder: true, placeholderRole: "logo", imageShape: "shield", borderColor: "#d97706", borderWidth: 2, zIndex: 6 }),
        makeShape("roy-div-1", "Gold Divider", "line", { x: 130, y: 254, width: 335, height: 2, stroke: "#d97706", strokeWidth: 2, zIndex: 4 }),
        makeText("roy-heading", "Project Heading", "projectHeading", EN.projectHeading, { x: 90, y: 268, width: 415, height: 34, fontSize: 22, fontFamily: "Playfair Display", fontWeight: "bold", fill: "#92400e", letterSpacing: 1.5, zIndex: 10 }),
        makeShape("roy-div-2", "Gold Divider 2", "line", { x: 130, y: 310, width: 335, height: 2, stroke: "#d97706", strokeWidth: 2, zIndex: 4 }),
        makeText("roy-subj", "Subject", "subjectLine", EN.subjectLine, { x: 64, y: 340, width: 467, height: 28, fontSize: 14, fontWeight: "bold", fill: "#0f172a", zIndex: 10 }),
        makeText("roy-topic", "Project Topic", "topicLine", EN.topicLine, { x: 64, y: 382, width: 467, height: 60, fontSize: 15, fontWeight: "600", fill: "#b45309", zIndex: 10 }),
        ...buildStudentInfoElements("roy", "#b45309", "Inter", 485, true),
      ]);
    },
  },

  // 7. Science Project
  {
    id: "proj-school-science",
    category: "project-cover",
    title: "Science Project",
    description: "Editable atom and laboratory flask illustrations with clean science project layout.",
    thumbnailUrl: "/thumbnails/proj-school-science.png",
    tags: ["school", "project", "science", "atom", "flask", "a4"],
    createDocument: () => {
      const assets: Record<string, DesignAsset> = {
        "asset-student-photo": makeSvgAsset("asset-student-photo", "Student Photo", SVG_STUDENT_PHOTO, 120, 140),
        "asset-atom": makeSvgAsset("asset-atom", "Atom Illustration", SVG_ATOM, 120, 120),
        "asset-flask": makeSvgAsset("asset-flask", "Laboratory Flask", SVG_FLASK, 100, 100),
      };
      return createProjectCoverDoc("tpl-proj-school-science", "Science Project Cover", "Science cover with atom and laboratory flask illustrations", assets, [
        makeShape("sci-frame", "Science Frame", "rect", { x: 28, y: 28, width: 539, height: 786, stroke: "#0f766e", strokeWidth: 2.5, cornerRadius: 12, zIndex: 2, decorationRole: "page-border" }),
        makeShape("sci-header-bg", "Header Accent", "rect", { x: 28, y: 28, width: 539, height: 112, fill: "#f0fdfa", stroke: "#0f766e", strokeWidth: 2, cornerRadius: 12, zIndex: 3 }),
        makeText("sci-inst", "School Name", "institutionName", EN.institutionName, { x: 52, y: 50, width: 491, height: 34, fontSize: 19, fontWeight: "bold", fill: "#115e59", zIndex: 10 }),
        makeText("sci-sess", "Academic Session", "academicSession", EN.academicSession, { x: 90, y: 90, width: 415, height: 22, fontSize: 11, fontWeight: "600", fill: "#0f766e", zIndex: 10 }),
        makeImage("sci-atom", "Atom Illustration", "asset-atom", { x: 74, y: 162, width: 78, height: 78, zIndex: 6 }),
        makeImage("sci-flask", "Lab Flask Illustration", "asset-flask", { x: 448, y: 166, width: 72, height: 72, zIndex: 6 }),
        makeText("sci-heading", "Project Heading", "projectHeading", EN.projectHeading, { x: 158, y: 185, width: 280, height: 34, fontSize: 21, fontWeight: "800", fill: "#0f766e", zIndex: 10 }),
        makeText("sci-subj", "Subject", "subjectLine", EN.subjectLine, { x: 64, y: 278, width: 467, height: 28, fontSize: 14, fontWeight: "bold", fill: "#0f172a", zIndex: 10 }),
        makeText("sci-topic", "Project Topic", "topicLine", EN.topicLine, { x: 64, y: 326, width: 467, height: 60, fontSize: 15, fontWeight: "600", fill: "#0284c7", zIndex: 10 }),
        ...buildStudentInfoElements("sci", "#0f766e", "Inter", 480, true),
      ]);
    },
  },

  // 8. Mathematics Project
  {
    id: "proj-school-maths",
    category: "project-cover",
    title: "Mathematics Project",
    description: "Mathematical symbols, geometric shapes, and clean academic borders.",
    thumbnailUrl: "/thumbnails/proj-school-maths.png",
    tags: ["school", "project", "mathematics", "maths", "geometry", "a4"],
    createDocument: () => {
      const assets: Record<string, DesignAsset> = {
        "asset-student-photo": makeSvgAsset("asset-student-photo", "Student Photo", SVG_STUDENT_PHOTO, 120, 140),
        "asset-math": makeSvgAsset("asset-math", "Math Symbols", SVG_MATH_SYMBOLS, 120, 120),
      };
      return createProjectCoverDoc("tpl-proj-school-maths", "Mathematics Project Cover", "Indigo mathematics cover with symbol badge and geometric accents", assets, [
        makeShape("mth-outer", "Outer Indigo Border", "rect", { x: 28, y: 28, width: 539, height: 786, stroke: "#3730a3", strokeWidth: 2.5, zIndex: 2 }),
        makeShape("mth-inner", "Inner Dashed Border", "rect", { x: 36, y: 36, width: 523, height: 770, stroke: "#818cf8", strokeWidth: 1, strokeDashArray: [6, 4], zIndex: 2 }),
        makeText("mth-inst", "School Name", "institutionName", EN.institutionName, { x: 54, y: 66, width: 487, height: 34, fontSize: 19, fontWeight: "bold", fill: "#312e81", zIndex: 10 }),
        makeText("mth-sess", "Academic Session", "academicSession", EN.academicSession, { x: 90, y: 104, width: 415, height: 22, fontSize: 11, fill: "#4338ca", zIndex: 10 }),
        makeImage("mth-badge", "Math Symbols Badge", "asset-math", { x: 252, y: 142, width: 90, height: 90, zIndex: 6 }),
        makeText("mth-heading", "Project Heading", "projectHeading", EN.projectHeading, { x: 90, y: 250, width: 415, height: 34, fontSize: 22, fontWeight: "800", fill: "#3730a3", letterSpacing: 1.4, zIndex: 10 }),
        makeText("mth-subj", "Subject", "subjectLine", EN.subjectLine, { x: 64, y: 312, width: 467, height: 28, fontSize: 14, fontWeight: "bold", fill: "#0f172a", zIndex: 10 }),
        makeText("mth-topic", "Project Topic", "topicLine", EN.topicLine, { x: 64, y: 356, width: 467, height: 60, fontSize: 15, fontWeight: "600", fill: "#4338ca", zIndex: 10 }),
        ...buildStudentInfoElements("mth", "#3730a3", "Inter", 480, true),
      ]);
    },
  },

  // 9. Geography Project
  {
    id: "proj-school-geography",
    category: "project-cover",
    title: "Geography Project",
    description: "Editable globe and compass rose illustrations with ocean-blue borders.",
    thumbnailUrl: "/thumbnails/proj-school-geography.png",
    tags: ["school", "project", "geography", "globe", "compass", "a4"],
    createDocument: () => {
      const assets: Record<string, DesignAsset> = {
        "asset-student-photo": makeSvgAsset("asset-student-photo", "Student Photo", SVG_STUDENT_PHOTO, 120, 140),
        "asset-globe": makeSvgAsset("asset-globe", "Globe Illustration", SVG_GLOBE, 120, 120),
        "asset-compass": makeSvgAsset("asset-compass", "Compass Rose", SVG_COMPASS, 100, 100),
      };
      return createProjectCoverDoc("tpl-proj-school-geography", "Geography Project Cover", "Geography cover with globe and compass illustrations", assets, [
        makeShape("geo2-frame", "Map Frame", "rect", { x: 28, y: 28, width: 539, height: 786, stroke: "#0369a1", strokeWidth: 2.5, cornerRadius: 8, zIndex: 2 }),
        makeShape("geo2-inner", "Inner Map Line", "rect", { x: 36, y: 36, width: 523, height: 770, stroke: "#38bdf8", strokeWidth: 1.5, cornerRadius: 4, zIndex: 2 }),
        makeImage("geo2-compass", "Compass Rose", "asset-compass", { x: 46, y: 46, width: 56, height: 56, zIndex: 6 }),
        makeText("geo2-inst", "School Name", "institutionName", EN.institutionName, { x: 108, y: 66, width: 418, height: 34, fontSize: 18, fontWeight: "bold", fill: "#0c4a6e", zIndex: 10 }),
        makeText("geo2-sess", "Academic Session", "academicSession", EN.academicSession, { x: 108, y: 104, width: 418, height: 22, fontSize: 11, fill: "#0284c7", zIndex: 10 }),
        makeImage("geo2-globe", "Globe Illustration", "asset-globe", { x: 247, y: 144, width: 100, height: 100, zIndex: 6 }),
        makeText("geo2-heading", "Project Heading", "projectHeading", EN.projectHeading, { x: 90, y: 260, width: 415, height: 34, fontSize: 22, fontWeight: "bold", fill: "#0369a1", letterSpacing: 1.2, zIndex: 10 }),
        makeText("geo2-subj", "Subject", "subjectLine", EN.subjectLine, { x: 64, y: 318, width: 467, height: 28, fontSize: 14, fontWeight: "bold", fill: "#0f172a", zIndex: 10 }),
        makeText("geo2-topic", "Project Topic", "topicLine", EN.topicLine, { x: 64, y: 362, width: 467, height: 60, fontSize: 15, fontWeight: "600", fill: "#0d9488", zIndex: 10 }),
        ...buildStudentInfoElements("geo2", "#0369a1", "Inter", 480, true),
      ]);
    },
  },

  // 10. Computer Science
  {
    id: "proj-school-computer",
    category: "project-cover",
    title: "Computer Science",
    description: "Circuit patterns, coding symbols, and modern technology decorations.",
    thumbnailUrl: "/thumbnails/proj-school-computer.png",
    tags: ["school", "project", "computer science", "coding", "tech", "a4"],
    createDocument: () => {
      const assets: Record<string, DesignAsset> = {
        "asset-student-photo": makeSvgAsset("asset-student-photo", "Student Photo", SVG_STUDENT_PHOTO, 120, 140),
        "asset-circuit": makeSvgAsset("asset-circuit", "Circuit Pattern", SVG_CIRCUIT, 100, 100),
        "asset-code": makeSvgAsset("asset-code", "Code Badge", SVG_CODE_BADGE, 120, 80),
      };
      return createProjectCoverDoc("tpl-proj-school-computer", "Computer Science Project Cover", "Tech cover with circuit corners and code badge", assets, [
        makeShape("cs-frame", "Outer Tech Frame", "rect", { x: 28, y: 28, width: 539, height: 786, stroke: "#0f172a", strokeWidth: 2.5, cornerRadius: 8, zIndex: 2 }),
        makeShape("cs-top-bar", "Top Cyan Accent", "rect", { x: 28, y: 28, width: 539, height: 10, fill: "#06b6d4", zIndex: 3 }),
        makeImage("cs-cir-tl", "Top Left Circuit", "asset-circuit", { x: 38, y: 44, width: 64, height: 64, zIndex: 5 }),
        makeImage("cs-cir-tr", "Top Right Circuit", "asset-circuit", { x: 493, y: 44, width: 64, height: 64, rotation: 90, zIndex: 5 }),
        makeText("cs-inst", "School Name", "institutionName", EN.institutionName, { x: 108, y: 66, width: 379, height: 34, fontSize: 18, fontWeight: "bold", fill: "#0f172a", zIndex: 10 }),
        makeText("cs-sess", "Academic Session", "academicSession", EN.academicSession, { x: 108, y: 104, width: 379, height: 22, fontSize: 11, fill: "#0891b2", zIndex: 10 }),
        makeImage("cs-code", "Code Symbol Badge", "asset-code", { x: 242, y: 152, width: 110, height: 74, zIndex: 6 }),
        makeText("cs-heading", "Project Heading", "projectHeading", EN.projectHeading, { x: 90, y: 246, width: 415, height: 34, fontSize: 22, fontWeight: "800", fill: "#0f172a", letterSpacing: 1.5, zIndex: 10 }),
        makeText("cs-subj", "Subject", "subjectLine", EN.subjectLine, { x: 64, y: 308, width: 467, height: 28, fontSize: 14, fontWeight: "bold", fill: "#0891b2", zIndex: 10 }),
        makeText("cs-topic", "Project Topic", "topicLine", EN.topicLine, { x: 64, y: 352, width: 467, height: 60, fontSize: 15, fontWeight: "600", fill: "#1e293b", zIndex: 10 }),
        ...buildStudentInfoElements("cs", "#0891b2", "Inter", 480, true),
      ]);
    },
  },

  // 11. Indian Traditional (Renamed from Bengali Traditional; supports all 15 languages)
  {
    id: "proj-school-traditional",
    category: "project-cover",
    title: "Indian Traditional",
    description: "Alpona-inspired vector lotus decorations with warm crimson borders; works seamlessly in any Indian language.",
    thumbnailUrl: "/thumbnails/proj-school-traditional.png",
    tags: ["school", "project", "traditional", "indian", "alpona", "bengali", "hindi", "a4"],
    createDocument: () => {
      const assets: Record<string, DesignAsset> = {
        "asset-student-photo": makeSvgAsset("asset-student-photo", "Student Photo", SVG_STUDENT_PHOTO, 120, 140),
        "asset-alpona": makeSvgAsset("asset-alpona", "Alpona Lotus", SVG_ALPONA_LOTUS, 120, 100),
      };
      return createProjectCoverDoc("tpl-proj-school-traditional", "Indian Traditional Project Cover", "Alpona-inspired traditional cover supporting all 15 languages", assets, [
        makeShape("trd-outer", "Crimson Outer Border", "rect", { x: 28, y: 28, width: 539, height: 786, stroke: "#b91c1c", strokeWidth: 2.5, cornerRadius: 10, zIndex: 2, decorationRole: "page-border" }),
        makeShape("trd-inner", "Saffron Inner Border", "rect", { x: 36, y: 36, width: 523, height: 770, stroke: "#ea580c", strokeWidth: 1.5, cornerRadius: 6, zIndex: 2, decorationRole: "page-border" }),
        makeImage("trd-lotus-top", "Alpona Lotus Motif", "asset-alpona", { x: 247, y: 46, width: 100, height: 84, zIndex: 6 }),
        makeText("trd-inst", "School Name", "institutionName", EN.institutionName, { x: 64, y: 132, width: 467, height: 52, fontSize: 19, fontFamily: "Merriweather", fontWeight: "bold", fill: "#991b1b", textEffect: { type: "arch-up", curvature: 34, direction: "up" }, zIndex: 10 }),
        makeText("trd-sess", "Academic Session", "academicSession", EN.academicSession, { x: 90, y: 180, width: 415, height: 22, fontSize: 11, fill: "#c2410c", zIndex: 10 }),
        makeShape("trd-banner", "Traditional Heading Box", "rect", { x: 108, y: 224, width: 379, height: 52, fill: "#fff7ed", stroke: "#ea580c", strokeWidth: 1.5, cornerRadius: 8, zIndex: 4 }),
        makeText("trd-heading", "Project Heading", "projectHeading", EN.projectHeading, { x: 118, y: 236, width: 359, height: 30, fontSize: 20, fontFamily: "Merriweather", fontWeight: "bold", fill: "#991b1b", zIndex: 10 }),
        makeText("trd-subj", "Subject", "subjectLine", EN.subjectLine, { x: 64, y: 308, width: 467, height: 28, fontSize: 14, fontWeight: "bold", fill: "#0f172a", zIndex: 10 }),
        makeText("trd-topic", "Project Topic", "topicLine", EN.topicLine, { x: 64, y: 354, width: 467, height: 60, fontSize: 15, fontWeight: "600", fill: "#b91c1c", zIndex: 10 }),
        ...buildStudentInfoElements("trd", "#b91c1c", "Inter", 480, true),
      ]);
    },
  },

  // 12. Minimal Practical
  {
    id: "proj-school-practical",
    category: "project-cover",
    title: "Minimal Practical",
    description: "Clean monochrome design optimized for low-ink black-and-white practical record printing.",
    thumbnailUrl: "/thumbnails/proj-school-practical.png",
    tags: ["school", "practical", "minimal", "monochrome", "low-ink", "a4"],
    createDocument: () => {
      const assets: Record<string, DesignAsset> = {
        "asset-student-photo": makeSvgAsset("asset-student-photo", "Student Photo", SVG_STUDENT_PHOTO, 120, 140),
      };
      return createProjectCoverDoc("tpl-proj-school-practical", "Minimal Practical Cover", "Low-ink monochrome practical record cover", assets, [
        makeShape("prc-outer", "Monochrome Outer Border", "rect", { x: 30, y: 30, width: 535, height: 782, stroke: "#111827", strokeWidth: 1.5, zIndex: 2 }),
        makeShape("prc-inner", "Monochrome Inner Border", "rect", { x: 36, y: 36, width: 523, height: 770, stroke: "#6b7280", strokeWidth: 0.75, zIndex: 2 }),
        makeText("prc-inst", "School Name", "institutionName", EN.institutionName, { x: 60, y: 74, width: 475, height: 34, fontSize: 19, fontWeight: "bold", fill: "#111827", letterSpacing: 1.2, zIndex: 10 }),
        makeText("prc-sess", "Academic Session", "academicSession", EN.academicSession, { x: 90, y: 112, width: 415, height: 22, fontSize: 11, fill: "#4b5563", zIndex: 10 }),
        makeShape("prc-rule-1", "Top Rule", "line", { x: 110, y: 170, width: 375, height: 2, stroke: "#111827", strokeWidth: 1.5, zIndex: 4 }),
        makeText("prc-heading", "Practical Heading", "practicalHeading", EN.practicalHeading, { x: 90, y: 186, width: 415, height: 34, fontSize: 22, fontWeight: "bold", fill: "#111827", letterSpacing: 2, zIndex: 10 }),
        makeShape("prc-rule-2", "Bottom Rule", "line", { x: 110, y: 230, width: 375, height: 2, stroke: "#111827", strokeWidth: 1.5, zIndex: 4 }),
        makeText("prc-subj", "Subject", "subjectLine", EN.subjectLine, { x: 64, y: 280, width: 467, height: 28, fontSize: 14, fontWeight: "bold", fill: "#111827", zIndex: 10 }),
        makeText("prc-topic", "Project Topic", "topicLine", EN.topicLine, { x: 64, y: 328, width: 467, height: 60, fontSize: 14.5, fontWeight: "500", fill: "#374151", zIndex: 10 }),
        ...buildStudentInfoElements("prc", "#374151", "Inter", 480, true),
      ]);
    },
  },
];
