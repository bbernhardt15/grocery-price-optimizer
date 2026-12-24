import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import app from "../app";
import { demoBrowseProducts } from "../catalog/demoCatalog";

describe("GET /api/catalog/barcode", () => {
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

  it("returns 400 without a ZIP and 422 outside the service area", async () => {
    const bananas = demoBrowseProducts().find((product) => /banana/i.test(product.name));
    const upc = bananas?.upc || "0099990000018";
    const missing = await fetch(`${origin}/api/catalog/barcode?upc=${upc}`);
    assert.equal(missing.status, 400);
    assert.equal(/"price"|"offers"|"bestOffer"|"storeName"/.test(JSON.stringify(await missing.json())), false);
    const outside = await fetch(`${origin}/api/catalog/barcode?upc=${upc}&zip=04101`);
    assert.equal(outside.status, 422);
    const outsideBody = (await outside.json()) as { code?: string };
    assert.equal(outsideBody.code, "not_in_service_area");
    assert.equal(/"price"|"offers"|"bestOffer"/.test(JSON.stringify(outsideBody)), false);
  });

  it("returns Kroger and Walmart matches for an in-area ZIP", async () => {
    const bananas = demoBrowseProducts().find((product) => /banana/i.test(product.name));
    assert.ok(bananas?.upc);
    const response = await fetch(`${origin}/api/catalog/barcode?upc=${bananas!.upc}&zip=45103`);
    assert.equal(response.status, 200);
    const body = (await response.json()) as {
      products: Array<{ name: string; offers: Array<{ storeName: string }> }>;
    };
    assert.ok(body.products.length >= 1);
    assert.ok(body.products.some((product) => /banana/i.test(product.name)));
    for (const product of body.products) {
      assert.equal(product.offers.some((offer) => /Target|Aldi|Publix/i.test(offer.storeName)), false);
    }
  });

  it("keeps search-catalog ZIP gated", async () => {
    const missing = await fetch(`${origin}/api/search-catalog?query=milk`);
    assert.equal(missing.status, 400);
    const outside = await fetch(`${origin}/api/search-catalog?query=milk&zip=04101`);
    assert.equal(outside.status, 422);
    const outsideBody = (await outside.json()) as { code?: string };
    assert.equal(outsideBody.code, "not_in_service_area");
    const inArea = await fetch(`${origin}/api/search-catalog?query=milk&zip=45103`);
    assert.equal(inArea.status, 200);
  });
});
