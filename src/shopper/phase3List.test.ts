import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  addedToBannerCartCopy,
  compareHeroHtml,
  compareSegmentHtml,
  handoffStatusHtml,
  instoreHeaderHtml,
  listCompareCta,
  openItemsInWalmartLabel,
  sendItemsToCartLabel,
  splitListInput,
} from "../../public/shopper/phase3.js";
import { reviewCheckoutLabel } from "../../public/shopper/reviewStoreCard.js";

const html = readFileSync(new URL("../../public/index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../../public/shopper/phase3.css", import.meta.url), "utf8");
const app = readFileSync(new URL("../../public/app.js", import.meta.url), "utf8");

describe("Phase 3 List, Compare, handoff, and In-Store", () => {
  it("keeps a type-to-add field, escaped steppers, and a Compare CTA on List", () => {
    assert.match(html, /id="list-add"/);
    assert.match(html, /Add item or paste list/);
    assert.match(html, /id="plan-btn"/);
    assert.match(html, /id="list-starters"/);
    assert.match(app, /Decrease quantity of \$\{escapeHtml\(heading\.title\)\}/);
    assert.match(app, /splitListInput/);
    assert.deepEqual(splitListInput("bananas, milk\neggs"), ["bananas", "milk", "eggs"]);
    assert.equal(listCompareCta({ total: 42.18, savings: 11.4 }), "Compare Stores · Est. $42.18 · Save $11.40 →");
    assert.match(css, /grid-template-columns:\s*48px/);
    assert.match(css, /min-height:\s*44px/);
  });

  it("labels Kroger-family and Walmart cart buttons with banner names and counts", () => {
    assert.equal(sendItemsToCartLabel(9, "Ralphs"), "Send 9 items to Ralphs Cart");
    assert.equal(openItemsInWalmartLabel(4), "Open 4 items in Walmart Cart");
    assert.equal(
      reviewCheckoutLabel({
        storeName: "Kroger",
        displayName: "Ralphs",
        items: [{ quantity: 2 }, { quantity: 1 }],
        handoff: { action: { type: "kroger_cart" } },
      }),
      "Send 3 items to Ralphs Cart"
    );
    assert.equal(addedToBannerCartCopy(9, "Ralphs"), "9 items added to your Ralphs cart");
  });

  it("renders split savings, inline handoff, and the in-store header", () => {
    assert.match(compareSegmentHtml({ mode: "spread", splitStops: 2, splitSave: 11.4 }), /Cheapest Split \(2 stores\)/);
    assert.match(compareSegmentHtml({ mode: "spread", splitStops: 2, splitSave: 11.4 }), /Save \$11\.40/);
    assert.match(compareHeroHtml({ splitWins: true, savings: 11.4 }), /Save \$11\.40/);
    assert.match(compareHeroHtml({ splitWins: false, singleName: "Kroger" }), /1 store is already cheapest/);
    assert.match(
      compareHeroHtml({
        mode: "single",
        splitWins: true,
        savings: 1.67,
        singleName: "Walmart",
        splitTotal: 15.32,
        singleTotal: 16.99,
      }),
      /Single-store total at Walmart: \$16\.99/
    );
    assert.match(
      compareHeroHtml({
        mode: "single",
        splitWins: true,
        savings: 1.67,
        singleName: "Walmart",
        splitTotal: 15.32,
        singleTotal: 16.99,
      }),
      /Switch to split to save \$1\.67/
    );
    assert.doesNotMatch(
      compareHeroHtml({
        mode: "single",
        splitWins: true,
        savings: 1.67,
        singleName: "Walmart",
        splitTotal: 15.32,
        singleTotal: 16.99,
      }),
      /1 store is already cheapest/
    );
    assert.match(
      compareHeroHtml({ mode: "single", splitWins: false, savings: 0, singleName: "Kroger", splitTotal: 12, singleTotal: 12 }),
      /1 store is already cheapest/
    );
    assert.match(
      compareHeroHtml({ mode: "spread", splitWins: true, savings: 1.67, singleName: "Walmart", splitTotal: 15.32, singleTotal: 16.99 }),
      /Split \$15\.32 vs\. everything at Walmart \$16\.99/
    );
    assert.doesNotMatch(
      compareHeroHtml({
        mode: "single",
        splitWins: true,
        savings: 1.67,
        singleName: "Walmart",
        splitTotal: 15.32,
        singleTotal: 16.99,
        savedCopy: "You saved $1.67 using Grocery Gitter",
      }),
      /You saved \$1\.67 using Grocery Gitter/
    );
    assert.doesNotMatch(
      compareHeroHtml({
        mode: "spread",
        splitWins: true,
        savings: 1.67,
        singleName: "Walmart",
        splitTotal: 15.32,
        singleTotal: 16.99,
        savedCopy: "You saved $1.67 using Grocery Gitter",
      }),
      /You saved \$1\.67 using Grocery Gitter/
    );
    const card = handoffStatusHtml({
      kind: "kroger-ready",
      title: `9 items added to your Ralphs cart`,
      body: `<script>alert(1)</script>`,
      actions: [{ id: "open-cart", label: "Open Ralphs Cart", kind: "primary", href: "https://www.ralphs.com/cart" }],
    });
    assert.match(card, /id="handoff-status"/);
    assert.match(card, /Open Ralphs Cart/);
    assert.match(card, /href="https:\/\/www\.ralphs\.com\/cart"/);
    assert.doesNotMatch(card, /<script>/);
    assert.match(card, /&lt;script&gt;/);
    const blockedJs = handoffStatusHtml({
      kind: "kroger-ready",
      title: "Cart",
      actions: [{ id: "open-cart", label: "Open Cart", kind: "primary", href: "javascript:alert(1)" }],
    });
    assert.doesNotMatch(blockedJs, /href=/);
    assert.doesNotMatch(blockedJs, /javascript:/);
    const blockedHost = handoffStatusHtml({
      kind: "kroger-ready",
      title: "Cart",
      actions: [{ id: "open-cart", label: "Open Cart", kind: "primary", href: "https://evil.example/cart" }],
    });
    assert.doesNotMatch(blockedHost, /href=/);
    assert.doesNotMatch(blockedHost, /evil\.example/);
    assert.match(instoreHeaderHtml({ checked: 2, total: 8, subtotal: 19.4 }), /Done Shopping/);
    assert.match(html, /id="connect-sheet"/);
    assert.match(html, /id="handoff-return"/);
    assert.match(html, /id="cart-ready"/);
    assert.match(html, /id="walmart-return-check"/);
    assert.match(html, /id="store-return"/);
    assert.match(html, /id="trip-value"/);
    assert.match(css, /--savings/);
    assert.match(app, /showModal\(\)/);
  });
});
