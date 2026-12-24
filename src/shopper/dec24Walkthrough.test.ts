import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { learnedReceiptLinesHtml, learnedSummaryHtml } from "../../public/shopper/receiptCopy.js";
import { MATCH_SEARCH_TIMEOUT, MATCH_SEARCH_TIMEOUT_MS } from "../../public/shopper/matchSheet.js";
import { profileSteps } from "../../public/shopper/profileOnboarding.js";

const ui = readFileSync(new URL("../../public/shopper/profileOnboardingUi.js", import.meta.url), "utf8");
const importer = readFileSync(new URL("../../public/shopper/import.js", import.meta.url), "utf8");
const match = readFileSync(new URL("../../public/shopper/matchSheet.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../../public/index.html", import.meta.url), "utf8");
const tokens = readFileSync(new URL("../../public/shopper/tokens.css", import.meta.url), "utf8");

describe("Dec 24 TestFlight regressions", () => {
  it("shows every parsed receipt line on the learned screen", () => {
    const lines = Array.from({ length: 12 }, (_, index) => ({
      name: index === 5 ? "Cookies" : `Item ${index + 1}`,
      brand: "",
      quantity: 1,
      price: 1.25,
      family: index === 5 ? "cookies" : "",
      label: index === 5 ? "Cookies" : "",
    }));
    const markup = learnedSummaryHtml([{ family: "cookies", label: "Cookies", mode: "brand", brand: "Oreo" }], { lines });
    assert.match(markup, /12 items from this order/);
    assert.equal((markup.match(/data-learned-line=/g) || []).length, 12);
    assert.match(learnedReceiptLinesHtml(lines), /Item 1/);
    assert.match(learnedReceiptLinesHtml(lines), /Cookies/);
  });

  it("keeps empty receipt submit on the same step with inline validation", () => {
    assert.match(ui, /Add a screenshot, PDF, or order text first/);
    assert.match(ui, /Read my receipts/);
    assert.doesNotMatch(ui, /next\.disabled = step\.id === "receipts" && !learned \? !receiptReady/);
  });

  it("handles clipboard files and empty paste on the receipt field", () => {
    assert.match(ui, /clipboardData/);
    assert.match(ui, /Upload the PDF or screenshot instead/);
  });

  it("does not hide the import file inputs from iOS", () => {
    assert.match(importer, /import-file-input/);
    assert.doesNotMatch(importer, /id="import-photo-input"[^>]*hidden/);
    assert.match(importer, /Reading the photo/);
    assert.match(importer, /No file was selected/);
  });

  it("times out a hung match search and shows a retry", () => {
    assert.equal(MATCH_SEARCH_TIMEOUT_MS, 8000);
    assert.match(MATCH_SEARCH_TIMEOUT, /too long/);
    assert.match(match, /MATCH_SEARCH_TIMEOUT/);
    assert.match(match, /match-spinner/);
    assert.match(match, /data-match-retry/);
  });

  it("ships the Phase 1 shell tokens and four tabs", () => {
    assert.deepEqual(
      profileSteps().map((step) => step.id),
      ["place", "receipts"]
    );
    assert.match(html, /data-tab="shop"/);
    assert.match(html, /data-tab="list"/);
    assert.match(html, /data-tab="compare"/);
    assert.match(html, /data-tab="account"/);
    assert.match(html, /id="app-version"/);
    assert.match(html, /id="drawer-title"[^>]*>Account</);
    assert.doesNotMatch(html, /<span class="menu-icon"[^>]*>ZIP<\/span>/);
    assert.doesNotMatch(html, /<span class="menu-icon"[^>]*>Aa<\/span>/);
    assert.match(tokens, /--savings:\s*#047857/);
    assert.match(tokens, /tabular-nums/);
    assert.match(tokens, /#1d4ed8/);
    assert.match(tokens, /:root\[data-resolved="dark"\][\s\S]*--accent:\s*#2563eb/);
    assert.match(tokens, /:root\[data-resolved="dark"\][\s\S]*--brand:\s*#3b82f6/);
  });

  it("retries the last import picker and times out similar-item fallback search", () => {
    assert.match(importer, /lastPicker === "file" \? "import-file" : "import-photo"/);
    assert.match(match, /loadAskTimed\(ask\)/);
    assert.match(ui, /paintStoreList\(\);\s*syncZipContinue\(\);/);
    assert.match(ui, /lockOnboardingScroll\(\);/);
  });
});
