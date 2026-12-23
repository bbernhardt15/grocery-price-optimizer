import { listItemTitle } from "./familyTile.js";

function norm(value) {
  return String(value || "").trim().toLowerCase();
}

export function planLineName(entry) {
  return String(entry?.product?.catalogName || entry?.product?.name || "").trim();
}

export function expectedLineId(entry, index) {
  return `${index}:${planLineName(entry).toLowerCase()}`;
}

export function planItemAmount(item, quantity) {
  const qty = Math.max(1, Math.floor(Number(quantity) || 1));
  const unit = Number(item?.price);
  const plannedQty = Math.max(1, Math.floor(Number(item?.quantity) || 1));
  const amount =
    plannedQty === qty && Number(item?.itemTotal) > 0
      ? Number(item.itemTotal)
      : Number.isFinite(unit) && unit > 0
        ? unit * qty
        : 0;
  return amount > 0 ? Math.round(amount * 100) / 100 : 0;
}

function planItems(stores) {
  const items = [];
  for (const store of stores || []) {
    for (const item of store.items || []) items.push(item);
  }
  return items;
}

function fallbackHit(entry, item) {
  const title = listItemTitle(entry?.product).title.trim().toLowerCase();
  const name = norm(entry?.product?.name || entry?.product?.familyName || entry?.product?.catalogName);
  const id = norm(entry?.itemId || entry?.product?.id);
  const keys = [item.lineId, item.query, item.name, item.title, item.productId, item.id]
    .map((value) => norm(value))
    .filter(Boolean);
  return keys.includes(title) || (name && keys.includes(name)) || (id && keys.includes(id));
}

/** Match a list row to its plan price. lineId / list index win over a shared display title. */
export function matchPlanLinePrice(entry, stores, index) {
  const quantity = Math.max(1, Math.floor(Number(entry?.quantity) || 1));
  const items = planItems(stores);
  const expected = expectedLineId(entry, index);
  const prefix = Number.isInteger(index) && index >= 0 ? `${index}:` : "";

  const byLineId = items.find((item) => norm(item.lineId) === expected);
  if (byLineId) {
    const amount = planItemAmount(byLineId, quantity);
    if (amount > 0) return amount;
  }

  if (prefix) {
    const byIndex = items.find((item) => norm(item.lineId).startsWith(prefix));
    if (byIndex) {
      const amount = planItemAmount(byIndex, quantity);
      if (amount > 0) return amount;
    }
  }

  for (const item of items) {
    if (!fallbackHit(entry, item)) continue;
    const amount = planItemAmount(item, quantity);
    if (amount > 0) return amount;
  }
  return 0;
}
