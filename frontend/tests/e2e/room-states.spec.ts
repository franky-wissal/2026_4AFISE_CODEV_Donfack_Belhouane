import { expect, test, type Page } from "@playwright/test";
import { KEY_RACK } from "@/phaser/world/hotelMap";
import { ROOM_LAYOUTS } from "@/phaser/world/westWing";
import { collectErrors, newGame } from "./play";

/**
 * Visual check of the room states in the rendered game: the status light of
 * each door plaque and the status mark of each hook of the key rack are read
 * back from the real Phaser canvas (pixels), for every room status.
 * Expected colours = STATUS_TINT in phaser/actors/RoomVisuals.ts.
 */
const TINT = {
  VACANT: 0x5fbf6a,
  RESERVED: 0xd6ab52,
  OCCUPIED: 0xc43c3c,
  DIRTY: 0xb07a2e,
  CLEANING: 0x4f7fc4,
} as const;
type Status = keyof typeof TINT;
const KEY_GOLD = 0xf3d98d;
const SHOTS = "test-results/e2e/room-states";

/** Puts the rooms in the given states (only their status, through the engine state). */
async function setStatuses(page: Page, statuses: Record<string, Status>) {
  await page.evaluate((st) => {
    const { store } = window.__hotelEmpire!;
    const s = structuredClone(store.engine.getState());
    for (const [id, status] of Object.entries(st)) {
      const room = s.rooms[id]!;
      room.status = status;
      if (status === "DIRTY" || status === "CLEANING") {
        room.bed = status === "DIRTY" ? "messy" : "stripped";
        room.towelsClean = false;
        room.dirty = { sink: true, toilet: true, shower: true, surfaces: status === "DIRTY" };
      }
    }
    store.engine.load(s);
  }, statuses);
  await page.waitForTimeout(150);
}

/** Colour of the rendered pixel at a world point (camera centred on `look`). */
async function pixels(
  page: Page,
  look: { x: number; y: number },
  points: { x: number; y: number }[],
) {
  return page.evaluate(
    async ([center, pts]) => {
      const game = window.__hotelEmpire!.game;
      const scene = game.scene.getScene("HotelScene");
      const cam = scene.cameras.main;
      cam.stopFollow();
      cam.centerOn(center.x, center.y);
      await new Promise((r) => setTimeout(r, 250));
      const view = cam.worldView;
      const read = (p: { x: number; y: number }) =>
        new Promise<number>((resolve) => {
          const sx = Math.floor((p.x - view.x) * cam.zoom + cam.x);
          const sy = Math.floor((p.y - view.y) * cam.zoom + cam.y);
          game.renderer.snapshotPixel(sx, sy, (c) => {
            const color = c as Phaser.Display.Color;
            resolve((color.red << 16) | (color.green << 8) | color.blue);
          });
        });
      const out: number[] = [];
      for (const p of pts) out.push(await read(p));
      const screen = {
        x: (center.x - view.x) * cam.zoom + cam.x,
        y: (center.y - view.y) * cam.zoom + cam.y,
      };
      return { colors: out, screen };
    },
    [look, points] as const,
  );
}

const close = (actual: number, expected: number) => {
  const d = (shift: number) => Math.abs(((actual >> shift) & 255) - ((expected >> shift) & 255));
  return d(16) <= 12 && d(8) <= 12 && d(0) <= 12;
};
const hex = (n: number) => `#${n.toString(16).padStart(6, "0")}`;

/** 200×120 capture centred on a screen point (kept inside the 1280×720 viewport). */
const around = (p: { x: number; y: number }) => ({
  x: Math.min(1080, Math.max(0, Math.round(p.x) - 100)),
  y: Math.min(600, Math.max(0, Math.round(p.y) - 60)),
  width: 200,
  height: 120,
});

async function checkAll(page: Page, statuses: Record<string, Status>, label: string) {
  await setStatuses(page, statuses);
  let rackScreen = { x: 640, y: 360 };
  for (const [i, id] of ["101", "102", "103", "104"].entries()) {
    const status = statuses[id]!;
    const room = ROOM_LAYOUTS.find((r) => r.roomId === id)!;
    // Plaque light: 4×4 square at (plaque.x + 12, plaque.y - 5).
    const light = { x: room.plaque.x + 12 - 0.5, y: room.plaque.y - 5 - 0.5 };
    const shot = await pixels(page, room.plaque, [light]);
    const [plaque] = shot.colors;
    expect(close(plaque!, TINT[status]), `plaque ${id} ${status}: ${hex(plaque!)}`).toBe(true);
    await page.screenshot({
      path: `${SHOTS}/${label}-plaque-${id}-${status}.png`,
      clip: around(shot.screen),
    });

    // Key rack hook i: status mark (3×2) and the key itself.
    const hookX = KEY_RACK.x - 7 + i * 4;
    const hookY = KEY_RACK.y - 11;
    const rack = await pixels(page, KEY_RACK, [
      { x: hookX + 1.5, y: hookY + 8.5 },
      { x: hookX + 1.5, y: hookY + 2.5 },
    ]);
    const [mark, key] = rack.colors;
    rackScreen = rack.screen;
    expect(close(mark!, TINT[status]), `crochet ${id} ${status}: ${hex(mark!)}`).toBe(true);
    // The key hangs on the rack unless the room is occupied.
    expect(close(key!, KEY_GOLD), `clé ${id} ${status}: ${hex(key!)}`).toBe(status !== "OCCUPIED");
  }
  await page.screenshot({ path: `${SHOTS}/${label}-key-rack.png`, clip: around(rackScreen) });
}

test("door plaques and key rack show the real status of every room", async ({ page }) => {
  const errors = await collectErrors(page);
  await newGame(page);
  // Plain colours: the day/night overlay is switched off (setting of the pause menu).
  await page.evaluate(() =>
    window.__hotelEmpire!.store.actions.updateSettings({ lighting: false }),
  );

  await checkAll(page, { "101": "VACANT", "102": "VACANT", "103": "VACANT", "104": "VACANT" }, "a");
  await checkAll(
    page,
    { "101": "OCCUPIED", "102": "DIRTY", "103": "CLEANING", "104": "RESERVED" },
    "b",
  );
  await checkAll(
    page,
    { "101": "DIRTY", "102": "CLEANING", "103": "RESERVED", "104": "OCCUPIED" },
    "c",
  );
  await checkAll(
    page,
    { "101": "VACANT", "102": "OCCUPIED", "103": "VACANT", "104": "DIRTY" },
    "d",
  );

  expect(errors).toEqual([]);
});
