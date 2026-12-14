import { reviewText } from "./content";
import {
  absNow,
  addScore,
  changeSatisfaction,
  earn,
  nextId,
  rand,
  setGuestState,
  spend,
  type Emit,
} from "./model";
import { ROOM_PRICE, RULES } from "./rules";
import { roomTraits, TRASH_SPOTS } from "./state";
import type { Guest, LedgerLine, Room, SimState } from "./types";

/**
 * StayService (local): the reception desk. Check-in = choose a clean free room,
 * fetch its key on the key rack, hand it over. Check-out = invoice, payment,
 * the room becomes dirty. Every function validates the real state and returns
 * an error message instead of changing anything when the action is not allowed.
 */
export type Result = { ok: true } | { ok: false; reason: string };
const fail = (reason: string): Result => ({ ok: false, reason });
const OK: Result = { ok: true };

/** First guest of the queue, if any (the director serves in order). */
export function deskGuest(s: SimState): Guest | undefined {
  const id = s.queue[0];
  return id ? s.guests[id] : undefined;
}

export function deskKind(guest: Guest): "check-in" | "check-out" | null {
  if (guest.state === "queued" || guest.state === "awaiting-key") return "check-in";
  if (guest.state === "checkout-queued") return "check-out";
  return null;
}

/** The director starts talking with the first guest: patience pauses. */
export function beginService(s: SimState): Result {
  const guest = deskGuest(s);
  if (!guest) return fail("Personne n'attend à la réception.");
  const kind = deskKind(guest);
  if (!kind) return fail("Ce client n'attend pas la réception.");
  s.desk = { guestId: guest.id, kind };
  return OK;
}

export function endService(s: SimState): void {
  s.desk = null;
}

/** Why a room cannot be given to this guest, or null when it can. */
export function roomRefusal(s: SimState, room: Room, guest: Guest): string | null {
  if (room.status === "OCCUPIED") return "Occupée";
  if (room.status === "DIRTY") return "Sale — ménage à faire";
  if (room.status === "CLEANING") return "Ménage en cours";
  if (room.status === "RESERVED" && room.reservedFor !== guest.reservationId) return "Réservée";
  if (room.broken) return "Équipement en panne";
  return null;
}

export function assignableRooms(s: SimState, guest: Guest): Room[] {
  return s.roomOrder
    .map((id) => s.rooms[id])
    .filter((r): r is Room => r !== undefined && roomRefusal(s, r, guest) === null);
}

/** Room chosen: it is held for the guest while the director fetches the key. */
export function assignRoom(s: SimState, emit: Emit, guestId: string, roomId: string): Result {
  const guest = s.guests[guestId];
  const room = s.rooms[roomId];
  if (!guest || !room) return fail("Client ou chambre inconnu.");
  if (guest.state !== "queued") return fail("Ce client n'attend pas d'enregistrement.");
  if (s.pendingKey) return fail("Remettez d'abord la clé en attente.");
  const refusal = roomRefusal(s, room, guest);
  if (refusal) return fail(`Chambre ${room.number} indisponible : ${refusal.toLowerCase()}.`);

  if (!guest.reservationId) {
    // Walk-in: the booking is created at the desk.
    const id = nextId(s, "r");
    guest.reservationId = id;
    s.reservations[id] = {
      id,
      guestId: guest.id,
      guestName: guest.name,
      roomType: room.type,
      arrivalDay: s.day,
      nights: guest.nights,
      status: "CONFIRMED",
      walkIn: true,
    };
  }
  room.status = "RESERVED";
  room.reservedFor = guest.reservationId;
  guest.roomId = room.id;
  setGuestState(guest, "awaiting-key");
  s.pendingKey = { guestId: guest.id, roomId: room.id };
  s.desk = null;
  emit({ type: "notice", text: `Chambre ${room.number} attribuée : allez chercher la clé.` });
  return OK;
}

/** Takes the key of the room being assigned from the key rack. */
export function takeKey(s: SimState, emit: Emit): Result {
  if (!s.pendingKey) return fail("Aucune clé à préparer pour l'instant.");
  if (s.carrying) return fail("Vous avez déjà les mains prises.");
  s.carrying = { kind: "key", roomId: s.pendingKey.roomId };
  emit({ type: "carry", kind: "key" });
  return OK;
}

/** Hands the key over: the check-in is validated. */
export function handKey(s: SimState, emit: Emit, guestId: string): Result {
  const guest = s.guests[guestId];
  const pending = s.pendingKey;
  if (!guest || !pending || pending.guestId !== guestId)
    return fail("Ce client n'attend pas de clé.");
  if (s.carrying?.kind !== "key" || s.carrying.roomId !== pending.roomId) {
    return fail("Prenez d'abord la clé sur le tableau des clés.");
  }
  const room = s.rooms[pending.roomId];
  if (!room) return fail("Chambre inconnue.");

  room.status = "OCCUPIED";
  room.occupantId = guest.id;
  room.reservedFor = null;
  const reservation = guest.reservationId ? s.reservations[guest.reservationId] : undefined;
  if (reservation) reservation.status = "CHECKED_IN";
  const fast = guest.patienceMax - guest.patience <= 15;
  guest.checkedInAt = absNow(s);
  guest.patience = guest.patienceMax;
  setGuestState(guest, "checked-in");
  s.queue = s.queue.filter((id) => id !== guest.id);
  s.pendingKey = null;
  s.carrying = null;
  s.desk = null;
  s.today.arrivals += 1;

  addScore(s, emit, RULES.score.checkIn, "Client enregistré", { guestId });
  if (fast) {
    addScore(s, emit, RULES.score.checkInFast, "Accueil rapide", { guestId });
  }
  const traits = roomTraits(room.id);
  if (guest.preferences.some((p) => traits.includes(p))) {
    changeSatisfaction(guest, RULES.satisfaction.preferenceMet);
  }
  emit({ type: "carry", kind: null });
  emit({ type: "checked-in", guestId, roomId: room.id });
  return OK;
}

/** After the key: escort the guest (follows the director) or let them go alone. */
export function sendToRoom(s: SimState, guestId: string, escort: boolean): Result {
  const guest = s.guests[guestId];
  if (!guest || guest.state !== "checked-in") return fail("Ce client n'est pas enregistré.");
  setGuestState(guest, escort ? "following" : "to-room");
  return OK;
}

/** The guest walked into the room. */
export function guestInRoom(s: SimState, emit: Emit, guestId: string): Result {
  const guest = s.guests[guestId];
  if (!guest) return fail("Client inconnu.");
  if (!["following", "to-room", "returning", "checked-in"].includes(guest.state)) {
    return fail("Ce client ne se rend pas dans sa chambre.");
  }
  if (guest.state === "following") {
    guest.escorted = true;
    changeSatisfaction(guest, RULES.satisfaction.escorted);
    emit({ type: "escorted", guestId });
  }
  setGuestState(guest, "in-room");
  emit({ type: "in-room", guestId });
  return OK;
}

/** A guest who cannot be housed (no clean room): turned away politely. */
export function refuseGuest(s: SimState, emit: Emit, guestId: string): Result {
  const guest = s.guests[guestId];
  if (!guest || guest.state !== "queued") return fail("Ce client n'attend pas d'enregistrement.");
  const reservation = guest.reservationId ? s.reservations[guest.reservationId] : undefined;
  if (reservation) {
    reservation.status = "CANCELLED";
    spend(s, emit, `Dédommagement — ${guest.name}`, RULES.costs.compensation);
    addScore(s, emit, RULES.score.reservationCancelled, "Réservation non honorée", { guestId });
  }
  s.today.refused += 1;
  leave(s, guest);
  s.desk = null;
  emit({ type: "guest-left", guestId, reason: "refused" });
  return OK;
}

/** The guest heads for the exit (the world walks them out). */
export function leave(s: SimState, guest: Guest): void {
  s.queue = s.queue.filter((id) => id !== guest.id);
  if (s.pendingKey?.guestId === guest.id) {
    const room = s.rooms[s.pendingKey.roomId];
    if (room && room.status === "RESERVED") {
      room.status = "VACANT";
      room.reservedFor = null;
    }
    if (s.carrying?.kind === "key") s.carrying = null;
    s.pendingKey = null;
  }
  if (s.desk?.guestId === guest.id) s.desk = null;
  setGuestState(guest, "leaving");
}

/* ------------------------------------------------------------ check-out */

export interface Invoice {
  lines: LedgerLine[];
  subtotal: number;
  discount: number;
  tip: number;
  total: number;
}

export function invoiceFor(guest: Guest): Invoice {
  const price = ROOM_PRICE("STANDARD");
  const lines: LedgerLine[] = [
    {
      label: `${guest.nights} nuit${guest.nights > 1 ? "s" : ""} × chambre Standard`,
      amount: guest.nights * price,
    },
    ...guest.extras.map((e) => ({ label: e.label, amount: e.amount })),
  ];
  const subtotal = lines.reduce((sum, l) => sum + l.amount, 0);
  const discount = Math.round(subtotal * guest.discount);
  const tip =
    guest.satisfaction >= RULES.tip.threshold ? Math.round(subtotal * RULES.tip.share) : 0;
  return { lines, subtotal, discount, tip, total: subtotal - discount + tip };
}

/** A guest below the threshold asks for a discount before paying. */
export function wantsDiscount(guest: Guest): boolean {
  return guest.discount === 0 && guest.satisfaction < RULES.discountAskBelow;
}

export function answerDiscount(s: SimState, guestId: string, grant: boolean): Result {
  const guest = s.guests[guestId];
  if (!guest || guest.state !== "checkout-queued") return fail("Ce client ne part pas.");
  if (grant) {
    guest.discount = RULES.discountShare;
    changeSatisfaction(guest, RULES.satisfaction.discountGranted);
  } else {
    guest.discount = -1; // asked and refused: never asked again
    changeSatisfaction(guest, RULES.satisfaction.discountRefused);
  }
  return OK;
}

function markRoomDirty(s: SimState, room: Room): void {
  room.status = "DIRTY";
  room.occupantId = null;
  room.reservedFor = null;
  room.bed = "messy";
  room.towelsClean = false;
  room.dirty = { sink: true, toilet: true, shower: true, surfaces: true };
  room.trash = [];
  for (let i = 0; i < TRASH_SPOTS; i++) if (i === 0 || rand(s) < 0.5) room.trash.push(i);
}

/** Payment collected: the room is freed and becomes dirty. */
export function checkOut(
  s: SimState,
  emit: Emit,
  guestId: string,
  opts: { late?: boolean } = {},
): Result {
  const guest = s.guests[guestId];
  if (!guest || guest.state !== "checkout-queued") return fail("Ce client n'attend pas de départ.");
  const room = guest.roomId ? s.rooms[guest.roomId] : undefined;
  if (guest.discount < 0) guest.discount = 0;
  const invoice = invoiceFor(guest);
  const total = opts.late ? Math.round(invoice.total * 0.9) : invoice.total;
  earn(s, emit, `Séjour — ${guest.name}`, total);
  const reservation = guest.reservationId ? s.reservations[guest.reservationId] : undefined;
  if (reservation) reservation.status = "CHECKED_OUT";
  if (room) markRoomDirty(s, room);
  s.today.departures += 1;
  s.today.satisfactionSamples.push(guest.satisfaction);
  s.reviews.unshift({
    day: s.day,
    guestName: guest.name,
    satisfaction: guest.satisfaction,
    text: reviewText(guest.satisfaction),
  });
  s.reviews = s.reviews.slice(0, 20);
  if (opts.late)
    addScore(s, emit, RULES.score.checkoutMissed, "Départ non accompagné", { guestId });
  else addScore(s, emit, RULES.score.checkOut, "Départ encaissé", { guestId });
  leave(s, guest);
  emit({ type: "checked-out", guestId, roomId: room?.id ?? "", total });
  return OK;
}
