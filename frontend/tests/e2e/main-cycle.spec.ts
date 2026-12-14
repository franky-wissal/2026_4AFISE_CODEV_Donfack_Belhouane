import { expect, test } from "@playwright/test";
import { DESK_SERVE, KEY_RACK_POINT, playerSpawn } from "@/phaser/world/hotelMap";
import { ROOM_LAYOUTS, WING_POINTS } from "@/phaser/world/westWing";
import {
  chooseWith,
  collectErrors,
  newGame,
  passTime,
  playerPos,
  readDialogue,
  sim,
  ui,
  use,
  walkTo,
} from "./play";

const LEDGER = { x: 336, y: 212 };

test("the director moves with the keyboard and walls stop her", async ({ page }) => {
  const errors = await collectErrors(page);
  await newGame(page);
  const start = await playerPos(page);
  expect(start).toEqual(playerSpawn);

  // ZQSD / WASD / arrows: left with Q (AZERTY), right with D.
  await page.keyboard.down("q");
  await page.waitForTimeout(500);
  await page.keyboard.up("q");
  const left = await playerPos(page);
  expect(left.x).toBeLessThan(start.x - 20);
  await page.keyboard.down("d");
  await page.waitForTimeout(500);
  await page.keyboard.up("d");
  expect((await playerPos(page)).x).toBeGreaterThan(left.x + 20);

  // Up into the reception counter: she stops in front of it.
  await page.keyboard.down("ArrowUp");
  await page.waitForTimeout(3500);
  await page.keyboard.up("ArrowUp");
  const blocked = await playerPos(page);
  expect(blocked.y).toBeLessThan(start.y - 100);
  expect(blocked.y).toBeGreaterThan(236); // the counter front

  expect(errors).toEqual([]);
});

test("a whole stay: guest arrives alone, check-in, escort, request, night, check-out, cleaning", async ({
  page,
}) => {
  const errors = await collectErrors(page);
  await newGame(page);

  const initial = await sim(page);
  expect(initial).toMatchObject({ day: 1, money: 150_000, stars: 2 });
  expect(initial.minute).toBeGreaterThanOrEqual(420); // 07:00, and the clock already runs
  expect(initial.minute).toBeLessThan(425);
  for (const id of ["101", "102", "103", "104"]) expect(initial.rooms[id]?.status).toBe("VACANT");

  // 1. The ledger (first objective).
  await walkTo(page, LEDGER);
  await use(page, "static:ledger");
  expect((await ui(page)).overlay).toEqual({ kind: "panel", id: "ledger" });
  await page.keyboard.press("Escape");
  expect((await ui(page)).mission.completed).toContain("open-ledger");

  // 2. The first guest comes in by himself and queues at the counter (×4 speed).
  await page.keyboard.press("t");
  await page.keyboard.press("t");
  expect((await ui(page)).speed).toBe(4);
  await walkTo(page, DESK_SERVE);
  await page.waitForFunction(
    () => window.__hotelEmpire!.store.getState().sim.queue.length > 0,
    null,
    {
      timeout: 60_000,
    },
  );
  await expect(page.getByTestId("hud-duties")).toContainText("comptoir");

  // 3. Welcome, room choice in the desk panel.
  await use(page, "desk");
  await readDialogue(page);
  const desk = (await ui(page)).overlay;
  expect(desk?.kind).toBe("desk");
  const guestId = desk?.kind === "desk" ? desk.guestId : "";
  await chooseWith(page, /Chambre 101/);
  expect((await sim(page)).rooms["101"]?.status).toBe("RESERVED");

  // 4. The key from the rack, handed over the counter.
  await walkTo(page, KEY_RACK_POINT);
  await use(page, "key-rack");
  expect((await sim(page)).carrying).toEqual({ kind: "key", roomId: "101" });
  await walkTo(page, DESK_SERVE);
  await use(page, "desk");
  expect((await sim(page)).rooms["101"]?.status).toBe("OCCUPIED");
  await readDialogue(page);
  await chooseWith(page, /accompagne/);
  expect((await sim(page)).guests[guestId]?.state).toBe("following");

  // 5. Escort to room 101: the guest walks behind her through the hall and the corridor.
  const room = ROOM_LAYOUTS.find((r) => r.roomId === "101")!;
  await walkTo(page, room.door);
  await walkTo(page, room.rest[0]!);
  await page.waitForFunction(
    (id) => window.__hotelEmpire!.store.getState().sim.guests[id]?.state === "in-room",
    guestId,
    { timeout: 60_000 },
  );
  expect((await ui(page)).mission.completed).toContain("first-escort");
  await page.screenshot({ path: "test-results/e2e/escort-room-101.png" });

  // 6. Evening: the guest asks for something; she serves it.
  await page.keyboard.press("t"); // back to ×1 to keep control
  await walkTo(page, room.door);
  const before = await sim(page);
  await passTime(page, Math.max(0, 18 * 60 + 5 - before.minute));
  await page.waitForFunction(
    () =>
      Object.values(window.__hotelEmpire!.store.getState().sim.requests).some(
        (r) => r.status === "open",
      ),
    null,
    { timeout: 30_000 },
  );
  const request = Object.values((await sim(page)).requests).find((r) => r.status === "open")!;
  expect(request.guestId).toBe(guestId);
  const guestAt = async () =>
    page.evaluate((id) => {
      const scene = window.__hotelEmpire!.game.scene.getScene("HotelScene") as unknown as {
        guests: { positions(): Map<string, { x: number; y: number }> };
      };
      return scene.guests.positions().get(id)!;
    }, guestId);
  const near = async () => {
    const g = await guestAt();
    await walkTo(page, { x: g.x, y: g.y + 12 });
  };
  await near();
  await use(page, `guest:${guestId}`);
  await readDialogue(page);
  await chooseWith(page, /tout de suite|immédiatement|désolée|.+/);
  await readDialogue(page);
  if ((await ui(page)).overlay) await page.keyboard.press("Escape");
  if (["towels", "pillow"].includes(request.kind)) {
    await walkTo(page, WING_POINTS.linenShelf);
    await use(page, "linen-shelf");
    await readDialogue(page);
    await chooseWith(page, request.kind === "towels" ? /serviettes propres/ : /oreiller/);
    await near();
    await use(page, `guest:${guestId}`);
  } else if (request.kind === "water") {
    await walkTo(page, WING_POINTS.fridge);
    await use(page, "fridge");
    await near();
    await use(page, `guest:${guestId}`);
  }
  await page.waitForFunction(
    (id) => window.__hotelEmpire!.store.getState().sim.requests[id]?.status === "done",
    request.id,
  );
  await readDialogue(page);
  if ((await ui(page)).overlay) await page.keyboard.press("Escape");

  // 7. 23:00: the summary of the day, then the next morning.
  await passTime(page, 23 * 60 - (await sim(page)).minute);
  await expect(page.getByRole("heading", { name: "BILAN DU JOUR 1" })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await sim(page)).day).toBe(2);

  // 8. Day 2: serve the counter in order (new arrivals too) until our guest checks out.
  await walkTo(page, DESK_SERVE);
  let paid = false;
  for (let turn = 0; turn < 8 && !paid; turn++) {
    await page.keyboard.press("t");
    await page.keyboard.press("t"); // ×4 while waiting
    await page.waitForFunction(
      () => window.__hotelEmpire!.store.getState().sim.queue.length > 0,
      null,
      {
        timeout: 120_000,
      },
    );
    while ((await ui(page)).speed !== 1) await page.keyboard.press("t");
    const front = (await sim(page)).queue[0]!;
    if (front === guestId) {
      const money = (await sim(page)).money;
      await use(page, "desk");
      await readDialogue(page);
      if ((await ui(page)).overlay?.kind === "dialogue") await chooseWith(page, /Refuser poliment/);
      await expect(page.getByRole("dialog", { name: /Facture de/ })).toBeVisible();
      await chooseWith(page, /Encaisser/);
      expect((await sim(page)).money).toBeGreaterThan(money);
      paid = true;
    } else {
      // Another guest: check-in in a free room, then directions only.
      await use(page, "desk");
      await readDialogue(page);
      expect((await ui(page)).overlay?.kind).toBe("desk");
      await page.keyboard.press("e"); // first clean room (focused)
      const roomId = (await sim(page)).pendingKey?.roomId;
      expect(roomId).toBeTruthy();
      await walkTo(page, KEY_RACK_POINT);
      await use(page, "key-rack");
      await walkTo(page, DESK_SERVE);
      await use(page, "desk");
      expect((await sim(page)).rooms[roomId!]?.status).toBe("OCCUPIED");
      await readDialogue(page);
      await chooseWith(page, /couloir/);
    }
  }
  expect(paid).toBe(true);
  expect((await sim(page)).rooms["101"]?.status).toBe("DIRTY");

  // 9. Cleaning: clean linen, then every dirty spot of the room, one by one.
  await walkTo(page, WING_POINTS.linenShelf);
  await use(page, "linen-shelf");
  await readDialogue(page);
  await chooseWith(page, /kit de linge/);
  expect((await sim(page)).carrying?.kind).toBe("linen");

  // Interruption: the sink is started, Escape halfway, she leaves the room and comes back.
  const tasksBefore = async () =>
    page.evaluate(() => {
      const r = window.__hotelEmpire!.store.getState().sim.rooms["101"]!;
      return { status: r.status, sink: r.dirty.sink, toilet: r.dirty.toilet, bed: r.bed };
    });
  await walkTo(page, room.fixtures.toilet.point);
  await use(page, "fixture:101:toilet");
  await page.waitForFunction(() => window.__hotelEmpire!.store.getState().work === null, null, {
    timeout: 20_000,
  });
  expect((await tasksBefore()).toilet).toBe(false); // one task really done
  await walkTo(page, room.fixtures.sink.point);
  await use(page, "fixture:101:sink");
  expect((await ui(page)).work?.key).toBe("fixture:101:sink");
  await page.waitForTimeout(300);
  await page.keyboard.press("Escape");
  expect((await ui(page)).work).toBeNull();
  const interrupted = await tasksBefore();
  expect(interrupted).toMatchObject({ status: "CLEANING", sink: true, toilet: false });
  await walkTo(page, room.door); // out in the corridor
  await expect.poll(async () => (await tasksBefore()).status).toBe("CLEANING");
  expect(await tasksBefore()).toEqual(interrupted); // nothing lost, nothing done by itself

  for (let round = 0; round < 3; round++) {
    for (const [fixture, f] of Object.entries(room.fixtures)) {
      const key = `fixture:101:${fixture}`;
      const todo = await page.evaluate(
        (k) => window.__hotelEmpire!.store.getState().sim.rooms["101"]?.status !== "VACANT" && k,
        key,
      );
      if (!todo) break;
      await walkTo(page, f.point);
      const inReach = await page
        .waitForFunction((k) => window.__hotelEmpire!.store.getState().focus === k, key, {
          timeout: 1500,
        })
        .then(() => true)
        .catch(() => false);
      if (!inReach) continue; // nothing to do on this spot
      await page.keyboard.press("e");
      await page.waitForFunction(() => window.__hotelEmpire!.store.getState().work === null, null, {
        timeout: 20_000,
      });
      if ((await ui(page)).overlay) await page.keyboard.press("Escape");
    }
  }
  // Every task done: the room waits for the director's inspection at its door.
  const pending = await sim(page);
  if (pending.rooms["101"]?.status !== "VACANT") {
    expect(pending.rooms["101"]).toMatchObject({ status: "CLEANING", inspectionPending: true });
    await walkTo(page, room.door);
    await use(page, "door:101");
    await page.waitForFunction(() => window.__hotelEmpire!.store.getState().work === null, null, {
      timeout: 20_000,
    });
  }
  expect((await sim(page)).rooms["101"]?.status).toBe("VACANT");
  await page.screenshot({ path: "test-results/e2e/room-101-clean.png" });

  expect(errors).toEqual([]);
});
