import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { collapseNearDuplicateProducts, facetsFor, filterProducts, paginateProducts, sizeClassOf, sortProducts } from "./browse";
import { demoBrowseProducts } from "./demoCatalog";
import { matchBrowseQuery } from "../../public/shopper/matchSheet.js";
import type { BrowseProduct, CatalogOffer } from "./types";

function offer(overrides: Partial<CatalogOffer> & Pick<CatalogOffer, "storeName" | "price">): CatalogOffer {
  return {
    onSale: false,
    availability: "unknown",
    priceSource: "seed",
    ...overrides,
  };
}

function product(
  overrides: Partial<BrowseProduct> & Pick<BrowseProduct, "id" | "name" | "offers">
): BrowseProduct {
  const offers = overrides.offers;
  const bestOffer = [...offers].sort((a, b) => a.price - b.price)[0];
  return {
    brand: "Brand",
    imageUrls: [],
    departmentId: "pantry",
    departmentName: "Pantry",
    storeBrand: false,
    bestOffer,
    ...overrides,
  };
}

describe("filter and sort", () => {
  const milk = product({
    id: "milk",
    name: "Whole Milk",
    brand: "Dairy Pure",
    departmentId: "dairy-eggs",
    departmentName: "Dairy & Eggs",
    subcategory: "Milk",
    sizeLabel: "1 gal",
    packageSize: { dimension: "volume", amount: 128, label: "1 gal" },
    offers: [
      offer({ storeName: "Walmart", price: 3.08, unitPrice: 3.08, onSale: true }),
      offer({ storeName: "Kroger", price: 3.49, unitPrice: 3.49 }),
    ],
  });
  const storeMilk = product({
    id: "gv",
    name: "Whole Milk",
    brand: "Great Value",
    departmentId: "dairy-eggs",
    departmentName: "Dairy & Eggs",
    storeBrand: true,
    sizeLabel: "1 gal",
    packageSize: { dimension: "volume", amount: 128, label: "1 gal" },
    offers: [offer({ storeName: "Walmart", price: 2.48, unitPrice: 2.48 })],
  });
  const chips = product({
    id: "chips",
    name: "Potato Chips",
    brand: "Clancy's",
    departmentId: "snacks",
    departmentName: "Snacks",
    storeBrand: true,
    sizeLabel: "8 oz",
    packageSize: { dimension: "weight", amount: 8, label: "8 oz" },
    offers: [offer({ storeName: "Aldi", price: 1.89, unitPrice: 3.78 })],
  });
  const halfGallon = product({
    id: "half",
    name: "Whole Milk",
    brand: "Dairy Pure",
    departmentId: "dairy-eggs",
    departmentName: "Dairy & Eggs",
    sizeLabel: "0.5 gal",
    packageSize: { dimension: "volume", amount: 64, label: "0.5 gal" },
    offers: [offer({ storeName: "Target", price: 2.29, unitPrice: 4.58 })],
  });
  const catalog = [milk, storeMilk, chips, halfGallon];

  it("filters by department, store, brand, sale, store brand, price, and size", () => {
    assert.deepEqual(
      filterProducts(catalog, { departmentId: "snacks" }).map((entry) => entry.id),
      ["chips"]
    );
    assert.deepEqual(
      filterProducts(catalog, { store: "Aldi" }).map((entry) => entry.id),
      ["chips"]
    );
    assert.deepEqual(
      filterProducts(catalog, { brand: "Great Value" }).map((entry) => entry.id),
      ["gv"]
    );
    assert.deepEqual(
      filterProducts(catalog, { onSale: true }).map((entry) => entry.id),
      ["milk"]
    );
    assert.deepEqual(
      filterProducts(catalog, { storeBrand: true }).map((entry) => entry.id).sort(),
      ["chips", "gv"]
    );
    assert.deepEqual(
      filterProducts(catalog, { minPrice: 3, maxPrice: 3.2 }).map((entry) => entry.id),
      ["milk"]
    );
    assert.equal(sizeClassOf(chips), "standard");
    assert.equal(sizeClassOf(milk), "bulk");
    assert.deepEqual(
      filterProducts(catalog, { sizeClass: "bulk", departmentId: "dairy-eggs" }).map((entry) => entry.id).sort(),
      ["gv", "half", "milk"]
    );
  });

  it("hides Other unless that department is requested", () => {
    const necklace = product({
      id: "necklace",
      name: "Personalized Necklace",
      departmentId: "other",
      departmentName: "Other",
      offers: [offer({ storeName: "Walmart", price: 12 })],
    });
    const withOther = [...catalog, necklace];
    assert.equal(filterProducts(withOther, {}).some((entry) => entry.id === "necklace"), false);
    assert.deepEqual(
      filterProducts(withOther, { departmentId: "other" }).map((entry) => entry.id),
      ["necklace"]
    );
    assert.equal(filterProducts(withOther, { query: "necklace" }).some((entry) => entry.id === "necklace"), false);
  });

  it("sorts by price, unit price, name, and on sale first", () => {
    assert.deepEqual(
      sortProducts(catalog, "price").map((entry) => entry.id),
      ["chips", "half", "gv", "milk"]
    );
    assert.deepEqual(
      sortProducts(
        filterProducts(catalog, { departmentId: "dairy-eggs" }),
        "unitPrice"
      ).map((entry) => entry.id),
      ["gv", "milk", "half"]
    );
    assert.deepEqual(
      sortProducts([chips, milk], "name").map((entry) => entry.name),
      ["Potato Chips", "Whole Milk"]
    );
    assert.equal(sortProducts(catalog, "onSale")[0]?.id, "milk");
  });

  it("leads empty-query All with everyday staples and pushes bulk coffee bundles down", () => {
    const milk = product({
      id: "milk-staple",
      name: "Whole Milk",
      brand: "Kroger",
      departmentId: "dairy-eggs",
      departmentName: "Dairy & Eggs",
      offers: [offer({ storeName: "Kroger", price: 3.29 }), offer({ storeName: "Walmart", price: 3.08 })],
    });
    const bananas = product({
      id: "bananas-staple",
      name: "Fresh Bunch of Organic Bananas",
      brand: "Fresh",
      departmentId: "produce",
      departmentName: "Produce",
      offers: [offer({ storeName: "Kroger", price: 0.69 })],
    });
    const bundle = product({
      id: "coffee-bundle",
      name: "Butter Toffee Coffee K- 24 | Bundle of 10",
      brand: "Coffee",
      departmentId: "beverages",
      departmentName: "Beverages",
      offers: [
        offer({ storeName: "Kroger", price: 163.06 }),
        offer({ storeName: "Walmart", price: 159.0 }),
      ],
    });
    const ranked = sortProducts([bundle, bananas, milk], "relevance");
    assert.equal(ranked[0]?.id === "coffee-bundle", false);
    assert.ok(["milk-staple", "bananas-staple"].includes(ranked[0]?.id ?? ""));
    assert.equal(ranked.at(-1)?.id, "coffee-bundle");
    const hardware = product({
      id: "waterer",
      name: "Chicken Waterer Poultry Nipples",
      brand: "Farm",
      departmentId: "meat-seafood",
      departmentName: "Meat & Seafood",
      offers: [offer({ storeName: "Walmart", price: 18.99 })],
    });
    const muffin = product({
      id: "muffin",
      name: 'JIFFY" Banana Muffin Mix',
      brand: "JIFFY",
      departmentId: "bakery",
      departmentName: "Bakery",
      offers: [offer({ storeName: "Kroger", price: 1.48 })],
    });
    const stapleLead = sortProducts([hardware, muffin, milk, bananas], "relevance");
    assert.ok(["milk-staple", "bananas-staple"].includes(stapleLead[0]?.id ?? ""));
    assert.equal(stapleLead[0]?.id === "waterer" || stapleLead[0]?.id === "muffin", false);
    const again = sortProducts([bundle, bananas, milk], "relevance");
    assert.deepEqual(
      again.map((entry) => entry.id),
      ranked.map((entry) => entry.id)
    );
  });

  it("suggests a shelf by how widely it is stocked, not by the lowest price", () => {
    const cheap = product({
      id: "cheap",
      name: "Odd Tiny Candy",
      brand: "Odd",
      offers: [offer({ storeName: "Aldi", price: 0.39 })],
    });
    const common = product({
      id: "common",
      name: "Whole Milk",
      brand: "Dairy Pure",
      offers: [
        offer({ storeName: "Kroger", price: 3.49 }),
        offer({ storeName: "Walmart", price: 3.29 }),
      ],
    });
    assert.equal(sortProducts([cheap, common], "relevance")[0]?.id, "common");
    assert.notEqual(sortProducts([cheap, common], "price")[0]?.id, "common");
  });

  it("ranks a query match ahead of a cheaper unrelated product", () => {
    const ranked = sortProducts(filterProducts(catalog, { query: "potato" }), "relevance", {
      query: "potato",
    });
    assert.deepEqual(
      ranked.map((entry) => entry.id),
      ["chips"]
    );
    const milkFirst = sortProducts(filterProducts(catalog, { query: "milk" }), "relevance", {
      query: "milk",
    });
    assert.ok(milkFirst.every((entry) => /milk/i.test(entry.name)));
    assert.equal(milkFirst[0]?.id, "half");
  });

  it("does not treat every cheese as parmesan", () => {
    const cheddar = product({
      id: "cheddar",
      name: "Kraft Shredded Cheddar",
      brand: "Kraft",
      departmentId: "dairy-eggs",
      departmentName: "Dairy",
      subcategory: "Cheese",
      offers: [offer({ storeName: "Kroger", price: 3.48 })],
    });
    const parmesan = product({
      id: "parm",
      name: "Grated Parmesan Cheese",
      brand: "Kroger",
      departmentId: "dairy-eggs",
      departmentName: "Dairy",
      subcategory: "Cheese",
      offers: [offer({ storeName: "Kroger", price: 4.29 })],
    });
    const found = filterProducts([cheddar, parmesan], { query: "Kroger Parmesan Grated Cheese" });
    assert.deepEqual(found.map((row) => row.id), ["parm"]);
    const shelf = filterProducts(demoBrowseProducts(), { query: "parmesan" });
    assert.ok(shelf.length > 1, "parmesan matches more than one catalog product");
    assert.ok(shelf.every((row) => /parmesan/i.test(`${row.brand} ${row.name}`)));
    assert.ok(shelf.some((row) => /kroger/i.test(row.brand)));
    assert.ok(new Set(shelf.map((row) => row.name.toLowerCase())).size > 1);
    assert.equal(matchBrowseQuery("Kroger Basil & Oregano Parmesan"), "parmesan");
    const broadened = filterProducts(demoBrowseProducts(), { query: matchBrowseQuery("Kroger Basil & Oregano Parmesan") });
    assert.ok(broadened.length > 1);
  });

  it("matches Cherry Coke to a cola that says cherry", () => {
    const classic = product({
      id: "classic",
      name: "Coca-Cola Classic",
      brand: "Coca-Cola",
      departmentId: "beverages",
      departmentName: "Beverages",
      subcategory: "Soda",
      offers: [offer({ storeName: "Kroger", price: 7 })],
    });
    const cherry = product({
      id: "cherry",
      name: "Coca-Cola Cherry",
      brand: "Coca-Cola",
      departmentId: "beverages",
      departmentName: "Beverages",
      subcategory: "Soda",
      offers: [offer({ storeName: "Kroger", price: 7.99 })],
    });
    const found = filterProducts([classic, cherry], { query: "Cherry Coke" });
    assert.deepEqual(found.map((row) => row.id), ["cherry"]);
  });

  it("paginates with an offset cursor", () => {
    const page = paginateProducts([1, 2, 3, 4, 5], 2, 2);
    assert.deepEqual(page.items, [3, 4]);
    assert.equal(page.total, 5);
    assert.equal(page.nextCursor, "4");
    assert.equal(paginateProducts([1], 0, 24).nextCursor, null);
  });

  it("lists Arm & Hammer once when the feed also says Arm and Hammer", () => {
    const hammer = (brand: string, id: string) =>
      product({
        id,
        name: "Laundry Detergent",
        brand,
        offers: [offer({ storeName: "Walmart", price: 6 })],
      });
    const facets = facetsFor([hammer("Arm & Hammer", "a"), hammer("Arm and Hammer", "b"), hammer("Tide", "c")]);
    assert.deepEqual(facets.brands, ["Arm & Hammer", "Tide"]);
  });

  it("collapses identical name/brand/size rows and keeps distinct brands", () => {
    const first = product({
      id: "eggs-a",
      name: "Large Eggs",
      brand: "Kroger",
      sizeLabel: "12 ct",
      offers: [offer({ storeName: "Kroger", price: 2.5 })],
    });
    const twin = product({
      id: "eggs-b",
      name: "Large Eggs",
      brand: "Kroger",
      sizeLabel: "12 ct",
      offers: [offer({ storeName: "Walmart", price: 2.2 })],
    });
    const otherBrand = product({
      id: "eggs-c",
      name: "Large Eggs",
      brand: "Great Value",
      sizeLabel: "12 ct",
      offers: [offer({ storeName: "Walmart", price: 2.1 })],
    });
    const collapsed = collapseNearDuplicateProducts([first, twin, otherBrand, first]);
    assert.equal(collapsed.length, 2);
    assert.equal(collapsed[0]?.offers.length, 2);
    assert.equal(collapsed[1]?.brand, "Great Value");
  });
});
