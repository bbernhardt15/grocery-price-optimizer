/**
 * Grocery-store scope for the Walmart crawl, department mapping, Kroger
 * lookup, and the admin deactivate job.
 *
 * The lists are the rule. A Walmart taxonomy segment is denied or allowed by
 * the tables below. Product names use the same tables so a durable good filed
 * under a grocery leaf does not stay in the catalog.
 *
 * Keep what a person buys at a grocery store: food, drinks, cleaning, paper,
 * laundry and dish detergent, trash bags, foil and storage bags, personal
 * care, baby consumables, pet food, OTC, batteries, and light bulbs.
 * Leave out appliances, furniture, storage furniture, electronics, movies,
 * books, apparel, tools, automotive, outdoor, and services such as Appliance
 * Delivery.
 */

export type ScopeRule = {
  id: string;
  /** Whole segment, or a phrase that only means this durable good. */
  test: RegExp;
};

/**
 * Walmart category segments that are not a grocery aisle.
 * Matched against one path segment. "Laundry" does not match
 * "Laundry Storage and Organization". "Dishwasher Detergent" does not match
 * "Dishwashers".
 */
export const WALMART_CATEGORY_DENY: readonly ScopeRule[] = [
  { id: "appliance-delivery", test: /^(?:appliance delivery|home services|assembly services?)$/i },
  {
    id: "appliances",
    test: /^(?:appliances?|dishwashers?|refrigerators?|freezers?|microwaves?|ranges?|cooktops?|wall ovens?|washers?\s*(?:&|and)\s*dryers?)$/i,
  },
  {
    id: "laundry-storage",
    test: /\blaundry\b.*\b(?:storage|organization)\b|\bstorage\b.*\borganization\b|\bhome organization\b|\bcloset organization\b/i,
  },
  { id: "furniture", test: /^(?:furniture|mattresses?|home decor|home décor)$/i },
  { id: "bedding", test: /^(?:bedding|bed(?:ding)?\s*(?:&|and)\s*bath|comforters?|bed pillows?|mattress toppers?)$/i },
  { id: "drinkware", test: /^(?:drinkware|tumblers?|travel mugs?|coffee mugs?)$/i },
  { id: "electronics", test: /^(?:electronics|tvs?|video games?)$/i },
  {
    id: "movies",
    test: /^(?:movies(?:\s*(?:&|and)\s*music)?|music|books|films?)$|\bfrozen movies\b|\bmovies?\b.*\bfrozen\b|\bfrozen\b.*\bmovies?\b/i,
  },
  { id: "apparel", test: /^(?:apparel|clothing|shoes)$/i },
  { id: "tools", test: /^(?:tools?)$/i },
  { id: "auto", test: /^(?:auto(?:\s*&\s*tires)?|automotive|tires?(?:\s*&\s*wheels)?|rv|rvs)$/i },
  { id: "outdoor", test: /^(?:patio(?:\s*&\s*garden)?|outdoor(?:\s+(?:living|patio))?|outdoors|lawn\s*&\s*garden)$/i },
];

/**
 * Segments that stay even when a neighbor looks like general merchandise.
 * A denied ancestor (Auto & Tires / Cleaners) still wins. These names must
 * not be dropped from the crawl.
 */
export const WALMART_CATEGORY_ALLOW: readonly string[] = [
  "Cleaning Supplies",
  "Cleaning",
  "Cleaners",
  "Paper & Plastic",
  "Paper Goods",
  "Paper Towels",
  "Toilet Paper",
  "Facial Tissue",
  "Napkins",
  "Laundry",
  "Laundry Detergent",
  "Dish Soap",
  "Trash Bags",
  "Diapers",
  "Baby Food",
  "Formula",
  "Baby Wipes",
  "Training Pants",
  "Dog Food",
  "Cat Food",
  "Cat Litter",
  "Vitamins",
  "Personal Care",
  "Health",
  "Batteries",
  "Light Bulbs",
  "Aluminum Foil",
  "Food Storage Bags",
  "Household Essentials",
];

const ALLOW_KEYS = new Set(WALMART_CATEGORY_ALLOW.map((entry) => entry.toLowerCase()));

/**
 * A product name that is still a grocery consumable, even when the word
 * "dishwasher", "laundry", or "storage" appears in it.
 */
export const GROCERY_CONSUMABLE_NAME =
  /\b(?:detergents?|dish soap|dishwasher\s+(?:detergent|soap|pods?|pacs?|tablets?)|laundry\s+(?:detergent|pods?|pacs?)|paper towels?|toilet paper|bath tissue|facial tissues?|paper plates?|napkins?|trash bags?|garbage bags?|aluminum foil|plastic wrap|storage bags?|sandwich bags?|freezer bags?|diapers?|baby wipes?|infant formula|baby formula|dog foods?|cat foods?|cat litter|batteries|light bulbs?|led bulbs?)\b/i;

/** Trailing bonus-tote promos are not the product. */
export function stripPromoTote(name: string): string {
  return name.replace(/\s*(?:\+|with)\s*(?:free\s+)?(?:reusable\s+)?totes?(?:\s+bags?)?\s*$/i, "").trim();
}

/** Shelf shout-outs such as "BIG DEAL!" are not part of the product name. */
export function stripPromoTags(name: string): string {
  // Stored Mongo brands sometimes keep JSON escapes: Double \"Q\" or Double \\"Q\\".
  const unescaped = stripPromoTote(name).replace(/\\+(["'“”‘’])/g, "$1");
  return unescaped
    .replace(/\s*[–—-]\s*big deal!+/gi, " ")
    .replace(/\bbig deal!+/gi, " ")
    .replace(/^[\s.,:;!?•·\-–—"'“”‘’]+/, "")
    .replace(/[\s"'“”‘’]+$/, "")
    // Brand-edge leftovers such as JIFFY", "JIFFY, or Double "Q". Inch marks like 6" stay.
    .replace(/(^|[\s([{])["“”'‘’]+(?=[A-Za-z0-9])/g, "$1")
    .replace(/([A-Za-z][A-Za-z0-9.'’-]*)["“”'‘’]+(?=$|[\s)\]},.;:!?])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/** Microwave-ready meals, cups, and pouches are food, not ovens. */
export function isMicrowaveFoodName(name: string): boolean {
  const text = name.trim();
  if (!/\bmicrowaves?\b/i.test(text) || /\b(?:ovens?|appliances?)\b/i.test(text)) return false;
  return /\b(?:cups?|mac(?:aroni)?|rice|chili|dumplings|pasta|pouches?|ready|meals?|popcorn|oatmeal|soups?)\b/i.test(text);
}

const SODA_MAKER_BRAND = /\b(?:soda[\s-]*streams?|sodastreams?)\b/i;
const SODA_MAKER_HARDWARE =
  /\b(?:carbonators?|carbonating bottles?|carbonator bottles?|co2|cylinders?|cartridges?|sparkling water makers?|soda makers?|soda machines?|machines?|makers?|bottles?|kits?)\b/i;
const SODA_MAKER_CONSUMABLE =
  /\b(?:soda mix(?:es)?|drink mix(?:es)?|syrups?|flavou?r(?:s|ings?)?(?:\s+packs?)?|drops)\b/i;

/** SodaStream syrup, soda mix, and flavor packs are grocery drinks. Hardware wins when both appear. */
export function isSodaMakerConsumableName(name: string): boolean {
  const text = name.trim();
  if (!text || !SODA_MAKER_CONSUMABLE.test(text)) return false;
  if (SODA_MAKER_HARDWARE.test(text)) return false;
  return SODA_MAKER_BRAND.test(text) || /\bsoda mix(?:es)?\b/i.test(text);
}

/** Carbonator bottles, machines, and CO2 cylinders stay out of the grocery catalog. */
export function isSodaMakerHardwareName(name: string): boolean {
  const text = name.trim();
  if (!text) return false;
  if (/\bcarbonator bottles?\b|\bcarbonating bottles?\b/i.test(text)) return true;
  if (!SODA_MAKER_BRAND.test(text) && !/\bcarbonators?\b/i.test(text)) return false;
  if (SODA_MAKER_HARDWARE.test(text)) return true;
  return !isSodaMakerConsumableName(text);
}

/** Commercial dishwashers and similar hardware stay out even when the title mentions detergent pumps. */
export function isApplianceHardwareName(name: string): boolean {
  const text = name.trim();
  if (!text) return false;
  if (/\b(?:dishwasher\s+(?:detergent|soap|pods?|pacs?|tablets?)|dish soap|rinse aid)\b/i.test(text) && !/\b(?:commercial|undercounter|glasswasher|\d{2,3}\s*-\s*\d{2,3}\s*v)\b/i.test(text)) {
    return false;
  }
  return (
    /\b(?:commercial|industrial)\b/i.test(text) && /\b(?:dishwashers?|glasswashers?)\b/i.test(text)
  ) || /\b(?:undercounter|under-counter|glasswashers?)\b/i.test(text) || (
    /\bdishwashers?\b/i.test(text) && /\b(?:\d{2,3}\s*-\s*\d{2,3}\s*v|built-?in booster|3-?phase)\b/i.test(text)
  );
}

/** Durable-good titles. Checked only when the name is not a consumable above. */
export const WALMART_NAME_DENY: readonly ScopeRule[] = [
  { id: "appliance-delivery", test: /\bappliance delivery\b|\b(?:furniture|mattress|appliance)\s+delivery\b/i },
  { id: "movies", test: /\b(?:dvds?|blu-?rays?|4k ultra hd)\b|\bfrozen movies\b/i },
  {
    id: "appliances",
    test: /\b(?:dishwashers?|refrigerators?|microwaves?|wall ovens?|cooktops?|gas ranges?|electric ranges?|kitchen ranges?)\b/i,
  },
  {
    id: "storage-furniture",
    test: /\b(?:closet organizers?|storage cabinets?|shelving units?|bookcases?|dressers?)\b/i,
  },
  { id: "furniture", test: /\b(?:sofas?|couches?|mattresses?|nightstands?|sectionals?|beautyrest)\b/i },
  {
    id: "bedding",
    test: /\b(?:comforter|duvet|bedspread|mattress pad|mattress topper|bed pillows?|throw pillows?)\b|\bbeautyrest\b|\b(?:sheet sets?|bed sheets?)\b/i,
  },
  {
    id: "drinkware",
    test: /\b(?:drinkware|tumblers?|travel mugs?|coffee mugs?|ceramic mugs?)\b/i,
  },
  { id: "electronics", test: /\b(?:televisions?|laptops?|headphones?|iphones?|ipads?|applecare\+?|apple\s*watch(?:es)?|macbooks?|airpods|smartphones?)\b|\b\d{2,3}\s*(?:inch|in)\s+tvs?\b/i },
  { id: "live-plant", test: /\b(?:live plants?|potted plants?|nursery)\b/i },
  {
    id: "faux-fruit",
    test: /\bfaux\b[^.]{0,24}\b(?:fruits?|pineapples?)\b|\bartificial\s+(?:fruits?|pineapples?)\b/i,
  },
  { id: "gift-card", test: /\b(?:e-?gift\s*cards?|gift\s*cards?)\b/i },
  {
    id: "milk-replacer",
    test: /\bmilk\s+replacers?\b|\b(?:puppy|kitten|calf|foal|lamb|kid|animal|pet)\s+milk\b/i,
  },
  {
    id: "lunch-box",
    test: /\blunch\s*(?:box(?:es)?|kits?|pails?)\b|\bbento\s*(?:box(?:es)?|lunch)\b|\binsulated\s+lunch\s+(?:bags?|boxes|kits?)\b/i,
  },
  {
    id: "pet-gear",
    test: /\b(?:dog|cat|pet|puppy|kitten)\s+(?:beds?|crates?|kennels?|carriers?|gates?|trees?|perch(?:es)?|bowls?|fountains?|feeders?|hammocks?)\b|\b(?:scratch(?:ing)?\s+posts?|litter\s*box(?:es)?|drinkwell)\b|\b(?:dog|cat|pet)\s+food\s+(?:storage|containers?|bins?|scoops?|dispensers?)\b|\b(?:cage|bird|ferret|small animal)\s+(?:perch(?:es)?|hammocks?|beds?)\b|\bhammocks?\b/i,
  },
  { id: "toys", test: /\b(?:toys?|action figures?|stuffed animals?)\b/i },
  {
    id: "livestock-feed",
    test: /\b(?:chicken feed|scratch feed|chicken scratch|livestock feed|animal feed|feed pellets?|meat maker crumble|pen pals|adm animal nutrition|adm alliance nutrition)\b/i,
  },
  { id: "donation", test: /(?:^|[\s$])\$?\d+(?:\.\d{2})?\s+donation\b|\bdonation to\b|\bzero hunger zero waste\b/i },
  {
    id: "kitchenware",
    test: /\b(?:ulu bowl|bowl sets?|flying eagle|dinnerware sets?|flatware sets?)\b|\b(?:tofu scoop|scoop spoon|serving ladle|rice paddle|rice spatula|kitchen (?:spoon|ladle|scoop|shovel)|stainless steel .{0,40}(?:scoop|spoon|ladle|spatula|skimmer))\b/i,
  },
  {
    id: "baby-machine",
    test: /\b(?:formula pro|formula dispenser|bottle sterilizers?|baby food makers?|wipe warmers?)\b/i,
  },
];

const DRINKWARE_WORD = /\b(?:drinkware|tumblers?|travel mugs?|coffee mugs?|ceramic mugs?)\b/gi;

/** Food, cocoa, coffee, or a bottled spirit packed with a promo mug or tumbler. */
const DRINKWARE_FOOD_GIFT =
  /\b(?:cake mix(?:es)?|baking mix(?:es)?|mug cakes?|brownies?|baking|hot cocoa|cocoa(?:\s+mix)?|chocolates?|cand(?:y|ies)|kisses|ground coffee|coffee beans?|coffee blend|coffee mix|k-?cups?|holiday blend|peppermint cocoa|tea|750\s*ml|liqueurs?|spirits?|beer|wine|vodka|tequila|whisk(?:e)?y|cointreau)\b/i;

/** Lunchables, paper lunch bags, and pet food stay grocery even when a gear word appears. */
function keepDespiteGearName(title: string, ruleId: string): boolean {
  if (ruleId === "lunch-box") {
    return /\blunchables?\b|\bpaper\s+lunch\s+bags?\b|\bsandwich\s+bags?\b/i.test(title);
  }
  if (ruleId === "bedding") {
    return /\b(?:dog|cat|pet|puppy|kitten|cedar|small animal)\s+bedding\b|\bcedar bedding\b/i.test(title);
  }
  if (ruleId === "drinkware") {
    if (/\b(?:k-?cups?|coffee pods?|paper cups?|dixie)\b/i.test(title)) return true;
    if (/\b(?:toys?|action figures?)\b/i.test(title)) return false;
    const rest = title.replace(DRINKWARE_WORD, " ");
    return DRINKWARE_FOOD_GIFT.test(rest);
  }
  if (ruleId === "toys") {
    return /\bwith toys?\b/i.test(title) && /\b(?:cand(?:y|ies)|chocolates?|snacks?|easter baskets?)\b/i.test(title);
  }
  if (ruleId === "appliances") {
    return isMicrowaveFoodName(title) || isSodaMakerConsumableName(title);
  }
  if (ruleId === "gift-card") {
    return (
      /\bwith purchase of\b/i.test(title) &&
      /\b(?:pediasure|enfagrow|nutritional drinks?|nutritional shakes?|infant formula|baby formula|peptide-based formula)\b/i.test(
        title
      )
    );
  }
  return false;
}

function segmentsOf(categories: string[]): string[] {
  const segments: string[] = [];
  for (const entry of categories) {
    for (const part of entry.split(/\s*(?:\/|>)\s*/)) {
      const trimmed = part.trim();
      if (trimmed) segments.push(trimmed);
    }
  }
  return segments;
}

export function categoryAllowed(segment: string): boolean {
  return ALLOW_KEYS.has(segment.trim().toLowerCase());
}

/**
 * Why this category path or product name is outside a grocery store.
 * Null means the usual department rules decide (food, cleaning, paper, and
 * the rest of the allow list).
 */
export function groceryScopeDenial(categories: string[] | undefined, name: string): string | null {
  const title = stripPromoTote(name.trim());
  if (title) {
    for (const rule of WALMART_NAME_DENY) {
      if (
        rule.id === "milk-replacer" ||
        rule.id === "lunch-box" ||
        rule.id === "pet-gear" ||
        rule.id === "toys" ||
        rule.id === "drinkware" ||
        rule.id === "bedding" ||
        rule.id === "furniture" ||
        rule.id === "gift-card" ||
        rule.id === "livestock-feed" ||
        rule.id === "donation" ||
        rule.id === "kitchenware" ||
        rule.id === "baby-machine"
      ) {
        if (rule.test.test(title) && !keepDespiteGearName(title, rule.id)) return rule.id;
      }
    }
  }
  if (title && isApplianceHardwareName(title)) {
    return "appliances";
  }
  if (title && GROCERY_CONSUMABLE_NAME.test(title)) {
    return null;
  }
  if (title && isSodaMakerHardwareName(title)) {
    return "appliances";
  }
  if (title) {
    for (const rule of WALMART_NAME_DENY) {
      if (rule.test.test(title) && !keepDespiteGearName(title, rule.id)) return rule.id;
    }
  }
  let deny: string | null = null;
  for (const segment of segmentsOf(categories ?? [])) {
    if (categoryAllowed(segment)) continue;
    if (GROCERY_CONSUMABLE_NAME.test(segment)) continue;
    for (const rule of WALMART_CATEGORY_DENY) {
      if (!rule.test.test(segment)) continue;
      if (rule.id === "appliances" && title && isSodaMakerConsumableName(title)) continue;
      deny = rule.id;
    }
  }
  return deny;
}
