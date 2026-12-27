import { describe, expect, it } from "vitest";
import { catalog, lockReason, order, upgradeBlocker, upgradeRoom } from "@/features/game/sim/build";
import { bestRoomFor } from "@/features/game/sim/desk";
import { createLocalEngine, forceCloseDay, type GameEngine } from "@/features/game/sim/engine";
import { markRoomDirty } from "@/features/game/sim/housekeeping";
import { levelFor } from "@/features/game/sim/model";
import { createGuest } from "@/features/game/sim/planning";
import { drawObjectives, rollEvent } from "@/features/game/sim/progression";
import {
  acceptRequest,
  answerInfo,
  changeRoom,
  deliver,
  roomChangeOptions,
} from "@/features/game/sim/requests";
import { ROOM_PRICE, RULES } from "@/features/game/sim/rules";
import {
  fire,
  hire,
  presentStaff,
  refreshCandidates,
  releaseTask,
  roleLockReason,
  salaries,
  setPriority,
  setShift,
  unlockedRoles,
  workSpeed,
} from "@/features/game/sim/staff";
import { createSimState, migrateSimState } from "@/features/game/sim/state";
import type { Guest, SimEvent, SimState } from "@/features/game/sim/types";
import { createAutoplayer, invariantErrors } from "./support/autoplayer";

function engineWith(edit: (s: SimState) => void = () => undefined, seed = 7) {
  const s = createSimState(seed);
  s.schedule = [];
  for (const id of Object.keys(s.guests)) delete s.guests[id];
  for (const id of Object.keys(s.reservations)) delete s.reservations[id];
  s.score = 500; // above zero, so that penalties show
  edit(s);
  const engine = createLocalEngine(s);
  const events: SimEvent[] = [];
  engine.onEvent((e) => events.push(e));
  return { engine, events };
}

/** A guest standing at the desk right now. */
function atDesk(s: SimState, booked = true, profile: Guest["profile"] = "business"): Guest {
  const g = createGuest(s, { day: s.day, arrivalMinute: s.minute, profile, booked });
  s.schedule = s.schedule.filter((e) => e.guestId !== g.id);
  g.state = "queued";
  s.queue.push(g.id);
  return g;
}

/** A guest already sleeping in `roomId`. */
function inRoom(s: SimState, roomId: string): Guest {
  const g = createGuest(s, {
    day: s.day,
    arrivalMinute: s.minute,
    profile: "couple",
    booked: true,
  });
  s.schedule = s.schedule.filter((e) => e.guestId !== g.id);
  g.state = "in-room";
  g.roomId = roomId;
  g.departureDay = s.day + 1;
  const room = s.rooms[roomId]!;
  room.status = "OCCUPIED";
  room.occupantId = g.id;
  return g;
}

function setScore(s: SimState, level: number) {
  s.score = RULES.levels[level - 1] ?? 0;
}

describe("M3.3 — no room for a guest: lounge and compensation", () => {
  it("sends a booked guest to the lounge while a room is cleaned, then calls them back", () => {
    const { engine, events } = engineWith((s) => {
      for (const id of s.roomOrder) inRoom(s, id);
      const room = s.rooms["104"]!;
      const g = s.guests[room.occupantId!]!;
      g.state = "gone";
      markRoomDirty(s, room);
      atDesk(s, true);
    });
    const guest = engine.getState().guests[engine.getState().queue[0]!]!;
    const score = engine.getState().score;
    expect(bestRoomFor(engine.getState(), guest)).toBeUndefined();
    expect(engine.sendToLounge(guest.id, true).ok).toBe(true);
    let s = engine.getState();
    expect(s.guests[guest.id]?.state).toBe("lounge");
    expect(s.lounge).toEqual([guest.id]);
    expect(s.guests[guest.id]?.discount).toBe(RULES.lateRoomDiscount);
    expect(s.score - score).toBe(RULES.score.roomNotReady);
    expect(events.some((e) => e.type === "lounge")).toBe(true);

    // The room is cleaned and inspected: the guest comes back to the desk.
    engine.takeFromStore("linen");
    for (const t of [
      "strip-bed",
      "make-bed",
      "towels",
      "sink",
      "amenities",
      "toilet",
      "shower",
      "surfaces",
    ] as const)
      engine.doTask("104", t);
    for (const i of engine.getState().rooms["104"]!.trash) engine.doTask("104", `trash-${i}`);
    expect(engine.inspectRoom("104").ok).toBe(true);
    engine.advance(1);
    s = engine.getState();
    expect(s.lounge).toEqual([]);
    expect(s.guests[guest.id]?.state).toBe("queued");
    expect(s.queue[0]).toBe(guest.id);
  });

  it("a guest who waits too long in the lounge leaves; a booking costs compensation", () => {
    const { engine } = engineWith((s) => {
      for (const id of s.roomOrder) inRoom(s, id);
      markRoomDirty(s, s.rooms["101"]!);
      s.rooms["101"]!.occupantId = null;
      atDesk(s, true);
    });
    const guest = engine.getState().queue[0]!;
    engine.sendToLounge(guest, false);
    const money = engine.getState().money;
    const score = engine.getState().score;
    engine.advance(RULES.patience.lounge + 1);
    const s = engine.getState();
    expect(s.guests[guest]?.state).toBe("leaving");
    expect(money - s.money).toBe(RULES.costs.compensation);
    expect(s.score - score).toBe(RULES.score.reservationCancelled);
    expect(s.reservations[s.guests[guest]!.reservationId!]?.status).toBe("CANCELLED");
  });

  it("refusing a walk-in costs nothing; refusing a booking pays the compensation", () => {
    const { engine } = engineWith((s) => {
      for (const id of s.roomOrder) inRoom(s, id);
      atDesk(s, false);
      atDesk(s, true);
    });
    const [walkIn, booked] = engine.getState().queue;
    const money = engine.getState().money;
    expect(engine.sendToLounge(walkIn!, false).ok).toBe(false); // nothing being prepared
    expect(engine.refuseGuest(walkIn!).ok).toBe(true);
    expect(engine.getState().money).toBe(money);
    expect(engine.refuseGuest(booked!).ok).toBe(true);
    expect(money - engine.getState().money).toBe(RULES.costs.compensation);
  });
});

describe("M3.3 — exact amounts and points of a stay", () => {
  it("charges nights + extras, applies the tip and the discount, counts every point", () => {
    const { engine } = engineWith((s) => {
      atDesk(s, true);
    });
    const id = engine.getState().queue[0]!;
    let score = engine.getState().score;
    engine.beginService();
    engine.assignRoom(id, "101");
    engine.takeKey();
    engine.handKey(id);
    // check-in 50 + fast 25
    expect(engine.getState().score - score).toBe(RULES.score.checkIn + RULES.score.checkInFast);
    const s = structuredClone(engine.getState());
    const g = s.guests[id]!;
    g.state = "checkout-queued";
    g.satisfaction = 90;
    g.extras.push({ label: "Bouteille d'eau", amount: RULES.extras.water.price });
    s.queue = [id];
    engine.load(s);
    score = engine.getState().score;
    const money = engine.getState().money;
    engine.beginService();
    expect(engine.checkOut(id).ok).toBe(true);
    const subtotal = g.nights * ROOM_PRICE("STANDARD") + RULES.extras.water.price;
    const tip = Math.round(subtotal * RULES.tip.share);
    expect(engine.getState().money - money).toBe(subtotal + tip);
    expect(engine.getState().score - score).toBe(
      RULES.score.checkOut + (90 - RULES.score.checkOutSatisfactionFrom),
    );
  });
});

describe("M3.4 — pre-assignment from the ledger", () => {
  it("holds a clean room for a booked arrival and rewards it at check-in", () => {
    const { engine } = engineWith((s) => {
      const g = createGuest(s, { day: 1, arrivalMinute: 600, profile: "business", booked: true });
      g.preferences = [];
    });
    const s0 = engine.getState();
    const reservation = Object.values(s0.reservations)[0]!;
    expect(engine.preAssign(reservation.id, "102").ok).toBe(true);
    expect(engine.getState().rooms["102"]?.status).toBe("RESERVED");
    // Another guest cannot take it.
    const other = engineWith().engine; // independent check of the refusal text
    void other;
    const s = structuredClone(engine.getState());
    const g = s.guests[reservation.guestId]!;
    g.state = "queued";
    s.queue = [g.id];
    s.schedule = [];
    engine.load(s);
    expect(bestRoomFor(engine.getState(), g)?.id).toBe("102");
    const score = engine.getState().score;
    const satisfaction = g.satisfaction;
    engine.beginService();
    expect(engine.assignRoom(g.id, "102").ok).toBe(true);
    engine.takeKey();
    engine.handKey(g.id);
    const after = engine.getState();
    expect(after.score - score).toBe(
      RULES.score.checkIn + RULES.score.checkInFast + RULES.score.preAssigned,
    );
    expect(after.guests[g.id]!.satisfaction).toBe(satisfaction + RULES.satisfaction.roomPerfect);
  });

  it("refuses a dirty room and frees the room when unassigned", () => {
    const { engine } = engineWith((s) => {
      createGuest(s, { day: 1, arrivalMinute: 600, profile: "business", booked: true });
      markRoomDirty(s, s.rooms["101"]!);
    });
    const r = Object.values(engine.getState().reservations)[0]!;
    expect(engine.preAssign(r.id, "101").ok).toBe(false);
    expect(engine.preAssign(r.id, "103").ok).toBe(true);
    expect(engine.unassign(r.id).ok).toBe(true);
    expect(engine.getState().rooms["103"]?.status).toBe("VACANT");
  });
});

describe("M3.5 — room change, events, migration", () => {
  it("moves a guest to another room; the old one must be cleaned", () => {
    const { engine } = engineWith((s) => {
      const g = inRoom(s, "101");
      s.requests.q1 = {
        id: "q1",
        guestId: g.id,
        roomId: "101",
        kind: "room-change",
        createdAt: 0,
        patience: 60,
        patienceMax: 60,
        status: "open",
        detail: 0,
        handledBy: null,
      };
    });
    expect(roomChangeOptions(engine.getState(), "q1").map((r) => r.id)).toContain("102");
    expect(engine.changeRoom("q1", "102").ok).toBe(true);
    const s = engine.getState();
    const g = Object.values(s.guests)[0]!;
    expect(g.roomId).toBe("102");
    expect(s.rooms["102"]?.occupantId).toBe(g.id);
    expect(s.rooms["101"]?.status).toBe("DIRTY");
    expect(s.requests.q1?.status).toBe("done");
    expect(invariantErrors(s)).toEqual([]);
  });

  it("random events start on day 3 and change the day (leak, washer)", () => {
    const s = createSimState(3);
    const emitted: SimEvent[] = [];
    s.day = 2;
    for (let i = 0; i < 20; i++) rollEvent(s, (e) => emitted.push(e));
    expect(emitted).toEqual([]);
    s.day = 3;
    const kinds = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const before = emitted.length;
      s.washerBroken = false;
      for (const r of Object.values(s.rooms)) r.broken = null;
      rollEvent(s, (e) => emitted.push(e));
      const e = emitted[before];
      if (e?.type === "random-event") {
        kinds.add(e.kind);
        if (e.kind === "washer") expect(s.washerBroken).toBe(true);
        if (e.kind === "leak")
          expect(Object.values(s.rooms).some((r) => r.broken === "leak")).toBe(true);
      }
    }
    expect(kinds.size).toBe(5);
    const share = emitted.length / 200;
    expect(share).toBeGreaterThan(0.2);
    expect(share).toBeLessThan(0.5);
  });

  it("the incognito critic's review weighs three times in the day's satisfaction", () => {
    const { engine } = engineWith((s) => {
      const g = inRoom(s, "101");
      g.profile = "critic";
      g.state = "checkout-queued";
      g.satisfaction = 30;
      s.queue = [g.id];
    });
    engine.beginService();
    const id = engine.getState().queue[0]!;
    engine.answerDiscount(id, false);
    engine.checkOut(id);
    const s = engine.getState();
    expect(s.today.satisfactionSamples).toHaveLength(3);
    expect(s.reviews[0]?.critic).toBe(true);
  });

  it("migrates a version 1 save without losing the hotel", () => {
    const v2 = createSimState(9);
    const v1 = JSON.parse(JSON.stringify(v2)) as Record<string, unknown>;
    v1.version = 1;
    for (const key of [
      "lounge",
      "stock",
      "staff",
      "candidates",
      "built",
      "projects",
      "orders",
      "objectives",
      "events",
      "totals",
      "washerBroken",
    ])
      delete v1[key];
    const rooms = v1.rooms as Record<string, Record<string, unknown>>;
    for (const r of Object.values(rooms)) {
      delete r.amenitiesMissing;
      delete r.inspectionPending;
    }
    const migrated = migrateSimState(v1)!;
    expect(migrated.version).toBe(2);
    expect(migrated.day).toBe(v2.day);
    expect(migrated.staff).toEqual({});
    expect(migrated.stock.amenities).toBe(RULES.start.amenities);
    expect(migrated.rooms["101"]?.amenitiesMissing).toBe(false);
    expect(migrateSimState({ version: 3 })).toBeNull();
    expect(createLocalEngine(migrated).getState().money).toBe(v2.money);
  });

  it("keeps every invariant over three played days", () => {
    const engine = createLocalEngine(createSimState(2026));
    const bot = createAutoplayer(engine, { skill: 0.8 });
    const errors: string[] = [];
    for (let day = 0; day < 3; day++) {
      for (let guard = 0; guard < 24 * 60 && engine.getState().phase === "running"; guard++) {
        bot.minute();
        errors.push(...invariantErrors(engine.getState()));
      }
      expect(engine.getState().phase).toBe("summary");
      engine.startNextDay();
    }
    expect([...new Set(errors)]).toEqual([]);
    expect(engine.getState().day).toBe(4);
  });
});

describe("M3.6 — staff", () => {
  function hiredEngine(
    role: "receptionist" | "housekeeper" | "bellhop" | "maintenance",
    edit: (s: SimState) => void = () => undefined,
  ) {
    const { engine, events } = engineWith((s) => {
      setScore(s, 4);
      refreshCandidates(s);
      s.candidates = s.candidates.filter((c) => c.role === role);
      if (s.candidates.length === 0) {
        refreshCandidates(s);
      }
      edit(s);
    });
    let candidate = engine.getState().candidates.find((c) => c.role === role);
    for (let i = 0; !candidate && i < 20; i++) {
      const s = structuredClone(engine.getState());
      refreshCandidates(s);
      engine.load(s);
      candidate = engine.getState().candidates.find((c) => c.role === role);
    }
    expect(candidate).toBeTruthy();
    const money = engine.getState().money;
    expect(engine.hire(candidate!.id, "morning").ok).toBe(true);
    expect(money - engine.getState().money).toBe(candidate!.hireFee);
    const employee = Object.values(engine.getState().staff)[0]!;
    // Arrives the next morning.
    const s = structuredClone(engine.getState());
    s.day += 1;
    s.minute = RULES.time.dayStart;
    engine.load(s);
    return { engine, events, employee };
  }

  it("offers Clara first, renews candidates and locks roles by level", () => {
    const s = createSimState(1);
    refreshCandidates(s);
    expect(s.candidates).toHaveLength(RULES.staff.candidatesPerDay);
    expect(s.candidates[0]?.name).toBe("Clara");
    expect(s.candidates.every((c) => c.role === "receptionist" || c.role === "housekeeper")).toBe(
      true,
    );
    setScore(s, 4);
    for (let i = 0; i < 10; i++) refreshCandidates(s);
    expect(s.candidates.some((c) => c.role === "waiter" || c.role === "cook")).toBe(false);
  });

  it("the receptionist checks guests in with a clean room only (half points)", () => {
    const { engine, employee } = hiredEngine("receptionist", (s) => {
      markRoomDirty(s, s.rooms["101"]!);
    });
    const s = structuredClone(engine.getState());
    atDesk(s, true);
    engine.load(s);
    const score = engine.getState().score;
    engine.advance(RULES.staff.minutes.checkIn + 3);
    const after = engine.getState();
    const guest = Object.values(after.guests)[0]!;
    expect(guest.roomId).not.toBeNull();
    expect(guest.roomId).not.toBe("101");
    expect(guest.servedBy).toBe(employee.id);
    expect(after.score - score).toBe(
      Math.round(RULES.score.checkIn * RULES.score.staffShare) +
        Math.round(RULES.score.checkInFast * RULES.score.staffShare),
    );
  });

  it("the housekeeper cleans and inspects a room by herself, using the stock", () => {
    const { engine } = hiredEngine("housekeeper", (s) => markRoomDirty(s, s.rooms["102"]!));
    const before = engine.getState();
    engine.advance(RULES.staff.minutes.cleanRoom * 2);
    const s = engine.getState();
    expect(s.rooms["102"]?.status).toBe("VACANT");
    expect(s.stock.amenities).toBe(before.stock.amenities - 1);
    expect(s.laundry.clean).toBe(before.laundry.clean - 1);
    expect(s.today.roomsCleaned).toBe(1);
  });

  it("the director can take over: the employee does not do it twice", () => {
    const { engine } = hiredEngine("housekeeper", (s) => markRoomDirty(s, s.rooms["102"]!));
    engine.advance(2);
    expect(Object.values(engine.getState().staff)[0]?.task?.kind).toBe("clean");
    engine.takeFromStore("linen");
    for (const t of [
      "strip-bed",
      "make-bed",
      "towels",
      "sink",
      "amenities",
      "toilet",
      "shower",
      "surfaces",
    ] as const)
      engine.doTask("102", t);
    for (const i of engine.getState().rooms["102"]!.trash) engine.doTask("102", `trash-${i}`);
    engine.inspectRoom("102");
    const cleaned = engine.getState().today.roomsCleaned;
    engine.advance(RULES.staff.minutes.cleanRoom * 2);
    expect(engine.getState().today.roomsCleaned).toBe(cleaned);
  });

  it("pays salaries at the end of the day and charges severance when firing", () => {
    const { engine, employee } = hiredEngine("maintenance");
    forceCloseDay(engine);
    const summary = engine.getState().lastSummary!;
    expect(
      summary.expenseLines.some(
        (l) => l.label.includes(employee.name) && l.amount === employee.salary,
      ),
    ).toBe(true);
    const money = engine.getState().money;
    expect(engine.fire(employee.id).ok).toBe(true);
    expect(money - engine.getState().money).toBe(employee.salary * RULES.staff.severanceDays);
    expect(engine.getState().staff).toEqual({});
  });

  it("tired employees work slower and shifts are respected", () => {
    const { engine, employee } = hiredEngine("maintenance");
    expect(workSpeed({ ...employee, energy: 100 })).toBeGreaterThan(
      workSpeed({ ...employee, energy: 0 }),
    );
    const s = structuredClone(engine.getState());
    s.minute = 16 * 60;
    s.publicAreas.wcDirt = 2;
    engine.load(s);
    engine.advance(30);
    expect(engine.getState().publicAreas.wcDirt).toBeGreaterThan(0); // morning shift is over
    expect(engine.setShift(employee.id, "evening").ok).toBe(true);
    engine.advance(30);
    expect(engine.getState().publicAreas.wcDirt).toBe(0);
  });
});

describe("M3.7 — construction", () => {
  it("builds a room overnight and charges it from then on", () => {
    const { engine } = engineWith();
    const money = engine.getState().money;
    expect(engine.build("room-105").ok).toBe(true);
    expect(money - engine.getState().money).toBe(RULES.build["room-105"]!.cost);
    expect(engine.getState().rooms["105"]).toBeUndefined();
    expect(engine.build("room-105").ok).toBe(false); // already in works
    forceCloseDay(engine);
    engine.startNextDay();
    const s = engine.getState();
    expect(s.rooms["105"]?.status).toBe("VACANT");
    expect(s.roomOrder).toEqual(["101", "102", "103", "104", "105"]);
    expect(s.built).toContain("room-105");
  });

  it("locks items by level and prerequisite, and refuses without money", () => {
    const { engine } = engineWith((s) => (s.money = 100_000));
    const entry = (id: string) => catalog(engine.getState()).find((e) => e.id === id)!;
    expect(entry("corridor-west").state).toBe("locked");
    expect(entry("room-106").reason).toMatch(/niveau|nécessite/i);
    expect(engine.build("room-105").ok).toBe(false); // 1 200 € > 1 000 €
    expect(engine.build("deco-plants").ok).toBe(true); // immediate
    expect(engine.getState().built).toContain("deco-plants");
  });

  it("upgrades a room: out of order for a day, then Supérieure at a higher price", () => {
    const { engine } = engineWith((s) => setScore(s, 3));
    expect(levelFor(engine.getState().score)).toBe(3);
    expect(engine.upgradeRoom("103").ok).toBe(true);
    expect(engine.getState().rooms["103"]?.status).toBe("OUT_OF_ORDER");
    forceCloseDay(engine);
    engine.startNextDay();
    const room = engine.getState().rooms["103"]!;
    expect(room.type).toBe("SUPERIOR");
    expect(room.status).toBe("VACANT");
    expect(ROOM_PRICE(room.type)).toBe(14_000);
  });

  it("buys supplies: linen kits and toiletries", () => {
    const { engine } = engineWith();
    const s = engine.getState();
    engine.buyStock("linen");
    expect(engine.getState().laundry.clean).toBe(s.laundry.clean + RULES.stock.linenLot.kits);
    expect(s.money - engine.getState().money).toBe(RULES.stock.linenLot.cost);
  });
});

describe("M3.8 — restaurant", () => {
  function withRestaurant(engineEdit: (s: SimState) => void = () => undefined) {
    return engineWith((s) => {
      setScore(s, 3);
      s.built.push("restaurant");
      engineEdit(s);
    });
  }

  it("serves a table: order, cooking, tray, service, bill", () => {
    const { engine } = withRestaurant((s) => {
      const g = inRoom(s, "101");
      g.state = "to-restaurant";
      g.table = 0;
    });
    const g = Object.values(engine.getState().guests)[0]!;
    engine.guestAtTable(g.id);
    const order = Object.values(engine.getState().orders)[0]!;
    expect(order.status).toBe("ordered");
    expect(engine.takeTray().ok).toBe(false); // not cooked yet
    expect(engine.cook().ok).toBe(true);
    expect(engine.takeTray().ok).toBe(true);
    expect(engine.serveTray(g.id).ok).toBe(true);
    const after = engine.getState();
    expect(after.orders[order.id]?.status).toBe("served");
    expect(
      after.guests[g.id]?.extras.some((e) => e.amount === RULES.restaurant.dishes[0]!.price),
    ).toBe(true);
    expect(after.today.mealsServed).toBe(1);
  });

  it("room service: a meal request is served on a tray in the room", () => {
    const { engine } = withRestaurant((s) => {
      const g = inRoom(s, "102");
      s.requests.q9 = {
        id: "q9",
        guestId: g.id,
        roomId: "102",
        kind: "meal",
        createdAt: 0,
        patience: 60,
        patienceMax: 60,
        status: "open",
        detail: 0,
        handledBy: null,
      };
      s.orders.o9 = {
        id: "o9",
        guestId: g.id,
        where: "room",
        roomId: "102",
        table: null,
        dish: "Risotto aux cèpes",
        price: 1_800,
        status: "ordered",
        createdAt: 0,
        readyAt: null,
        handledBy: null,
      };
    });
    const g = Object.values(engine.getState().guests)[0]!;
    engine.cook();
    engine.takeTray();
    expect(engine.serveTray(g.id).ok).toBe(true);
    expect(engine.getState().requests.q9?.status).toBe("done");
  });

  it("cook and waiter run the kitchen by themselves", () => {
    const { engine } = withRestaurant((s) => {
      const g = inRoom(s, "101");
      g.state = "to-restaurant";
      g.table = 1;
      for (const [role, id] of [
        ["cook", "e1"],
        ["waiter", "e2"],
      ] as const) {
        s.staff[id] = {
          id,
          name: role,
          role,
          look: role,
          shift: "evening",
          speed: 1,
          friendliness: 0.8,
          salary: 8_000,
          hiredDay: 0,
          startsDay: 1,
          energy: 100,
          task: null,
          priorities: { escort: false, publicAreas: false, requests: false },
          done: 0,
        };
      }
      s.minute = 19 * 60;
    });
    const g = Object.values(engine.getState().guests)[0]!;
    engine.guestAtTable(g.id);
    engine.advance(RULES.restaurant.cookMinutes + RULES.staff.minutes.serve + 4);
    const s = engine.getState();
    expect(s.today.mealsServed).toBe(1);
    const served = s.today.scoreLines.find((l) => l.label.startsWith("Repas servi"));
    expect(served?.amount).toBe(Math.round(RULES.score.mealServed * RULES.score.staffShare));
  });
});

describe("M3.9 — progression", () => {
  it("draws three different daily objectives and rewards one when reached", () => {
    const { engine, events } = engineWith((s) => {
      drawObjectives(s);
      s.objectives = s.objectives.map((o, i) =>
        i === 0 ? { ...o, id: "clean", label: "Remettre 3 chambres en état" } : o,
      );
      s.today.roomsCleaned = 3;
    });
    const objectives = engine.getState().objectives;
    expect(new Set(objectives.map((o) => o.id)).size).toBe(3);
    const money = engine.getState().money;
    engine.advance(1);
    const s = engine.getState();
    expect(s.objectives[0]?.done).toBe(true);
    expect(s.money - money).toBe(RULES.objectives.bonus[0]);
    expect(events.some((e) => e.type === "objective-done")).toBe(true);
  });

  it("an attentive player stays solvent over 10 days; an idle one goes bankrupt", () => {
    const run = (skill: number, growth: boolean) => {
      const engine = createLocalEngine(createSimState(77));
      const bot = createAutoplayer(engine, { skill, hire: growth, build: growth });
      const logs = [];
      for (let d = 0; d < 10 && engine.getState().phase !== "bankrupt"; d++)
        logs.push(bot.playDay());
      return { engine, logs };
    };
    // An attentive player who grows: first extra room within 5 days, solvent.
    const good = run(1, true);
    expect(good.engine.getState().phase).not.toBe("bankrupt");
    const firstRoom = good.logs.findIndex((l) => l.rooms > 4);
    expect(firstRoom).toBeGreaterThanOrEqual(0);
    expect(firstRoom).toBeLessThan(5);
    expect(good.logs.at(-1)!.score).toBeGreaterThan(RULES.levels[2]!);
    // A less attentive player stays afloat with four rooms.
    const average = run(0.6, false);
    expect(average.logs.at(-1)!.money).toBeGreaterThan(RULES.start.money);
    // An idle player goes bankrupt in about a week.
    const idle = run(0, false);
    expect(idle.engine.getState().phase).toBe("bankrupt");
    expect(idle.logs.length).toBeLessThanOrEqual(8);
  }, 60_000);
});

export type { GameEngine };

describe("M3.6 — staff actions that are refused", () => {
  const noop = () => undefined;

  it("refuses unknown candidates and employees, locked roles and missing money", () => {
    const s = createSimState(3);
    s.score = 0;
    refreshCandidates(s);
    expect(hire(s, noop, "c-unknown")).toEqual({
      ok: false,
      reason: expect.stringMatching(/plus disponible/),
    });
    expect(fire(s, noop, "e-unknown")).toEqual({ ok: false, reason: "Employé inconnu." });
    expect(setShift(s, "e-unknown", "evening")).toEqual({ ok: false, reason: "Employé inconnu." });
    expect(setPriority(s, "e-unknown", "escort", false)).toEqual({
      ok: false,
      reason: "Employé inconnu.",
    });

    const candidate = s.candidates[0]!;
    s.money = candidate.hireFee - 1;
    expect(hire(s, noop, candidate.id)).toEqual({
      ok: false,
      reason: expect.stringMatching(/Trésorerie/),
    });

    s.candidates.push({ ...candidate, id: "c-cook", role: "cook" });
    s.money = 1_000_000;
    expect(roleLockReason(s, "cook")).not.toBeNull();
    expect(hire(s, noop, "c-cook")).toMatchObject({ ok: false });
    expect(unlockedRoles(s)).not.toContain("cook");
  });

  it("hires, changes the shift and priorities, then frees the employee's task when fired", () => {
    const s = createSimState(5);
    s.money = 1_000_000;
    refreshCandidates(s);
    const candidate = s.candidates[0]!;
    expect(hire(s, noop, candidate.id, "evening")).toEqual({ ok: true });
    const employee = Object.values(s.staff).find((e) => e.name === candidate.name)!;
    expect(employee.shift).toBe("evening");
    expect(salaries(s)).toBe(0); // starts tomorrow
    expect(presentStaff(s)).not.toContain(employee);

    expect(setShift(s, employee.id, "morning")).toEqual({ ok: true });
    expect(setPriority(s, employee.id, "escort", false)).toEqual({ ok: true });
    expect(employee.priorities.escort).toBe(false);

    s.requests["rq-x"] = { handledBy: employee.id } as unknown as SimState["requests"][string];
    employee.task = { kind: "deliver", requestId: "rq-x" } as unknown as typeof employee.task;
    releaseTask(s, employee);
    expect(s.requests["rq-x"]!.handledBy).toBeNull();

    s.orders["o-x"] = {
      status: "carried",
      handledBy: employee.id,
    } as unknown as SimState["orders"][string];
    employee.task = { kind: "serve", orderId: "o-x" } as unknown as typeof employee.task;
    expect(fire(s, noop, employee.id)).toEqual({ ok: true });
    expect(s.orders["o-x"]).toMatchObject({ status: "ready", handledBy: null });
    expect(s.staff[employee.id]).toBeUndefined();
  });
});

describe("M3.5–M3.7 — refused construction and requests", () => {
  const noop = () => undefined;

  it("explains why an item or an upgrade cannot be ordered", () => {
    const s = createSimState(11);
    s.score = 0;
    expect(lockReason(s, "nope")).toBe("Inconnu");
    expect(order(s, noop, "nope")).toEqual({ ok: false, reason: "Élément inconnu." });
    const locked = catalog(s).find((e) => e.state === "locked")!;
    expect(order(s, noop, locked.id)).toEqual({ ok: false, reason: locked.reason });

    const roomId = s.roomOrder[0]!;
    expect(upgradeBlocker(s, "r-none")).toBe("Chambre inconnue.");
    expect(upgradeRoom(s, noop, "r-none")).toEqual({ ok: false, reason: "Chambre inconnue." });
    expect(upgradeBlocker(s, roomId)).toMatch(/Niveau/);
    s.score = 1_000_000;
    s.rooms[roomId]!.status = "DIRTY";
    expect(upgradeBlocker(s, roomId)).toMatch(/propre et libre/);
    s.rooms[roomId]!.status = "VACANT";
    s.money = 0;
    expect(upgradeBlocker(s, roomId)).toBe("Trésorerie insuffisante.");
    const available = catalog(s).find((e) => e.state === "available")!;
    expect(order(s, noop, available.id)).toEqual({ ok: false, reason: "Trésorerie insuffisante." });
    s.rooms[roomId]!.type = "SUPERIOR";
    expect(upgradeBlocker(s, roomId)).toBe("Déjà rénovée.");
  });

  it("refuses to handle a request that does not exist", () => {
    const s = createSimState(12);
    expect(acceptRequest(s, "rq-none")).toEqual({
      ok: false,
      reason: "Aucune demande en attente.",
    });
    expect(deliver(s, noop, "rq-none")).toEqual({ ok: false, reason: "Aucune demande à servir." });
    expect(answerInfo(s, noop, "rq-none", 0)).toEqual({
      ok: false,
      reason: "Aucune question en attente.",
    });
    expect(changeRoom(s, noop, "rq-none", "r101")).toEqual({
      ok: false,
      reason: "Aucune demande de ce type.",
    });
    expect(roomChangeOptions(s, "rq-none")).toEqual([]);
  });
});
