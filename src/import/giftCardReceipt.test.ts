import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { analyzeReceipt, isGiftCardLine, learnReceiptLines, parseReceiptText } from "./receiptLearn";
import { parseImportText } from "./parseImportText";

const ORDER = `
Kroger
1
Kroger Vitamin D Whole Milk, 1 gal
$3.19
1
Oreo Cookies Family Size
$4.49
1
Skyline Var ($25-100)
$50.00
1
Texas Roadhouse Var ($25-100)
$25.00
1
Vanilla Gift Card
$25.00
`;

describe("gift card receipt lines", () => {
  it("detects variable-load and gift card POS labels", () => {
    assert.equal(isGiftCardLine("Skyline Var ($25-100)"), true);
    assert.equal(isGiftCardLine("Texas Roadhouse Var ($25-100)"), true);
    assert.equal(isGiftCardLine("Vanilla Gift Card"), true);
    assert.equal(isGiftCardLine("Oreo Cookies Family Size"), false);
    assert.equal(isGiftCardLine("Kroger Vitamin D Whole Milk, 1 gal"), false);
  });

  it("drops gift cards from parsed receipt lines", () => {
    const lines = parseReceiptText(ORDER);
    assert.equal(lines.some((line) => /skyline|roadhouse|gift card/i.test(`${line.name} ${line.raw}`)), false);
    assert.ok(lines.some((line) => /milk/i.test(line.name)));
    assert.ok(lines.some((line) => /cookie/i.test(line.name)));
    const analysis = analyzeReceipt(ORDER);
    assert.equal(analysis.lines.some((line) => /var \(/i.test(line.raw)), false);
    const learned = learnReceiptLines([
      { name: "Skyline Var ($25-100)", quantity: 1, price: 50 },
      { name: "Oreo Cookies", quantity: 1, price: 4.49, family: "cookies", label: "Cookies" },
    ]);
    assert.equal(learned.lines.length, 1);
    assert.equal(learned.lines[0]?.name.includes("Oreo") || learned.lines[0]?.family === "cookies", true);
  });

  it("drops gift cards from a pasted shopping list", () => {
    const items = parseImportText("milk\nSkyline Var ($25-100)\neggs");
    assert.deepEqual(
      items.map((item) => item.name.toLowerCase()),
      ["milk", "eggs"]
    );
  });
});
