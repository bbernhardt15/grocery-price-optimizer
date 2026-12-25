import { expect, test, type Page } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });

const plan = {
  total: 5.19,
  partial: false,
  pendingStores: [],
  pricingByStore: [
    { storeName: "Kroger", check: "ok" },
    { storeName: "Walmart", check: "ok" },
  ],
  stores: [
    {
      storeName: "Kroger",
      subtotal: 5.19,
      items: [
        { lineId: "milk", name: "Milk", title: "Milk", department: "Dairy & Eggs", price: 3, quantity: 1, itemTotal: 3, storeName: "Kroger" },
        { lineId: "apples", name: "Apples", title: "Apples", department: "Produce", price: 2.19, quantity: 1, itemTotal: 2.19, storeName: "Kroger" },
      ],
    },
  ],
};

async function unlock(page: Page, theme: "light" | "dark") {
  await page.route("**/api/optimize-list", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(plan) });
  });
  await page.addInitScript((choice) => {
    localStorage.setItem("gg-onboarding-done", "1");
    localStorage.setItem("gg-zip", "45103");
    localStorage.setItem("gg-theme", choice);
    localStorage.setItem(
      "gg-list",
      JSON.stringify([
        { id: "milk", itemId: "milk", name: "Milk", quantity: 1 },
        { id: "apples", itemId: "apples", name: "Apples", quantity: 1 },
      ])
    );
    localStorage.setItem(
      "gg-profile",
      JSON.stringify({ onboarding: { status: "done" }, shopStores: ["Kroger", "Walmart"] })
    );
  }, theme);
  await page.goto("/");
  const invite = page.locator("#beta-code").first();
  if (await invite.isVisible().catch(() => false)) {
    await invite.fill("Brandon-50y4");
    await page.locator("#beta-gate-form button[type=submit]").first().click();
    await expect(page.locator("#beta-gate")).toBeHidden();
  }
}

for (const theme of ["light", "dark"] as const) {
  test(`loyalty estimate and before-tax labels stay honest in ${theme} mode`, async ({ page }) => {
    await unlock(page, theme);
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await page.locator('[data-flow="plan"]').click();
    await expect(page.locator("[data-store='Kroger']")).toBeVisible();
    await expect(page.locator(".estimate-note")).toContainText("before tax");
    await expect(page.locator("[data-store='Kroger'] .review-store-meta")).toContainText("before tax");
    await expect(page.locator("[data-store='Kroger'] .review-store-meta strong")).toHaveText("$5.19");
    await expect(page.locator("[data-order-min-note='vary']")).toContainText("Order minimums and fees vary by store");
    await expect(page.locator("[data-your-estimate]")).toHaveCount(0);
    await expect(page.locator("[data-loyalty-estimate]")).not.toHaveAttribute("open", "");
    await expect(page.locator("[data-order-minimum]")).not.toHaveAttribute("open", "");

    await page.locator("[data-loyalty-estimate] summary").click();
    await page.locator("#loyalty-trip").fill("3.25");
    await page.locator("#loyalty-trip").blur();
    await expect(page.locator("[data-loyalty-estimate]")).toHaveAttribute("open", "");
    await page.locator("#loyalty-fuel").fill("10");
    await page.locator("#loyalty-fuel").blur();
    await expect(page.locator("[data-your-estimate]")).toContainText("Your estimate");
    await expect(page.locator("[data-your-estimate]")).toContainText("$3.25");
    await expect(page.locator("[data-your-estimate]")).toContainText("10¢ per gallon");
    await expect(page.locator("[data-your-estimate]")).toContainText("not store data");
    await expect(page.locator("[data-store='Kroger'] .review-store-meta strong")).toHaveText("$5.19");
    await expect(page.locator("#bar-total")).toContainText("before tax");
    await expect(page.locator("#bar-total")).not.toContainText("$1.94");

    await page.locator("[data-order-minimum] summary").click();
    await page.locator("[data-order-min-store='Kroger']").fill("35");
    await page.locator("[data-order-min-store='Kroger']").blur();
    await expect(page.locator("[data-order-min-warn='Kroger']")).toContainText("under your $35.00");
    await expect(page.locator("[data-order-min-warn='Kroger']")).toContainText("before tax");
    await expect(page.locator("[data-store='Kroger'] .review-store-meta strong")).toHaveText("$5.19");

    await page.locator('#step-bar [data-tab="account"]').click();
    await expect(page.locator("#app-version")).toContainText("v113");
    await expect(page.locator("#app-version")).toHaveText(/v113 · [0-9a-f]{7}/i);
  });
}
