import { expect, test, type Page } from "@playwright/test";
import { KITCHEN, RESTAURANT_ENTRY } from "@/phaser/world/extensions";
import { collectErrors, newGame, passTime, playerPos, sim, ui, use, walkTo } from "./play";

/**
 * M3.6–M3.10 in the real browser: the director orders works at the office
 * computer, hires at the staff board, the night passes, the restaurant opens,
 * she walks through its door, cooks and serves; the clock stops in the
 * management panels; sounds and reduced motion can be switched off.
 */

/** A hotel that has grown a bit (level 5, money in the bank), from the real engine. */
async function richHotel(page: Page): Promise<void> {
  await page.evaluate(() => {
    const store = window.__hotelEmpire!.store;
    const s = structuredClone(store.engine.getState());
    s.money = 900_000;
    s.score = 20_000;
    store.engine.load(s);
  });
}

async function closeDayAndSleep(page: Page): Promise<void> {
  await passTime(page, 23 * 60 - (await sim(page)).minute);
  await page.waitForFunction(
    () => window.__hotelEmpire!.store.getState().overlay?.kind === "summary",
  );
  await page.getByRole("button", { name: /Passer la nuit/ }).click();
  await page.waitForFunction(() => window.__hotelEmpire!.store.getState().overlay === null);
}

test("works, hiring, the night, then the restaurant: open, walk in, cook and serve", async ({
  page,
}) => {
  const errors = await collectErrors(page);
  await newGame(page);
  await richHotel(page);

  // 1. Office computer: the clock stops while the director works there.
  await walkTo(page, { x: 464, y: 102 });
  await use(page, "static:office-computer");
  expect((await ui(page)).overlay).toMatchObject({ kind: "panel", id: "office-computer" });
  const frozen = (await sim(page)).minute;
  await page.waitForTimeout(2500);
  expect((await sim(page)).minute).toBe(frozen);

  await page.getByRole("tab", { name: /Travaux et achats/ }).click();
  const restaurantRow = page.locator("li", { hasText: "Restaurant et cuisine" }).first();
  await restaurantRow.getByRole("button", { name: "Commander" }).click();
  await expect(restaurantRow).toContainText("travaux cette nuit");
  const vendingRow = page.locator("li", { hasText: "Distributeur de boissons" }).first();
  await vendingRow.getByRole("button", { name: "Commander" }).click();
  await expect(vendingRow).toContainText("travaux cette nuit");
  await page.keyboard.press("Escape");

  // 2. Staff board: hire the first candidate (she starts tomorrow morning).
  await walkTo(page, { x: 400, y: 62 });
  await use(page, "static:staff-board");
  await page.getByRole("button", { name: "Embaucher" }).first().click();
  await expect(page.getByText(/Salaires :/)).toBeVisible();
  expect(Object.keys((await sim(page)).staff)).toHaveLength(1);
  await page.keyboard.press("Escape");

  // 3. The night: the restaurant is built, the employee arrives.
  await closeDayAndSleep(page);
  const morning = await sim(page);
  expect(morning.day).toBe(2);
  expect(morning.built).toContain("restaurant");
  expect(morning.built).toContain("vending");
  await passTime(page, 2);
  await page.waitForTimeout(800);
  const staffCount = await page.evaluate(() => {
    const scene = window.__hotelEmpire!.game.scene.getScene("HotelScene") as unknown as {
      staff: { actors: Map<string, unknown> };
    };
    return scene.staff.actors.size;
  });
  expect(staffCount).toBeGreaterThanOrEqual(1);

  // 4. Through the restaurant door: the director is in the dining room.
  await walkTo(page, { x: 528, y: 222 });
  await use(page, "static:restaurant-door");
  await page.waitForTimeout(900);
  const inside = await playerPos(page);
  expect(Math.abs(inside.x - RESTAURANT_ENTRY.x)).toBeLessThan(4);
  expect(Math.abs(inside.y - RESTAURANT_ENTRY.y)).toBeLessThan(4);

  // 5. A guest orders at a table: cook at the stove, take the dish at the pass, serve.
  await page.evaluate(() => {
    const store = window.__hotelEmpire!.store;
    const s = structuredClone(store.engine.getState());
    s.minute = 19 * 60 + 10;
    const guest = Object.values(s.guests).find((g) => g.state === "in-room");
    if (guest) {
      guest.state = "to-restaurant";
      guest.table = 0;
      guest.diningDay = s.day;
    }
    store.engine.load(s);
  });
  let guestId = await page.evaluate(
    () =>
      Object.values(window.__hotelEmpire!.store.getState().sim.guests).find(
        (g) => g.state === "to-restaurant",
      )?.id ?? null,
  );
  if (!guestId) {
    // No guest in a room this morning: seat a walk-in guest directly at the table.
    guestId = await page.evaluate(() => {
      const store = window.__hotelEmpire!.store;
      const s = structuredClone(store.engine.getState());
      const g = Object.values(s.guests)[0]!;
      g.state = "to-restaurant";
      g.table = 0;
      g.diningDay = s.day;
      store.engine.load(s);
      return g.id;
    });
  }
  await page.waitForFunction(
    (id) => window.__hotelEmpire!.store.getState().sim.guests[id]?.state === "dining",
    guestId,
    { timeout: 60_000 },
  );
  await walkTo(page, KITCHEN.stove);
  await use(page, "stove");
  await page.waitForFunction(() => window.__hotelEmpire!.store.getState().work === null, null, {
    timeout: 20_000,
  });
  await page.waitForFunction(() =>
    Object.values(window.__hotelEmpire!.store.getState().sim.orders).some(
      (o) => o.status === "ready",
    ),
  );
  await walkTo(page, KITCHEN.pass);
  await use(page, "pass");
  expect((await sim(page)).carrying?.kind).toBe("tray");
  const seat = await page.evaluate((id) => {
    const scene = window.__hotelEmpire!.game.scene.getScene("HotelScene") as unknown as {
      guests: { positions: () => Map<string, { x: number; y: number }> };
    };
    return scene.guests.positions().get(id)!;
  }, guestId);
  await walkTo(page, { x: seat.x + 14, y: seat.y + 6 });
  await use(page, `guest:${guestId}`);
  expect((await sim(page)).carrying).toBeNull();
  expect((await sim(page)).today.mealsServed).toBe(1);

  // 6. Back to the lobby through the exit.
  await page.keyboard.press("e"); // closes the guest's thank-you line
  await walkTo(page, RESTAURANT_ENTRY);
  await use(page, "exit:restaurant");
  await page.waitForTimeout(900);
  expect((await playerPos(page)).x).toBeLessThan(560);

  expect(errors).toEqual([]);
});

test("settings: sounds and reduced motion; the pause menu shows the rules notebook", async ({
  page,
}) => {
  const errors = await collectErrors(page);
  await newGame(page);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Carnet des règles" }).click();
  await expect(page.getByText(/Prix par nuit : Standard/)).toBeVisible();
  await page.getByRole("button", { name: "Retour" }).click();
  await page.getByRole("button", { name: "Paramètres" }).click();
  await page.getByRole("switch", { name: /Effets sonores/ }).click();
  await page.getByRole("switch", { name: /Réduire les animations/ }).click();
  const settings = await page.evaluate(() => window.__hotelEmpire!.store.getState().settings);
  expect(settings).toMatchObject({ sound: false, reducedMotion: true });
  expect(errors).toEqual([]);
});
