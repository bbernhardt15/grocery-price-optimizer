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

const KEPT = [
  "variety pack",
  "gift box",
  "Skyline Chili",
  "Vanilla",
  "variable weight",
  "variable weight 1-2 lb",
  "Chicken Breast, variable wt 1.2-1.8 lb",
  "Deli Turkey variable 0.5-1.0 lb",
  "Birthday Greeting Card",
];

const DROPPED = [
  "Vanilla Gift Card",
  "Skyline Var ($25-100)",
  "Amazon eGift Card $50",
  "Visa Prepaid Card ($20-$500)",
];

describe("gift card receipt lines", () => {
  it("detects variable-load and gift card POS labels", () => {
    assert.equal(isGiftCardLine("Skyline Var ($25-100)"), true);
    assert.equal(isGiftCardLine("Texas Roadhouse Var ($25-100)"), true);
    assert.equal(isGiftCardLine("Vanilla Gift Card"), true);
    assert.equal(isGiftCardLine("Oreo Cookies Family Size"), false);
    assert.equal(isGiftCardLine("Kroger Vitamin D Whole Milk, 1 gal"), false);
  });

  it("keeps grocery names and drops gift-card POS lines", () => {
    for (const line of KEPT) {
      assert.equal(isGiftCardLine(line), false, `kept grocery line: ${line}`);
    }
    for (const line of DROPPED) {
      assert.equal(isGiftCardLine(line), true, `dropped gift-card line: ${line}`);
    }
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

  it("keeps variable-weight groceries on a receipt", () => {
    const text = [
      "Chicken Breast, variable wt 1.2-1.8 lb",
      "$8.49",
      "Deli Turkey variable 0.5-1.0 lb",
      "$4.29",
      "Skyline Chili",
      "$2.19",
    ].join("\n");
    const lines = parseReceiptText(text);
    assert.ok(lines.some((line) => /chicken breast/i.test(`${line.brand} ${line.name} ${line.raw}`)));
    assert.ok(lines.some((line) => /deli turkey/i.test(`${line.brand} ${line.name} ${line.raw}`)));
    assert.ok(lines.some((line) => /skyline chili/i.test(`${line.brand} ${line.name} ${line.raw}`)));
  });

  it("drops gift cards from a pasted shopping list", () => {
    const items = parseImportText("milk\nSkyline Var ($25-100)\neggs");
    assert.deepEqual(
      items.map((item) => item.name.toLowerCase()),
      ["milk", "eggs"]
    );
    const kept = parseImportText(KEPT.join("\n"));
    const keptNames = kept.map((item) => item.name.toLowerCase());
    assert.equal(kept.length, KEPT.length);
    for (const needle of ["variety pack", "gift box", "skyline chili", "vanilla", "variable weight", "chicken breast", "deli turkey", "birthday greeting card"]) {
      assert.ok(
        keptNames.some((name) => name.includes(needle)),
        `kept pasted grocery line: ${needle}`
      );
    }
    const dropped = parseImportText(["milk", ...DROPPED, "eggs"].join("\n"));
    assert.deepEqual(
      dropped.map((item) => item.name.toLowerCase()),
      ["milk", "eggs"]
    );
  });
});
