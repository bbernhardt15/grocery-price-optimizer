import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isCoffeeConsumableName, isCoffeeHardwareName, mapToDepartment } from "./departments";
import { groceryScopeDenial, isSodaMakerConsumableName, isSodaMakerHardwareName } from "./groceryScope";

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

describe("live dry-run food, baby, pet, and OTC false positives", () => {
  const KEEP: Array<{ name: string; categories?: string[] }> = [
    {
      name: "Let's Bake Cake in a Mug with a Ghirardelli Treat. Item includes One Reusable Ceramic Mug. One 3.2oz Chocolate Brownie Baking Mix. One 0.415oz Peppermint Bark Ghirardelli Square.",
    },
    { name: "Ghirardelli Cocoa and Chocolate Travel Mug Christmas Gift Set, 1.26oz" },
    { name: "Hershey's Mini Kisses Mug Cake Mix, 3 oz , with 10 oz Ceramic Mug" },
    { name: "Cointreau L'Unique 750ml Gift Set with Metal Margarita Tumbler and Jigger" },
    { name: "Cointreau L'Unique 750ml Gift Set with Metal Margarita Tumbler and Jigger", categories: ["Adult Beverages"] },
    { name: "Wondertreats Goal! with Toys and Assorted Candies Easter Basket" },
    {
      name: "Decaf K-Cup Coffee Variety Pack, 96 Count Sampler Featuring Starbucks, Green Mountain, Van Houtte & Faro, Keurig K-Cup Brewers",
    },
    { name: "Starbucks Holiday Gift Pack - Savor the moment with Stainless Steel Tumbler and Starbucks Holiday Blend" },
    { name: "Starbucks Holiday Gift Pack - Savor the moment with Stainless Steel Tumbler and Starbucks Peppermint Cocoa" },
    { name: "Starbucks Holiday Gift Pack - Ceramic mug and Starbucks Peppermint or Classic Hot Cocoa" },
    { name: "Starbucks® Home & Away Ground Coffee, Hot Cocoa Mix & Ceramic Mugs Gift Set 4 pc Box" },
    { name: "Comforts™ Apple Fruit Crisps" },
    { name: "Comforts™ Apple Fruit Crisps", categories: ["Baby"] },
    { name: "Comforts™ Apple Fruit Crisps", categories: ["Food/Baby"] },
    { name: "Navitas Organics Turmeric Powder" },
    { name: "Truvia Original Calorie-Free Sweetener from the Stevia Leaf Packets, 140 Count, 9.87 oz Carton" },
    { name: "KULI KULI Organic Pure Moringa Powder" },
    { name: "Beyond Good Organic Pure Ground Vanilla Powder" },
    { name: "Goodness Gardens Organic Cilantro Clamshell" },
    { name: "Simpli Tropical Fruits Oatshakes, 8.45 oz (Pack of 10)" },
    { name: "SOYJOY Fruit & Soy Bar Berry 1.06 oz" },
    { name: "Wild Harvest Fruit and Veggie Crunch Treats for Ferrets, 7.0 oz" },
    { name: "Pennington Ultra Nuts & Fruit Blend Waste Free Dry Wild Bird Seed, 2.5 lb., 1 Pack" },
    { name: "Pennington Ultra Nuts & Fruit Blend Waste Free Dry Wild Bird Seed, 2.5 lb., 1 Pack", categories: ["Patio & Garden"] },
    { name: "Pennington Nut and Fruit Treat Bell, Wild Bird Feed and Bird Seeds, 15 oz., Dry, 1 Pack" },
    {
      name: "Pennington Nut and Fruit Treat Bell, Wild Bird Feed and Bird Seeds, 15 oz., Dry, 1 Pack",
      categories: ["Patio & Garden"],
    },
    { name: "Nicorette Nicotine Gum Fruit Chill" },
    { name: "SUDAFED PE Children's Nasal Decongestant Liquid" },
    { name: "Motrin Infants' Berry Drops" },
    { name: "Motrin Infants' Berry Drops", categories: ["Baby/Health"] },
    { name: "Childrens Motrin" },
    { name: "Sambucol Immune Support Black ElderBerry" },
    { name: "Natrol Cranberry" },
    { name: "Hrb Cranberry" },
    { name: "Vicks ZzzQuil PURE Zzzs Gummies" },
    { name: "Vicks VapoRub" },
    { name: "Natures Way Cran Rx" },
    { name: "Nature's Way Cranberry" },
    { name: "Goody's Extra Strength Headache Powder" },
  ];

  const REJECT = [
    "Elegant Expressions by Hosley Warming Oil, Vanilla Berry Bliss",
    "Cafe Brew Reusable Single Serve Coffee Filter System for K-Cups Systems",
    "Keurig My K-Cup Reusable Coffee Filter",
    "Keurig Rinse Pods",
    "Yeti Rambler Tumbler",
    "Starbucks Ceramic Travel Mug",
    "Manna Tumbler",
    "Ceramic Mug",
    "Coffee Mug",
    "Dunkin Coffee Travel Mug",
    "Starbucks Coffee Ceramic Mug",
    "Holiday Blend Candle",
    "Vicks Humidifier",
    "Nature Way Cranberry Soap",
    "Stainless Steel Tumbler",
    "Yeti Tumbler Gift Set",
    "Fisher-Price Coffee Mug Toy",
    "Candy Toy",
    "Chuckit Ultra Ball Dog Toy",
    "Orthopedic Dog Bed",
    "Pet cage hammock",
    "Ferret hammock",
    "Bird cage perch",
    "Wild Bird Feeder",
    "Bird Feeder with Seed",
    "Garlic Press",
    "Keurig K-Cup Coffee Maker",
    "K-Cup Brewer",
  ];

  it("keeps mug gift sets, K-Cup packs, baby snacks, spices, pet food, and OTC in scope", () => {
    for (const row of KEEP) {
      const mapped = mapToDepartment(row.categories, row.name);
      const outside = mapped.signal === "excluded" || mapped.departmentId === "other";
      assert.equal(outside, false, `${row.categories?.join("/") ?? ""} ${row.name} → ${mapped.departmentId} ${mapped.reason}`);
      assert.notEqual(mapped.reason, "none", row.name);
    }
    assert.equal(mapToDepartment(["Baby"], "Comforts™ Apple Fruit Crisps").departmentId, "baby");
    assert.equal(mapToDepartment(undefined, "Goodness Gardens Organic Cilantro Clamshell").departmentId, "produce");
    assert.equal(mapToDepartment(undefined, "Navitas Organics Turmeric Powder").departmentId, "pantry");
    assert.equal(mapToDepartment(undefined, "Wild Harvest Fruit and Veggie Crunch Treats for Ferrets, 7.0 oz").departmentId, "pet");
    assert.equal(
      mapToDepartment(["Patio & Garden"], "Pennington Ultra Nuts & Fruit Blend Waste Free Dry Wild Bird Seed, 2.5 lb., 1 Pack")
        .departmentId,
      "pet"
    );
    assert.equal(mapToDepartment(undefined, "Motrin Infants' Berry Drops").departmentId, "personal-care");
    assert.equal(
      mapToDepartment(
        undefined,
        "Decaf K-Cup Coffee Variety Pack, 96 Count Sampler Featuring Starbucks, Green Mountain, Van Houtte & Faro, Keurig K-Cup Brewers"
      ).departmentId,
      "beverages"
    );
    assert.equal(
      mapToDepartment(undefined, "Cointreau L'Unique 750ml Gift Set with Metal Margarita Tumbler and Jigger").departmentId,
      "pantry"
    );
    assert.equal(
      mapToDepartment(["Adult Beverages"], "Cointreau L'Unique 750ml Gift Set with Metal Margarita Tumbler and Jigger").departmentId,
      "beverages"
    );
  });

  it("keeps warming oils, bare drinkware, reusable filters, toys, feeders, and pet hammocks out of scope", () => {
    for (const name of REJECT) {
      const mapped = mapToDepartment(undefined, name);
      const outside = mapped.signal === "excluded" || mapped.departmentId === "other";
      assert.equal(outside, true, `${name} → ${mapped.departmentId} ${mapped.reason}`);
    }
    assert.equal(isCoffeeHardwareName("Cafe Brew Reusable Single Serve Coffee Filter System for K-Cups Systems"), true);
    assert.equal(isCoffeeHardwareName("Keurig My K-Cup Reusable Coffee Filter"), true);
    assert.equal(
      isCoffeeHardwareName(
        "Decaf K-Cup Coffee Variety Pack, 96 Count Sampler Featuring Starbucks, Green Mountain, Van Houtte & Faro, Keurig K-Cup Brewers"
      ),
      false
    );
    assert.equal(groceryScopeDenial(undefined, "Yeti Rambler Tumbler"), "drinkware");
    assert.equal(groceryScopeDenial(undefined, "Chuckit Ultra Ball Dog Toy"), "toys");
    assert.equal(mapToDepartment(undefined, "Cranberry Juice").departmentId, "beverages");
    assert.equal(mapToDepartment(undefined, "Turmeric Capsules").departmentId, "personal-care");
  });

  it("does not let bare coffee, holiday blend, vicks, or cranberry soap leak into grocery aisles", () => {
    for (const name of [
      "Dunkin Coffee Travel Mug",
      "Starbucks Coffee Ceramic Mug",
      "Coffee Mug",
      "Ceramic Mug",
      "Holiday Blend Candle",
      "Vicks Humidifier",
      "Nature Way Cranberry Soap",
    ]) {
      const mapped = mapToDepartment(undefined, name);
      assert.equal(mapped.departmentId, "other", `${name} → ${mapped.departmentId} ${mapped.reason}`);
    }
    assert.equal(groceryScopeDenial(undefined, "Dunkin Coffee Travel Mug"), "drinkware");
    assert.equal(groceryScopeDenial(undefined, "Starbucks Coffee Ceramic Mug"), "drinkware");
    assert.equal(groceryScopeDenial(undefined, "Coffee Mug"), "drinkware");
    assert.equal(groceryScopeDenial(undefined, "Ceramic Mug"), "drinkware");
    assert.equal(
      mapToDepartment(
        undefined,
        "Starbucks Holiday Gift Pack - Savor the moment with Stainless Steel Tumbler and Starbucks Holiday Blend"
      ).departmentId,
      "beverages"
    );
    assert.equal(mapToDepartment(undefined, "Vicks ZzzQuil PURE Zzzs Gummies").departmentId, "personal-care");
    assert.equal(mapToDepartment(undefined, "Vicks VapoRub").departmentId, "personal-care");
    assert.equal(mapToDepartment(undefined, "Natures Way Cran Rx").departmentId, "personal-care");
    assert.equal(mapToDepartment(undefined, "Nature's Way Cranberry").departmentId, "personal-care");
    assert.equal(
      mapToDepartment(undefined, "Ghirardelli Cocoa and Chocolate Travel Mug Christmas Gift Set, 1.26oz").departmentId,
      "pantry"
    );
    assert.equal(
      mapToDepartment(undefined, "Hershey's Mini Kisses Mug Cake Mix, 3 oz , with 10 oz Ceramic Mug").departmentId,
      "pantry"
    );
  });
});

describe("final live food and beverage false positives", () => {
  const KEEP: Array<{ name: string; categories?: string[]; departmentId: string | string[] }> = [
    {
      name: "Milk Magic Strawberry Milk Flavoring Straws 4 Count",
      categories: ["Party & Occasions"],
      departmentId: "beverages",
    },
    {
      name: "Milk Magic Strawberry Milk Flavoring Straws 4 Count",
      categories: ["Home/Party & Occasions"],
      departmentId: "beverages",
    },
    { name: "Milk Magic Strawberry Milk Flavoring Straws 4 Count", departmentId: "beverages" },
    {
      name: "SodaStream USA 238131 440 ml Cola Soda Mix",
      categories: ["Appliances"],
      departmentId: "beverages",
    },
    {
      name: "SodaStream USA 238131 440 ml Cola Soda Mix",
      categories: ["Home/Appliances"],
      departmentId: "beverages",
    },
    { name: "SodaStream USA 238131 440 ml Cola Soda Mix", departmentId: "beverages" },
    {
      name: "Tonnelli 100% Pure Kosher Grapeseed Oil, 33.8oz Bottle, Gourmet Quality, Product of Spain, Non GMO Verified, Certified Kosher, Perfect for High Heat Frying and Cooking",
      categories: ["Seasonal"],
      departmentId: "pantry",
    },
    {
      name: "Tonnelli 100% Pure Kosher Grapeseed Oil, 33.8oz Bottle, Gourmet Quality, Product of Spain, Non GMO Verified, Certified Kosher, Perfect for High Heat Frying and Cooking",
      categories: ["Food/Seasonal"],
      departmentId: "pantry",
    },
    {
      name: "Shahia Premium Fruit Nectar Cocktail, 33.8 Fl Oz",
      categories: ["Seasonal"],
      departmentId: "beverages",
    },
    {
      name: "Shahia Premium Fruit Nectar Cocktail, 33.8 Fl Oz",
      categories: ["Food/Seasonal"],
      departmentId: "beverages",
    },
    { name: "Chiquita: Red Apple Bites, 12 oz", categories: ["Baby"], departmentId: "produce" },
    { name: "Chiquita: Red Apple Bites, 12 oz", categories: ["Food/Baby"], departmentId: "produce" },
    { name: "Chiquita: Red Apple Bites, 12 oz", departmentId: "produce" },
    {
      name: "Parent's Choice: Pineapple-Pear Little Fruits, 1 oz",
      categories: ["Baby"],
      departmentId: "baby",
    },
    {
      name: "Parent's Choice: Pineapple-Pear Little Fruits, 1 oz",
      categories: ["Food/Baby"],
      departmentId: "baby",
    },
    {
      name: "Once Upon a Farm™ Organic Smart Wheels Pineapple & Greens Bars",
      categories: ["Baby"],
      departmentId: "baby",
    },
    {
      name: "Once Upon a Farm™ Organic Smart Wheels Pineapple & Greens Bars",
      categories: ["Food/Baby"],
      departmentId: "baby",
    },
    { name: "Roots Farm Fresh World Famous Tater Tots", departmentId: "frozen" },
    { name: "Microbreweries Mikes Harder Fruit Punch 1/24c", departmentId: "beverages" },
    { name: "Atkins Day Break: 5 Fruit Crumble Bars, 6 Oz", departmentId: ["breakfast", "snacks"] },
    {
      name: "ZonePerfect Keto Shake, Pineapple Coconut, True Keto Macros To Burn Body Fat, Made With MCTs",
      departmentId: "beverages",
    },
  ];

  const REJECT = [
    "Soda Stream 6093976 30 oz Fizz & Go Carbonator Bottle - Pink",
    "SodaStream Terra Sparkling Water Maker",
    "SodaStream CO2 Carbonator Cylinder",
    "SodaStream 1L Carbonating Bottles Twin Pack",
    "Summer Infant - Secure Comfort Foam Booster, Rasberry",
    "Little Remedies Gas Relief Drops, Natural Berry Flavor, Safe for Newborns, Children's Health 1 fl oz",
    "Parent's Choice Bottle",
    "Parent's Choice Pacifier",
    "Parent's Choice Sippy Cup",
    "Parent's Choice Stroller",
    "Parent's Choice High Chair",
    "Vibrant Life Apple Flavored Horse Treat Nuggets, 4 lb",
    "Kaytee Alfalfa Nibblers -- Berry 5 oz",
    "Supreme Tiny Friends Farm Harry Hamster Fruity Nutty Mix",
    "Akasha Faux Orange Fruit",
    "Organic Potted Cilantro Green Live Plant, 1 Each",
    "Apple iPhone 5 32gb",
    "Applecare+ for iPhone",
    "Onn Apple 30pin Sync & Charge Cbl",
    "Cafe Brew Reusable Single Serve Coffee Filter System",
    "Keurig My K-Cup Reusable Coffee Filter",
    "Manna™ Studded Tumbler",
    "Thermos ICON Series Insulated Tumbler",
    "ripple Passion Fruit 0% Nicotine Diffuser",
    "Harmless Cigarette,Mixed Berry & Tropical Fusion,Quit Smoking Aid",
    "Blistex Superfruit Soother Lip Protectant",
    "Orajel Oj Toddler Trng Tp Fruit",
    "Party Straws 50 Count",
  ];

  it("rescues the 11 live grocery and beverage titles from Other", () => {
    for (const row of KEEP) {
      const mapped = mapToDepartment(row.categories, row.name);
      const outside = mapped.signal === "excluded" || mapped.departmentId === "other";
      assert.equal(
        outside,
        false,
        `${row.categories?.join("/") ?? ""} ${row.name} → ${mapped.departmentId} ${mapped.reason}`
      );
      assert.notEqual(mapped.reason, "none", row.name);
      const allowed = Array.isArray(row.departmentId) ? row.departmentId : [row.departmentId];
      assert.equal(
        allowed.includes(mapped.departmentId),
        true,
        `${row.name} → ${mapped.departmentId} ${mapped.reason}`
      );
    }
    assert.equal(isSodaMakerConsumableName("SodaStream USA 238131 440 ml Cola Soda Mix"), true);
    assert.equal(isSodaMakerHardwareName("SodaStream USA 238131 440 ml Cola Soda Mix"), false);
    assert.equal(groceryScopeDenial(["Home/Appliances"], "SodaStream USA 238131 440 ml Cola Soda Mix"), null);
    assert.equal(
      mapToDepartment(["Party & Occasions"], "Milk Magic Strawberry Milk Flavoring Straws 4 Count").reason?.includes(
        "party"
      ),
      false
    );
  });

  it("keeps soda-maker hardware, baby gear, pet feed, electronics, and personal-care false friends out of scope", () => {
    for (const name of REJECT) {
      const mapped = mapToDepartment(undefined, name);
      const outside = mapped.signal === "excluded" || mapped.departmentId === "other";
      assert.equal(outside, true, `${name} → ${mapped.departmentId} ${mapped.reason}`);
    }
    assert.equal(isSodaMakerHardwareName("Soda Stream 6093976 30 oz Fizz & Go Carbonator Bottle - Pink"), true);
    assert.equal(groceryScopeDenial(undefined, "Soda Stream 6093976 30 oz Fizz & Go Carbonator Bottle - Pink"), "appliances");
    assert.equal(
      mapToDepartment(["Home/Appliances"], "Soda Stream 6093976 30 oz Fizz & Go Carbonator Bottle - Pink").departmentId,
      "other"
    );
    assert.equal(mapToDepartment(["Baby"], "Parent's Choice Pacifier").departmentId, "other");
    assert.equal(mapToDepartment(["Baby"], "Parent's Choice Sippy Cup").departmentId, "other");
    assert.equal(mapToDepartment(["Baby"], "Parent's Choice Stroller").departmentId, "other");
    assert.equal(mapToDepartment(["Baby"], "Parent's Choice High Chair").departmentId, "other");
    assert.equal(mapToDepartment(["Baby"], "Parent's Choice Bottle").departmentId, "other");
    assert.equal(mapToDepartment(["Baby"], "Summer Infant - Secure Comfort Foam Booster, Rasberry").departmentId, "other");
    assert.equal(
      mapToDepartment(["Baby"], "Little Remedies Gas Relief Drops, Natural Berry Flavor, Safe for Newborns, Children's Health 1 fl oz")
        .departmentId,
      "other"
    );
    assert.equal(mapToDepartment(["Baby"], "Orajel Oj Toddler Trng Tp Fruit").departmentId, "other");
    assert.equal(mapToDepartment(["Party & Occasions"], "Party Straws 50 Count").departmentId, "other");
    assert.equal(groceryScopeDenial(undefined, "Akasha Faux Orange Fruit"), "faux-fruit");
    assert.equal(groceryScopeDenial(undefined, "Organic Potted Cilantro Green Live Plant, 1 Each"), "live-plant");
    assert.equal(groceryScopeDenial(undefined, "Apple iPhone 5 32gb"), "electronics");
    assert.notEqual(mapToDepartment(undefined, "Grapeseed Oil Hair Serum").departmentId, "pantry");
  });

  it("keeps adversarial soda, oil, baby, and brand-gear counterexamples out of grocery aisles", () => {
    const sodaHardware = [
      "SodaStream Carbonator Bottle with Cola Flavor Drops",
      "SodaStream Fizz & Go Carbonator Bottle Cola Flavor",
      "SodaStream Terra Sparkling Water Maker with Cola Syrup",
      "SodaStream CO2 Cylinder and Cola Syrup Bundle",
      "SodaStream Machine Cola Flavor Pack",
      "Soda Stream 6093976 30 oz Fizz & Go Carbonator Bottle - Pink",
    ];
    for (const name of sodaHardware) {
      assert.equal(isSodaMakerHardwareName(name), true, name);
      assert.equal(isSodaMakerConsumableName(name), false, name);
      const mapped = mapToDepartment(undefined, name);
      assert.equal(mapped.departmentId, "other", `${name} → ${mapped.departmentId} ${mapped.reason}`);
    }
    assert.equal(mapToDepartment(undefined, "SodaStream USA 238131 440 ml Cola Soda Mix").departmentId, "beverages");

    const seasonalRejects = [
      "Grapeseed Oil Diffuser Blend",
      "Grapeseed Oil Candle",
      "Akasha Faux Orange Fruit Nectar",
      "Fruit Nectar Scented Candle",
    ];
    for (const name of seasonalRejects) {
      const mapped = mapToDepartment(["Seasonal"], name);
      assert.equal(mapped.departmentId, "other", `${name} → ${mapped.departmentId} ${mapped.reason}`);
    }
    assert.equal(groceryScopeDenial(["Seasonal"], "Akasha Faux Orange Fruit Nectar"), "faux-fruit");
    assert.equal(
      mapToDepartment(
        ["Seasonal"],
        "Tonnelli 100% Pure Kosher Grapeseed Oil, 33.8oz Bottle, Gourmet Quality, Product of Spain, Non GMO Verified, Certified Kosher, Perfect for High Heat Frying and Cooking"
      ).departmentId,
      "pantry"
    );
    assert.equal(mapToDepartment(["Seasonal"], "Shahia Premium Fruit Nectar Cocktail, 33.8 Fl Oz").departmentId, "beverages");
    assert.notEqual(mapToDepartment(undefined, "Grapeseed Oil Hair Serum").departmentId, "pantry");
    assert.equal(mapToDepartment(undefined, "Evening Primrose Oil").departmentId, "other");
    assert.equal(mapToDepartment(undefined, "Elegant Expressions by Hosley Warming Oil, Vanilla Berry Bliss").departmentId, "other");

    const babyGear = [
      "Parent Choice Little Fruits Pacifier",
      "Little Fruits Silicone Bib",
      "Little Fruits Teether",
      "Apple Bites Silicone Teether",
      "Fruit Bites Pacifier Clip",
      "Apple Bites Baby Bib",
    ];
    for (const name of babyGear) {
      const mapped = mapToDepartment(undefined, name);
      assert.equal(mapped.departmentId, "other", `${name} → ${mapped.departmentId} ${mapped.reason}`);
      assert.equal(mapToDepartment(["Baby"], name).departmentId, "other", name);
    }
    assert.equal(mapToDepartment(undefined, "Chiquita: Red Apple Bites, 12 oz").departmentId, "produce");
    assert.equal(mapToDepartment(undefined, "Parent's Choice: Pineapple-Pear Little Fruits, 1 oz").departmentId, "baby");
    assert.equal(
      mapToDepartment(undefined, "Once Upon a Farm™ Organic Smart Wheels Pineapple & Greens Bars").departmentId,
      "baby"
    );
    assert.equal(mapToDepartment(undefined, "Once Upon a Farm Baby Lotion Bar").departmentId, "personal-care");
    assert.notEqual(mapToDepartment(undefined, "Once Upon a Farm Baby Lotion Bar").departmentId, "baby");

    const brandGear = [
      "Tater Tots Air Fryer",
      "Mikes Harder Insulated Cooler Bag",
      "Mikes Harder Koozie",
      "Atkins Shaker Bottle",
      "Atkins Blender Bottle 28 oz",
      "Atkins Diet Tablets",
      "Atkins Workout Resistance Band",
      "Day Break Alarm Clock",
      "Crumble Bar Scented Candle",
      "Keto Shake Shaker Bottle",
      "Keto Shake Blender Bottle",
    ];
    for (const name of brandGear) {
      const mapped = mapToDepartment(undefined, name);
      assert.equal(mapped.departmentId, "other", `${name} → ${mapped.departmentId} ${mapped.reason}`);
    }
    assert.equal(mapToDepartment(undefined, "Keto Shake Supplement Capsules").departmentId, "personal-care");
    assert.notEqual(mapToDepartment(undefined, "Keto Shake Supplement Capsules").departmentId, "beverages");
    assert.equal(mapToDepartment(undefined, "Roots Farm Fresh World Famous Tater Tots").departmentId, "frozen");
    assert.equal(mapToDepartment(undefined, "Microbreweries Mikes Harder Fruit Punch 1/24c").departmentId, "beverages");
    const atkins = mapToDepartment(undefined, "Atkins Day Break: 5 Fruit Crumble Bars, 6 Oz");
    assert.equal(atkins.departmentId === "snacks" || atkins.departmentId === "breakfast", true, atkins.departmentId);
    assert.equal(
      mapToDepartment(
        undefined,
        "ZonePerfect Keto Shake, Pineapple Coconut, True Keto Macros To Burn Body Fat, Made With MCTs"
      ).departmentId,
      "beverages"
    );
  });

  it("blocks the remaining plush, soap, lip balm, pill, and baby-wash gaps", () => {
    assert.equal(mapToDepartment(["Baby"], "Apple Bites Plush").departmentId, "other");
    assert.equal(mapToDepartment(undefined, "Apple Bites Plush").departmentId, "other");
    assert.equal(mapToDepartment(undefined, "Fruit Nectar Soap").departmentId, "other");
    assert.equal(mapToDepartment(undefined, "Fruit Nectar Lip Balm").departmentId, "personal-care");
    assert.notEqual(mapToDepartment(undefined, "Fruit Nectar Lip Balm").departmentId, "beverages");
    assert.equal(mapToDepartment(undefined, "Grapeseed Oil Soap").departmentId, "other");
    assert.equal(mapToDepartment(undefined, "Keto Shake Pills").departmentId, "other");
    assert.equal(mapToDepartment(undefined, "Keto Shake Softgels").departmentId, "personal-care");
    assert.notEqual(mapToDepartment(undefined, "Keto Shake Softgels").departmentId, "beverages");
    assert.equal(mapToDepartment(undefined, "Crumble Bar Soap").departmentId, "other");
    assert.equal(mapToDepartment(undefined, "Once Upon a Farm Baby Wash Bar").departmentId, "personal-care");
    assert.notEqual(mapToDepartment(undefined, "Once Upon a Farm Baby Wash Bar").departmentId, "baby");

    assert.equal(mapToDepartment(undefined, "apple butter").departmentId, "dairy-eggs");
    assert.equal(mapToDepartment(undefined, "peanut butter").departmentId, "pantry");
    assert.equal(mapToDepartment(undefined, "coconut oil").departmentId, "pantry");
    assert.equal(mapToDepartment(undefined, "almond milk").departmentId, "dairy-eggs");
    assert.equal(mapToDepartment(undefined, "fruit juice").departmentId, "beverages");
    assert.equal(mapToDepartment(undefined, "granola bar").departmentId, "breakfast");
    assert.equal(mapToDepartment(undefined, "energy bar").departmentId, "other");
    assert.equal(mapToDepartment(undefined, "Chiquita: Red Apple Bites, 12 oz").departmentId, "produce");
    assert.equal(mapToDepartment(undefined, "Parent's Choice: Pineapple-Pear Little Fruits, 1 oz").departmentId, "baby");
    assert.equal(
      mapToDepartment(undefined, "Once Upon a Farm™ Organic Smart Wheels Pineapple & Greens Bars").departmentId,
      "baby"
    );
    assert.equal(
      mapToDepartment(
        ["Seasonal"],
        "Tonnelli 100% Pure Kosher Grapeseed Oil, 33.8oz Bottle, Gourmet Quality, Product of Spain, Non GMO Verified, Certified Kosher, Perfect for High Heat Frying and Cooking"
      ).departmentId,
      "pantry"
    );
    assert.equal(mapToDepartment(["Seasonal"], "Shahia Premium Fruit Nectar Cocktail, 33.8 Fl Oz").departmentId, "beverages");
  });
});

describe("final 10 nutritional drink, baby snack, and produce false positives", () => {
  const KEEP: Array<{ name: string; categories?: string[]; departmentId: string }> = [
    {
      name: "FREE $5 eGift Card with Purchase of 3 Packs of Enfagrow NeuroPro Ready-to-Use Toddler Nutritional Drink, Natural Milk (18 Bottles)",
      categories: ["Baby"],
      departmentId: "beverages",
    },
    {
      name: "FREE $5 eGift Card with Purchase of 3 Packs of Enfagrow NeuroPro Ready-to-Use Toddler Nutritional Drink, Natural Milk (18 Bottles)",
      categories: ["Beverages"],
      departmentId: "beverages",
    },
    {
      name: "FREE $5 eGift Card with Purchase of 3 Packs of Enfagrow NeuroPro Ready-to-Use Toddler Nutritional Drink, Natural Milk (18 Bottles)",
      departmentId: "beverages",
    },
    {
      name: "PediaSure SideKicks Kids Nutritional Shake, Protein & Fiber Vanilla, 8 oz Bottle, 4 Count",
      categories: ["Baby"],
      departmentId: "beverages",
    },
    {
      name: "PediaSure SideKicks Kids Nutritional Shake, Protein & Fiber Vanilla, 8 oz Bottle, 4 Count",
      categories: ["Beverages"],
      departmentId: "beverages",
    },
    {
      name: "PediaSure Grow & Gain with Immune Support, 7g Protein, Strawberry, 8-fl-oz Bottle, Pack of 6",
      categories: ["Baby"],
      departmentId: "beverages",
    },
    {
      name: "PediaSure Grow & Gain with Immune Support, 7g Protein, Vanilla, 8-fl-oz Bottle, Pack of 6",
      categories: ["Baby"],
      departmentId: "beverages",
    },
    {
      name: "PediaSure Grow & Gain with Immune Support, 7g Protein, Banana, 8-fl-oz Bottle, Pack of 6",
      categories: ["Baby"],
      departmentId: "beverages",
    },
    {
      name: "PediaSure Grow & Gain with Immune Support, 7g Protein, Strawberry, 8-fl-oz Bottle, Pack of 6",
      categories: ["Food/Beverages"],
      departmentId: "beverages",
    },
    {
      name: "PediaSure Peptide 1.5 Cal, Peptide-Based Formula, Vanilla, 8-fl-oz Bottle, Pack of 24",
      categories: ["Baby"],
      departmentId: "beverages",
    },
    {
      name: "PediaSure Peptide 1.5 Cal, Peptide-Based Formula, Vanilla, 8-fl-oz Bottle, Pack of 24",
      departmentId: "beverages",
    },
    {
      name: "(20 pack) (4 Pack) Plum Organics Teensy Fruits Peach, 1.75oz",
      categories: ["Baby"],
      departmentId: "baby",
    },
    {
      name: "(20 pack) (4 Pack) Plum Organics Teensy Fruits Peach, 1.75oz",
      categories: ["Produce"],
      departmentId: "baby",
    },
    {
      name: "(20 pack) (4 Pack) Plum Organics Teensy Fruits Peach, 1.75oz",
      departmentId: "baby",
    },
    {
      name: "(20 pack) (4 Pack) Plum Organics Teensy Fruits Berry, 1.75oz",
      categories: ["Baby"],
      departmentId: "baby",
    },
    {
      name: "(20 pack) (4 Pack) Plum Organics Teensy Fruits Berry, 1.75oz",
      categories: ["Food/Produce"],
      departmentId: "baby",
    },
    { name: "Honey Pineapple", categories: ["Seasonal"], departmentId: "produce" },
    { name: "Honey Pineapple", categories: ["Food/Seasonal"], departmentId: "produce" },
    { name: "Honey Pineapple", departmentId: "produce" },
  ];

  it("rescues the 10 live nutritional drinks, baby snacks, and Honey Pineapple from Other", () => {
    for (const row of KEEP) {
      const mapped = mapToDepartment(row.categories, row.name);
      const outside = mapped.signal === "excluded" || mapped.departmentId === "other";
      assert.equal(
        outside,
        false,
        `${row.categories?.join("/") ?? ""} ${row.name} → ${mapped.departmentId} ${mapped.reason}`
      );
      assert.equal(
        mapped.departmentId,
        row.departmentId,
        `${row.name} → ${mapped.departmentId} ${mapped.reason}`
      );
    }
    assert.equal(
      groceryScopeDenial(
        ["Baby"],
        "FREE $5 eGift Card with Purchase of 3 Packs of Enfagrow NeuroPro Ready-to-Use Toddler Nutritional Drink, Natural Milk (18 Bottles)"
      ),
      null
    );
    assert.equal(mapToDepartment(undefined, "Parent's Choice: Pineapple-Pear Little Fruits, 1 oz").departmentId, "baby");
    assert.equal(
      mapToDepartment(undefined, "Once Upon a Farm™ Organic Smart Wheels Pineapple & Greens Bars").departmentId,
      "baby"
    );
  });

  it("keeps feeding bottles, standalone gift cards, Teensy Fruits gear, and Honey Pineapple non-food out of grocery aisles", () => {
    const feedingGear = [
      "Dr. Brown's Baby Bottle 8 oz",
      "PediaSure Shaker Bottle",
      "Enfagrow Baby Bottle Warmer",
      "Baby Bottle Sterilizer",
      "Baby Bottle Brush",
      "Sippy Cup 8 oz Bottle",
      "Feeding Bottle Nipples",
    ];
    for (const name of feedingGear) {
      const mapped = mapToDepartment(undefined, name);
      const outside = mapped.signal === "excluded" || mapped.departmentId === "other";
      assert.equal(outside, true, `${name} → ${mapped.departmentId} ${mapped.reason}`);
      assert.equal(mapToDepartment(["Baby"], name).departmentId, "other", name);
      assert.equal(mapToDepartment(["Beverages"], name).departmentId, "other", name);
    }

    for (const name of ["$25 Walmart eGift Card", "FREE $5 eGift Card"]) {
      const mapped = mapToDepartment(undefined, name);
      const outside = mapped.signal === "excluded" || mapped.departmentId === "other";
      assert.equal(outside, true, `${name} → ${mapped.departmentId} ${mapped.reason}`);
      assert.equal(mapToDepartment(["Beverages"], name).departmentId, "other", name);
      assert.equal(groceryScopeDenial(undefined, name), "gift-card", name);
    }

    const teensyNonFood = [
      "Plum Organics Teensy Fruits Pacifier",
      "Teensy Fruits Silicone Bib",
      "Teensy Fruits Teether",
      "Teensy Fruits Plush",
      "Plum Organics Baby Lotion",
      "Plum Organics Baby Wash",
    ];
    for (const name of teensyNonFood) {
      const mapped = mapToDepartment(undefined, name);
      assert.equal(
        mapped.departmentId === "other" || mapped.departmentId === "personal-care",
        true,
        `${name} → ${mapped.departmentId} ${mapped.reason}`
      );
      assert.notEqual(mapped.departmentId, "baby", name);
      assert.equal(mapToDepartment(["Baby"], name).departmentId === "other" || mapToDepartment(["Baby"], name).departmentId === "personal-care", true, name);
    }
    assert.equal(mapToDepartment(undefined, "Plum Organics Baby Lotion").departmentId, "personal-care");
    assert.equal(mapToDepartment(["Baby"], "Teensy Fruits Plush").departmentId, "other");
    assert.equal(mapToDepartment(["Produce"], "Plum Organics Teensy Fruits Pacifier").departmentId, "other");

    const pineappleOther = [
      "Honey Pineapple Scented Candle",
      "Honey Pineapple Wax Melt",
      "Honey Pineapple Diffuser",
      "Honey Pineapple Soap",
      "Faux Honey Pineapple Decor",
    ];
    for (const name of pineappleOther) {
      const mapped = mapToDepartment(undefined, name);
      assert.equal(mapped.departmentId, "other", `${name} → ${mapped.departmentId} ${mapped.reason}`);
      assert.equal(mapToDepartment(["Seasonal"], name).departmentId, "other", name);
      assert.notEqual(mapped.departmentId, "produce", name);
    }
    assert.equal(groceryScopeDenial(undefined, "Faux Honey Pineapple Decor"), "faux-fruit");
    assert.equal(groceryScopeDenial(["Seasonal"], "Faux Honey Pineapple Decor"), "faux-fruit");
    assert.equal(mapToDepartment(undefined, "Faux Honey Pineapple").departmentId, "other");
    assert.equal(groceryScopeDenial(undefined, "Faux Honey Pineapple"), "faux-fruit");

    for (const name of [
      "Honey Pineapple Lip Balm",
      "Honey Pineapple Body Wash",
      "Honey Pineapple Lotion",
      "Honey Pineapple Shampoo",
    ]) {
      const mapped = mapToDepartment(undefined, name);
      assert.equal(mapped.departmentId, "personal-care", `${name} → ${mapped.departmentId} ${mapped.reason}`);
      assert.notEqual(mapped.departmentId, "produce", name);
      assert.equal(mapToDepartment(["Seasonal"], name).departmentId, "personal-care", name);
    }
  });

  it("keeps nutrition-brand merch, Teensy Fruits carriers, and Honey Pineapple home goods out of scope", () => {
    const nutritionMerch: Array<{ name: string; categories: Array<string[] | undefined> }> = [
      { name: "Enfagrow Plush", categories: [undefined, ["Baby"], ["Beverages"]] },
      { name: "Enfagrow Gift Bag", categories: [undefined, ["Baby"], ["Beverages"]] },
      { name: "Enfagrow Cooler Bag", categories: [undefined, ["Baby"], ["Beverages"]] },
      { name: "Enfagrow Onesie", categories: [undefined, ["Baby"], ["Beverages"]] },
      { name: "PediaSure Cooler", categories: [undefined, ["Baby"], ["Beverages"]] },
      { name: "PediaSure Koozie", categories: [undefined, ["Baby"], ["Beverages"]] },
      { name: "PediaSure Gift Bag", categories: [undefined, ["Baby"], ["Beverages"]] },
      { name: "PediaSure T-Shirt", categories: [undefined, ["Baby"], ["Beverages"]] },
    ];
    for (const row of nutritionMerch) {
      for (const categories of row.categories) {
        const mapped = mapToDepartment(categories, row.name);
        assert.equal(
          mapped.departmentId,
          "other",
          `${categories?.join("/") ?? ""} ${row.name} → ${mapped.departmentId} ${mapped.reason}`
        );
      }
    }
    assert.equal(
      mapToDepartment(
        undefined,
        "FREE $5 eGift Card with Purchase of 3 Packs of Enfagrow NeuroPro Ready-to-Use Toddler Nutritional Drink, Natural Milk (18 Bottles)"
      ).departmentId,
      "beverages"
    );
    assert.equal(
      mapToDepartment(
        ["Baby"],
        "PediaSure Grow & Gain Kids Nutritional Shake, with Protein and Vitamins, Vanilla"
      ).departmentId,
      "beverages"
    );

    for (const categories of [undefined, ["Baby"], ["Produce"]] as Array<string[] | undefined>) {
      const mapped = mapToDepartment(categories, "Plum Organics Teensy Fruits Peach Pouch Carrier");
      assert.equal(
        mapped.departmentId,
        "other",
        `${categories?.join("/") ?? ""} pouch carrier → ${mapped.departmentId} ${mapped.reason}`
      );
    }
    assert.equal(
      mapToDepartment(undefined, "(20 pack) (4 Pack) Plum Organics Teensy Fruits Peach, 1.75oz").departmentId,
      "baby"
    );
    assert.equal(
      mapToDepartment(["Baby"], "(20 pack) (4 Pack) Plum Organics Teensy Fruits Berry, 1.75oz").departmentId,
      "baby"
    );

    const pineappleHome = [
      "Honey Pineapple Air Freshener",
      "Honey Pineapple Cleaner",
      "Honey Pineapple Planter",
      "Honey Pineapple Mug",
      "Honey Pineapple Pillow",
      "Honey Pineapple Ornament",
      "Honey Pineapple Fabric",
      "Honey Pineapple Vape",
      "Honey Pineapple Tobacco",
      "Honey Pineapple Scent",
      "Honey Pineapple Decor",
      "Honey Pineapple Vape Pen",
      "Honey Pineapple Cigarette",
    ];
    for (const name of pineappleHome) {
      for (const categories of [undefined, ["Seasonal"], ["Produce"]] as Array<string[] | undefined>) {
        const mapped = mapToDepartment(categories, name);
        assert.equal(
          mapped.departmentId,
          "other",
          `${categories?.join("/") ?? ""} ${name} → ${mapped.departmentId} ${mapped.reason}`
        );
      }
    }
    assert.equal(mapToDepartment(undefined, "Honey Pineapple").departmentId, "produce");
    assert.equal(mapToDepartment(["Seasonal"], "Honey Pineapple").departmentId, "produce");
    assert.equal(mapToDepartment(["Produce"], "Honey Pineapple").departmentId, "produce");
  });

  it("keeps PediaSure water bottles, Honey Pineapple gummies, and dish soap on the main-branch aisles", () => {
    for (const categories of [undefined, ["Baby"], ["Beverages"]] as Array<string[] | undefined>) {
      const mapped = mapToDepartment(categories, "PediaSure water bottle");
      assert.equal(
        mapped.departmentId,
        "other",
        `${categories?.join("/") ?? ""} PediaSure water bottle → ${mapped.departmentId} ${mapped.reason}`
      );
    }
    for (const name of ["PediaSure reusable bottle", "PediaSure flask", "PediaSure tumbler"]) {
      assert.equal(mapToDepartment(undefined, name).departmentId, "other", name);
      assert.equal(mapToDepartment(["Baby"], name).departmentId, "other", name);
    }
    assert.equal(
      mapToDepartment(
        ["Baby"],
        "PediaSure Grow & Gain with Immune Support, 7g Protein, Vanilla, 8-fl-oz Bottle, Pack of 6"
      ).departmentId,
      "beverages"
    );
    assert.equal(
      mapToDepartment(
        ["Baby"],
        "FREE $5 eGift Card with Purchase of 3 Packs of Enfagrow NeuroPro Ready-to-Use Toddler Nutritional Drink, Natural Milk (18 Bottles)"
      ).departmentId,
      "beverages"
    );

    for (const categories of [undefined, ["Seasonal"], ["Produce"]] as Array<string[] | undefined>) {
      const gummies = mapToDepartment(categories, "Honey Pineapple gummies");
      assert.equal(
        gummies.departmentId,
        "other",
        `${categories?.join("/") ?? ""} Honey Pineapple gummies → ${gummies.departmentId} ${gummies.reason}`
      );
      assert.notEqual(gummies.departmentId, "produce");
    }
    for (const name of [
      "Honey Pineapple candy",
      "Honey Pineapple chews",
      "Honey Pineapple soda",
      "Honey Pineapple tea",
      "Honey Pineapple juice",
      "Honey Pineapple syrup",
      "Honey Pineapple jam",
      "Honey Pineapple yogurt",
      "Honey Pineapple ice cream",
      "Honey Pineapple cake",
      "Honey Pineapple cookie",
    ]) {
      assert.notEqual(mapToDepartment(undefined, name).departmentId, "produce", name);
      assert.notEqual(mapToDepartment(["Seasonal"], name).departmentId, "produce", name);
    }
    assert.equal(mapToDepartment(undefined, "Honey Pineapple chews").departmentId, "other");
    assert.equal(mapToDepartment(["Produce"], "Honey Pineapple chews").departmentId, "other");
    assert.equal(mapToDepartment(undefined, "Fresh Honey Pineapple").departmentId, "produce");
    assert.equal(mapToDepartment(["Seasonal"], "Organic Honey Pineapple").departmentId, "produce");
    assert.equal(mapToDepartment(["Produce"], "Honey Pineapple chunks").departmentId, "produce");

    for (const categories of [undefined, ["Seasonal"], ["Produce"], ["Baby"]] as Array<string[] | undefined>) {
      const soap = mapToDepartment(categories, "Honey Pineapple dish soap");
      assert.equal(
        soap.departmentId,
        "household",
        `${categories?.join("/") ?? ""} Honey Pineapple dish soap → ${soap.departmentId} ${soap.reason}`
      );
    }
    assert.equal(mapToDepartment(undefined, "Dawn Dish Soap").departmentId, "household");
    assert.equal(mapToDepartment(["Seasonal"], "Honey Pineapple Cleaner").departmentId, "other");
  });
});

describe("PR 134 shaker regression", () => {
  const FOOD_SHAKERS: Array<{ name: string; categories: string[]; departmentId: string }> = [
    {
      name: "KG Cilantro Leaves Shaker, 0.49 oz , 2 Pack + Free Reusable Tote Bag",
      categories: ["Pantry"],
      departmentId: "produce",
    },
    { name: "Kroger® Pure Ground Black Pepper Shaker", categories: ["Pantry"], departmentId: "pantry" },
    { name: "Kroger® Onion Powder Shaker", categories: ["Pantry"], departmentId: "produce" },
    { name: "Kroger® Cream of Tartar Shaker", categories: ["Pantry"], departmentId: "pantry" },
    { name: "Simple Truth Organic® Minced Onion Shaker", categories: ["Pantry"], departmentId: "produce" },
    { name: "Simple Truth Organic® Italian Seasoning Shaker", categories: ["Pantry"], departmentId: "pantry" },
    { name: "Simple Truth Organic® Ground Black Pepper Shaker", categories: ["Pantry"], departmentId: "pantry" },
    { name: "Simple Truth Organic® Whole Fennel Seeds Shaker", categories: ["Pantry"], departmentId: "pantry" },
    {
      name: "Private Selection Cilantro Lime Seasoning Shaker 6.13 oz 2 PK + Bonus",
      categories: ["Pantry"],
      departmentId: "pantry",
    },
    {
      name: "Private Selection® Jalapeno Everything Bagel Seasoning Blend Shaker",
      categories: ["Pantry"],
      departmentId: "pantry",
    },
    {
      name: "Private Selection Asiago Everything Bagel Seasoning Blend Shaker 2.4 oz , 2 Pack + Bonus",
      categories: ["Pantry"],
      departmentId: "pantry",
    },
    { name: "Simple Truth Organic® Curry Powder Shaker", categories: ["Pantry"], departmentId: "pantry" },
    {
      name: "Private Selection® Roasted California Garlic Powder Shaker",
      categories: ["Pantry"],
      departmentId: "pantry",
    },
    {
      name: "Simple Truth Organic® Everything Bagel Seasoning Blend Shaker",
      categories: ["Pantry"],
      departmentId: "pantry",
    },
    { name: "Simple Truth Organic® Ground Onion Powder Shaker", categories: ["Pantry"], departmentId: "produce" },
    { name: "Kroger® Celery Seed Shaker", categories: ["Pantry"], departmentId: "pantry" },
    { name: "Kroger® Sugar and Cinnamon Shaker", categories: ["Pantry"], departmentId: "pantry" },
    { name: "Kroger® Minced Onion Shaker", categories: ["Pantry"], departmentId: "produce" },
    { name: "McCormick Gourmet Red Curry Powder 1.65 oz. Shaker", categories: ["Pantry"], departmentId: "pantry" },
    {
      name: "Kosmos Q Honey BBQ Wing Dust Seasoning, 5.5 oz Shaker",
      categories: ["Pantry"],
      departmentId: "pantry",
    },
    {
      name: "Kroger® Grated Parmesan Cheese and Red Pepper Flakes Shaker",
      categories: ["Dairy"],
      departmentId: "dairy-eggs",
    },
    {
      name: "Kraft 100% Grated Three Cheese Blend Shaker, 8 oz Jar",
      categories: ["Dairy"],
      departmentId: "dairy-eggs",
    },
    {
      name: "Kraft Natural Grated Parmesan Cheese Shaker, 8 oz Bottle",
      categories: ["Dairy"],
      departmentId: "dairy-eggs",
    },
    {
      name: "(4 pack) Kraft Natural Grated Parmesan Cheese Shaker, 8 oz Bottle",
      categories: ["Dairy"],
      departmentId: "dairy-eggs",
    },
    {
      name: "KG Salt Free Steak Seasoning Blend Shaker, 5.8 oz , 2 Pack + Bonus",
      categories: ["Meat & Seafood"],
      departmentId: "meat-seafood",
    },
    {
      name: "OLD BAY Kosher Shaker Bottle Seafood Seasoning, 2.62 oz Bottle",
      categories: ["Meat & Seafood"],
      departmentId: "meat-seafood",
    },
    {
      name: "Kraft Shake 'n Bake: Seasoned Coating Mix Parmesan Crusted 2 Pk w/Shaker Bag, 5.75 Oz",
      categories: ["Produce"],
      departmentId: "produce",
    },
    {
      name: "Kraft Shake 'n Bake Seasoned Coating Mix Ranch & Herb Crusted 2 Pk w/Shaker Bag, 5.75 Oz",
      categories: ["Produce"],
      departmentId: "produce",
    },
    {
      name: "Cookies n' Cream Flavor Herbal life: Formula 1 Instant Nutritional Shake Mix 750g with Shaker Bottle",
      categories: ["Beverages"],
      departmentId: "beverages",
    },
    {
      name: "Optimum Nutrition Gold Standard Whey Protein Powder 2 lb with Shaker Bottle",
      categories: ["Beverages"],
      departmentId: "beverages",
    },
    {
      name: "Batiste Dry Shampoo Powder Shaker",
      categories: ["Personal Care"],
      departmentId: "personal-care",
    },
  ];

  it("keeps spice, cheese, coating, and shake-mix shakers in grocery aisles", () => {
    for (const row of FOOD_SHAKERS) {
      const mapped = mapToDepartment(row.categories, row.name);
      const outside = mapped.signal === "excluded" || mapped.departmentId === "other";
      assert.equal(
        outside,
        false,
        `${row.categories.join("/")} ${row.name} → ${mapped.departmentId} ${mapped.reason}`
      );
      assert.equal(
        mapped.departmentId,
        row.departmentId,
        `${row.name} → ${mapped.departmentId} ${mapped.reason}`
      );
      assert.notEqual(mapped.reason, "name:feeding-gear→other", row.name);
      const named = mapToDepartment(undefined, row.name);
      assert.notEqual(named.reason, "name:feeding-gear→other", `${row.name} name-only`);
      assert.notEqual(named.signal, "excluded", `${row.name} name-only excluded`);
    }
    assert.equal(
      mapToDepartment(undefined, "Kraft Natural Grated Parmesan Cheese Shaker, 8 oz Bottle").departmentId,
      "dairy-eggs"
    );
    assert.equal(
      mapToDepartment(
        undefined,
        "Cookies n' Cream Flavor Herbal life: Formula 1 Instant Nutritional Shake Mix 750g with Shaker Bottle"
      ).departmentId,
      "beverages"
    );
    assert.equal(
      mapToDepartment(undefined, "OLD BAY Kosher Shaker Bottle Seafood Seasoning, 2.62 oz Bottle").departmentId,
      "pantry"
    );
  });

  it("keeps standalone shaker bottles, cups, cocktail shakers, and baby bottles out of scope", () => {
    const gear = [
      "BlenderBottle Shaker Bottle",
      "Stainless Steel Protein Shaker Cup",
      "Cocktail Shaker",
      "Baby Bottle",
      "PediaSure Reusable Water Bottle",
      "PediaSure Shaker Bottle",
      "PediaSure water bottle",
      "PediaSure flask",
      "PediaSure tumbler",
      "Enfagrow Sippy Cup",
      "Enfagrow Tumbler",
      "Enfagrow Flask",
      "Atkins Shaker Bottle",
      "Keto Shake Shaker Bottle",
      "Keto Shake Blender Bottle",
      "Empty Spice Shaker Bottle",
    ];
    for (const name of gear) {
      for (const categories of [undefined, ["Baby"], ["Beverages"], ["Pantry"]] as Array<string[] | undefined>) {
        const mapped = mapToDepartment(categories, name);
        const outside = mapped.signal === "excluded" || mapped.departmentId === "other";
        assert.equal(
          outside,
          true,
          `${categories?.join("/") ?? ""} ${name} → ${mapped.departmentId} ${mapped.reason}`
        );
      }
    }
    assert.equal(
      mapToDepartment(["Dairy"], "Social Butterfly Disposable Crawfish Plastic Bibs, 10 pack").departmentId,
      "other"
    );
    assert.equal(
      mapToDepartment(undefined, "Social Butterfly Disposable Crawfish Plastic Bibs, 10 pack").departmentId,
      "other"
    );
  });

  it("keeps filled salt and pepper shakers in pantry and empty tableware sets out of scope", () => {
    const tableware = [
      "Stainless Steel McCormick Salt and Pepper Shaker Set",
      "Glass Salt and Pepper Shaker Set 4 oz",
      "Empty Glass Salt and Pepper Shaker Set 4 oz",
      "Stainless Steel Salt and Pepper Shaker Set",
      "Glass Salt & Pepper Shaker Set",
      "Ceramic Salt and Pepper Shakers",
      "Wooden Salt and Pepper Shaker",
      "Salt and Pepper Shaker Set",
      "Salt and Pepper Shaker Holder",
    ];
    for (const name of tableware) {
      for (const categories of [undefined, ["Pantry"]] as Array<string[] | undefined>) {
        const mapped = mapToDepartment(categories, name);
        const outside = mapped.signal === "excluded" || mapped.departmentId === "other";
        assert.equal(
          outside,
          true,
          `${categories?.join("/") ?? ""} ${name} → ${mapped.departmentId} ${mapped.reason}`
        );
      }
    }

    for (const name of [
      "McCormick Salt & Pepper Shaker",
      "McCormick Pure Ground Black Pepper 3 oz Shaker",
      "Himalayan Pink Salt Shaker 4 oz",
      "Red Pepper Flake Shaker",
    ]) {
      const mapped = mapToDepartment(["Pantry"], name);
      const outside = mapped.signal === "excluded" || mapped.departmentId === "other";
      assert.equal(outside, false, `${name} → ${mapped.departmentId} ${mapped.reason}`);
      assert.equal(mapped.departmentId, "pantry", `${name} → ${mapped.departmentId} ${mapped.reason}`);
      assert.notEqual(mapped.reason, "name:feeding-gear→other", name);
    }

    assert.equal(
      mapToDepartment(["Pantry"], "Kroger® Pure Ground Black Pepper Shaker").departmentId,
      "pantry"
    );
    assert.equal(
      mapToDepartment(["Pantry"], "Simple Truth Organic® Ground Black Pepper Shaker").departmentId,
      "pantry"
    );
    assert.equal(
      mapToDepartment(["Meat & Seafood"], "KG Salt Free Steak Seasoning Blend Shaker, 5.8 oz , 2 Pack + Bonus")
        .departmentId,
      "meat-seafood"
    );
  });

  it("still rescues the PR 134 nutritional drinks, baby snacks, and Honey Pineapple", () => {
    assert.equal(
      mapToDepartment(
        ["Baby"],
        "FREE $5 eGift Card with Purchase of 3 Packs of Enfagrow NeuroPro Ready-to-Use Toddler Nutritional Drink, Natural Milk (18 Bottles)"
      ).departmentId,
      "beverages"
    );
    assert.equal(
      mapToDepartment(
        ["Baby"],
        "PediaSure SideKicks Kids Nutritional Shake, Protein & Fiber Vanilla, 8 oz Bottle, 4 Count"
      ).departmentId,
      "beverages"
    );
    assert.equal(
      mapToDepartment(
        ["Baby"],
        "PediaSure Grow & Gain with Immune Support, 7g Protein, Vanilla, 8-fl-oz Bottle, Pack of 6"
      ).departmentId,
      "beverages"
    );
    assert.equal(
      mapToDepartment(["Baby"], "PediaSure Peptide 1.5 Cal, Peptide-Based Formula, Vanilla, 8-fl-oz Bottle, Pack of 24")
        .departmentId,
      "beverages"
    );
    assert.equal(
      mapToDepartment(["Baby"], "(20 pack) (4 Pack) Plum Organics Teensy Fruits Peach, 1.75oz").departmentId,
      "baby"
    );
    assert.equal(
      mapToDepartment(["Produce"], "(20 pack) (4 Pack) Plum Organics Teensy Fruits Berry, 1.75oz").departmentId,
      "baby"
    );
    assert.equal(mapToDepartment(["Seasonal"], "Honey Pineapple").departmentId, "produce");
    assert.equal(mapToDepartment(undefined, "Enfagrow Plush").departmentId, "other");
    assert.equal(mapToDepartment(undefined, "PediaSure Cooler").departmentId, "other");
    assert.equal(mapToDepartment(["Baby"], "Plum Organics Teensy Fruits Peach Pouch Carrier").departmentId, "other");
    assert.equal(mapToDepartment(undefined, "Honey Pineapple gummies").departmentId, "other");
    assert.equal(mapToDepartment(undefined, "Honey Pineapple dish soap").departmentId, "household");
    assert.equal(mapToDepartment(undefined, "Honey Pineapple Vape").departmentId, "other");
    assert.equal(mapToDepartment(undefined, "$25 Walmart eGift Card").departmentId, "other");
  });
});
