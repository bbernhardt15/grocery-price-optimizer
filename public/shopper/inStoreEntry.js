/**
 * In-store opens at the top. Skeleton rows are the same height as a
 * walking line so the list does not jump when prices land.
 */

export const SHOP_ROW_MIN_PX = 64;

function escapeText(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** @param {number} itemCount */
export function inStoreSkeletonCount(itemCount) {
  const count = Math.floor(Number(itemCount) || 0);
  return Math.max(1, count || 6);
}

/**
 * @param {number} itemCount
 */
export function inStoreLayout(itemCount) {
  const count = inStoreSkeletonCount(itemCount);
  const row = { minHeight: SHOP_ROW_MIN_PX, height: SHOP_ROW_MIN_PX };
  return {
    count,
    rows: Array.from({ length: count }, () => ({ ...row })),
  };
}

/** @param {number} itemCount */
export function inStoreSkeletonHtml(itemCount) {
  const layout = inStoreLayout(itemCount);
  const rows = layout.rows
    .map(
      (row, index) =>
        `<div class="shop-skel-row" data-shop-skel="${index}" style="min-height:${row.minHeight}px;height:${row.height}px"></div>`
    )
    .join("");
  return `<div class="shop-skel" data-shop-skel-count="${layout.count}" aria-busy="true" aria-label="${escapeText("Loading the store list")}">${rows}</div>`;
}

/** Scroll target for a tab entry and the paint that follows it. */
export function inStoreEntryScroll() {
  return { x: 0, y: 0, again: "animation-frame" };
}

/**
 * True when the follow-up frame should pin the page back to the top.
 * WebKit can restore the pre-entry offset exactly, only part of the way,
 * or clamp it to a shorter page. A later scroll past that entry offset
 * is left alone.
 * @param {number} now
 * @param {number} entryFrom
 */
export function entryScrollShouldRepin(now, entryFrom) {
  const y = Math.max(0, Number(now) || 0);
  const from = Math.max(0, Number(entryFrom) || 0);
  if (y <= 8) return true;
  return from > 8 && y <= from + 8;
}

/**
 * Pin the page to the top on tab entry, then once more on the next frame
 * in case WebKit restores the previous offset. A later scroll, such as
 * opening a match sheet, must keep that offset if the follow-up frame is late.
 * @param {(x: number, y: number) => void} scrollTo
 * @param {(fn: () => void) => void} [frame]
 * @param {() => number} [readScroll]
 * @param {number} [entryFrom]
 */
export function applyInStoreScroll(scrollTo, frame, readScroll, entryFrom) {
  const target = inStoreEntryScroll();
  const from = Math.max(0, Number(entryFrom) || 0);
  scrollTo(target.x, target.y);
  const follow = typeof frame === "function" ? frame : (fn) => fn();
  follow(() => {
    if (typeof readScroll === "function" && !entryScrollShouldRepin(readScroll(), from)) return;
    scrollTo(target.x, target.y);
  });
}
