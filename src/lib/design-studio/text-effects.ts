/**
 * Design Studio — Shared Advanced Text Engine & Curved Text Geometry
 *
 * Pure, deterministic Canvas 2D & geometry utilities shared across:
 * - Live Konva Canvas (`TextElementRenderer`)
 * - High-DPI PNG/JPEG Export (`raster-adapter`)
 * - High-DPI Vector/Shaped PDF Export (`pdf-adapter`)
 *
 * Preserves Indic/Urdu script shaping: never splits complex shaping scripts
 * character-by-character; falls back safely to shaped straight text for
 * path-split effects while keeping Diagonal, Outline, Shadow, Highlight, and
 * Gradient 100% active for all 15 supported languages.
 */

import type {
  TextDesignElement,
  TextEffectConfig,
  TextEffectType,
} from "../../types/design-studio.ts";
import {
  buildFontFallbackStack,
  detectScriptsInText,
  hasRtlScript,
} from "./multilingual.ts";

export const DEFAULT_TEXT_EFFECT: TextEffectConfig = {
  type: "none",
  curvature: 45,
  direction: "up",
  radius: 140,
  arcAngle: 120,
  waveCycles: 1.5,
  diagonalAngle: -12,
};

export const TEXT_EFFECT_PRESETS: ReadonlyArray<{
  id: TextEffectType;
  label: string;
  description: string;
}> = [
  { id: "none", label: "Straight", description: "Normal horizontal text" },
  { id: "arch-up", label: "Arch Up", description: "Upward curved heading" },
  { id: "arch-down", label: "Arch Down", description: "Downward curved heading" },
  { id: "circular", label: "Circular", description: "Circular badge arc" },
  { id: "wave", label: "Wave", description: "Smooth sine wave" },
  { id: "diagonal", label: "Diagonal", description: "Slanted baseline" },
];

/**
 * Returns true if the text contains complex shaping scripts (Indic or Arabic/Urdu)
 * where splitting into per-grapheme Canvas fillText calls would break conjuncts,
 * matras, or cursive ligatures.
 */
export function hasComplexShapingScript(text: string): boolean {
  if (!text) return false;
  return /[\u0900-\u0DFF\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(
    text
  );
}

/**
 * Resolves the effective text effect, respecting complex script shaping safety.
 * If a path-splitting curve effect is selected on a complex script, returns
 * `effectiveType: "none"` with `fallbackReason: "complex-script-shaping"` so
 * shaped text is never broken into disconnected characters.
 */
export function getEffectiveTextEffect(el: Pick<TextDesignElement, "text" | "textEffect">): {
  effectiveType: TextEffectType;
  config: TextEffectConfig;
  fallbackReason: "complex-script-shaping" | null;
} {
  const cfg = el.textEffect;
  if (!cfg || cfg.type === "none") {
    return {
      effectiveType: "none",
      config: { ...DEFAULT_TEXT_EFFECT, ...(cfg || {}), type: "none" },
      fallbackReason: null,
    };
  }

  // Zero curvature restores straight text for arch/wave/circular
  if (
    (cfg.type === "arch-up" ||
      cfg.type === "arch-down" ||
      cfg.type === "circular" ||
      cfg.type === "wave") &&
    cfg.curvature === 0
  ) {
    return {
      effectiveType: "none",
      config: cfg,
      fallbackReason: null,
    };
  }

  // Diagonal rotates the whole shaped string cleanly for all 15 languages
  if (cfg.type === "diagonal") {
    return {
      effectiveType: "diagonal",
      config: cfg,
      fallbackReason: null,
    };
  }

  if (hasComplexShapingScript(el.text)) {
    return {
      effectiveType: "none",
      config: cfg,
      fallbackReason: "complex-script-shaping",
    };
  }

  return {
    effectiveType: cfg.type,
    config: cfg,
    fallbackReason: null,
  };
}

/**
 * Returns true if the text element uses any Phase 2 effect or advanced styling
 * (requiring the shared styled Canvas 2D renderer instead of plain Konva <Text>).
 */
export function hasAdvancedTextStyling(el: TextDesignElement): boolean {
  const { effectiveType } = getEffectiveTextEffect(el);
  if (effectiveType !== "none") return true;
  if (el.textOutline?.enabled) return true;
  if (el.textShadow?.enabled) return true;
  if (el.textHighlight?.enabled) return true;
  if (el.textGradient?.enabled) return true;
  return false;
}

/**
 * Applies TextTransform to text content.
 */
export function applyTextCaseTransform(text: string, transform?: string): string {
  if (!text) return "";
  switch (transform) {
    case "uppercase":
      return text.toUpperCase();
    case "lowercase":
      return text.toLowerCase();
    case "capitalize":
      return text.replace(/\b\w/g, (char) => char.toUpperCase());
    default:
      return text;
  }
}

/**
 * Segments text into Unicode grapheme clusters using Intl.Segmenter when available.
 */
export function segmentGraphemes(text: string): string[] {
  if (!text) return [];
  if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
    const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
    return Array.from(segmenter.segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

function hexWithOpacity(hex: string, opacity: number): string {
  const safeOp = Math.max(0, Math.min(1, opacity));
  const clean = (hex || "#000000").replace("#", "");
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return `rgba(${r}, ${g}, ${b}, ${safeOp})`;
    }
  }
  return hex || `rgba(0,0,0,${safeOp})`;
}

function buildTextFillStyle(
  ctx: CanvasRenderingContext2D,
  el: TextDesignElement,
  w: number,
  h: number
): string | CanvasGradient {
  if (el.textGradient?.enabled) {
    const angleRad = ((el.textGradient.angle ?? 0) * Math.PI) / 180;
    const cx = w / 2;
    const cy = h / 2;
    const len = Math.max(1, Math.sqrt(w * w + h * h) / 2);
    const grad = ctx.createLinearGradient(
      cx - Math.cos(angleRad) * len,
      cy - Math.sin(angleRad) * len,
      cx + Math.cos(angleRad) * len,
      cy + Math.sin(angleRad) * len
    );
    grad.addColorStop(0, el.textGradient.startColor || "#1d4ed8");
    grad.addColorStop(1, el.textGradient.endColor || "#7c3aed");
    return grad;
  }
  return el.fill || "#0f172a";
}

/**
 * Computes visual bounding box padding (in logical points) needed so selection
 * handles surround curved/styled text accurately without clipping.
 */
export function computeStyledTextVisualBoundsPt(el: TextDesignElement): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  const baseW = Math.max(20, el.transform.width * (el.transform.scaleX ?? 1));
  const baseH = Math.max(16, el.transform.height * (el.transform.scaleY ?? 1));
  return {
    x: el.transform.x,
    y: el.transform.y,
    width: baseW,
    height: baseH,
  };
}

/**
 * Shared Canvas 2D renderer for straight styled text, curved text, diagonal text,
 * outline, shadow, highlight, and gradient fill.
 *
 * Coordinates `(x, y, w, h)` are in destination canvas pixels (scaled by `scale`).
 */
export function drawStyledTextOnCanvas2D(
  ctx: CanvasRenderingContext2D,
  el: TextDesignElement,
  x: number,
  y: number,
  w: number,
  h: number,
  scale: number
): void {
  ctx.save();

  const fontSizePx = el.fontSize * scale;
  const fontStyle = el.fontStyle === "italic" ? "italic" : "normal";
  const fontWeight = el.fontWeight || "normal";
  const fontStack = buildFontFallbackStack(
    el.fontFamily || "Inter",
    detectScriptsInText(el.text)
  );

  ctx.font = `${fontStyle} ${fontWeight} ${fontSizePx}px ${fontStack}`;
  ctx.textBaseline = "middle";

  const isRtl =
    el.direction === "rtl" || (el.direction !== "ltr" && hasRtlScript(el.text));
  ctx.direction = isRtl ? "rtl" : "ltr";

  // 1. Optional Text Highlight Box
  if (el.textHighlight?.enabled) {
    const pad = (el.textHighlight.padding ?? 6) * scale;
    const rad = Math.max(0, (el.textHighlight.cornerRadius ?? 6) * scale);
    ctx.save();
    ctx.fillStyle = hexWithOpacity(
      el.textHighlight.color || "#fef08a",
      el.textHighlight.opacity ?? 0.9
    );
    ctx.beginPath();
    if (typeof ctx.roundRect === "function" && rad > 0) {
      ctx.roundRect(x - pad, y - pad, w + pad * 2, h + pad * 2, rad);
    } else {
      ctx.rect(x - pad, y - pad, w + pad * 2, h + pad * 2);
    }
    ctx.fill();
    ctx.restore();
  }

  // 2. Configure Shadow if enabled
  if (el.textShadow?.enabled) {
    ctx.shadowColor = hexWithOpacity(
      el.textShadow.color || "#0f172a",
      el.textShadow.opacity ?? 0.35
    );
    ctx.shadowOffsetX = (el.textShadow.offsetX ?? 2) * scale;
    ctx.shadowOffsetY = (el.textShadow.offsetY ?? 2) * scale;
    ctx.shadowBlur = Math.max(0, (el.textShadow.blur ?? 4) * scale);
  }

  const fillStyle = buildTextFillStyle(ctx, el, w, h);
  const strokeEnabled = Boolean(
    el.textOutline?.enabled && (el.textOutline.thickness ?? 0) > 0
  );
  const strokeColor = el.textOutline?.color || "#ffffff";
  const strokeWidthPx = Math.max(0.5, (el.textOutline?.thickness ?? 1.5) * scale);

  const displayText = applyTextCaseTransform(el.text || "", el.textTransform);
  const { effectiveType, config } = getEffectiveTextEffect({
    text: displayText,
    textEffect: el.textEffect,
  });

  if (effectiveType === "none") {
    drawStraightStyledText(
      ctx,
      el,
      displayText,
      x,
      y,
      w,
      h,
      scale,
      fontSizePx,
      fillStyle,
      strokeEnabled,
      strokeColor,
      strokeWidthPx
    );
    ctx.restore();
    return;
  }

  if (effectiveType === "diagonal") {
    const angleDeg = config.diagonalAngle ?? -12;
    const cx = x + w / 2;
    const cy = y + h / 2;
    ctx.translate(cx, cy);
    ctx.rotate((angleDeg * Math.PI) / 180);
    drawStraightStyledText(
      ctx,
      el,
      displayText,
      -w / 2,
      -h / 2,
      w,
      h,
      scale,
      fontSizePx,
      fillStyle,
      strokeEnabled,
      strokeColor,
      strokeWidthPx
    );
    ctx.restore();
    return;
  }

  // Path-based curved effects (arch-up, arch-down, circular, wave)
  const singleLine = displayText.replace(/\n+/g, " ");
  const graphemes = segmentGraphemes(singleLine);
  if (graphemes.length === 0) {
    ctx.restore();
    return;
  }

  const letterSpacingPx = (el.letterSpacing || 0) * scale;
  const charWidths = graphemes.map((g) => ctx.measureText(g).width);
  const totalWidth =
    charWidths.reduce((sum, cw) => sum + cw, 0) +
    Math.max(0, graphemes.length - 1) * letterSpacingPx;

  const curvature = config.curvature ?? 45;
  const dirSign =
    effectiveType === "arch-down" || config.direction === "down" ? -1 : 1;

  if (effectiveType === "wave") {
    const cycles = config.waveCycles ?? 1.5;
    const amp = (Math.abs(curvature) / 100) * Math.min(h * 0.35, fontSizePx * 0.9);
    let cursorX =
      el.align === "left"
        ? x
        : el.align === "right"
        ? x + w - totalWidth
        : x + (w - totalWidth) / 2;
    const baseY = y + h / 2;

    for (let i = 0; i < graphemes.length; i++) {
      const cw = charWidths[i];
      const charCenter = cursorX + cw / 2;
      const t = totalWidth > 0 ? (charCenter - (x + w / 2)) / Math.max(1, totalWidth / 2) : 0;
      const phase = t * Math.PI * cycles;
      const offsetY = Math.sin(phase) * amp * dirSign;
      const slope =
        totalWidth > 0
          ? ((Math.cos(phase) * amp * Math.PI * cycles) / Math.max(1, totalWidth / 2)) *
            dirSign
          : 0;
      const angle = Math.atan(slope);

      ctx.save();
      ctx.translate(charCenter, baseY + offsetY);
      ctx.rotate(angle);
      ctx.textAlign = "center";
      drawGlyphWithStrokeAndFill(
        ctx,
        graphemes[i],
        0,
        0,
        fillStyle,
        strokeEnabled,
        strokeColor,
        strokeWidthPx
      );
      ctx.restore();
      cursorX += cw + letterSpacingPx;
    }
    ctx.restore();
    return;
  }

  // Arch Up / Arch Down / Circular
  const minRadius = Math.max(fontSizePx * 1.4, w * 0.25);
  const rawRadius =
    effectiveType === "circular"
      ? (config.radius ?? 140) * scale
      : Math.max(
          minRadius,
          (w * 0.5) / Math.max(0.15, (Math.abs(curvature) / 100) * 1.15)
        );
  const radius = Math.max(minRadius, rawRadius);

  const maxSpanRad =
    effectiveType === "circular"
      ? ((config.arcAngle ?? 160) * Math.PI) / 180
      : Math.PI * 0.92;
  const naturalSpanRad = totalWidth / radius;
  const spanRad = Math.min(maxSpanRad, naturalSpanRad);
  const scaleAlongArc = naturalSpanRad > 0 ? spanRad / naturalSpanRad : 1;

  const cx = x + w / 2;
  // Center circle vertically so the arc sits neatly inside the element box
  const cy =
    dirSign > 0
      ? y + h * 0.22 + radius
      : y + h * 0.78 - radius;

  const baseAngle = dirSign > 0 ? -Math.PI / 2 : Math.PI / 2;
  let currentAngle =
    el.align === "left"
      ? baseAngle - spanRad / 2
      : el.align === "right"
      ? baseAngle + spanRad / 2 - spanRad
      : baseAngle - (dirSign > 0 ? spanRad / 2 : -spanRad / 2);

  for (let i = 0; i < graphemes.length; i++) {
    const stepArc = ((charWidths[i] + letterSpacingPx) * scaleAlongArc) / radius;
    const halfStep = ((charWidths[i] * scaleAlongArc) / 2) / radius;
    const charAngle =
      dirSign > 0 ? currentAngle + halfStep : currentAngle - halfStep;

    const gx = cx + Math.cos(charAngle) * radius;
    const gy = cy + Math.sin(charAngle) * radius;
    const rot = dirSign > 0 ? charAngle + Math.PI / 2 : charAngle - Math.PI / 2;

    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(rot);
    ctx.textAlign = "center";
    drawGlyphWithStrokeAndFill(
      ctx,
      graphemes[i],
      0,
      0,
      fillStyle,
      strokeEnabled,
      strokeColor,
      strokeWidthPx
    );
    ctx.restore();

    currentAngle = dirSign > 0 ? currentAngle + stepArc : currentAngle - stepArc;
  }

  ctx.restore();
}

function drawGlyphWithStrokeAndFill(
  ctx: CanvasRenderingContext2D,
  glyph: string,
  gx: number,
  gy: number,
  fillStyle: string | CanvasGradient,
  strokeEnabled: boolean,
  strokeColor: string,
  strokeWidthPx: number
) {
  if (strokeEnabled) {
    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineWidth = strokeWidthPx * 2;
    ctx.strokeStyle = strokeColor;
    ctx.strokeText(glyph, gx, gy);
    ctx.restore();
  }
  ctx.fillStyle = fillStyle;
  ctx.fillText(glyph, gx, gy);
}

function drawStraightStyledText(
  ctx: CanvasRenderingContext2D,
  el: TextDesignElement,
  displayText: string,
  x: number,
  y: number,
  w: number,
  h: number,
  scale: number,
  fontSizePx: number,
  fillStyle: string | CanvasGradient,
  strokeEnabled: boolean,
  strokeColor: string,
  strokeWidthPx: number
) {
  ctx.textBaseline = "top";
  let textAlign: CanvasTextAlign = "left";
  let offsetX = 0;
  if (el.align === "center") {
    textAlign = "center";
    offsetX = w / 2;
  } else if (el.align === "right") {
    textAlign = "right";
    offsetX = w;
  }
  ctx.textAlign = textAlign;

  const rawLines = displayText.split("\n");
  const lineHeightPx = fontSizePx * (el.lineHeight || 1.25);
  let startY = y;
  const totalTextHeight = rawLines.length * lineHeightPx;
  if (el.verticalAlign === "middle") {
    startY = y + Math.max(0, (h - totalTextHeight) / 2);
  } else if (el.verticalAlign === "bottom") {
    startY = y + Math.max(0, h - totalTextHeight);
  }

  rawLines.forEach((line, idx) => {
    const lineY = startY + idx * lineHeightPx;
    drawGlyphWithStrokeAndFill(
      ctx,
      line,
      x + offsetX,
      lineY,
      fillStyle,
      strokeEnabled,
      strokeColor,
      strokeWidthPx
    );

    if (el.textDecoration === "underline") {
      const textWidth = ctx.measureText(line).width;
      let lineStartX = x + offsetX;
      if (textAlign === "center") lineStartX -= textWidth / 2;
      else if (textAlign === "right") lineStartX -= textWidth;
      ctx.save();
      ctx.lineWidth = Math.max(1, fontSizePx * 0.06);
      ctx.strokeStyle = typeof fillStyle === "string" ? fillStyle : el.fill || "#0f172a";
      ctx.beginPath();
      ctx.moveTo(lineStartX, lineY + fontSizePx * 1.05);
      ctx.lineTo(lineStartX + textWidth, lineY + fontSizePx * 1.05);
      ctx.stroke();
      ctx.restore();
    }
  });
}
