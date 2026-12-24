import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { ESTIMATE_NOTE } from "../../public/shopper/calmPlan.js";
import { reviewStoreCardHtml } from "../../public/shopper/reviewStoreCard.js";
import { SHELL_CACHE } from "../../public/shopper/betaContext.js";

const app = readFileSync(new URL("../../public/app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../../public/index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../../public/styles.css", import.meta.url), "utf8");
const reviewCss = readFileSync(new URL("../../public/shopper/review.css", import.meta.url), "utf8");
const sw = readFileSync(new URL("../../public/sw.js", import.meta.url), "utf8");

describe("bundle 6 loyalty estimate and before-tax gaps", () => {
  it("bumps the shopper shell to v109", () => {
    assert.equal(SHELL_CACHE, "v109");
    assert.match(sw, /grocery-gitter-shell-v109/);
    assert.match(html, /bundles\/app\.v109\.js/);
    assert.match(html, /styles\.css\?v=shelf-3/);
    assert.match(html, /review\.css\?v=review-3/);
  });

  it("keeps loyalty and fuel as a shopper estimate, never mixed into shelf totals", () => {
    assert.match(app, /loyaltyEstimateFieldsHtml/);
    assert.match(app, /loyaltyEstimateDisplayHtml/);
    assert.match(app, /saveLoyaltyEstimate/);
    assert.match(app, /storeLoyaltyLineHtml/);
    assert.match(css, /\.your-estimate/);
    assert.match(css, /\.loyalty-estimate/);
    const card = reviewStoreCardHtml({
      name: "Kroger",
      countLabel: "2 lines",
      total: "$5.19",
      extraHtml: `<p class="your-estimate-line">Your estimate: $2.50</p>`,
      actionHtml: "",
      itemsHtml: "",
    });
    assert.match(card, /\$5\.19/);
    assert.match(card, /before tax/);
    assert.match(card, /Your estimate: \$2\.50/);
    assert.equal(card.includes("$7.69"), false);
  });

  it("fills remaining before-tax labels and keeps Bundle 1 copy", () => {
    assert.match(html, /Estimated total <span class="before-tax">before tax<\/span>/);
    assert.match(app, /before tax/);
    assert.match(app, /Subtotal <span class="before-tax">before tax<\/span>/);
    assert.match(app, /Store total <span class="before-tax">before tax<\/span>/);
    assert.equal(ESTIMATE_NOTE, "Prices are estimates, before tax. Not a receipt.");
    assert.match(reviewCss, /\.review-store-meta/);
    assert.match(html, /id="cart-ready-minimum"/);
    assert.match(html, /<div id="cart-ready-minimum"><\/div>/);
  });

  it("warns on pickup or delivery minimums only from a shopper reminder", () => {
    assert.match(app, /orderMinimumFieldsHtml/);
    assert.match(app, /orderMinimumWarningHtml/);
    assert.match(app, /handoffMinimumHtml/);
    assert.match(app, /orderMinimumNoteHtml/);
    assert.match(css, /\.order-min-warn/);
    assert.doesNotMatch(app, /Kroger minimum is \$35|Walmart order minimum/i);
  });
});
