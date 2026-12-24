import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { barcodeDetectorAvailable, barcodeDigits, barcodeHomeHtml, barcodeLookupPath, barcodeResultsHtml } from "../../public/shopper/barcodeLookup.js";

describe("shopper barcode entry", () => {
  it("keeps manual UPC entry when BarcodeDetector is missing", () => {
    assert.equal(barcodeDetectorAvailable({}), false);
    const html = barcodeHomeHtml();
    assert.match(html, /import-barcode-upc/);
    assert.match(html, /Look up/);
    assert.match(html, /Type or paste the UPC|Scan with camera/);
    assert.equal(barcodeDigits("0-12345-00006-5"), "012345000065");
    assert.equal(barcodeLookupPath("012345000065", ""), "");
    assert.match(barcodeLookupPath("012345000065", "45103"), /\/api\/catalog\/barcode\?upc=012345000065&zip=45103/);
    assert.match(barcodeResultsHtml([{ id: "upc:1", name: "Bananas", brand: "Fresh" }], (value) => String(value)), /data-barcode-add/);
  });

  it("puts barcode lookup on the list add sheet", () => {
    const importer = readFileSync(new URL("../../public/shopper/import.js", import.meta.url), "utf8");
    assert.match(importer, /barcodeHomeHtml/);
    assert.match(importer, /BarcodeDetector/);
    assert.match(importer, /import-barcode-go/);
  });
});
