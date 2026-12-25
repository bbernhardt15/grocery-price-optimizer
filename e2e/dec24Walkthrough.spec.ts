import { expect, test, type Page } from "@playwright/test";
import path from "node:path";

test.use({ viewport: { width: 390, height: 844 } });

async function unlock(page: Page) {
  await page.goto("/");
  const invite = page.locator("#beta-code").first();
  if (await invite.isVisible().catch(() => false)) {
    await invite.fill("Brandon-50y4");
    await page.locator("#beta-gate-form button[type=submit]").first().click();
  }
}

async function reachStores(page: Page) {
  await page.getByRole("button", { name: "Get started" }).click();
  await page.locator("#profile-zip").pressSequentially("45103");
  await expect(page.locator("#profile-store-list input, #profile-store-list button").first()).toBeVisible();
  await page.locator("#profile-zip-done").click();
}

test("onboarding stays on stores and does not dead-scroll", async ({ page }) => {
  await unlock(page);
  await expect(page.getByRole("heading", { name: "Where do you shop?" })).toBeVisible();
  const overflow = await page.evaluate(() => {
    const stage = document.querySelector("#profile-stage");
    const dialog = document.querySelector("#profile-onboard");
    const stageOverflow = stage instanceof HTMLElement ? stage.scrollHeight - stage.clientHeight : 0;
    const dialogOverflow = dialog instanceof HTMLElement ? dialog.scrollHeight - dialog.clientHeight : 0;
    return Math.max(stageOverflow, dialogOverflow, document.documentElement.scrollHeight - window.innerHeight);
  });
  expect(overflow).toBeLessThan(8);
  await page.waitForTimeout(1200);
  await expect(page.locator("#profile-title")).toHaveText("Where do you shop?");
  await expect(page.locator("#onboarding")).toBeHidden();
});

test("empty receipt submit stays put and asks for a file or text", async ({ page }) => {
  await unlock(page);
  await reachStores(page);
  await page.locator("#profile-next").click();
  await expect(page.getByRole("heading", { name: "Teach Gitter your usual groceries" })).toBeVisible();
  await page.locator("details.receipt-paste summary").click();
  await page.locator("#profile-receipt-paste").click();
  await page.getByRole("button", { name: "Read my receipts" }).click();
  await expect(page.getByRole("heading", { name: "Teach Gitter your usual groceries" })).toBeVisible();
  await expect(page.locator("#profile-receipt-paste-hint")).toContainText(/screenshot|PDF|order text/i);
});

test("learned screen lists every parsed line", async ({ page }) => {
  await unlock(page);
  await reachStores(page);
  await page.locator("#profile-next").click();
  await page.locator("details.receipt-paste summary").click();
  const order = Array.from({ length: 12 }, (_, index) => `${index + 1}\n${index === 5 ? "Oreo Cookies" : `Grocery Item ${index + 1}`}\n$1.2${index}`).join("\n");
  await page.locator("#profile-receipt-paste").fill(`Kroger\n${order}`);
  await page.getByRole("button", { name: "Read my receipts" }).click();
  await expect(page.getByRole("heading", { name: "Here's what we learned" })).toBeVisible();
  await expect(page.locator("[data-learned-line]")).toHaveCount(12);
});

test("import photo picker reports progress or an error", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("gg-onboarding-done", "1");
    localStorage.setItem("gg-zip", "45103");
    localStorage.setItem(
      "gg-profile",
      JSON.stringify({ onboarding: { status: "done", step: "receipts", updatedAt: Date.now() }, shopStores: ["Kroger", "Walmart"] })
    );
  });
  await unlock(page);
  await page.locator("#add-items").click();
  await expect(page.getByRole("heading", { name: "Import your list" })).toBeVisible();
  await page.locator("#import-photo-input").setInputFiles(path.join(process.cwd(), "e2e/fixtures/digital-order.png"));
  await expect(page.locator("#import-status")).toContainText(/Reading|Photo import|Found|couldn't|isn't/i);
});

test("account tab shows ZIP, stores, legal, and version", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("gg-onboarding-done", "1");
    localStorage.setItem("gg-zip", "45103");
    localStorage.setItem(
      "gg-profile",
      JSON.stringify({ onboarding: { status: "done", step: "receipts", updatedAt: Date.now() }, shopStores: ["Kroger", "Walmart"] })
    );
  });
  await unlock(page);
  await page.locator('#step-bar [data-tab="account"]').click();
  await expect(page.locator("#drawer-title")).toHaveText("Account");
  await expect(page.locator("#zip")).toBeVisible();
  await expect(page.locator("#store-picker")).toBeVisible();
  await expect(page.locator("#theme-seg")).toBeVisible();
  await expect(page.locator("#theme-btn")).toHaveCount(0);
  await expect(page.locator("#settings-open")).toBeVisible();
  await expect(page.locator("#help-privacy")).toBeVisible();
  await expect(page.locator("#app-version")).toBeVisible();
});

test("ZIP gate stays in place", async ({ request }) => {
  const missing = await request.get("/api/search-catalog?query=milk");
  expect(missing.status()).toBe(400);
  const outside = await request.get("/api/search-catalog?query=milk&zip=04101");
  expect(outside.status()).toBe(422);
  expect((await outside.json()).code).toBe("not_in_service_area");
  const inside = await request.get("/api/search-catalog?query=milk&zip=45103");
  expect(inside.status()).toBe(200);
});
