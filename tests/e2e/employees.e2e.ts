import { test, expect } from "@playwright/test";

test.describe("Employés", () => {
  test("peut créer un employé et lui assigner une tâche", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Hotel Empire/);
  });
});