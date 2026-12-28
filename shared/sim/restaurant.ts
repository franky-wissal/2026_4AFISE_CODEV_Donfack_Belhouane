import type { Result } from "./desk";
import {
  absNow,
  addScore,
  changeSatisfaction,
  isBuilt,
  nextId,
  pick,
  rand,
  setGuestState,
  type Emit,
} from "./model";
import { completeRequest } from "./requests";
import { RULES } from "./rules";
import type { Guest, Order, SimState } from "./types";

/**
 * Restaurant and room service (M3.8, local). Once the restaurant is built,
 * guests dine at a table in the evening or order a meal in their room.
 * Order → cooking (stove) → tray at the pass → served (table or room) →
 * charged on the guest's bill. The director can do every step herself; a cook
 * and a waiter take over when hired.
 */
const fail = (reason: string): Result => ({ ok: false, reason });
const OK: Result = { ok: true };

export function restaurantOpen(s: SimState): boolean {
  return isBuilt(s, "restaurant");
}

function newOrder(s: SimState, guest: Guest, where: Order["where"], table: number | null): Order {
  const dish = pick(s, RULES.restaurant.dishes);
  const order: Order = {
    id: nextId(s, "o"),
    guestId: guest.id,
    where,
    roomId: where === "room" ? guest.roomId : null,
    table,
    dish: dish.name,
    price: dish.price,
    status: "ordered",
    createdAt: absNow(s),
    readyAt: null,
    handledBy: null,
  };
  s.orders[order.id] = order;
  return order;
}

/** Room service: a meal ordered from the room (request kind "meal"). */
export function placeRoomOrder(s: SimState, emit: Emit, guest: Guest): Order | null {
  if (!restaurantOpen(s) || !guest.roomId) return null;
  const order = newOrder(s, guest, "room", null);
  emit({ type: "order-new", orderId: order.id });
  return order;
}

/** Orders waiting for the stove, oldest first. */
export function ordersToCook(s: SimState): Order[] {
  return Object.values(s.orders)
    .filter((o) => o.status === "ordered" && !o.handledBy)
    .sort((a, b) => a.createdAt - b.createdAt);
}

/** Dishes waiting at the pass, oldest first. */
export function ordersReady(s: SimState): Order[] {
  return Object.values(s.orders)
    .filter((o) => o.status === "ready" && !o.handledBy)
    .sort((a, b) => a.createdAt - b.createdAt);
}

export function activeOrders(s: SimState): Order[] {
  return Object.values(s.orders).filter((o) => o.status !== "served");
}

/**
 * Cooks the oldest order. The director's gesture at the stove finishes the dish
 * at once; an employee (cook) needs `RULES.restaurant.cookMinutes`.
 */
export function cook(s: SimState, emit: Emit, by: string | null = null): Result {
  if (!restaurantOpen(s)) return fail("Le restaurant n'est pas encore construit.");
  const order = ordersToCook(s)[0];
  if (!order) return fail("Aucune commande à préparer.");
  if (by) {
    order.status = "cooking";
    order.handledBy = by;
    order.readyAt = absNow(s) + RULES.restaurant.cookMinutes;
    return OK;
  }
  order.status = "ready";
  order.readyAt = absNow(s);
  emit({ type: "order-ready", orderId: order.id });
  return OK;
}

/** The director takes the oldest ready dish on a tray. */
export function takeTray(s: SimState, emit: Emit): Result {
  if (s.carrying) return fail("Vous avez déjà les mains prises.");
  const order = ordersReady(s)[0];
  if (!order) return fail("Aucun plat prêt au passe.");
  order.status = "carried";
  order.handledBy = "director";
  s.carrying = { kind: "tray", orderId: order.id };
  emit({ type: "carry", kind: "tray" });
  return OK;
}

function charge(s: SimState, emit: Emit, order: Order, by: string | null): void {
  const guest = s.guests[order.guestId];
  order.status = "served";
  if (guest) {
    guest.extras.push({ label: order.dish, amount: order.price });
    if (order.where === "table" && rand(s) < RULES.restaurant.drinkChance) {
      guest.extras.push({
        label: RULES.restaurant.drink.label,
        amount: RULES.restaurant.drink.price,
      });
    }
    const late = absNow(s) - order.createdAt > RULES.restaurant.mealPatience;
    changeSatisfaction(guest, late ? RULES.satisfaction.mealLate : RULES.satisfaction.mealServed);
    if (order.where === "table") {
      guest.backAt = absNow(s) + RULES.restaurant.eatMinutes;
    }
  }
  s.today.mealsServed += 1;
  s.totals.mealsServed += 1;
  addScore(s, emit, RULES.score.mealServed, "Repas servi", { guestId: order.guestId, by });
  if (order.where === "room") {
    const request = Object.values(s.requests).find(
      (r) => r.guestId === order.guestId && r.kind === "meal" && r.status !== "done",
    );
    if (request) completeRequest(s, emit, request, by);
  }
  emit({ type: "order-served", orderId: order.id, by: by ?? undefined });
}

/** The director serves the tray she carries to this guest. */
export function serveTray(s: SimState, emit: Emit, guestId: string): Result {
  const carried = s.carrying;
  if (carried?.kind !== "tray" || !carried.orderId) return fail("Vous ne portez pas de plateau.");
  const order = s.orders[carried.orderId];
  if (!order) return fail("Commande inconnue.");
  if (order.guestId !== guestId) return fail("Ce plat n'est pas pour ce client.");
  s.carrying = null;
  emit({ type: "carry", kind: null });
  charge(s, emit, order, null);
  return OK;
}

/** Waiter: takes the oldest ready dish (the serving itself takes a few minutes). */
export function staffTakeDish(s: SimState, by: string): Order | null {
  const order = ordersReady(s)[0];
  if (!order) return null;
  order.status = "carried";
  order.handledBy = by;
  return order;
}

export function staffServe(s: SimState, emit: Emit, orderId: string, by: string): Result {
  const order = s.orders[orderId];
  if (!order || order.status !== "carried") return fail("Plat introuvable.");
  charge(s, emit, order, by);
  return OK;
}

/* ------------------------------------------------------------ evening dinner */

export function freeTable(s: SimState): number | null {
  const taken = new Set(
    Object.values(s.guests)
      .filter((g) => g.table !== null && (g.state === "to-restaurant" || g.state === "dining"))
      .map((g) => g.table),
  );
  for (let t = 0; t < RULES.restaurant.tables; t++) if (!taken.has(t)) return t;
  return null;
}

/** One minute of an in-room guest in the evening: maybe goes down for dinner. */
export function maybeGoToDinner(s: SimState, guest: Guest): boolean {
  const r = RULES.restaurant;
  if (!restaurantOpen(s) || guest.diningDay === s.day) return false;
  if (s.minute < r.dinnerFrom || s.minute >= r.dinnerTo - r.eatMinutes) return false;
  if (rand(s) >= r.dinnerChance / (r.dinnerTo - r.eatMinutes - r.dinnerFrom)) return false;
  const table = freeTable(s);
  if (table === null) return false;
  guest.diningDay = s.day;
  guest.table = table;
  setGuestState(guest, "to-restaurant");
  return true;
}

/** The guest sat down at the table: the order is taken. */
export function guestAtTable(s: SimState, emit: Emit, guestId: string): void {
  const guest = s.guests[guestId];
  if (!guest || guest.state !== "to-restaurant") return;
  setGuestState(guest, "dining");
  guest.backAt = null;
  const order = newOrder(s, guest, "table", guest.table);
  emit({ type: "order-new", orderId: order.id });
}

/** One minute of a dining guest: eats, or gives up when nobody serves. */
export function diningMinute(s: SimState, guest: Guest): void {
  const now = absNow(s);
  const order = Object.values(s.orders).find(
    (o) => o.guestId === guest.id && o.where === "table" && o.status !== "served",
  );
  const done = guest.backAt !== null && now >= guest.backAt;
  const givesUp = order && now - order.createdAt > RULES.restaurant.mealPatience * 1.5;
  if (done || givesUp || s.minute >= RULES.time.dayEnd - 5) {
    if (order) {
      delete s.orders[order.id];
      changeSatisfaction(guest, RULES.satisfaction.mealLate);
      if (s.carrying?.orderId === order.id) s.carrying = null;
    }
    guest.table = null;
    guest.backAt = null;
    setGuestState(guest, "returning");
  }
}

/** Cooking orders of the cook finish on their own. */
export function updateKitchen(s: SimState, emit: Emit): void {
  const now = absNow(s);
  for (const order of Object.values(s.orders)) {
    if (order.status === "cooking" && order.readyAt !== null && now >= order.readyAt) {
      order.status = "ready";
      order.handledBy = null;
      emit({ type: "order-ready", orderId: order.id });
    }
  }
}

/** Orders of a guest who left are dropped. */
export function dropOrdersOf(s: SimState, guestId: string): void {
  for (const [id, order] of Object.entries(s.orders)) {
    if (order.guestId === guestId && order.status !== "served") {
      if (s.carrying?.orderId === id) s.carrying = null;
      delete s.orders[id];
    }
  }
}
