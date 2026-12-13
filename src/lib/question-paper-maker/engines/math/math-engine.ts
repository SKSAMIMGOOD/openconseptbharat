/**
 * Question Paper Maker — Browser-Side Mathematical AST & Vector SVG Engine
 *
 * Pure TypeScript LaTeX-subset parser and deterministic vector SVG renderer.
 * Zero external dependencies, zero network calls, zero HTML/script execution.
 * Produces identical layout bounds (widthMm, heightMm, baselineMm) and crisp
 * vector SVG output for Live Preview, PDF, PNG, JPG, ZIP, and Print.
 */

import { pointsToMm } from "../layout/geometry.ts";

export interface RenderedMathSvg {
  isValid: boolean;
  error?: string;
  latex: string;
  widthMm: number;
  heightMm: number;
  baselineMm: number;
  svgMarkup: string;
  svgDataUrl: string;
}

type MathNode =
  | { kind: "text"; value: string }
  | { kind: "row"; children: MathNode[] }
  | { kind: "frac"; num: MathNode; den: MathNode }
  | { kind: "sqrt"; index?: MathNode; body: MathNode }
  | { kind: "script"; base: MathNode; sup?: MathNode; sub?: MathNode }
  | { kind: "vec"; body: MathNode }
  | { kind: "matrix"; bracket: "[" | "(" | "|"; rows: MathNode[][] }
  | { kind: "bigop"; symbol: string; sub?: MathNode; sup?: MathNode };

const COMMAND_SYMBOLS: Record<string, string> = {
  alpha: "α",
  beta: "β",
  gamma: "γ",
  delta: "δ",
  Delta: "Δ",
  epsilon: "ε",
  zeta: "ζ",
  eta: "η",
  theta: "θ",
  Theta: "Θ",
  iota: "ι",
  kappa: "κ",
  lambda: "λ",
  Lambda: "Λ",
  mu: "μ",
  nu: "ν",
  xi: "ξ",
  pi: "π",
  Pi: "Π",
  rho: "ρ",
  sigma: "σ",
  Sigma: "Σ",
  tau: "τ",
  phi: "φ",
  Phi: "Φ",
  chi: "χ",
  psi: "ψ",
  omega: "ω",
  Omega: "Ω",
  pm: "±",
  mp: "∓",
  times: "×",
  div: "÷",
  cdot: "·",
  neq: "≠",
  ne: "≠",
  approx: "≈",
  leq: "≤",
  le: "≤",
  geq: "≥",
  ge: "≥",
  infty: "∞",
  degree: "°",
  circ: "°",
  rightarrow: "→",
  to: "→",
  leftarrow: "←",
  leftrightarrow: "↔",
  rightleftharpoons: "⇌",
  Rightarrow: "⇒",
  Leftarrow: "⇐",
  Leftrightarrow: "⇔",
  therefore: "∴",
  because: "∵",
  angle: "∠",
  triangle: "△",
  perp: "⊥",
  parallel: "∥",
  in: "∈",
  notin: "∉",
  subset: "⊂",
  cup: "∪",
  cap: "∩",
  partial: "∂",
  nabla: "∇",
  sin: "sin",
  cos: "cos",
  tan: "tan",
  cot: "cot",
  sec: "sec",
  csc: "csc",
  log: "log",
  ln: "ln",
  lim: "lim",
};

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function validateMathLatex(latex: string): { isValid: boolean; error?: string } {
  const trimmed = latex.trim();
  if (!trimmed) {
    return { isValid: false, error: "Expression is empty." };
  }
  if (trimmed.length > 2000) {
    return { isValid: false, error: "Expression exceeds maximum length (2000 chars)." };
  }
  if (/<\s*script|javascript:|onerror\s*=|onload\s*=/i.test(trimmed)) {
    return { isValid: false, error: "Unsafe expression content is not allowed." };
  }
  let balance = 0;
  for (let i = 0; i < trimmed.length; i++) {
    if (trimmed[i] === "{") balance++;
    else if (trimmed[i] === "}") {
      balance--;
      if (balance < 0) return { isValid: false, error: "Unmatched closing brace '}'." };
    }
  }
  if (balance !== 0) {
    return { isValid: false, error: "Unclosed brace '{' in expression." };
  }
  return { isValid: true };
}

class LatexParser {
  private pos = 0;
  private readonly src: string;
  constructor(src: string) {
    this.src = src;
  }

  parse(): MathNode {
    const nodes = this.parseSequence();
    return nodes.length === 1 ? nodes[0] : { kind: "row", children: nodes };
  }

  private skipSpaces() {
    while (this.pos < this.src.length && /\s/.test(this.src[this.pos])) {
      this.pos++;
    }
  }

  private parseSequence(stopAt?: string): MathNode[] {
    const items: MathNode[] = [];
    while (this.pos < this.src.length) {
      this.skipSpaces();
      if (this.pos >= this.src.length) break;
      if (stopAt && this.src.startsWith(stopAt, this.pos)) break;
      const ch = this.src[this.pos];
      if (ch === "}" || ch === "&" || (ch === "\\" && this.src.startsWith("\\\\", this.pos))) {
        if (!stopAt) break;
      }

      let atom = this.parseAtom();
      // Attach optional _ and ^
      let sub: MathNode | undefined;
      let sup: MathNode | undefined;
      for (let k = 0; k < 2; k++) {
        this.skipSpaces();
        if (this.src[this.pos] === "_" && !sub) {
          this.pos++;
          sub = this.parseGroupOrChar();
        } else if (this.src[this.pos] === "^" && !sup) {
          this.pos++;
          sup = this.parseGroupOrChar();
        }
      }
      if (sub || sup) {
        if (atom.kind === "bigop") {
          atom = { ...atom, sub: sub ?? atom.sub, sup: sup ?? atom.sup };
        } else {
          atom = { kind: "script", base: atom, sub, sup };
        }
      }
      items.push(atom);
    }
    return items;
  }

  private parseGroupOrChar(): MathNode {
    this.skipSpaces();
    if (this.pos >= this.src.length) return { kind: "text", value: "" };
    if (this.src[this.pos] === "{") {
      this.pos++;
      const children = this.parseSequence("}");
      if (this.src[this.pos] === "}") this.pos++;
      return children.length === 1 ? children[0] : { kind: "row", children };
    }
    return this.parseAtom();
  }

  private parseBracketOptional(): MathNode | undefined {
    this.skipSpaces();
    if (this.src[this.pos] !== "[") return undefined;
    this.pos++;
    const children = this.parseSequence("]");
    if (this.src[this.pos] === "]") this.pos++;
    return children.length === 1 ? children[0] : { kind: "row", children };
  }

  private parseAtom(): MathNode {
    this.skipSpaces();
    if (this.pos >= this.src.length) return { kind: "text", value: "" };
    const ch = this.src[this.pos];

    if (ch === "{") {
      this.pos++;
      const children = this.parseSequence("}");
      if (this.src[this.pos] === "}") this.pos++;
      return children.length === 1 ? children[0] : { kind: "row", children };
    }

    if (ch === "\\") {
      this.pos++;
      let cmd = "";
      while (this.pos < this.src.length && /[a-zA-Z]/.test(this.src[this.pos])) {
        cmd += this.src[this.pos++];
      }
      if (!cmd && this.pos < this.src.length) {
        const esc = this.src[this.pos++];
        return { kind: "text", value: esc };
      }
      if (cmd === "frac" || cmd === "dfrac") {
        const num = this.parseGroupOrChar();
        const den = this.parseGroupOrChar();
        return { kind: "frac", num, den };
      }
      if (cmd === "sqrt") {
        const index = this.parseBracketOptional();
        const body = this.parseGroupOrChar();
        return { kind: "sqrt", index, body };
      }
      if (cmd === "vec") {
        const body = this.parseGroupOrChar();
        return { kind: "vec", body };
      }
      if (cmd === "sum") {
        return { kind: "bigop", symbol: "∑" };
      }
      if (cmd === "int") {
        return { kind: "bigop", symbol: "∫" };
      }
      if (cmd === "lim") {
        return { kind: "bigop", symbol: "lim" };
      }
      if (cmd === "begin") {
        const envNode = this.parseGroupOrChar();
        const env = envNode.kind === "text" ? envNode.value : "bmatrix";
        const bracket: "[" | "(" | "|" =
          env === "pmatrix" ? "(" : env === "vmatrix" ? "|" : "[";
        const rows = this.parseMatrixBody(env);
        return { kind: "matrix", bracket, rows };
      }
      if (cmd === "left" || cmd === "right") {
        this.skipSpaces();
        const delim = this.src[this.pos] ?? "";
        if (delim && delim !== ".") this.pos++;
        return { kind: "text", value: delim === "." ? "" : delim };
      }
      if (cmd === "text" || cmd === "mathrm") {
        return this.parseGroupOrChar();
      }
      if (COMMAND_SYMBOLS[cmd]) {
        return { kind: "text", value: COMMAND_SYMBOLS[cmd] };
      }
      return { kind: "text", value: cmd };
    }

    // Read contiguous simple characters (letters/digits or single operator)
    if (/[a-zA-Z0-9.]/.test(ch)) {
      let buf = "";
      while (this.pos < this.src.length && /[a-zA-Z0-9.]/.test(this.src[this.pos])) {
        buf += this.src[this.pos++];
      }
      return { kind: "text", value: buf };
    }

    this.pos++;
    const padded =
      ch === "+" || ch === "-" || ch === "=" || ch === "<" || ch === ">"
        ? ` ${ch} `
        : ch;
    return { kind: "text", value: padded };
  }

  private parseMatrixBody(env: string): MathNode[][] {
    const endTag = `\\end{${env}}`;
    const rows: MathNode[][] = [];
    let currentRow: MathNode[] = [];
    let currentCell: MathNode[] = [];

    while (this.pos < this.src.length && !this.src.startsWith(endTag, this.pos)) {
      this.skipSpaces();
      if (this.src.startsWith(endTag, this.pos)) break;
      if (this.src.startsWith("\\\\", this.pos)) {
        this.pos += 2;
        currentRow.push(
          currentCell.length === 1 ? currentCell[0] : { kind: "row", children: currentCell }
        );
        rows.push(currentRow);
        currentRow = [];
        currentCell = [];
        continue;
      }
      if (this.src[this.pos] === "&") {
        this.pos++;
        currentRow.push(
          currentCell.length === 1 ? currentCell[0] : { kind: "row", children: currentCell }
        );
        currentCell = [];
        continue;
      }
      const next = this.parseSequence("&");
      if (next.length > 0) {
        currentCell.push(...next);
      } else {
        this.pos++;
      }
    }

    if (currentCell.length > 0 || currentRow.length > 0) {
      currentRow.push(
        currentCell.length === 1 ? currentCell[0] : { kind: "row", children: currentCell }
      );
      rows.push(currentRow);
    }

    if (this.src.startsWith(endTag, this.pos)) {
      this.pos += endTag.length;
    }

    return rows;
  }
}

interface LayoutBox {
  width: number;
  height: number;
  baseline: number;
  svg: (x: number, y: number) => string;
}

function measureCharWidth(text: string, fontSizePx: number): number {
  let width = 0;
  for (const ch of text) {
    if (ch === " ") width += fontSizePx * 0.28;
    else if (/[ilI.,:;|!]/.test(ch)) width += fontSizePx * 0.32;
    else if (/[mwMW∑∫ΔΩ]/.test(ch)) width += fontSizePx * 0.85;
    else width += fontSizePx * 0.56;
  }
  return Math.max(fontSizePx * 0.25, width);
}

function layoutNode(
  node: MathNode,
  fontSizePx: number,
  fontFamily: string,
  color: string
): LayoutBox {
  switch (node.kind) {
    case "text": {
      const w = node.value ? measureCharWidth(node.value, fontSizePx) : 0;
      const h = fontSizePx * 1.25;
      const baseline = fontSizePx * 0.95;
      return {
        width: w,
        height: h,
        baseline,
        svg: (x, y) =>
          node.value
            ? `<text x="${x.toFixed(2)}" y="${(y + baseline).toFixed(2)}" font-family="${escapeXml(
                fontFamily
              )}" font-size="${fontSizePx.toFixed(2)}" fill="${escapeXml(color)}">${escapeXml(
                node.value
              )}</text>`
            : "",
      };
    }

    case "row": {
      const boxes = node.children.map((c) =>
        layoutNode(c, fontSizePx, fontFamily, color)
      );
      if (boxes.length === 0) {
        return { width: 0, height: fontSizePx * 1.2, baseline: fontSizePx * 0.9, svg: () => "" };
      }
      const maxAbove = Math.max(...boxes.map((b) => b.baseline));
      const maxBelow = Math.max(...boxes.map((b) => b.height - b.baseline));
      const width = boxes.reduce((s, b) => s + b.width, 0);
      return {
        width,
        height: maxAbove + maxBelow,
        baseline: maxAbove,
        svg: (x, y) => {
          let cx = x;
          return boxes
            .map((b) => {
              const out = b.svg(cx, y + (maxAbove - b.baseline));
              cx += b.width;
              return out;
            })
            .join("");
        },
      };
    }

    case "frac": {
      const subSize = fontSizePx * 0.82;
      const numBox = layoutNode(node.num, subSize, fontFamily, color);
      const denBox = layoutNode(node.den, subSize, fontFamily, color);
      const pad = fontSizePx * 0.2;
      const width = Math.max(numBox.width, denBox.width) + pad * 2;
      const gap = fontSizePx * 0.18;
      const height = numBox.height + gap * 2 + denBox.height;
      const barYOffset = numBox.height + gap;
      const baseline = barYOffset + fontSizePx * 0.28;
      return {
        width,
        height,
        baseline,
        svg: (x, y) => {
          const numX = x + (width - numBox.width) / 2;
          const denX = x + (width - denBox.width) / 2;
          const barY = y + barYOffset;
          return [
            numBox.svg(numX, y),
            `<line x1="${(x + 1).toFixed(2)}" y1="${barY.toFixed(2)}" x2="${(
              x +
              width -
              1
            ).toFixed(2)}" y2="${barY.toFixed(2)}" stroke="${escapeXml(
              color
            )}" stroke-width="${Math.max(1, fontSizePx * 0.07).toFixed(2)}" />`,
            denBox.svg(denX, barY + gap),
          ].join("");
        },
      };
    }

    case "sqrt": {
      const bodyBox = layoutNode(node.body, fontSizePx, fontFamily, color);
      const idxBox = node.index
        ? layoutNode(node.index, fontSizePx * 0.58, fontFamily, color)
        : null;
      const radW = fontSizePx * 0.55 + (idxBox ? idxBox.width * 0.6 : 0);
      const topPad = fontSizePx * 0.22;
      const width = radW + bodyBox.width + fontSizePx * 0.15;
      const height = bodyBox.height + topPad;
      const baseline = bodyBox.baseline + topPad;
      return {
        width,
        height,
        baseline,
        svg: (x, y) => {
          const sw = Math.max(1, fontSizePx * 0.065).toFixed(2);
          const x0 = x + (idxBox ? idxBox.width * 0.5 : 0);
          const midX = x0 + fontSizePx * 0.2;
          const botX = x0 + fontSizePx * 0.38;
          const topX = x + radW;
          const endX = x + width;
          const topY = y + topPad * 0.45;
          const botY = y + height - fontSizePx * 0.1;
          const midY = y + height * 0.55;
          const path = `M ${x0.toFixed(2)} ${midY.toFixed(2)} L ${midX.toFixed(
            2
          )} ${(midY + fontSizePx * 0.08).toFixed(2)} L ${botX.toFixed(
            2
          )} ${botY.toFixed(2)} L ${topX.toFixed(2)} ${topY.toFixed(
            2
          )} L ${endX.toFixed(2)} ${topY.toFixed(2)}`;
          return [
            idxBox ? idxBox.svg(x, y + topPad * 0.1) : "",
            `<path d="${path}" fill="none" stroke="${escapeXml(
              color
            )}" stroke-width="${sw}" stroke-linejoin="round" />`,
            bodyBox.svg(topX + fontSizePx * 0.05, y + topPad),
          ].join("");
        },
      };
    }

    case "script": {
      const baseBox = layoutNode(node.base, fontSizePx, fontFamily, color);
      const scriptSize = fontSizePx * 0.68;
      const supBox = node.sup
        ? layoutNode(node.sup, scriptSize, fontFamily, color)
        : null;
      const subBox = node.sub
        ? layoutNode(node.sub, scriptSize, fontFamily, color)
        : null;
      const scriptW = Math.max(supBox?.width ?? 0, subBox?.width ?? 0);
      const supRaise = supBox ? supBox.height * 0.45 : 0;
      const subDrop = subBox ? subBox.height * 0.35 : 0;
      const width = baseBox.width + scriptW + fontSizePx * 0.05;
      const height = baseBox.height + supRaise + subDrop;
      const baseline = baseBox.baseline + supRaise;
      return {
        width,
        height,
        baseline,
        svg: (x, y) => {
          const sx = x + baseBox.width + fontSizePx * 0.03;
          return [
            baseBox.svg(x, y + supRaise),
            supBox ? supBox.svg(sx, y) : "",
            subBox
              ? subBox.svg(sx, y + supRaise + baseBox.height - subBox.height * 0.55)
              : "",
          ].join("");
        },
      };
    }

    case "vec": {
      const bodyBox = layoutNode(node.body, fontSizePx, fontFamily, color);
      const arrowH = fontSizePx * 0.32;
      return {
        width: bodyBox.width,
        height: bodyBox.height + arrowH,
        baseline: bodyBox.baseline + arrowH,
        svg: (x, y) => {
          const ay = y + arrowH * 0.65;
          const sw = Math.max(0.9, fontSizePx * 0.06).toFixed(2);
          return [
            `<line x1="${x.toFixed(2)}" y1="${ay.toFixed(2)}" x2="${(
              x + bodyBox.width
            ).toFixed(2)}" y2="${ay.toFixed(2)}" stroke="${escapeXml(
              color
            )}" stroke-width="${sw}" />`,
            `<path d="M ${(x + bodyBox.width - fontSizePx * 0.16).toFixed(2)} ${(
              ay -
              fontSizePx * 0.12
            ).toFixed(2)} L ${(x + bodyBox.width).toFixed(2)} ${ay.toFixed(
              2
            )} L ${(x + bodyBox.width - fontSizePx * 0.16).toFixed(2)} ${(
              ay +
              fontSizePx * 0.12
            ).toFixed(2)}" fill="none" stroke="${escapeXml(
              color
            )}" stroke-width="${sw}" />`,
            bodyBox.svg(x, y + arrowH),
          ].join("");
        },
      };
    }

    case "bigop": {
      const symSize = node.symbol === "lim" ? fontSizePx : fontSizePx * 1.4;
      const symW = measureCharWidth(node.symbol, symSize);
      const symH = symSize * 1.1;
      const scriptSize = fontSizePx * 0.65;
      const supBox = node.sup
        ? layoutNode(node.sup, scriptSize, fontFamily, color)
        : null;
      const subBox = node.sub
        ? layoutNode(node.sub, scriptSize, fontFamily, color)
        : null;
      const width = Math.max(symW, supBox?.width ?? 0, subBox?.width ?? 0) + fontSizePx * 0.2;
      const supH = supBox ? supBox.height : 0;
      const subH = subBox ? subBox.height : 0;
      const height = supH + symH + subH;
      const baseline = supH + symH * 0.78;
      return {
        width,
        height,
        baseline,
        svg: (x, y) => {
          const cx = x + width / 2;
          return [
            supBox ? supBox.svg(cx - supBox.width / 2, y) : "",
            `<text x="${cx.toFixed(2)}" y="${(y + supH + symH * 0.82).toFixed(
              2
            )}" text-anchor="middle" font-family="${escapeXml(
              fontFamily
            )}" font-size="${symSize.toFixed(2)}" fill="${escapeXml(color)}">${escapeXml(
              node.symbol
            )}</text>`,
            subBox ? subBox.svg(cx - subBox.width / 2, y + supH + symH) : "",
          ].join("");
        },
      };
    }

    case "matrix": {
      const cellBoxes = node.rows.map((row) =>
        row.map((cell) => layoutNode(cell, fontSizePx * 0.88, fontFamily, color))
      );
      const colCount = Math.max(1, ...cellBoxes.map((r) => r.length));
      const colWidths = Array.from({ length: colCount }, (_, c) =>
        Math.max(fontSizePx * 0.6, ...cellBoxes.map((r) => r[c]?.width ?? 0))
      );
      const rowHeights = cellBoxes.map((r) =>
        Math.max(fontSizePx * 1.1, ...r.map((c) => c.height))
      );
      const colGap = fontSizePx * 0.6;
      const rowGap = fontSizePx * 0.35;
      const brW = fontSizePx * 0.4;
      const innerW =
        colWidths.reduce((s, w) => s + w, 0) + colGap * Math.max(0, colCount - 1);
      const innerH =
        rowHeights.reduce((s, h) => s + h, 0) + rowGap * Math.max(0, rowHeights.length - 1);
      const width = innerW + brW * 2;
      const height = innerH + fontSizePx * 0.2;
      const baseline = height * 0.6;

      return {
        width,
        height,
        baseline,
        svg: (x, y) => {
          const sw = Math.max(1, fontSizePx * 0.065).toFixed(2);
          const lx = x + brW * 0.4;
          const rx = x + width - brW * 0.4;
          const topY = y + 1;
          const botY = y + height - 1;
          let brackets = "";
          if (node.bracket === "[") {
            const hook = brW * 0.55;
            brackets = `<path d="M ${(lx + hook).toFixed(2)} ${topY.toFixed(
              2
            )} L ${lx.toFixed(2)} ${topY.toFixed(2)} L ${lx.toFixed(2)} ${botY.toFixed(
              2
            )} L ${(lx + hook).toFixed(2)} ${botY.toFixed(2)}" fill="none" stroke="${escapeXml(
              color
            )}" stroke-width="${sw}" /><path d="M ${(rx - hook).toFixed(
              2
            )} ${topY.toFixed(2)} L ${rx.toFixed(2)} ${topY.toFixed(
              2
            )} L ${rx.toFixed(2)} ${botY.toFixed(2)} L ${(rx - hook).toFixed(
              2
            )} ${botY.toFixed(2)}" fill="none" stroke="${escapeXml(
              color
            )}" stroke-width="${sw}" />`;
          } else if (node.bracket === "|") {
            brackets = `<line x1="${lx.toFixed(2)}" y1="${topY.toFixed(
              2
            )}" x2="${lx.toFixed(2)}" y2="${botY.toFixed(2)}" stroke="${escapeXml(
              color
            )}" stroke-width="${sw}" /><line x1="${rx.toFixed(2)}" y1="${topY.toFixed(
              2
            )}" x2="${rx.toFixed(2)}" y2="${botY.toFixed(2)}" stroke="${escapeXml(
              color
            )}" stroke-width="${sw}" />`;
          } else {
            const curve = brW * 0.65;
            brackets = `<path d="M ${(lx + curve).toFixed(2)} ${topY.toFixed(
              2
            )} Q ${lx.toFixed(2)} ${(y + height / 2).toFixed(2)} ${(
              lx + curve
            ).toFixed(2)} ${botY.toFixed(2)}" fill="none" stroke="${escapeXml(
              color
            )}" stroke-width="${sw}" /><path d="M ${(rx - curve).toFixed(
              2
            )} ${topY.toFixed(2)} Q ${rx.toFixed(2)} ${(y + height / 2).toFixed(
              2
            )} ${(rx - curve).toFixed(2)} ${botY.toFixed(2)}" fill="none" stroke="${escapeXml(
              color
            )}" stroke-width="${sw}" />`;
          }

          const parts = [brackets];
          let cy = y + fontSizePx * 0.1;
          cellBoxes.forEach((row, rIdx) => {
            let cx = x + brW;
            row.forEach((cell, cIdx) => {
              const cellX = cx + (colWidths[cIdx] - cell.width) / 2;
              const cellY = cy + (rowHeights[rIdx] - cell.height) / 2;
              parts.push(cell.svg(cellX, cellY));
              cx += colWidths[cIdx] + colGap;
            });
            cy += rowHeights[rIdx] + rowGap;
          });
          return parts.join("");
        },
      };
    }
  }
}

export function renderMathToSvg(params: {
  latex: string;
  fontSizePt?: number;
  fontFamily?: string;
  color?: string;
}): RenderedMathSvg {
  const {
    latex,
    fontSizePt = 10.5,
    fontFamily = "Times New Roman, Noto Serif, serif",
    color = "#000000",
  } = params;

  const check = validateMathLatex(latex);
  if (!check.isValid) {
    const fallbackW = pointsToMm(fontSizePt) * 4;
    const fallbackH = pointsToMm(fontSizePt) * 1.4;
    const msg = check.error ?? "Invalid expression";
    const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="20" viewBox="0 0 80 20"><text x="2" y="14" font-size="11" fill="#b91c1c">${escapeXml(
      msg
    )}</text></svg>`;
    return {
      isValid: false,
      error: msg,
      latex,
      widthMm: fallbackW,
      heightMm: fallbackH,
      baselineMm: fallbackH * 0.8,
      svgMarkup,
      svgDataUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`,
    };
  }

  // Render internal SVG coordinates at 3x pt scale for clean sub-pixel precision
  const svgFontPx = fontSizePt * 3;
  const pxPerMm = svgFontPx / pointsToMm(fontSizePt);

  const ast = new LatexParser(latex.trim()).parse();
  const box = layoutNode(ast, svgFontPx, fontFamily, color);
  const pad = 4;
  const totalW = Math.max(12, box.width + pad * 2);
  const totalH = Math.max(16, box.height + pad * 2);

  const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW.toFixed(
    2
  )}" height="${totalH.toFixed(2)}" viewBox="0 0 ${totalW.toFixed(
    2
  )} ${totalH.toFixed(2)}">${box.svg(pad, pad)}</svg>`;

  return {
    isValid: true,
    latex,
    widthMm: totalW / pxPerMm,
    heightMm: totalH / pxPerMm,
    baselineMm: (box.baseline + pad) / pxPerMm,
    svgMarkup,
    svgDataUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`,
  };
}
