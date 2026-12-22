/**
 * Design Studio — Wedding Template Builder Helpers
 *
 * Shared factories for constructing 5×7 portrait canonical wedding templates
 * (360 × 504 PostScript points) with automatic Phase 3 adaptive layout support.
 */

import { getDefaultDimensionsForCategory } from "../../../constants/design-dimensions.ts";
import type {
  DesignAsset,
  DesignDocument,
  DesignElement,
  DesignPage,
  DesignTemplateDefinition,
  PageBackgroundConfig,
  PageBorderConfig,
  ShapeDesignElement,
  TextDesignElement,
  WeddingSubCategory,
} from "../../../types/design-studio.ts";
import { applyPageBorderToDocument } from "../page-borders.ts";
import { adaptWeddingTemplateDocument } from "../wedding-layout-adapter.ts";

export interface WeddingTextSpec {
  id: string;
  name: string;
  text: string;
  fontFamily: string;
  fontSize: number;
  fontWeight?: TextDesignElement["fontWeight"];
  fontStyle?: TextDesignElement["fontStyle"];
  fill: string;
  align?: TextDesignElement["align"];
  lineHeight?: number;
  letterSpacing?: number;
  textTransform?: TextDesignElement["textTransform"];
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  opacity?: number;
}

export function makeWeddingText(spec: WeddingTextSpec): TextDesignElement {
  return {
    id: spec.id,
    name: spec.name,
    type: "text",
    text: spec.text,
    fontFamily: spec.fontFamily,
    fontSize: spec.fontSize,
    fontWeight: spec.fontWeight ?? "normal",
    fontStyle: spec.fontStyle ?? "normal",
    fill: spec.fill,
    align: spec.align ?? "center",
    verticalAlign: "top",
    lineHeight: spec.lineHeight ?? 1.35,
    letterSpacing: spec.letterSpacing ?? 0.5,
    textDecoration: "none",
    textTransform: spec.textTransform ?? "none",
    opacity: spec.opacity ?? 1,
    locked: false,
    visible: true,
    zIndex: spec.zIndex,
    transform: {
      x: spec.x,
      y: spec.y,
      width: spec.width,
      height: spec.height,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
    },
  };
}

export function makeWeddingFrame(
  id: string,
  name: string,
  inset: number,
  stroke: string,
  strokeWidth: number,
  zIndex: number,
  opts?: {
    cornerRadius?: number;
    opacity?: number;
    strokeDashArray?: number[];
    fill?: string;
  }
): ShapeDesignElement {
  return {
    id,
    name,
    type: "shape",
    shapeType: "rect",
    fill: opts?.fill ?? "transparent",
    stroke,
    strokeWidth,
    strokeDashArray: opts?.strokeDashArray,
    cornerRadius: opts?.cornerRadius,
    opacity: opts?.opacity ?? 1,
    locked: false,
    visible: true,
    zIndex,
    decorationRole: "page-border",
    decorationZone: "border",
    elementSource: "template",
    transform: {
      x: inset,
      y: inset,
      width: 360 - inset * 2,
      height: 504 - inset * 2,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
    },
  };
}

export function makeWeddingDivider(
  id: string,
  x: number,
  y: number,
  width: number,
  stroke: string,
  zIndex: number,
  strokeWidth: number = 1,
  opacity: number = 0.85
): ShapeDesignElement {
  return {
    id,
    name: "Decorative Divider",
    type: "shape",
    shapeType: "line",
    fill: "transparent",
    stroke,
    strokeWidth,
    opacity,
    locked: false,
    visible: true,
    zIndex,
    decorationRole: "divider",
    decorationZone: "divider",
    elementSource: "template",
    transform: {
      x,
      y,
      width,
      height: 2,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
    },
  };
}

export interface WeddingTemplateConfig {
  id: string;
  title: string;
  description: string;
  subCategory: WeddingSubCategory;
  tags: string[];
  background: PageBackgroundConfig;
  borderConfig?: PageBorderConfig;
  buildElements: (assets: Record<string, DesignAsset>) => DesignElement[];
}

export function defineWeddingTemplate(
  config: WeddingTemplateConfig
): DesignTemplateDefinition {
  const createDocument = (): DesignDocument => {
    const assets: Record<string, DesignAsset> = {};
    const elements = config.buildElements(assets);
    const now = new Date().toISOString();

    const basePage: DesignPage = {
      id: "page-front",
      name: "Main Invitation",
      background: config.background,
      elements,
      borderConfig: config.borderConfig,
    };

    let doc: DesignDocument = {
      schemaVersion: "1.0.0",
      id: `tpl-${config.id}`,
      category: "wedding-card",
      metadata: {
        title: config.title,
        description: config.description,
        tags: config.tags,
        createdAt: now,
        updatedAt: now,
      },
      dimensions: getDefaultDimensionsForCategory("wedding-card"),
      orientation: "portrait",
      assets,
      pages: [basePage],
    };

    if (config.borderConfig) {
      doc = applyPageBorderToDocument(doc, basePage.id, config.borderConfig);
    }

    return doc;
  };

  return {
    id: config.id,
    category: "wedding-card",
    subCategory: config.subCategory,
    title: config.title,
    description: config.description,
    thumbnailUrl: `/thumbnails/${config.id}.png`,
    tags: config.tags,
    createDocument,
    createAdaptiveDocument: (options) =>
      adaptWeddingTemplateDocument(createDocument(), options),
  };
}
