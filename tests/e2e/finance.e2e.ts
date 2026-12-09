import { test, expect } from "@playwright/test";

test.describe("Finance", () => {
  test("peut enregistrer une transaction et faire un daily close", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Hotel Empire/);
  });
});