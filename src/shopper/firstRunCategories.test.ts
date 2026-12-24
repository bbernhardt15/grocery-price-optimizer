import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { categoryScopeFor, CORE_STAPLE_IDS, familiesOnList, firstRunCategories } from "../../public/shopper/firstRunCategories.js";
import { preferenceCategories } from "../../public/shopper/categoryPreference.js";
import { categoryGateHtml } from "../../public/shopper/categoryStage.js";

describe("first-run category scope", () => {
  it("uses list families and falls back to core staples when the list is empty", () => {
    const all = preferenceCategories();
    assert.ok(all.length >= 29);
    const empty = firstRunCategories(all, []);
    assert.deepEqual(
      empty.map((row) => row.id),
      CORE_STAPLE_IDS
    );
    const fromList = firstRunCategories(all, [{ name: "Whole Milk" }, { name: "Bananas" }, { familyName: "Large Eggs" }]);
    assert.deepEqual(
      fromList.map((row) => row.id),
      ["milk", "bananas", "eggs"]
    );
    assert.deepEqual(familiesOnList([{ name: "peanut butter" }]), ["peanut-butter"]);
  });

  it("keeps every category for a finished profile and a summary edit", () => {
    assert.equal(categoryScopeFor({ onboarding: { status: "new" } }, ""), "focused");
    assert.equal(categoryScopeFor({ onboarding: { status: "in_progress" } }, ""), "focused");
    assert.equal(categoryScopeFor({ onboarding: { status: "done" } }, ""), "all");
    assert.equal(categoryScopeFor({ onboarding: { status: "skipped" } }, ""), "all");
    assert.equal(categoryScopeFor({ onboarding: { status: "new" } }, "summary"), "all");
  });

  it("keeps Skip rest and Use defaults on the focused gate", () => {
    const html = categoryGateHtml({
      categories: firstRunCategories(preferenceCategories(), []),
      declined: [],
      focused: true,
    });
    assert.match(html, /profile-use-defaults/);
    assert.match(html, /short set of staples/);
    assert.match(html, /data-gate="milk"/);
    assert.doesNotMatch(html, /data-gate="steak"/);
  });
});
