import { test, expect } from "@playwright/test";

test.describe("Réservations", () => {
  test("peut créer une réservation et voir la chambre réservée", async ({ page }) => {
    await page.goto("/");

    // Placeholder – à implémenter avec les sélecteurs réels du frontend
    await expect(page).toHaveTitle(/Hotel Empire/);
  });
});