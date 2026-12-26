/**
 * Design Studio — Engine-Independent Core Schema & Types
 *
 * Implements the pure, renderer-agnostic data contracts for template documents,
 * pages, layers, and editable canvas objects across:
 * - Visiting Cards
 * - Wedding Cards
 * - School / College Project Covers
 * - ID Cards
 *
 * INVARIANT:
 * This schema is 100% independent of Konva, HTML Canvas, or DOM references.
 * It is fully serializable as JSON, deterministic, and immutable-friendly.
 */

import type { LanguageId } from "../lib/question-paper-maker/types/language.ts";

/** Supported Design Studio product categories */
export type DesignCategory =
  | "visiting-card"
  | "wedding-card"
  | "project-cover"
  | "id-card"
  | "letterhead";

/** Wedding template subcategory identifiers */
export type WeddingSubCategory =
  | "hindu-traditional"
  | "muslim-nikah"
  | "bengali-traditional"
  | "floral-botanical"
  | "royal-luxury"
  | "modern-minimalist";

/** Supported element types on the design canvas */
export type DesignElementType = "text" | "image" | "shape";

/** Page orientation */
export type DesignOrientation = "portrait" | "landscape";

/** Supported shape geometries */
export type ShapeGeometry =
  | "rect"
  | "circle"
  | "ellipse"
  | "line"
  | "divider"
  | "star"
  | "triangle";

/** Supported text alignments */
export type TextHorizontalAlign = "left" | "center" | "right" | "justify";
export type TextVerticalAlign = "top" | "middle" | "bottom";
export type TextDecoration = "none" | "underline" | "line-through";
export type TextTransform = "none" | "uppercase" | "lowercase" | "capitalize";

/**
 * 2D Affine Transform in logical points (1 pt = 1/72 inch).
 * Keeps spatial geometry independent of screen pixel ratios or target print DPI.
 */
export interface ElementTransform {
  /** Horizontal position in logical canvas points from page origin (top-left) */
  x: number;
  /** Vertical position in logical canvas points from page origin (top-left) */
  y: number;
  /** Bounding box width in logical canvas points */
  width: number;
  /** Bounding box height in logical canvas points */
  height: number;
  /** Rotation angle in clockwise degrees (0 - 360) */
  rotation: number;
  /** Horizontal scale multiplier (default 1.0) */
  scaleX: number;
  /** Vertical scale multiplier (default 1.0) */
  scaleY: number;
}

/** Semantic role for managed page decorations */
export type DecorationRole =
  | "page-border"
  | "corner-ornament"
  | "divider"
  | "vector-element";

/** Semantic color roles for the Global Theme System */
export type ThemeRole =
  | "primary"
  | "secondary"
  | "accent"
  | "headingText"
  | "bodyText"
  | "border"
  | "decoration"
  | "background";

export interface DesignThemeColors {
  primary: string;
  secondary: string;
  accent: string;
  headingText: string;
  bodyText: string;
  border: string;
  decoration: string;
  background: string;
}

export interface DesignThemePreset {
  id: string;
  name: string;
  colors: DesignThemeColors;
}

export interface SmartFieldDefinition {
  key: string;
  label: string;
  type: "text" | "multiline" | "image";
  group: "institution" | "project" | "student" | "submission" | "general";
  required?: boolean;
  optional?: boolean;
  defaultValue?: string;
  elementIds: string[];
  minFontSize?: number;
  maxFontSize?: number;
}

/** Common properties shared by every canvas element */
export interface BaseDesignElement {
  /** Unique element identifier (UUID or timestamp-hash) */
  id: string;
  /** Human-readable layer name (e.g. "Company Name", "Profile Photo", "Accent Stripe") */
  name: string;
  /** Type discriminator */
  type: DesignElementType;
  /** Spatial positioning and bounding box */
  transform: ElementTransform;
  /** Element opacity (0.0 to 1.0) */
  opacity: number;
  /** User interaction lock (prevents accidental movement/deletion) */
  locked: boolean;
  /** Layer visibility toggle */
  visible: boolean;
  /** Layer stacking index (higher zIndex renders on top) */
  zIndex: number;
  /** Optional group ID for linked corner decorations or grouped elements */
  groupId?: string;
  /** Optional semantic decoration role */
  decorationRole?: DecorationRole;
  /** Optional stable semantic field key for Quick Edit & template switching */
  smartFieldKey?: string;
  /** Optional semantic theme color role for fill/text color */
  themeRole?: ThemeRole;
  /** Optional semantic theme color role for shape stroke / image border */
  themeStrokeRole?: ThemeRole;
  /** If true, user manually customized color and decoupled from theme updates */
  themeLocked?: boolean;
  /** Optional ownership source to distinguish template-placed vs user-added elements */
  elementSource?: "template" | "user";
  /** Optional modification flag when a user edits a template-placed element */
  userModified?: boolean;
  /** Optional decorative placement zone for safe theme switching */
  decorationZone?:
    | "border"
    | "corner"
    | "header-motif"
    | "header"
    | "footer-motif"
    | "footer"
    | "divider";
}

/** Semantic role for template text fields to enable safe Design Language switching */
export type TemplateTextRole =
  | "institutionName"
  | "academicSession"
  | "projectHeading"
  | "practicalHeading"
  | "subjectLine"
  | "topicLine"
  | "studentName"
  | "classLine"
  | "sectionLine"
  | "rollNumber"
  | "registrationNumber"
  | "submittedTo"
  | "teacherSignature"
  | "studentPhotoLabel"
  | "schoolLogoLabel";

/** Supported curved & decorative text effect presets */
export type TextEffectType =
  | "none"
  | "arch-up"
  | "arch-down"
  | "circular"
  | "wave"
  | "diagonal";

/** Configuration for curved & path-based text effects */
export interface TextEffectConfig {
  type: TextEffectType;
  /** Curvature strength (-100 to 100; 0 = straight) */
  curvature?: number;
  /** Curve direction */
  direction?: "up" | "down";
  /** Radius in logical points (circular / arch) */
  radius?: number;
  /** Arc span angle in degrees (30 to 360) */
  arcAngle?: number;
  /** Wave cycles count (for wave effect) */
  waveCycles?: number;
  /** Diagonal angle in degrees (-45 to 45) */
  diagonalAngle?: number;
}

/** Text outline / stroke styling */
export interface TextOutlineStyle {
  enabled: boolean;
  color: string;
  thickness: number;
}

/** Text drop shadow styling */
export interface TextShadowStyle {
  enabled: boolean;
  color: string;
  offsetX: number;
  offsetY: number;
  blur: number;
  opacity: number;
}

/** Text background highlight box styling */
export interface TextHighlightStyle {
  enabled: boolean;
  color: string;
  padding: number;
  cornerRadius: number;
  opacity: number;
}

/** Linear gradient text fill styling */
export interface TextGradientStyle {
  enabled: boolean;
  startColor: string;
  endColor: string;
  angle: number;
}

/** Rich typography element */
export interface TextDesignElement extends BaseDesignElement {
  type: "text";
  /** Text content (may include line breaks) */
  text: string;
  /** Font family name (e.g. "Inter", "Poppins", "Playfair Display", "Merriweather") */
  fontFamily: string;
  /** Font size in logical points */
  fontSize: number;
  /** CSS-compatible font weight */
  fontWeight: "normal" | "bold" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
  /** Font style */
  fontStyle: "normal" | "italic";
  /** Primary text color in Hex (#RRGGBB) or RGBA string */
  fill: string;
  /** Horizontal alignment */
  align: TextHorizontalAlign;
  /** Vertical alignment */
  verticalAlign: TextVerticalAlign;
  /** Line height multiplier (e.g. 1.2, 1.4) */
  lineHeight: number;
  /** Letter spacing tracking in points */
  letterSpacing: number;
  /** Text decoration */
  textDecoration: TextDecoration;
  /** Case transformation */
  textTransform: TextTransform;
  /** Optional text direction for RTL/LTR scripts */
  direction?: "ltr" | "rtl" | "auto";
  /** Optional semantic template role for safe Design Language switching */
  templateRole?: TemplateTextRole;
  /** Optional curved / path text effect */
  textEffect?: TextEffectConfig;
  /** Optional text outline styling */
  textOutline?: TextOutlineStyle;
  /** Optional text shadow styling */
  textShadow?: TextShadowStyle;
  /** Optional text background highlight styling */
  textHighlight?: TextHighlightStyle;
  /** Optional text gradient fill styling */
  textGradient?: TextGradientStyle;
}

/** Crop rectangle within an image source */
export interface ImageCropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Supported non-destructive image mask shapes */
export type ImageShapeType =
  | "rectangle"
  | "rounded-rectangle"
  | "square"
  | "circle"
  | "oval"
  | "triangle"
  | "diamond"
  | "hexagon"
  | "pentagon"
  | "shield"
  | "arch"
  | "heart"
  | "star";

/** Optional drop shadow for image frames */
export interface ImageShadowStyle {
  enabled: boolean;
  color: string;
  offsetX: number;
  offsetY: number;
  blur: number;
  opacity: number;
}

/** Bitmap or vector image element referencing an asset */
export interface ImageDesignElement extends BaseDesignElement {
  type: "image";
  /** ID of the asset stored in the document asset registry */
  assetId: string;
  /** Image fitting strategy inside the element bounding box */
  fit: "contain" | "cover" | "fill";
  /** Non-destructive mask shape (defaults to "rectangle") */
  imageShape?: ImageShapeType;
  /** Optional corner rounding radius in points */
  borderRadius?: number;
  /** Optional border stroke color (Hex or RGBA) */
  borderColor?: string;
  /** Optional border stroke width in points (0 = disabled) */
  borderWidth?: number;
  /** Optional border opacity (0.0 to 1.0, default 1.0) */
  borderOpacity?: number;
  /** Optional drop shadow styling */
  imageShadow?: ImageShadowStyle;
  /** Optional aspect ratio lock for resizing */
  lockAspectRatio?: boolean;
  /** Internal image zoom percentage inside the mask (100 - 300, default 100) */
  imageZoom?: number;
  /** Internal horizontal image offset percentage (-100 to 100, default 0) */
  imageOffsetX?: number;
  /** Internal vertical image offset percentage (-100 to 100, default 0) */
  imageOffsetY?: number;
  /** Optional non-destructive sub-rectangle cropping */
  cropRect?: ImageCropRect;
  /** Optional tint color overlay */
  tintColor?: string;
  /** Optional horizontal flip */
  flipX?: boolean;
  /** Optional vertical flip */
  flipY?: boolean;
  /** True when the frame still holds an unreplaced placeholder graphic */
  isPlaceholder?: boolean;
  /** If true, keeps blank placeholder frame visible in final exports */
  keepBlankFrameInExport?: boolean;
  /** Semantic role hint for templates */
  placeholderRole?: "avatar" | "logo" | "cover-art" | "qr-code" | "watermark";
}

/** Vector geometric shape element */
export interface ShapeDesignElement extends BaseDesignElement {
  type: "shape";
  /** Geometric primitive */
  shapeType: ShapeGeometry;
  /** Fill color in Hex (#RRGGBB, "transparent") or RGBA */
  fill: string;
  /** Outline stroke color in Hex or RGBA */
  stroke: string;
  /** Stroke thickness in points (0 for no stroke) */
  strokeWidth: number;
  /** Optional dashed stroke pattern [dashLength, spaceLength] */
  strokeDashArray?: number[];
  /** Corner radius for rectangles */
  cornerRadius?: number;
}

/** Discriminated union of all design elements */
export type DesignElement =
  | TextDesignElement
  | ImageDesignElement
  | ShapeDesignElement;

/** Linear gradient definition for page backdrops or shapes */
export interface LinearGradientConfig {
  angleDegrees: number; // 0 to 360
  colorStops: Array<{ offset: number; color: string }>; // offset: 0 to 1
}

/** Page background specification */
export interface PageBackgroundConfig {
  /** Background type */
  type: "solid" | "gradient" | "image" | "transparent";
  /** Solid background color (Hex or RGBA) */
  color: string;
  /** Gradient settings (when type is "gradient") */
  gradient?: LinearGradientConfig;
  /** Asset ID of background picture (when type is "image") */
  assetId?: string;
  /** Background image opacity (0.0 to 1.0) */
  opacity?: number;
}

/** Smart Page Border preset identifiers */
export type PageBorderPresetId =
  | "single"
  | "double"
  | "triple"
  | "rounded"
  | "dashed"
  | "dotted"
  | "corner-only"
  | "top-bottom"
  | "royal"
  | "floral"
  | "geometric"
  | "minimal";

/** Serializable page border configuration (physical millimeter units) */
export interface PageBorderConfig {
  presetId: PageBorderPresetId;
  primaryColor: string;
  secondaryColor: string;
  thicknessMm: number;
  opacity: number;
  cornerRadiusMm: number;
  innerSpacingMm: number;
  uniformInset: boolean;
  insetTopMm: number;
  insetRightMm: number;
  insetBottomMm: number;
  insetLeftMm: number;
  showTop: boolean;
  showRight: boolean;
  showBottom: boolean;
  showLeft: boolean;
  cornerSizeMm: number;
  locked?: boolean;
}

/** An individual page / side in a multi-page document */
export interface DesignPage {
  /** Unique page identifier */
  id: string;
  /** Human-readable page title (e.g. "Front Side", "Back Side", "Cover Page") */
  name: string;
  /** Page background styling */
  background: PageBackgroundConfig;
  /** Canvas elements contained on this page */
  elements: DesignElement[];
  /** Optional smart page border configuration */
  borderConfig?: PageBorderConfig;
  /** True when user manually customized the page background */
  backgroundCustomized?: boolean;
  /** True when user manually customized the page border */
  borderCustomized?: boolean;
}

/** Physical print and paper dimensions */
export interface PhysicalDimensions {
  /** Real-world width in millimeters */
  widthMm: number;
  /** Real-world height in millimeters */
  heightMm: number;
  /** Printing cutting bleed margin in millimeters (typically 2-3 mm) */
  bleedMm: number;
  /** Interior safe zone margin for non-bleeding text/content in millimeters */
  safeMarginMm: number;
  /** Target resolution for raster master exports (typically 300 or 600 DPI) */
  targetDpi: number;
}

/** In-memory asset entry stored in the document */
export interface DesignAsset {
  /** Unique asset identifier */
  id: string;
  /** Original file name or descriptive label */
  name: string;
  /** Asset kind */
  type: "image" | "svg";
  /** Standard MIME type (e.g. "image/png", "image/jpeg", "image/svg+xml") */
  mimeType: string;
  /** Ephemeral Object URL (in client memory) or base64 data URL */
  url: string;
  /** Intrinsic pixel width */
  width: number;
  /** Intrinsic pixel height */
  height: number;
  /** File size in bytes */
  sizeBytes?: number;
}

/** Document metadata */
export interface DesignMetadata {
  /** Human-readable template or project title */
  title: string;
  /** Optional author / creator credit */
  author?: string;
  /** Description or design notes */
  description?: string;
  /** Optional tags for filtering */
  tags?: string[];
  /** Identifier of the template from which this document was instantiated */
  templateId?: string;
  /** Active Design Language for template labels & sample content */
  designLanguage?: LanguageId;
  /** Active Typing Language preference for text editing */
  typingLanguage?: LanguageId;
  /** Active Global Theme ID */
  themeId?: string;
  /** Active Wedding Decorative Theme ID */
  weddingThemeId?: string;
  /** Custom theme color overrides per role */
  customThemeColors?: Partial<DesignThemeColors>;
  /** Reversible Ink Saver Mode flag */
  inkSaverMode?: boolean;
  /** Snapshot of original colors before Ink Saver Mode */
  inkSaverSnapshot?: {
    pageBackgrounds: Record<string, PageBackgroundConfig>;
    elements: Record<string, { fill?: string; stroke?: string; opacity?: number }>;
  };
  /** Hide empty optional fields in Quick Edit & export */
  hideEmptyFields?: boolean;
  /** Semantic smart-field definitions for Quick Edit */
  smartFields?: SmartFieldDefinition[];
  /** Preserved field values across template switches */
  preservedFieldValues?: Record<string, string>;
  /** Preserved uploaded photo/logo assets across template switches */
  preservedImageAssets?: Record<
    string,
    { asset: DesignAsset; fit: "contain" | "cover" | "fill" }
  >;
  /** ISO timestamp of creation */
  createdAt: string;
  /** ISO timestamp of last modification */
  updatedAt: string;
}

/**
 * Root Design Document Specification.
 * Represents an entire self-contained, serializable design project.
 */
export interface DesignDocument {
  /** Semantic schema version */
  schemaVersion: "1.0.0";
  /** Unique project identifier */
  id: string;
  /** Design category classification */
  category: DesignCategory;
  /** Descriptive metadata */
  metadata: DesignMetadata;
  /** Physical real-world dimensions and print specifications */
  dimensions: PhysicalDimensions;
  /** Page orientation */
  orientation: DesignOrientation;
  /** Sequence of pages (e.g. Front & Back for cards; single cover page for projects) */
  pages: DesignPage[];
  /** Document asset dictionary indexed by asset ID */
  assets: Record<string, DesignAsset>;
}

/** Options passed when instantiating a template with custom page setup */
export interface TemplateInstantiationOptions {
  dimensions?: PhysicalDimensions;
  orientation?: DesignOrientation;
  pageCount?: 1 | 2;
}

/** Template definition structure used by template galleries */
export interface DesignTemplateDefinition {
  /** Unique template identifier */
  id: string;
  /** Category */
  category: DesignCategory;
  /** Optional subcategory identifier (used for wedding template filtering) */
  subCategory?: WeddingSubCategory;
  /** Display title */
  title: string;
  /** Short summary */
  description: string;
  /** Thumbnail preview path or URL */
  thumbnailUrl: string;
  /** Tags for discovery */
  tags: string[];
  /** Factory function or static document model for instantiation */
  createDocument: () => DesignDocument;
  /** Optional adaptive factory for templates that support arbitrary page sizes/orientations */
  createAdaptiveDocument?: (options: TemplateInstantiationOptions) => DesignDocument;
}
