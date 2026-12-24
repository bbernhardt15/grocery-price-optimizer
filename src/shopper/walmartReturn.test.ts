import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  confirmWalmartCart,
  deferWalmartCart,
  markWalmartCartLeft,
  readWalmartCart,
  saveWalmartCartHandoff,
  walmartBannerHtml,
  walmartChecklistHtml,
  walmartResultHtml,
  walmartReturnDecision,
  walmartSentLines,
  walmartSummaryText,
  walmartUnsentNames,
} from "../../public/shopper/walmartReturn.js";

const app = readFileSync(new URL("../../public/app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../../public/index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../../public/styles.css", import.meta.url), "utf8");

function memory() {
  const values = new Map<string, string>();
  return {
    getItem(key: string) {
      return values.has(key) ? values.get(key)! : null;
    },
    setItem(key: string, value: string) {
      values.set(key, value);
    },
    removeItem(key: string) {
      values.delete(key);
    },
  };
}

const store = {
  storeName: "Walmart",
  items: [
    { lineId: "milk", name: "Great Value Milk", productId: "10450114", quantity: 1, priceSource: "catalog" },
    { lineId: "eggs", name: "Large Eggs", productId: "145051970", quantity: 2, priceSource: "kroger" },
    { lineId: "ad", name: "Weekly Ad Bread", productId: "999", quantity: 1, priceSource: "weekly_ad" },
    { lineId: "upc", name: "Seed Rice", productId: "012345678905", quantity: 1, priceSource: "catalog" },
  ],
};

describe("Walmart return checklist", () => {
  it("keeps only the lines the cart link can send", () => {
    const lines = walmartSentLines(store);
    assert.deepEqual(
      lines.map((line) => line.id),
      ["milk", "eggs"]
    );
    assert.equal(lines[1]?.quantity, 2);
    assert.deepEqual(walmartUnsentNames(store), ["Weekly Ad Bread", "Seed Rice"]);
  });

  it("shows a checklist, then an added and skipped summary after save", () => {
    const storage = memory();
    const pending = saveWalmartCartHandoff(storage, {
      lines: walmartSentLines(store),
      unsent: walmartUnsentNames(store),
      url: "https://www.walmart.com/sc/cart/addToCart?items=10450114,145051970|2",
      at: 5_000,
    });
    assert.equal(pending?.status, "pending");
    const checklist = walmartChecklistHtml(pending);
    assert.match(checklist, /data-walmart-line="milk"/);
    assert.match(checklist, /Great Value Milk/);
    assert.match(checklist, /Large Eggs x2/);
    assert.match(checklist, /checked/);

    const confirmed = confirmWalmartCart(storage, ["milk"], 6_000);
    assert.equal(confirmed?.status, "confirmed");
    assert.deepEqual(confirmed?.added, ["milk"]);
    assert.deepEqual(confirmed?.skipped, ["eggs"]);
    assert.equal(walmartSummaryText(confirmed), "Walmart cart: 1 added, 1 skipped");
    const result = walmartResultHtml(confirmed);
    assert.match(result, /<h3>Added<\/h3>/);
    assert.match(result, /Great Value Milk/);
    assert.match(result, /<h3>Skipped<\/h3>/);
    assert.match(result, /Large Eggs x2/);
    assert.match(result, /Left off the link/);
    assert.match(walmartBannerHtml(confirmed), /Walmart cart: 1 added, 1 skipped/);
    assert.equal(walmartReturnDecision(confirmed, { source: "visibility" }).show, false);
  });

  it("leaves the trip unmarked when the shopper skips, dismisses, or never confirms", () => {
    const storage = memory();
    saveWalmartCartHandoff(storage, { lines: walmartSentLines(store), at: 8_000 });
    assert.equal(walmartReturnDecision(readWalmartCart(storage, 8_100), { source: "boot" }).show, true);
    assert.equal(walmartReturnDecision(readWalmartCart(storage, 8_100), { source: "focus" }).show, false);

    markWalmartCartLeft(storage, 8_200);
    const left = readWalmartCart(storage, 8_200);
    assert.equal(left?.left, true);
    assert.equal(walmartReturnDecision(left, { source: "visibility" }).show, true);
    assert.equal(walmartReturnDecision(left, { source: "pageshow" }).show, true);
    assert.equal(walmartReturnDecision(left, { source: "focus" }).show, true);

    const skipped = deferWalmartCart(storage, "skip", 8_300);
    assert.equal(skipped?.status, "deferred");
    assert.deepEqual(skipped?.added, []);
    assert.deepEqual(skipped?.skipped, []);
    assert.equal(walmartReturnDecision(skipped, { source: "visibility" }).show, false);
    assert.equal(walmartReturnDecision(skipped, { source: "reopen" }).show, true);
    assert.match(walmartBannerHtml(skipped), /Review sent lines/);

    const dismissed = deferWalmartCart(storage, "dismiss", 8_400);
    assert.equal(dismissed?.status, "deferred");
    assert.equal(readWalmartCart(storage, 8_400)?.lines.length, 2);
  });

  it("wires the return sheet, banner, and pending restore into the shopper app", () => {
    assert.match(html, /id="walmart-return-check"/);
    assert.match(html, /id="walmart-return-skip"[^>]*>Skip</);
    assert.match(html, /id="walmart-return-dismiss"[^>]*>Dismiss</);
    assert.match(app, /saveWalmartCartHandoff/);
    assert.match(app, /maybeShowWalmartReturn\("boot"\)/);
    assert.match(app, /maybeShowWalmartReturn\("pageshow"\)/);
    assert.match(app, /maybeShowWalmartReturn\("focus"\)/);
    assert.match(app, /markWalmartCartLeft/);
    assert.match(app, /walmartBannerNow/);
    assert.match(css, /\.walmart-check-list/);
    assert.match(css, /#walmart-return-check\.handoff-sheet\[open\]/);
    assert.match(css, /:root\[data-resolved="dark"\]/);
  });
});
