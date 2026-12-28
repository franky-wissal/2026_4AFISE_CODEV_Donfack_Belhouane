import { CLARA, STAFF_FIRST_NAMES, STAFF_PITCH } from "./content";
import {
  answerDiscount,
  checkOut,
  staffCheckIn,
  staffHandKey,
  wantsDiscount,
  type Result,
} from "./desk";
import {
  cleanWc,
  doTask,
  inspectRoom,
  needsHousekeeping,
  pickLobbyTrash,
  remainingTasks,
  repairRoom,
  repairWasher,
  startWash,
} from "./housekeeping";
import {
  absNow,
  clamp,
  isBuilt,
  levelOf,
  nextId,
  pick,
  rand,
  setGuestState,
  spend,
  type Emit,
} from "./model";
import { completeRepair, REQUEST_ITEM, staffDeliver } from "./requests";
import { cook, ordersReady, ordersToCook, staffServe, staffTakeDish } from "./restaurant";
import { RULES } from "./rules";
import type { Candidate, Employee, Shift, SimState, StaffRole, StaffTask } from "./types";

/**
 * StaffService (local, M3.6): candidates, hiring, firing, salaries, shifts,
 * priorities and fatigue. Employees take the tasks of their role during their
 * shift and apply exactly the same rules as the director (they never give a
 * dirty room). The director can always do a task herself: the employee then
 * moves on. Points earned by an employee are halved (design §6.4).
 */
const fail = (reason: string): Result => ({ ok: false, reason });
const OK: Result = { ok: true };

export const ROLE_ORDER: StaffRole[] = [
  "receptionist",
  "housekeeper",
  "bellhop",
  "maintenance",
  "waiter",
  "cook",
];

/** Roles the player may hire now (level and required extension). */
export function unlockedRoles(s: SimState): StaffRole[] {
  const level = levelOf(s);
  return ROLE_ORDER.filter((role) => {
    const rule = RULES.staff.roles[role];
    return level >= rule.level && (!rule.requires || isBuilt(s, rule.requires));
  });
}

export function roleLockReason(s: SimState, role: StaffRole): string | null {
  const rule = RULES.staff.roles[role];
  if (levelOf(s) < rule.level) return `Niveau ${rule.level} requis`;
  if (rule.requires && !isBuilt(s, rule.requires)) return "Restaurant à construire";
  return null;
}

function makeCandidate(s: SimState, role: StaffRole, clara = false): Candidate {
  const rule = RULES.staff.roles[role];
  const speed =
    Math.round(
      (RULES.staff.speed.min + rand(s) * (RULES.staff.speed.max - RULES.staff.speed.min)) * 100,
    ) / 100;
  const friendliness = Math.round((0.3 + rand(s) * 0.7) * 100) / 100;
  const skill = (speed - 1) * 0.5 + (friendliness - 0.65) * 0.3;
  const spread = RULES.staff.salarySpread;
  const salary = Math.round((rule.salary * (1 + clamp(skill, -spread, spread))) / 100) * 100;
  const looks = rule.looks;
  return {
    id: nextId(s, "c"),
    name: clara
      ? CLARA.name
      : pick(
          s,
          STAFF_FIRST_NAMES.filter((n) => n !== CLARA.name),
        ),
    role,
    look: clara ? CLARA.look : (looks[Math.floor(rand(s) * looks.length)] ?? looks[0] ?? "guest-a"),
    speed: clara ? 1.05 : speed,
    friendliness: clara ? 0.85 : friendliness,
    salary: clara ? rule.salary : salary,
    hireFee: rule.hireFee,
    pitch: clara ? CLARA.pitch : pick(s, STAFF_PITCH[role]),
  };
}

/**
 * Fisher–Yates with the seeded generator. A random `sort` comparator would give
 * an order that depends on the JavaScript engine: the browser and the server
 * must draw exactly the same candidates.
 */
function shuffled<T>(s: SimState, items: readonly T[]): T[] {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand(s) * (i + 1));
    [list[i], list[j]] = [list[j] as T, list[i] as T];
  }
  return list;
}

/** New applications pinned on the staff board every morning. */
export function refreshCandidates(s: SimState): void {
  const roles = unlockedRoles(s);
  if (roles.length === 0) {
    s.candidates = [];
    return;
  }
  const list: Candidate[] = [];
  const claraHired = Object.values(s.staff).some((e) => e.name === CLARA.name);
  if (!claraHired && roles.includes("receptionist"))
    list.push(makeCandidate(s, "receptionist", true));
  // Each unlocked role gets a candidate before any role gets a second one.
  const pool = shuffled(s, roles);
  while (list.length < RULES.staff.candidatesPerDay) {
    const role = pool[list.length % pool.length] ?? "housekeeper";
    list.push(makeCandidate(s, role));
  }
  s.candidates = list;
}

export function hire(
  s: SimState,
  emit: Emit,
  candidateId: string,
  shift: Shift = "morning",
): Result {
  const candidate = s.candidates.find((c) => c.id === candidateId);
  if (!candidate) return fail("Cette candidature n'est plus disponible.");
  const lock = roleLockReason(s, candidate.role);
  if (lock) return fail(lock);
  if (s.money < candidate.hireFee)
    return fail("Trésorerie insuffisante pour les frais d'embauche.");
  spend(
    s,
    emit,
    `Embauche — ${candidate.name} (${RULES.staff.roles[candidate.role].label})`,
    candidate.hireFee,
  );
  const employee: Employee = {
    id: nextId(s, "e"),
    name: candidate.name,
    role: candidate.role,
    look: candidate.look,
    shift,
    speed: candidate.speed,
    friendliness: candidate.friendliness,
    salary: candidate.salary,
    hiredDay: s.day,
    startsDay: s.day + 1,
    energy: 100,
    task: null,
    priorities: {
      escort: true,
      publicAreas: candidate.role === "housekeeper",
      requests: candidate.role === "bellhop",
    },
    done: 0,
  };
  s.staff[employee.id] = employee;
  s.candidates = s.candidates.filter((c) => c.id !== candidateId);
  s.totals.hires += 1;
  emit({ type: "hired", employeeId: employee.id });
  emit({
    type: "notice",
    text: `${employee.name} est embauché(e) : arrivée demain matin (${RULES.staff.shifts[shift].label}).`,
  });
  return OK;
}

export function fire(s: SimState, emit: Emit, employeeId: string): Result {
  const employee = s.staff[employeeId];
  if (!employee) return fail("Employé inconnu.");
  releaseTask(s, employee);
  spend(s, emit, `Indemnité — ${employee.name}`, employee.salary * RULES.staff.severanceDays);
  delete s.staff[employeeId];
  emit({ type: "fired", employeeId });
  return OK;
}

export function setShift(s: SimState, employeeId: string, shift: Shift): Result {
  const employee = s.staff[employeeId];
  if (!employee) return fail("Employé inconnu.");
  employee.shift = shift;
  return OK;
}

export function setPriority(
  s: SimState,
  employeeId: string,
  key: keyof Employee["priorities"],
  value: boolean,
): Result {
  const employee = s.staff[employeeId];
  if (!employee) return fail("Employé inconnu.");
  employee.priorities[key] = value;
  return OK;
}

/* ------------------------------------------------------------ shifts and fatigue */

export function onShift(s: SimState, e: Employee): boolean {
  if (s.day < e.startsDay) return false;
  const shift = RULES.staff.shifts[e.shift];
  return s.minute >= shift.from && s.minute < shift.to;
}

/** Employees present in the hotel right now (on shift, or finishing a task). */
export function presentStaff(s: SimState): Employee[] {
  return Object.values(s.staff).filter((e) => onShift(s, e) || e.task !== null);
}

/** Speed of an employee now (skills and fatigue). */
export function workSpeed(e: Employee): number {
  const min = RULES.staff.minEnergySpeed;
  return e.speed * (min + (1 - min) * (e.energy / 100));
}

function minutesFor(e: Employee, base: number): number {
  return Math.max(1, Math.ceil(base / workSpeed(e)));
}

/** Daily salaries, paid at the summary for every employee already working. */
export function salaries(s: SimState): number {
  return Object.values(s.staff)
    .filter((e) => s.day >= e.startsDay)
    .reduce((sum, e) => sum + e.salary, 0);
}

export function paySalaries(s: SimState, emit: Emit): void {
  for (const e of Object.values(s.staff)) {
    if (s.day >= e.startsDay) spend(s, emit, `Salaire — ${e.name}`, e.salary);
  }
}

/** Morning: everybody is rested. */
export function restStaff(s: SimState): void {
  for (const e of Object.values(s.staff)) {
    e.energy = 100;
    e.task = null;
  }
}

/* ------------------------------------------------------------ tasks */

function busyWith(s: SimState, kind: StaffTask["kind"], ref: string | number): boolean {
  return Object.values(s.staff).some((e) => {
    const t = e.task;
    if (!t || t.kind !== kind) return false;
    switch (t.kind) {
      case "desk":
      case "escort":
        return t.guestId === ref;
      case "clean":
      case "repair":
        return t.roomId === ref;
      case "deliver":
        return t.requestId === ref;
      case "lobby-trash":
        return t.index === ref;
      case "cook":
      case "serve":
        return t.orderId === ref;
      default:
        return true;
    }
  });
}

export function releaseTask(s: SimState, e: Employee): void {
  const t = e.task;
  if (t?.kind === "serve") {
    const order = s.orders[t.orderId];
    if (order && order.status === "carried") {
      order.status = "ready";
      order.handledBy = null;
    }
  }
  if (t?.kind === "deliver") {
    const request = s.requests[t.requestId];
    if (request) request.handledBy = null;
  }
  e.task = null;
}

/** A room an employee can clean now (every remaining task is possible). */
function cleanableRoom(s: SimState): string | null {
  for (const id of s.roomOrder) {
    const room = s.rooms[id];
    if (!room || !needsHousekeeping(room) || busyWith(s, "clean", id)) continue;
    const tasks = remainingTasks(room);
    const needsLinen = tasks.includes("make-bed");
    const needsAmenities = tasks.includes("amenities");
    if (needsLinen && s.laundry.clean <= 0) continue;
    if (needsAmenities && s.stock.amenities <= 0) continue;
    return id;
  }
  return null;
}

function nextTask(s: SimState, e: Employee): StaffTask | null {
  const now = absNow(s);
  const m = RULES.staff.minutes;
  const until = (base: number) => now + minutesFor(e, base);
  switch (e.role) {
    case "receptionist": {
      // Any guest at the counter the director is not serving (two people can
      // work at the desk). A guest left waiting for a key the director has not
      // fetched is served too: the receptionist has the keys at hand.
      const guestId = s.queue.find((id) => {
        const g = s.guests[id];
        if (!g || s.desk?.guestId === id || busyWith(s, "desk", id)) return false;
        if (g.state === "awaiting-key") {
          return s.carrying?.kind !== "key" && g.waited >= RULES.staff.minutes.checkIn;
        }
        return g.state === "queued" || g.state === "checkout-queued";
      });
      if (!guestId) return null;
      const g = s.guests[guestId];
      return {
        kind: "desk",
        guestId,
        until: until(g?.state === "checkout-queued" ? m.checkOut : m.checkIn),
      };
    }
    case "housekeeper": {
      const roomId = cleanableRoom(s);
      if (roomId) return { kind: "clean", roomId, until: until(m.cleanRoom) };
      if (
        s.laundry.dirty >= 2 &&
        !s.laundry.washing &&
        !s.washerBroken &&
        !busyWith(s, "linen", 0)
      ) {
        return { kind: "linen", until: until(m.linen) };
      }
      if (e.priorities.publicAreas) return publicAreaTask(s, until);
      return null;
    }
    case "bellhop": {
      const guest = Object.values(s.guests).find(
        (g) => g.state === "checked-in" && !busyWith(s, "escort", g.id),
      );
      if (guest && e.priorities.escort) {
        setGuestState(guest, "to-room");
        return { kind: "escort", guestId: guest.id, until: now + RULES.time.walkTimeout };
      }
      if (e.priorities.requests) return deliveryTask(s, e, until);
      return null;
    }
    case "maintenance": {
      const broken = s.roomOrder.find((id) => s.rooms[id]?.broken && !busyWith(s, "repair", id));
      if (broken) return { kind: "repair", roomId: broken, until: until(m.repair) };
      if (s.washerBroken && !busyWith(s, "repair", "washer")) {
        return { kind: "repair", roomId: "washer", until: until(m.repair) };
      }
      return publicAreaTask(s, until);
    }
    case "cook": {
      const order = ordersToCook(s)[0];
      if (!order) return null;
      const result = cook(s, () => undefined, e.id);
      return result.ok && order.readyAt !== null
        ? { kind: "cook", orderId: order.id, until: order.readyAt }
        : null;
    }
    case "waiter": {
      if (ordersReady(s).length === 0) return null;
      const order = staffTakeDish(s, e.id);
      if (!order) return null;
      const base = order.where === "room" ? m.deliver : m.serve;
      return { kind: "serve", orderId: order.id, until: until(base) };
    }
  }
}

function publicAreaTask(s: SimState, until: (base: number) => number): StaffTask | null {
  const m = RULES.staff.minutes;
  if (s.publicAreas.wcDirt > 0 && !busyWith(s, "wc", 0)) return { kind: "wc", until: until(m.wc) };
  const index = s.publicAreas.lobbyTrash.find((i) => !busyWith(s, "lobby-trash", i));
  if (index !== undefined) return { kind: "lobby-trash", index, until: until(m.lobbyTrash) };
  return null;
}

function deliveryTask(s: SimState, e: Employee, until: (base: number) => number): StaffTask | null {
  const request = Object.values(s.requests)
    .filter((r) => r.status !== "done" && !r.handledBy && !busyWith(s, "deliver", r.id))
    .filter((r) => {
      const item = REQUEST_ITEM[r.kind];
      return item === "towels" || item === "pillow" || item === "water";
    })
    .sort((a, b) => a.createdAt - b.createdAt)[0];
  if (!request) return null;
  if (request.kind === "towels" && s.laundry.clean <= 0) return null;
  request.handledBy = e.id;
  request.status = request.status === "open" ? "accepted" : request.status;
  return { kind: "deliver", requestId: request.id, until: until(RULES.staff.minutes.deliver) };
}

/** Applies the effect of a finished task. */
function finishTask(s: SimState, emit: Emit, e: Employee, task: StaffTask): void {
  switch (task.kind) {
    case "desk": {
      const guest = s.guests[task.guestId];
      if (!guest || s.desk?.guestId === guest.id) return;
      if (guest.state === "queued") staffCheckIn(s, emit, guest.id, e.id);
      else if (guest.state === "awaiting-key" && s.carrying?.kind !== "key") {
        staffHandKey(s, emit, guest.id, e.id);
      } else if (guest.state === "checkout-queued") {
        if (wantsDiscount(guest)) answerDiscount(s, guest.id, e.friendliness >= 0.5);
        checkOut(s, emit, guest.id, { by: e.id });
      }
      return;
    }
    case "clean": {
      const room = s.rooms[task.roomId];
      if (!room) return;
      for (const t of remainingTasks(room)) doTask(s, emit, room.id, t, e.id);
      if (remainingTasks(room).length === 0) inspectRoom(s, emit, room.id, e.id);
      return;
    }
    case "linen":
      startWash(s, emit);
      return;
    case "deliver": {
      const request = s.requests[task.requestId];
      if (request && request.status !== "done") staffDeliver(s, emit, request.id, e.id);
      return;
    }
    case "escort":
      return;
    case "repair":
      if (task.roomId === "washer") repairWasher(s, emit);
      else if (repairRoom(s, task.roomId).ok) completeRepair(s, emit, task.roomId, e.id);
      return;
    case "wc":
      cleanWc(s, emit, e.id);
      return;
    case "lobby-trash":
      pickLobbyTrash(s, emit, task.index, e.id);
      return;
    case "cook":
      return; // the kitchen update turns the dish "ready"
    case "serve":
      staffServe(s, emit, task.orderId, e.id);
      return;
  }
}

/** One game minute of the whole staff. */
export function staffMinute(s: SimState, emit: Emit): void {
  const now = absNow(s);
  const fatigue =
    RULES.staff.fatiguePerWorkMinute *
    (isBuilt(s, "staff-room") ? RULES.staff.staffRoomFatigueFactor : 1);
  for (const e of Object.values(s.staff)) {
    if (s.day === e.startsDay && s.minute === RULES.staff.shifts[e.shift].from) {
      emit({ type: "staff-arrived", employeeId: e.id });
    }
    const task = e.task;
    if (task) {
      e.energy = Math.max(0, e.energy - fatigue);
      const escortDone = task.kind === "escort" && s.guests[task.guestId]?.state !== "to-room";
      if (now >= task.until || escortDone) {
        e.task = null;
        finishTask(s, emit, e, task);
        e.done += 1;
      }
      continue;
    }
    if (!onShift(s, e)) continue;
    e.task = nextTask(s, e);
  }
}

/** Short French description of what an employee is doing (staff board, HUD). */
export function taskText(s: SimState, e: Employee): string {
  if (s.day < e.startsDay) return "Arrive demain matin";
  const t = e.task;
  if (!t) return onShift(s, e) ? "Disponible" : "Hors service";
  switch (t.kind) {
    case "desk":
      return `Réception — ${s.guests[t.guestId]?.name ?? "client"}`;
    case "clean":
      return `Ménage — chambre ${t.roomId}`;
    case "linen":
      return "Lessive à la lingerie";
    case "deliver": {
      const r = s.requests[t.requestId];
      return r ? `Livraison — chambre ${r.roomId}` : "Livraison";
    }
    case "escort":
      return `Accompagne ${s.guests[t.guestId]?.name ?? "un client"}`;
    case "repair":
      return t.roomId === "washer" ? "Répare le lave-linge" : `Réparation — chambre ${t.roomId}`;
    case "wc":
      return "Toilettes publiques";
    case "lobby-trash":
      return "Propreté du hall";
    case "cook":
      return "En cuisine";
    case "serve":
      return "Service en salle";
  }
}
