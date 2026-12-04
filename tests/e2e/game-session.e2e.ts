import { test, expect } from "@playwright/test";

test.describe("Game Session", () => {
  test("peut démarrer une partie et avancer dans le temps", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Hotel Empire/);
  });
});