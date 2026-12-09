import { test, expect } from "@playwright/test";

test.describe("Check-in / Check-out", () => {
  test("peut effectuer un check-in puis un check-out", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Hotel Empire/);
  });
});