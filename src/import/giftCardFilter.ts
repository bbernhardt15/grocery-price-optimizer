/**
 * Variable-load gift cards and similar POS junk, not groceries.
 * Weight and count ranges such as "variable wt 1.2-1.8 lb" stay groceries.
 */

function clean(value: string): string {
  return String(value || "").replace(/\s+/g, " ").trim();
}

const WEIGHT_OR_COUNT = /\b(?:lbs?|oz|kg|g|wt|weight|ct|pk|packs?)\b/i;
const DOLLAR_RANGE = /\$\s*\d+(?:\.\d{2})?\s*[-–]\s*\$?\s*\d+(?:\.\d{2})?/;

export function isGiftCardLine(line: string): boolean {
  const value = clean(line);
  if (!value) return false;
  if (/\b(?:e-?gifts?(?:\s*cards?)?|gift\s*cards?)\b/i.test(value)) return true;
  if (/\b(?:vanilla|visa|mastercard|amex|american\s+express)\s+gift\b/i.test(value)) return true;
  if (/\bprepaid\b/i.test(value) && /\b(?:cards?|gifts?|visa|mastercard|amex)\b/i.test(value)) return true;
  if (/\breloadable\b/i.test(value) && /\b(?:cards?|gifts?|visa|mastercard)\b/i.test(value)) return true;
  if (/\b(?:gift\s*)?gc\b/i.test(value) && (/\b(?:cards?|gifts?|reload(?:able)?|load)\b/i.test(value) || /\$/.test(value))) {
    return true;
  }
  if (/\b(?:variable[\s-]*load|open[\s-]*loop|closed[\s-]*loop)\b/i.test(value)) return true;
  if (WEIGHT_OR_COUNT.test(value)) return false;
  if (/\bvar(?:iable)?\b/i.test(value) && DOLLAR_RANGE.test(value)) return true;
  return false;
}
