/**
 * Design Studio — Four Additional Professional ID Card Templates
 *
 * 1. Modern School Student ID (`id-modern-school-student`, Landscape CR80)
 * 2. Industrial Workforce ID (`id-industrial-workforce`, Portrait CR80)
 * 3. Professional Membership Card (`id-professional-membership`, Landscape CR80)
 * 4. Visitor & Temporary Access Pass (`id-visitor-temporary-pass`, Portrait CR80)
 *
 * Every element is independently editable (shapes, labels, values, logo, photo,
 * signature) and structured for both Design Studio and Bulk ID Card Maker.
 */

import type {
  DesignTemplateDefinition,
  DesignElement,
  TextDesignElement,
  ShapeDesignElement,
} from "../../types/design-studio.ts";
import { getDefaultDimensionsForCategory } from "../../constants/design-dimensions.ts";

function makeText(
  id: string,
  name: string,
  text: string,
  x: number,
  y: number,
  width: number,
  height: number,
  zIndex: number,
  opts: Partial<Omit<TextDesignElement, "id" | "name" | "type" | "text" | "transform" | "zIndex">> = {}
): TextDesignElement {
  return {
    id,
    name,
    type: "text",
    text,
    fontFamily: opts.fontFamily ?? "Inter",
    fontSize: opts.fontSize ?? 7,
    fontWeight: opts.fontWeight ?? "normal",
    fontStyle: opts.fontStyle ?? "normal",
    fill: opts.fill ?? "#1E293B",
    align: opts.align ?? "left",
    verticalAlign: opts.verticalAlign ?? "top",
    lineHeight: opts.lineHeight ?? 1.2,
    letterSpacing: opts.letterSpacing ?? 0,
    textDecoration: opts.textDecoration ?? "none",
    textTransform: opts.textTransform ?? "none",
    opacity: opts.opacity ?? 1,
    locked: opts.locked ?? false,
    visible: opts.visible ?? true,
    zIndex,
    transform: {
      x,
      y,
      width,
      height,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
    },
  };
}

function makeShape(
  id: string,
  name: string,
  x: number,
  y: number,
  width: number,
  height: number,
  zIndex: number,
  opts: Partial<Omit<ShapeDesignElement, "id" | "name" | "type" | "transform" | "zIndex">> = {}
): ShapeDesignElement {
  return {
    id,
    name,
    type: "shape",
    shapeType: opts.shapeType ?? "rect",
    fill: opts.fill ?? "#e2e8f0",
    stroke: opts.stroke ?? "transparent",
    strokeWidth: opts.strokeWidth ?? 0,
    cornerRadius: opts.cornerRadius ?? 0,
    opacity: opts.opacity ?? 1,
    locked: opts.locked ?? false,
    visible: opts.visible ?? true,
    zIndex,
    transform: {
      x,
      y,
      width,
      height,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
    },
  };
}

export const EXTRA_ID_CARD_TEMPLATES: DesignTemplateDefinition[] = [
  // ============================================================================
  // 1. Modern School Student ID (Landscape: 242.65 x 153.01 pt)
  // ============================================================================
  {
    id: "id-modern-school-student",
    category: "id-card",
    title: "Modern School Student ID",
    description:
      "Professional horizontal school student identity card with photograph, academic details and emergency contact information.",
    thumbnailUrl: "/thumbnails/id-modern-school-student.png",
    tags: ["school", "student", "education", "coaching", "academic"],
    createDocument: () => {
      const frontElements: DesignElement[] = [
        // Header & Dividers
        makeShape("mss-header-bg", "Header Band", 0, 0, 242.65, 31, 1, {
          fill: "#064E3B",
        }),
        makeShape("mss-gold-divider", "Gold Divider", 0, 31, 242.65, 2.5, 2, {
          fill: "#EAB308",
        }),
        // Editable Logo Placeholder (not named "Photo")
        makeShape("mss-logo-box", "School Logo Frame", 10, 5.5, 20, 20, 3, {
          fill: "#059669",
          stroke: "#EAB308",
          strokeWidth: 1,
          cornerRadius: 4,
        }),
        makeText("mss-logo-text", "School Logo Label", "GV", 10, 5.5, 20, 20, 4, {
          fontSize: 7.5,
          fontWeight: "bold",
          fill: "#FFFFFF",
          align: "center",
          verticalAlign: "middle",
        }),
        makeText(
          "mss-school-name",
          "School Name",
          "GREEN VALLEY SCHOOL",
          36,
          6,
          196,
          11,
          5,
          {
            fontSize: 9,
            fontWeight: "bold",
            fill: "#FFFFFF",
            letterSpacing: 0.8,
            textTransform: "uppercase",
          }
        ),
        makeText(
          "mss-subtitle",
          "Card Subtitle",
          "STUDENT IDENTITY CARD",
          36,
          18,
          196,
          9,
          6,
          {
            fontSize: 6,
            fontWeight: "600",
            fill: "#FDE047",
            letterSpacing: 1.1,
            textTransform: "uppercase",
          }
        ),

        // Photo Placeholder (Left)
        makeShape("mss-photo-frame", "Photo Placeholder", 12, 41, 60, 74, 7, {
          fill: "#F1F5F9",
          stroke: "#059669",
          strokeWidth: 1.2,
          cornerRadius: 4,
        }),
        makeText("mss-photo-hint", "Photo Label", "[ PHOTO ]", 12, 70, 60, 14, 8, {
          fontSize: 7,
          fontWeight: "600",
          fill: "#64748B",
          align: "center",
          verticalAlign: "middle",
        }),

        // Student Details (Right)
        makeText("mss-student-name", "Student Name", "Ananya Sen", 82, 41, 150, 15, 9, {
          fontSize: 11.5,
          fontWeight: "bold",
          fill: "#064E3B",
        }),
        makeText("mss-lbl-id", "Student ID Label", "Student ID:", 82, 59, 46, 10, 10, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#059669",
        }),
        makeText("mss-val-id", "Student ID", "STU-0025", 130, 59, 102, 10, 11, {
          fontSize: 6.5,
          fontWeight: "bold",
          fill: "#1E293B",
        }),
        makeText("mss-lbl-class", "Class Label", "Class / Sec:", 82, 72, 46, 10, 12, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#059669",
        }),
        makeText("mss-val-class", "Class", "VIII", 130, 72, 34, 10, 13, {
          fontSize: 6.5,
          fontWeight: "bold",
          fill: "#1E293B",
        }),
        makeText("mss-val-sec", "Section", "Sec A", 166, 72, 66, 10, 14, {
          fontSize: 6.5,
          fontWeight: "bold",
          fill: "#1E293B",
        }),
        makeText("mss-lbl-roll", "Roll Number Label", "Roll No:", 82, 85, 46, 10, 15, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#059669",
        }),
        makeText("mss-val-roll", "Roll Number", "025", 130, 85, 102, 10, 16, {
          fontSize: 6.5,
          fontWeight: "bold",
          fill: "#1E293B",
        }),
        makeText("mss-lbl-blood", "Blood Group Label", "Blood Group:", 82, 98, 46, 10, 17, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#059669",
        }),
        makeText("mss-val-blood", "Blood Group", "B+", 130, 98, 30, 10, 18, {
          fontSize: 6.5,
          fontWeight: "bold",
          fill: "#DC2626",
        }),
        makeText("mss-lbl-session", "Session Label", "Session:", 82, 111, 46, 10, 19, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#059669",
        }),
        makeText(
          "mss-val-session",
          "Academic Session",
          "2026–2027",
          130,
          111,
          102,
          10,
          20,
          {
            fontSize: 6.5,
            fontWeight: "bold",
            fill: "#1E293B",
          }
        ),

        // Footer
        makeShape("mss-footer-bg", "Footer Band", 0, 134, 242.65, 19.01, 21, {
          fill: "#064E3B",
        }),
        makeText(
          "mss-motto",
          "School Motto",
          "Learn • Grow • Achieve",
          12,
          137.5,
          218,
          12,
          22,
          {
            fontSize: 6.5,
            fontWeight: "600",
            fill: "#FDE047",
            align: "center",
            verticalAlign: "middle",
            letterSpacing: 0.8,
          }
        ),
      ];

      const backElements: DesignElement[] = [
        makeShape("mss-back-header", "Back Header Band", 0, 0, 242.65, 22, 1, {
          fill: "#064E3B",
        }),
        makeShape("mss-back-gold", "Back Gold Accent", 0, 22, 242.65, 2, 2, {
          fill: "#EAB308",
        }),
        makeText(
          "mss-back-school",
          "Back School Name",
          "GREEN VALLEY SCHOOL",
          12,
          5,
          218,
          12,
          3,
          {
            fontSize: 8,
            fontWeight: "bold",
            fill: "#FFFFFF",
            align: "center",
            verticalAlign: "middle",
            letterSpacing: 0.8,
          }
        ),
        makeText("mss-back-lbl-guardian", "Guardian Label", "Guardian:", 14, 32, 58, 10, 4, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#059669",
        }),
        makeText("mss-back-val-guardian", "Guardian Name", "Subir Sen", 74, 32, 154, 10, 5, {
          fontSize: 6.5,
          fontWeight: "bold",
          fill: "#1E293B",
        }),
        makeText("mss-back-lbl-emg", "Emergency Label", "Emergency:", 14, 46, 58, 10, 6, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#059669",
        }),
        makeText(
          "mss-back-val-emg",
          "Emergency Contact",
          "+91 98300 00025",
          74,
          46,
          154,
          10,
          7,
          {
            fontSize: 6.5,
            fontWeight: "bold",
            fill: "#1E293B",
          }
        ),
        makeText("mss-back-lbl-addr", "Address Label", "Address:", 14, 60, 58, 10, 8, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#059669",
        }),
        makeText(
          "mss-back-val-addr",
          "School Address",
          "42 Park Avenue, Lake Town, Kolkata 700089",
          74,
          60,
          154,
          20,
          9,
          {
            fontSize: 6.2,
            fill: "#1E293B",
          }
        ),
        makeText("mss-back-lbl-session", "Back Session Label", "Session:", 14, 84, 58, 10, 10, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#059669",
        }),
        makeText(
          "mss-back-val-session",
          "Back Academic Session",
          "2026–2027",
          74,
          84,
          60,
          10,
          11,
          {
            fontSize: 6.5,
            fontWeight: "bold",
            fill: "#1E293B",
          }
        ),
        makeText("mss-back-lbl-valid", "Validity Label", "Valid Until:", 138, 84, 42, 10, 12, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#059669",
        }),
        makeText("mss-back-val-valid", "Validity", "March 2027", 180, 84, 50, 10, 13, {
          fontSize: 6.5,
          fontWeight: "bold",
          fill: "#1E293B",
        }),

        // Signature placeholder
        makeShape("mss-sig-line", "Signature Line", 150, 114, 78, 0.8, 14, {
          fill: "#64748B",
        }),
        makeText(
          "mss-sig-label",
          "Authorized Signature Placeholder",
          "Authorized Signature",
          150,
          117,
          78,
          10,
          15,
          {
            fontSize: 5.8,
            fontWeight: "600",
            fill: "#475569",
            align: "center",
          }
        ),

        // Return instruction footer
        makeShape("mss-back-footer", "Back Footer Band", 0, 135, 242.65, 18.01, 16, {
          fill: "#064E3B",
        }),
        makeText(
          "mss-back-return",
          "Return Instruction",
          "If found, please return to the Green Valley School office.",
          12,
          138,
          218,
          12,
          17,
          {
            fontSize: 5.8,
            fill: "#FFFFFF",
            align: "center",
            verticalAlign: "middle",
          }
        ),
      ];

      return {
        schemaVersion: "1.0.0",
        id: "tpl-id-modern-school-student",
        category: "id-card",
        metadata: {
          title: "Modern School Student ID",
          description:
            "Horizontal school student identity card with photograph and emergency details.",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        dimensions: getDefaultDimensionsForCategory("id-card"),
        orientation: "landscape",
        assets: {},
        pages: [
          {
            id: "page-front",
            name: "Front Side",
            background: { type: "solid", color: "#FFFFFF" },
            elements: frontElements,
          },
          {
            id: "page-back",
            name: "Back Side",
            background: { type: "solid", color: "#FFFFFF" },
            elements: backElements,
          },
        ],
      };
    },
  },

  // ============================================================================
  // 2. Industrial Workforce ID (Portrait: 153.01 x 242.65 pt)
  // ============================================================================
  {
    id: "id-industrial-workforce",
    category: "id-card",
    title: "Industrial Workforce ID",
    description:
      "High-visibility industrial workforce identity card with employee details, photograph and emergency information.",
    thumbnailUrl: "/thumbnails/id-industrial-workforce.png",
    tags: ["industrial", "workforce", "employee", "contractor", "factory"],
    createDocument: () => {
      const frontElements: DesignElement[] = [
        // Navy Header + Amber Accent
        makeShape("iwf-header-bg", "Company Header Band", 0, 0, 153.01, 42, 1, {
          fill: "#172033",
        }),
        makeShape("iwf-amber-bar", "Amber Accent Stripe", 0, 38, 153.01, 5, 2, {
          fill: "#F59E0B",
        }),
        makeShape("iwf-amber-corner", "Amber Accent Block", 123, 0, 30.01, 38, 3, {
          fill: "#F59E0B",
          opacity: 0.9,
        }),
        makeText(
          "iwf-company-name",
          "Company Name",
          "NEXUS INDUSTRIES",
          10,
          9,
          112,
          13,
          4,
          {
            fontSize: 8.5,
            fontWeight: "bold",
            fill: "#FFFFFF",
            letterSpacing: 0.7,
            textTransform: "uppercase",
          }
        ),
        makeText(
          "iwf-subtitle",
          "Workforce Subtitle",
          "WORKFORCE ID",
          10,
          23,
          112,
          10,
          5,
          {
            fontSize: 6.5,
            fontWeight: "bold",
            fill: "#F59E0B",
            letterSpacing: 1.2,
            textTransform: "uppercase",
          }
        ),

        // Centered Photo with Amber Border
        makeShape("iwf-photo-frame", "Photo Placeholder", 45.5, 51, 62, 72, 6, {
          fill: "#E2E8F0",
          stroke: "#F59E0B",
          strokeWidth: 2,
          cornerRadius: 4,
        }),
        makeText("iwf-photo-hint", "Photo Label", "[ PHOTO ]", 45.5, 80, 62, 14, 7, {
          fontSize: 7,
          fontWeight: "600",
          fill: "#64748B",
          align: "center",
          verticalAlign: "middle",
        }),

        // Prominent Name & Designation
        makeText("iwf-emp-name", "Employee Name", "Arjun Das", 10, 130, 133, 15, 8, {
          fontSize: 11,
          fontWeight: "bold",
          fill: "#172033",
          align: "center",
        }),
        makeText(
          "iwf-designation",
          "Designation",
          "Maintenance Technician",
          10,
          145,
          133,
          11,
          9,
          {
            fontSize: 7,
            fontWeight: "bold",
            fill: "#D97706",
            align: "center",
          }
        ),
        makeShape("iwf-divider", "Details Divider", 18, 159, 117, 1, 10, {
          fill: "#94A3B8",
        }),

        // Details
        makeText("iwf-lbl-id", "Employee ID Label", "Emp ID:", 14, 166, 48, 10, 11, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#475569",
        }),
        makeText("iwf-val-id", "Employee ID", "NX-0042", 64, 166, 75, 10, 12, {
          fontSize: 6.8,
          fontWeight: "bold",
          fill: "#172033",
        }),
        makeText("iwf-lbl-dept", "Department Label", "Department:", 14, 179, 48, 10, 13, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#475569",
        }),
        makeText("iwf-val-dept", "Department", "Operations", 64, 179, 75, 10, 14, {
          fontSize: 6.8,
          fontWeight: "bold",
          fill: "#172033",
        }),
        makeText("iwf-lbl-blood", "Blood Group Label", "Blood Group:", 14, 192, 48, 10, 15, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#475569",
        }),
        makeText("iwf-val-blood", "Blood Group", "O+", 64, 192, 75, 10, 16, {
          fontSize: 6.8,
          fontWeight: "bold",
          fill: "#DC2626",
        }),
        makeText("iwf-lbl-valid", "Valid Until Label", "Valid Until:", 14, 205, 48, 10, 17, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#475569",
        }),
        makeText("iwf-val-valid", "Valid Until", "December 2027", 64, 205, 75, 10, 18, {
          fontSize: 6.8,
          fontWeight: "bold",
          fill: "#172033",
        }),

        // Industrial Footer
        makeShape("iwf-footer-amber", "Footer Amber Trim", 0, 224, 153.01, 3, 19, {
          fill: "#F59E0B",
        }),
        makeShape("iwf-footer-navy", "Footer Band", 0, 227, 153.01, 15.65, 20, {
          fill: "#172033",
        }),
        makeText("iwf-footer-text", "Footer Tag", "AUTHORIZED PERSONNEL", 10, 229, 133, 11, 21, {
          fontSize: 6,
          fontWeight: "bold",
          fill: "#FFFFFF",
          align: "center",
          verticalAlign: "middle",
          letterSpacing: 1,
        }),
      ];

      const backElements: DesignElement[] = [
        makeShape("iwf-back-header", "Back Header Band", 0, 0, 153.01, 30, 1, {
          fill: "#172033",
        }),
        makeShape("iwf-back-amber", "Back Amber Stripe", 0, 30, 153.01, 3, 2, {
          fill: "#F59E0B",
        }),
        makeShape("iwf-back-logo-box", "Company Logo Placeholder", 10, 6, 18, 18, 3, {
          fill: "#F59E0B",
          cornerRadius: 3,
        }),
        makeText("iwf-back-logo-txt", "Company Logo Label", "NX", 10, 6, 18, 18, 4, {
          fontSize: 7,
          fontWeight: "bold",
          fill: "#172033",
          align: "center",
          verticalAlign: "middle",
        }),
        makeText("iwf-back-co", "Back Company Name", "NEXUS INDUSTRIES", 34, 9, 109, 12, 5, {
          fontSize: 7.5,
          fontWeight: "bold",
          fill: "#FFFFFF",
          letterSpacing: 0.6,
        }),
        makeText("iwf-back-lbl-id", "Back Emp ID Label", "Employee ID:", 12, 42, 50, 10, 6, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#475569",
        }),
        makeText("iwf-back-val-id", "Back Employee ID", "NX-0042", 64, 42, 76, 10, 7, {
          fontSize: 6.8,
          fontWeight: "bold",
          fill: "#172033",
        }),
        makeText("iwf-back-lbl-emg", "Emergency Label", "Emergency:", 12, 56, 50, 10, 8, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#475569",
        }),
        makeText(
          "iwf-back-val-emg",
          "Emergency Contact",
          "+91 98300 00042",
          64,
          56,
          76,
          10,
          9,
          {
            fontSize: 6.8,
            fontWeight: "bold",
            fill: "#172033",
          }
        ),
        makeText("iwf-back-lbl-addr", "Address Label", "Address:", 12, 70, 50, 10, 10, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#475569",
        }),
        makeText(
          "iwf-back-val-addr",
          "Company Address",
          "Plot 18, Sector IV Industrial Estate, Howrah 711101",
          64,
          70,
          77,
          26,
          11,
          {
            fontSize: 6,
            fill: "#1E293B",
          }
        ),
        makeText("iwf-back-lbl-val", "Validity Label", "Valid Until:", 12, 100, 50, 10, 12, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#475569",
        }),
        makeText("iwf-back-val-val", "Back Valid Until", "December 2027", 64, 100, 76, 10, 13, {
          fontSize: 6.8,
          fontWeight: "bold",
          fill: "#172033",
        }),
        makeShape("iwf-safety-box", "Safety Notice Box", 12, 118, 129, 54, 14, {
          fill: "#FEF3C7",
          stroke: "#F59E0B",
          strokeWidth: 0.8,
          cornerRadius: 4,
        }),
        makeText(
          "iwf-safety-title",
          "Safety Notice Title",
          "WORKPLACE SAFETY REMINDER",
          16,
          122,
          121,
          10,
          15,
          {
            fontSize: 6,
            fontWeight: "bold",
            fill: "#92400E",
          }
        ),
        makeText(
          "iwf-safety-text",
          "Safety Instructions",
          "Wear required PPE in designated plant zones. Report hazards immediately to site supervision. Display this identification card visibly while on premises.",
          16,
          133,
          121,
          35,
          16,
          {
            fontSize: 5.7,
            fill: "#172033",
            lineHeight: 1.3,
          }
        ),
        makeShape("iwf-sig-line", "Signature Line", 26, 198, 101, 0.8, 17, {
          fill: "#64748B",
        }),
        makeText(
          "iwf-sig-label",
          "Authorized Signature Placeholder",
          "Authorized Signature",
          26,
          201,
          101,
          10,
          18,
          {
            fontSize: 5.8,
            fontWeight: "600",
            fill: "#475569",
            align: "center",
          }
        ),
        makeShape("iwf-back-footer", "Back Footer Band", 0, 226, 153.01, 16.65, 19, {
          fill: "#172033",
        }),
        makeText(
          "iwf-back-footer-txt",
          "Return Instruction",
          "Property of Nexus Industries • Return if found",
          8,
          229,
          137,
          11,
          20,
          {
            fontSize: 5.5,
            fill: "#F8FAFC",
            align: "center",
            verticalAlign: "middle",
          }
        ),
      ];

      return {
        schemaVersion: "1.0.0",
        id: "tpl-id-industrial-workforce",
        category: "id-card",
        metadata: {
          title: "Industrial Workforce ID",
          description:
            "Portrait high-visibility industrial workforce ID card with safety reminder.",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        dimensions: getDefaultDimensionsForCategory("id-card"),
        orientation: "portrait",
        assets: {},
        pages: [
          {
            id: "page-front",
            name: "Front Side",
            background: { type: "solid", color: "#F8FAFC" },
            elements: frontElements,
          },
          {
            id: "page-back",
            name: "Back Side",
            background: { type: "solid", color: "#F8FAFC" },
            elements: backElements,
          },
        ],
      };
    },
  },

  // ============================================================================
  // 3. Professional Membership Card (Landscape: 242.65 x 153.01 pt)
  // ============================================================================
  {
    id: "id-professional-membership",
    category: "id-card",
    title: "Professional Membership Card",
    description:
      "Premium membership identity card for gyms, clubs, libraries and professional associations.",
    thumbnailUrl: "/thumbnails/id-professional-membership.png",
    tags: ["membership", "club", "gym", "library", "association"],
    createDocument: () => {
      const frontElements: DesignElement[] = [
        // Subtle Layered Geometric Accents (using solid colors + shapes for parity)
        makeShape("pmc-accent-panel", "Indigo Accent Panel", 150, 0, 92.65, 153.01, 1, {
          fill: "#312E81",
          opacity: 0.7,
        }),
        makeShape("pmc-accent-circle", "Geometric Accent Circle", 185, -18, 72, 72, 2, {
          shapeType: "circle",
          fill: "#E9C878",
          opacity: 0.14,
        }),
        makeShape("pmc-gold-top-line", "Top Gold Line", 12, 34, 218.65, 1.2, 3, {
          fill: "#E9C878",
        }),

        // Organization Logo + Title
        makeShape("pmc-logo-box", "Organization Logo", 12, 9, 20, 20, 4, {
          fill: "#312E81",
          stroke: "#E9C878",
          strokeWidth: 1.2,
          cornerRadius: 4,
        }),
        makeText("pmc-logo-text", "Organization Logo Label", "EM", 12, 9, 20, 20, 5, {
          fontSize: 7.5,
          fontWeight: "bold",
          fill: "#E9C878",
          align: "center",
          verticalAlign: "middle",
        }),
        makeText(
          "pmc-org-name",
          "Organization Name",
          "ELITE MEMBERS CLUB",
          38,
          8,
          192,
          12,
          6,
          {
            fontSize: 9,
            fontWeight: "bold",
            fill: "#FFFFFF",
            letterSpacing: 1,
            textTransform: "uppercase",
          }
        ),
        makeText(
          "pmc-subtitle",
          "Card Subtitle",
          "MEMBERSHIP CARD",
          38,
          20,
          192,
          9,
          7,
          {
            fontSize: 6,
            fontWeight: "600",
            fill: "#C4B5FD",
            letterSpacing: 1.3,
            textTransform: "uppercase",
          }
        ),

        // Photo Placeholder (Left)
        makeShape("pmc-photo-frame", "Photo Placeholder", 12, 42, 60, 74, 8, {
          fill: "#1E1B4B",
          stroke: "#E9C878",
          strokeWidth: 1.5,
          cornerRadius: 5,
        }),
        makeText("pmc-photo-hint", "Photo Label", "[ PHOTO ]", 12, 71, 60, 14, 9, {
          fontSize: 7,
          fontWeight: "600",
          fill: "#C4B5FD",
          align: "center",
          verticalAlign: "middle",
        }),

        // Member Details (Right)
        makeText("pmc-member-name", "Member Name", "Riya Sharma", 84, 43, 146, 15, 10, {
          fontSize: 11.5,
          fontWeight: "bold",
          fill: "#FFFFFF",
        }),
        makeText(
          "pmc-tier",
          "Membership Tier",
          "PREMIUM MEMBER",
          84,
          60,
          146,
          11,
          11,
          {
            fontSize: 7,
            fontWeight: "bold",
            fill: "#E9C878",
            letterSpacing: 1,
            textTransform: "uppercase",
          }
        ),
        makeText("pmc-lbl-num", "Membership No Label", "Member ID:", 84, 78, 52, 10, 12, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#C4B5FD",
        }),
        makeText(
          "pmc-val-num",
          "Membership Number",
          "MEM-000128",
          138,
          78,
          92,
          10,
          13,
          {
            fontSize: 6.8,
            fontWeight: "bold",
            fill: "#FFFFFF",
          }
        ),
        makeText("pmc-lbl-since", "Member Since Label", "Member Since:", 84, 93, 52, 10, 14, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#C4B5FD",
        }),
        makeText("pmc-val-since", "Member Since", "2026", 138, 93, 92, 10, 15, {
          fontSize: 6.8,
          fontWeight: "bold",
          fill: "#FFFFFF",
        }),
        makeText("pmc-lbl-valid", "Valid Until Label", "Valid Until:", 84, 108, 52, 10, 16, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#C4B5FD",
        }),
        makeText("pmc-val-valid", "Valid Until", "12/2027", 138, 108, 92, 10, 17, {
          fontSize: 6.8,
          fontWeight: "bold",
          fill: "#E9C878",
        }),

        // Thin Gold Footer
        makeShape("pmc-footer-gold", "Gold Footer Bar", 0, 144, 242.65, 9.01, 18, {
          fill: "#E9C878",
        }),
      ];

      const backElements: DesignElement[] = [
        makeShape("pmc-back-top-gold", "Back Gold Line", 0, 26, 242.65, 1.5, 1, {
          fill: "#E9C878",
        }),
        makeText(
          "pmc-back-org",
          "Back Organization Name",
          "ELITE MEMBERS CLUB",
          14,
          7,
          214,
          14,
          2,
          {
            fontSize: 8.5,
            fontWeight: "bold",
            fill: "#E9C878",
            letterSpacing: 1,
          }
        ),
        makeText("pmc-back-lbl-num", "Back Member ID Label", "Membership No:", 14, 34, 58, 10, 3, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#C4B5FD",
        }),
        makeText(
          "pmc-back-val-num",
          "Back Membership Number",
          "MEM-000128",
          74,
          34,
          154,
          10,
          4,
          {
            fontSize: 6.8,
            fontWeight: "bold",
            fill: "#FFFFFF",
          }
        ),
        makeText(
          "pmc-back-cond-lbl",
          "Conditions Label",
          "MEMBERSHIP TERMS:",
          14,
          49,
          214,
          9,
          5,
          {
            fontSize: 6,
            fontWeight: "bold",
            fill: "#E9C878",
          }
        ),
        makeText(
          "pmc-back-cond",
          "Membership Conditions",
          "This card is non-transferable and remains the property of Elite Members Club. Present upon entry to access member facilities.",
          14,
          60,
          214,
          24,
          6,
          {
            fontSize: 5.8,
            fill: "#E2E8F0",
            lineHeight: 1.3,
          }
        ),
        makeText(
          "pmc-back-contact",
          "Organization Contact",
          "Support: +91 98300 00128 • members@elitemembers.example",
          14,
          87,
          214,
          10,
          7,
          {
            fontSize: 5.8,
            fill: "#C4B5FD",
          }
        ),

        // Member Signature Placeholder
        makeShape("pmc-sig-box", "Signature Strip", 14, 103, 120, 18, 8, {
          fill: "#FFFFFF",
          cornerRadius: 2,
        }),
        makeText(
          "pmc-sig-lbl",
          "Member Signature Placeholder",
          "Member Signature",
          14,
          123,
          120,
          9,
          9,
          {
            fontSize: 5.5,
            fill: "#C4B5FD",
          }
        ),

        // Optional Editable Reference Code Placeholder (not a fake functional barcode)
        makeShape("pmc-ref-box", "Reference Placeholder Box", 148, 103, 80, 18, 10, {
          fill: "#312E81",
          stroke: "#E9C878",
          strokeWidth: 0.8,
          cornerRadius: 2,
        }),
        makeText(
          "pmc-ref-txt",
          "Reference Code Placeholder",
          "REF: MEM-000128",
          148,
          103,
          80,
          18,
          11,
          {
            fontSize: 6,
            fontWeight: "600",
            fill: "#E9C878",
            align: "center",
            verticalAlign: "middle",
          }
        ),

        // Return Instruction + Gold Footer
        makeText(
          "pmc-back-return",
          "Return Instruction",
          "If found, please return to Elite Members Club reception.",
          14,
          134,
          214,
          9,
          12,
          {
            fontSize: 5.5,
            fill: "#C4B5FD",
            align: "center",
          }
        ),
        makeShape("pmc-back-footer-gold", "Back Gold Footer Bar", 0, 146, 242.65, 7.01, 13, {
          fill: "#E9C878",
        }),
      ];

      return {
        schemaVersion: "1.0.0",
        id: "tpl-id-professional-membership",
        category: "id-card",
        metadata: {
          title: "Professional Membership Card",
          description:
            "Deep navy and gold horizontal membership card with member details and terms.",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        dimensions: getDefaultDimensionsForCategory("id-card"),
        orientation: "landscape",
        assets: {},
        pages: [
          {
            id: "page-front",
            name: "Front Side",
            background: { type: "solid", color: "#172554" },
            elements: frontElements,
          },
          {
            id: "page-back",
            name: "Back Side",
            background: { type: "solid", color: "#172554" },
            elements: backElements,
          },
        ],
      };
    },
  },

  // ============================================================================
  // 4. Visitor & Temporary Access Pass (Portrait: 153.01 x 242.65 pt)
  // ============================================================================
  {
    id: "id-visitor-temporary-pass",
    category: "id-card",
    title: "Visitor & Temporary Access Pass",
    description:
      "Modern temporary visitor identification pass with photograph, visit details and clear validity information.",
    thumbnailUrl: "/thumbnails/id-visitor-temporary-pass.png",
    tags: ["visitor", "temporary", "reception", "guest", "office"],
    createDocument: () => {
      const frontElements: DesignElement[] = [
        // Teal Header + Orange VISITOR Banner
        makeShape("vtp-header-bg", "Organization Header Band", 0, 0, 153.01, 28, 1, {
          fill: "#0E7490",
        }),
        makeText(
          "vtp-org-name",
          "Organization Name",
          "HORIZON BUSINESS",
          10,
          7,
          133,
          14,
          2,
          {
            fontSize: 8.5,
            fontWeight: "bold",
            fill: "#FFFFFF",
            align: "center",
            verticalAlign: "middle",
            letterSpacing: 0.9,
            textTransform: "uppercase",
          }
        ),
        makeShape("vtp-visitor-banner", "Visitor Banner", 0, 28, 153.01, 18, 3, {
          fill: "#EA580C",
        }),
        makeText(
          "vtp-visitor-label",
          "Visitor Banner Text",
          "VISITOR",
          10,
          30,
          133,
          14,
          4,
          {
            fontSize: 9.5,
            fontWeight: "bold",
            fill: "#FFFFFF",
            align: "center",
            verticalAlign: "middle",
            letterSpacing: 2.2,
          }
        ),

        // Centered Photo Placeholder
        makeShape("vtp-photo-frame", "Photo Placeholder", 45.5, 53, 62, 70, 5, {
          fill: "#ECFEFF",
          stroke: "#0E7490",
          strokeWidth: 1.4,
          cornerRadius: 4,
        }),
        makeText("vtp-photo-hint", "Photo Label", "[ PHOTO ]", 45.5, 81, 62, 14, 6, {
          fontSize: 7,
          fontWeight: "600",
          fill: "#0E7490",
          align: "center",
          verticalAlign: "middle",
        }),

        // Visitor Name & Pass Details
        makeText("vtp-visitor-name", "Visitor Name", "Rohan Mehta", 10, 129, 133, 15, 7, {
          fontSize: 11,
          fontWeight: "bold",
          fill: "#164E63",
          align: "center",
        }),
        makeShape("vtp-info-bg", "Details Panel", 10, 148, 133, 72, 8, {
          fill: "#ECFEFF",
          stroke: "#A5F3FC",
          strokeWidth: 0.8,
          cornerRadius: 4,
        }),
        makeText("vtp-lbl-pass", "Pass Number Label", "Pass No:", 15, 154, 46, 10, 9, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#0E7490",
        }),
        makeText("vtp-val-pass", "Pass Number", "VIS-0018", 63, 154, 75, 10, 10, {
          fontSize: 6.8,
          fontWeight: "bold",
          fill: "#164E63",
        }),
        makeText("vtp-lbl-visit", "Visiting Label", "Visiting:", 15, 169, 46, 10, 11, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#0E7490",
        }),
        makeText("vtp-val-visit", "Visiting Department", "Administration", 63, 169, 75, 10, 12, {
          fontSize: 6.8,
          fontWeight: "bold",
          fill: "#164E63",
        }),
        makeText("vtp-lbl-date", "Visit Date Label", "Visit Date:", 15, 184, 46, 10, 13, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#0E7490",
        }),
        makeText("vtp-val-date", "Visit Date", "21/12/2026", 63, 184, 75, 10, 14, {
          fontSize: 6.8,
          fontWeight: "bold",
          fill: "#164E63",
        }),
        makeText("vtp-lbl-valid", "Valid Until Label", "Valid Until:", 15, 199, 46, 10, 15, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#0E7490",
        }),
        makeText("vtp-val-valid", "Validity Time", "05:00 PM", 63, 199, 75, 10, 16, {
          fontSize: 6.8,
          fontWeight: "bold",
          fill: "#EA580C",
        }),

        // Temporary Pass Footer
        makeShape("vtp-footer-bg", "Footer Band", 0, 225, 153.01, 17.65, 17, {
          fill: "#0E7490",
        }),
        makeText(
          "vtp-footer-text",
          "Pass Footer",
          "Please Return After Visit",
          8,
          228,
          137,
          11,
          18,
          {
            fontSize: 6,
            fontWeight: "bold",
            fill: "#FFFFFF",
            align: "center",
            verticalAlign: "middle",
          }
        ),
      ];

      const backElements: DesignElement[] = [
        makeShape("vtp-back-header", "Back Header Band", 0, 0, 153.01, 26, 1, {
          fill: "#0E7490",
        }),
        makeShape("vtp-back-orange", "Back Accent Stripe", 0, 26, 153.01, 3, 2, {
          fill: "#EA580C",
        }),
        makeText(
          "vtp-back-org",
          "Back Organization Name",
          "HORIZON BUSINESS",
          10,
          6,
          133,
          14,
          3,
          {
            fontSize: 8,
            fontWeight: "bold",
            fill: "#FFFFFF",
            align: "center",
            verticalAlign: "middle",
            letterSpacing: 0.8,
          }
        ),
        makeText("vtp-back-lbl-host", "Host Label", "Host Name:", 12, 38, 48, 10, 4, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#0E7490",
        }),
        makeText("vtp-back-val-host", "Host Name", "S. Chatterjee", 62, 38, 78, 10, 5, {
          fontSize: 6.8,
          fontWeight: "bold",
          fill: "#164E63",
        }),
        makeText("vtp-back-lbl-rec", "Reception Label", "Reception:", 12, 53, 48, 10, 6, {
          fontSize: 6.5,
          fontWeight: "600",
          fill: "#0E7490",
        }),
        makeText(
          "vtp-back-val-rec",
          "Reception Contact",
          "+91 98300 00018",
          62,
          53,
          78,
          10,
          7,
          {
            fontSize: 6.8,
            fontWeight: "bold",
            fill: "#164E63",
          }
        ),
        makeShape("vtp-back-inst-box", "Instructions Box", 12, 72, 129, 82, 8, {
          fill: "#ECFEFF",
          stroke: "#0E7490",
          strokeWidth: 0.8,
          cornerRadius: 4,
        }),
        makeText(
          "vtp-back-inst-title",
          "Instructions Title",
          "VISITOR GUIDELINES",
          16,
          77,
          121,
          10,
          9,
          {
            fontSize: 6.2,
            fontWeight: "bold",
            fill: "#EA580C",
          }
        ),
        makeText(
          "vtp-back-inst-body",
          "Visitor Instructions",
          "1. Wear this temporary pass visibly at all times.\n2. Remain accompanied by your host in restricted areas.\n3. Return this pass to Reception before departing.",
          16,
          90,
          121,
          58,
          10,
          {
            fontSize: 5.8,
            fill: "#164E63",
            lineHeight: 1.35,
          }
        ),
        makeShape("vtp-back-sig-line", "Signature Line", 26, 198, 101, 0.8, 11, {
          fill: "#64748B",
        }),
        makeText(
          "vtp-back-sig-lbl",
          "Authorized Signature Placeholder",
          "Authorized Signature",
          26,
          201,
          101,
          10,
          12,
          {
            fontSize: 5.8,
            fontWeight: "600",
            fill: "#0E7490",
            align: "center",
          }
        ),
        makeShape("vtp-back-footer", "Back Footer Band", 0, 225, 153.01, 17.65, 13, {
          fill: "#0E7490",
        }),
        makeText(
          "vtp-back-return",
          "Pass Return Instruction",
          "Temporary Visitor Pass • Return at Reception Desk",
          8,
          228,
          137,
          11,
          14,
          {
            fontSize: 5.5,
            fill: "#FFFFFF",
            align: "center",
            verticalAlign: "middle",
          }
        ),
      ];

      return {
        schemaVersion: "1.0.0",
        id: "tpl-id-visitor-temporary-pass",
        category: "id-card",
        metadata: {
          title: "Visitor & Temporary Access Pass",
          description:
            "Portrait temporary visitor identification pass with host and return instructions.",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        dimensions: getDefaultDimensionsForCategory("id-card"),
        orientation: "portrait",
        assets: {},
        pages: [
          {
            id: "page-front",
            name: "Front Side",
            background: { type: "solid", color: "#FFFFFF" },
            elements: frontElements,
          },
          {
            id: "page-back",
            name: "Back Side",
            background: { type: "solid", color: "#FFFFFF" },
            elements: backElements,
          },
        ],
      };
    },
  },
];
