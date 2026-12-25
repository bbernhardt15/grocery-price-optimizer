import {
  groceryScopeDenial,
  isSodaMakerConsumableName,
  isSodaMakerHardwareName,
  stripPromoTags,
  stripPromoTote,
} from "./groceryScope";

/**
 * Shared grocery department tree.
 *
 * Retailer taxonomies are not the same shape. Walmart Affiliate exposes a
 * category tree; Kroger Products is search-by-term and only returns a
 * `categories` array. Both are mapped here. Stores with no catalog source
 * never get a fake full aisle — see `coverage.ts`.
 */

export type Department = {
  id: string;
  name: string;
  subcategories: readonly string[];
  /**
   * General merchandise (jewelry, electronics, furniture, and the other
   * non-grocery leftovers). Shopper browse and search hide this aisle
   * unless the department id is requested directly.
   */
  generalMerchandise?: boolean;
};

export const DEPARTMENTS: readonly Department[] = [
  { id: "produce", name: "Produce", subcategories: ["Fruit", "Vegetables", "Fresh Herbs"] },
  { id: "dairy-eggs", name: "Dairy & Eggs", subcategories: ["Milk", "Eggs", "Cheese", "Yogurt", "Butter"] },
  { id: "meat-seafood", name: "Meat & Seafood", subcategories: ["Chicken", "Beef", "Pork", "Seafood"] },
  { id: "bakery", name: "Bakery", subcategories: ["Bread", "Rolls & Bagels", "Tortillas"] },
  { id: "deli", name: "Deli", subcategories: ["Sliced Meat", "Prepared"] },
  { id: "pantry", name: "Pantry", subcategories: ["Pasta & Rice", "Canned", "Condiments", "Baking", "Nuts & Seeds", "Gifts"] },
  { id: "frozen", name: "Frozen", subcategories: ["Meals", "Vegetables", "Ice Cream"] },
  { id: "snacks", name: "Snacks", subcategories: ["Chips", "Crackers", "Candy"] },
  { id: "beverages", name: "Beverages", subcategories: ["Juice", "Soda", "Water", "Coffee & Tea"] },
  { id: "breakfast", name: "Breakfast", subcategories: ["Cereal", "Oatmeal"] },
  { id: "baby", name: "Baby", subcategories: ["Diapers", "Baby Food"] },
  { id: "household", name: "Household", subcategories: ["Paper", "Cleaning", "Laundry"] },
  { id: "personal-care", name: "Personal Care", subcategories: ["Hair", "Body", "Oral Care", "Health"] },
  { id: "pet", name: "Pet", subcategories: ["Dog", "Cat"] },
  { id: "other", name: "Other", subcategories: [], generalMerchandise: true },
] as const;

const BY_ID = new Map(DEPARTMENTS.map((department) => [department.id, department]));

export function departmentById(id: string | undefined): Department | undefined {
  if (!id) {
    return undefined;
  }
  return BY_ID.get(id.trim().toLowerCase());
}

export function departmentName(id: string | undefined): string {
  return departmentById(id)?.name ?? "Other";
}

type Rule = {
  test: RegExp;
  departmentId: string;
  subcategory?: string;
  /** Vitamin and medicine segments. Skipped when the name is gear, a book, a pet, or a nutrition drink. */
  kind?: "health";
};

/**
 * First match wins. Longer, more specific phrases come before short ones
 * ("peanut butter" before "butter", "ice cream" before "cream").
 */
const RULES: readonly Rule[] = [
  { test: /^snacks?$/i, departmentId: "snacks" },
  { test: /^frozen(?:\s+foods?)?$/i, departmentId: "frozen" },
  { test: /^beverages?$/i, departmentId: "beverages" },
  { test: /^breakfast(?:\s+foods?)?$/i, departmentId: "breakfast" },
  { test: /^bakery(?:\s*&\s*bread)?$/i, departmentId: "bakery" },
  { test: /^canned\s*&\s*packaged$/i, departmentId: "pantry", subcategory: "Canned" },
  { test: /^condiments?\s*&\s*(?:sauces?|toppings)$/i, departmentId: "pantry", subcategory: "Condiments" },
  { test: /^baking goods$/i, departmentId: "pantry", subcategory: "Baking" },
  { test: /^pasta,\s*sauces?,\s*grain$/i, departmentId: "pantry", subcategory: "Pasta & Rice" },
  { test: /^international$/i, departmentId: "pantry" },
  { test: /^adult beverages?$/i, departmentId: "beverages" },
  { test: /^health\s*&\s*beauty$/i, departmentId: "personal-care" },
  { test: /^cleaning (?:products?|supplies)$/i, departmentId: "household", subcategory: "Cleaning" },
  { test: /^paper\s*(?:&|and)\s*plastic$/i, departmentId: "household", subcategory: "Paper" },
  { test: /^paper goods$/i, departmentId: "household", subcategory: "Paper" },
  { test: /^laundry$/i, departmentId: "household", subcategory: "Laundry" },
  { test: /^household essentials?$/i, departmentId: "household" },
  { test: /^pet care$/i, departmentId: "pet" },
  { test: /^baby$/i, departmentId: "baby" },
  { test: /^(?:meat\s*&\s*seafood|seafood)$/i, departmentId: "meat-seafood" },
  { test: /^poultry$/i, departmentId: "meat-seafood", subcategory: "Chicken" },
  { test: /^(?:fresh\s+)?produce$/i, departmentId: "produce" },
  { test: /^(?:fresh\s+)?fruits?$/i, departmentId: "produce", subcategory: "Fruit" },
  { test: /^(?:fresh\s+)?vegetables?$/i, departmentId: "produce", subcategory: "Vegetables" },
  { test: /^fresh herbs$/i, departmentId: "produce", subcategory: "Fresh Herbs" },
  { test: /^deli$/i, departmentId: "deli" },
  { test: /^prepared(?:\s+foods?)?$/i, departmentId: "deli", subcategory: "Prepared" },
  { test: /^(?:spices?(?:\s*(?:&|and)\s*seasonings?)?|seasonings?)$/i, departmentId: "pantry" },
  { test: /^baking(?:\s+(?:goods|ingredients|needs|supplies))?$/i, departmentId: "pantry", subcategory: "Baking" },
  { test: /^canned(?:\s*&\s*packaged|\s+(?:goods|foods?|vegetables|fruit|beans|meat))?$/i, departmentId: "pantry", subcategory: "Canned" },
  { test: /^(?:condiments?(?:\s*(?:&|and)\s*(?:sauces?|toppings))?|sauces?)$/i, departmentId: "pantry", subcategory: "Condiments" },
  { test: /^(?:international(?:\s+foods?)?|ethnic(?:\s+foods?)?|world foods?)$/i, departmentId: "pantry" },
  { test: /^(?:food gifts?|gift (?:baskets?|towers?|sets?)|gourmet gifts?)$/i, departmentId: "pantry", subcategory: "Gifts" },
  { test: /^(?:pasta|rice|grains?|soups?)$/i, departmentId: "pantry" },
  { test: /^(?:coffees?|teas?|coffee\s*(?:&|and)\s*tea)$/i, departmentId: "beverages", subcategory: "Coffee & Tea" },
  { test: /^(?:candy(?:\s*(?:&|and)\s*gum)?|gum)$/i, departmentId: "snacks", subcategory: "Candy" },
  { test: /^(?:mixers?|cocktail mixers?|drink mixes?)$/i, departmentId: "beverages" },
  { test: /^(?:nutrition (?:shakes?|drinks?|powders?)|meal replacements?)$/i, departmentId: "beverages" },
  { test: /^(?:beer|wine|spirits|liquor)$/i, departmentId: "beverages" },
  { test: /^(?:vitamins?(?:\s*(?:&|and)\s*supplements?)?|supplements?|digestive health|first aid|pain relievers?|diabetic supplies|cold (?:&|and) flu|antiseptics?)$/i, departmentId: "personal-care", subcategory: "Health", kind: "health" },
  { test: /^(?:letter vitamins|vitamin\s+[a-z](?:\s*complex)?|b[-\s]?complex|probiotics?|fish\s*oils?|melatonin|omega[-\s]?3|electrolytes?)$/i, departmentId: "personal-care", subcategory: "Health", kind: "health" },
  { test: /^(?:health|vitamins?|medicine|pharmacy)$/i, departmentId: "personal-care", kind: "health" },
  { test: /^personal care$/i, departmentId: "personal-care" },
  { test: /^(?:cleaning|cleaners?|cleaning tools?|janitorial(?:\s+supplies)?|cleaning chemicals?)$/i, departmentId: "household", subcategory: "Cleaning" },
  { test: /^(?:paper(?:\s+goods|\s+products)?|paper\s*(?:&|and)\s*plastics?|food-?\s*service(?:\s+disposables?)?|foodservice(?:\s+disposables?)?|disposables?)$/i, departmentId: "household", subcategory: "Paper" },
  { test: /^(?:household|household essentials?)$/i, departmentId: "household" },
  { test: /^(?:batteries|light bulbs?)$/i, departmentId: "household" },
  { test: /^(?:diapering|training pants|pull-?ups)$/i, departmentId: "baby", subcategory: "Diapers" },
  { test: /^(?:dog|cat)\s+(?:food|treats?|litter|bedding)$/i, departmentId: "pet" },
  { test: /baby back ribs?/i, departmentId: "meat-seafood", subcategory: "Pork" },
  { test: /carrot cake/i, departmentId: "bakery" },
  {
    test: /\bbaby\s+(?:carrots?|spinach|kale|bok choy|potatoes|potato|bella|portobell\w*|arugula|gem|broccoli|romaine|greens)\b/i,
    departmentId: "produce",
    subcategory: "Vegetables",
  },
  { test: /diaper(?!\s+pins?\b)|baby wipe|training pants|pull-?ups/i, departmentId: "baby", subcategory: "Diapers" },
  { test: /infant formula|baby formula|baby food(?!\s*makers?\b)/i, departmentId: "baby", subcategory: "Baby Food" },
  { test: /dog food|dog treats?|puppy food|puppy treats?/i, departmentId: "pet", subcategory: "Dog" },
  { test: /cat food|cat treats?|cat litter|kitten food/i, departmentId: "pet", subcategory: "Cat" },
  { test: /pet food|pet treats?/i, departmentId: "pet" },
  { test: /\b(?:dog|cat|pet|puppy|kitten|cedar|small animal)\s+bedding\b|\bcedar bedding\b/i, departmentId: "pet" },
  { test: /paper towel|toilet paper|bath tissue|paper napkin|paper plate|\bnapkins?\b|facial tissue|paper goods|plastic wrap|aluminum foil|sandwich bags?|storage bags?|freezer bags?/i, departmentId: "household", subcategory: "Paper" },
  { test: /\b(?:alkaline\s+)?batteries\b|\blight bulbs?\b|\bled bulbs?\b/i, departmentId: "household" },
  { test: /dish soap|dish detergent|dishwasher\s+(?:detergent|soap|pods?|pacs?|tablets?)|dishwashing|all-purpose cleaner|disinfect(?:ant|ing)|\bbleach\b|trash bag|garbage bag|\bsponges?\b/i, departmentId: "household", subcategory: "Cleaning" },
  { test: /laundry|detergent|fabric softener|dryer sheets?/i, departmentId: "household", subcategory: "Laundry" },
  { test: /household|cleaning supplies?|paper\s*(?:&|and)\s*plastic/i, departmentId: "household" },
  { test: /isopropyl alcohol|rubbing alcohol|test strips?|\bteething\b|\b(?:tylenol|advil|ibuprofen|acetaminophen|aspirin)\b/i, departmentId: "personal-care", subcategory: "Health", kind: "health" },
  { test: /\b(?:ensure|glucerna|pediasure)\b|\bnutrition(?:al)? (?:shakes?|drinks?|powders?)\b|\bmeal replacements?\b|\bprotein (?:shakes?|powders?)\b/i, departmentId: "beverages" },
  { test: /\bswiffer\b|\bdusters?\b|\bdegreasers?\b/i, departmentId: "household", subcategory: "Cleaning" },
  { test: /\bdixie\b|\bcup lids?\b/i, departmentId: "household", subcategory: "Paper" },
  { test: /\bgift (?:towers?|baskets?|sets?)\b/i, departmentId: "pantry", subcategory: "Gifts" },
  { test: /\b(?:ketchup|mustard|mayonnaise|salad dressing)\b/i, departmentId: "pantry", subcategory: "Condiments" },
  { test: /(?<!horse\s)(?<!equine\s)(?:shampoo|conditioner)/i, departmentId: "personal-care", subcategory: "Hair" },
  { test: /toothpaste|toothbrush|mouthwash/i, departmentId: "personal-care", subcategory: "Oral Care" },
  { test: /deodorant|body wash|lotion|personal care|\bbeauty\b|hair care|hair oils?/i, departmentId: "personal-care", subcategory: "Hair" },
  { test: /ice cream|frozen dessert|gelato/i, departmentId: "frozen", subcategory: "Ice Cream" },
  { test: /frozen (?:vegetable|pea|corn|meal|pizza|dinner)/i, departmentId: "frozen", subcategory: "Vegetables" },
  { test: /^(?!.*\b(?:air fryers?|fryers?|ovens?|appliances?|cookers?)\b).*\btater tots?\b/i, departmentId: "frozen" },
  { test: /\bfrozen\b/i, departmentId: "frozen" },
  { test: /chocolate|cand(?:y|ies)|gummy/i, departmentId: "snacks", subcategory: "Candy" },
  { test: /peanut butter|almond butter/i, departmentId: "pantry", subcategory: "Condiments" },
  { test: /coconut milk/i, departmentId: "pantry", subcategory: "Canned" },
  { test: /pasta|spaghetti|noodle|macaroni/i, departmentId: "pantry", subcategory: "Pasta & Rice" },
  { test: /cereal|cheerios|krispies|\bchex\b|oatmeal|oat meal|granola|\boats\b|pancake mix/i, departmentId: "breakfast", subcategory: "Cereal" },
  { test: /\brice\b/i, departmentId: "pantry", subcategory: "Pasta & Rice" },
  { test: /canned|tomato sauce|pasta sauce|marinara|tomato paste|diced tomatoes|crushed tomatoes|stewed tomatoes|sun[-\s]?dried tomatoes/i, departmentId: "pantry", subcategory: "Canned" },
  { test: /potato chip|tortilla chip|\bchips\b|pretzel|pringles|tostitos|doritos/i, departmentId: "snacks", subcategory: "Chips" },
  { test: /cracker|cookie|goldfish/i, departmentId: "snacks", subcategory: "Crackers" },
  { test: /flour|sugar|baking|frosting|icings?|sprinkles?|\bseasonings?\b|nutritional yeast|coconut flakes|bulgur|polenta|pie filling|fruit spreads?|cake mix(?:es)?|mug cakes?/i, departmentId: "pantry", subcategory: "Baking" },
  { test: /\b(?:turmeric|moringa|vanilla)\s+powder\b|\bground\s+(?:turmeric|vanilla|cinnamon|ginger|cumin|nutmeg|cloves?)\b|\b(?:sweeteners?|stevia|truvia)\b/i, departmentId: "pantry", subcategory: "Baking" },
  { test: /k-?cups?|k\s+cups?|coffee pods?|espresso pods?|tea pods?|coffee capsules?|espresso capsules?|coffee filters?|hot cocoa|cocoa mix|\bcocoa\b(?!\s+butter)/i, departmentId: "beverages", subcategory: "Coffee & Tea" },
  { test: /coffee|tea bag|green tea|black tea|\btea\b|\bcoffee blend\b/i, departmentId: "beverages", subcategory: "Coffee & Tea" },
  { test: /\bbreakfast\b/i, departmentId: "breakfast" },
  { test: /orange juice|apple juice|\bjuice\b/i, departmentId: "beverages", subcategory: "Juice" },
  { test: /soda|cola|\bcoke\b|sparkling water|\bwater\b/i, departmentId: "beverages", subcategory: "Soda" },
  { test: /^(?!.*\b(?:diffusers?|candles?|scented|fragrance|wax|melts?|faux|artificial|essential|warming|massage|beards?|hair|skin|body|lotions?|shampoo|serums?|aromas?|soaps?|wash(?:es)?|cleansers?|scrubs?|bath|lip|balms?|gloss|salves?|ointments?|deodorants?|perfumes?|colognes?|mists?|sprays?|toners?|masks?|polish|conditioners?)\b).*(?:\bfruit nectars?\b|\bnectar cocktails?\b)/i, departmentId: "beverages", subcategory: "Juice" },
  { test: /\bmilk flavou?ring straws?\b|\bflavou?ring straws?\b/i, departmentId: "beverages" },
  { test: /^(?!.*\b(?:coolers?|koozies?|koozys?|bags?|insulated)\b).*(?:\bmike'?s harder\b|\bmikes harder\b).*\b(?:fruit punch|malt|beer|punch|lemonade|seltzer|\d+\s*\/\s*\d+\s*c)\b/i, departmentId: "beverages" },
  { test: /\b(?:flavou?red malt|malt beverages?)\b/i, departmentId: "beverages" },
  { test: /^(?!.*\b(?:shakers?|blender|bottles?|pills?|soft\s*gels?|softgels?|capsules?|tablets?|caplets?|lozenges?|supplements?|vitamins?)\b).*\bketo shakes?\b/i, departmentId: "beverages" },
  { test: /\bbeverages?\b|\bdrinks?\b|\bdrinking\b/i, departmentId: "beverages" },
  { test: /\b(?:soyjoy|rxbar|kind bars?|clif bars?|protein bars?|fruit(?:\s*(?:&|and)\s*(?:soy|nut))?\s+bars?|soy bars?|snack bars?|nut bars?|breakfast bars?|granola bars?|nutrition bars?)\b/i, departmentId: "snacks" },
  { test: /^(?!.*\b(?:candles?|scented|fragrance|wax|diffusers?|lotions?|soaps?|wash(?:es)?|bath|balms?|lip)\b).*\b(?:fruit\s+)?crumble bars?\b/i, departmentId: "snacks" },
  { test: /^(?!.*\b(?:shaker|blender|bottles?|tablets?|capsules?|resistance|workout|bands?|clocks?)\b).*\batkins\b.*\b(?:bars?|crumble)\b/i, departmentId: "snacks" },
  { test: /\bsnack/i, departmentId: "snacks" },
  { test: /\boatshakes?\b/i, departmentId: "beverages" },
  { test: /bagel|muffin|croissant/i, departmentId: "bakery", subcategory: "Rolls & Bagels" },
  { test: /tortilla/i, departmentId: "bakery", subcategory: "Tortillas" },
  { test: /bread|bakery|bun\b/i, departmentId: "bakery", subcategory: "Bread" },
  { test: /\bdeli\b|sliced turkey|sliced ham|sliced meat|lunch ?meat/i, departmentId: "deli", subcategory: "Sliced Meat" },
  { test: /\b(?:steak|bbq|barbecue|worcestershire|hot)\s+sauce\b|\ba\.?\s*1\.?\b/i, departmentId: "pantry", subcategory: "Condiments" },
  { test: /\b(?:red |white )?wine vinegar\b/i, departmentId: "pantry", subcategory: "Condiments" },
  {
    test: /\b(?:wines?|malbec|chardonnay|cabernet|merlot|pinot(?:\s+noir|\s+grigio)?|riesling|prosecco|champagne|sauvignon)\b/i,
    departmentId: "beverages",
  },
  { test: /\b(?:mashed|instant|scalloped|au gratin)\b[^.]{0,40}\bpotato|\bpotato(?:es)?\s+(?:flakes|pearls|buds)\b/i, departmentId: "pantry" },
  { test: /\bmac(?:aroni)?\s*(?:and|&|n)\s*cheese\b/i, departmentId: "pantry" },
  { test: /\b(?:tvp|textured vegetable protein|sesame seeds?)\b/i, departmentId: "pantry", subcategory: "Nuts & Seeds" },
  { test: /salmon|shrimp|seafood|fish fillet/i, departmentId: "meat-seafood", subcategory: "Seafood" },
  { test: /chicken|poultry/i, departmentId: "meat-seafood", subcategory: "Chicken" },
  { test: /ground beef|\bbeef\b|steak/i, departmentId: "meat-seafood", subcategory: "Beef" },
  { test: /pork|bacon|sausage/i, departmentId: "meat-seafood", subcategory: "Pork" },
  { test: /\bmeat\b/i, departmentId: "meat-seafood" },
  { test: /\b(?:creme|cream)\s+eggs?\b/i, departmentId: "snacks", subcategory: "Candy" },
  { test: /\b(?:easter\s+eggs?|egg\s+dyes?|egg\s+color(?:ing|s)?|plastic\s+eggs?|egg\s+decorating)\b/i, departmentId: "other" },
  { test: /lamisil|\b(?:bengay|abreva|aspercreme|icy\s*hot|voltaren|neosporin|cortizone|hydrocortisone|preparation\s+h|alocane|americaine|birchwood|calamine)\b|\b(?:jock\s*itch|athlete'?s\s*foot|anti-?itch|antifungal|bed\s*sores?|pain\s+reliev\w*|roll-?on)\b|\b(?:pain\s+relief|muscle|cold\s+sore|hem+orrh?oid\w*|antifungal|diaper\s+rash|shaving|face|facial|eye|hand|foot)\s+creams?\b|\b(?:ointments?|insoles?|forefoot|high\s+heels?|scar\s+therapy|\bcbd\b)\b/i, departmentId: "personal-care", subcategory: "Health" },
  { test: /\bdiscontinued\b/i, departmentId: "other" },
  { test: /\beggnog\b/i, departmentId: "dairy-eggs" },
  { test: /\beggs?\b/i, departmentId: "dairy-eggs", subcategory: "Eggs" },
  { test: /cheese/i, departmentId: "dairy-eggs", subcategory: "Cheese" },
  { test: /yogurt/i, departmentId: "dairy-eggs", subcategory: "Yogurt" },
  { test: /butter|margarine/i, departmentId: "dairy-eggs", subcategory: "Butter" },
  { test: /\b(?:heavy|whipping|sour)\s+creams?\b|\bcream\s+cheese\b|\bcreamers?\b|\bhalf\s*(?:&|and)\s*half\b|\bmilk\b|\bdairy\b/i, departmentId: "dairy-eggs", subcategory: "Milk" },
  { test: /\b(?:olive|vegetable|canola|avocado|coconut)\s+oils?\b(?![^.]{0,24}\b(?:hair|body|skin|lotion|shampoo)\b)|\b(?:apple cider |white |red wine |balsamic )?vinegar\b/i, departmentId: "pantry", subcategory: "Condiments" },
  { test: /^(?!.*\b(?:diffusers?|candles?|scented|fragrance|wax|melts?|faux|artificial|essential|warming|massage|beards?|hair|skin|body|lotions?|shampoo|serums?|aromas?|soaps?|wash(?:es)?|cleansers?|scrubs?|bath|lip|balms?|gloss|salves?|ointments?|deodorants?|perfumes?|colognes?|mists?|sprays?|toners?|masks?|polish|conditioners?)\b).*\bgrape[\s-]*seed oils?\b/i, departmentId: "pantry", subcategory: "Condiments" },
  { test: /\b(?:black|pinto|kidney|cannellini|garbanzo|refried|baked)\s+beans?\b(?!\s+bags?)|\bchickpeas?\b|\blentils?\b/i, departmentId: "pantry", subcategory: "Canned" },
  { test: /\b(?:jams?|jelly|jellies|preserves?)\b/i, departmentId: "pantry", subcategory: "Condiments" },
  { test: /\b(?:mixed nuts|pistachios?|almonds?|cashews?|walnuts?|pecans?|peanuts?)\b/i, departmentId: "pantry", subcategory: "Nuts & Seeds" },
  { test: /\b(?:raisins?|craisins?|dried cranberries|dried fruit)\b/i, departmentId: "pantry" },
  { test: /\bquinoa\b|\bcocoa powder\b/i, departmentId: "pantry", subcategory: "Baking" },
  { test: /\b(?:chunk light |albacore )?tuna\b|\bspam\b|\bchili\b/i, departmentId: "pantry", subcategory: "Canned" },
  { test: /\b(?:chicken|beef|vegetable)\s+broth\b|\bbroth\b/i, departmentId: "pantry" },
  { test: /\b(?:salad |ranch |italian )?dressings?\b/i, departmentId: "pantry", subcategory: "Condiments" },
  { test: /\b(?:maple|pancake|coffee)\s+syrups?\b/i, departmentId: "pantry", subcategory: "Condiments" },
  { test: /\bhummus\b/i, departmentId: "pantry" },
  { test: /\b(?:sun[-\s]?dried|dried)\s+tomatoes?\b/i, departmentId: "pantry", subcategory: "Canned" },
  { test: /\b(?:garlic\s+(?:powder|salt|seasonings?|granules?)|granulated garlic)\b/i, departmentId: "pantry", subcategory: "Condiments" },
  { test: /\bgarlic\b(?!\s+(?:press(?:es)?|crushers?|peelers?|slicers?|keepers?|graters?|mincers?|mashers?|powder|salt|seasonings?))/i, departmentId: "produce", subcategory: "Vegetables" },
  { test: /\btomato(?:es)?\b(?!\s+(?:cages?|seeds?|stakes?|supports?|planters?|trellis(?:es)?))/i, departmentId: "produce", subcategory: "Vegetables" },
  { test: /\b(?:bananas?|avocados?|grapes?|applesauce|strawberr(?:y|ies)|blueberr(?:y|ies)|raspberr(?:y|ies))\b|\bapples\b|\bfresh\s+fruit\b|\bberries\b/i, departmentId: "produce", subcategory: "Fruit" },
  { test: /^(?!.*\b(?:pacifiers?|teethers?|bibs?|silicone|clips?|lotions?|toys?|plush|stuffed|dolls?|rattles?|figurines?|puppets?|blocks?|puzzles?|books?|strollers?|car\s*seats?)\b).*\b(?:apple|fruit)\s+bites?\b/i, departmentId: "produce", subcategory: "Fruit" },
  { test: /\bcarrots?\b/i, departmentId: "produce", subcategory: "Vegetables" },
  { test: /\bsoups?\b/i, departmentId: "pantry" },
  { test: /\bcilantro\b|\bparsley\b|\b(?:fresh\s+)?(?:basil|mint|dill)\b/i, departmentId: "produce", subcategory: "Fresh Herbs" },
  { test: /spinach|lettuce|vegetable|broccoli|herb|onion|potato|bok choy|kale|arugula|green beans?/i, departmentId: "produce", subcategory: "Vegetables" },
  { test: /produce/i, departmentId: "produce" },
  { test: /\bpantry\b|\bcondiments?\b|\bsauce\b|\bsoup\b/i, departmentId: "pantry" },
];

const SUBCATEGORY_RULES: Record<string, readonly { test: RegExp; subcategory: string }[]> = {
  baby: [
    { test: /diaper|wipe/i, subcategory: "Diapers" },
    { test: /food|formula/i, subcategory: "Baby Food" },
  ],
  breakfast: [
    { test: /oatmeal|oat/i, subcategory: "Oatmeal" },
    { test: /cereal|cheerios/i, subcategory: "Cereal" },
  ],
  beverages: [
    { test: /coffee|tea/i, subcategory: "Coffee & Tea" },
    { test: /juice/i, subcategory: "Juice" },
    { test: /water/i, subcategory: "Water" },
    { test: /soda|cola/i, subcategory: "Soda" },
  ],
  frozen: [
    { test: /ice cream|gelato/i, subcategory: "Ice Cream" },
    { test: /meal|pizza|dinner/i, subcategory: "Meals" },
    { test: /vegetable|pea|corn/i, subcategory: "Vegetables" },
  ],
};

export type MappedDepartment = {
  departmentId: string;
  departmentName: string;
  subcategory?: string;
  /**
   * specific: a real aisle label (Snacks, Pet Care, Canned & Packaged).
   * broad: only a weak bucket such as Pantry, so a search term may still win.
   * name: the product name decided. none: nothing matched.
   */
  signal?: "specific" | "broad" | "name" | "none" | "excluded";
  /** True when the row stays in Other because it is general merchandise. */
  generalMerchandise?: boolean;
  /** Short explanation of the match, for the admin sample route. */
  reason?: string;
};

/**
 * A lone "Pantry" or "Baby" must not beat a more specific aisle, and must not
 * beat the product name. "Baby" as a whole Walmart/Kroger department also
 * covers strollers and clothes; those are excluded separately.
 */
const WEAK_SEGMENT = /^(pantry|grocery|food|natural\s*&\s*organic|baby)$/i;

const BROAD_CATEGORY =
  /^(dairy|grocery|food|frozen|pantry|snacks?|beverages?|household|meat|produce|bakery|deli|breakfast|baby|pets?|health|beauty|personal care|health & beauty)$/i;

/** Walmart repeats the root ("Food", "Home Page") on every node. Those segments are not a department. */
const GENERIC_SEGMENT = /^(home page|grocery|food|shop all|all|categories|natural\s*&\s*organic)$/i;

function pathSegments(categories: string[]): string[] {
  const segments: string[] = [];
  for (const entry of categories) {
    for (const part of entry.split(/\s*(?:\/|>)\s*/)) {
      const trimmed = part.trim();
      if (!trimmed || GENERIC_SEGMENT.test(trimmed)) {
        continue;
      }
      segments.push(trimmed);
    }
  }
  return segments;
}

/**
 * Grocery baby is diapers, wipes, formula, and baby food. Feeding gear,
 * nursery, travel, activities, and brand-shop leaves are not.
 */
const BABY_FALSE_FRIEND =
  /^baby\s+(?:carrots?|spinach|kale|bok choy|potatoes|potato|bella|portobell\w*|arugula|gem|broccoli|romaine|greens|back ribs?)$/i;

const BABY_BLOCKED_BRANCH =
  /^(?:baby activities|activities|nursery|travel gear|resold baby|shop by baby brand|shop by brand|car seats?|strollers?|clothing|apparel|toys|feeding gear)$/i;

const BABY_EQUIPMENT =
  /\b(?:wipe warmers?|breast pumps?|nursing covers?|sippy cups?|toddler plates?|sleep shorts?|food makers?|baby food makers?|bottle brushes?|bottle feed(?:ing|ers?)?|baby bottles?|pacifiers?|teethers?|bibs?|strollers?|car\s*seats?|cribs?|crib sheets?|bassinets?|high\s*chairs?|playards?|play\s*yards?|baby\s*swings?|nursing pillows?|diaper\s*bags?|onesies|bodysuits?|baby monitors?|door\s*knob covers?|tableware)\b/i;

const BABY_CONSUMABLE =
  /\b(?:diapers?(?!\s+pins?\b)|diapering|training pants|pull-?ups|youth pants|bedwetting|baby wipes?|infant formula|baby formula|baby foods?(?!\s*makers?\b)|food pouches?|fruit crisps?|yogurt melts?|baby puffs?|toddler snacks?|baby snacks?|toddler bars?)\b/i;

/** Empty bottles, warmers, brushes, and shakers. RTD nutrition drinks that mention "Bottle" are packaging, not this gear. */
const NUTRITION_DRINK_GEAR =
  /\b(?:shaker bottles?|blender bottles?|shakers?|bottle warmers?|bottle sterilizers?|sterilizers?|bottle brushes?|feeding bottles?|bottle nipples?|baby bottles?|sippy cups?)\b/i;

const NUTRITION_BOTTLE_GEAR = /\b(?:water\s+bottles?|reusable\s+bottles?|flasks?|tumblers?)\b/i;

/**
 * Consumables sold in a shaker or packed with one: spices, cheese, coating,
 * shake mix, protein powder, and dry shampoo. Bare "shaker" still means empty
 * merch unless one of these cues is present.
 */
const CONSUMABLE_SHAKER_CUE =
  /\b(?:spices?|seasonings?|seasoned|herbs?|rubs?|cheese|parmesan|asiago|garlic|peppers?|onions?|cinnamon|salt|sugar|bagels?|curry|oregano|cilantro|celery|fennel|tartar|coating(?:\s+mix(?:es)?)?|shake\s*'?n\s*bake|shake\s+mix(?:es)?|nutritional\s+shakes?|protein\s+powders?|dry\s+shampoos?|shampoos?)\b/i;

/** Stronger food cues than bare salt/pepper, which also name empty tableware. */
const DISTINCT_SHAKER_FOOD_CUE =
  /\b(?:spices?|seasonings?|seasoned|herbs?|rubs?|cheese|parmesan|asiago|garlic|onions?|cinnamon|sugar|bagels?|curry|oregano|cilantro|celery|fennel|tartar|coating(?:\s+mix(?:es)?)?|shake\s*'?n\s*bake|shake\s+mix(?:es)?|nutritional\s+shakes?|protein\s+powders?|dry\s+shampoos?|shampoos?)\b/i;

const SALT_OR_PEPPER_SHAKER = /\b(?:salt|peppers?)\b/i;

/** Explicit tableware or hardware. Capacity ounces and a spice brand do not make these filled food. */
const SHAKER_TABLEWARE =
  /\b(?:stainless|steel|glass|ceramic|wood|wooden|acrylic|bamboo|porcelain|copper|brass|chrome|holders?|racks?|stands?|dispensers?|shaker\s+sets?)\b/i;

/** Actual contents, not an empty shaker's capacity or a brand stamped on tableware. */
const SHAKER_CONTENT =
  /\b(?:filled|ground|crushed|flakes?|whole|seasonings?|seasoned|blends?|powders?|grated|coarse|fine|smoked|organic|pink\s+salt|sea\s+salt|kosher\s+salt|himalayan|rubs?|herbs?|spices?|parmesan|cheese|asiago|garlic|onions?|cinnamon|sugar|bagels?|curry|oregano|cilantro|celery|fennel|tartar|coating|shake\s*'?n\s*bake|shake\s+mix(?:es)?|nutritional\s+shakes?|protein\s+powders?|shampoos?)\b/i;

/** Net weight or a spice brand can mark a non-tableware salt/pepper shaker as filled food. */
const FILLED_SHAKER_FOOD =
  /\b\d+(?:\.\d+)?\s*(?:fl\.?\s*)?(?:oz|ounces?|g|kg|lbs?|pounds?)\b|\b(?:mccormick)\b/i;

function isConsumableShakerName(name: string): boolean {
  if (!/\bshakers?\b/i.test(name) || /\bempty\b/i.test(name)) return false;
  if (SHAKER_TABLEWARE.test(name)) return SHAKER_CONTENT.test(name);
  if (DISTINCT_SHAKER_FOOD_CUE.test(name) || SHAKER_CONTENT.test(name)) return true;
  if (SALT_OR_PEPPER_SHAKER.test(name)) return FILLED_SHAKER_FOOD.test(name);
  return CONSUMABLE_SHAKER_CUE.test(name);
}

function isNutritionDrinkGearName(name: string): boolean {
  if (BABY_EQUIPMENT.test(name)) return true;
  if (
    /\b(?:pediasure|enfagrow|ensure|glucerna)\b/i.test(name) &&
    NUTRITION_BOTTLE_GEAR.test(name)
  ) {
    return true;
  }
  if (isConsumableShakerName(name)) return false;
  return NUTRITION_DRINK_GEAR.test(name);
}

/** Brand merch that shares a nutrition-drink name. Bare bottles stay packaging, not this list. */
const NUTRITION_DRINK_MERCH =
  /\b(?:plush|stuffed|gift bags?|cooler bags?|coolers?|koozies?|koozys?|onesies?|bodysuits?|t-?shirts?|shirts?|apparel|hoodies?|sweatshirts?)\b/i;

const NUTRITION_DRINK_CUE =
  /\b(?:ready-to-use|nutritional drinks?|nutritional shakes?|shakes?|drinks?|milk|bottles?|formula|peptide)\b/i;

function isNutritionDrinkMerchName(name: string): boolean {
  return NUTRITION_DRINK_MERCH.test(name);
}

/** Ready-to-drink shakes, toddler nutritional drinks, and peptide formulas sold in bottles. */
function isReadyToDrinkNutritionName(name: string): boolean {
  const text = name.trim();
  if (!text || isNutritionDrinkGearName(text) || isNutritionDrinkMerchName(text)) return false;
  if (/\b(?:pediasure|enfagrow)\b/i.test(text)) return NUTRITION_DRINK_CUE.test(text);
  return (
    /\bready-to-use\b[\s\S]{0,48}\bnutritional drinks?\b/i.test(text) ||
    /\bpeptide-based formula\b/i.test(text) ||
    /\bnutritional shakes?\b/i.test(text)
  );
}

const NOT_GROCERY =
  /\b(?:video games?|xbox|playstation|nintendo)\b|\b(?:cabinets?|bookcases?|dressers?|nightstands?|bathroom storage)\b/i;

function inBabyDepartment(categories: string[]): boolean {
  return pathSegments(categories).some((segment) => {
    if (BABY_FALSE_FRIEND.test(segment)) {
      return false;
    }
    return /^baby$/i.test(segment) || /^baby\b/i.test(segment);
  });
}

function isBabyConsumable(categories: string[], name: string): boolean {
  const segments = pathSegments(categories);
  const leaf = segments.at(-1) ?? "";
  const focus = `${leaf} ${name}`;
  const text = `${categories.join(" ")} ${name}`;
  // The product name wins when the leaf is wipes but the item is a brush.
  if (BABY_EQUIPMENT.test(name) || BABY_EQUIPMENT.test(focus)) {
    return false;
  }
  if (/\bparasite\b|\bformula\s*409\b/i.test(text)) {
    return false;
  }
  if (
    /\bbottles?\b/i.test(focus) &&
    !/\b(?:infant|baby)\s+formula\b/i.test(focus) &&
    !isReadyToDrinkNutritionName(name)
  ) {
    return false;
  }
  if (BABY_CONSUMABLE.test(text) || BABY_CONSUMABLE.test(name)) {
    return true;
  }
  if (!inBabyDepartment(categories)) {
    return false;
  }
  if (/\bformula\b/i.test(text)) {
    return true;
  }
  return /\b(?:wipes|purees?|jars?)\b/i.test(focus);
}

function babyGearLabel(categories: string[], name: string): string | null {
  const segments = pathSegments(categories);
  const leaf = segments.at(-1) ?? "";
  const focus = `${leaf} ${name}`;
  if (isBabyConsumable(categories, name)) {
    return null;
  }
  const equipment = focus.match(BABY_EQUIPMENT);
  if (equipment && (inBabyDepartment(categories) || BABY_EQUIPMENT.test(name))) {
    return equipment[0].toLowerCase().replace(/\s+/g, " ");
  }
  if (inBabyDepartment(categories) && /\bwalkers?\b/i.test(focus)) {
    return "walker";
  }
  if (inBabyDepartment(categories) && /\bswings?\b/i.test(focus)) {
    return "swing";
  }
  if (
    inBabyDepartment(categories) &&
    /\bbottles?\b/i.test(focus) &&
    !/\b(?:infant|baby)\s+formula\b/i.test(focus) &&
    !isReadyToDrinkNutritionName(name)
  ) {
    return "bottles";
  }
  if (!inBabyDepartment(categories)) {
    return null;
  }
  for (const segment of segments) {
    if (BABY_BLOCKED_BRANCH.test(segment)) {
      return segment.toLowerCase();
    }
  }
  return null;
}

/** Walmart roots that are not a grocery aisle. Matched on a whole segment. */
const GM_SEGMENT =
  /^(?:jewelry|fine jewelry|fashion jewelry|office supplies|office products|home improvement|personalized gifts|apparel|clothing|shoes|electronics|tvs?|video games?|toys|home decor|home décor|furniture|automotive|patio & garden|sports & outdoors|arts crafts & sewing|books|movies(?: & music)?|musical instruments|industrial & scientific|floral|tobacco|general merchandise)$/i;

/**
 * Walmart top-level departments that are not grocery and were leaking into
 * Household because a leaf said Cleaners, Degreasers, or Water.
 * Auto & Tires is the live taxonomy name. Tires, RV, outdoor/patio, and
 * automotive chemicals are the same class. A whole segment only, so
 * "Household Essentials" is untouched.
 */
const NON_GROCERY_BRANCH =
  /^(?:auto(?:\s*&\s*tires)?|tires?(?:\s*&\s*wheels)?|wheels?\s*&\s*tires|automotive(?:\s+(?:chemicals?|cleaners?|care|accessories|degreasers?))?|rv|rvs|outdoor(?:\s+(?:living|patio))?|outdoors|patio(?:\s*&\s*garden)?|lawn\s*&\s*garden|camping(?:\s+gear)?)$/i;

/**
 * Automotive, tire, and RV products. A kitchen degreaser does not match.
 * Checked against the path and the name so a misfiled cleaner still leaves Household.
 */
const AUTO_RV_TEXT =
  /\b(?:auto\s*&\s*tires|automotive|automobiles?|engine\s+degreasers?|brake\s+cleaners?|carburetor\s+cleaners?|rv\s+waste\s*water|waste\s*water\s+treatments?|holding\s+tanks?|black\s+water|grey\s+water|gray\s+water)\b|\b(?:tires|rv)\b/i;

/**
 * Seasonal, costume, pet-apparel, party, and decor leaves.
 * A whole segment or a phrase inside one segment. "Salad Dressings" does not match "dress".
 * These must not inherit Dairy & Eggs from an ancestor that says "Eggs".
 */
const MERCH_SEGMENT =
  /^(?:costumes?(?:\s*(?:&|and)\s*dress[-\s]?up)?|dress[-\s]?up|general merchandise|sweaters?|dress(?:es)?|decorations?|d[eé]cor|party(?:\s*(?:&|and)\s*occasions)?)$|\b(?:costumes?|dress[-\s]?up|pet\s+(?:apparel|clothing)|home\s*decor|home\s*d[eé]cor|decorations?|d[eé]cor|(?:dog|cat|pet|puppy|kitten)\s+(?:sweaters?|dress(?:es)?|costumes?|apparel|clothing|outfits?)|party\s+(?:supplies|decorations?|d[eé]cor|favors|goods)|party(?:\s*(?:&|and)\s*occasions))\b|\b(?:sweaters?|dress(?:es)?)\b/i;

/**
 * Holiday branches. Food leaves under them (candy, eggnog, baking) keep that leaf's aisle.
 * Ancestors above the branch, such as Dairy, Eggs & Cheese, do not.
 */
const SEASONAL_SEGMENT =
  /^(?:seasonal(?:\s*(?:&|and)\s*holiday)?(?:\s+grocery)?|holidays?|halloween|christmas|hanukkah|kwanzaa|thanksgiving|easter|valentine'?s?(?:\s+day)?|fourth of july|4th of july|new year'?s?)$/i;

/** Janitorial, food-service disposables, and named cleaning tools stay grocery under Industrial & Scientific. */
const INDUSTRIAL_EXCEPTION =
  /\b(?:janitorial|food-?\s*service|foodservice|cleaning chemicals?|disposables?|swiffer|dusters?|dixie|cup lids?|degreasers?)\b/i;

const HEALTH_DEVICE =
  /\b(?:massage(?:\s+guns?|\s+chairs?)?|gua sha|shower chairs?|air purifiers?|sound machines?|white noise machines?|sleep masks?|hot\s*(?:&|and)\s*cold packs?|heating pads?)\b/i;

const PET_ACCESSORY =
  /\b(?:toys?|wheels?|aquarium|ornaments?|feeders?|collars?|leashes|crates?|costumes?|beds?|bowls?|fountains?|gates?|kennels?|carriers?|perch(?:es)?|hammocks?)\b/i;

const PET_CONSUMABLE =
  /\b(?:dog|cat|pet|puppy|kitten)\s+(?:food|foods|treats?)\b|\b(?:dog|cat|pet|kitty)\s+litter\b|\b(?:dog|cat|pet|puppy|kitten|cedar|small animal)\s+bedding\b|\bcedar bedding\b|\bcat litter\b/i;

/**
 * Non-grocery general merchandise. These stay in Other and are not crawled.
 * A janitorial or food-service leaf under Industrial & Scientific is grocery.
 */
/**
 * A dishwasher machine is not dish soap. Detergent, soap, and pods stay grocery.
 */
function applianceLabel(name: string): string | null {
  const text = name.trim();
  if (!text) return null;
  const supply = /\b(?:detergent|soap|pods?|pacs?|tablets?|rinse aid)\b/i.test(text);
  if (/\b(?:undercounter|glasswasher|built-?in booster|\d{2,3}\s*-\s*\d{2,3}\s*v)\b/i.test(text) && !supply) {
    return "appliance";
  }
  if (/\b(?:commercial|industrial)\b/i.test(text) && /\b(?:dishwasher|washer|oven|refrigerator|freezer|range)\b/i.test(text) && !supply) {
    return "appliance";
  }
  if (/\bdishwashers?\b/i.test(text) && !supply) return "appliance";
  if (/\b(?:appliances?|kitchen equipment)\b/i.test(text)) return "appliance";
  return null;
}

function notGroceryLabel(categories: string[], name: string): string | null {
  const appliance = applianceLabel(name);
  if (appliance) return appliance;
  const segments = pathSegments(categories);
  const leaf = segments.at(-1) ?? "";
  const focus = `${leaf} ${name}`;
  const text = `${segments.join(" ")} ${name}`;
  const auto = text.match(AUTO_RV_TEXT);
  if (auto) {
    return auto[0].toLowerCase().replace(/\s+/g, " ");
  }
  if (/\btestosterone\b/i.test(name)) {
    return "testosterone";
  }
  const device = focus.match(HEALTH_DEVICE);
  if (device) {
    return device[0].toLowerCase().replace(/\s+/g, " ");
  }
  const classic = focus.match(NOT_GROCERY) ?? text.match(/\b(?:video games?|xbox|playstation|nintendo)\b/i);
  if (classic) {
    const label = classic[0].toLowerCase();
    if (/video game|xbox|playstation|nintendo/.test(label)) {
      return "video game";
    }
    return "furniture";
  }
  const industrial = segments.some((segment) => /^industrial\s*&\s*scientific$/i.test(segment));
  const industrialGrocery = industrial && (segments.some((segment) => INDUSTRIAL_EXCEPTION.test(segment)) || INDUSTRIAL_EXCEPTION.test(name));
  if (!industrialGrocery) {
    for (const segment of segments) {
      const trimmed = segment.trim();
      if (/\b(?:frosting|icings?|toppings?|sprinkles?)\b/i.test(trimmed) && /\b(?:frosting|toppings?|sprinkles?|baking)\b/i.test(trimmed)) {
        continue;
      }
      if (GM_SEGMENT.test(trimmed) || MERCH_SEGMENT.test(trimmed) || NON_GROCERY_BRANCH.test(trimmed)) {
        return trimmed.toLowerCase();
      }
    }
  }
  const petAisle = segments.some((segment) => /^(?:pets?|pet care|pet supplies)$/i.test(segment));
  const consumable = PET_CONSUMABLE.test(text);
  const accessory = focus.match(PET_ACCESSORY);
  if (accessory && !consumable && (petAisle || /\b(?:dog|cat|pet|puppy|kitten|aquarium|horse)\b/i.test(text))) {
    return accessory[0].toLowerCase();
  }
  return null;
}

function reasonText(kind: "path" | "name" | "none", source: string, departmentId: string): string {
  if (kind === "none") {
    return "none";
  }
  const label = source.replace(/\s+/g, " ").trim().slice(0, 48);
  return `${kind}:${label}→${departmentId}`;
}

function matchRules(text: string, skipHealth = false): Rule | undefined {
  if (!text.trim()) {
    return undefined;
  }
  return RULES.find((rule) => {
    if (skipHealth && rule.kind === "health") {
      return false;
    }
    return rule.test.test(text);
  });
}

/**
 * Words that name a swallowed health product. Omega-3 is separate: pantry
 * oils and seeds say "high in omega-3" without being a supplement.
 */
const HEALTH_CONSUMABLE_NOUN =
  /\b(?:multivitamins?|vitamins?|b[-\s]?complex(?:es)?|supplements?|probiotics?|fish\s*oils?|melatonin|electrolytes?)\b/i;

const OMEGA3 = /\bomega[-\s]?3s?\b/i;

/** Dosage forms that pair with a supplement brand. Caplets and chewables are the same class as tablets. */
const DOSAGE_FORM = /\b(?:tablets?|tabs?|capsules?|soft\s*gels?|gummies|gummy|caplets?|chewables?|chews)\b/i;

/** Olly and One A Day need a dosage form. The other names are only vitamins, but the same pairing avoids cookware and nameplates. */
const HEALTH_BRAND =
  /\b(?:nature made|nature['’]?s bounty|centrum|one a day|olly|vitafusion|nordic naturals|garden of life)\b/i;

const PILL_GEAR =
  /\b(?:pill|vitamin|supplement|medicine|medication)s?\s+(?:organizers?|planners?|boxes|cases|holders?|dispensers?|splitters?|cutters?|crushers?)\b/i;

const NUTRITION_DRINK =
  /\b(?:ensure|glucerna|pediasure)\b|\bnutrition(?:al)? (?:shakes?|drinks?|powders?)\b|\bmeal replacements?\b|\bboost\s+glucose\b|\bprotein\b[^.]{0,40}\b(?:shakes?|powders?)\b|\b(?:shakes?|powders?)\b[^.]{0,40}\bprotein\b/i;

/** Scent, bath, and topical goods. Bare butter/cream stay off this list so apple butter and ice cream stay food. */
const NON_FOOD_HOME =
  /\b(?:diffusers?|candles?|scented|scents?|fragrance|wax|melts?|faux|artificial|essential|warming|massage|beards?|hair|skin|body|lotions?|shampoo|serums?|aromas?|soaps?|wash(?:es)?|body\s+wash|hand\s+wash|face\s+wash|baby\s+wash|cleansers?|cleaners?|scrubs?|bath|lip\s*balms?|lip|balms?|gloss|salves?|ointments?|deodorants?|perfumes?|colognes?|mists?|sprays?|toners?|masks?|polish|conditioners?|air\s*fresheners?|fresheners?|planters?|mugs?|pillows?|ornaments?|fabric|vapes?|e-?cigs?|cigarettes?|cigars?|tobacco|nicotine|decor(?:ations?)?)\b/i;

const BABY_NON_FOOD =
  /\b(?:pacifiers?|teethers?|bibs?|silicone|clips?|lotions?|shampoo|conditioners?|body wash|baby wash|wash(?:es)?|bath|bottles?|toys?|strollers?|car\s*seats?|plush|stuffed|dolls?|rattles?|figurines?|puppets?|blocks?|puzzles?|books?|soaps?|cleansers?|creams?|balms?|salves?|ointments?|powders?|oils?)\b/i;

const BABY_SNACK_GEAR =
  /\b(?:pouch\s+carriers?|carriers?|holders?|cadd(?:y|ies)|organizers?|cases?|containers?|dispensers?|straps?|clips?)\b/i;

function isBabySnackNonFood(name: string): boolean {
  return BABY_NON_FOOD.test(name) || BABY_SNACK_GEAR.test(name);
}

function isHoneyPineapplePersonalCare(name: string): boolean {
  return isTopicalCareName(name) || /\b(?:shampoo|conditioners?|body wash)\b/i.test(name);
}

const HOUSEHOLD_CLEANER =
  /dish soap|dish detergent|dishwasher\s+(?:detergent|soap|pods?|pacs?|tablets?)|dishwashing|all-purpose cleaner|disinfect(?:ant|ing)|\bbleach\b|\bsponges?\b/i;

const HONEY_PINEAPPLE_PRODUCE_CUE =
  /\b(?:fresh|organic|each|lbs?|whole|sliced|chunks?|spears?|fruit)\b/i;

const HONEY_PINEAPPLE_NOT_PRODUCE =
  /\b(?:gummies|gummy|cand(?:y|ies)|chews?|soda|tea|juice|syrup|jams?|jelly|yogurt|ice cream|cakes?|cookies?|canned|dried|snack)\b/i;

function isHoneyPineappleProduceName(name: string): boolean {
  const text = name.trim();
  if (!/\bhoney pineapple\b/i.test(text) || NON_FOOD_HOME.test(text) || HONEY_PINEAPPLE_NOT_PRODUCE.test(text)) {
    return false;
  }
  if (/^honey pineapple$/i.test(text)) return true;
  return HONEY_PINEAPPLE_PRODUCE_CUE.test(text);
}

const FOOD_GEAR =
  /\b(?:air fryers?|fryers?|ovens?|appliances?|coolers?|koozies?|koozys?|shakers?|blender bottles?|bottles?|resistance bands?|alarm clocks?|candles?|scented|capsules?|tablets?|workout|soaps?)\b/i;

const SHAKE_NON_RTD =
  /\b(?:shakers?|blender|bottles?|pills?|soft\s*gels?|softgels?|capsules?|tablets?|caplets?|lozenges?|supplements?)\b/i;

const KETO_SHAKE_NON_RTD =
  /\b(?:shakers?|blender|bottles?|pills?|soft\s*gels?|softgels?|capsules?|tablets?|caplets?|lozenges?|supplements?|vitamins?)\b/i;

function isKetoShakeDrinkName(name: string): boolean {
  if (!/\bketo shakes?\b|\b(?:zoneperfect|atkins)\b[^.]{0,48}\bshakes?\b/i.test(name)) return false;
  return !KETO_SHAKE_NON_RTD.test(name);
}

const TOPICAL_CARE = /\b(?:lip\s*care|lip\s*balms?|cocoa butter|lotions?|body butters?|moisturizers?|soaps?)\b/i;

/** Creams and ointments. Gels stay with tablets so glucose gel and liquid gels stay oral. */
const TOPICAL_MEDICINE = /\b(?:creams?|ointments?|lotions?|balms?|anti-?itch)\b/i;

/** Food uses of cream. These stay in dairy, frozen, or pantry. */
const FOOD_CREAM =
  /\b(?:ice\s+creams?|gelatos?|sour\s+creams?|cream\s+cheeses?|whipp(?:ed|ing)\s+creams?|heavy\s+creams?|light\s+creams?|coffee\s+creamers?|creamers?|half\s*(?:&|and)\s*half|cream\s+sodas?|buttercreams?|cream\s+of\b|creamed\b)\b/i;

const TOPICAL_FORM = /\b(?:creams?|cr[eè]mes?|gels?|lotions?|ointments?|roll-?ons?|balms?|salves?)\b/i;

/**
 * A medicinal or topical product. Food creams stay out so "sour cream"
 * does not follow the word cream into personal care.
 */
export function isTopicalCareName(name: string): boolean {
  const text = String(name || "").replace(/\s+/g, " ").trim();
  if (!text || FOOD_CREAM.test(text)) return false;
  if (/\b(?:teas?|coffee)\b/i.test(text) && !TOPICAL_FORM.test(text)) return false;
  if (/\b(?:lotions?|ointments?|roll-?ons?|balms?|salves?|liniments?)\b/i.test(text)) return true;
  if (/\b(?:homeopath\w*|arnica\w*)\b/i.test(text)) return true;
  if (/\b(?:pain|itch|rash|muscle|joint|hemorrh?oid\w*)\b/i.test(text) && /\b(?:relief|creams?|gels?|lotions?|ointments?|roll-?ons?|sprays?|balms?)\b/i.test(text)) return true;
  if (TOPICAL_FORM.test(text) && /\b(?:hand|face|facial|body|skin|foot|heel|diaper|rash|pain|muscle|joint|moisturi\w*|therapeutic|medicated)\b/i.test(text)) {
    return true;
  }
  return false;
}

/**
 * Electronics, services, and health products that were stored in a food aisle.
 * Browse hides these from food and can pull the health ones into Personal Care.
 */
export const MISFILED_GROCERY_NAME =
  /applecare|\biphones?\b|\bipads?\b|\bapple\s*watch|\blive plants?\b|\bpotted plants?\b|\bfaux\b[^.]{0,24}\bfruits?\b|calamine|jock\s*itch|anti-?itch|antifungal|pain\s+reliev|athlete'?s\s*foot|bed\s*sores?|homeopath|arnica|ointments?|lotions?|roll-?ons?|\bpain\s+relief\b|topicals?|\bcrutch(?:es)?\b|\bwheelchair(?:s)?\b|\brollator(?:s)?\b|chicken\s+coops?|chicken\s+scratch|scratch\s+feed|chicken\s+waterers?|poultry\s+nipples?|poop\s+scoop|\bnespresso\s+(?:machines?|makers?|brewers?)|(?<!for\s)(?<!with\s)\bkeurig\s+(?:machines?|makers?|brewers?)|\bdrinkware\b|\btumblers?\b|\bbeautyrest\b|\*{2,}\s*discontinued|\bcookbooks?\b|\bpaperbacks?\b|tofu\s+scoops?/i;

/** The aisle a shopper should see, even when the stored department is stale. */
export function browseDepartment(categories: string[] | undefined, name: string, stored?: string): string {
  const mapped = mapToDepartment(categories, name);
  if (mapped.signal === "excluded") return "other";
  if (mapped.departmentId !== "other") return mapped.departmentId;
  if (looksLikeBook(name) || isFarmEquipmentName(name) || MISFILED_GROCERY_NAME.test(name)) return "other";
  const kept = (stored || "").trim().toLowerCase();
  // A stale Pet row the mapper no longer keeps must not stay on the pet aisle.
  if (kept === "pet") return "other";
  return kept && kept !== "other" ? kept : "other";
}

export type AisleMismatch = {
  name: string;
  stored: string;
  mapped: string;
  reason: string;
};

/** Rows whose stored aisle is not the aisle the current mapper would show. */
export function reportAisleMismatches(
  rows: readonly { name: string; categories?: string[]; departmentId?: string }[]
): AisleMismatch[] {
  const mismatches: AisleMismatch[] = [];
  for (const row of rows) {
    const stored = (row.departmentId || "").trim().toLowerCase();
    const mapped = mapToDepartment(row.categories, row.name);
    const shown = browseDepartment(row.categories, row.name, stored);
    if (!stored || stored === shown) continue;
    if (stored === "other" && shown === "other") continue;
    mismatches.push({
      name: row.name,
      stored,
      mapped: shown,
      reason: mapped.reason || "",
    });
  }
  return mismatches;
}

/** Names that matched dairy because they say cream or egg, but are not food. */
export const DAIRY_FALSE_FRIEND =
  /lamisil|\b(?:bengay|abreva|aspercreme|icy\s*hot|voltaren|neosporin|cortizone|hydrocortisone|preparation\s+h|alocane|americaine|birchwood|easter\s+eggs?|egg\s+dyes?|egg\s+color(?:ing|s)?|plastic\s+eggs?|egg\s+decorating|(?:creme|cream)\s+eggs?|ointments?|insoles?|forefoot|high\s+heels?|scar\s+therapy|\bcbd\b|discontinued|hem+orrh?oid\w*)\b/i;

const ALLERGY_DRUG =
  /\b(?:diphenhydramine|cetirizine|loratadine|fexofenadine|zyrtec|claritin|allegra|benadryl)\b/i;

const ALLERGY_RELIEF = /\ballergy\b(?:\s+\w+){0,3}\s+relief\b/i;

const HERB =
  /\b(?:echinacea|black cohosh|saw palmetto|quercetin|co[\s-]?q[\s-]?10|coq10|turmeric|curcumin|ashwagandha|elderberry|elder berries)\b/i;

const MINERAL = /\b(?:potassium|magnesium|zinc|calcium|iron|ferrous)\b/i;

const MINERAL_GEAR = /\b(?:t-?shirts?|skillets?|pans?\b|woks?|cast iron|iron man|graphic tee|graphic t)\b/i;

/** A count such as 60ct stands in for a dosage form on a supplement brand. */
const COUNT_FORM = /\b\d+\s*ct\b|\bcount\b/i;

const SINGLE_WORD_SUPPLEMENT_BRAND = /\b(?:bulksupplements|now foods)\b/i;

const SEED_PANTRY = /\b(?:flax\s*seeds?|flaxseeds?|chia\s*seeds?|hemp\s*seeds?|hemp hearts)\b/i;

/**
 * Pet medicines and pet food. Bare "fish" is not a pet (fish oil is human).
 * Bare "cat" is not a pet ("cat's claw" is an herb). "Horse chestnut" is an herb.
 */
function petHealthContext(name: string): boolean {
  if (/\bfood spray\b/i.test(name)) {
    return true;
  }
  const withoutHerb = name.replace(/\bhorse chestnut\b/gi, " ");
  if (/\b(?:dogs?|puppies|kittens?|horses?|birds?|turtles?|hamsters?|guinea pigs?|goldfish|bearded dragons?|hermit crabs?|hedgehogs?|reptiles?|felines?|canines?)\b/i.test(withoutHerb)) {
    return true;
  }
  return /\bfor\s+cats?\b|\bcats?\s+(?:food|foods|treats?|vitamins?|supplements?)\b|\bpet\s+(?:products?|food|tabs|vitamins?|supplements?)\b|\b(?:fish|turtle|bird|hamster|guinea pig)\s+food\b|\bsmall animals?\b/i.test(name);
}

function looksLikeBook(name: string): boolean {
  if (/\b(?:paperback|hardcover|audiobook|step-by-step guide|handbook)\b/i.test(name)) {
    return true;
  }
  return (
    name.includes(":") &&
    !DOSAGE_FORM.test(name) &&
    !HEALTH_BRAND.test(name) &&
    /\b(?:your|guide|overcome|handbook|edition)\b/i.test(name)
  );
}

type HealthNameIntent = { intent: "health" | "body" | "block"; label: string };

function supplementBrand(name: string): boolean {
  if (/\bnordic ware\b/i.test(name)) {
    return false;
  }
  if (/\b(?:holly|jolly)\b/i.test(name) && !/\bolly\b/i.test(name)) {
    return false;
  }
  return HEALTH_BRAND.test(name);
}

function allergyMedicine(name: string): boolean {
  if (/\ballergy[-\s]free\b/i.test(name) && !ALLERGY_DRUG.test(name)) {
    return false;
  }
  if (ALLERGY_DRUG.test(name) || ALLERGY_RELIEF.test(name)) {
    return true;
  }
  return /\bantihistamines?\b/i.test(name) && (DOSAGE_FORM.test(name) || COUNT_FORM.test(name));
}

const VICKS_HARDWARE =
  /\b(?:humidifiers?|vaporizers?|thermometers?|filters?|pads?|warmers?|diffusers?)\b/i;

const VICKS_OTC_CUE =
  /\b(?:vaporub|vapo\s*rub|zzzquil|nyquil|dayquil|sinex|formula\s*44|cough|cold|flu|nasal|decongestants?|gummies|syrup|liquid|drops|lozenges?|inhalers?|tablets?|capsules?)\b/i;

const CRANBERRY_SUPPLEMENT_CUE =
  /\b(?:cran\s*rx|capsules?|tablets?|soft\s*gels?|gumm(?:y|ies)|supplements?|dietary|extracts?|liquid|drops|mg|count|\d+\s*ct)\b/i;

const CRANBERRY_BATH_SCENT =
  /\b(?:soaps?|wash|lotions?|creams?|scrubs?|bath|candles?|sprays?|oils?|shampoos?|conditioners?)\b/i;

/** Named OTC brands and a few supplement titles that omit a dosage form. */
function otcMedicineName(name: string): boolean {
  if (
    /\b(?:nicorette|sudafed|motrin|zzzquil|nyquil|dayquil|mucinex|robitussin|aleve|excedrin|goody'?s|sambucol|nicoderm)\b/i.test(
      name
    )
  ) {
    return true;
  }
  if (/\bvicks\b/i.test(name) && !VICKS_HARDWARE.test(name) && VICKS_OTC_CUE.test(name)) {
    return true;
  }
  if (/\bnicotine\s+(?:gum|patch(?:es)?|lozenges?)\b/i.test(name)) {
    return true;
  }
  if (/\b(?:nasal\s+)?decongestants?\b|\bheadache\s+powders?\b/i.test(name)) {
    return true;
  }
  if (/\bcran\s*rx\b/i.test(name) && !CRANBERRY_BATH_SCENT.test(name)) {
    return true;
  }
  if (!/\b(?:natrol|hrb|azo|nature'?s?\s*way)\b/i.test(name) || !/\b(?:cranberry|cran\s*rx)\b/i.test(name)) {
    return false;
  }
  if (CRANBERRY_BATH_SCENT.test(name)) {
    return false;
  }
  return CRANBERRY_SUPPLEMENT_CUE.test(name) || /\bcranberry\b/i.test(name);
}

function mineralSupplement(name: string): boolean {
  if (!MINERAL.test(name) || !DOSAGE_FORM.test(name) || MINERAL_GEAR.test(name)) {
    return false;
  }
  return true;
}

function departmentFromName(id: string, label: string, subcategory?: string): MappedDepartment {
  const department = departmentById(id) ?? DEPARTMENTS[DEPARTMENTS.length - 1];
  return {
    departmentId: department.id,
    departmentName: department.name,
    ...(subcategory ? { subcategory } : {}),
    signal: department.id === "other" ? "excluded" : "name",
    ...(department.id === "other" ? { generalMerchandise: true } : {}),
    reason: `name:${label}→${department.id}`,
  };
}

function personalCareFromName(subcategory: "Health" | "Body", label: string): MappedDepartment {
  return departmentFromName("personal-care", label, subcategory);
}

/**
 * Dog and cat food, treats, litter, and pet vitamins win over a Toys path.
 * Litter-Robot gear and pet toys stay on the general-merchandise path.
 * "Cat's claw" and "horse chestnut" are herbs.
 */
function petNameOverride(name: string): MappedDepartment | null {
  if (/\blitter[-\s]*robot\b/i.test(name) || /\blitter\s*(?:box(?:es)?|mats?|genie|scoops?)\b/i.test(name)) {
    return null;
  }
  if (/\b(?:storage|containers?|bins?|canisters?|dispensers?|scoops?|bowls?|feeders?|fountains?)\b/i.test(name)) {
    return null;
  }
  if (/\bmilk[-\s]*bones?\b|\bgreenies\b|\bdentastix\b|\bdental\s+(?:treats?|chews?|sticks?)\b/i.test(name)) {
    return departmentFromName("pet", "pet-food", "Dog");
  }
  if (/\b(?:dog|puppy)\s+(?:foods?|treats?)\b/i.test(name)) {
    return departmentFromName("pet", "pet-food", "Dog");
  }
  const petFoodName = name.replace(/\bhello\s+kitty\b/gi, " ");
  if (/\b(?:cat|kitten|kitty)\s+(?:foods?|treats?)\b/i.test(petFoodName)) {
    return departmentFromName("pet", "pet-food", "Cat");
  }
  if (/\b(?:cat|kitty|pet|clumping|crystal)\s+litter\b/i.test(name)) {
    return departmentFromName("pet", "pet-litter", "Cat");
  }
  if (/\b(?:fish|bird|turtle|hamster|guinea pig|ferret)s?\s+(?:foods?|treats?)\b/i.test(name)) {
    return departmentFromName("pet", "pet-food");
  }
  if (/\bferrets?\b/i.test(name) && /\b(?:foods?|treats?|feed)\b/i.test(name) && !/\b(?:cages?|hammocks?|beds?|feeders?)\b/i.test(name)) {
    return departmentFromName("pet", "pet-food");
  }
  if (/\b(?:bird\s+seeds?|wild bird feed|bird feed)\b/i.test(name) && !/\b(?:feeders?|baths?|houses?|cages?)\b/i.test(name)) {
    return departmentFromName("pet", "pet-food");
  }
  const withoutHerb = name.replace(/\b(?:horse chestnut|cat'?s\s+claw)\b/gi, " ");
  const dog = /\b(?:dogs?|puppies)\b/i.test(withoutHerb);
  const cat = /\b(?:cats?|kittens?)\b/i.test(withoutHerb);
  const otherAnimal = /\b(?:horses?|birds?|hamsters?|guinea pigs?|goldfish|reptiles?)\b/i.test(withoutHerb);
  const supplementish = /\b(?:vitamins?|multivitamins?|supplements?|fish\s*oils?)\b/i.test(withoutHerb);
  if (supplementish && (dog || cat || otherAnimal)) {
    const subcategory = dog ? "Dog" : cat ? "Cat" : undefined;
    return departmentFromName("pet", "pet-vitamin", subcategory);
  }
  return null;
}

/**
 * Name-only health consumable decision. "block" means a vitamin segment
 * must not pull the row into personal care (books, pets, formula,
 * testosterone, devices, pill gear).
 */
function healthNameIntent(name: string): HealthNameIntent | null {
  const text = name.trim();
  if (!text) {
    return null;
  }
  if (looksLikeBook(text)) {
    return { intent: "block", label: "book" };
  }
  if (/\btestosterone\b/i.test(text) || HEALTH_DEVICE.test(text)) {
    return { intent: "block", label: "device" };
  }
  // A vitamin path must not turn formula, a shake, or a pet medicine into Health.
  if (petHealthContext(text) || NUTRITION_DRINK.test(text) || BABY_CONSUMABLE.test(text)) {
    return { intent: "block", label: "kept" };
  }
  if (/\bserums?\b/i.test(text)) {
    return { intent: "body", label: "skincare-serum" };
  }
  if (allergyMedicine(text) && TOPICAL_MEDICINE.test(text)) {
    return { intent: "body", label: "topical" };
  }
  if (TOPICAL_CARE.test(text) && !DOSAGE_FORM.test(text) && (HEALTH_CONSUMABLE_NOUN.test(text) || supplementBrand(text))) {
    return { intent: "body", label: "skincare-serum" };
  }
  if (allergyMedicine(text)) {
    return { intent: "health", label: "allergy" };
  }
  if (otcMedicineName(text)) {
    return { intent: "health", label: "otc" };
  }
  if (/\bglucose\b/i.test(text) && (DOSAGE_FORM.test(text) || /\bgels?\b/i.test(text))) {
    return { intent: "health", label: "glucose" };
  }
  if ((HERB.test(text) || mineralSupplement(text)) && DOSAGE_FORM.test(text)) {
    return { intent: "health", label: "herbal-mineral" };
  }
  if (SINGLE_WORD_SUPPLEMENT_BRAND.test(text) && /\b(?:powders?|capsules?|tablets?|soft\s*gels?|gummies|caplets?)\b/i.test(text)) {
    return { intent: "health", label: "supplement-brand" };
  }
  const omegaConsumable =
    OMEGA3.test(text) &&
    (DOSAGE_FORM.test(text) || /\bsupplements?\b/i.test(text) || /\bfish\s*oils?\b/i.test(text) || supplementBrand(text));
  const foodCarrier =
    /\b(?:yogurts?|kefirs?|kombuchas?|kimchi|sauerkraut|sardines?)\b/i.test(text) &&
    !DOSAGE_FORM.test(text) &&
    !supplementBrand(text);
  const noun = HEALTH_CONSUMABLE_NOUN.test(text) && !foodCarrier && !isHydrationDrinkName(text);
  if (noun || omegaConsumable || (supplementBrand(text) && (DOSAGE_FORM.test(text) || COUNT_FORM.test(text)))) {
    return { intent: "health", label: "health-consumable" };
  }
  if (PILL_GEAR.test(text)) {
    return { intent: "block", label: "pill-gear" };
  }
  return null;
}

const PET_NAME = "dogs?|cats?|pets?|puppies|kittens?";
const APPAREL_NAME =
  "sweaters?|sweatshirts?|hoodies?|dress(?:es)?|costumes?|outfits?|jackets?|coats?|shirts?|tees?|pajamas?|pyjamas?|vests?|booties|shoes?|hats?|bandanas?|apparel|clothing|clothes";

const PET_APPAREL_NAME = new RegExp(
  `\\b(?:${PET_NAME})\\b(?:\\s+\\w+){0,5}\\s+(?:${APPAREL_NAME})\\b|\\b(?:${APPAREL_NAME})\\b(?:\\s+\\w+){0,5}\\s+(?:${PET_NAME})\\b`,
  "i"
);
const PET_TOY_NAME = new RegExp(
  `\\b(?:${PET_NAME})\\b(?:\\s+\\w+){0,4}\\s+(?:toys?|plush)\\b|\\b(?:toys?|plush)\\b(?:\\s+\\w+){0,4}\\s+(?:${PET_NAME})\\b`,
  "i"
);
const COSTUME_NAME = /\bcostumes?\b/i;
const DECOR_NAME =
  /\b(?:home\s*decor|home\s*d[eé]cor|halloween\s*decor|party\s*decor|table\s*decor|wall\s*decor|decorations?|d[eé]cor)\b/i;
const PLAIN_APPAREL_NAME = /\b(?:sweaters?|sweatshirts?|hoodies?|dress(?:es)?)\b/i;

export type SuspiciousHint = "pet-apparel" | "pet-toy" | "costume" | "decor" | "apparel";

/**
 * Obviously non-grocery titles: pet clothes, costumes, sweaters, dresses, toys, and decor.
 * "Pumpkin" alone is not a hint. Pumpkin puree and pumpkin seeds stay food.
 * Word boundaries keep "dressing" and "teething" out.
 */
export function suspiciousNonGroceryHint(name: string): SuspiciousHint | null {
  const text = name.trim();
  if (!text) {
    return null;
  }
  if (PET_APPAREL_NAME.test(text)) {
    return "pet-apparel";
  }
  if (PET_TOY_NAME.test(text)) {
    return "pet-toy";
  }
  if (COSTUME_NAME.test(text)) {
    return "costume";
  }
  if (DECOR_NAME.test(text)) {
    return "decor";
  }
  if (PLAIN_APPAREL_NAME.test(text)) {
    return "apparel";
  }
  return null;
}

/** Same hints, for the admin audit query. */
export const SUSPICIOUS_NON_GROCERY_NAME = new RegExp(
  [PET_APPAREL_NAME.source, PET_TOY_NAME.source, COSTUME_NAME.source, DECOR_NAME.source, PLAIN_APPAREL_NAME.source].join("|"),
  "i"
);

/**
 * Name wins over the stored path for the misses that were still in Other.
 * Returns a department, or null when the usual path rules should run.
 * blockHealth is true when a vitamin segment must not apply.
 */
/** Bouillon, sweeteners, drink mixes, and mints are food even when they are tablets. */
const FOOD_TABLET =
  /\b(?:bouillon|broth|sweetener|sweeteners|sweet\s*'?n\s*low|equal\b|splenda|stevia|drink tablets?|electrolytes?|hydration|mints?|candy|candies|chocolate|gum|yogurt|cereal|cookies?)\b/i;

/** A supplement signal. The word tablet by itself is not one. */
const SUPPLEMENT_SIGNAL =
  /\b(?:vitamins?|multivitamins?|supplements?|probiotics?|\d+\s*mg\b|\d+\s*mcg\b|\biu\b|potency|extracts?|herbal|herbs?|dietary|ketones?|linoleic|travel)\b/i;

/**
 * Oral supplements need a dosage form and a supplement signal.
 * Capsules and softgels are that form. Tablets of food stay food.
 */
export function isOralSupplementName(name: string): boolean {
  const text = name.trim();
  if (!text || FOOD_TABLET.test(text)) return false;
  if (/\b(?:k-?cups?|coffee pods?|espresso pods?|coffee capsules?|espresso capsules?)\b/i.test(text)) return false;
  if (/\b(?:nespresso|keurig|vertuo|dolce gusto)\b/i.test(text) && /\b(?:capsules?|pods?)\b/i.test(text)) return false;
  if (/\b(?:laundry|dishwasher|detergent)\b/i.test(text)) return false;
  if (!DOSAGE_FORM.test(text)) return false;
  if (SUPPLEMENT_SIGNAL.test(text)) return true;
  return /\b(?:capsules?|soft\s*gels?)\b/i.test(text);
}

/** Crutches, wheelchairs, and the pouches made for them. Not a food aisle. */
export function isMobilityGearName(name: string): boolean {
  return /\b(?:crutch(?:es)?|wheelchair(?:s)?|rollator(?:s)?|knee walkers?|rolling walkers?)\b/i.test(name);
}

/** Coop fans and other poultry-house hardware. Chicken meat stays in meat. */
export function isFarmEquipmentName(name: string): boolean {
  if (/\b(?:chicken|hen|poultry)\s+coops?\b/i.test(name)) return true;
  if (/\b(?:chicken|poultry|hen)\s+(?:waterers?|drinkers?|nipples?)\b/i.test(name)) return true;
  if (/\b(?:poop|manure)\s+scoop/i.test(name)) return true;
  if (/\b(?:chicken|hen|poultry)\s+scratch\b|\bscratch\s+feed\b/i.test(name)) return true;
  return /\bcoops?\b/i.test(name) && /\b(?:fans?|solar|heaters?|doors?|lights?|litter|scoop)\b/i.test(name);
}

/**
 * A sports drink or hydration mix, including tablets and powders.
 * Oral rehydration and medical electrolyte products are not drinks.
 */
export function isHydrationDrinkName(name: string): boolean {
  if (/\b(?:pedialyte|oral rehydration|rehydration salts?|\bors\b)\b/i.test(name)) return false;
  return /\b(?:drinks?|hydration)\b/i.test(name) && /\b(?:tablets?|powders?|mix(?:es)?|packets?|sticks?|multipliers?)\b/i.test(name);
}

/** Compatibility lines such as "for Keurig K-Cup Brewers" describe pods, not a machine. */
const COFFEE_COMPATIBLE_WITH =
  /\b(?:for|compatible with|fits|works in|works with|works for)\b.{0,90}?\b(?:k-?cup\s+|k\s+cup\s+)?(?:brewers?|machines?|makers?)\b/gi;

/** Pack titles often end with "Keurig K-Cup Brewers" and omit "for". */
const COFFEE_PACK_BREWER_COMPAT =
  /\b(?:keurig\s+)?(?:k-?cup\s+|k\s+cup\s+)?brewers\b/gi;

const COFFEE_CONSUMABLE =
  /\b(?:k-?cups?|k\s+cups?|coffee pods?|espresso pods?|tea pods?|coffee capsules?|espresso capsules?|coffee filters?|tea bags?|hot cocoa|cocoa mix|ground coffee|coffee beans?)\b/i;

const HOLIDAY_BLEND_HOME =
  /\b(?:candles?|wax|melts?|warming oils?|diffusers?|sprays?|soaps?|lotions?|incense)\b/i;

/** Holiday Blend is coffee only with a drink cue, never a candle or home scent. */
function isHolidayBlendCoffeeName(name: string): boolean {
  if (!/\bholiday\s+blend\b/i.test(name) || HOLIDAY_BLEND_HOME.test(name)) {
    return false;
  }
  if (/\bstarbucks\s+holiday\s+blend\b/i.test(name)) {
    return true;
  }
  return /\b(?:coffee|roast|ground|beans?|k-?cups?|espresso|cocoa)\b/i.test(name);
}

/** Holders, reusable pods, and cleaning pods are accessories, not grocery drinks. */
export function isCoffeeAccessoryName(name: string): boolean {
  const text = stripPromoTote(name.trim());
  if (!text) return false;
  if (/\b(?:pod holders?|k-?cup holders?|filter holders?)\b/i.test(text)) return true;
  if (
    /\bcarousels?\b/i.test(text) &&
    /\b(?:k-?cups?|k\s+cups?|pods?|coffee|nespresso|keurig|holder)\b/i.test(text)
  ) {
    return true;
  }
  if (/\breusable\b/i.test(text) && /\b(?:k-?cups?|k\s+cups?|pods?|capsules?|filters?|coffee)\b/i.test(text)) {
    return true;
  }
  if (/\b(?:cleaning|rinse)\b/i.test(text) && /\b(?:pods?|capsules?|k-?cups?|k\s+cups?)\b/i.test(text)) return true;
  return false;
}

/** Pods, K-Cups, capsules, paper filters, cocoa, and similar grocery drinks. */
export function isCoffeeConsumableName(name: string): boolean {
  const text = stripPromoTote(name.trim());
  if (!text || /\bcocoa butter\b/i.test(text) || isCoffeeAccessoryName(text)) return false;
  if (COFFEE_CONSUMABLE.test(text) || isHolidayBlendCoffeeName(text)) return true;
  return /\b(?:nespresso|keurig|vertuo)\b/i.test(text) && /\b(?:pods?|capsules?|k-?cups?)\b/i.test(text);
}

/**
 * Makers, machines, brewers, holders, reusable pods, and cleaning pods leave
 * beverages even when the name also says K-Cup. Paper coffee filters stay grocery.
 */
export function isCoffeeHardwareName(name: string): boolean {
  const text = stripPromoTote(name.trim());
  if (!text) return false;
  if (isCoffeeAccessoryName(text)) return true;
  let stripped = text.replace(COFFEE_COMPATIBLE_WITH, " ");
  if (
    /\b(?:k-?cups?|k\s+cups?|pods?|coffee)\b/i.test(text) &&
    /\b(?:packs?|count|sampler|variety)\b/i.test(text) &&
    !/\b(?:makers?|machines?)\b/i.test(text)
  ) {
    stripped = stripped.replace(COFFEE_PACK_BREWER_COMPAT, " ");
  }
  if (
    /\b(?:machines?|makers?|brewers?)\b/i.test(stripped) &&
    /\b(?:coffee|espresso|k-?cups?|k\s+cups?|nespresso|keurig)\b/i.test(stripped)
  ) {
    return true;
  }
  if (isCoffeeConsumableName(text)) return false;
  if (/\bcoffee filters?\b/i.test(text) && !/\bwater filters?\b/i.test(text)) return false;
  if (
    /\b(?:nespresso|keurig)\b/i.test(text) &&
    /\b(?:descal\w*|frothers?|accessories|accessory|drip trays?|water filters?|pod holders?|filters?)\b/i.test(text)
  ) {
    return true;
  }
  return (
    /\b(?:krups|mr\.?\s*coffee|hamilton beach)\b/i.test(text) &&
    /\b(?:descal\w*|frothers?|accessories|accessory|drip trays?|water filters?|pod holders?)\b/i.test(text)
  );
}

/** Garden gear and furniture that share a food word. */
function groceryNameFalseFriend(name: string): string | null {
  if (/\bbean bags?\b|\bbeanbag(?:\s+chairs?)?\b/i.test(name)) return "bean-bag";
  if (/\btomato(?:es)?\s+(?:cages?|seeds?|stakes?|supports?|planters?|trellis(?:es)?)\b/i.test(name)) {
    return "garden";
  }
  if (/\b(?:heirloom\s+)?(?:tomato|vegetable|herb)s?\s+seeds?\b/i.test(name)) return "garden";
  return null;
}

/** Lunch and deli meats. Raw thin-sliced chicken breasts and strip steaks stay in Meat. */
function isDeliMeatName(name: string): boolean {
  const text = name.trim();
  if (!text) return false;
  const rawMeat =
    /\b(?:uncooked|raw)\b/i.test(text) ||
    (/\bthin sliced\b/i.test(text) && /\b(?:boneless|skinless|strip steaks?)\b/i.test(text) && !/\b(?:deli|lunch|oven roasted|smoked ham)\b/i.test(text));
  if (rawMeat && !/\bboar['’]?s head\b/i.test(text)) return false;
  if (/\bboar['’]?s head\b/i.test(text) && /\b(?:chicken|turkey|ham|roast(?:ed)? beef|corned beef|pastrami|salami|bologna)\b/i.test(text)) {
    return true;
  }
  if (/\b(?:bresaola|corned beef)\b/i.test(text) && /\b(?:sliced|presliced|pre[-\s]?sliced|deli)\b/i.test(text)) {
    return true;
  }
  if (/\bbresaola\b/i.test(text)) return true;
  if (/\b(?:lunch\s*meat|deli meat|sandwich meat|luncheon meat|deli thin sliced)\b/i.test(text)) return true;
  if (
    /\b(?:land o'? ?frost|buddig|hillshire farm|applegate)\b/i.test(text) &&
    /\b(?:turkey|ham|chicken|bologna|roast beef)\b/i.test(text)
  ) {
    return true;
  }
  if (
    /\b(?:sandwich|deli|luncheon)\s+(?:meat|turkey|ham|chicken|beef|roast)\b/i.test(text) ||
    /\b(?:sliced|shaved)\s+(?:turkey|ham|chicken|beef|roast beef|pastrami|salami|bologna)\b/i.test(text)
  ) {
    return true;
  }
  if (
    /\b(?:pre[-\s]?sliced|sliced|shaved)\b/i.test(text) &&
    /\b(?:turkey|ham|bologna|pastrami|salami|roast beef)\b/i.test(text) &&
    !/\b(?:steaks?|salmon|chicken breasts?)\b/i.test(text)
  ) {
    return true;
  }
  return false;
}

function nameOverride(name: string): { mapped: MappedDepartment; blockHealth: boolean } | { mapped?: undefined; blockHealth: boolean } {
  const text = stripPromoTags(name.trim());
  if (!text) {
    return { blockHealth: false };
  }
  if (
    /\b(?:banana\s+boat|sunscreen)\b/i.test(text) ||
    (/\bspf\s*\d+/i.test(text) && /\b(?:mist|lotion|spray|sunscreen|coverage)\b/i.test(text))
  ) {
    return { mapped: personalCareFromName("Body", "sunscreen"), blockHealth: true };
  }
  if (
    /\b(?:finger\s*brush(?:es)?|fingerbrushes|baby\s+toothbrushes?|infant\s+toothbrushes?)\b/i.test(text) ||
    (/\bnuk\b/i.test(text) && /\b(?:brush|toothbrush|fingerbrush)\b/i.test(text))
  ) {
    return { mapped: departmentFromName("personal-care", "baby-fingerbrush", "Oral Care"), blockHealth: true };
  }
  if (/\b(?:slow[-\s]?cooker sauces?|cooking sauces?)\b/i.test(text)) {
    return { mapped: departmentFromName("pantry", "cooking-sauce", "Condiments"), blockHealth: true };
  }
  if (
    /\b(?:chunky|canned|condensed)\s+soups?\b/i.test(text) ||
    (/\bcampbell'?s\b/i.test(text) && /\bsoups?\b/i.test(text))
  ) {
    return { mapped: departmentFromName("pantry", "canned-soup", "Canned"), blockHealth: true };
  }
  if (
    (/\bpurina\b/i.test(text) && /\b(?:dog|cat|puppy|kitten|treats?|foods?|chow)\b/i.test(text)) ||
    /\b(?:cat|kitten)\s+treats?\b/i.test(text) ||
    /\bbeyond\s+eggs\b/i.test(text) ||
    (/\bbeyond\b/i.test(text) && /\b(?:cat|kitten|pet|treats?|whitefish|grain[-\s]?free)\b/i.test(text))
  ) {
    return { mapped: departmentFromName("pet", "pet-food", "Cat"), blockHealth: true };
  }
  if (/\bdiaper\s+pins?\b/i.test(text)) {
    return { mapped: departmentFromName("other", "diaper-pins"), blockHealth: true };
  }
  if (
    /\b(?:chicken feed|scratch feed|chicken scratch|livestock feed|animal feed|feed pellets?|meat maker crumble|pen pals|adm animal nutrition)\b/i.test(text)
  ) {
    return { mapped: departmentFromName("pet", "poultry-feed"), blockHealth: true };
  }
  if (
    isFarmEquipmentName(text) ||
    /\b(?:chicken|poultry)\s+waterers?\b|\bpoultry\s+nipples?\b|\bpoop\s+scoop/i.test(text) ||
    /(?:^|[\s$])\$?\d+(?:\.\d{2})?\s+donation\b|\bdonation to\b/i.test(text) ||
    /\b(?:ulu bowl|bowl sets?|flying eagle)\b/i.test(text) ||
    /\b(?:formula pro|formula dispenser)\b/i.test(text) ||
    looksLikeBook(text)
  ) {
    return { mapped: departmentFromName("other", "out-of-scope-browse"), blockHealth: true };
  }
  if (
    /\b(?:tofu scoop|scoop spoon|serving (?:spoon|ladle)|rice paddle|rice spatula|kitchen (?:spoon|ladle|scoop)|stainless steel|copper tone)\b/i.test(text) &&
    /\b(?:scoop|spoon|ladle|spatula|skimmer|shovel|paddle)\b/i.test(text)
  ) {
    return { mapped: departmentFromName("other", "kitchenware"), blockHealth: true };
  }
  if (/\blitter[-\s]*robot\b/i.test(text)) {
    return { mapped: departmentFromName("other", "litter-robot"), blockHealth: true };
  }
  const denial = groceryScopeDenial(undefined, text);
  if (
    denial === "milk-replacer" ||
    denial === "lunch-box" ||
    denial === "pet-gear" ||
    denial === "toys" ||
    denial === "drinkware" ||
    denial === "bedding" ||
    denial === "furniture" ||
    denial === "gift-card" ||
    denial === "faux-fruit" ||
    denial === "livestock-feed" ||
    denial === "kitchenware"
  ) {
    return { mapped: departmentFromName(denial === "livestock-feed" ? "pet" : "other", denial), blockHealth: true };
  }
  if (/\bhello\s+kitty\b/i.test(text) && /\b(?:food\s+trucks?|toys?|playsets?|dolls?|figures?)\b/i.test(text)) {
    return { mapped: departmentFromName("other", "toys"), blockHealth: true };
  }
  if (/\b(?:horses?|equine)\b/i.test(text) && /\b(?:shampoo|conditioner|groom(?:ing)?)\b/i.test(text)) {
    return { mapped: departmentFromName("pet", "horse-care"), blockHealth: true };
  }
  const foodFalseFriend = groceryNameFalseFriend(text);
  if (foodFalseFriend) {
    return { mapped: departmentFromName("other", foodFalseFriend), blockHealth: true };
  }
  if (
    /\bgarlic\b/i.test(text) &&
    /\b(?:press(?:es)?|crushers?|peelers?|slicers?|keepers?|graters?|mincers?|mashers?)\b/i.test(text)
  ) {
    return { mapped: departmentFromName("other", "garlic-gear"), blockHealth: true };
  }
  if (looksLikeBook(text) && /\bgift (?:towers?|baskets?|sets?)\b/i.test(text)) {
    return { mapped: departmentFromName("other", "gift-book"), blockHealth: true };
  }
  const pet = petNameOverride(text);
  if (pet) {
    return { mapped: pet, blockHealth: true };
  }
  if (
    /\b(?:poultry|chicken)\s+treats?\b/i.test(text) ||
    /\b(?:durvet|harvest delight)\b/i.test(text) ||
    /\b(?:b\.?\s*f\.?\s*f\.?|best feline friend|9\s*lives|feline friend)\b/i.test(text) ||
    /\bminties\b/i.test(text)
  ) {
    const subcategory = /\b(?:cat|feline|kitten|9\s*lives|b\.?\s*f\.?\s*f\.?|minties)\b/i.test(text) ? "Cat" : undefined;
    return { mapped: departmentFromName("pet", "pet-food", subcategory), blockHealth: true };
  }
  if (
    /\b(?:dog|puppy|cat|kitten|pet)\s+(?:biscuits?|treats?)\b/i.test(text) ||
    (/\b(?:blue buffalo|old mother hubbard|holiday time)\b/i.test(text) &&
      /\b(?:biscuits?|treats?|eggs?|bars?)\b/i.test(text))
  ) {
    const subcategory = /\b(?:cat|kitten)\b/i.test(text) ? "Cat" : "Dog";
    return { mapped: departmentFromName("pet", "pet-biscuit", subcategory), blockHealth: true };
  }
  if (/\blitter\b/i.test(text) && /\b(?:scoops?|scooper|shovel|sifter)\b/i.test(text)) {
    return { mapped: departmentFromName("pet", "litter-scoop", "Cat"), blockHealth: true };
  }
  if (
    /\bkids relief\b/i.test(text) ||
    (/\boral liquid\b/i.test(text) && /\b(?:allergy|banana|medicine|relief)\b/i.test(text))
  ) {
    return { mapped: personalCareFromName("Health", allergyMedicine(text) ? "allergy" : "oral-liquid"), blockHealth: false };
  }
  if (/\bbanquet\b/i.test(text) && /\b(?:meal kits?|homestyle bakes)\b/i.test(text)) {
    return { mapped: departmentFromName("pantry", "banquet-meal-kit"), blockHealth: true };
  }
  if (/\b(?:meal kits?|homestyle bakes)\b/i.test(text) && /\b(?:banquet|chicken|biscuits?)\b/i.test(text)) {
    return { mapped: departmentFromName("pantry", "meal-kit"), blockHealth: true };
  }
  if (/\bbanquet\b/i.test(text) && /\b(?:fried chicken|dinner|meal)\b/i.test(text)) {
    return { mapped: departmentFromName("frozen", "banquet-meal", "Meals"), blockHealth: true };
  }
  const hint = suspiciousNonGroceryHint(text);
  if (hint) {
    return { mapped: departmentFromName("other", hint), blockHealth: true };
  }
  if (/\b(?:training pants|pull-?ups)\b/i.test(text)) {
    return { mapped: departmentFromName("baby", "training-pants", "Diapers"), blockHealth: true };
  }
  if (
    /\b(?:biscuits?|crescent(?:\s+dinner)?\s+rolls?|dinner\s+rolls?|cinnamon\s+rolls?)\b/i.test(text) &&
    !/\b(?:mix|kit|gravy|flour)\b/i.test(text)
  ) {
    return { mapped: departmentFromName("bakery", "refrigerated-dough", "Rolls & Bagels"), blockHealth: true };
  }
  if (/\bpillsbury\b/i.test(text) && /\b(?:grands!?|biscuits?|crescent|rolls?)\b/i.test(text)) {
    return { mapped: departmentFromName("bakery", "refrigerated-dough", "Rolls & Bagels"), blockHealth: true };
  }
  if (/\bpizza\s+sauce\b/i.test(text)) {
    return { mapped: departmentFromName("pantry", "pizza-sauce", "Canned"), blockHealth: true };
  }
  if (/\bgarlic\s+paste\b/i.test(text)) {
    return { mapped: departmentFromName("pantry", "garlic-paste", "Condiments"), blockHealth: true };
  }
  if (/\b(?:soup mix|shelf[-\s]?stable .{0,40}soup|mix soup)\b/i.test(text)) {
    return { mapped: departmentFromName("pantry", "soup-mix", "Canned"), blockHealth: true };
  }
  if (/\btofu\b/i.test(text) && !/\b(?:chips?|jerky|snack|scoops?|spoons?|ladles?|spatulas?)\b/i.test(text)) {
    return { mapped: departmentFromName("deli", "tofu", "Prepared"), blockHealth: true };
  }
  if (/\bhormel\b/i.test(text) && /\b(?:compleats|entree|entrée|meal|tray)\b/i.test(text)) {
    return { mapped: departmentFromName("deli", "sliced-or-prepared", "Prepared"), blockHealth: true };
  }
  if (isDeliMeatName(text)) {
    return { mapped: departmentFromName("deli", "sliced-or-prepared", "Sliced Meat"), blockHealth: true };
  }
  if (/\b(?:pasta|spaghetti)\b/i.test(text) && /\bbeauty\b/i.test(text)) {
    return { mapped: departmentFromName("pantry", "pasta", "Pasta & Rice"), blockHealth: true };
  }
  if (/\bwarming oils?\b/i.test(text)) {
    return { mapped: departmentFromName("other", "warming-oil"), blockHealth: true };
  }
  if (isSodaMakerHardwareName(text)) {
    return { mapped: departmentFromName("other", "appliances"), blockHealth: true };
  }
  if (isSodaMakerConsumableName(text)) {
    return { mapped: departmentFromName("beverages", "soda-mix", "Soda"), blockHealth: true };
  }
  if (/\bmilk flavou?ring straws?\b|\b(?:milk|dairy)\b[^.]{0,40}\bflavou?ring straws?\b/i.test(text)) {
    return { mapped: departmentFromName("beverages", "milk-flavoring"), blockHealth: true };
  }
  if (
    /\b(?:fruit crisps?|yogurt melts?|baby puffs?|toddler snacks?|baby snacks?)\b/i.test(text) &&
    !isBabySnackNonFood(text)
  ) {
    return { mapped: departmentFromName("baby", "baby-snack", "Baby Food"), blockHealth: true };
  }
  if (
    /\blittle fruits?\b/i.test(text) &&
    /\b(?:pineapple|pear|apple|banana|berr(?:y|ies)|oz|snacks?|pouches?|purees?|foods?)\b/i.test(text) &&
    !isBabySnackNonFood(text)
  ) {
    return { mapped: departmentFromName("baby", "baby-snack", "Baby Food"), blockHealth: true };
  }
  if (
    /\bteensy fruits?\b/i.test(text) &&
    /\b(?:peach|pineapple|pear|apple|banana|berr(?:y|ies)|oz|snacks?|pouches?|purees?|foods?)\b/i.test(text) &&
    !isBabySnackNonFood(text)
  ) {
    return { mapped: departmentFromName("baby", "baby-snack", "Baby Food"), blockHealth: true };
  }
  if (/\bteensy fruits?\b/i.test(text) && isBabySnackNonFood(text)) {
    return { mapped: departmentFromName("other", "baby-snack-gear"), blockHealth: true };
  }
  if (
    /\bonce upon a farm\b/i.test(text) &&
    /\b(?:wash(?:es)?|soaps?|bath|cleansers?|shampoo|conditioners?|lotions?|creams?|balms?|salves?|ointments?|powders?|oils?)\b/i.test(
      text
    )
  ) {
    return { mapped: personalCareFromName("Body", "baby-care"), blockHealth: true };
  }
  if (
    /\bonce upon a farm\b/i.test(text) &&
    /\b(?:bars?|pouches?|snacks?|purees?|oat bars?)\b/i.test(text) &&
    !BABY_NON_FOOD.test(text)
  ) {
    return { mapped: departmentFromName("baby", "baby-snack", "Baby Food"), blockHealth: true };
  }
  if (
    /\b(?:apple|fruit)\s+bites?\b/i.test(text) &&
    !/\b(?:horse|dog|cat|pet|hamster|bird)\b/i.test(text) &&
    !BABY_NON_FOOD.test(text)
  ) {
    return { mapped: departmentFromName("produce", "fruit-bites", "Fruit"), blockHealth: true };
  }
  if (groceryScopeDenial(undefined, text)) {
    return { blockHealth: true };
  }
  if (HOUSEHOLD_CLEANER.test(text)) {
    return { mapped: departmentFromName("household", "household-cleaner", "Cleaning"), blockHealth: true };
  }
  if (/\bhoney pineapple\b/i.test(text) && NON_FOOD_HOME.test(text) && !isHoneyPineapplePersonalCare(text)) {
    return { mapped: departmentFromName("other", "honey-pineapple-nonfood"), blockHealth: true };
  }
  if (isHoneyPineappleProduceName(text)) {
    return { mapped: departmentFromName("produce", "honey-pineapple", "Fruit"), blockHealth: true };
  }
  if (/\bhoney pineapple\b/i.test(text) && /\b(?:gummies|gummy|chews?)\b/i.test(text)) {
    return { mapped: departmentFromName("other", "honey-pineapple-confection"), blockHealth: true };
  }
  if (/\bhoney pineapple\b/i.test(text) && HONEY_PINEAPPLE_NOT_PRODUCE.test(text) && !isHoneyPineapplePersonalCare(text)) {
    const fromName = matchRules(text);
    if (fromName && fromName.departmentId !== "produce" && fromName.departmentId !== "other") {
      return {
        mapped: departmentFromName(fromName.departmentId, "honey-pineapple-food", fromName.subcategory),
        blockHealth: true,
      };
    }
  }
  if (/\bgrape[\s-]*seed oils?\b/i.test(text) && !NON_FOOD_HOME.test(text)) {
    return { mapped: departmentFromName("pantry", "grapeseed-oil", "Condiments"), blockHealth: true };
  }
  if ((/\bfruit nectars?\b|\bnectar cocktails?\b/i.test(text)) && !NON_FOOD_HOME.test(text)) {
    return { mapped: departmentFromName("beverages", "fruit-nectar", "Juice"), blockHealth: true };
  }
  if (/\btater tots?\b/i.test(text) && !FOOD_GEAR.test(text)) {
    return { mapped: departmentFromName("frozen", "tater-tots"), blockHealth: true };
  }
  if (
    (/\bmike'?s harder\b|\bmikes harder\b/i.test(text) &&
      /\b(?:fruit punch|malt|beer|punch|lemonade|seltzer|\d+\s*\/\s*\d+\s*c)\b/i.test(text) &&
      !FOOD_GEAR.test(text) &&
      !/\b(?:koozies?|koozys?)\b/i.test(text))
  ) {
    return { mapped: departmentFromName("beverages", "malt-beverage"), blockHealth: true };
  }
  if (
    (/\b(?:fruit\s+)?crumble bars?\b/i.test(text) || /\batkins\b[^.]{0,48}\b(?:bars?|crumble)\b/i.test(text)) &&
    !FOOD_GEAR.test(text) &&
    !NON_FOOD_HOME.test(text)
  ) {
    return { mapped: departmentFromName("snacks", "snack-bar"), blockHealth: true };
  }
  if (isKetoShakeDrinkName(text)) {
    return { mapped: departmentFromName("beverages", "nutrition-drink"), blockHealth: true };
  }
  if (/\b(?:bouillon|broth cubes?|sweetener tablets?|sweet\s*'?n\s*low)\b/i.test(text)) {
    return { mapped: departmentFromName("pantry", "seasoning", "Condiments"), blockHealth: true };
  }
  if (isHydrationDrinkName(text)) {
    return { mapped: departmentFromName("beverages", "hydration-drink"), blockHealth: true };
  }
  if (isMobilityGearName(text) || isFarmEquipmentName(text) || isCoffeeHardwareName(text)) {
    return { mapped: departmentFromName("other", "non-grocery"), blockHealth: true };
  }
  if (/\bwater filters?\b/i.test(text) && !/\bcoffee filters?\b/i.test(text)) {
    return { mapped: departmentFromName("other", "water-filter"), blockHealth: true };
  }
  if (isCoffeeConsumableName(text)) {
    return { mapped: departmentFromName("beverages", "coffee-consumable", "Coffee & Tea"), blockHealth: true };
  }
  if (isTopicalCareName(text)) {
    const bucket = /\b(?:homeopath\w*|arnica\w*|\bpain\b|medicin\w*|analgesic)\b/i.test(text) ? "Health" : "Body";
    return { mapped: personalCareFromName(bucket, "topical"), blockHealth: false };
  }
  if (
    (isNutritionDrinkGearName(text) ||
      /\b(?:feeding bottles?|bottle nipples?|bottle warmers?|bottle sterilizers?)\b/i.test(text)) &&
    !isReadyToDrinkNutritionName(text)
  ) {
    return { mapped: departmentFromName("other", "feeding-gear"), blockHealth: true };
  }
  if (
    isNutritionDrinkMerchName(text) &&
    (NUTRITION_DRINK.test(text) || /\b(?:pediasure|enfagrow|ensure|glucerna)\b/i.test(text))
  ) {
    return { mapped: departmentFromName("other", "nutrition-merch"), blockHealth: true };
  }
  if (isReadyToDrinkNutritionName(text)) {
    if (/\b(?:infant|baby)\s+formula\b/i.test(text)) {
      return { mapped: departmentFromName("baby", "infant-formula", "Baby Food"), blockHealth: true };
    }
    return { mapped: departmentFromName("beverages", "nutrition-drink"), blockHealth: true };
  }
  if (NUTRITION_DRINK.test(text) && !SHAKE_NON_RTD.test(text) && !isNutritionDrinkMerchName(text)) {
    return { mapped: departmentFromName("beverages", "nutrition-drink"), blockHealth: true };
  }
  const seedFood = /\b(?:crackers?|chips?|cookies?|breads?|bars?|muffins?|oils?|pillows?|masks?)\b/i.test(text);
  if (SEED_PANTRY.test(text) && !seedFood && !(DOSAGE_FORM.test(text) && /\b(?:oils?|supplements?)\b/i.test(text))) {
    return { mapped: departmentFromName("pantry", "seeds", "Nuts & Seeds"), blockHealth: true };
  }
  const health = healthNameIntent(text);
  if (health?.intent === "health") {
    return { mapped: personalCareFromName("Health", health.label), blockHealth: false };
  }
  if (health?.intent === "body") {
    return { mapped: personalCareFromName("Body", health.label), blockHealth: false };
  }
  if (!health && isOralSupplementName(text)) {
    return { mapped: personalCareFromName("Health", "supplement"), blockHealth: false };
  }
  return { blockHealth: health?.intent === "block" };
}

function subcategoryFor(departmentId: string, text: string, explicit?: string): string | undefined {
  if (explicit?.trim()) {
    return explicit.trim();
  }
  const extras = SUBCATEGORY_RULES[departmentId] ?? [];
  const hit = extras.find((rule) => rule.test.test(text));
  return hit?.subcategory;
}

/**
 * Map retailer category labels plus the product name onto one department.
 * Category text is tried first so "Food/Dairy, Eggs & Cheese" beats a vague
 * title. The product name fills in when the retailer sent no usable category
 * (typical for Kroger search hits and the demo catalog).
 */
export function mapToDepartment(
  categories: string[] | undefined,
  name: string,
  explicit?: { departmentId?: string; subcategory?: string }
): MappedDepartment {
  const labels = (categories ?? []).map((entry) => entry.trim()).filter(Boolean);
  const other = departmentById("other") ?? DEPARTMENTS[DEPARTMENTS.length - 1];
  name = stripPromoTags(name);
  const named = nameOverride(name);
  if (named.mapped) {
    return named.mapped;
  }
  const skipHealth = named.blockHealth;
  const denial = groceryScopeDenial(labels, name);
  const apparelYieldsToFood =
    denial === "apparel" && Boolean(matchRules(name) && matchRules(name)?.departmentId !== "other");
  if (denial && !apparelYieldsToFood) {
    return {
      departmentId: other.id,
      departmentName: other.name,
      signal: "excluded",
      generalMerchandise: true,
      reason: `out-of-scope:${denial}→other`,
    };
  }
  const junk = notGroceryLabel(labels, name);
  const apparelJunkYieldsToFood =
    Boolean(junk && /^(?:apparel|clothing|shoes)$/i.test(junk) && matchRules(name) && matchRules(name)?.departmentId !== "other");
  if (junk && !apparelJunkYieldsToFood) {
    return {
      departmentId: other.id,
      departmentName: other.name,
      signal: "excluded",
      generalMerchandise: true,
      reason: `not-grocery:${junk}→other`,
    };
  }
  const gear = babyGearLabel(labels, name);
  if (gear) {
    return {
      departmentId: other.id,
      departmentName: other.name,
      signal: "excluded",
      generalMerchandise: true,
      reason: `gear:${gear}→other`,
    };
  }

  const forced = departmentById(explicit?.departmentId);
  if (forced && forced.id !== "other") {
    return {
      departmentId: forced.id,
      departmentName: forced.name,
      subcategory: subcategoryFor(
        forced.id,
        `${labels.join(" ")} ${name}`,
        explicit?.subcategory
      ),
      signal: "specific",
      reason: `explicit:${forced.id}`,
    };
  }

  const allSegments = pathSegments(labels);
  // A Halloween leaf under Dairy, Eggs & Cheese used to inherit "Eggs" and get crawled as dairy.
  const seasonalAt = allSegments.findIndex((segment) => SEASONAL_SEGMENT.test(segment.trim()));
  const segments = seasonalAt > 0 ? allSegments.slice(seasonalAt) : allSegments;
  const categoryText = seasonalAt >= 0 ? segments.join(" / ") : labels.join(" / ");
  let specificRule: Rule | undefined;
  let specificSource = "";
  let weakRule: Rule | undefined;
  let weakSource = "";
  for (let index = segments.length - 1; index >= 0; index -= 1) {
    const segment = segments[index] ?? "";
    const rule = matchRules(segment, skipHealth);
    if (!rule) {
      continue;
    }
    if (WEAK_SEGMENT.test(segment.trim())) {
      if (!weakRule) {
        weakRule = rule;
        weakSource = segment;
      }
      continue;
    }
    specificRule = rule;
    specificSource = segment;
    break;
  }
  let fromCategory = specificRule ?? weakRule;
  let categorySource = specificRule ? specificSource : weakSource;
  let signal: MappedDepartment["signal"] = specificRule ? "specific" : fromCategory ? "broad" : "none";
  if (!fromCategory) {
    fromCategory = matchRules(categoryText, skipHealth);
    categorySource = categoryText;
    if (fromCategory) {
      signal = WEAK_SEGMENT.test(categorySource.trim()) || BROAD_CATEGORY.test(categorySource.trim()) ? "broad" : "specific";
    }
  }
  const fromName = matchRules(name, skipHealth);

  let rule = fromCategory ?? fromName;
  let reasonKind: "path" | "name" | "none" = fromCategory ? "path" : "none";
  let reasonSource = categorySource;
  const householdBeatsCare =
    fromCategory?.departmentId === "personal-care" && fromName?.departmentId === "household";
  if (
    fromCategory &&
    fromName &&
    fromName.departmentId !== fromCategory.departmentId &&
    (signal === "broad" || householdBeatsCare)
  ) {
    rule = fromName;
    signal = "name";
    reasonKind = "name";
    reasonSource = name;
  } else if (!fromCategory && fromName) {
    rule = fromName;
    signal = "name";
    reasonKind = "name";
    reasonSource = name;
  }

  const departmentId = rule?.departmentId ?? "other";
  const department = departmentById(departmentId) ?? DEPARTMENTS[DEPARTMENTS.length - 1];
  const sameDepartment = fromName?.departmentId === department.id ? fromName : undefined;
  const haystack = `${categoryText} ${name}`;
  // Baby/Health is nursery gear, not the Health and Medicine aisle. A named
  // consumable (teething relief, Tylenol) can still land in personal care.
  const genericBabyHealth = /^(?:personal care|health|medicine|pharmacy|toddler medicine)$/i.test(
    specificSource.trim()
  );
  const namedHealthConsumable = fromName?.departmentId === "personal-care";
  const babyNonConsumable = !isBabyConsumable(labels, name);
  if (department.id === "baby" && babyNonConsumable) {
    return {
      departmentId: other.id,
      departmentName: other.name,
      signal: "excluded",
      generalMerchandise: true,
      reason: "baby:not diaper, wipe, formula, or baby food→other",
    };
  }
  if (
    department.id === "personal-care" &&
    inBabyDepartment(labels) &&
    babyNonConsumable &&
    genericBabyHealth &&
    !namedHealthConsumable
  ) {
    return {
      departmentId: other.id,
      departmentName: other.name,
      signal: "excluded",
      generalMerchandise: true,
      reason: "baby:not diaper, wipe, formula, or baby food→other",
    };
  }
  if (seasonalAt >= 0 && department.id === "other") {
    return {
      departmentId: other.id,
      departmentName: other.name,
      signal: "excluded",
      generalMerchandise: true,
      reason: "not-grocery:seasonal→other",
    };
  }
  return {
    departmentId: department.id,
    departmentName: department.name,
    subcategory: subcategoryFor(
      department.id,
      haystack,
      sameDepartment?.subcategory ?? rule?.subcategory ?? explicit?.subcategory
    ),
    signal,
    ...(department.id === "other" ? { generalMerchandise: true } : {}),
    reason: reasonText(reasonKind, reasonSource, department.id),
  };
}

export type HealthConsumableMoveCount = {
  examined: number;
  /** personal-care / Health via the name rule. */
  toHealth: number;
  /** personal-care / Body via the serum exception. */
  toBody: number;
  /** Not moved by this rule. Path rules and false friends stay here. */
  stayed: number;
};

/**
 * Dry-run for masters stored in Other.
 * A row counts as a move only when the name rule (or the serum exception)
 * returns personal care. Recategorize writes that department and clears
 * refreshExcluded on the product's offers. A row that stays in Other has the
 * flag set. `updated` is masters whose
 * department or subcategory changes. `clearedExclusions` is offers that
 * had the flag, which is not the same number as masters.
 * Keyword search totals are an upper bound: they include books, pet
 * medicines, pill organizers, and foods that this count leaves in place.
 */
export function countHealthConsumableMoves(
  rows: readonly { name: string; categories?: string[]; departmentId?: string }[]
): HealthConsumableMoveCount {
  let examined = 0;
  let toHealth = 0;
  let toBody = 0;
  let stayed = 0;
  for (const row of rows) {
    if ((row.departmentId ?? "other").trim().toLowerCase() !== "other") {
      continue;
    }
    examined += 1;
    const mapped = mapToDepartment(row.categories, row.name);
    if (mapped.departmentId === "personal-care" && mapped.reason?.includes("health-consumable")) {
      toHealth += 1;
    } else if (mapped.departmentId === "personal-care" && mapped.reason?.includes("skincare-serum")) {
      toBody += 1;
    } else {
      stayed += 1;
    }
  }
  return { examined, toHealth, toBody, stayed };
}

export type NameMoveCount = {
  examined: number;
  stayed: number;
  byRule: Record<string, number>;
};

/**
 * Count Other rows by the name rule that moves them.
 * `byRule` keys are the label in `name:<label>→department`.
 * Recategorize writes the new department, clears refreshExcluded when the
 * product leaves Other, and sets it when the product lands in Other.
 * `updated` counts masters whose department
 * or subcategory changes. `clearedExclusions` counts offers that had
 * the flag. Keyword totals count false friends, so they are an upper bound.
 */
export function countNameMoves(
  rows: readonly { name: string; categories?: string[]; departmentId?: string }[]
): NameMoveCount {
  const byRule: Record<string, number> = {};
  let examined = 0;
  let stayed = 0;
  for (const row of rows) {
    if ((row.departmentId ?? "other").trim().toLowerCase() !== "other") {
      continue;
    }
    examined += 1;
    const mapped = mapToDepartment(row.categories, row.name);
    const label = mapped.reason?.match(/^name:([^→ ]+)→/)?.[1];
    if (!label || mapped.departmentId === "other") {
      stayed += 1;
      continue;
    }
    byRule[label] = (byRule[label] ?? 0) + 1;
  }
  return { examined, stayed, byRule };
}
