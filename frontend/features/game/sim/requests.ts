import { INFO_QUESTIONS } from "./content";
import type { Result } from "./desk";
import { absNow, addScore, changeSatisfaction, nextId, randInt, type Emit } from "./model";
import { RULES } from "./rules";
import type { CarriedKind, Guest, GuestRequest, RequestKind, SimState } from "./types";

/**
 * ServiceRequestService (local): guests ask for things from their room. The
 * director walks to the guest, listens, fetches what is needed and brings it.
 * Served in time: satisfaction and points; too late: both drop.
 */
const fail = (reason: string): Result => ({ ok: false, reason });
const OK: Result = { ok: true };

/** Item the director must bring for each kind (null: handled by talking or repairing). */
export const REQUEST_ITEM: Record<RequestKind, CarriedKind | null> = {
  towels: "towels",
  pillow: "pillow",
  water: "water",
  info: null,
  repair: null,
  complaint: null,
};

export function openRequestOf(s: SimState, guestId: string): GuestRequest | undefined {
  return Object.values(s.requests).find(
    (r) => r.guestId === guestId && (r.status === "open" || r.status === "accepted"),
  );
}

export function activeRequests(s: SimState): GuestRequest[] {
  return Object.values(s.requests)
    .filter((r) => r.status === "open" || r.status === "accepted")
    .sort((a, b) => a.createdAt - b.createdAt);
}

export function createRequest(
  s: SimState,
  emit: Emit,
  guest: Guest,
  kind: RequestKind,
): GuestRequest | null {
  if (!guest.roomId || openRequestOf(s, guest.id)) return null;
  const patience = randInt(s, RULES.patience.request.min, RULES.patience.request.max);
  const request: GuestRequest = {
    id: nextId(s, "q"),
    guestId: guest.id,
    roomId: guest.roomId,
    kind,
    createdAt: absNow(s),
    patience,
    patienceMax: patience,
    status: "open",
    detail: kind === "info" ? randInt(s, 0, INFO_QUESTIONS.length - 1) : 0,
  };
  s.requests[request.id] = request;
  guest.requestedOnDay = s.day;
  if (kind === "repair") {
    const room = s.rooms[guest.roomId];
    if (room) room.broken = "lamp";
  }
  emit({ type: "request-new", requestId: request.id });
  return request;
}

/** The director listened to the guest: the request is now in progress. */
export function acceptRequest(s: SimState, requestId: string): Result {
  const request = s.requests[requestId];
  if (!request || request.status !== "open") return fail("Aucune demande en attente.");
  request.status = "accepted";
  return OK;
}

function complete(s: SimState, emit: Emit, request: GuestRequest): void {
  const guest = s.guests[request.guestId];
  const onTime = request.patience > 0 && request.status !== "expired";
  request.status = "done";
  s.today.requestsDone += 1;
  if (onTime) s.today.requestsOnTime += 1;
  if (guest) {
    changeSatisfaction(
      guest,
      onTime ? RULES.satisfaction.requestOnTime : RULES.satisfaction.requestLate,
    );
  }
  addScore(s, emit, RULES.score.requestServed, "Demande traitée", { guestId: request.guestId });
  if (onTime) addScore(s, emit, RULES.score.requestOnTime, "Dans les temps");
  if (s.day === 1) s.tutorial.requestDone = true;
  emit({ type: "request-done", requestId: request.id, onTime });
}

function findServable(s: SimState, requestId: string): GuestRequest | undefined {
  const r = s.requests[requestId];
  return r && r.status !== "done" ? r : undefined;
}

/** Hands over the carried item (towels, pillow, water). */
export function deliver(s: SimState, emit: Emit, requestId: string): Result {
  const request = findServable(s, requestId);
  if (!request) return fail("Aucune demande à servir.");
  const item = REQUEST_ITEM[request.kind];
  if (!item) return fail("Cette demande ne se règle pas avec un objet.");
  if (s.carrying?.kind !== item) return fail("Vous n'avez pas ce qu'il faut en main.");
  s.carrying = null;
  emit({ type: "carry", kind: null });
  const guest = s.guests[request.guestId];
  if (request.kind === "towels") {
    const room = s.rooms[request.roomId];
    if (room) room.towelsClean = true;
    s.laundry.dirty += 1;
  }
  if (request.kind === "water" && guest) {
    guest.extras.push({ label: RULES.extras.water.label, amount: RULES.extras.water.price });
  }
  complete(s, emit, request);
  return OK;
}

export function answerInfo(s: SimState, emit: Emit, requestId: string, answer: number): Result {
  const request = findServable(s, requestId);
  if (!request || request.kind !== "info") return fail("Aucune question en attente.");
  const question = INFO_QUESTIONS[request.detail];
  const guest = s.guests[request.guestId];
  if (guest && question) {
    changeSatisfaction(
      guest,
      answer === question.good ? RULES.satisfaction.infoGood : RULES.satisfaction.infoBad,
    );
  }
  complete(s, emit, request);
  return OK;
}

export type ComplaintAnswer = "apology" | "gesture" | "ignore";

export function answerComplaint(
  s: SimState,
  emit: Emit,
  requestId: string,
  answer: ComplaintAnswer,
): Result {
  const request = findServable(s, requestId);
  if (!request || request.kind !== "complaint") return fail("Aucune réclamation en attente.");
  const guest = s.guests[request.guestId];
  if (!guest) return fail("Client inconnu.");
  if (answer === "ignore") {
    changeSatisfaction(guest, RULES.satisfaction.complaintIgnored);
    request.status = "done";
    emit({ type: "request-done", requestId, onTime: false });
    return OK;
  }
  if (answer === "gesture") {
    guest.discount = Math.max(guest.discount, RULES.discountShare);
    changeSatisfaction(guest, RULES.satisfaction.complaintGesture);
  } else {
    changeSatisfaction(guest, RULES.satisfaction.complaintApology);
  }
  addScore(s, emit, RULES.score.complaintResolved, "Réclamation apaisée", { guestId: guest.id });
  complete(s, emit, request);
  return OK;
}

/** Called after the lamp of the room was repaired. */
export function completeRepair(s: SimState, emit: Emit, roomId: string): void {
  const request = Object.values(s.requests).find(
    (r) => r.roomId === roomId && r.kind === "repair" && r.status !== "done",
  );
  if (request) complete(s, emit, request);
}

/** One game minute for every pending request. */
export function updateRequests(s: SimState, emit: Emit): void {
  for (const request of Object.values(s.requests)) {
    if (request.status !== "open" && request.status !== "accepted") continue;
    const guest = s.guests[request.guestId];
    if (!guest || guest.state === "leaving" || guest.state === "gone") {
      request.status = "done";
      continue;
    }
    request.patience -= 1;
    if (request.patience <= 0) {
      request.status = "expired";
      s.today.requestsExpired += 1;
      changeSatisfaction(guest, RULES.satisfaction.requestExpired);
      addScore(s, emit, RULES.score.requestExpired, "Demande oubliée", { guestId: guest.id });
      emit({ type: "request-expired", requestId: request.id });
    }
  }
}

/** Expired requests stay visible (and servable late) until the guest leaves. */
export function pendingOrLate(s: SimState): GuestRequest[] {
  return Object.values(s.requests).filter((r) => r.status !== "done");
}
