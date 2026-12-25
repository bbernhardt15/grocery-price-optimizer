import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { SHELL_CACHE } from "../../public/shopper/betaContext.js";

const app = readFileSync(new URL("../../public/app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../../public/index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../../public/shopper/shopPhase2.css", import.meta.url), "utf8");
const guide = readFileSync(new URL("../../public/guide.js", import.meta.url), "utf8");

describe("Dec 25 live-shell hotfix", () => {
  it("keeps Account selected after Start a new trip and Clear trip", () => {
    assert.match(app, /closeDrawer\(\{\s*keepTab:\s*true\s*\}\)/);
    assert.match(app, /if \(!options\.keepTab && document\.body\.dataset\.tab === "account"\)/);
    assert.match(app, /if \(document\.body\.dataset\.tab === "account"\) \{\s*renderEstimate\(\);/);
  });

  it("waits for list hydration before the Gitter card can swap lines", () => {
    assert.match(app, /hydrating:\s*!guideHydrated/);
    assert.match(app, /guideHydrated = true/);
    assert.match(guide, /hydrating:\s*Boolean\(\(deps\.getState\?\.\(\) \|\| \{\}\)\.hydrating\)/);
  });

  it("reserves Shop chip and status height and bumps the visible shell to v113", () => {
    assert.match(css, /#dept-chips[\s\S]*min-height:\s*48px/);
    assert.match(css, /#coverage-banner[\s\S]*min-height:\s*2\.5em/);
    assert.equal(SHELL_CACHE, "v113");
    assert.match(html, /id="app-version"/);
    assert.match(html, />v113</);
  });
});
