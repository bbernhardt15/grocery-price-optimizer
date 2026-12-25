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

export function addNamedItem(items: ListItem[], name: string, extra: Partial<ListItem> = {}): ListItem[] {
  const trimmed = name.trim();
  if (!trimmed) return items;
  const existing = items.find((item) => item.name.toLowerCase() === trimmed.toLowerCase());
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
