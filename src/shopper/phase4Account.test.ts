import assert from "node:assert/strict";
import { createReadStream, existsSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
import { allowedCouponHref, cartCouponCallout } from "../../public/shopper/cartCouponNote.js";
import { SHELL_CACHE } from "../../public/shopper/betaContext.js";

const html = readFileSync(new URL("../../public/index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../../public/shopper/phase4.css", import.meta.url), "utf8");
const app = readFileSync(new URL("../../public/app.js", import.meta.url), "utf8");
const publicDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../public");

function chromeExecutable(): string {
  const candidates = [
    process.env.PUPPETEER_EXECUTABLE_PATH,
    process.env.CHROME_PATH,
    "/usr/local/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/google-chrome",
  ].filter((value): value is string => Boolean(value));
  const found = candidates.find((candidate) => existsSync(candidate));
  if (!found) throw new Error("Chrome is required for the guide mount test");
  return found;
}

describe("Phase 4 Account, polish, and shell", () => {
  it("keeps Account grouped with theme, plan, legal, and the shell version", () => {
    assert.match(html, /id="theme-seg"/);
    assert.match(html, /id="theme-label">Appearance</);
    assert.doesNotMatch(html, /id="theme-btn"/);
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
    assert.equal(SHELL_CACHE, "v112");
    assert.match(css, /min-height:\s*44px/);
    assert.match(app, /list-trip-extras/);
    assert.match(app, /extras\.open = true/);
  });

  it("allowlists Kroger-family coupon URLs and rejects unsafe coupon hrefs", () => {
    assert.equal(allowedCouponHref("https://www.ralphs.com/savings/cl/coupons/"), "https://www.ralphs.com/savings/cl/coupons/");
    assert.equal(allowedCouponHref("https://www.kroger.com/savings/cl/coupons/"), "https://www.kroger.com/savings/cl/coupons/");
    assert.equal(allowedCouponHref("https://www.walmart.com/walmartcash"), "https://www.walmart.com/walmartcash");
    assert.equal(allowedCouponHref("javascript:alert(1)"), "");
    assert.equal(allowedCouponHref("data:text/html,hi"), "");
    assert.equal(allowedCouponHref("http://www.ralphs.com/savings/cl/coupons/"), "");
    assert.equal(allowedCouponHref("https://user:pass@www.ralphs.com/savings/cl/coupons/"), "");
    assert.equal(allowedCouponHref("https://www.ralphs.com:8443/savings/cl/coupons/"), "");
    assert.equal(allowedCouponHref("https://www.ralphs.com/account"), "");
    assert.equal(allowedCouponHref("https://www.ralphs.com./savings/cl/coupons/"), "");
    assert.equal(allowedCouponHref("https://www.ralphs.com.evil.com/savings/cl/coupons/"), "");
    assert.equal(allowedCouponHref("https://evilralphs.com/savings/cl/coupons/"), "");
    assert.equal(allowedCouponHref("https://evil.example/savings/cl/coupons/"), "");
    assert.match(cartCouponCallout("Kroger", null, "Ralphs"), /Clip your Ralphs coupons first/);
  });

  it("keeps the covered guide prompt and clears it only on dismiss", { timeout: 30_000 }, async () => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url || "/", "http://127.0.0.1");
      const rel = decodeURIComponent(url.pathname === "/" ? "/guide-mount.html" : url.pathname);
      if (rel === "/guide-mount.html") {
        res.setHeader("Content-Type", "text/html");
        res.end(`<!DOCTYPE html><html><body>
          <input id="search" />
          <script type="module">
            import { mountGuide } from "/guide.js";
            window.__guide = mountGuide({
              getState: () => ({ step: "add", itemCount: 0, listNames: [], usuals: [], unfound: [] }),
            });
          </script>
        </body></html>`);
        return;
      }
      const file = path.normalize(path.join(publicDir, rel));
      if (!file.startsWith(publicDir)) {
        res.writeHead(403);
        res.end();
        return;
      }
      const stream = createReadStream(file);
      stream.on("error", () => {
        res.writeHead(404);
        res.end();
      });
      res.setHeader("Content-Type", file.endsWith(".js") ? "text/javascript" : "text/html");
      stream.pipe(res);
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const browser = await puppeteer.launch({
      executablePath: chromeExecutable(),
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
    });
    try {
      const page = await browser.newPage();
      await page.goto(origin, { waitUntil: "networkidle0" });
      await page.waitForSelector("#gitter-guide:not([hidden])");
      const first = await page.$eval(".gitter-guide-line", (node) => node.textContent || "");
      assert.ok(first.length > 0);
      await page.focus("#search");
      await page.evaluate(() => window.__guide.sync());
      const covered = await page.evaluate(() => {
        const host = document.getElementById("gitter-guide");
        return {
          hidden: Boolean(host?.hidden),
          moment: host?.dataset.moment || "",
          line: document.querySelector(".gitter-guide-line")?.textContent || "",
        };
      });
      assert.equal(covered.hidden, true);
      assert.equal(covered.moment, "welcome");
      assert.equal(covered.line, first);
      await page.$eval("#search", (node) => node.blur());
      await page.evaluate(() => window.__guide.sync());
      await page.waitForSelector("#gitter-guide:not([hidden])");
      assert.equal(await page.$eval(".gitter-guide-line", (node) => node.textContent || ""), first);
      await page.click("[data-guide-dismiss]");
      const dismissed = await page.evaluate(() => {
        const host = document.getElementById("gitter-guide");
        return {
          hidden: Boolean(host?.hidden),
          moment: host?.dataset.moment || "",
          line: document.querySelector(".gitter-guide-line")?.textContent || "",
        };
      });
      assert.equal(dismissed.hidden, true);
      assert.equal(dismissed.line, "");
    } finally {
      await browser.close();
      server.close();
    }
  });
});

