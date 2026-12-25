import { expect, test } from "@playwright/test";

test("features server still serves the new shell and legal pages", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Where do you shop?" })).toBeVisible();
  const privacy = await page.request.get("/privacy");
  expect(privacy.ok()).toBeTruthy();
  const terms = await page.request.get("/terms");
  expect(terms.ok()).toBeTruthy();
  const support = await page.request.get("/support");
  expect(support.ok()).toBeTruthy();
});
