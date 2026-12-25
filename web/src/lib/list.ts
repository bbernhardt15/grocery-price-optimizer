import { newId } from "./storage";
import type { BrowseItem, ListItem } from "./types";

export function listCount(items: ListItem[]): number {
  return items.reduce((sum, item) => sum + Math.max(0, item.quantity), 0);
}

export function addBrowseItem(items: ListItem[], product: BrowseItem): ListItem[] {
  const existing = items.find((item) => item.catalogId === product.id || (product.upc && item.upc === product.upc));
  if (existing) {
    return items.map((item) => (item.id === existing.id ? { ...item, quantity: item.quantity + 1, checked: false } : item));
  }
  return [
    ...items,
    {
      id: newId(),
      name: product.name,
      brand: product.brand,
      sizeLabel: product.sizeLabel,
      departmentId: product.departmentId,
      departmentName: product.departmentName,
      quantity: 1,
      checked: false,
      upc: product.upc,
      catalogId: product.id,
    },
  ];
}

/**
 * Generic staple quick-add matching.
 *
 * Exact lowercase names still merge. A generic staple such as "Bananas" or
 * "Milk" also merges into a fresh catalog row of that same staple
 * ("Fresh Bunch of Organic Bananas", "Whole Milk"), including organic vs
 * conventional. Distinct forms stay separate: freeze-dried bananas, banana
 * bread, chocolate milk, and egg noodles do not absorb the generic staple.
 */
const STAPLE_MERGE: Array<{ staple: RegExp; row: RegExp; blocked: RegExp }> = [
  {
    staple: /^bananas?$/i,
    row: /\bbananas?\b/i,
    blocked: /\b(?:freeze[-\s]?dried|bread|chips?|pudding|candy|muffin|breads?)\b/i,
  },
  {
    staple: /^milk$/i,
    row: /\bmilk\b/i,
    blocked: /\b(?:chocolate|almond|oat|soy|coconut|rice|cashew|evaporated|condensed|buttermilk)\b/i,
  },
  {
    staple: /^eggs?$/i,
    row: /\beggs?\b/i,
    blocked: /\b(?:noodles?|nog|rolls?|salad|dye)\b/i,
  },
  {
    staple: /^bread$/i,
    row: /\bbread\b/i,
    blocked: /\b(?:banana|pumpkin|zucchini|crumbs?|pudding)\b/i,
  },
  {
    staple: /^butter$/i,
    row: /\bbutter\b/i,
    blocked: /\b(?:peanut|almond|cookie|apple)\b/i,
  },
  {
    staple: /^apples?$/i,
    row: /\bapples?\b/i,
    blocked: /\b(?:sauce|juice|butter|chips?)\b/i,
  },
  {
    staple: /^cheese$/i,
    row: /\bcheese\b/i,
    blocked: /\b(?:sauce|puffs?|crackers?|mac)\b/i,
  },
  {
    staple: /^chicken$/i,
    row: /\bchicken\b/i,
    blocked: /\b(?:broth|soup|nuggets?|flavou?r)\b/i,
  },
];

function stapleMergeMatch(quickAdd: string, rowName: string): boolean {
  const rule = STAPLE_MERGE.find((entry) => entry.staple.test(quickAdd));
  if (!rule) return false;
  if (rule.blocked.test(rowName)) return false;
  return rule.row.test(rowName);
}

export function addNamedItem(items: ListItem[], name: string, extra: Partial<ListItem> = {}): ListItem[] {
  const trimmed = name.trim();
  if (!trimmed) return items;
  const existing = items.find(
    (item) => item.name.toLowerCase() === trimmed.toLowerCase() || stapleMergeMatch(trimmed, item.name)
  );
  if (existing) {
    return items.map((item) =>
      item.id === existing.id ? { ...item, quantity: item.quantity + (extra.quantity || 1), checked: false } : item
    );
  }
  return [
    ...items,
    {
      id: newId(),
      name: trimmed,
      quantity: extra.quantity || 1,
      checked: false,
      brand: extra.brand,
      sizeLabel: extra.sizeLabel,
      departmentId: extra.departmentId,
      departmentName: extra.departmentName || "Other",
      upc: extra.upc,
      catalogId: extra.catalogId,
    },
  ];
}

export function setQuantity(items: ListItem[], id: string, quantity: number): ListItem[] {
  if (quantity <= 0) return items.filter((item) => item.id !== id);
  return items.map((item) => (item.id === id ? { ...item, quantity } : item));
}

export function toggleChecked(items: ListItem[], id: string): ListItem[] {
  return items.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item));
}

export function groupByAisle(items: ListItem[]): Array<{ aisle: string; items: ListItem[] }> {
  const groups = new Map<string, ListItem[]>();
  for (const item of items) {
    const aisle = item.departmentName || "Other";
    const bucket = groups.get(aisle) || [];
    bucket.push(item);
    groups.set(aisle, bucket);
  }
  return [...groups.entries()].map(([aisle, grouped]) => ({ aisle, items: grouped }));
}

export function groceryListPayload(items: ListItem[]): string[] {
  return items.filter((item) => !item.checked).map((item) => `${item.quantity}x ${item.name}`);
}

export function parsePastedList(text: string): string[] {
  return text
    .split(/\n|,|;/)
    .map((line) => line.replace(/^\s*[-*•\d.)]+\s*/, "").trim())
    .filter((line) => line.length > 0 && line.length < 80);
}
