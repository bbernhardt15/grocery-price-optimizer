import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { locationPillLabel, savingsBadgeHtml, shopQtyHtml } from "../../public/shopper/shopPhase2.js";
import { bannerForZip, displayKrogerBannerName } from "../../public/shopper/krogerBanners.js";

const html = readFileSync(new URL("../../public/index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../../public/shopper/shopPhase2.css", import.meta.url), "utf8");
const app = readFileSync(new URL("../../public/app.js", import.meta.url), "utf8");
const importCss = readFileSync(new URL("../../public/shopper/import.css", import.meta.url), "utf8");
const onboard = readFileSync(new URL("../../public/shopper/profileOnboardingUi.js", import.meta.url), "utf8");

describe("Phase 2 Shop experience", () => {
  it("keeps search, aisle pills, and the ZIP pill on Shop", () => {
    assert.match(html, /id="search"/);
    assert.match(html, /id="shop-zip-pill"/);
    assert.match(html, /id="shop-scan"/);
    assert.match(html, /id="buy-again"/);
    assert.match(html, /id="dept-chips"/);
    assert.match(html, /id="app-version"/);
    assert.doesNotMatch(html, /id="browse-panel" hidden/);
    assert.match(css, /grid-template-columns:\s*repeat\(2/);
    assert.match(css, /\.shop-plus/);
    assert.match(app, /shopQtyHtml/);
    assert.match(app, /openProduct/);
    assert.match(app, /class="card-media"/);
    assert.match(app, /data-quick-add/);
    assert.match(app, /if \(flowStep === "add"\) void loadPage\(true\);/);
  });

  it("morphs quick-add into a quantity pill and hides an empty Buy It Again rail", () => {
    assert.match(shopQtyHtml({ id: "milk", title: "Milk", quantity: 1, added: false }), /data-quick-add="milk"/);
    assert.match(shopQtyHtml({ id: "milk", title: "Milk", quantity: 2, added: true }), /shop-stepper/);
    assert.match(shopQtyHtml({ id: "milk", title: "Milk", quantity: 2, added: true }), />2</);
    assert.equal(locationPillLabel("45103", ["Kroger", "Walmart"]), "45103 · Kroger + Walmart ▾");
    assert.equal(locationPillLabel("90012", ["Ralphs", "Walmart"]), "90012 · Ralphs + Walmart ▾");
    assert.match(shopQtyHtml({ id: "milk", title: `Milk "sale" <b>`, quantity: 1, added: false }), /Milk &quot;sale&quot; &lt;b&gt;/);
    assert.match(app, /productDialog\.showModal\(\)/);
    assert.match(app, /event\.key === "Escape"/);
    assert.match(css, /\.detail-cta/);
    assert.match(css, /#product-dialog \.price/);
    assert.match(css, /scroll-padding-bottom/);
    assert.match(app, /host\.hidden = items\.length === 0/);
  });

  it("shows a savings badge when Kroger and Walmart prices differ", () => {
    const htmlBadge = savingsBadgeHtml({
      offers: [
        { storeName: "Kroger", price: 3.49 },
        { storeName: "Walmart", price: 4.19 },
      ],
    });
    assert.match(htmlBadge, /Save \$0\.70/);
  });

  it("hides Get started after a valid ZIP and keeps import Find contrast", () => {
    assert.match(onboard, /start\.hidden = Boolean\(five\) && !blocked/);
    assert.doesNotMatch(importCss, /#import-find \{[^}]*background:\s*var\(--bg\)/);
  });

  it("maps ZIP banners for shopper display", () => {
    assert.equal(bannerForZip("90012").name, "Ralphs");
    assert.equal(displayKrogerBannerName("Kroger", "Ralphs"), "Ralphs");
    assert.equal(displayKrogerBannerName("Walmart", "Ralphs"), "Walmart");
  });
});
