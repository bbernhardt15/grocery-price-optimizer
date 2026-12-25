import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import app from "../app";
import { SHELL_VERSION } from "../buildInfo";

describe("shopper shell serving", () => {
  let server: http.Server;
  let origin: string;

  before(async () => {
    const legacy = spawnSync(process.execPath, [fileURLToPath(new URL("../../scripts/build-frontend.mjs", import.meta.url))], {
      stdio: "pipe",
    });
    assert.equal(legacy.status, 0, legacy.stderr.toString() || legacy.stdout.toString());
    const web = spawnSync(process.execPath, [fileURLToPath(new URL("../../scripts/build-web.mjs", import.meta.url))], {
      stdio: "pipe",
    });
    assert.equal(web.status, 0, web.stderr.toString() || web.stdout.toString());
    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", () => resolve());
    });
    const { port } = server.address() as AddressInfo;
    origin = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  it("serves the new shopper shell at / and keeps HTML and the worker fresh", async () => {
    const html = await fetch(`${origin}/`);
    assert.equal(html.status, 200);
    assert.match(html.headers.get("cache-control") || "", /no-store/);
    const page = await html.text();
    assert.match(page, /Grocery Gitter/);
    assert.match(page, /\/assets\//);
    assert.doesNotMatch(page, /bundles\/app\./);
    assert.doesNotMatch(page, /Themed lists/);

    const asset = page.match(/\/assets\/[^"]+\.js/);
    assert.ok(asset, "expected a hashed Vite script");
    const bundle = await fetch(`${origin}${asset[0]}`);
    assert.equal(bundle.status, 200);
    assert.equal(bundle.headers.get("cache-control"), "public, max-age=31536000, immutable");

    const sw = await fetch(`${origin}/sw.js`);
    assert.equal(sw.status, 200);
    assert.match(sw.headers.get("cache-control") || "", /no-cache/);
    const worker = await sw.text();
    assert.match(worker, /grocery-gitter-next-v113/);
  });

  it("keeps the legacy shell on /legacy and still serves versioned bundles", async () => {
    const html = await fetch(`${origin}/legacy`);
    assert.equal(html.status, 200);
    const page = await html.text();
    assert.match(page, new RegExp(`/bundles/app\\.${SHELL_VERSION}\\.js`));

    const bundle = await fetch(`${origin}/bundles/app.${SHELL_VERSION}.js`);
    assert.equal(bundle.status, 200);
    assert.equal(bundle.headers.get("cache-control"), "public, max-age=31536000, immutable");

    const manifest = await fetch(`${origin}/bundles/manifest.json`);
    assert.equal(manifest.status, 200);
    assert.match(manifest.headers.get("content-type") || "", /json/);
    assert.doesNotMatch(manifest.headers.get("cache-control") || "", /immutable/);
    assert.match(manifest.headers.get("cache-control") || "", /no-cache|no-store/);

    for (const missing of ["/bundles/missing.v111.js", "/bundles/app.v111.js.map", "/bundles/"]) {
      const response = await fetch(`${origin}${missing}`);
      assert.equal(response.status, 404, missing);
      assert.doesNotMatch(response.headers.get("content-type") || "", /text\/html/);
      const body = await response.text();
      assert.doesNotMatch(body, /<!DOCTYPE html>|<html/i);
    }
  });

  it("writes a compact bundle manifest for the current shell", () => {
    const manifestPath = fileURLToPath(new URL("../../public/bundles/manifest.json", import.meta.url));
    assert.equal(existsSync(manifestPath), true);
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      version: string;
      files: Array<{ file: string }>;
      rawBytes: number;
      gzipBytes: number;
    };
    assert.equal(manifest.version, SHELL_VERSION);
    assert.ok(manifest.files.length >= 2);
    assert.ok(readdirSync(fileURLToPath(new URL("../../web/dist/assets", import.meta.url))).length > 0);
  });
});
