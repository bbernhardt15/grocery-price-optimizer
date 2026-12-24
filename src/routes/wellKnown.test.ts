import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { after, afterEach, before, describe, it } from "node:test";
import app from "../app";
import { androidAssetLinks, appleAppSiteAssociation } from "../wellKnown";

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

    for (const path of ["/.well-known/apple-app-site-association", "/.well-known/assetlinks.json"]) {
      const response = await fetch(`${origin}${path}`);
      assert.equal(response.status, 404, path);
      const body = await response.text();
      assert.equal(body.includes("Browse the aisle"), false, path);
      assert.equal(body.includes("Grocery Gitter"), false, path);
    }
  });

  it("serves Apple App Site Association JSON for app.grocerygitter when APPLE_TEAM_ID is set", async () => {
    process.env.APPLE_TEAM_ID = "TEAMIDTEST";
    delete process.env.APPLE_BUNDLE_ID;
    const response = await fetch(`${origin}/.well-known/apple-app-site-association`);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "application/json");
    const body = (await response.json()) as {
      applinks: { details: Array<{ appID: string; appIDs: string[] }> };
    };
    assert.equal(body.applinks.details[0]?.appID, "TEAMIDTEST.app.grocerygitter");
    assert.deepEqual(body.applinks.details[0]?.appIDs, ["TEAMIDTEST.app.grocerygitter"]);
  });

  it("serves Digital Asset Links JSON for app.grocerygitter when fingerprints are set", async () => {
    process.env.ANDROID_SHA256_CERT_FINGERPRINTS =
      "AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99, 11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00";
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
    assert.equal(
      body[0]?.target.sha256_cert_fingerprints[0],
      "AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99"
    );
  });
});
