import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mapToDepartment } from "./departments";
import { categoryAllowed, groceryScopeDenial, WALMART_CATEGORY_ALLOW, WALMART_CATEGORY_DENY } from "./groceryScope";
import { isGroceryUpc } from "./normalize";

describe("grocery scope rules", () => {
  it("keeps the allow list out of the denylist", () => {
    assert.ok(WALMART_CATEGORY_DENY.length > 0);
    assert.ok(WALMART_CATEGORY_ALLOW.length > 0);
    for (const name of WALMART_CATEGORY_ALLOW) {
      assert.equal(categoryAllowed(name), true, name);
      assert.equal(groceryScopeDenial([name], name), null, name);
    }
  });

  it("denies the durable categories from the Nov 2 health check", () => {
    const denied = [
      ["Home/Appliances", "Appliances"],
      ["Home/Appliances/Dishwashers", "Dishwashers"],
      ["Home/Storage & Organization/Laundry Storage and Organization", "Laundry Storage and Organization"],
      ["Home/Services/Appliance Delivery", "Appliance Delivery"],
      ["Movies/Frozen Movies", "Frozen Movies"],
      ["Furniture", "Furniture"],
      ["Electronics", "Electronics"],
      ["Auto & Tires", "Auto & Tires"],
      ["Patio & Garden", "Patio & Garden"],
      ["Tools", "Tools"],
      ["Apparel", "Apparel"],
    ];
    for (const [path, name] of denied) {
      const reason = groceryScopeDenial([path], name);
      assert.ok(reason, name);
      assert.equal(mapToDepartment([path], name).departmentId, "other", name);
    }
  });

  it("does not treat delivery as deli or frozen movies as frozen food", () => {
    assert.equal(mapToDepartment(["Appliance Delivery"], "Appliance Delivery").departmentId, "other");
    assert.notEqual(mapToDepartment(["Deli/Sliced Meat"], "Oven Roasted Turkey").departmentId, "other");
    assert.equal(mapToDepartment(["Frozen Movies"], "Frozen Movies").departmentId, "other");
    assert.equal(mapToDepartment(["Food/Frozen Foods"], "Frozen Peas").departmentId, "frozen");
  });

  it("keeps grocery and baby consumables and drops milk replacer, lunch boxes, toys, and pet gear", () => {
    const keep = [
      { categories: ["Food/Dairy/Milk"], name: "Whole Milk" },
      { categories: ["Food/Dairy"], name: "Goat Milk" },
      { categories: ["Baby/Diapers"], name: "Pampers Swaddlers Diapers" },
      { categories: ["Baby/Wipes"], name: "Huggies Baby Wipes" },
      { categories: ["Baby/Formula"], name: "Similac Infant Formula" },
      { categories: ["Baby/Baby Food"], name: "Gerber Baby Food Peas" },
      { categories: ["Pets/Dog Food"], name: "Purina Dog Chow" },
      { categories: ["Pets/Dog Treats"], name: "Milk-Bone Dog Treats" },
      { categories: ["Pets/Cat Litter"], name: "Tidy Cats Clumping Litter" },
      { categories: ["Pets/Dog Bedding"], name: "Vibrant Life Cedar Bedding" },
      { categories: ["Deli"], name: "Lunchables Turkey and Cheddar" },
      { categories: ["Household Essentials/Paper"], name: "Paper Lunch Bags" },
      { categories: ["Household Essentials/Paper"], name: "Ziploc Sandwich Bags" },
      { categories: ["Household Essentials/Paper"], name: "Bounty Paper Towels" },
    ];
    for (const row of keep) {
      assert.equal(groceryScopeDenial(row.categories, row.name), null, row.name);
      assert.notEqual(mapToDepartment(row.categories, row.name).departmentId, "other", row.name);
    }

    const drop = [
      { categories: ["Pets/Farm Animal/Milk Replacer"], name: "Manna Pro Goat Milk Replacer", reason: "milk-replacer" },
      { categories: ["Pet Care"], name: "PetAg Esbilac Puppy Milk Replacer Powder", reason: "milk-replacer" },
      { categories: ["Pets"], name: "Foal Milk Replacer 8 lb", reason: "milk-replacer" },
      { categories: ["Home/Kitchen"], name: "Bentgo Kids Lunch Box", reason: "lunch-box" },
      { categories: ["Household Essentials"], name: "Rubbermaid Lunch Box", reason: "lunch-box" },
      { categories: ["Toys"], name: "LEGO Classic Bricks", reason: null },
      { categories: ["Pets/Dog Toys"], name: "Chuckit Ultra Ball Dog Toy", reason: "toys" },
      { categories: ["Pets"], name: "Kong Classic Dog Toy", reason: "toys" },
      { categories: ["Pets/Dog Beds"], name: "Orthopedic Dog Bed", reason: "pet-gear" },
      { categories: ["Pets"], name: "PetSafe Drinkwell Fountain", reason: "pet-gear" },
      { categories: ["Pets"], name: "IRIS USA Dog Food Storage Container", reason: "pet-gear" },
    ];
    for (const row of drop) {
      const mapped = mapToDepartment(row.categories, row.name);
      assert.equal(mapped.departmentId, "other", row.name);
      if (row.reason) {
        assert.equal(groceryScopeDenial(row.categories, row.name), row.reason, row.name);
      }
    }
    assert.equal(mapToDepartment(["Pets"], "Greenies Dental Treats").departmentId, "pet");
    assert.equal(mapToDepartment(undefined, "Milk Bone Soft Chews").departmentId, "pet");
  });
});

describe("isGroceryUpc", () => {
  it("accepts a check-digit UPC and the stored 13-digit form, and rejects a bad check and an item id", () => {
    assert.equal(isGroceryUpc("049000042566"), true);
    assert.equal(isGroceryUpc("49000042566"), true);
    assert.equal(isGroceryUpc("0004900004256"), true);
    assert.equal(isGroceryUpc("016000275287"), true);
    assert.equal(isGroceryUpc("070708200500"), true);
    assert.equal(isGroceryUpc("12345"), false);
    assert.equal(isGroceryUpc(""), false);
    assert.equal(isGroceryUpc("local:walmart:1"), false);
  });
});
