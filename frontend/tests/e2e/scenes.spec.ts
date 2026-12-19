import { expect, test, type Page } from "@playwright/test";
import { AREAS, type AreaId } from "@/phaser/world/extensions";
import { RULES } from "@/features/game/sim/rules";
import { collectErrors } from "./play";

/**
 * Issue #13 — scene flow in the real browser: BootScene draws the textures and
 * hands over to HotelScene (title screen, then play), and HotelScene moves the
 * camera between the three areas of the map. One capture per area shows every
 * zone of M3 (reception, rooms, restaurant, linen room, works, staff office).
 */
const SHOTS = "test-results/e2e/scenes";

const scenes = (page: Page) =>
  page.evaluate(() =>
    window
      .__hotelEmpire!.game.scene.getScenes(false)
      .map((s) => ({ key: s.scene.key, active: s.scene.isActive() })),
  );

test("BootScene hands over to HotelScene, which shows every area of the hotel", async ({
  page,
}) => {
  const errors = await collectErrors(page);
  await page.goto("/");
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();

  // Boot → Hotel: the title screen only appears once HotelScene has started.
  await page.waitForFunction(() => window.__hotelEmpire?.store.getState().phase === "title", null, {
    timeout: 120_000,
  });
  expect(await scenes(page)).toEqual([
    { key: "BootScene", active: false },
    { key: "HotelScene", active: true },
  ]);
  const portraits = await page.evaluate(() =>
    Object.keys(window.__hotelEmpire!.game.registry.get("portraits") as object),
  );
  expect(portraits.length).toBeGreaterThan(0);

  // Title → play: the same HotelScene keeps running.
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => window.__hotelEmpire?.store.getState().phase === "playing");
  expect(await scenes(page)).toEqual([
    { key: "BootScene", active: false },
    { key: "HotelScene", active: true },
  ]);

  // Everything of the catalogue is ordered, then built overnight (two nights:
  // the first-floor rooms need the floor), so the captures show finished areas.
  const built = await page.evaluate((ids: string[]) => {
    const { engine } = window.__hotelEmpire!.store;
    const rich = structuredClone(engine.getState());
    rich.money = 100_000_000;
    rich.score = 1_000_000;
    engine.load(rich);
    for (let night = 0; night < 2; night++) {
      for (const id of ids) engine.build(id);
      // Works end when the night passes, after the day summary.
      const evening = structuredClone(engine.getState());
      evening.phase = "summary";
      engine.load(evening);
      engine.startNextDay();
    }
    return engine.getState().built;
  }, Object.keys(RULES.build));
  expect(built).toEqual(expect.arrayContaining(["restaurant", "floor-1", "room-201", "room-206"]));
  await page.waitForTimeout(3000); // construction confetti

  // Captures show the map only: the React overlays (HUD, mission…) are hidden.
  await page.addStyleTag({ content: "main > div:nth-child(n + 3) { visibility: hidden; }" });

  // Area changes (restaurant door, elevators): the camera is bound to each area.
  for (const area of AREAS) {
    const view = await page.evaluate(
      ({ id, bounds }: { id: AreaId; bounds: { x: number; y: number; w: number; h: number } }) => {
        const scene = window.__hotelEmpire!.game.scene.getScene("HotelScene") as unknown as {
          setArea(area: string): void;
          area: string;
          cameras: {
            main: {
              width: number;
              height: number;
              setZoom(z: number): void;
              centerOn(x: number, y: number): void;
              getBounds(): { x: number; y: number; width: number; height: number };
            };
          };
        };
        scene.setArea(id);
        const cam = scene.cameras.main;
        // Whole area in view for the capture.
        cam.setZoom(Math.min(cam.width / bounds.w, cam.height / bounds.h));
        cam.centerOn(bounds.x + bounds.w / 2, bounds.y + bounds.h / 2);
        const b = cam.getBounds();
        return { area: scene.area, bounds: { x: b.x, y: b.y, w: b.width, h: b.height } };
      },
      { id: area.id, bounds: area.bounds },
    );
    expect(view).toEqual({ area: area.id, bounds: area.bounds });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${SHOTS}/area-${area.id}.png` });
  }

  expect(errors).toEqual([]);
});
