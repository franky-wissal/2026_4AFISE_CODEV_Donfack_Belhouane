import { describe, expect, it } from "vitest";
import { roundHalf } from "@/features/game/sim/day";
import { assignableRooms, invoiceFor } from "@/features/game/sim/desk";
import { createLocalEngine, forceCloseDay, type GameEngine } from "@/features/game/sim/engine";
import { remainingTasks } from "@/features/game/sim/housekeeping";
import { levelFor } from "@/features/game/sim/model";
import { createGuest } from "@/features/game/sim/planning";
import { activeRequests } from "@/features/game/sim/requests";
import { ROOM_PRICE, RULES } from "@/features/game/sim/rules";
import { createSimState } from "@/features/game/sim/state";
import type { Guest, GuestProfile, SimEvent } from "@/features/game/sim/types";

function setup(seed = 42) {
  const engine = createLocalEngine(createSimState(seed));
  const events: SimEvent[] = [];
  engine.onEvent((e) => events.push(e));
  return { engine, events };
}

/** Advances minute by minute until `predicate` holds (fails after `max`). */
function until(engine: GameEngine, predicate: () => boolean, max = 3000) {
  for (let i = 0; i < max; i++) {
    if (predicate()) return;
    engine.advance(1);
  }
  throw new Error("condition never met");
}

const guests = (engine: GameEngine) => Object.values(engine.getState().guests);
const firstArriving = (engine: GameEngine) =>
  guests(engine).find((g) => g.state === "arriving") as Guest;

describe("simulation — new game", () => {
  it("starts on day 1 at 07:00 with 1 500 €, 2 stars and four clean free rooms", () => {
    const s = createSimState(1);
    expect(s.day).toBe(1);
    expect(s.minute).toBe(7 * 60);
    expect(s.money).toBe(150_000);
    expect(s.stars).toBe(2);
    expect(s.roomOrder).toEqual(["101", "102", "103", "104"]);
    for (const room of Object.values(s.rooms)) {
      expect(room.status).toBe("VACANT");
      expect(remainingTasks(room)).toEqual([]);
    }
    // Arrivals are planned automatically (never summoned by a button).
    expect(s.schedule.length).toBeGreaterThanOrEqual(2);
    expect(Object.values(s.reservations).length).toBeGreaterThanOrEqual(1);
  });

  it("is deterministic for a given seed", () => {
    expect(createSimState(7)).toEqual(createSimState(7));
  });
});

/**
 * Real stay in room 101 up to the payment at check-out (day 2), through the
 * same engine intents as the game. Returns the engine right after the check-out.
 */
function stayAndCheckOut(seed = 42) {
  const ctx = setup(seed);
  const { engine } = ctx;
  until(engine, () => guests(engine).some((g) => g.state === "arriving"));
  const guest = firstArriving(engine);
  engine.guestAtDesk(guest.id);
  expect(engine.assignRoom(guest.id, "101").ok).toBe(true);
  expect(engine.takeKey().ok).toBe(true);
  expect(engine.handKey(guest.id).ok).toBe(true);
  engine.sendToRoom(guest.id, false);
  engine.guestInRoom(guest.id);
  until(engine, () => engine.getState().phase === "summary");
  engine.startNextDay();
  until(engine, () => engine.getState().guests[guest.id]?.state === "to-checkout");
  engine.guestAtDesk(guest.id);
  expect(engine.checkOut(guest.id).ok).toBe(true);
  return { ...ctx, guest };
}

/** The next guest who comes in reaches the counter (any room is asked for). */
function nextGuestAtDesk(engine: GameEngine, except: string): Guest {
  until(engine, () => guests(engine).some((g) => g.state === "arriving" && g.id !== except));
  const g = guests(engine).find((x) => x.state === "arriving" && x.id !== except) as Guest;
  engine.guestAtDesk(g.id);
  return engine.getState().guests[g.id] as Guest;
}

describe("simulation — length of stay", () => {
  it("keeps stays short but varied: one night, couples sometimes two, never more", () => {
    const s = createSimState(7);
    const profiles: GuestProfile[] = ["business", "couple", "tourist", "regular", "demanding"];
    const seen = new Map<GuestProfile, Set<number>>();
    for (let i = 0; i < 400; i++) {
      const profile = profiles[i % profiles.length]!;
      const g = createGuest(s, { day: 1, arrivalMinute: 9 * 60, profile, booked: i % 2 === 0 });
      expect(g.nights).toBeGreaterThanOrEqual(1);
      expect(g.nights).toBeLessThanOrEqual(RULES.demand.maxNights);
      expect(g.departureDay).toBe(1 + g.nights);
      expect(g.wakeMinute).toBeGreaterThanOrEqual(RULES.time.wakeFrom);
      expect(g.wakeMinute).toBeLessThanOrEqual(RULES.time.wakeTo);
      if (!seen.has(profile)) seen.set(profile, new Set());
      seen.get(profile)!.add(g.nights);
    }
    expect(RULES.demand.maxNights).toBe(2);
    expect([...seen.get("couple")!].sort()).toEqual([1, 2]);
    for (const p of ["business", "tourist", "regular", "demanding"] as const) {
      expect([...seen.get(p)!]).toEqual([1]);
    }
  });
});

describe("simulation — the room after a real check-out", () => {
  it("cannot be given to anyone right after the payment (DIRTY)", () => {
    const { engine, guest } = stayAndCheckOut();
    expect(engine.getState().rooms["101"]?.status).toBe("DIRTY");
    const next = nextGuestAtDesk(engine, guest.id);
    expect(engine.getState().rooms["101"]?.status).toBe("DIRTY"); // never cleans itself
    expect(assignableRooms(engine.getState(), next).map((r) => r.id)).not.toContain("101");
    const refused = engine.assignRoom(next.id, "101");
    expect(refused.ok).toBe(false);
    expect(refused.ok ? "" : refused.reason).toMatch(/sale/i);
    expect(engine.getState().rooms["101"]?.reservedFor).toBeNull();
    expect(engine.getState().guests[next.id]?.state).toBe("queued");
    // Another clean room is still accepted.
    expect(engine.assignRoom(next.id, "102").ok).toBe(true);
  });

  it("stays unavailable while the cleaning is in progress (CLEANING)", () => {
    const { engine, guest } = stayAndCheckOut();
    expect(engine.doTask("101", "strip-bed").ok).toBe(true);
    expect(engine.getState().rooms["101"]?.status).toBe("CLEANING");
    const next = nextGuestAtDesk(engine, guest.id);
    expect(engine.getState().rooms["101"]?.status).toBe("CLEANING");
    expect(assignableRooms(engine.getState(), next).map((r) => r.id)).not.toContain("101");
    const refused = engine.assignRoom(next.id, "101");
    expect(refused.ok).toBe(false);
    expect(refused.ok ? "" : refused.reason).toMatch(/ménage en cours/i);
  });

  it("keeps the progress of an interrupted cleaning, also through a save, and resumes it", () => {
    const { engine } = stayAndCheckOut();
    expect(engine.doTask("101", "strip-bed").ok).toBe(true);
    expect(engine.doTask("101", "sink").ok).toBe(true);
    const left = remainingTasks(engine.getState().rooms["101"]!);
    expect(left).not.toContain("strip-bed");
    expect(left).not.toContain("sink");

    // Interruption: two game hours pass, then the game is saved and reloaded.
    engine.advance(120);
    expect(remainingTasks(engine.getState().rooms["101"]!)).toEqual(left);
    expect(engine.getState().rooms["101"]?.status).toBe("CLEANING");
    const reloaded = createLocalEngine(JSON.parse(JSON.stringify(engine.getState())));
    expect(remainingTasks(reloaded.getState().rooms["101"]!)).toEqual(left);

    // Done tasks cannot be done twice; the others go on.
    expect(reloaded.doTask("101", "sink").ok).toBe(false);
    expect(reloaded.takeFromStore("linen").ok).toBe(true);
    for (const task of left) expect(reloaded.doTask("101", task).ok).toBe(true);
    expect(reloaded.getState().rooms["101"]?.status).toBe("CLEANING");
    expect(reloaded.inspectRoom("101").ok).toBe(true);
    expect(reloaded.getState().rooms["101"]?.status).toBe("VACANT");
  });

  it("becomes VACANT only after the last task and a successful inspection", () => {
    const { engine, events } = stayAndCheckOut();
    expect(engine.doTask("101", "strip-bed").ok).toBe(true);
    expect(engine.takeFromStore("linen").ok).toBe(true);
    const tasks = remainingTasks(engine.getState().rooms["101"]!);
    expect(tasks.length).toBeGreaterThanOrEqual(7);
    expect(tasks).toContain("amenities");
    tasks.forEach((task, i) => {
      expect(engine.doTask("101", task).ok).toBe(true);
      const room = engine.getState().rooms["101"]!;
      expect(room.status).toBe("CLEANING");
      expect(room.inspectionPending).toBe(i === tasks.length - 1);
    });
    expect(remainingTasks(engine.getState().rooms["101"]!)).toEqual([]);
    expect(events.some((e) => e.type === "room-ready")).toBe(false);
    const score = engine.getState().score;
    expect(engine.inspectRoom("101").ok).toBe(true);
    expect(engine.getState().rooms["101"]?.status).toBe("VACANT");
    expect(events.some((e) => e.type === "room-ready" && e.roomId === "101")).toBe(true);
    // 40 points for the room, 20 for a perfect inspection.
    expect(engine.getState().score - score).toBe(
      RULES.score.roomCleaned + RULES.score.inspectionPerfect,
    );
  });

  it("fails the inspection with the list of forgotten spots and loses the perfect bonus", () => {
    const { engine, events } = stayAndCheckOut();
    expect(engine.doTask("101", "strip-bed").ok).toBe(true);
    expect(engine.takeFromStore("linen").ok).toBe(true);
    const tasks = remainingTasks(engine.getState().rooms["101"]!).filter((t) => t !== "shower");
    for (const task of tasks) expect(engine.doTask("101", task).ok).toBe(true);
    const failed = engine.inspectRoom("101");
    expect(failed.ok).toBe(false);
    expect(failed.ok ? "" : failed.reason).toMatch(/douche/i);
    const event = events.find((e) => e.type === "inspection-failed");
    expect(event && event.type === "inspection-failed" ? event.missing : []).toEqual([
      "Nettoyer la douche",
    ]);
    expect(engine.getState().rooms["101"]?.status).toBe("CLEANING");
    expect(engine.getState().rooms["101"]?.inspectionFailed).toBe(true);
    expect(engine.doTask("101", "shower").ok).toBe(true);
    const score = engine.getState().score;
    expect(engine.inspectRoom("101").ok).toBe(true);
    expect(engine.getState().score - score).toBe(RULES.score.roomCleaned);
  });

  it("uses one set of toiletries per room and refuses the task when the stock is empty", () => {
    const { engine } = stayAndCheckOut();
    const before = engine.getState().stock.amenities;
    expect(engine.doTask("101", "amenities").ok).toBe(true);
    expect(engine.getState().stock.amenities).toBe(before - 1);
    const s = structuredClone(engine.getState());
    s.stock.amenities = 0;
    s.rooms["101"]!.amenitiesMissing = true;
    engine.load(s);
    const refused = engine.doTask("101", "amenities");
    expect(refused.ok ? "" : refused.reason).toMatch(/produits d'accueil/i);
    expect(engine.buyStock("amenities").ok).toBe(true);
    expect(engine.getState().stock.amenities).toBe(RULES.stock.amenitiesLot.units);
    expect(engine.doTask("101", "amenities").ok).toBe(true);
  });
});

describe("simulation — the main cycle", () => {
  it("plays arrival → check-in → key → escort → stay → check-out → payment → cleaning", () => {
    const { engine, events } = setup();
    until(engine, () => guests(engine).some((g) => g.state === "arriving"));
    const guest = firstArriving(engine);
    expect(guest.reservationId).not.toBeNull();

    engine.guestAtDesk(guest.id);
    expect(engine.getState().queue).toEqual([guest.id]);

    // Waiting costs patience…
    engine.advance(3);
    expect(engine.getState().guests[guest.id]?.patience).toBe(guest.patienceMax - 3);
    // …but not while the director serves the guest.
    expect(engine.beginService().ok).toBe(true);
    engine.advance(2);
    expect(engine.getState().guests[guest.id]?.patience).toBe(guest.patienceMax - 3);

    // The key cannot be handed before being taken from the rack.
    expect(engine.assignRoom(guest.id, "101").ok).toBe(true);
    expect(engine.getState().rooms["101"]?.status).toBe("RESERVED");
    expect(engine.handKey(guest.id).ok).toBe(false);
    expect(engine.takeKey().ok).toBe(true);
    expect(engine.getState().carrying).toEqual({ kind: "key", roomId: "101" });
    expect(engine.handKey(guest.id).ok).toBe(true);
    let s = engine.getState();
    expect(s.rooms["101"]?.status).toBe("OCCUPIED");
    expect(s.rooms["101"]?.occupantId).toBe(guest.id);
    expect(s.reservations[guest.reservationId ?? ""]?.status).toBe("CHECKED_IN");
    expect(s.carrying).toBeNull();
    expect(s.score).toBeGreaterThanOrEqual(RULES.score.checkIn);

    expect(engine.sendToRoom(guest.id, true).ok).toBe(true);
    engine.guestInRoom(guest.id);
    s = engine.getState();
    expect(s.guests[guest.id]?.state).toBe("in-room");
    expect(s.guests[guest.id]?.escorted).toBe(true);
    expect(events.some((e) => e.type === "escorted")).toBe(true);

    // End of day 1: summary, then day 2.
    until(engine, () => engine.getState().phase === "summary");
    expect(engine.getState().lastSummary?.day).toBe(1);
    engine.startNextDay();
    expect(engine.getState().day).toBe(2);
    expect(engine.getState().minute).toBe(7 * 60);

    // Departure morning: the guest comes down by themself.
    until(engine, () => engine.getState().guests[guest.id]?.state === "to-checkout");
    engine.guestAtDesk(guest.id);
    const moneyBefore = engine.getState().money;
    const bill = invoiceFor(engine.getState(), engine.getState().guests[guest.id] as Guest);
    expect(bill.subtotal).toBe(ROOM_PRICE("STANDARD"));
    expect(engine.beginService().ok).toBe(true);
    expect(engine.checkOut(guest.id).ok).toBe(true);
    s = engine.getState();
    expect(s.money).toBe(moneyBefore + bill.total);
    expect(s.rooms["101"]?.status).toBe("DIRTY");
    expect(s.guests[guest.id]?.state).toBe("leaving");
    expect(s.reviews[0]?.guestName).toBe(guest.name);

    // A dirty room can never be given to a guest.
    const room = s.rooms["101"];
    expect(room && remainingTasks(room).length).toBeGreaterThan(3);

    // Cleaning: real tasks, linen from the linen room.
    expect(engine.doTask("101", "make-bed").ok).toBe(false);
    expect(engine.doTask("101", "strip-bed").ok).toBe(true);
    expect(engine.getState().rooms["101"]?.status).toBe("CLEANING");
    expect(engine.doTask("101", "make-bed").ok).toBe(false); // no clean linen in hand
    expect(engine.takeFromStore("linen").ok).toBe(true);
    for (const task of remainingTasks(engine.getState().rooms["101"]!)) {
      expect(engine.doTask("101", task).ok).toBe(true);
    }
    expect(engine.inspectRoom("101").ok).toBe(true);
    s = engine.getState();
    expect(s.rooms["101"]?.status).toBe("VACANT");
    expect(s.carrying).toBeNull(); // the kit was used for the bed and the towels
    expect(events.some((e) => e.type === "room-ready" && e.roomId === "101")).toBe(true);
  });

  it("never assigns a room already occupied by another guest", () => {
    const { engine } = setup(3);
    until(engine, () => guests(engine).some((g) => g.state === "arriving"));
    const a = firstArriving(engine);
    engine.guestAtDesk(a.id);
    engine.assignRoom(a.id, "102");
    engine.takeKey();
    engine.handKey(a.id);
    until(engine, () => guests(engine).some((g) => g.state === "arriving"));
    const b = firstArriving(engine);
    engine.guestAtDesk(b.id);
    const refused = engine.assignRoom(b.id, "102");
    expect(refused.ok).toBe(false);
    expect(engine.getState().guests[b.id]?.state).toBe("queued");
  });

  it("walk-ins leave when their patience runs out; booked guests keep waiting", () => {
    const { engine, events } = setup(11);
    const s = structuredClone(engine.getState());
    const booked = Object.values(s.guests).find((g) => g.reservationId);
    const walkIn = Object.values(s.guests).find((g) => g.id !== booked?.id);
    expect(booked && walkIn).toBeTruthy();
    if (walkIn?.reservationId) delete s.reservations[walkIn.reservationId];
    walkIn!.reservationId = null;
    for (const g of [booked!, walkIn!]) {
      g.state = "queued";
      g.patience = 2;
      s.queue.push(g.id);
      s.schedule = s.schedule.filter((e) => e.guestId !== g.id);
    }
    engine.load(s);
    engine.advance(3);
    const after = engine.getState();
    expect(after.guests[walkIn!.id]?.state).toBe("leaving");
    expect(after.guests[booked!.id]?.state).toBe("queued");
    expect(events.some((e) => e.type === "guest-left" && e.guestId === walkIn!.id)).toBe(true);
    expect(events.some((e) => e.type === "bell")).toBe(false); // waited too little
  });

  it("serves a towel request on day 1 and rewards it", () => {
    const { engine, events } = setup(5);
    until(engine, () => guests(engine).some((g) => g.state === "arriving"));
    const g = firstArriving(engine);
    engine.guestAtDesk(g.id);
    engine.assignRoom(g.id, "103");
    engine.takeKey();
    engine.handKey(g.id);
    engine.sendToRoom(g.id, false);
    engine.guestInRoom(g.id);
    until(engine, () => activeRequests(engine.getState()).length > 0);
    const request = activeRequests(engine.getState())[0]!;
    expect(engine.acceptRequest(request.id).ok).toBe(true);
    if (request.kind === "towels") {
      expect(engine.deliver(request.id).ok).toBe(false);
      expect(engine.takeFromStore("towels").ok).toBe(true);
      expect(engine.deliver(request.id).ok).toBe(true);
    } else if (request.kind === "info") {
      expect(engine.answerInfo(request.id, 0).ok).toBe(true);
    } else if (request.kind === "complaint") {
      expect(engine.answerComplaint(request.id, "apology").ok).toBe(true);
    } else if (request.kind === "repair") {
      expect(engine.repair(request.roomId).ok).toBe(true);
    } else {
      expect(engine.takeFromStore(request.kind as "pillow" | "water").ok).toBe(true);
      expect(engine.deliver(request.id).ok).toBe(true);
    }
    expect(engine.getState().requests[request.id]?.status).toBe("done");
    expect(events.some((e) => e.type === "request-done")).toBe(true);
  });
});

describe("simulation — economy and progression", () => {
  it("pays the daily charges and shows them in the summary", () => {
    const { engine } = setup(9);
    forceCloseDay(engine);
    const summary = engine.getState().lastSummary;
    expect(summary?.expenses).toBe(RULES.costs.chargePerRoomPerDay * 4);
    expect(engine.getState().money).toBe(150_000 - RULES.costs.chargePerRoomPerDay * 4);
  });

  it("goes bankrupt after two consecutive days with negative money", () => {
    const { engine } = setup(9);
    engine.load({ ...engine.getState(), money: -100 });
    forceCloseDay(engine);
    expect(engine.getState().phase).toBe("summary");
    engine.startNextDay();
    forceCloseDay(engine);
    expect(engine.getState().phase).toBe("bankrupt");
  });

  it("computes levels from the score thresholds", () => {
    expect(levelFor(0)).toBe(1);
    expect(levelFor(1_499)).toBe(1);
    expect(levelFor(1_500)).toBe(2);
    expect(levelFor(20_000)).toBe(5);
    expect(roundHalf(2.74)).toBe(2.5);
    expect(roundHalf(2.76)).toBe(3);
  });

  it("keeps running several days in a row with guests coming and going", () => {
    const { engine } = setup(21);
    let arrivals = 0;
    engine.onEvent((e) => {
      if (e.type === "guest-arrived") arrivals += 1;
    });
    for (let day = 1; day <= 4; day++) {
      // An attentive director: serves the desk and cleans as soon as possible.
      until(
        engine,
        () => {
          const s = engine.getState();
          if (s.phase !== "running") return true;
          for (const g of Object.values(s.guests)) {
            if (g.state === "arriving" || g.state === "to-checkout") engine.guestAtDesk(g.id);
            if (g.state === "checked-in") engine.sendToRoom(g.id, true);
            if (g.state === "following" || g.state === "returning") engine.guestInRoom(g.id);
            if (g.state === "leaving" || g.state === "going-out") engine.guestLeft(g.id);
          }
          const first = engine.getState().queue[0];
          const guest = first ? engine.getState().guests[first] : undefined;
          if (guest?.state === "queued") {
            const free = engine
              .getState()
              .roomOrder.find((id) => engine.getState().rooms[id]?.status === "VACANT");
            if (free) {
              engine.assignRoom(guest.id, free);
              engine.takeKey();
              engine.handKey(guest.id);
            } else engine.refuseGuest(guest.id);
          } else if (guest?.state === "checkout-queued") {
            engine.checkOut(guest.id);
          }
          for (const room of Object.values(engine.getState().rooms)) {
            for (const task of remainingTasks(room)) {
              if ((task === "make-bed" || task === "towels") && !engine.getState().carrying) {
                if (engine.getState().laundry.clean === 0) engine.startWash();
                engine.takeFromStore("linen");
              }
              engine.doTask(room.id, task);
            }
            if (room.status === "CLEANING") engine.inspectRoom(room.id);
          }
          return false;
        },
        20_000,
      );
      expect(engine.getState().phase).toBe("summary");
      engine.startNextDay();
    }
    const s = engine.getState();
    expect(s.day).toBe(5);
    expect(arrivals).toBeGreaterThanOrEqual(6);
    expect(s.history).toHaveLength(4);
    expect(s.history.reduce((sum, d) => sum + d.revenue, 0)).toBeGreaterThan(0);
    expect(s.score).toBeGreaterThan(0);
  }, 60_000);
});
