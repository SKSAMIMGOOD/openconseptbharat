/**
 * Question Paper Maker — Integer-Scaled Decimal Marks Arithmetic
 *
 * Uses a fixed integer scale of 100 (2 decimal places) so fractional marks
 * such as 0.25, 0.5, 0.75, 1.5, and 2.5 never suffer IEEE-754 display errors
 * like 0.1 + 0.2 === 0.30000000000000004.
 */

export const MARKS_DECIMAL_SCALE = 100;

export function isValidMarksValue(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    !Number.isNaN(value) &&
    value >= 0
  );
}

export function toScaledMarks(value: number): number {
  return Math.round(value * MARKS_DECIMAL_SCALE);
}

export function fromScaledMarks(scaled: number): number {
  return Number((scaled / MARKS_DECIMAL_SCALE).toFixed(2));
}

export function addMarks(a: number, b: number): number {
  return fromScaledMarks(toScaledMarks(a) + toScaledMarks(b));
}

export function subtractMarks(a: number, b: number): number {
  return fromScaledMarks(toScaledMarks(a) - toScaledMarks(b));
}

export function multiplyMarks(unitMarks: number, count: number): number {
  return fromScaledMarks(toScaledMarks(unitMarks) * count);
}

export function sumMarks(values: readonly number[]): number {
  let totalScaled = 0;
  for (const val of values) {
    totalScaled += toScaledMarks(val);
  }
  return fromScaledMarks(totalScaled);
}

export function formatMarksNumber(
  value: number,
  formatDigits?: (raw: string) => string
): string {
  const clean = Number(value.toFixed(2)).toString();
  return formatDigits ? formatDigits(clean) : clean;
}
