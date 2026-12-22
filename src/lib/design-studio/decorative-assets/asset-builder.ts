import type { VectorCategoryId } from "../vector-library.ts";
import type {
  FrameAdaptabilityMode,
  WeddingDecorativeCatalogEntry,
  WeddingDecorativeCategoryId,
} from "./types.ts";

export interface MakeDecorativeAssetParams {
  id: string;
  name: string;
  decorativeCategory: WeddingDecorativeCategoryId;
  alsoInCategories?: WeddingDecorativeCategoryId[];
  vectorCategory?: VectorCategoryId;
  tags: string[];
  defaultPrimary: string;
  defaultSecondary: string;
  width: number;
  height: number;
  body: string;
  frameAdaptability?: FrameAdaptabilityMode;
}

export function makeDecorativeEntry(
  params: MakeDecorativeAssetParams
): WeddingDecorativeCatalogEntry {
  return {
    definition: {
      id: params.id,
      name: params.name,
      category: params.vectorCategory ?? "wedding-traditional",
      tags: params.tags,
      defaultPrimary: params.defaultPrimary,
      defaultSecondary: params.defaultSecondary,
      width: params.width,
      height: params.height,
      body: params.body,
    },
    decorativeCategory: params.decorativeCategory,
    alsoInCategories: params.alsoInCategories,
    parentCollection: "wedding-traditional-elements",
    frameAdaptability: params.frameAdaptability,
    provenance: {
      assetId: params.id,
      origin: "original-project-svg",
      creationMethod: "Hand-authored parametric SVG vector composition",
      licenseStatus: "project-original-unrestricted",
      attributionRequired: false,
      redistributionVerified: true,
    },
  };
}
