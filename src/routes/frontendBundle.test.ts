import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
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
