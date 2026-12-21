/**
 * Design Studio — Global Theme System & Reversible Ink Saver Mode
 *
 * Updates only elements explicitly linked via `themeRole` / `themeStrokeRole`
 * (and not `themeLocked`), never recoloring uploaded photos or logos.
 */

import type {
  DesignDocument,
  DesignThemeColors,
  DesignThemePreset,
  ImageDesignElement,
  PageBackgroundConfig,
  ShapeDesignElement,
  TextDesignElement,
} from "../../types/design-studio.ts";

export const DESIGN_THEME_PRESETS: readonly DesignThemePreset[] = [
  {
    id: "academic-blue",
    name: "Academic Blue",
    colors: {
      primary: "#1e3a8a",
      secondary: "#1d4ed8",
      accent: "#eff6ff",
      headingText: "#1e3a8a",
      bodyText: "#0f172a",
      border: "#1e3a8a",
      decoration: "#60a5fa",
      background: "#ffffff",
    },
  },
  {
    id: "royal-purple",
    name: "Royal Purple",
    colors: {
      primary: "#5b21b6",
      secondary: "#7c3aed",
      accent: "#f5f3ff",
      headingText: "#5b21b6",
      bodyText: "#0f172a",
      border: "#7c3aed",
      decoration: "#c4b5fd",
      background: "#ffffff",
    },
  },
  {
    id: "floral-pink",
    name: "Floral Pink",
    colors: {
      primary: "#9d174d",
      secondary: "#db2777",
      accent: "#fdf2f8",
      headingText: "#9d174d",
      bodyText: "#0f172a",
      border: "#db2777",
      decoration: "#f9a8d4",
      background: "#ffffff",
    },
  },
  {
    id: "nature-green",
    name: "Nature Green",
    colors: {
      primary: "#14532d",
      secondary: "#15803d",
      accent: "#dcfce7",
      headingText: "#14532d",
      bodyText: "#0f172a",
      border: "#15803d",
      decoration: "#86efac",
      background: "#ffffff",
    },
  },
  {
    id: "royal-gold",
    name: "Royal Gold",
    colors: {
      primary: "#78350f",
      secondary: "#b45309",
      accent: "#fef3c7",
      headingText: "#78350f",
      bodyText: "#0f172a",
      border: "#b45309",
      decoration: "#f59e0b",
      background: "#ffffff",
    },
  },
  {
    id: "monochrome",
    name: "Monochrome",
    colors: {
      primary: "#111827",
      secondary: "#374151",
      accent: "#f9fafb",
      headingText: "#111827",
      bodyText: "#1f2937",
      border: "#111827",
      decoration: "#6b7280",
      background: "#ffffff",
    },
  },
  {
    id: "traditional-red",
    name: "Traditional Red",
    colors: {
      primary: "#991b1b",
      secondary: "#b91c1c",
      accent: "#fff7ed",
      headingText: "#991b1b",
      bodyText: "#0f172a",
      border: "#b91c1c",
      decoration: "#ea580c",
      background: "#ffffff",
    },
  },
  {
    id: "modern-teal",
    name: "Modern Teal",
    colors: {
      primary: "#115e59",
      secondary: "#0f766e",
      accent: "#f0fdfa",
      headingText: "#115e59",
      bodyText: "#0f172a",
      border: "#0f766e",
      decoration: "#2dd4bf",
      background: "#ffffff",
    },
  },
  {
    id: "pastel-lavender",
    name: "Pastel Lavender",
    colors: {
      primary: "#4338ca",
      secondary: "#6366f1",
      accent: "#eef2ff",
      headingText: "#312e81",
      bodyText: "#1e293b",
      border: "#6366f1",
      decoration: "#a5b4fc",
      background: "#ffffff",
    },
  },
] as const;

export function getThemePresetById(themeId?: string): DesignThemePreset {
  return (
    DESIGN_THEME_PRESETS.find((t) => t.id === themeId) || DESIGN_THEME_PRESETS[0]
  );
}

export function getEffectiveThemeColors(doc: DesignDocument): DesignThemeColors {
  const base = getThemePresetById(doc.metadata.themeId).colors;
  return {
    ...base,
    ...(doc.metadata.customThemeColors || {}),
  };
}

/**
 * Applies a theme preset and/or custom color role overrides to all theme-linked
 * elements (`themeRole` / `themeStrokeRole` and `!themeLocked`).
 * Never recolors uploaded photos or logos.
 */
export function applyThemeToDocument(
  doc: DesignDocument,
  themeId: string,
  customOverrides?: Partial<DesignThemeColors>
): DesignDocument {
  const preset = getThemePresetById(themeId);
  const colors: DesignThemeColors = {
    ...preset.colors,
    ...(customOverrides !== undefined
      ? customOverrides
      : doc.metadata.customThemeColors || {}),
  };

  const nextPages = doc.pages.map((page) => {
    const nextBg: PageBackgroundConfig =
      page.background.type === "solid"
        ? { ...page.background, color: colors.background }
        : page.background;

    const nextElements = page.elements.map((el) => {
      if (el.themeLocked) return el;

      if (el.type === "text") {
        const textEl = el as TextDesignElement;
        if (!textEl.themeRole && !textEl.themeStrokeRole) return el;
        return {
          ...textEl,
          fill: textEl.themeRole ? colors[textEl.themeRole] : textEl.fill,
          textOutline:
            textEl.textOutline?.enabled && textEl.themeStrokeRole
              ? { ...textEl.textOutline, color: colors[textEl.themeStrokeRole] }
              : textEl.textOutline,
          textGradient:
            textEl.textGradient?.enabled && textEl.themeRole
              ? {
                  ...textEl.textGradient,
                  startColor: colors[textEl.themeRole],
                  endColor: colors[textEl.themeStrokeRole || "secondary"],
                }
              : textEl.textGradient,
        };
      }

      if (el.type === "shape") {
        const shapeEl = el as ShapeDesignElement;
        if (!shapeEl.themeRole && !shapeEl.themeStrokeRole) return el;
        return {
          ...shapeEl,
          fill:
            shapeEl.themeRole && shapeEl.fill !== "transparent"
              ? colors[shapeEl.themeRole]
              : shapeEl.fill,
          stroke:
            shapeEl.themeStrokeRole && shapeEl.stroke !== "transparent"
              ? colors[shapeEl.themeStrokeRole]
              : shapeEl.stroke,
        };
      }

      if (el.type === "image") {
        // Never recolor uploaded photos/logos; only update frame border if themeStrokeRole is set
        const imgEl = el as ImageDesignElement;
        if (!imgEl.themeStrokeRole) return el;
        return {
          ...imgEl,
          borderColor: colors[imgEl.themeStrokeRole],
        };
      }

      return el;
    });

    return {
      ...page,
      background: nextBg,
      borderConfig: page.borderConfig
        ? {
            ...page.borderConfig,
            primaryColor: colors.border,
            secondaryColor: colors.decoration,
          }
        : undefined,
      elements: nextElements,
    };
  });

  return {
    ...doc,
    metadata: {
      ...doc.metadata,
      themeId: preset.id,
      customThemeColors: customOverrides,
      updatedAt: new Date().toISOString(),
    },
    pages: nextPages,
  };
}

/**
 * Toggles reversible Ink Saver Mode:
 * - Replaces heavy backgrounds with white
 * - Reduces large decorative shape fills while keeping essential borders & dark readable text
 * - Preserves uploaded photos and logos untouched
 * - Restores exact original appearance when disabled
 */
export function toggleInkSaverMode(
  doc: DesignDocument,
  enabled: boolean
): DesignDocument {
  const currentlyEnabled = Boolean(doc.metadata.inkSaverMode);
  if (currentlyEnabled === enabled) return doc;

  if (enabled) {
    const pageBackgrounds: Record<string, PageBackgroundConfig> = {};
    const elements: Record<string, { fill?: string; stroke?: string; opacity?: number }> = {};

    const nextPages = doc.pages.map((page) => {
      pageBackgrounds[page.id] = { ...page.background };
      const nextBg: PageBackgroundConfig = {
        type: "solid",
        color: "#ffffff",
      };

      const nextElements = page.elements.map((el) => {
        if (el.type === "shape") {
          const shape = el as ShapeDesignElement;
          elements[el.id] = {
            fill: shape.fill,
            stroke: shape.stroke,
            opacity: shape.opacity,
          };
          const isLargeFill =
            shape.fill !== "transparent" &&
            shape.transform.width * shape.transform.height > 4000;
          return {
            ...shape,
            fill: isLargeFill ? "transparent" : shape.fill,
            stroke:
              isLargeFill && shape.stroke === "transparent"
                ? "#374151"
                : shape.stroke,
            strokeWidth:
              isLargeFill && shape.stroke === "transparent"
                ? Math.max(1, shape.strokeWidth)
                : shape.strokeWidth,
          };
        }

        if (el.type === "text") {
          const textEl = el as TextDesignElement;
          elements[el.id] = { fill: textEl.fill, opacity: textEl.opacity };
          const isLightText =
            textEl.fill?.toLowerCase() === "#ffffff" ||
            textEl.fill?.toLowerCase() === "#fff";
          return {
            ...textEl,
            fill: isLightText ? "#111827" : textEl.fill,
          };
        }

        return el;
      });

      return { ...page, background: nextBg, elements: nextElements };
    });

    return {
      ...doc,
      metadata: {
        ...doc.metadata,
        inkSaverMode: true,
        inkSaverSnapshot: { pageBackgrounds, elements },
        updatedAt: new Date().toISOString(),
      },
      pages: nextPages,
    };
  }

  // Restore original appearance from snapshot
  const snapshot = doc.metadata.inkSaverSnapshot;
  if (!snapshot) {
    return {
      ...doc,
      metadata: {
        ...doc.metadata,
        inkSaverMode: false,
        updatedAt: new Date().toISOString(),
      },
    };
  }

  const nextPages = doc.pages.map((page) => {
    const origBg = snapshot.pageBackgrounds[page.id] || page.background;
    const nextElements = page.elements.map((el) => {
      const orig = snapshot.elements[el.id];
      if (!orig) return el;
      if (el.type === "shape") {
        return {
          ...el,
          fill: orig.fill ?? el.fill,
          stroke: orig.stroke ?? el.stroke,
          opacity: orig.opacity ?? el.opacity,
        };
      }
      if (el.type === "text") {
        return {
          ...el,
          fill: orig.fill ?? el.fill,
          opacity: orig.opacity ?? el.opacity,
        };
      }
      return el;
    });
    return { ...page, background: origBg, elements: nextElements };
  });

  return {
    ...doc,
    metadata: {
      ...doc.metadata,
      inkSaverMode: false,
      inkSaverSnapshot: undefined,
      updatedAt: new Date().toISOString(),
    },
    pages: nextPages,
  };
}
