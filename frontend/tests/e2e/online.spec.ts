import { expect, test, type Page } from "@playwright/test";
import { DESK_SERVE } from "@/phaser/world/hotelMap";
import { chooseWith, collectErrors, passTime, readDialogue, sim, use, walkTo } from "./play";

/**
 * Online game against the real backend and its database (docs/api-contracts.md
 * §4.16–4.18). Needs the backend on port 3001; skipped when it is not running.
 */
const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api";

const phase = (page: Page) => page.evaluate(() => window.__hotelEmpire?.store.getState().phase);
const ready = async (page: Page) => {
  await page.waitForFunction(() => window.__hotelEmpire?.store.getState().phase === "title", null, {
    timeout: 120_000,
  });
  await page.waitForFunction(() => Boolean(window.__hotelEmpire?.route));
};
const saved = (page: Page) =>
  page.evaluate(async () => {
    window.__hotelEmpire!.store.actions.saveNow();
    for (;;) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      if (window.__hotelEmpire!.store.getState().sync === "saved") return;
    }
  });

test("compte, partie enregistrée par le serveur, reprise et second appareil", async ({
  page,
  browser,
  request,
}) => {
  const alive = await request.get(`${API}/hotels`).then(
    (r) => r.ok(),
    () => false,
  );
  test.skip(!alive, "backend non démarré");
  const errors = await collectErrors(page);
  const username = `e2e-${Date.now().toString(36)}`;

  await page.goto("/");
  await ready(page);
  await page.getByRole("button", { name: "Se connecter pour jouer en ligne" }).click();
  await page.getByRole("button", { name: "Créer un compte" }).click();
  await page.getByLabel("Pseudo").fill(username);
  await page.getByLabel("Mot de passe").pressSequentially("motdepasse e2e");
  await page.keyboard.press("Enter");
  await expect(page.getByText(`Connecté : ${username}`)).toBeVisible();
  expect(await phase(page)).toBe("title");

  await page.getByRole("button", { name: "JOUER" }).click();
  await page.waitForFunction(() => window.__hotelEmpire?.store.getState().phase === "playing");
  await expect(page.getByText(/Partie en ligne/)).toBeVisible();
  await page.waitForTimeout(1200); // camera pan

  // Welcomes the first guest, really walking to the desk.
  await page.keyboard.press("t");
  await page.keyboard.press("t");
  await walkTo(page, DESK_SERVE);
  await page.waitForFunction(
    () => window.__hotelEmpire!.store.getState().sim.queue.length > 0,
    null,
    { timeout: 60_000 },
  );
  await use(page, "desk");
  await readDialogue(page);
  await chooseWith(page, /Chambre 101/);
  expect((await sim(page)).rooms["101"]?.status).toBe("RESERVED");
  await passTime(page, 5);
  await page.keyboard.press("Escape"); // pause: the clock stops while we compare
  await saved(page);

  // The database has the same hotel as the screen.
  const hotelId = await page.evaluate(() => window.__hotelEmpire!.store.serverHotelId());
  const before = await sim(page);
  const rooms = (await (await request.get(`${API}/rooms?hotelId=${hotelId}`)).json()) as {
    number: string;
    status: string;
  }[];
  expect(rooms).toHaveLength(before.roomOrder.length);
  for (const room of rooms) expect(room.status).toBe(before.rooms[room.number]!.status);
  const hotel = (await (await request.get(`${API}/hotels/${hotelId}`)).json()) as {
    budget: number;
  };
  expect(hotel.budget).toBe(before.money);

  // Reload: still signed in, the game comes back from the server.
  await page.reload();
  await ready(page);
  await expect(page.getByText(`Connecté : ${username}`)).toBeVisible();
  await page.getByRole("button", { name: "CONTINUER" }).click();
  await page.waitForFunction(() => window.__hotelEmpire?.store.getState().phase === "playing");
  const after = await sim(page);
  expect(after.day).toBe(before.day);
  expect(after.minute).toBeGreaterThanOrEqual(before.minute);
  expect(after.rooms["101"]?.status).toBe("RESERVED");
  await page.screenshot({ path: "test-results/online-game.png" });

  // A second device takes over: the first one is told by Socket.IO and stops.
  await expect
    .poll(() => page.evaluate(() => window.__hotelEmpire!.store.getState().server))
    .toBe("online");
  const context = await browser.newContext();
  const second = await context.newPage();
  await second.goto("/");
  await ready(second);
  await second.getByRole("button", { name: "Se connecter pour jouer en ligne" }).click();
  await second.getByLabel("Pseudo").fill(username);
  await second.getByLabel("Mot de passe").fill("motdepasse e2e");
  await second.keyboard.press("Enter");
  await second.getByRole("button", { name: "CONTINUER" }).click();
  await second.waitForFunction(() => window.__hotelEmpire?.store.getState().phase === "playing");
  await expect.poll(() => phase(page), { timeout: 20_000 }).toBe("title");
  expect(await phase(second)).toBe("playing");
  await context.close();

  // 404 of GET /game-saves/current (no game yet) and 409 (second device) are expected answers.
  expect(errors.filter((e) => !/status of 40[49]/.test(e))).toEqual([]);
});
