import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import app from "../app";
import { krogerService } from "../krogerService";
import { signCartState, verifyCartState } from "../krogerCartAuth";

describe("GET /api/kroger/banner", () => {
  let server: http.Server;
  let origin: string;

  before(async () => {
    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", () => resolve());
    });
    origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  it("returns 400 for missing, invalid, duplicate, and XSS ZIP values", async () => {
    for (const path of [
      "/api/kroger/banner",
      "/api/kroger/banner?zip=",
      "/api/kroger/banner?zip=4510",
      "/api/kroger/banner?zip=45103&zip=90012",
      "/api/kroger/banner?zip=%3Cscript%3E",
    ]) {
      const response = await fetch(`${origin}${path}`);
      assert.equal(response.status, 400, path);
    }
  });

  it("returns 422 outside the service area", async () => {
    const response = await fetch(`${origin}/api/kroger/banner?zip=04101`);
    assert.equal(response.status, 422);
    const body = (await response.json()) as { code?: string };
    assert.equal(body.code, "not_in_service_area");
  });

  it("returns Kroger for 45103 and Ralphs for 90012", async () => {
    const kroger = await fetch(`${origin}/api/kroger/banner?zip=45103`);
    assert.equal(kroger.status, 200);
    const krogerBody = (await kroger.json()) as { name?: string; cartUrl?: string };
    assert.equal(krogerBody.name, "Kroger");
    assert.equal(krogerBody.cartUrl, "https://www.kroger.com/cart");

    const ralphs = await fetch(`${origin}/api/kroger/banner?zip=90012`);
    assert.equal(ralphs.status, 200);
    const ralphsBody = (await ralphs.json()) as { name?: string; cartUrl?: string; oauth?: string };
    assert.equal(ralphsBody.name, "Ralphs");
    assert.equal(ralphsBody.oauth, "ralphs");
    assert.equal(ralphsBody.cartUrl, "https://www.ralphs.com/cart");
  });

  it("reuses a cached banner instead of calling Locations again", async () => {
    krogerService.clearBannerCache();
    const first = await krogerService.resolveBannerForZip("45103");
    const calls = krogerService.locationsCalls;
    const second = await krogerService.resolveBannerForZip("45103");
    assert.equal(second.banner.name, first.banner.name);
    assert.equal(krogerService.locationsCalls, calls);
  });

  it("carries banner in signed OAuth state for the callback cart URL", () => {
    const config = {
      clientId: "client-id",
      clientSecret: "secret",
      redirectUri: "https://grocery-price-optimizer-production.up.railway.app/api/kroger/oauth/callback",
      scope: "cart.basic:write",
    };
    const state = signCartState(config, {
      items: [{ upc: "0001111041700", quantity: 1, modality: "PICKUP" }],
      banner: "ralphs",
    });
    const verified = verifyCartState(config, state);
    assert.equal(verified?.banner, "ralphs");
  });
});
