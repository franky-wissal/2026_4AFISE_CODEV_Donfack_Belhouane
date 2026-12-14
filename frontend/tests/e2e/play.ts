import { expect, type Page } from "@playwright/test";

/**
 * Helpers that play like a person: the director is steered with held arrow
 * keys (never teleported) and objects are used with E once in reach.
 */
export interface Pt {
  x: number;
  y: number;
}

type Key = "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown";

export async function collectErrors(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${String(e)}`));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });
  return errors;
}

export async function newGame(page: Page): Promise<void> {
  await page.goto("/");
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => window.__hotelEmpire?.store.getState().phase === "title", null, {
    timeout: 120_000,
  });
  await page.waitForFunction(() => Boolean(window.__hotelEmpire?.route));
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => window.__hotelEmpire?.store.getState().phase === "playing");
  await page.waitForTimeout(1200); // camera pan
}

export const sim = (page: Page) => page.evaluate(() => window.__hotelEmpire!.store.getState().sim);
export const ui = (page: Page) =>
  page.evaluate(() => {
    const s = window.__hotelEmpire!.store.getState();
    return { focus: s.focus, overlay: s.overlay, work: s.work, speed: s.speed, mission: s.mission };
  });

export const playerPos = (page: Page): Promise<Pt> =>
  page.evaluate(() => {
    const p = window.__hotelEmpire!.game.scene.getScene("HotelScene") as unknown as {
      player: Pt;
    };
    return { x: p.player.x, y: p.player.y };
  });

/** Holds the arrow keys toward one point until the director stands on it. */
async function steer(page: Page, to: Pt, tolerance = 3): Promise<void> {
  const held = new Set<Key>();
  let last = await playerPos(page);
  let lastProgress = Date.now();
  try {
    for (;;) {
      const p = await playerPos(page);
      const dx = to.x - p.x;
      const dy = to.y - p.y;
      if (Math.abs(dx) <= tolerance && Math.abs(dy) <= tolerance) return;
      // Once stalled (e.g. a body edge resting on a furniture corner), also
      // correct the small offset left within the tolerance, like a player would.
      const slack = Date.now() - lastProgress > 400 ? 0.5 : tolerance;
      const want = new Set<Key>();
      if (dx < -slack) want.add("ArrowLeft");
      if (dx > slack) want.add("ArrowRight");
      if (dy < -slack) want.add("ArrowUp");
      if (dy > slack) want.add("ArrowDown");
      for (const k of held) if (!want.has(k)) (held.delete(k), await page.keyboard.up(k));
      for (const k of want) if (!held.has(k)) (held.add(k), await page.keyboard.down(k));
      if (Math.hypot(p.x - last.x, p.y - last.y) > 1) {
        last = p;
        lastProgress = Date.now();
      } else if (Date.now() - lastProgress > 1500) {
        throw new Error(
          `Bloquée en (${p.x.toFixed(0)}, ${p.y.toFixed(0)}) vers (${to.x}, ${to.y})`,
        );
      }
      await page.waitForTimeout(10);
    }
  } finally {
    for (const k of held) await page.keyboard.up(k);
  }
}

/** Walks along the route given by the map's pathfinding (with the keyboard). */
export async function walkTo(page: Page, target: Pt): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    const from = await playerPos(page);
    const route = await page.evaluate(([f, t]) => window.__hotelEmpire!.route!(f, t), [
      from,
      target,
    ] as const);
    expect(route.length, `aucun chemin vers ${target.x},${target.y}`).toBeGreaterThan(0);
    try {
      for (const point of route.slice(1)) await steer(page, point);
      return;
    } catch (error) {
      if (attempt >= 2) throw error;
    }
  }
}

/** Waits until the interaction in reach is `key`, then presses E. */
export async function use(page: Page, key: string): Promise<void> {
  await page.waitForFunction((k) => window.__hotelEmpire!.store.getState().focus === k, key, {
    timeout: 20_000,
  });
  await page.keyboard.press("e");
  await page.waitForTimeout(150);
}

/** Presses E through a dialogue until it shows choices or closes. */
export async function readDialogue(page: Page): Promise<void> {
  for (let i = 0; i < 20; i++) {
    const { overlay } = await ui(page);
    if (overlay?.kind !== "dialogue") return;
    if (overlay.index === overlay.lines.length - 1 && overlay.choices?.length) {
      await page.waitForTimeout(400); // typewriter, then the choices appear
      return;
    }
    await page.keyboard.press("e");
    await page.waitForTimeout(250);
  }
}

/** Moves the focus in a choice list (arrow keys) to the item whose text matches, then E. */
export async function chooseWith(page: Page, text: RegExp): Promise<void> {
  const button = page.getByRole("button", { name: text }).first();
  await expect(button).toBeVisible();
  for (let i = 0; i < 12; i++) {
    if (await button.evaluate((b) => b === document.activeElement)) break;
    await page.keyboard.press("ArrowDown");
  }
  await expect(button).toBeFocused();
  await page.keyboard.press("e");
  await page.waitForTimeout(200);
}

/** Lets game time pass quickly (test hook on the real engine clock). */
export async function passTime(page: Page, minutes: number): Promise<void> {
  await page.evaluate((m) => window.__hotelEmpire!.store.actions.tick(m), minutes);
}
