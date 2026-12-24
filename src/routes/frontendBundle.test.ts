import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import app from "../app";
import { SHELL_VERSION } from "../buildInfo";

describe("versioned shopper bundles", () => {
  let server: http.Server;
  let origin: string;

  before(async () => {
    const built = spawnSync(process.execPath, [fileURLToPath(new URL("../../scripts/build-frontend.mjs", import.meta.url))], {
      stdio: "pipe",
    });
    assert.equal(built.status, 0, built.stderr.toString() || built.stdout.toString());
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

  it("serves immutable cache headers on versioned bundles and keeps HTML and the worker fresh", async () => {
    const html = await fetch(`${origin}/`);
    assert.equal(html.status, 200);
    assert.match(html.headers.get("cache-control") || "", /no-store/);
    const page = await html.text();
    assert.match(page, new RegExp(`/bundles/app\\.${SHELL_VERSION}\\.js`));
    assert.match(page, new RegExp(`/bundles/beta\\.${SHELL_VERSION}\\.js`));

    const bundle = await fetch(`${origin}/bundles/app.${SHELL_VERSION}.js`);
    assert.equal(bundle.status, 200);
    assert.equal(bundle.headers.get("cache-control"), "public, max-age=31536000, immutable");
    const body = await bundle.text();
    assert.ok(body.length > 1000);

    const sw = await fetch(`${origin}/sw.js`);
    assert.equal(sw.status, 200);
    assert.match(sw.headers.get("cache-control") || "", /no-cache/);
  });

  it("returns 404 without HTML or immutable caching for missing bundle paths", async () => {
    const app = await fetch(`${origin}/bundles/app.${SHELL_VERSION}.js`);
    assert.equal(app.status, 200);
    assert.match(app.headers.get("content-type") || "", /javascript/);
    assert.equal(app.headers.get("cache-control"), "public, max-age=31536000, immutable");

    const chunkName = readdirSync(fileURLToPath(new URL("../../public/bundles", import.meta.url))).find((name) =>
      /^chunk\.[^.]+\.v\d+\.js$/.test(name)
    );
    assert.ok(chunkName, "expected a versioned chunk bundle");
    const chunkRes = await fetch(`${origin}/bundles/${chunkName}`);
    assert.equal(chunkRes.status, 200);
    assert.match(chunkRes.headers.get("content-type") || "", /javascript/);
    assert.equal(chunkRes.headers.get("cache-control"), "public, max-age=31536000, immutable");

    const manifest = await fetch(`${origin}/bundles/manifest.json`);
    assert.equal(manifest.status, 200);
    assert.match(manifest.headers.get("content-type") || "", /json/);
    assert.doesNotMatch(manifest.headers.get("cache-control") || "", /immutable/);
    assert.match(manifest.headers.get("cache-control") || "", /no-cache|no-store/);

    for (const missing of [
      "/bundles/missing.v109.js",
      "/bundles/app.v100.js",
      "/bundles/app.v101.js",
      "/bundles/app.v102.js",
      "/bundles/app.v103.js",
      "/bundles/app.v104.js",
      "/bundles/app.v105.js",
      "/bundles/app.v106.js",
      "/bundles/app.v107.js",
      "/bundles/app.v108.js",
      "/bundles/app.v109.js.map",
      "/bundles/",
    ]) {
      const response = await fetch(`${origin}${missing}`);
      assert.equal(response.status, 404, missing);
      assert.doesNotMatch(response.headers.get("content-type") || "", /text\/html/);
      assert.doesNotMatch(response.headers.get("cache-control") || "", /immutable/);
      const body = await response.text();
      assert.doesNotMatch(body, /<!DOCTYPE html>|<html/i);
    }
  });

  it("writes a compact bundle manifest for the current shell", () => {
    const manifestPath = fileURLToPath(new URL("../../public/bundles/manifest.json", import.meta.url));
    assert.equal(existsSync(manifestPath), true);
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      version: string;
      fileCount?: number;
      files: Array<{ file: string }>;
      rawBytes: number;
      gzipBytes: number;
    };
    assert.equal(manifest.version, SHELL_VERSION);
    assert.ok(manifest.files.length >= 2);
    assert.ok(manifest.files.length < 20);
    assert.ok(manifest.rawBytes > 0);
    assert.ok(manifest.gzipBytes > 0);
    assert.ok(manifest.gzipBytes < manifest.rawBytes);
  });
});
