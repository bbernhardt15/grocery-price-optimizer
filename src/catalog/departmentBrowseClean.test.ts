import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { filterProducts, sortProducts } from "./browse";
import { browseDepartment, mapToDepartment } from "./departments";
import { groceryScopeDenial } from "./groceryScope";
import { isNonGroceryProduct } from "./stapleFamilies";
import type { BrowseProduct, CatalogOffer } from "./types";

function offer(price: number): CatalogOffer {
  return {
    storeName: "Kroger",
    price,
    onSale: false,
    availability: "in_stock",
    priceSource: "live",
  };
}

function product(
  id: string,
  name: string,
  departmentId: string,
  price: number,
  extra: Partial<BrowseProduct> = {}
): BrowseProduct {
  return {
    id,
    name,
    brand: extra.brand ?? "Brand",
    imageUrls: [],
    departmentId,
    departmentName: departmentId,
    storeBrand: false,
    offers: [offer(price)],
    bestOffer: offer(price),
    ...extra,
  };
}

const JUNK = {
  meat: [
    product("ulu", "Alaska Ulu Bowl Set Birch Handle Flying Eagle", "meat-seafood", 3.49),
    product("a1", "A.1. Thick & Hearty Steak Sauce", "meat-seafood", 4.48),
    product("feed", "ADM Pen Pals Egg Maker Chicken Feed", "meat-seafood", 5.48),
    product("wine", "Alamos Malbec Red Wine", "meat-seafood", 10.67),
    product("dog", "Jinx All Natural Slow-Smoked Beef Flavor Jerky Tenders for Dogs", "meat-seafood", 9.66),
  ],
  produce: [
    product("bob", "Bob Evans Gluten-Free Mashed Potatoes", "produce", 5.47),
    product("betty", "Betty Crocker Scalloped Casserole Potatoes Twin Pack", "produce", 3.08),
    product("tvp", "Bob's Red Mill TVP Textured Vegetable Protein", "produce", 32.99),
    product("sesame", "BORN WITH SEOUL Toasted White Sesame Seeds Organic", "produce", 8.88),
  ],
  dairy: [
    product("boyardee", "Chef Boyardee Mac and Cheese Microwavable Meal Bowl", "dairy-eggs", 16.87),
    product("idahoan", "Idahoan Buttery Homestyle Mashed Potatoes Pouch", "dairy-eggs", 16.91),
  ],
  pantry: [product("donate", "$10 Donation to The Kroger Co. Zero Hunger Zero Waste Foundation", "pantry", 1)],
  household: [
    product(
      "washer",
      "208-240V High-Temp Undercounter Commercial Dishwasher Glasswasher Built-In Booster Built-In Detergent & Rinse Aid Pumps 3-phrase",
      "household",
      2572
    ),
  ],
  baby: [
    product("brezza", "Baby Brezza Formula Pro Advanced Automatic Powder Mixing Formula Dispenser Machine", "baby", 229.99),
  ],
};

const KEEP = {
  meat: product("aidells", "Aidells Chicken & Apple Smoked Chicken Sausage Links", "meat-seafood", 5.97),
  produce: product("lettuce", "Boston Lettuce", "produce", 2.99),
  dairy: product("milk", "Whole Milk", "dairy-eggs", 3.28),
  pantry: product("rice", "Ben's Ready Rice Cilantro Lime Flavored Easy Dinner Side Pouch", "pantry", 2.5),
  household: product("towels", "Bounty Paper Towels", "household", 8.49),
  baby: product("wipes", "Aveeno Baby All Over Baby Wipes", "baby", 7.96),
};

describe("department browse stays grocery", () => {
  it("reclassifies steak sauce, wine, mashed potatoes, and boxed mac and cheese", () => {
    assert.equal(mapToDepartment(undefined, "A.1. Thick & Hearty Steak Sauce").departmentId, "pantry");
    assert.equal(mapToDepartment(undefined, "Alamos Malbec Red Wine").departmentId, "beverages");
    assert.equal(mapToDepartment(undefined, "Bob Evans Gluten-Free Mashed Potatoes").departmentId, "pantry");
    assert.equal(mapToDepartment(undefined, "Chef Boyardee Mac and Cheese Microwavable Meal Bowl").departmentId, "pantry");
    assert.equal(browseDepartment(undefined, "Idahoan Buttery Homestyle Mashed Potatoes Pouch", "dairy-eggs"), "pantry");
  });

  it("treats bowl sets, chicken feed, donations, commercial dishwashers, and formula machines as non-grocery", () => {
    const blocked = [
      "Alaska Ulu Bowl Set Birch Handle Flying Eagle",
      "ADM Pen Pals Egg Maker Chicken Feed",
      "$10 Donation to The Kroger Co. Zero Hunger Zero Waste Foundation",
      "208-240V High-Temp Undercounter Commercial Dishwasher Glasswasher Built-In Booster Built-In Detergent & Rinse Aid Pumps",
      "Baby Brezza Formula Pro Advanced Automatic Powder Mixing Formula Dispenser Machine",
    ];
    for (const name of blocked) {
      if (/chicken feed/i.test(name)) {
        assert.equal(mapToDepartment(undefined, name).departmentId, "pet", name);
        continue;
      }
      assert.equal(isNonGroceryProduct({ name, departmentId: "household" }), true, name);
      assert.ok(groceryScopeDenial(undefined, name), name);
      assert.equal(mapToDepartment(undefined, name).departmentId, "other", name);
    }
    assert.equal(isNonGroceryProduct({ name: "Cascade Dishwasher Detergent Pods", departmentId: "household" }), false);
    assert.equal(mapToDepartment(undefined, "Whole Milk").departmentId, "dairy-eggs");
  });

  it("keeps Meat & Seafood, Produce, Dairy & Eggs, Pantry, Household, and Baby clean", () => {
    const catalog = [
      ...JUNK.meat,
      ...JUNK.produce,
      ...JUNK.dairy,
      ...JUNK.pantry,
      ...JUNK.household,
      ...JUNK.baby,
      KEEP.meat,
      KEEP.produce,
      KEEP.dairy,
      KEEP.pantry,
      KEEP.household,
      KEEP.baby,
    ];
    const cases: Array<[string, string[], string]> = [
      ["meat-seafood", JUNK.meat.map((row) => row.id), KEEP.meat.id],
      ["produce", JUNK.produce.map((row) => row.id), KEEP.produce.id],
      ["dairy-eggs", JUNK.dairy.map((row) => row.id), KEEP.dairy.id],
      ["pantry", JUNK.pantry.map((row) => row.id), KEEP.pantry.id],
      ["household", JUNK.household.map((row) => row.id), KEEP.household.id],
      ["baby", JUNK.baby.map((row) => row.id), KEEP.baby.id],
    ];
    for (const [departmentId, junkIds, keepId] of cases) {
      const shown = filterProducts(catalog, { departmentId }).map((row) => row.id);
      assert.ok(shown.includes(keepId), `${departmentId} kept ${keepId}`);
      for (const junkId of junkIds) {
        assert.equal(shown.includes(junkId), false, `${departmentId} hid ${junkId}`);
      }
    }
    const all = filterProducts(catalog, {}).map((row) => row.id);
    for (const junk of [...JUNK.meat, ...JUNK.household, ...JUNK.baby, ...JUNK.pantry]) {
      if (junk.id === "a1" || junk.id === "wine") continue;
      assert.equal(all.includes(junk.id), false, `all hid ${junk.id}`);
    }
  });

  it("ranks everyday staples ahead of leftover alphabetical specialty rows on an empty query", () => {
    const milk = product("milk", "Whole Milk", "dairy-eggs", 3.28);
    const odd = product("odd", "Aardvark Specialty Gift Crate", "dairy-eggs", 2.1);
    const ranked = sortProducts([odd, milk], "relevance");
    assert.equal(ranked[0]?.id, "milk");
  });
});
