import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { expandUpcE, upcKey } from "./normalize";
import { lookupCatalogBarcode, normalizeBarcodeUpc, productMatchesBarcode } from "./barcodeLookup";
import { demoBrowseProducts } from "./demoCatalog";

describe("barcode UPC normalize and catalog match", () => {
  it("expands UPC-E and strips EAN-13 leading zeros onto one key", () => {
    const middle = "123456";
    const upcE = `0${middle}5`;
    const expanded = expandUpcE(upcE);
    assert.equal(expanded, "012345000065");
    assert.equal(normalizeBarcodeUpc(upcE), expanded);
    assert.equal(upcKey("049000042566"), upcKey("0049000042566"));
    assert.equal(normalizeBarcodeUpc("49000042566"), "049000042566");
  });

  it("finds a demo catalog banana by UPC and keeps Kroger and Walmart offers", async () => {
    const bananas = demoBrowseProducts().find((product) => /banana/i.test(product.name));
    assert.ok(bananas?.upc);
    assert.equal(productMatchesBarcode(bananas!, bananas!.upc!), true);
    const found = await lookupCatalogBarcode(bananas!.upc);
    assert.equal("error" in found, false);
    if ("error" in found) return;
    assert.ok(found.products.some((product) => product.id === bananas!.id));
    for (const product of found.products) {
      assert.ok(product.offers.every((offer) => /kroger|walmart|ralphs|fred meyer|king soopers|smith/i.test(offer.storeName)));
      assert.equal(product.offers.some((offer) => /target|aldi|publix/i.test(offer.storeName)), false);
    }
  });

  it("rejects a short code", async () => {
    const bad = await lookupCatalogBarcode("123");
    assert.equal("error" in bad, true);
  });
});
