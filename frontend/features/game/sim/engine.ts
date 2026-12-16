import * as build from "./build";
import { closeDay, startNextDay } from "./day";
import * as desk from "./desk";
import * as house from "./housekeeping";
import type { Emit } from "./model";
import * as requests from "./requests";
import * as restaurant from "./restaurant";
import * as staff from "./staff";
import { createSimState } from "./state";
import { guestAtDesk, guestLeft, stepMinute } from "./tick";
import type { CleanTask, Employee, Shift, SimEvent, SimState } from "./types";

/**
 * GameEngine — the port between the game (React + Phaser) and the hotel rules.
 *
 * M3 (decision D-G1, option A): a LOCAL engine running in the browser, "mode
 * démo". Each group of intents matches one backend service of the shared
 * contract (StayService, RoomService, ServiceRequestService, FinanceService…),
 * so that in M4 each group can be switched to the NestJS API one by one,
 * without touching the scenes or the components (see GAMEPLAY-DESIGN-PROPOSAL §10).
 *
 * The UI never changes the state itself: it only sends intents. Each intent is
 * applied to a copy of the state, then the new state is published.
 */
export type Result = desk.Result;

export interface GameEngine {
  getState(): SimState;
  subscribe(listener: () => void): () => void;
  onEvent(listener: (event: SimEvent) => void): () => void;
  /** Replaces the whole state (new game or loaded save). */
  load(state: SimState): void;
  newGame(seed?: number): void;

  /* Clock */
  advance(minutes: number): void;
  startNextDay(): void;

  /* World reports (walks done by the NPCs) */
  guestAtDesk(guestId: string): void;
  guestInRoom(guestId: string): void;
  guestLeft(guestId: string): void;

  /* StayService — reception */
  beginService(): Result;
  endService(): void;
  assignRoom(guestId: string, roomId: string): Result;
  refuseGuest(guestId: string): Result;
  takeKey(): Result;
  handKey(guestId: string): Result;
  sendToRoom(guestId: string, escort: boolean): Result;
  answerDiscount(guestId: string, grant: boolean): Result;
  checkOut(guestId: string): Result;
  sendToLounge(guestId: string, discount: boolean): Result;
  preAssign(reservationId: string, roomId: string): Result;
  unassign(reservationId: string): Result;

  /* RoomService — housekeeping and linen */
  doTask(roomId: string, task: CleanTask): Result;
  repair(roomId: string): Result;
  takeFromStore(item: house.ShelfItem): Result;
  putBack(): Result;
  startWash(): Result;
  cleanWc(): Result;
  pickLobbyTrash(index: number): Result;
  inspectRoom(roomId: string): Result;
  repairWasher(): Result;
  buyStock(kind: build.StockKind): Result;

  /* ServiceRequestService */
  acceptRequest(requestId: string): Result;
  deliver(requestId: string): Result;
  answerInfo(requestId: string, answer: number): Result;
  answerComplaint(requestId: string, answer: requests.ComplaintAnswer): Result;
  changeRoom(requestId: string, roomId: string): Result;

  /* StaffService (M3.6) */
  hire(candidateId: string, shift: Shift): Result;
  fire(employeeId: string): Result;
  setShift(employeeId: string, shift: Shift): Result;
  setPriority(employeeId: string, key: keyof Employee["priorities"], value: boolean): Result;

  /* ConstructionService (M3.7) */
  build(itemId: string): Result;
  upgradeRoom(roomId: string): Result;

  /* RestaurantService (M3.8) */
  cook(): Result;
  takeTray(): Result;
  serveTray(guestId: string): Result;
  guestAtTable(guestId: string): void;
}

export function createLocalEngine(initial: SimState = createSimState()): GameEngine {
  let state = initial;
  const listeners = new Set<() => void>();
  const eventListeners = new Set<(event: SimEvent) => void>();

  /**
   * Applies an intent to a copy of the state. A refused intent leaves the state
   * unchanged, unless `keepOnFailure` (a failed inspection is remembered).
   */
  function refreshCandidatesIfNewRoles(s: SimState): void {
    const roles = new Set(s.candidates.map((c) => c.role));
    if (staff.unlockedRoles(s).some((r) => !roles.has(r))) staff.refreshCandidates(s);
  }

  function run<T>(fn: (draft: SimState, emit: Emit) => T, keepOnFailure = false): T {
    const draft = structuredClone(state);
    const events: SimEvent[] = [];
    const result = fn(draft, (e) => events.push(e));
    // A new level can unlock a role: candidates for it are pinned on the board at once.
    if (events.some((e) => e.type === "level-up")) refreshCandidatesIfNewRoles(draft);
    const failed =
      typeof result === "object" && result !== null && "ok" in result && result.ok === false;
    if (!failed || keepOnFailure) {
      state = draft;
      listeners.forEach((l) => l());
    }
    events.forEach((e) => eventListeners.forEach((l) => l(e)));
    return result;
  }

  const engine: GameEngine = {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    onEvent(listener) {
      eventListeners.add(listener);
      return () => eventListeners.delete(listener);
    },
    load(next) {
      state = next;
      listeners.forEach((l) => l());
    },
    newGame(seed) {
      engine.load(createSimState(seed));
    },

    advance(minutes) {
      run((s, emit) => {
        for (let i = 0; i < minutes && s.phase === "running"; i++) stepMinute(s, emit);
      });
    },
    startNextDay: () => run((s, emit) => startNextDay(s, emit)),

    guestAtDesk: (id) => run((s, emit) => guestAtDesk(s, emit, id)),
    guestInRoom: (id) => void run((s, emit) => desk.guestInRoom(s, emit, id)),
    guestLeft: (id) => run((s) => guestLeft(s, id)),

    beginService: () => run((s) => desk.beginService(s)),
    endService: () => run((s) => desk.endService(s)),
    assignRoom: (g, r) => run((s, emit) => desk.assignRoom(s, emit, g, r)),
    refuseGuest: (g) => run((s, emit) => desk.refuseGuest(s, emit, g)),
    takeKey: () => run((s, emit) => desk.takeKey(s, emit)),
    handKey: (g) => run((s, emit) => desk.handKey(s, emit, g)),
    sendToRoom: (g, escort) => run((s) => desk.sendToRoom(s, g, escort)),
    answerDiscount: (g, grant) => run((s) => desk.answerDiscount(s, g, grant)),
    checkOut: (g) => run((s, emit) => desk.checkOut(s, emit, g)),
    sendToLounge: (g, discount) => run((s, emit) => desk.sendToLounge(s, emit, g, discount)),
    preAssign: (r, room) => run((s) => desk.preAssign(s, r, room)),
    unassign: (r) => run((s) => desk.unassign(s, r)),

    doTask: (roomId, task) => run((s, emit) => house.doTask(s, emit, roomId, task)),
    repair: (roomId) =>
      run((s, emit) => {
        const result = house.repairRoom(s, roomId);
        if (result.ok) requests.completeRepair(s, emit, roomId);
        return result;
      }),
    takeFromStore: (item) => run((s, emit) => house.takeFromStore(s, emit, item)),
    putBack: () => run((s, emit) => house.putBack(s, emit)),
    startWash: () => run((s, emit) => house.startWash(s, emit)),
    cleanWc: () => run((s, emit) => house.cleanWc(s, emit)),
    pickLobbyTrash: (i) => run((s, emit) => house.pickLobbyTrash(s, emit, i)),
    inspectRoom: (roomId) => run((s, emit) => house.inspectRoom(s, emit, roomId), true),
    repairWasher: () => run((s, emit) => house.repairWasher(s, emit)),
    buyStock: (kind) => run((s, emit) => build.buyStock(s, emit, kind)),

    acceptRequest: (id) => run((s) => requests.acceptRequest(s, id)),
    deliver: (id) => run((s, emit) => requests.deliver(s, emit, id)),
    answerInfo: (id, answer) => run((s, emit) => requests.answerInfo(s, emit, id, answer)),
    answerComplaint: (id, answer) =>
      run((s, emit) => requests.answerComplaint(s, emit, id, answer)),
    changeRoom: (id, roomId) => run((s, emit) => requests.changeRoom(s, emit, id, roomId)),

    hire: (id, shift) => run((s, emit) => staff.hire(s, emit, id, shift)),
    fire: (id) => run((s, emit) => staff.fire(s, emit, id)),
    setShift: (id, shift) => run((s) => staff.setShift(s, id, shift)),
    setPriority: (id, key, value) => run((s) => staff.setPriority(s, id, key, value)),

    build: (id) => run((s, emit) => build.order(s, emit, id)),
    upgradeRoom: (roomId) => run((s, emit) => build.upgradeRoom(s, emit, roomId)),

    cook: () => run((s, emit) => restaurant.cook(s, emit)),
    takeTray: () => run((s, emit) => restaurant.takeTray(s, emit)),
    serveTray: (g) => run((s, emit) => restaurant.serveTray(s, emit, g)),
    guestAtTable: (g) => void run((s, emit) => restaurant.guestAtTable(s, emit, g)),
  };
  return engine;
}

/** Test helper: closes the current day immediately. */
export function forceCloseDay(engine: GameEngine): void {
  const s = structuredClone(engine.getState());
  closeDay(s, () => undefined);
  engine.load(s);
}
