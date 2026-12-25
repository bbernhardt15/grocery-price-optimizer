import { expect, test, type Page } from "@playwright/test";

function watch(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (/favicon|sentry|ResizeObserver|Failed to load resource/i.test(text)) return;
    errors.push(text);
  });
  return {
    assertClean() {
      expect(errors, errors.join("\n")).toEqual([]);
    },
  };
}

async function onboard(page: Page, zip = "45103") {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Where do you shop?" })).toBeVisible();
  await page.getByLabel("ZIP code").fill(zip);
  await expect(page.locator("[data-banner-status]")).toContainText(/Kroger|Ralphs/);
  await page.getByRole("button", { name: "Start shopping" }).click();
  await expect(page.locator("[data-screen=shop]")).toBeVisible();
}

test("cold launch is a one-screen ZIP onboarding with no product images", async ({ page }) => {
  const net = watch(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Where do you shop?" })).toBeVisible();
  await expect(page.getByText("Teach Gitter your usual groceries")).toHaveCount(0);
  await expect(page.getByText("Hey. What are we picking up this week?")).toHaveCount(0);
  const overflow = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  expect(overflow).toBeLessThanOrEqual(2);
  net.assertClean();
});

test("shop, list, compare, and account work as real tabs", async ({ page }) => {
  const net = watch(page);
  await onboard(page);
  await expect(page.locator("[data-product-row]").first()).toBeVisible();
  await expect(page.locator("img[src*='kroger.com'], img[src*='placeholder'], img[src*='walmart']")).toHaveCount(0);
  const produceLoaded = page.waitForResponse(
    (response) => response.url().includes("/api/catalog/browse") && response.url().includes("department=produce") && response.ok()
  );
  await page.getByRole("button", { name: "Produce" }).click();
  await produceLoaded;
  await expect(page.getByRole("button", { name: "Produce" })).toHaveAttribute("aria-pressed", "true");
  const shopItem = page.locator("[data-shop-rows] [data-product-row]").first();
  await expect(shopItem).toBeVisible();
  const shopItemName = (await shopItem.locator(".row-name").innerText()).trim();
  await shopItem.getByRole("button", { name: /^Add / }).click();
  await page.locator(".tabbar").getByRole("button", { name: /List/ }).click();
  const list = page.locator("[data-screen=list]");
  await expect(list).toBeVisible();
  await expect(list.getByRole("heading", { name: shopItemName, exact: true })).toBeVisible();
  await list.getByLabel("Quick add an item").fill("Rolled oats");
  await list.getByRole("button", { name: "Add", exact: true }).click();
  await expect(list.getByRole("heading", { name: "Rolled oats", exact: true })).toBeVisible();
  await list.getByLabel("Quick add an item").fill("Bananas");
  await list.getByRole("button", { name: "Add", exact: true }).click();
  await expect(list.getByText("Produce")).toBeVisible();
  await expect(list.getByRole("heading", { name: "Bananas", exact: true })).toBeVisible();

  await page.locator(".tabbar").getByRole("button", { name: "Compare" }).click();
  await expect(page.locator("[data-screen=compare]")).toBeVisible();
  await expect(page.getByText("Prices are estimates, before tax.")).toBeVisible();
  await expect(page.getByText(/Kroger|Walmart|Ralphs/).first()).toBeVisible();

  await page.locator(".tabbar").getByRole("button", { name: "Account" }).click();
  await expect(page.locator("#app-version")).toBeVisible();
  await expect(page.locator("#app-version")).toHaveText(/v115 · [0-9a-f]{7}/i);
  await expect(page.getByText("Free during beta")).toBeVisible();
  await expect(page.getByRole("button", { name: "5", exact: true })).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-resolved", "dark");
  await page.getByRole("button", { name: "Start a new trip" }).click();
  await page.getByRole("button", { name: "Clear trip" }).click();
  await expect(page.locator("[data-screen=account]")).toBeVisible();
  net.assertClean();
});
