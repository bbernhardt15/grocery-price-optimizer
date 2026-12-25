const RULES: Array<{ test: RegExp; departmentId: string; departmentName: string }> = [
  { test: /\b(?:bananas?|apples?|avocados?|grapes?|berr(?:y|ies)|cilantro|lettuce|spinach|onions?|potatoes?|tomatoes?|carrots?|broccoli)\b/i, departmentId: "produce", departmentName: "Produce" },
  { test: /\b(?:milk|eggs?|butter|cheese|yogurt|yoghurt|cream)\b/i, departmentId: "dairy-eggs", departmentName: "Dairy & Eggs" },
  { test: /\b(?:chicken|beef|steak|pork|turkey|salmon|shrimp|bacon|sausage)\b/i, departmentId: "meat-seafood", departmentName: "Meat & Seafood" },
  { test: /\b(?:bread|buns?|bagels?|tortillas?|biscuits?|rolls?)\b/i, departmentId: "bakery", departmentName: "Bakery" },
  { test: /\b(?:rice|pasta|flour|sugar|oil|sauce|beans?|soup|cereal|oats?)\b/i, departmentId: "pantry", departmentName: "Pantry" },
  { test: /\b(?:chips?|cookies?|crackers?|pretzels?)\b/i, departmentId: "snacks", departmentName: "Snacks" },
  { test: /\b(?:water|juice|soda|coffee|tea)\b/i, departmentId: "beverages", departmentName: "Beverages" },
  { test: /\b(?:frozen|ice cream|pizza)\b/i, departmentId: "frozen", departmentName: "Frozen" },
];

export function aisleForName(name: string): { departmentId: string; departmentName: string } {
  const text = name.trim();
  for (const rule of RULES) {
    if (rule.test.test(text)) {
      return { departmentId: rule.departmentId, departmentName: rule.departmentName };
    }
  }
  return { departmentId: "other", departmentName: "Other" };
}
