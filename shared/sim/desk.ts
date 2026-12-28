import { reviewText } from "./content";
import { markRoomDirty, needsHousekeeping } from "./housekeeping";
import {
  absNow,
  addScore,
  changeSatisfaction,
  earn,
  nextId,
  setGuestState,
  spend,
  type Emit,
} from "./model";
import { ROOM_PRICE, RULES } from "./rules";
import { roomTraits } from "./state";
import type { Guest, LedgerLine, Room, SimState } from "./types";

/**
 * StayService (local): the reception desk. Check-in = choose a clean free room,
 * fetch its key on the key rack, hand it over. Check-out = invoice, payment,
 * the room becomes dirty. Every function validates the real state and returns
 * an error message instead of changing anything when the action is not allowed.
 *
 * Employees (receptionist) use the same rules through `staffCheckIn` /
 * `checkOut(…, { by })`: they never give a dirty room (design §7.3).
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
  // The director takes over: an employee busy with this guest moves on.
  for (const employee of Object.values(s.staff)) {
    if (employee.task?.kind === "desk" && employee.task.guestId === guest.id) employee.task = null;
  }
  return OK;
}

export function endService(s: SimState): void {
  s.desk = null;
}

/** Why a room cannot be given to this guest, or null when it can. */
export function roomRefusal(s: SimState, room: Room, guest: Guest): string | null {
  if (room.status === "OCCUPIED") return "Occupée";
  if (room.status === "DIRTY") return "Sale — ménage à faire";
  if (room.status === "CLEANING") {
    return room.inspectionPending ? "Inspection à faire" : "Ménage en cours";
  }
  if (room.status === "OUT_OF_ORDER") return "Travaux en cours";
  if (room.status === "RESERVED" && room.reservedFor !== guest.reservationId) return "Réservée";
  if (room.broken) return "Équipement en panne";
  return null;
}

export function assignableRooms(s: SimState, guest: Guest): Room[] {
  return s.roomOrder
    .map((id) => s.rooms[id])
    .filter((r): r is Room => r !== undefined && roomRefusal(s, r, guest) === null);
}

/** Price per night the guest pays in this room (never more than what was booked). */
export function nightPrice(guest: Guest, room: Room | undefined): number {
  const booked = ROOM_PRICE(guest.roomType);
  return room ? Math.min(booked, ROOM_PRICE(room.type)) : booked;
}

/**
 * Best room for a guest, as a careful receptionist would choose: the room
 * pre-assigned to the reservation, else the booked type with a met preference,
 * else any clean free room.
 */
export function bestRoomFor(s: SimState, guest: Guest): Room | undefined {
  const rooms = assignableRooms(s, guest);
  const held = rooms.find((r) => r.reservedFor === guest.reservationId && r.status === "RESERVED");
  if (held) return held;
  const score = (r: Room) =>
    (r.type === guest.roomType ? 4 : ROOM_PRICE(r.type) > ROOM_PRICE(guest.roomType) ? 2 : 0) +
    (guest.preferences.some((p) => roomTraits(r.id).includes(p)) ? 3 : 0) -
    (r.status === "RESERVED" ? 10 : 0);
  return [...rooms].sort((a, b) => score(b) - score(a))[0];
}

/**
 * A room will be ready soon — dirty, being cleaned or inspected, or occupied
 * by a guest leaving today: waiting in the lounge makes sense.
 */
export function roomSoonReady(s: SimState): boolean {
  return Object.values(s.rooms).some((r) => {
    if (needsHousekeeping(r)) return true;
    const occupant = r.occupantId ? s.guests[r.occupantId] : undefined;
    return r.status === "OCCUPIED" && occupant !== undefined && occupant.departureDay <= s.day;
  });
}

function createWalkInReservation(s: SimState, guest: Guest, room: Room): void {
  const id = nextId(s, "r");
  guest.reservationId = id;
  s.reservations[id] = {
    id,
    guestId: guest.id,
    guestName: guest.name,
    roomType: guest.roomType,
    arrivalDay: s.day,
    nights: guest.nights,
    status: "CONFIRMED",
    walkIn: true,
    roomId: room.id,
  };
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

  if (!guest.reservationId) createWalkInReservation(s, guest, room);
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

/** Validates the check-in once the guest holds the key (director or receptionist). */
function completeCheckIn(
  s: SimState,
  emit: Emit,
  guest: Guest,
  room: Room,
  by: string | null,
): void {
  const reservation = guest.reservationId ? s.reservations[guest.reservationId] : undefined;
  const preAssigned = reservation?.roomId === room.id && !reservation.walkIn;
  room.status = "OCCUPIED";
  room.occupantId = guest.id;
  room.reservedFor = null;
  if (reservation) {
    reservation.status = "CHECKED_IN";
    reservation.roomId = room.id;
  }
  const fast = guest.patienceMax - guest.patience <= 15;
  guest.roomId = room.id;
  guest.checkedInAt = absNow(s);
  guest.patience = guest.patienceMax;
  guest.servedBy = by;
  setGuestState(guest, "checked-in");
  s.queue = s.queue.filter((id) => id !== guest.id);
  s.today.arrivals += 1;
  s.totals.arrivals += 1;

  addScore(s, emit, RULES.score.checkIn, "Client enregistré", { guestId: guest.id, by });
  if (fast) addScore(s, emit, RULES.score.checkInFast, "Accueil rapide", { guestId: guest.id, by });
  if (preAssigned) {
    changeSatisfaction(guest, RULES.satisfaction.roomPerfect);
    addScore(s, emit, RULES.score.preAssigned, "Chambre préparée pour son arrivée", {
      guestId: guest.id,
      by,
    });
  }
  if (guest.preferences.some((p) => roomTraits(room.id).includes(p))) {
    changeSatisfaction(guest, RULES.satisfaction.preferenceMet);
  }
  changeSatisfaction(guest, RULES.satisfaction.roomType[room.type] ?? 0);
  const decorations = s.built.filter((id) => id.startsWith("deco-")).length;
  changeSatisfaction(
    guest,
    Math.min(RULES.satisfaction.decorationMax, decorations * RULES.satisfaction.decoration),
  );
  const employee = by ? s.staff[by] : undefined;
  if (employee) changeSatisfaction(guest, Math.round(employee.friendliness * 4));
  emit({ type: "checked-in", guestId: guest.id, roomId: room.id, by: by ?? undefined });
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
  s.pendingKey = null;
  s.carrying = null;
  s.desk = null;
  completeCheckIn(s, emit, guest, room, null);
  emit({ type: "carry", kind: null });
  return OK;
}

/**
 * Check-in done by an employee at the desk (no key run: the receptionist has
 * the keys at hand). Never a dirty room; without a room the guest waits in the
 * lounge (if a room is being prepared) or is politely refused.
 */
export function staffCheckIn(s: SimState, emit: Emit, guestId: string, by: string): Result {
  const guest = s.guests[guestId];
  if (!guest || guest.state !== "queued") return fail("Ce client n'attend pas d'enregistrement.");
  const room = bestRoomFor(s, guest);
  if (!room) {
    if (roomSoonReady(s)) return sendToLounge(s, emit, guestId, Boolean(guest.reservationId));
    return refuseGuest(s, emit, guestId);
  }
  if (!guest.reservationId) createWalkInReservation(s, guest, room);
  completeCheckIn(s, emit, guest, room, by);
  return OK;
}

/** Moves an in-house guest into another room (room change). */
export function setRoomOf(s: SimState, guest: Guest, room: Room): void {
  room.status = "OCCUPIED";
  room.occupantId = guest.id;
  room.reservedFor = null;
  guest.roomId = room.id;
  const reservation = guest.reservationId ? s.reservations[guest.reservationId] : undefined;
  if (reservation) reservation.roomId = room.id;
}

/** The receptionist finishes a check-in the director started (room already chosen). */
export function staffHandKey(s: SimState, emit: Emit, guestId: string, by: string): Result {
  const guest = s.guests[guestId];
  const pending = s.pendingKey;
  if (!guest || !pending || pending.guestId !== guestId) return fail("Pas de clé en attente.");
  const room = s.rooms[pending.roomId];
  if (!room) return fail("Chambre inconnue.");
  s.pendingKey = null;
  completeCheckIn(s, emit, guest, room, by);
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
  const escortedByStaff = Object.values(s.staff).some(
    (e) => e.task?.kind === "escort" && e.task.guestId === guestId,
  );
  if (guest.state === "following" || escortedByStaff) {
    guest.escorted = true;
    changeSatisfaction(guest, RULES.satisfaction.escorted);
    emit({ type: "escorted", guestId });
  }
  setGuestState(guest, "in-room");
  emit({ type: "in-room", guestId });
  return OK;
}

/**
 * No room for this guest: they wait in the lounge until a room is ready
 * (design §5.3). A booked guest whose room is not ready costs points; the
 * director may soften it with a discount.
 */
export function sendToLounge(s: SimState, emit: Emit, guestId: string, discount: boolean): Result {
  const guest = s.guests[guestId];
  if (!guest || guest.state !== "queued") return fail("Ce client n'attend pas d'enregistrement.");
  if (!roomSoonReady(s)) return fail("Aucune chambre n'est en préparation.");
  if (guest.reservationId && s.reservations[guest.reservationId]?.walkIn === false) {
    s.today.roomsNotReady += 1;
    addScore(s, emit, RULES.score.roomNotReady, "Chambre réservée pas prête", { guestId });
  }
  if (discount) {
    guest.discount = Math.max(guest.discount, RULES.lateRoomDiscount);
    changeSatisfaction(guest, RULES.satisfaction.discountGranted);
  }
  s.queue = s.queue.filter((id) => id !== guestId);
  if (!s.lounge.includes(guestId)) s.lounge.push(guestId);
  if (s.desk?.guestId === guestId) s.desk = null;
  guest.loungePatience = RULES.patience.lounge;
  setGuestState(guest, "lounge");
  emit({ type: "lounge", guestId });
  return OK;
}

/** A room is ready: the first guest of the lounge comes back to the desk. */
export function callFromLounge(s: SimState, emit: Emit): void {
  const guestId = s.lounge[0];
  const guest = guestId ? s.guests[guestId] : undefined;
  if (!guest) return;
  if (assignableRooms(s, guest).length === 0) return;
  s.lounge.shift();
  guest.patience = Math.round(guest.patienceMax / 2);
  guest.bellRung = false;
  setGuestState(guest, "queued");
  const at = s.desk && s.queue[0] === s.desk.guestId ? 1 : 0;
  s.queue.splice(at, 0, guest.id);
  emit({ type: "notice", text: `${guest.name} revient du salon : sa chambre peut être prête.` });
}

/** A guest who cannot be housed (no clean room): turned away politely. */
export function refuseGuest(s: SimState, emit: Emit, guestId: string): Result {
  const guest = s.guests[guestId];
  if (!guest || guest.state !== "queued") return fail("Ce client n'attend pas d'enregistrement.");
  const reservation = guest.reservationId ? s.reservations[guest.reservationId] : undefined;
  if (reservation) {
    reservation.status = "CANCELLED";
    if (reservation.roomId) {
      const held = s.rooms[reservation.roomId];
      if (held?.status === "RESERVED") {
        held.status = "VACANT";
        held.reservedFor = null;
      }
    }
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
  s.lounge = s.lounge.filter((id) => id !== guest.id);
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

/* ------------------------------------------------------------ ledger (pre-assignment) */

/** Today's booked arrivals that can still be given a room in advance. */
export function preAssignable(s: SimState) {
  return Object.values(s.reservations).filter((r) => {
    const guest = s.guests[r.guestId];
    return (
      r.status === "CONFIRMED" &&
      !r.walkIn &&
      r.arrivalDay === s.day &&
      guest &&
      ["expected", "arriving", "queued"].includes(guest.state)
    );
  });
}

/**
 * Design §4.2: from the ledger, the director holds a clean room for a booked
 * arrival (RESERVED). At check-in the room is ready: bonus.
 */
export function preAssign(s: SimState, reservationId: string, roomId: string): Result {
  const reservation = s.reservations[reservationId];
  const room = s.rooms[roomId];
  if (!reservation || !room) return fail("Réservation ou chambre inconnue.");
  if (!preAssignable(s).some((r) => r.id === reservationId)) {
    return fail("Cette réservation ne peut plus être préparée.");
  }
  if (room.status !== "VACANT" || room.broken) {
    return fail(`Chambre ${room.number} : il faut une chambre propre et libre.`);
  }
  if (reservation.roomId) unassign(s, reservationId);
  room.status = "RESERVED";
  room.reservedFor = reservationId;
  reservation.roomId = roomId;
  return OK;
}

export function unassign(s: SimState, reservationId: string): Result {
  const reservation = s.reservations[reservationId];
  if (!reservation?.roomId) return fail("Aucune chambre préparée pour cette réservation.");
  const room = s.rooms[reservation.roomId];
  if (room && room.status === "RESERVED" && room.reservedFor === reservationId) {
    room.status = "VACANT";
    room.reservedFor = null;
  }
  reservation.roomId = null;
  return OK;
}

/* ------------------------------------------------------------ check-out */

export interface Invoice {
  lines: LedgerLine[];
  subtotal: number;
  discount: number;
  tip: number;
  total: number;
}

export function invoiceFor(s: SimState, guest: Guest): Invoice {
  const room = guest.roomId ? s.rooms[guest.roomId] : undefined;
  const price = nightPrice(guest, room);
  const type = room ? RULES.rooms.label[room.type] : RULES.rooms.label[guest.roomType];
  const lines: LedgerLine[] = [
    {
      label: `${guest.nights} nuit${guest.nights > 1 ? "s" : ""} × chambre ${type}`,
      amount: guest.nights * price,
    },
    ...guest.extras.map((e) => ({ label: e.label, amount: e.amount })),
  ];
  const subtotal = lines.reduce((sum, l) => sum + l.amount, 0);
  const discount = Math.round(subtotal * Math.max(0, guest.discount));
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

/** Payment collected: the room is freed and becomes dirty. */
export function checkOut(
  s: SimState,
  emit: Emit,
  guestId: string,
  opts: { late?: boolean; by?: string | null } = {},
): Result {
  const guest = s.guests[guestId];
  if (!guest || guest.state !== "checkout-queued") return fail("Ce client n'attend pas de départ.");
  const by = opts.by ?? null;
  const room = guest.roomId ? s.rooms[guest.roomId] : undefined;
  if (guest.discount < 0) guest.discount = 0;
  const invoice = invoiceFor(s, guest);
  const total = opts.late ? Math.round(invoice.total * RULES.lateCheckoutShare) : invoice.total;
  earn(s, emit, `Séjour — ${guest.name}`, total);
  const reservation = guest.reservationId ? s.reservations[guest.reservationId] : undefined;
  if (reservation) reservation.status = "CHECKED_OUT";
  if (room) markRoomDirty(s, room);
  s.today.departures += 1;
  const critic = guest.profile === "critic";
  const weight = critic ? RULES.rating.criticWeight : 1;
  for (let i = 0; i < weight; i++) s.today.satisfactionSamples.push(guest.satisfaction);
  s.reviews.unshift({
    day: s.day,
    guestName: guest.name,
    satisfaction: guest.satisfaction,
    text: reviewText(guest.satisfaction, critic),
    critic,
  });
  s.reviews = s.reviews.slice(0, 20);
  if (opts.late) {
    addScore(s, emit, RULES.score.checkoutMissed, "Départ non accompagné", { guestId });
  } else {
    const bonus = Math.max(0, guest.satisfaction - RULES.score.checkOutSatisfactionFrom);
    addScore(s, emit, RULES.score.checkOut + bonus, "Départ encaissé", { guestId, by });
  }
  if (critic) {
    emit({
      type: "notice",
      text: `${guest.name} était un critique incognito ! Son avis compte triple aujourd'hui.`,
    });
  }
  leave(s, guest);
  emit({ type: "checked-out", guestId, roomId: room?.id ?? "", total, by: by ?? undefined });
  return OK;
}
