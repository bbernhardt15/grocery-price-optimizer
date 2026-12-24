import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { after, afterEach, before, describe, it } from "node:test";
import app from "../app";
import { androidAssetLinks, androidCertFingerprints, appleAppSiteAssociation } from "../wellKnown";

const FINGERPRINT_A = "AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99";
const FINGERPRINT_B = "11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00";

describe("universal links and app links", { concurrency: false }, () => {
  let server: http.Server;
  let origin: string;
  const previous = {
    APPLE_TEAM_ID: process.env.APPLE_TEAM_ID,
    APPLE_BUNDLE_ID: process.env.APPLE_BUNDLE_ID,
    ANDROID_SHA256_CERT_FINGERPRINTS: process.env.ANDROID_SHA256_CERT_FINGERPRINTS,
  };

  before(async () => {
    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", () => resolve());
    });
    origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterEach(() => {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  it("returns 404 JSON-ready association files while the signing env vars are unset", async () => {
    delete process.env.APPLE_TEAM_ID;
    delete process.env.APPLE_BUNDLE_ID;
    delete process.env.ANDROID_SHA256_CERT_FINGERPRINTS;
    assert.equal(appleAppSiteAssociation(), null);
    assert.equal(androidAssetLinks(), null);

    for (const path of [
      "/.well-known/apple-app-site-association",
      "/apple-app-site-association",
      "/.well-known/assetlinks.json",
    ]) {
      const response = await fetch(`${origin}${path}`);
      assert.equal(response.status, 404, path);
      assert.equal(response.headers.get("content-type"), "text/plain", path);
      assert.equal(response.headers.get("cache-control"), "no-store, no-cache, must-revalidate", path);
      const body = await response.text();
      assert.equal(body, "Not found", path);
      assert.equal(body.includes("Browse the aisle"), false, path);
      assert.equal(body.includes("Grocery Gitter"), false, path);
    }
  });

  it("serves Apple App Site Association JSON for app.grocerygitter when APPLE_TEAM_ID is set", async () => {
    process.env.APPLE_TEAM_ID = "TEAMIDTEST";
    delete process.env.APPLE_BUNDLE_ID;
    for (const path of ["/.well-known/apple-app-site-association", "/apple-app-site-association"]) {
      const response = await fetch(`${origin}${path}`);
      assert.equal(response.status, 200, path);
      assert.equal(response.headers.get("content-type"), "application/json", path);
      const body = (await response.json()) as {
        applinks: { details: Array<{ appID: string; appIDs: string[] }> };
      };
      assert.equal(body.applinks.details[0]?.appID, "TEAMIDTEST.app.grocerygitter", path);
      assert.deepEqual(body.applinks.details[0]?.appIDs, ["TEAMIDTEST.app.grocerygitter"], path);
    }
  });

  it("serves Digital Asset Links JSON for app.grocerygitter when fingerprints are set", async () => {
    process.env.ANDROID_SHA256_CERT_FINGERPRINTS = `${FINGERPRINT_A}, ${FINGERPRINT_B}`;
    const response = await fetch(`${origin}/.well-known/assetlinks.json`);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "application/json");
    const body = (await response.json()) as Array<{
      relation: string[];
      target: { package_name: string; sha256_cert_fingerprints: string[] };
    }>;
    assert.equal(body[0]?.target.package_name, "app.grocerygitter");
    assert.deepEqual(body[0]?.relation, ["delegate_permission/common.handle_all_urls"]);
    assert.equal(body[0]?.target.sha256_cert_fingerprints.length, 2);
    assert.equal(body[0]?.target.sha256_cert_fingerprints[0], FINGERPRINT_A);
  });

  it("rejects invalid Android fingerprints and keeps assetlinks 404 when none remain", async () => {
    process.env.ANDROID_SHA256_CERT_FINGERPRINTS = "not-a-fingerprint, AABB, 00:11";
    assert.deepEqual(androidCertFingerprints(), []);
    assert.equal(androidAssetLinks(), null);
    const response = await fetch(`${origin}/.well-known/assetlinks.json`);
    assert.equal(response.status, 404);
    assert.equal(response.headers.get("content-type"), "text/plain");
    assert.equal(response.headers.get("cache-control"), "no-store, no-cache, must-revalidate");
    assert.equal(await response.text(), "Not found");
  });

  it("publishes only valid fingerprints, uppercased, and dedupes the same bytes regardless of case", async () => {
    process.env.ANDROID_SHA256_CERT_FINGERPRINTS = [
      "not-a-fingerprint",
      FINGERPRINT_A,
      FINGERPRINT_A.toLowerCase(),
      "also-bad",
      FINGERPRINT_B.toLowerCase(),
    ].join(", ");
    assert.deepEqual(androidCertFingerprints(), [FINGERPRINT_A, FINGERPRINT_B]);
    const response = await fetch(`${origin}/.well-known/assetlinks.json`);
    assert.equal(response.status, 200);
    const body = (await response.json()) as Array<{
      target: { sha256_cert_fingerprints: string[] };
    }>;
    assert.deepEqual(body[0]?.target.sha256_cert_fingerprints, [FINGERPRINT_A, FINGERPRINT_B]);
  });
});
