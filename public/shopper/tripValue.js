/**
 * What the trip saved, and the running total kept on the account profile.
 */

function money(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return "";
  return value.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function round(amount) {
  return Math.round(Number(amount) * 100) / 100;
}

/**
 * @param {{ savings?: { lifetimeCents?: number, usualStore?: string } } | null | undefined} profile
 * @param {number} dollars
 */
export function addLifetimeSavings(profile, dollars) {
  const current = Math.max(0, Math.floor(Number(profile?.savings?.lifetimeCents) || 0));
  const add = Math.max(0, Math.round(Number(dollars) * 100));
  return {
    lifetimeCents: current + add,
    usualStore: String(profile?.savings?.usualStore || ""),
  };
}

/** @param {number} cents */
export function lifetimeLabel(cents) {
  const dollars = Math.max(0, Math.floor(Number(cents) || 0)) / 100;
  return money(dollars);
}

/**
 * @param {{
 *   stores?: Array<{ storeName?: string, subtotal?: number, items?: object[] }>,
 *   planTotal?: number,
 *   singleStore?: { storeName?: string, total?: number } | null,
 *   usualStore?: string,
 *   usualTotal?: number | null,
 *   lifetimeCents?: number,
 *   marks?: Record<string, string>,
 * }} input
 */
export function tripValueSummary(input = {}) {
  const stores = (input.stores || [])
    .filter((store) => (store.items || []).length)
    .map((store) => ({
      storeName: store.storeName || "Store",
      subtotal: round(store.subtotal),
      items: (store.items || []).map((item) => {
        const id = String(item?.lineId || "");
        const mark = input.marks?.[id] || "sent";
        return {
          lineId: id,
          name: String(item?.name || "Item"),
          quantity: Math.max(1, Math.floor(Number(item?.quantity) || 1)),
          storeName: store.storeName || "Store",
          status: mark === "confirmed" ? "Confirmed" : mark === "bought" ? "Bought" : "Sent to cart",
        };
      }),
    }));
  const paid = round(input.planTotal ?? stores.reduce((sum, store) => sum + Number(store.subtotal || 0), 0));
  const single = input.singleStore && Number(input.singleStore.total) > 0 ? input.singleStore : null;
  const savedVsSingle = single ? round(Math.max(0, Number(single.total) - paid)) : 0;
  const usualTotal = Number(input.usualTotal);
  const usualStore = String(input.usualStore || "");
  const savedVsUsual = usualStore && Number.isFinite(usualTotal) && usualTotal > 0 ? round(Math.max(0, usualTotal - paid)) : 0;
  return {
    stores,
    paid,
    paidLabel: money(paid),
    singleStore: single?.storeName || "",
    singleTotalLabel: single ? money(single.total) : "",
    savedVsSingle,
    savedVsSingleLabel: savedVsSingle > 0 ? money(savedVsSingle) : "",
    usualStore,
    savedVsUsual,
    savedVsUsualLabel: savedVsUsual > 0 ? money(savedVsUsual) : "",
    lifetimeLabel: lifetimeLabel(input.lifetimeCents),
  };
}

function foldMatch(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/['’]/g, "'")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9'%. ]+/g, " ")
    .replace(/\b\d+(?:\.\d+)?\s*(?:fl|oz|lb|lbs|ct|pk|pack|count|ml|g)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function namesClose(left, right) {
  if (!left || !right) return false;
  if (left === right) return true;
  if (left.length < 4 || right.length < 4) return false;
  return left.includes(right) || right.includes(left);
}

function digits(value) {
  return String(value || "").replace(/\D/g, "");
}

function plannedLineCents(line) {
  const qty = Math.max(1, Math.min(99, Math.floor(Number(line?.quantity) || 1)));
  const itemTotal = Number(line?.itemTotal);
  if (Number.isFinite(itemTotal) && itemTotal >= 0) return Math.round(itemTotal * 100);
  const cents = Number(line?.priceCents);
  if (Number.isFinite(cents) && cents >= 0) return Math.round(cents);
  const price = Number(line?.price);
  if (Number.isFinite(price) && price >= 0) return Math.round(price * qty * 100);
  return null;
}

function paidLineCents(line) {
  if (line?.price == null || line?.price === "") return null;
  const price = Number(line.price);
  if (!Number.isFinite(price) || price < 0) return null;
  const qty = Math.max(1, Math.min(99, Math.floor(Number(line?.quantity) || 1)));
  return Math.round(price * qty * 100);
}

function unmatchedProofNote(unmatchedPlanned, unmatchedPaid, missingPaidPrice) {
  const parts = [];
  if (unmatchedPlanned === 1) parts.push("1 planned item was not on the order history");
  else if (unmatchedPlanned > 1) parts.push(`${unmatchedPlanned} planned items were not on the order history`);
  if (unmatchedPaid === 1) parts.push("1 order-history item was not on the plan");
  else if (unmatchedPaid > 1) parts.push(`${unmatchedPaid} order-history items were not on the plan`);
  if (missingPaidPrice === 1) parts.push("1 matched item had no paid price");
  else if (missingPaidPrice > 1) parts.push(`${missingPaidPrice} matched items had no paid price`);
  if (!parts.length) return "";
  return `${parts.join(". ")}. Those lines are left out of the totals.`;
}

/**
 * Compare paid digital-order lines with the planned trip, line by line.
 * Unmatched lines stay out of the subtotals.
 * @param {object[]} planned
 * @param {object[]} paid
 */
export function reconcilePaidToPlanned(planned, paid) {
  const planRows = (planned || []).filter((line) => String(line?.name || "").trim());
  const paidRows = (paid || []).filter((line) => String(line?.name || "").trim());
  const used = new Set();
  const matches = [];
  let unmatchedPlanned = 0;
  let missingPaidPrice = 0;

  for (const plan of planRows) {
    const planUpc = digits(plan.upc);
    const planName = foldMatch(`${plan.brand || ""} ${plan.name || ""}`);
    let hit = -1;
    if (planUpc) {
      hit = paidRows.findIndex((row, index) => !used.has(index) && digits(row.upc) === planUpc);
    }
    if (hit < 0) {
      hit = paidRows.findIndex((row, index) => !used.has(index) && namesClose(planName, foldMatch(`${row.brand || ""} ${row.name || ""}`)));
    }
    if (hit < 0) {
      unmatchedPlanned += 1;
      continue;
    }
    used.add(hit);
    const paidLine = paidRows[hit];
    const plannedCents = plannedLineCents(plan);
    const paidCents = paidLineCents(paidLine);
    if (plannedCents == null || paidCents == null) {
      missingPaidPrice += 1;
      continue;
    }
    matches.push({
      name: String(plan.name || paidLine.name || "Item").trim().slice(0, 80),
      plannedQty: Math.max(1, Math.min(99, Math.floor(Number(plan.quantity) || 1))),
      paidQty: Math.max(1, Math.min(99, Math.floor(Number(paidLine.quantity) || 1))),
      plannedCents,
      paidCents,
      varianceCents: paidCents - plannedCents,
    });
  }

  const unmatchedPaid = paidRows.length - used.size;
  const plannedSubtotalCents = matches.reduce((sum, row) => sum + row.plannedCents, 0);
  const paidSubtotalCents = matches.reduce((sum, row) => sum + row.paidCents, 0);
  return {
    matchedLines: matches.length,
    plannedSubtotalCents,
    paidSubtotalCents,
    varianceCents: paidSubtotalCents - plannedSubtotalCents,
    unmatchedPlanned,
    unmatchedPaid,
    unmatchedNote: unmatchedProofNote(unmatchedPlanned, unmatchedPaid, missingPaidPrice),
    matches,
  };
}

/** Flatten a past-trip receipt into planned lines for reconciliation. */
export function plannedLinesFromTrip(receipt) {
  const lines = [];
  for (const store of receipt?.stores || []) {
    for (const item of store.items || []) {
      if (!item?.name) continue;
      lines.push({
        name: item.name,
        brand: item.brand || "",
        quantity: item.quantity,
        upc: item.upc || "",
        priceCents: item.priceCents,
        price: item.price,
        itemTotal: item.itemTotal,
      });
    }
  }
  return lines;
}

/**
 * Total if every line were bought at one named store. Null when that store
 * does not carry the whole list.
 * @param {object[]} lines
 * @param {string} storeName
 */
export function totalAtStore(lines, storeName) {
  const wanted = String(storeName || "").trim().toLowerCase();
  if (!wanted) return null;
  let total = 0;
  for (const line of lines || []) {
    const quantity = Math.max(1, Math.floor(Number(line?.quantity) || 1));
    const offers = line?.offers || [];
    const hit = offers.find((offer) => String(offer?.storeName || "").trim().toLowerCase() === wanted && Number(offer?.price) > 0);
    const own = String(line?.storeName || "").trim().toLowerCase() === wanted ? Number(line?.price) : NaN;
    const price = hit ? Number(hit.price) : own;
    if (!Number.isFinite(price) || price <= 0) return null;
    total += price * quantity;
  }
  return lines?.length ? round(total) : null;
}
