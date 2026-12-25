import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

describe("native launch scripts and docs", () => {
  it("builds the Sentry client before the frontend bundle on every Capacitor sync", () => {
    const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
      scripts: Record<string, string>;
    };
    const sentryThenFrontend = "node scripts/build-sentry-client.mjs && node scripts/build-frontend.mjs && node scripts/build-web.mjs";
    assert.equal(pkg.scripts["cap:sync"]?.startsWith(sentryThenFrontend), true);
    assert.equal(pkg.scripts["cap:sync:ios"]?.startsWith(sentryThenFrontend), true);
    assert.equal(pkg.scripts["cap:sync:android"]?.startsWith(sentryThenFrontend), true);
    assert.match(pkg.scripts["cap:sync:ios"] || "", /cap-sync\.mjs ios$/);
    assert.match(pkg.scripts["cap:sync:android"] || "", /cap-sync\.mjs android$/);
  });

  it("points store listing docs at the live custom domain and keeps the Kroger callback on Railway", () => {
    const appStore = readFileSync(new URL("../docs/APP_STORE.md", import.meta.url), "utf8");
    const kit = readFileSync(new URL("../docs/STORE_SUBMISSION_KIT.md", import.meta.url), "utf8");
    const accounts = readFileSync(new URL("../docs/ACCOUNTS.md", import.meta.url), "utf8");
    assert.match(appStore, /https:\/\/www\.grocerygitter\.org\/privacy/);
    assert.match(appStore, /support@grocerygitter\.org/);
    assert.match(appStore, /FIVE:25 ENTERPRISES, LLC/);
    assert.match(appStore, /6809 Main St #1106, Cincinnati, OH 45244/);
    assert.match(appStore, /proj6629c6e9/);
    assert.match(appStore, /app02311cc697/);
    assert.match(appStore, /appc33eaf6533/);
    assert.match(appStore, /notify\.grocerygitter\.org/);
    assert.match(kit, /https:\/\/www\.grocerygitter\.org\/privacy/);
    assert.match(accounts, /https:\/\/www\.grocerygitter\.org\/api\/auth\/apple\/callback/);
    assert.match(
      readFileSync(new URL("../docs/APP_STORE.md", import.meta.url), "utf8"),
      /https:\/\/grocery-price-optimizer-production\.up\.railway\.app\/api\/kroger\/oauth\/callback/
    );
  });

  it("keeps account deletion and optional sign-in on the shopper settings sheet", () => {
    const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
    assert.match(html, /id="sign-in-apple"/);
    assert.match(html, /id="sign-in-google"/);
    assert.match(html, /id="magic-link-form"/);
    assert.match(html, /Delete my data/);
    assert.match(html, /id="delete-account-btn"[^>]*>Delete my account and data/);
    assert.match(html, /Type DELETE to confirm/);
  });
});
