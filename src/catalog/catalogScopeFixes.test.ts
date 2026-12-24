import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isCoffeeConsumableName, isCoffeeHardwareName, mapToDepartment } from "./departments";
import { groceryScopeDenial } from "./groceryScope";

const KEEP_PODS = [
  "Gloria Jeans Coffee, Butter Toffee, K-Cup Portion Pack For Keurig K-Cup Brewers (Pack Of 24)",
  "Starbucks Medium Roast K-Cup Coffee Pods, Colombia For Keurig Brewers, 10 Count (Pack Of 6)",
  "Community Coffee Mardi Gras King Cake Flavored 36 Count Coffee Pods, Medium Roast, Compatible with Keurig 2.0 K-Cup Brewers (12 Count, Pack of 3)",
  "Mccafe Premium Roast Decaf K-Cup For Keurig Brewers, 24 Count",
  "Dunkin Donuts Dark Roast Coffee K-Cups For Keurig K Cup Brewers (64)",
  "Green Mountain K-Cup Pods",
  "Nespresso Espresso Capsules",
  "Nespresso Vertuo Capsules",
  "Celestial Seasonings K-Cup Tea Pods",
  "Melitta Cone Coffee Filters",
  "Mr Coffee Coffee Filters 100 Count",
  "Swiss Miss Hot Cocoa Mix",
];

const KEEP_FOOD = [
  "Private Selection Julienne Cut Sun Dried Tomatoes 7 oz - Pack of 2",
  "Great Value Diced Tomatoes 14.5 oz",
  "Simple Truth Organic Diced Tomatoes",
  "Hunt's Tomato Paste",
  "Bush's Best Black Beans",
  "Bertolli Extra Virgin Olive Oil",
  "Simple Truth Organic Quinoa",
  "Private Selection Dried Cranberries",
];

const REJECT = [
  { name: "Keurig K-Cup Coffee Maker", departmentId: "other" },
  { name: "K-Cup Brewer", departmentId: "other" },
  { name: "Hamilton Beach 12 Cup Coffee Maker", departmentId: "other" },
  { name: "Nespresso VertuoPlus Coffee and Espresso Machine", departmentId: "other" },
  { name: "Keurig Water Filter 2 pack", departmentId: "other" },
  { name: "Starbucks Drinkware", departmentId: "other" },
  { name: "Starbucks Ceramic Travel Mug", departmentId: "other" },
  { name: "Yeti Rambler Tumbler", departmentId: "other" },
  { name: "Drive Medical Wheelchair Cushion", departmentId: "other" },
  { name: "Beautyrest", departmentId: "other" },
  { name: "Beautyrest Queen Mattress", departmentId: "other" },
  { name: "Beautyrest Pillow", departmentId: "other" },
  { name: "Wonder Lab Hello Kitty Food Truck", departmentId: "other" },
  { name: "Toy Catalog Wonder Lab Hello Kitty Food Truck", departmentId: "other" },
];

describe("live catalog scope false positives", () => {
  it("keeps K-Cup pods and coffee consumables in beverages", () => {
    for (const name of KEEP_PODS) {
      assert.equal(isCoffeeHardwareName(name), false, name);
      const mapped = mapToDepartment(["Food/Beverages"], name);
      assert.equal(mapped.departmentId, "beverages", `${name} → ${mapped.departmentId} ${mapped.reason}`);
      assert.notEqual(mapped.signal, "excluded", name);
      const named = mapToDepartment(undefined, name);
      assert.equal(named.departmentId, "beverages", `${name} name-only → ${named.departmentId} ${named.reason}`);
    }
  });

  it("keeps packaged grocery foods out of Other", () => {
    for (const name of KEEP_FOOD) {
      const mapped = mapToDepartment(undefined, name);
      assert.notEqual(mapped.departmentId, "other", `${name} → ${mapped.reason}`);
      assert.notEqual(mapped.reason, "none", name);
    }
    const tomatoes = mapToDepartment(undefined, "Private Selection Julienne Cut Sun Dried Tomatoes 7 oz - Pack of 2");
    assert.equal(tomatoes.departmentId, "pantry");
    assert.equal(mapToDepartment(undefined, "Roma Tomato").departmentId, "produce");
  });

  it("still rejects brewers, drinkware, bedding, toys, and mobility gear", () => {
    for (const row of REJECT) {
      const mapped = mapToDepartment(undefined, row.name);
      assert.equal(mapped.departmentId, row.departmentId, `${row.name} → ${mapped.departmentId} ${mapped.reason}`);
    }
    assert.equal(isCoffeeHardwareName("Keurig K-Cup Coffee Maker"), true);
    assert.equal(isCoffeeHardwareName("K-Cup Brewer"), true);
    assert.equal(groceryScopeDenial(["Home/Kitchen/Drinkware"], "Starbucks Drinkware"), "drinkware");
    assert.equal(mapToDepartment(["Home/Kitchen & Dining/Drinkware"], "Starbucks Drinkware").departmentId, "other");
    assert.equal(mapToDepartment(["Food/Beverages"], "Starbucks Drinkware").departmentId, "other");
  });

  it("files horse shampoo as pet care and Beautyrest as other", () => {
    const horse = mapToDepartment(undefined, "Horse Shampoo");
    assert.equal(horse.departmentId, "pet");
    assert.notEqual(horse.departmentId, "personal-care");
    assert.equal(mapToDepartment(["Personal Care"], "Horse Shampoo").departmentId, "pet");
    assert.equal(mapToDepartment(undefined, "Mane n Tail Horse Shampoo").departmentId, "pet");
    assert.equal(mapToDepartment(undefined, "Pantene Shampoo").departmentId, "personal-care");
    assert.equal(mapToDepartment(["Home/Bedding"], "Beautyrest").departmentId, "other");
    assert.equal(mapToDepartment(undefined, "Dove Beauty Bar").departmentId, "personal-care");
  });

  it("does not file Hello Kitty toys as pet food", () => {
    const toy = mapToDepartment(undefined, "Wonder Lab Hello Kitty Food Truck");
    assert.equal(toy.departmentId, "other");
    assert.notEqual(toy.departmentId, "pet");
    assert.equal(mapToDepartment(["Toys/Toy Catalog"], "Wonder Lab Hello Kitty Food Truck").departmentId, "other");
    assert.equal(mapToDepartment(["Pets/Cat Food"], "Fancy Feast Gravy Lovers Cat Food").departmentId, "pet");
    assert.equal(mapToDepartment(undefined, "Fancy Feast Gravy Lovers Cat Food").departmentId, "pet");
  });

  it("keeps coffee accessories, reusable pods, and cleaning pods out of beverages", () => {
    const accessories = [
      "Keurig K-Cup Pod Holder",
      "K-Cup Holder Carousel",
      "Reusable Metal K-Cup",
      "Keurig Cleaning Pods 4 Count",
      "Keurig Rinse Pods",
      "Nespresso Cleaning Capsules",
      "Nespresso Pod Holder",
      "Gold Tone Reusable Coffee Filter",
      "Coffee Filter Holder",
    ];
    for (const name of accessories) {
      assert.equal(isCoffeeHardwareName(name), true, name);
      assert.equal(isCoffeeConsumableName(name), false, name);
      const mapped = mapToDepartment(undefined, name);
      assert.equal(mapped.departmentId, "other", `${name} → ${mapped.departmentId} ${mapped.reason}`);
      assert.equal(mapToDepartment(["Food/Beverages"], name).departmentId, "other", name);
    }
    for (const name of KEEP_PODS) {
      assert.equal(isCoffeeHardwareName(name), false, name);
      assert.equal(mapToDepartment(undefined, name).departmentId, "beverages", name);
    }
  });

  it("does not let food-name fallbacks pull non-food into pantry or produce", () => {
    assert.equal(mapToDepartment(undefined, "Black Bean Bag Chair").departmentId, "other");
    assert.notEqual(mapToDepartment(undefined, "Black Bean Bag Chair").departmentId, "pantry");
    assert.equal(mapToDepartment(undefined, "Tomato Cage 3 Pack").departmentId, "other");
    assert.notEqual(mapToDepartment(undefined, "Tomato Cage 3 Pack").departmentId, "produce");
    assert.equal(mapToDepartment(undefined, "Tomato Seeds Heirloom").departmentId, "other");
    assert.notEqual(mapToDepartment(undefined, "Tomato Seeds Heirloom").departmentId, "produce");
    const hairOil = mapToDepartment(undefined, "Olive Oil Hair Oil");
    assert.ok(hairOil.departmentId === "personal-care" || hairOil.departmentId === "other", hairOil.departmentId);
    assert.notEqual(hairOil.departmentId, "pantry");
    assert.equal(mapToDepartment(undefined, "Olive Oil Body Lotion").departmentId, "personal-care");
    assert.equal(mapToDepartment(undefined, "Quinoa Shampoo").departmentId, "personal-care");
    assert.equal(mapToDepartment(undefined, "Private Selection Julienne Cut Sun Dried Tomatoes 7 oz - Pack of 2").departmentId, "pantry");
    assert.equal(mapToDepartment(undefined, "Great Value Diced Tomatoes 14.5 oz").departmentId, "pantry");
    assert.equal(mapToDepartment(undefined, "Bush's Best Black Beans").departmentId, "pantry");
    assert.equal(mapToDepartment(undefined, "Bertolli Extra Virgin Olive Oil").departmentId, "pantry");
    assert.equal(mapToDepartment(undefined, "Simple Truth Organic Quinoa").departmentId, "pantry");
    assert.equal(mapToDepartment(undefined, "Private Selection Dried Cranberries").departmentId, "pantry");
    assert.equal(mapToDepartment(undefined, "Roma Tomato").departmentId, "produce");
  });

  it("maps Keurig rinse pods to other and keeps a cookie carousel tin as food", () => {
    assert.equal(mapToDepartment(undefined, "Keurig Rinse Pods").departmentId, "other");
    assert.equal(mapToDepartment(["Food/Beverages"], "Keurig Rinse Pods").departmentId, "other");
    assert.equal(mapToDepartment(undefined, "K-Cup Holder Carousel").departmentId, "other");
    const tin = mapToDepartment(undefined, "Cookie Carousel Tin");
    assert.notEqual(tin.departmentId, "other", tin.reason);
    assert.equal(tin.departmentId, "snacks");
  });
});

