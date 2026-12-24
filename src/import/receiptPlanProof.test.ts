import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { learnReceiptLines, reconcileReceiptToPlan } from "./receiptLearn";

describe("receipt vs plan proof", () => {
  it("matches exact lines and reports a zero variance", () => {
    const proof = reconcileReceiptToPlan(
      [
        { name: "Whole Milk", quantity: 1, price: 3.19 },
        { name: "Large Eggs", quantity: 1, price: 2.99 },
      ],
      [
        { name: "Whole Milk", quantity: 1, price: 3.19 },
        { name: "Large Eggs", quantity: 1, price: 2.99 },
      ]
    );
    assert.equal(proof.matchedLines, 2);
    assert.equal(proof.plannedSubtotalCents, 618);
    assert.equal(proof.paidSubtotalCents, 618);
    assert.equal(proof.varianceCents, 0);
    assert.equal(proof.unmatchedNote, "");
  });

  it("uses quantity when the paid line costs more or less", () => {
    const proof = reconcileReceiptToPlan(
      [{ name: "American Singles", quantity: 2, price: 3.49 }],
      [{ name: "American Singles", quantity: 2, price: 3.99 }]
    );
    assert.equal(proof.matchedLines, 1);
    assert.equal(proof.plannedSubtotalCents, 698);
    assert.equal(proof.paidSubtotalCents, 798);
    assert.equal(proof.varianceCents, 100);
  });

  it("keeps unmatched lines out of the subtotals and names them", () => {
    const proof = reconcileReceiptToPlan(
      [
        { name: "Whole Milk", quantity: 1, price: 3.19 },
        { name: "Bananas", quantity: 1, price: 0.59 },
      ],
      [
        { name: "Whole Milk", quantity: 1, price: 3.49 },
        { name: "Paper Towels", quantity: 1, price: 8.99 },
      ]
    );
    assert.equal(proof.matchedLines, 1);
    assert.equal(proof.plannedSubtotalCents, 319);
    assert.equal(proof.paidSubtotalCents, 349);
    assert.equal(proof.varianceCents, 30);
    assert.equal(proof.unmatchedPlanned, 1);
    assert.equal(proof.unmatchedPaid, 1);
    assert.match(proof.unmatchedNote, /1 planned item was not on the order history/);
    assert.match(proof.unmatchedNote, /1 order-history item was not on the plan/);
    assert.match(proof.unmatchedNote, /left out of the totals/);
  });

  it("reports a negative variance when the order cost less than the plan", () => {
    const proof = reconcileReceiptToPlan(
      [{ name: "Tide Detergent", quantity: 1, itemTotal: 11.99 }],
      [{ name: "Tide Detergent", quantity: 1, price: 9.99 }]
    );
    assert.equal(proof.varianceCents, -200);
    assert.ok(proof.varianceCents < 0);
  });

  it("matches by UPC when names differ and keeps paid prices on learned lines", () => {
    const proof = reconcileReceiptToPlan(
      [{ name: "Milk", quantity: 1, upc: "0001111041700", priceCents: 319 }],
      [{ name: "Kroger Vitamin D Whole Milk", quantity: 1, upc: "0001111041700", price: 3.29 }]
    );
    assert.equal(proof.matchedLines, 1);
    assert.equal(proof.paidSubtotalCents, 329);
    const learned = learnReceiptLines([{ name: "Whole Milk", quantity: 1, price: 3.29 }]);
    assert.equal(learned.lines[0]?.price, 3.29);
  });
});
