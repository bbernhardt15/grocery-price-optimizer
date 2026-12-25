import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { clearKrogerStoreCache, rememberKrogerStore } from "./krogerLocationCache";
import { KrogerPricingError, KrogerService } from "./krogerService";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  delete process.env.KROGER_CLIENT_ID;
  delete process.env.KROGER_CLIENT_SECRET;
  delete process.env.KROGER_MOCK_LOCATION_ID;
  delete process.env.KROGER_SCOPE;
  clearKrogerStoreCache();
});

function mockFetch(handler: typeof fetch): void {
  globalThis.fetch = handler;
}

describe("KrogerService.getClosestStoreLocation", () => {
  it("GETs locations with zipCode.near, limit 1, and the cached bearer token", async () => {
    process.env.KROGER_CLIENT_ID = "client-id";
    process.env.KROGER_CLIENT_SECRET = "client-secret";

    const calls: Array<{ url: string; authorization: string | null }> = [];
    mockFetch(async (input, init) => {
      const url = String(input);
      const headers = new Headers(init?.headers);
      calls.push({ url, authorization: headers.get("Authorization") });

      if (url.includes("/connect/oauth2/token")) {
        return Response.json({ access_token: "test-token", expires_in: 1800 });
      }

      return Response.json({
        data: [{ locationId: "01400441", name: "Kroger Cincinnati" }],
      });
    });

    const service = new KrogerService();
    const locationId = await service.getClosestStoreLocation("45202");

    assert.equal(locationId, "01400441");
    assert.equal(calls.length, 2);
    assert.match(calls[0].url, /\/v1\/connect\/oauth2\/token$/);
    assert.match(calls[1].url, /filter\.zipCode\.near=45202/);
    assert.match(calls[1].url, /filter\.limit=20/);
    assert.equal(calls[1].authorization, "Bearer test-token");

    const again = await service.getClosestStoreLocation("45209");
    assert.equal(again, "01400441");
    assert.equal(calls.length, 3);
    assert.equal(calls[2].authorization, "Bearer test-token");
  });

  it("skips SHELL COMPANY and keeps the closest grocery banner", async () => {
    process.env.KROGER_CLIENT_ID = "client-id";
    process.env.KROGER_CLIENT_SECRET = "client-secret";
    mockFetch(async (input) => {
      const url = String(input);
      if (url.includes("/connect/oauth2/token")) {
        return Response.json({ access_token: "test-token", expires_in: 1800 });
      }
      return Response.json({
        data: [
          { locationId: "01400001", chain: "SHELL COMPANY", name: "Shell" },
          { locationId: "70300012", chain: "RALPHS", name: "Ralphs Downtown" },
        ],
      });
    });
    const service = new KrogerService();
    const locationId = await service.getClosestStoreLocation("90012");
    assert.equal(locationId, "70300012");
    const banner = await service.resolveBannerForZip("90012");
    assert.equal(banner.banner.name, "Ralphs");
    assert.equal(banner.banner.oauth, "ralphs");
  });

  it("asks for several nearby stores and keeps the closest id first", async () => {
    process.env.KROGER_CLIENT_ID = "client-id";
    process.env.KROGER_CLIENT_SECRET = "client-secret";
    const calls: string[] = [];
    mockFetch(async (input) => {
      const url = String(input);
      calls.push(url);
      if (url.includes("/connect/oauth2/token")) {
        return Response.json({ access_token: "test-token", expires_in: 1800 });
      }
      return Response.json({
        data: [
          { locationId: "01400902", chain: "KROGER", name: "Kroger" },
          { locationId: "01400441", chain: "KROGER", name: "Kroger" },
          { locationId: "03500529", chain: "KROGER", name: "Kroger" },
        ],
      });
    });

    const service = new KrogerService();
    const locationIds = await service.listNearbyStoreLocations("45103", 4);
    assert.deepEqual(locationIds, ["01400902", "01400441", "03500529"]);
    assert.match(calls[1], /filter\.zipCode\.near=45103/);
    assert.match(calls[1], /filter\.limit=20/);
  });

  it("returns the demo locationId when API credentials are not configured", async () => {
    delete process.env.KROGER_CLIENT_ID;
    delete process.env.KROGER_CLIENT_SECRET;
    delete process.env.KROGER_MOCK_LOCATION_ID;
    let called = false;
    mockFetch(async () => {
      called = true;
      return Response.json({ data: [] });
    });

    const service = new KrogerService();
    const locationId = await service.getClosestStoreLocation("45202");
    assert.equal(locationId, "01400441");
    assert.equal(called, false);
  });

  it("does not use the demo store when the token request is rejected", async () => {
    process.env.KROGER_CLIENT_ID = "client-id";
    process.env.KROGER_CLIENT_SECRET = "client-secret";
    mockFetch(async () =>
      Response.json({ error: "invalid_client", error_description: "invalid credentials" }, { status: 401 })
    );

    const service = new KrogerService();
    await assert.rejects(() => service.getClosestStoreLocation("45202"), /token request failed|invalid credentials/i);
  });

  it("returns null from the strict lookup when the locations call fails", async () => {
    process.env.KROGER_CLIENT_ID = "client-id";
    process.env.KROGER_CLIENT_SECRET = "client-secret";
    mockFetch(async (input) => {
      const url = String(input);
      if (url.includes("/connect/oauth2/token")) {
        return Response.json({ access_token: "test-token", expires_in: 1800 });
      }
      return Response.json({ error: "bad zip" }, { status: 400 });
    });
    const service = new KrogerService();
    assert.equal(await service.getClosestStoreLocationStrict("45202"), null);
    await assert.rejects(() => service.getClosestStoreLocation("45202"), /locations request failed/);
  });

  it("refreshes a product.compact token after a locations 403, then uses the last store for that ZIP", async () => {
    process.env.KROGER_CLIENT_ID = "client-id";
    process.env.KROGER_CLIENT_SECRET = "client-secret";
    process.env.KROGER_SCOPE = "cart.basic:write";
    await rememberKrogerStore("45103", "01400999", "KROGER");
    const scopes: string[] = [];
    let locationCalls = 0;
    mockFetch(async (input, init) => {
      const url = String(input);
      if (url.includes("/connect/oauth2/token")) {
        scopes.push(String(init?.body || ""));
        return Response.json({ access_token: `token-${scopes.length}`, expires_in: 1800 });
      }
      locationCalls += 1;
      return Response.json({ error: "forbidden" }, { status: 403 });
    });
    const service = new KrogerService();
    const resolved = await service.resolveClosestStore("45103");
    assert.equal(resolved.locationId, "01400999");
    assert.equal(resolved.source, "cached");
    assert.equal(resolved.lookupFailed, true);
    assert.equal(locationCalls, 2);
    assert.equal(scopes.length, 2);
    assert.match(scopes[0], /scope=product\.compact/);
    assert.doesNotMatch(scopes[0], /cart\.basic/);
  });

  it("does not use the demo store after a 403 when that ZIP has no saved store", async () => {
    process.env.KROGER_CLIENT_ID = "client-id";
    process.env.KROGER_CLIENT_SECRET = "client-secret";
    mockFetch(async (input) => {
      const url = String(input);
      if (url.includes("/connect/oauth2/token")) {
        return Response.json({ access_token: "test-token", expires_in: 1800 });
      }
      return Response.json({ error: "forbidden" }, { status: 403 });
    });
    const service = new KrogerService();
    await assert.rejects(() => service.resolveClosestStore("45103"), /locations request failed \(403\)/);
  });

  it("does not price a ZIP with no Kroger in range from a saved store or the demo store", async () => {
    process.env.KROGER_CLIENT_ID = "client-id";
    process.env.KROGER_CLIENT_SECRET = "client-secret";
    await rememberKrogerStore("04101", "01400999");
    mockFetch(async (input) => {
      const url = String(input);
      if (url.includes("/connect/oauth2/token")) {
        return Response.json({ access_token: "test-token", expires_in: 1800 });
      }
      return Response.json({ data: [] });
    });
    const service = new KrogerService();
    await assert.rejects(() => service.resolveClosestStore("04101"), /No Kroger store found near ZIP 04101/);
  });

  it("rejects an invalid ZIP before calling the API", async () => {
    const service = new KrogerService();
    await assert.rejects(
      () => service.getClosestStoreLocation("nearby"),
      /Invalid ZIP code/
    );
  });
});

describe("KrogerService.searchProducts", () => {
  it("GETs products with filter.term, locationId, and the bearer token", async () => {
    process.env.KROGER_CLIENT_ID = "client-id";
    process.env.KROGER_CLIENT_SECRET = "client-secret";

    const calls: string[] = [];
    mockFetch(async (input, init) => {
      const url = String(input);
      calls.push(url);
      if (url.includes("/connect/oauth2/token")) {
        return Response.json({ access_token: "test-token", expires_in: 1800 });
      }
      return Response.json({
        data: [
          {
            productId: "0001111041700",
            brand: "Kroger",
            description: "Kroger 2% Reduced Fat Milk",
            items: [{ size: "1 gal", price: { regular: 3.49, promo: 2.99 } }],
          },
        ],
      });
    });

    const service = new KrogerService();
    const products = await service.searchProducts("milk", "01400441");
    assert.equal(products.length, 1);
    assert.equal(products[0].name, "Kroger 2% Reduced Fat Milk");
    assert.equal(products[0].brand, "Kroger");
    assert.equal(products[0].price, 2.99);
    assert.equal(products[0].onSale, true);
    assert.equal(products[0].regularPrice, 3.49);
    assert.equal(products[0].unit, "gal");
    assert.equal(products[0].locationId, "01400441");
    assert.equal(products[0].productId, "0001111041700");
    assert.equal(products[0].upc, "0001111041700");
    assert.match(calls[1], /\/v1\/products\?/);
    assert.match(calls[1], /filter\.term=milk/);
    assert.match(calls[1], /filter\.locationId=01400441/);
    assert.match(calls[1], /filter\.limit=25/);
    const again = await service.searchProducts("milk", "01400441");
    assert.equal(again[0]?.productId, "0001111041700");
    assert.equal(calls.filter((url) => url.includes("/v1/products?")).length, 1);
  });

  it("uses a later item when the first SKU has no price", async () => {
    process.env.KROGER_CLIENT_ID = "client-id";
    process.env.KROGER_CLIENT_SECRET = "client-secret";
    mockFetch(async (input) => {
      const url = String(input);
      if (url.includes("/connect/oauth2/token")) {
        return Response.json({ access_token: "test-token", expires_in: 1800 });
      }
      return Response.json({
        data: [
          {
            productId: "cheerios",
            brand: "General Mills",
            description: "Honey Nut Cheerios Cereal",
            items: [
              { size: "12 oz" },
              { size: "12 oz", price: { regular: 4.29, promo: 0 } },
            ],
          },
        ],
      });
    });

    const service = new KrogerService();
    const products = await service.searchProducts("Cheerios", "01400441");
    assert.equal(products.length, 1);
    assert.equal(products[0].name, "Honey Nut Cheerios Cereal");
    assert.equal(products[0].price, 4.29);
    assert.equal(products[0].onSale, undefined);
    assert.equal(products[0].regularPrice, undefined);
  });

  it("falls back to nationalPrice when location prices are missing", async () => {
    process.env.KROGER_CLIENT_ID = "client-id";
    process.env.KROGER_CLIENT_SECRET = "client-secret";
    mockFetch(async (input) => {
      const url = String(input);
      if (url.includes("/connect/oauth2/token")) {
        return Response.json({ access_token: "test-token", expires_in: 1800 });
      }
      if (url.includes("filter.locationId")) {
        return Response.json({
          data: [
            {
              productId: "honey",
              brand: "Sue Bee",
              description: "Sue Bee Clover Honey",
              items: [{ size: "12 oz" }],
            },
          ],
        });
      }
      return Response.json({
        data: [
          {
            productId: "honey",
            brand: "Sue Bee",
            description: "Sue Bee Clover Honey",
            items: [{ size: "12 oz", nationalPrice: { regular: 5.49 } }],
          },
        ],
      });
    });

    const service = new KrogerService();
    const products = await service.searchProducts("Honey", "01400441");
    assert.equal(products.length, 1);
    assert.equal(products[0].price, 5.49);
    assert.equal(products[0].locationId, "01400441");
  });

  it("looks up a Kroger UPC before a long title, and retries a 400 with a shorter term", async () => {
    process.env.KROGER_CLIENT_ID = "client-id";
    process.env.KROGER_CLIENT_SECRET = "client-secret";
    const urls: string[] = [];
    const katz =
      "Katz Gluten Free Gingerbread Donuts |Gluten Free, Dairy Free, Nut Free, Soy Free, Kosher | (3 Pack, 10.5 Ounce Each)";
    const machine =
      "208-240V High-Temp Undercounter Commercial Dishwasher/Glasswasher Built-In Booster, extra";
    mockFetch(async (input) => {
      const url = String(input);
      urls.push(url);
      if (url.includes("/connect/oauth2/token")) {
        return Response.json({ access_token: "test-token", expires_in: 1800 });
      }
      if (url.includes("filter.productId=0004900004256")) {
        return Response.json({
          data: [
            {
              productId: "0004900004256",
              upc: "0004900004256",
              brand: "Katz",
              description: "Gingerbread Donuts",
              items: [{ size: "10.5 oz", price: { regular: 6.49 } }],
            },
          ],
        });
      }
      if (url.includes("Glasswasher")) {
        return Response.json({ error: "bad term" }, { status: 400 });
      }
      if (url.includes("High-Temp")) {
        return Response.json({
          data: [
            {
              productId: "0009999999990",
              brand: "Dawn",
              description: "Dawn Dish Soap",
              items: [{ size: "18 oz", price: { regular: 3.29 } }],
            },
          ],
        });
      }
      return Response.json({ error: "bad term" }, { status: 400 });
    });

    const service = new KrogerService();
    const byUpc = await service.searchProducts(katz, "01400999", { upc: "049000042566" });
    assert.equal(byUpc.length, 1);
    assert.equal(byUpc[0].name, "Gingerbread Donuts");
    assert.ok(urls.some((url) => url.includes("filter.productId=0004900004256")));
    assert.equal(urls.some((url) => url.includes("filter.term=") && url.includes("Katz")), false);

    const priced = await service.searchProducts(machine, "01400999");
    assert.equal(priced[0]?.name, "Dawn Dish Soap");
    const termCalls = urls.filter((url) => url.includes("filter.term="));
    assert.equal(termCalls.length, 2);
    assert.doesNotMatch(termCalls[0], /\|/);
    assert.doesNotMatch(termCalls[0], /208-240/);
  });

  it("throws when credentials are missing instead of pretending the catalog is empty", async () => {
    const service = new KrogerService();
    await assert.rejects(
      () => service.searchProducts("milk", "01400441"),
      (error: unknown) => {
        assert.ok(error instanceof KrogerPricingError);
        assert.equal(error.code, "missing_credentials");
        assert.match(error.message, /KROGER_CLIENT_ID/);
        return true;
      }
    );
  });

  it("omits filter.start on the first page and refuses a start above 250", async () => {
    process.env.KROGER_CLIENT_ID = "client-id";
    process.env.KROGER_CLIENT_SECRET = "client-secret";
    const urls: string[] = [];
    mockFetch(async (input) => {
      const url = String(input);
      urls.push(url);
      if (url.includes("/connect/oauth2/token")) {
        return Response.json({ access_token: "test-token", expires_in: 1800 });
      }
      return Response.json({ data: [] });
    });
    const service = new KrogerService();
    await service.searchProductsPage({ term: "milk", start: 0, limit: 50 });
    const firstPage = urls.find((url) => url.includes("/products"));
    assert.ok(firstPage);
    assert.equal(firstPage.includes("filter.start"), false);
    await service.searchProductsPage({ term: "milk", start: 250, limit: 50 });
    const paged = urls.filter((url) => url.includes("/products")).at(-1) ?? "";
    assert.match(paged, /filter\.start=250/);
    await assert.rejects(
      () => service.searchProductsPage({ term: "body wash", start: 300, limit: 50 }),
      (error: unknown) => {
        assert.ok(error instanceof KrogerPricingError);
        assert.equal(error.status, 400);
        assert.match(error.message, /was not sent/);
        return true;
      }
    );
    assert.equal(urls.some((url) => url.includes("filter.start=300")), false);
  });

  it("attaches the response body when Products returns 400", async () => {
    process.env.KROGER_CLIENT_ID = "client-id";
    process.env.KROGER_CLIENT_SECRET = "client-secret";
    mockFetch(async (input) => {
      const url = String(input);
      if (url.includes("/connect/oauth2/token")) {
        return Response.json({ access_token: "test-token", expires_in: 1800 });
      }
      return new Response(JSON.stringify({ errors: [{ reason: "filter.start out of range" }] }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    });
    const service = new KrogerService();
    await assert.rejects(
      () => service.searchProductsPage({ term: "milk", locationId: "01400902", start: 250, limit: 50 }),
      (error: unknown) => {
        assert.ok(error instanceof KrogerPricingError);
        assert.equal(error.status, 400);
        assert.match(error.body ?? "", /filter\.start/);
        return true;
      }
    );
  });

  it("throws when the products request is rejected", async () => {
    process.env.KROGER_CLIENT_ID = "client-id";
    process.env.KROGER_CLIENT_SECRET = "client-secret";
    mockFetch(async (input) => {
      const url = String(input);
      if (url.includes("/connect/oauth2/token")) {
        return Response.json({ access_token: "test-token", expires_in: 1800 });
      }
      return Response.json({ error: "access_denied" }, { status: 403 });
    });

    const service = new KrogerService();
    await assert.rejects(
      () => service.searchProducts("Cheerios", "01400441"),
      /Kroger products request failed \(403\)/
    );
  });

  it("looks up one product by filter.productId and does not send filter.term", async () => {
    process.env.KROGER_CLIENT_ID = "client-id";
    process.env.KROGER_CLIENT_SECRET = "client-secret";
    const urls: string[] = [];
    mockFetch(async (input) => {
      const url = String(input);
      urls.push(url);
      if (url.includes("/connect/oauth2/token")) {
        return Response.json({ access_token: "test-token", expires_in: 1800 });
      }
      return Response.json({
        data: [
          {
            productId: "0004900004256",
            upc: "0004900004256",
            brand: "Coca-Cola",
            description: "Coca-Cola Classic",
            categories: ["Beverages"],
            items: [{ price: { regular: 1.25 }, size: "12 fl oz" }],
          },
        ],
      });
    });
    const service = new KrogerService();
    const page = await service.productsById("0004900004256", "01400431");
    assert.equal(page.returned, 1);
    assert.equal(page.products[0]?.productId, "0004900004256");
    const productUrl = urls.find((url) => url.includes("/products"));
    assert.ok(productUrl);
    assert.match(productUrl, /filter\.productId=0004900004256/);
    assert.match(productUrl, /filter\.locationId=01400431/);
    assert.equal(productUrl.includes("filter.term"), false);

    const padded = await service.productsById("070708200500", "01400431");
    assert.equal(padded.returned, 1);
    const paddedUrl = urls.filter((url) => url.includes("/products")).at(-1) ?? "";
    assert.match(paddedUrl, /filter\.productId=0007070820050/);
    const numeric = await service.productsById("70708200500");
    assert.equal(numeric.returned, 1);
    const numericUrl = urls.filter((url) => url.includes("/products")).at(-1) ?? "";
    assert.match(numericUrl, /filter\.productId=0007070820050/);
  });

  it("asks for up to 50 product ids in one filter.productId list at one location", async () => {
    process.env.KROGER_CLIENT_ID = "client-id";
    process.env.KROGER_CLIENT_SECRET = "client-secret";
    const urls: string[] = [];
    mockFetch(async (input) => {
      const url = String(input);
      urls.push(url);
      if (url.includes("/connect/oauth2/token")) {
        return Response.json({ access_token: "test-token", expires_in: 1800 });
      }
      return Response.json({
        data: [
          {
            productId: "0004138761190",
            upc: "0004138761190",
            brand: "4C",
            description: "4C Parmesan Grated Cheese",
            categories: ["Dairy"],
            items: [{ price: { regular: 5.17 }, size: "8 oz" }],
          },
          {
            productId: "0007835470318",
            upc: "0007835470318",
            brand: "Cabot Creamery",
            description: "Cabot Extra Sharp Cheddar",
            categories: ["Dairy"],
            items: [{ price: { regular: 3.14 }, size: "8 oz" }],
          },
        ],
      });
    });

    const service = new KrogerService();
    const page = await service.productsByIds(
      ["0004138761190", "0002100030165", "0007835470318"],
      "01400902"
    );
    assert.deepEqual(page.products.map((product) => product.productId), ["0004138761190", "0007835470318"]);
    const productsUrl = urls.find((url) => url.includes("/products?")) ?? "";
    assert.match(productsUrl, /filter\.productId=0004138761190,0002100030165,0007835470318/);
    assert.match(productsUrl, /filter\.locationId=01400902/);
    assert.equal(productsUrl.includes("filter.term="), false);
  });
});
