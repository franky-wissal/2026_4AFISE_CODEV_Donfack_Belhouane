import { bestRoomFor, deskGuest, roomSoonReady, wantsDiscount } from "@/features/game/sim/desk";
import type { GameEngine } from "@/features/game/sim/engine";
import { remainingTasks } from "@/features/game/sim/housekeeping";
import { roomChangeOptions } from "@/features/game/sim/requests";
import { ordersReady, ordersToCook } from "@/features/game/sim/restaurant";
import { RULES } from "@/features/game/sim/rules";
import type { Guest, SimState } from "@/features/game/sim/types";

/**
 * A bot that plays the hotel through the engine intents only, like the
 * director would: one action at a time, each action costing game minutes
 * (walking, talking, cleaning). Used for the multi-day invariants (M3.5) and
 * the balancing runs (M3.9). `skill` scales how much the bot does: 1 = an
 * attentive player, 0 = an idle player.
 */
export interface AutoplayerOptions {
  /** 0..1 — share of the opportunities the bot takes. */
  skill?: number;
  /** Hire a receptionist/housekeeper when affordable (strategy of a growing player). */
  hire?: boolean;
  /** Buy rooms / extensions when affordable. */
  build?: boolean;
  /** Minutes each action costs (walking + gesture). */
  actionMinutes?: number;
}

export interface DayLog {
  day: number;
  money: number;
  score: number;
  stars: number;
  rooms: number;
  staff: number;
  revenue: number;
  expenses: number;
  arrivals: number;
  leftUnserved: number;
  satisfaction: number;
}

const ARRIVING = ["arriving", "to-checkout"];
const TO_ROOM = ["to-room", "returning"];

export function createAutoplayer(engine: GameEngine, options: AutoplayerOptions = {}) {
  const skill = options.skill ?? 1;
  const actionMinutes = options.actionMinutes ?? 3;
  let busy = 0;
  let decisions = 0;
  const s = () => engine.getState();
  const wants = () => {
    decisions += 1;
    // Deterministic "attention": skips a share of the opportunities.
    return skill >= 1 || (decisions * 0.618) % 1 < skill;
  };

  /** World reports: guests walk instantly in this headless world. */
  function reportWalks(state: SimState) {
    for (const g of Object.values(state.guests)) {
      if (ARRIVING.includes(g.state) && g.waited >= 2) engine.guestAtDesk(g.id);
      else if (TO_ROOM.includes(g.state) && g.waited >= 2) engine.guestInRoom(g.id);
      else if ((g.state === "leaving" || g.state === "going-out") && g.waited >= 2)
        engine.guestLeft(g.id);
      else if (g.state === "to-restaurant" && g.waited >= 2) engine.guestAtTable(g.id);
      else if (g.state === "checked-in" && g.waited >= 1) engine.sendToRoom(g.id, false);
    }
  }

  function serveDesk(): boolean {
    const state = s();
    const guest: Guest | undefined = deskGuest(state);
    if (!guest) return false;
    if (state.pendingKey) {
      if (state.carrying && state.carrying.kind !== "key") engine.putBack();
      engine.takeKey();
      return engine.handKey(state.pendingKey.guestId).ok;
    }
    if (guest.state === "checkout-queued") {
      if (!engine.beginService().ok) return false;
      if (wantsDiscount(guest)) engine.answerDiscount(guest.id, true);
      return engine.checkOut(guest.id).ok;
    }
    if (guest.state !== "queued") return false;
    if (!engine.beginService().ok) return false;
    const room = bestRoomFor(state, guest);
    if (room) {
      if (s().carrying) engine.putBack();
      engine.assignRoom(guest.id, room.id);
      engine.takeKey();
      return engine.handKey(guest.id).ok;
    }
    if (roomSoonReady(state)) return engine.sendToLounge(guest.id, true).ok;
    return engine.refuseGuest(guest.id).ok;
  }

  function cleanOneRoom(): boolean {
    const state = s();
    const id = state.roomOrder.find((r) => {
      const room = state.rooms[r];
      return room && (room.status === "DIRTY" || room.status === "CLEANING");
    });
    const room = id ? state.rooms[id] : undefined;
    if (!room) return false;
    for (const task of remainingTasks(room)) {
      const st = s();
      if ((task === "make-bed" || task === "towels") && st.carrying?.kind !== "linen") {
        if (st.carrying) engine.putBack();
        if (s().laundry.clean === 0) {
          if (!s().laundry.washing) {
            if (s().washerBroken) engine.repairWasher();
            if (!engine.startWash().ok) engine.buyStock("linen");
          }
          if (s().laundry.clean === 0) return false;
        }
        engine.takeFromStore("linen");
      }
      if (task === "amenities" && s().stock.amenities === 0) engine.buyStock("amenities");
      engine.doTask(room.id, task);
    }
    if (s().rooms[room.id]?.broken === "leak") engine.repair(room.id);
    engine.inspectRoom(room.id);
    return true;
  }

  function serveRequest(): boolean {
    const state = s();
    const request = Object.values(state.requests).find((r) => r.status !== "done");
    if (!request) return false;
    if (state.carrying && state.carrying.kind !== "tray") engine.putBack();
    switch (request.kind) {
      case "towels":
      case "pillow":
      case "water":
        engine.acceptRequest(request.id);
        if (engine.takeFromStore(request.kind).ok) return engine.deliver(request.id).ok;
        return false;
      case "info":
        return engine.answerInfo(request.id, 0).ok;
      case "complaint":
        return engine.answerComplaint(request.id, "apology").ok;
      case "repair":
        engine.acceptRequest(request.id);
        return engine.repair(request.roomId).ok;
      case "room-change": {
        const option = roomChangeOptions(state, request.id)[0];
        return option
          ? engine.changeRoom(request.id, option.id).ok
          : engine.answerComplaint(request.id, "gesture").ok;
      }
      case "meal":
        return false; // served through the kitchen below
    }
  }

  function kitchen(): boolean {
    const state = s();
    if (
      ordersToCook(state).length > 0 &&
      !Object.values(state.staff).some((e) => e.role === "cook")
    ) {
      return engine.cook().ok;
    }
    if (ordersReady(state).length > 0 && !state.carrying) {
      if (Object.values(state.staff).some((e) => e.role === "waiter")) return false;
      if (!engine.takeTray().ok) return false;
    }
    const carried = s().carrying;
    if (carried?.kind === "tray" && carried.orderId) {
      const order = s().orders[carried.orderId];
      return order ? engine.serveTray(order.guestId).ok : false;
    }
    return false;
  }

  function publicAreas(): boolean {
    const state = s();
    if (state.publicAreas.wcDirt > 0) return engine.cleanWc().ok;
    const spot = state.publicAreas.lobbyTrash[0];
    if (spot !== undefined) return engine.pickLobbyTrash(spot).ok;
    return false;
  }

  function manage(): void {
    const state = s();
    // A sensible growth strategy: more rooms first, staff once the hotel is bigger.
    if (options.build) {
      const order = [
        "room-105",
        "corridor-west",
        "room-106",
        "room-107",
        "cart",
        "vending",
        "restaurant",
        "room-108",
        "room-109",
      ];
      for (const id of order) {
        const item = RULES.build[id];
        if (!item || state.built.includes(id) || state.projects.some((p) => p.id === id)) continue;
        if (state.money > item.cost + 50_000) {
          engine.build(id);
        }
        break;
      }
    }
    const big = state.roomOrder.length >= 6;
    if (options.hire && big) {
      const roles = new Set(Object.values(state.staff).map((e) => e.role));
      const wanted = ["receptionist", "housekeeper", "cook", "waiter", "bellhop", "maintenance"];
      for (const role of wanted) {
        if (roles.has(role as never)) continue;
        const candidate = state.candidates.find((c) => c.role === role);
        if (candidate && state.money > candidate.hireFee + 60_000) {
          engine.hire(candidate.id, role === "cook" || role === "waiter" ? "evening" : "morning");
          break;
        }
      }
    }
  }

  /** Plays one game minute. */
  function minute(): void {
    const state = s();
    if (state.phase !== "running") return;
    reportWalks(state);
    if (busy > 0) {
      busy -= 1;
    } else if (wants()) {
      const acted = serveDesk() || kitchen() || serveRequest() || cleanOneRoom() || publicAreas();
      if (acted) busy = actionMinutes;
    }
    engine.advance(1);
  }

  /** Plays until the summary, then the night passes. Returns the day log. */
  function playDay(): DayLog {
    const day = s().day;
    if (s().minute === RULES.time.dayStart) manage();
    for (let guard = 0; guard < 24 * 60 && s().phase === "running"; guard++) {
      minute();
      if (s().minute === 12 * 60) manage();
    }
    const summary = s().lastSummary;
    const log: DayLog = {
      day,
      money: s().money,
      score: s().score,
      stars: s().stars,
      rooms: s().roomOrder.length,
      staff: Object.keys(s().staff).length,
      revenue: summary?.revenue ?? 0,
      expenses: summary?.expenses ?? 0,
      arrivals: summary?.arrivals ?? 0,
      leftUnserved: summary?.leftUnserved ?? 0,
      satisfaction: summary?.satisfaction ?? 0,
    };
    if (s().phase === "summary") engine.startNextDay();
    return log;
  }

  return { minute, playDay };
}

/** Invariants that must hold at every minute of a game (M3.5 §9). */
export function invariantErrors(s: SimState): string[] {
  const errors: string[] = [];
  const occupants = new Map<string, string>();
  for (const room of Object.values(s.rooms)) {
    if (room.status === "OCCUPIED") {
      if (!room.occupantId) errors.push(`room ${room.id} occupied by nobody`);
      else if (occupants.has(room.occupantId)) errors.push(`guest ${room.occupantId} in two rooms`);
      else occupants.set(room.occupantId, room.id);
    }
    if (room.status !== "OCCUPIED" && room.occupantId) {
      errors.push(`room ${room.id} (${room.status}) keeps occupant ${room.occupantId}`);
    }
  }
  const occupied = Object.values(s.rooms).filter((r) => r.status === "OCCUPIED").length;
  if (occupied > s.roomOrder.length) errors.push("more occupied rooms than rooms");
  for (const guest of Object.values(s.guests)) {
    const inRoomStates = ["in-room", "away", "going-out", "returning", "to-room", "following"];
    if (inRoomStates.includes(guest.state)) {
      const room = guest.roomId ? s.rooms[guest.roomId] : undefined;
      if (!room || room.occupantId !== guest.id) {
        errors.push(`guest ${guest.id} (${guest.state}) has no room of their own`);
      }
    }
    // Nobody waits forever: walks and queues are bounded.
    const bounded = ["arriving", "to-checkout", "leaving", "to-room", "returning", "following"];
    if (bounded.includes(guest.state) && guest.waited > RULES.time.followTimeout + 5) {
      errors.push(`guest ${guest.id} stuck in ${guest.state} for ${guest.waited} min`);
    }
    if (guest.state === "lounge" && guest.waited > RULES.patience.lounge + 5) {
      errors.push(`guest ${guest.id} stuck in the lounge`);
    }
  }
  if (s.money !== Math.round(s.money)) errors.push("money is not integer cents");
  if (s.laundry.clean < 0 || s.laundry.dirty < 0) errors.push("negative linen");
  if (s.stock.amenities < 0) errors.push("negative amenities");
  return errors;
}
