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

describe("live filtered dry-run food false positives", () => {
  const KEEP: Array<{ name: string; categories?: string[]; departmentId?: string }> = [
    { name: "KG Original Non-Dairy Powdered Coffee Creamer 16 oz 2 Pack + Free Reusable Tote Bag" },
    { name: "Simple Truth Organic House Blend Medium Dark Roast Whole Bean Coffee, 2 PACK + Free Reusable Tote Bag" },
    { name: "KG Mercado Cuban Style Espresso Ground Coffee 22 oz 2 Pack+ Free Reusable Tote Bag" },
    { name: "KG Instant Non-Fat Dry Milk Pouches 3.2 oz 2 Pack+ Free Reusable Tote Bag" },
    { name: "KG Instant Non-Fat Dry Milk Pouches 3.2 oz 2 Pack+ Free Reusable Tote Bag", categories: ["Apparel"] },
    { name: "Rapid Fire Immune Brew Coffee Pods, Super Mushroom Coffee, 16 Pods, Works in K-Cup Brewers", departmentId: "beverages" },
    { name: "Annie's Real Aged Cheddar Microwave Mac and Cheese with Organic Pasta, 4 Cups, 8.04 oz" },
    { name: "Hormel Chili With Beans, 15 Oz Microwave Cup" },
    { name: "Dinty Moore: Chicken & Dumplings Microwave Cup, 7.5 oz" },
    { name: "Lundberg Family Farms White Jasmine Rice - Microwave Ready in 90 Seconds, 8oz Pouch" },
    { name: "Lundberg Organic Cilantro Lime Rice - Microwave Ready in 90 Seconds, 8oz Pouch" },
    { name: "Veetee- Thai Jasmine Rice - 10.6oz Microwave Ready" },
    { name: "BADIA SEASONING BAGEL EVERYTHNG (PACK of 6)", categories: ["Food/Shop by Brand"], departmentId: "pantry" },
    { name: "Badia Adobo Seasoning with Cilantro & Lime, 12.75 oz", categories: ["Food/Shop by Brand"], departmentId: "pantry" },
    { name: "Baker's Unsweetened Chocolate Premium Baking Bar with 100 % Cacao, 4 oz Box", categories: ["Food/Baking/Frosting, Toppings & Decorations"], departmentId: "pantry" },
    { name: "Baker's Semi-Sweet Chocolate Premium Baking Bar with 56% Cacao, 4 oz Box", categories: ["Frosting, Toppings & Decorations"], departmentId: "pantry" },
    { name: "Simple Truth Organic™ Minced Garlic", departmentId: "produce" },
    { name: "(3 pack) Lucky Leaf Premium Caramel Apple Pie Filling 21 oz Can", departmentId: "pantry" },
    { name: "bettergoods Spring Fruit Spreads Combo Pack, 18.4 oz, 2 Count", departmentId: "pantry" },
    { name: "Bob's Red Mill Coconut Flakes", departmentId: "pantry" },
    { name: "Bob's Red Mill Whole Grain Red Bulgur", departmentId: "pantry" },
    { name: "Bob's Red Mill Yellow Corn Polenta", departmentId: "pantry" },
    { name: "Bragg® Nutritional Yeast Seasoning", departmentId: "pantry" },
  ];

  const REJECT = [
    "Reusable Tote Bag",
    "Contact Lens Case",
    "KitchenAid Wire Strainer",
    "Pyrex Deep Dish Baker",
    "Apple HomePod",
    "Evening Primrose Oil",
    "Cat Litter Box",
    "AppleCare+",
    "iPad Case",
    "Fisher-Price Coffee Mug Toy",
    "Manna Tumbler",
    "PUR Water Filter",
    "Pet Water Fountain",
    "Astroglide",
    "GE Profile Microwave",
    "Hamilton Beach Microwave Oven",
  ];

  it("keeps tote-bundle foods, microwave meals, seasonings, baking chocolate, and pantry staples in scope", () => {
    for (const row of KEEP) {
      const mapped = mapToDepartment(row.categories, row.name);
      const outside = mapped.signal === "excluded" || mapped.departmentId === "other";
      assert.equal(outside, false, `${row.name} → ${mapped.departmentId} ${mapped.reason}`);
      assert.notEqual(mapped.reason, "none", row.name);
      if (row.departmentId) {
        assert.equal(mapped.departmentId, row.departmentId, `${row.name} → ${mapped.departmentId}`);
      }
    }
  });

  it("keeps real non-grocery gear, filters, and microwave ovens out of scope", () => {
    for (const name of REJECT) {
      const mapped = mapToDepartment(undefined, name);
      const outside = mapped.signal === "excluded" || mapped.departmentId === "other";
      assert.equal(outside, true, `${name} → ${mapped.departmentId} ${mapped.reason}`);
    }
    assert.equal(mapToDepartment(["Apparel"], "Reusable Tote Bag").departmentId, "other");
    assert.equal(groceryScopeDenial(undefined, "Rubbermaid Take Alongs Mini Food Storage Containers"), null);
    assert.notEqual(groceryScopeDenial(undefined, "Rubbermaid Take Alongs Mini Food Storage Containers"), "laundry-storage");
  });

  it("keeps garlic foods in produce, garlic spices in pantry, and garlic tools out of produce", () => {
    for (const name of [
      "Simple Truth Organic™ Minced Garlic",
      "Fresh Garlic",
      "Chopped Garlic",
      "Peeled Garlic",
      "Roasted Garlic",
      "Garlic",
    ]) {
      const mapped = mapToDepartment(undefined, name);
      assert.equal(mapped.departmentId, "produce", `${name} → ${mapped.departmentId} ${mapped.reason}`);
    }
    for (const name of ["Garlic Powder", "Garlic Salt", "Granulated Garlic", "Garlic Seasoning"]) {
      const mapped = mapToDepartment(undefined, name);
      assert.equal(mapped.departmentId, "pantry", `${name} → ${mapped.departmentId} ${mapped.reason}`);
    }
    for (const name of [
      "Garlic Press",
      "Stainless Steel Garlic Press",
      "Garlic Crusher",
      "Garlic Peeler",
      "Garlic Slicer",
      "Garlic Keeper",
      "Garlic Grater",
      "Garlic Mincer",
      "Garlic Masher",
    ]) {
      const mapped = mapToDepartment(undefined, name);
      assert.equal(mapped.departmentId, "other", `${name} → ${mapped.departmentId} ${mapped.reason}`);
      assert.notEqual(mapped.departmentId, "produce", name);
    }
  });
});
