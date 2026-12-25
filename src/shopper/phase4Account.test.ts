import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { allowedCouponHref, cartCouponCallout } from "../../public/shopper/cartCouponNote.js";
import { SHELL_CACHE } from "../../public/shopper/betaContext.js";

const html = readFileSync(new URL("../../public/index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../../public/shopper/phase4.css", import.meta.url), "utf8");
const app = readFileSync(new URL("../../public/app.js", import.meta.url), "utf8");
const guide = readFileSync(new URL("../../public/guide.js", import.meta.url), "utf8");

describe("Phase 4 Account, polish, and shell", () => {
  it("keeps Account grouped with theme, plan, legal, and the shell version", () => {
    assert.match(html, /id="theme-seg"/);
    assert.match(html, /data-theme-choice="system"/);
    assert.match(html, /data-theme-choice="light"/);
    assert.match(html, /data-theme-choice="dark"/);
    assert.match(html, /id="account-kroger-status"/);
    assert.match(html, /id="account-plan-status"/);
    assert.match(html, /id="account-allow-subs"/);
    assert.match(html, /support@grocerygitter\.org/);
    assert.match(html, /FIVE:25 ENTERPRISES, LLC/);
    assert.match(html, /id="app-version"/);
    assert.match(html, /id="list-trip-extras"/);
    assert.equal(SHELL_CACHE, "v111");
    assert.match(css, /min-height:\s*44px/);
    assert.match(app, /Switch to split|compareHeroHtml/);
  });

  it("allowlists Kroger-family coupon URLs and restores a covered guide prompt", () => {
    assert.equal(allowedCouponHref("https://www.ralphs.com/savings/cl/coupons/"), "https://www.ralphs.com/savings/cl/coupons/");
    assert.equal(allowedCouponHref("javascript:alert(1)"), "");
    assert.equal(allowedCouponHref("https://evil.example/savings/cl/coupons/"), "");
    assert.match(cartCouponCallout("Kroger", null, "Ralphs"), /Clip your Ralphs coupons first/);
    assert.match(guide, /Keep `current` so the/);
  });
});
