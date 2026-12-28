import type { InteractableId } from "../content/ids";
import { INTERACTIONS, type DialogueLine } from "../content/interactables";
import { getUserMessage, isApiError } from "@/lib/api/errors";
import type { GameSaveDto, PlayerDto } from "@/lib/shared";
import { recordCommands, stateChecksum } from "@shared/sim/commands";
import type { ServerSession, SyncStatus } from "../net/serverSession";
import {
  clearSave,
  parseSave,
  readSave,
  SAVE_VERSION,
  writeSave,
  type SaveData,
} from "../save/saveGame";
import {
  ARRIVAL_LINES,
  INFO_QUESTIONS,
  PROFILE_LABEL,
  REQUEST_LABEL,
  REQUEST_LINE,
} from "../sim/content";
import { projectLabel, type StockKind } from "../sim/build";
import { deskGuest, wantsDiscount } from "../sim/desk";
import { createLocalEngine, type GameEngine, type Result } from "../sim/engine";
import { taskDuration, washMinutes, type ShelfItem } from "../sim/housekeeping";
import { isBuilt } from "../sim/model";
import {
  openRequestOf,
  REQUEST_ITEM,
  roomChangeOptions,
  type ComplaintAnswer,
} from "../sim/requests";
import { RULES } from "../sim/rules";
import { createSimState } from "../sim/state";
import type { CarriedKind, Employee, Shift, SimEvent, SimState } from "../sim/types";
import { PORTALS, type AreaId } from "@/phaser/world/extensions";
import { fixtureRepair, fixtureTask, parseTarget, type Target } from "../world/targets";
import {
  applyCheck,
  applyEvent,
  applyInteraction,
  FIRST_MISSION,
  missionById,
  nextMission,
  startMission,
  type MissionDefinition,
  type MissionProgress,
  type MissionStep,
  type MissionUpdate,
} from "./mission";

/**
 * Game UI state shared by React (HUD, menus) and Phaser (world).
 * Framework-free: React reads it with useSyncExternalStore, the Phaser scene
 * subscribes to it and listens to its events. All discrete keys (E, Échap,
 * Entrée, Espace, T) are routed here so that a key is never handled twice.
 *
 * The hotel itself (time, money, rooms, guests…) lives in the GameEngine
 * (`store.engine`); `state.sim` is its latest snapshot. The UI only sends
 * intents to the engine.
 */
export type GamePhase = "loading" | "title" | "playing";

export type ChoiceAction =
  | { type: "escort"; guestId: string; escort: boolean }
  | { type: "discount"; guestId: string; grant: boolean }
  | { type: "refuse"; guestId: string }
  | { type: "accept-request"; requestId: string }
  | { type: "info"; requestId: string; answer: number }
  | { type: "complaint"; requestId: string; answer: ComplaintAnswer }
  | { type: "change-room"; requestId: string; roomId: string }
  | { type: "take"; item: ShelfItem }
  | { type: "put-back" }
  | { type: "close" };

export interface Choice {
  label: string;
  action: ChoiceAction;
  /** Reason shown when the choice cannot be taken. */
  disabled?: string;
}

export type Overlay =
  | { kind: "pause" }
  | { kind: "panel"; id: InteractableId }
  | {
      kind: "dialogue";
      id: string;
      lines: DialogueLine[];
      index: number;
      /** Offered on the last line. */
      choices?: Choice[];
    }
  /** Check-in: choose a room for the guest at the desk. */
  | { kind: "desk"; guestId: string }
  /** Check-out: the bill of the guest at the desk. */
  | { kind: "invoice"; guestId: string }
  | { kind: "summary" }
  | { kind: "gameover" }
  | null;

export interface Toast {
  id: number;
  tone: "objective" | "mission" | "info" | "alert";
  title: string;
  text: string;
}

export interface FeedItem {
  id: number;
  text: string;
  /** Points or cents; sign gives the colour. */
  value: number;
  unit: "pts" | "money";
}

export interface GameSettings {
  showControls: boolean;
  showQuestMarkers: boolean;
  lighting: boolean;
  /** Synthesized sound effects (M3.10). */
  sound: boolean;
  /** Fewer animations (camera shakes, confetti, bobbing). */
  reducedMotion: boolean;
}

/** A timed action of the director (cleaning, repairing…): she stands still meanwhile. */
export interface Work {
  key: string;
  label: string;
  durationMs: number;
}

/** Real-time link with the hotel server (lib/realtime). */
export type ServerLink = "connecting" | "online" | "offline";

export interface GameState {
  /** Signed-in player: the game is then played on the server. Null = demo mode. */
  account: PlayerDto | null;
  /** Are the last actions stored by the server? */
  sync: SyncStatus;
  /** Waiting for the server (title screen). */
  busy: boolean;
  /** State of the WebSocket connection to the backend. */
  server: ServerLink;
  phase: GamePhase;
  overlay: Overlay;
  focus: string | null;
  mission: MissionProgress;
  toasts: Toast[];
  feed: FeedItem[];
  settings: GameSettings;
  /** Mirrors of the simulation clock (kept for the clock widgets). */
  day: number;
  minute: number;
  sim: SimState;
  /** Time multiplier chosen by the player (T key). */
  speed: number;
  work: Work | null;
  /** A save exists in this browser (title screen offers "Continuer"). */
  hasSave: boolean;
  lastSavedAt: string | null;
  /** Data URLs of character portraits, generated by the game at boot. */
  portraits: Record<string, string>;
}

export type GameEvent =
  | { type: "started" }
  | { type: "loaded"; player: { x: number; y: number } }
  | { type: "returned-to-title" }
  | { type: "interacted"; id: string }
  | { type: "objective-completed"; step: MissionStep }
  | { type: "mission-completed"; missionId: string }
  | { type: "sim"; event: SimEvent }
  | { type: "work-done"; key: string }
  /** The director takes a portal (restaurant door, elevator). */
  | { type: "travel"; to: { x: number; y: number }; area: AreaId };

type Listener = () => void;
type EventListener = (event: GameEvent) => void;

export const START_MINUTE = RULES.time.dayStart;

export function initialGameState(
  mission: MissionDefinition = FIRST_MISSION,
  sim: SimState = createSimState(1),
): GameState {
  return {
    phase: "loading",
    overlay: null,
    focus: null,
    mission: startMission(mission),
    toasts: [],
    feed: [],
    settings: {
      showControls: true,
      showQuestMarkers: true,
      lighting: true,
      sound: true,
      reducedMotion: false,
    },
    day: sim.day,
    minute: sim.minute,
    sim,
    speed: 1,
    work: null,
    hasSave: false,
    lastSavedAt: null,
    portraits: {},
    server: "offline",
    account: null,
    sync: "saved",
    busy: false,
  };
}

export interface GameStoreOptions {
  mission?: MissionDefinition;
  engine?: GameEngine;
  /** Use localStorage saves (off in unit tests unless asked). */
  saves?: boolean;
  /** Link with the hotel server (accounts, online games). */
  session?: ServerSession;
}

export function createGameStore(options: GameStoreOptions = {}) {
  const session = options.session;
  const localEngine = options.engine ?? createLocalEngine(createSimState(Date.now()));
  // Online, every command is also sent to the server (ignored in demo mode).
  const engine: GameEngine = session ? recordCommands(localEngine, session.record) : localEngine;
  const saves = options.saves ?? true;
  let state = initialGameState(options.mission ?? FIRST_MISSION, engine.getState());
  let seq = 0;
  let lastAutosaveHour = -1;
  const listeners = new Set<Listener>();
  const eventListeners = new Set<EventListener>();
  /** Director's feet, reported every frame by the scene (not reactive). */
  const player = { x: 0, y: 0 };

  const set = (patch: Partial<GameState>) => {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  };
  const emit = (event: GameEvent) => eventListeners.forEach((l) => l(event));
  const toast = (tone: Toast["tone"], title: string, text: string) => {
    seq += 1;
    set({ toasts: [...state.toasts, { id: seq, tone, title, text }].slice(-5) });
  };
  const feed = (text: string, value: number, unit: FeedItem["unit"]) => {
    seq += 1;
    set({ feed: [...state.feed, { id: seq, text, value, unit }].slice(-6) });
  };
  const missionDef = () => missionById(state.mission.missionId);

  /* ------------------------------------------------------------ missions */

  const applyMission = (update: MissionUpdate) => {
    if (!update.completedStep) return;
    const def = missionDef();
    set({ mission: update.progress });
    emit({ type: "objective-completed", step: update.completedStep });
    if (!update.missionCompleted) {
      toast("objective", "Objectif accompli", update.completedStep.label);
      return;
    }
    toast("mission", `Mission accomplie : ${def.title}`, def.completionText);
    emit({ type: "mission-completed", missionId: def.id });
    const next = nextMission(def);
    if (next) set({ mission: startMission(next) });
  };
  const missionEvent = (key: string) => applyMission(applyEvent(missionDef(), state.mission, key));

  /* ------------------------------------------------------------ engine */

  const roomOf = (guestId: string) => state.sim.guests[guestId]?.roomId ?? "?";

  const onSimEvent = (event: SimEvent) => {
    const sim = engine.getState();
    switch (event.type) {
      case "guest-arrived": {
        const guest = sim.guests[event.guestId];
        if (guest && guest.state === "queued") {
          toast("info", "Réception", `${guest.name} attend au comptoir.`);
        }
        break;
      }
      case "bell": {
        const guest = sim.guests[event.guestId];
        toast("alert", "Ding !", `${guest?.name ?? "Un client"} sonne au comptoir.`);
        break;
      }
      case "score":
        feed(event.reason, event.delta, "pts");
        break;
      case "money":
        feed(event.reason, event.delta, "money");
        break;
      case "request-new": {
        const request = sim.requests[event.requestId];
        if (request) {
          toast("alert", `Chambre ${request.roomId}`, `Demande : ${REQUEST_LABEL[request.kind]}`);
        }
        break;
      }
      case "request-expired": {
        const request = sim.requests[event.requestId];
        if (request)
          toast("alert", "Demande oubliée", `Chambre ${request.roomId} : le client est mécontent.`);
        break;
      }
      case "guest-left":
        if (event.reason === "unserved") {
          toast("alert", "Client parti", "Personne ne l'a accueilli à temps.");
        }
        break;
      case "notice":
        toast("info", "Hôtel", event.text);
        break;
      case "room-ready": {
        const by = event.by ? sim.staff[event.by]?.name : undefined;
        toast(
          "info",
          "Chambre prête",
          `La chambre ${event.roomId} est de nouveau disponible${by ? ` (${by})` : ""}.`,
        );
        break;
      }
      case "inspection-failed":
        toast(
          "alert",
          `Inspection — chambre ${event.roomId}`,
          `Oublis : ${event.missing.join(", ").toLowerCase()}.`,
        );
        break;
      case "lounge": {
        const guest = sim.guests[event.guestId];
        toast("info", "Salon", `${guest?.name ?? "Le client"} patiente au salon du hall.`);
        break;
      }
      case "hired":
        break; // the notice of the hire says when the employee arrives
      case "staff-arrived": {
        const employee = sim.staff[event.employeeId];
        if (employee) {
          toast(
            "objective",
            "Nouvelle recrue",
            `${employee.name} (${RULES.staff.roles[employee.role].label}) prend son service.`,
          );
        }
        break;
      }
      case "fired":
        toast("info", "Personnel", "Le contrat est terminé ; l'indemnité a été versée.");
        break;
      case "built":
        toast("mission", "Travaux terminés", `${projectLabel(event.projectId)} : c'est prêt !`);
        break;
      case "order-new": {
        const order = sim.orders[event.orderId];
        if (order) {
          toast(
            "alert",
            "Commande",
            order.where === "room"
              ? `Chambre ${order.roomId} : ${order.dish}.`
              : `Table ${(order.table ?? 0) + 1} : ${order.dish}.`,
          );
        }
        break;
      }
      case "order-ready": {
        const order = sim.orders[event.orderId];
        if (order) toast("info", "Au passe", `${order.dish} est prêt à servir.`);
        break;
      }
      case "objective-done": {
        const objective = sim.objectives.find((o) => o.id === event.objectiveId);
        if (objective) toast("objective", "Objectif du jour", objective.label);
        break;
      }
      case "random-event":
        toast("alert", "Événement", event.text);
        break;
      case "level-up":
        toast("mission", `Niveau ${event.level} !`, "Votre talent de directrice est reconnu.");
        break;
      case "day-summary":
        set({ overlay: { kind: "summary" }, work: null });
        break;
      case "bankrupt":
        set({ overlay: { kind: "gameover" }, work: null });
        break;
      default:
    }
    if (
      event.type === "checked-in" ||
      event.type === "in-room" ||
      event.type === "request-done" ||
      event.type === "checked-out" ||
      event.type === "room-ready" ||
      event.type === "day-summary" ||
      event.type === "hired" ||
      event.type === "built" ||
      event.type === "order-served" ||
      event.type === "objective-done" ||
      event.type === "lounge"
    ) {
      missionEvent(event.type);
    }
    emit({ type: "sim", event });
  };

  engine.subscribe(() => {
    const sim = engine.getState();
    set({ sim, day: sim.day, minute: sim.minute });
    applyMission(applyCheck(missionDef(), state.mission, sim));
  });
  engine.onEvent(onSimEvent);

  /** Runs an engine intent; shows the reason when it is refused. */
  const attempt = (result: Result, title = "Impossible"): boolean => {
    if (!result.ok) toast("alert", title, result.reason);
    return result.ok;
  };

  /* ------------------------------------------------------------ saving */

  const clientData = () => ({
    player: { ...player },
    mission: state.mission,
    speed: state.speed,
  });

  /** Shows a saved game (of this browser or of the server). */
  const openSave = (data: SaveData) => {
    pendingDesk = null;
    engine.load(data.sim);
    set({
      phase: "playing",
      overlay:
        data.sim.phase === "summary"
          ? { kind: "summary" }
          : data.sim.phase === "bankrupt"
            ? { kind: "gameover" }
            : null,
      mission: data.mission,
      speed: RULES.time.speeds.includes(data.speed as 1) ? data.speed : 1,
      work: null,
      toasts: [],
      feed: [],
    });
    lastAutosaveHour = Math.floor(data.sim.minute / 60);
    emit({ type: "loaded", player: data.player });
  };

  /** First morning of a hotel, already loaded in the engine. */
  const openNewHotel = () => {
    pendingDesk = null;
    set({ phase: "playing", overlay: null, work: null, toasts: [], feed: [] });
    lastAutosaveHour = -1;
    emit({ type: "started" });
    toast(
      "objective",
      "Jour 1 — 07:00",
      "Bienvenue, directrice ! Votre hôtel ouvre ses portes. Consultez le registre de la réception.",
    );
  };

  const openServerGame = (save: GameSaveDto) => {
    const data = parseSave({
      version: SAVE_VERSION,
      savedAt: save.savedAt,
      sim: save.state,
      ...save.client,
    });
    if (data) {
      openSave(data);
      return;
    }
    // No interface data yet: the game was created but never played.
    engine.load(save.state);
    set({ mission: startMission(FIRST_MISSION) });
    openNewHotel();
  };

  /** Runs a request of the title screen; a second one waits for the first. */
  const online = async (task: () => Promise<void>): Promise<string | null> => {
    if (state.busy) return null;
    set({ busy: true });
    try {
      await task();
      return null;
    } catch (error) {
      if (state.account && isApiError(error) && error.status === 401) {
        session?.forget();
        signedOut();
      }
      return getUserMessage(error);
    } finally {
      set({ busy: false });
    }
  };

  const playOnline = async (load: (s: ServerSession) => Promise<GameSaveDto | null>) => {
    if (!session) return;
    const error = await online(async () => {
      const save = await load(session);
      set({ hasSave: save !== null });
      if (!save) return;
      openServerGame(save);
      const { day } = save.state;
      if (save.client) toast("info", "Partie chargée", `Jour ${day}, reprise de votre partie.`);
    });
    if (error) toast("alert", "Serveur de l'hôtel", error);
  };

  const signedIn = async (account: PlayerDto) => {
    const hasSave = await session!.hasGame();
    set({ account, hasSave, lastSavedAt: null });
  };

  const signedOut = () =>
    set({
      account: null,
      sync: "saved",
      lastSavedAt: null,
      hasSave: saves && readSave() !== null,
    });

  const leaveGame = () => {
    set({ phase: "title", overlay: null, focus: null, work: null });
    emit({ type: "returned-to-title" });
  };

  session?.bind({
    checksum: () => stateChecksum(engine.getState()),
    client: clientData,
    onSync: (sync, savedAt) => {
      if (savedAt) set({ sync, lastSavedAt: savedAt });
      else if (state.sync !== sync) set({ sync });
    },
    onReload: (save) => {
      if (state.phase !== "playing") return;
      openServerGame(save);
      toast("alert", "Partie resynchronisée", "La dernière version du serveur a été rechargée.");
    },
    onStopped: (reason) => {
      if (state.phase === "playing") leaveGame();
      if (reason === "signed-out") {
        signedOut();
        toast("alert", "Session expirée", "Reconnectez-vous pour reprendre votre partie.");
      } else {
        toast("alert", "Partie ouverte ailleurs", "Elle continue sur un autre appareil.");
      }
    },
  });

  const save = (): boolean => {
    if (state.phase !== "playing") return false;
    if (state.account) {
      void session?.flush();
      return true;
    }
    if (!saves) return false;
    const ok = writeSave({ sim: engine.getState(), ...clientData() });
    if (ok) set({ hasSave: true, lastSavedAt: new Date().toISOString() });
    return ok;
  };

  /* ------------------------------------------------------------ dialogues */

  const guestLine = (guestId: string, text: string): DialogueLine => {
    const guest = state.sim.guests[guestId];
    return {
      text,
      name: guest?.name ?? "Client",
      role: guest ? PROFILE_LABEL[guest.profile] : "",
      portrait: guest?.look,
    };
  };

  const openDialogue = (id: string, lines: DialogueLine[], choices?: Choice[]) => {
    set({ overlay: { kind: "dialogue", id, lines, index: 0, choices } });
    emit({ type: "interacted", id });
  };

  const talkToGuest = (guestId: string) => {
    const sim = state.sim;
    const guest = sim.guests[guestId];
    if (!guest) return;
    const tray = sim.carrying?.kind === "tray" ? sim.orders[sim.carrying.orderId ?? ""] : undefined;
    if (tray && tray.guestId === guestId) {
      if (attempt(engine.serveTray(guestId))) {
        openDialogue(`guest:${guestId}`, [guestLine(guestId, "Ça a l'air délicieux, merci !")]);
      }
      return;
    }
    if (guest.state === "lounge") {
      openDialogue(`guest:${guestId}`, [
        guestLine(
          guestId,
          guest.loungePatience > RULES.patience.lounge / 2
            ? "Je patiente, ce salon est agréable. Ma chambre sera bientôt prête ?"
            : "Cela commence à faire long… J'espère que ma chambre est enfin prête !",
        ),
      ]);
      return;
    }
    if (guest.state === "dining") {
      const order = Object.values(sim.orders).find(
        (o) => o.guestId === guestId && o.status !== "served",
      );
      openDialogue(`guest:${guestId}`, [
        guestLine(
          guestId,
          order
            ? `J'ai commandé : ${order.dish.toLowerCase()}. Ce sera long ?`
            : "Un vrai régal, mes compliments au chef !",
        ),
      ]);
      return;
    }
    const request =
      openRequestOf(sim, guestId) ??
      Object.values(sim.requests).find((r) => r.guestId === guestId && r.status === "expired");
    if (guest.state === "checked-in" || guest.state === "to-room") {
      openDialogue(
        `guest:${guestId}`,
        [guestLine(guestId, "Je vous suis, montrez-moi le chemin !")],
        [
          { label: "Venez, je vous accompagne", action: { type: "escort", guestId, escort: true } },
          {
            label: "Chambre au bout du couloir ouest",
            action: { type: "escort", guestId, escort: false },
          },
        ],
      );
      return;
    }
    if (!request) {
      const mood =
        guest.satisfaction >= 75
          ? "Tout est parfait, merci beaucoup !"
          : guest.satisfaction >= 50
            ? "Ça va, merci. L'hôtel est agréable."
            : "Franchement, je m'attendais à mieux…";
      openDialogue(`guest:${guestId}`, [guestLine(guestId, mood)]);
      return;
    }
    const item = REQUEST_ITEM[request.kind];
    if (item) {
      if (state.sim.carrying?.kind === item) {
        const ok = attempt(engine.deliver(request.id));
        if (ok)
          openDialogue(`guest:${guestId}`, [guestLine(guestId, "Merci beaucoup, c'est parfait !")]);
        return;
      }
      openDialogue(
        `guest:${guestId}`,
        [guestLine(guestId, REQUEST_LINE[request.kind])],
        request.status === "open"
          ? [
              {
                label: "Je vous apporte ça tout de suite",
                action: { type: "accept-request", requestId: request.id },
              },
            ]
          : undefined,
      );
      return;
    }
    if (request.kind === "info") {
      const question = INFO_QUESTIONS[request.detail] ?? INFO_QUESTIONS[0];
      openDialogue(
        `guest:${guestId}`,
        [guestLine(guestId, question?.question ?? "")],
        (question?.answers ?? []).map((label, answer) => ({
          label,
          action: { type: "info", requestId: request.id, answer },
        })),
      );
      return;
    }
    if (request.kind === "meal") {
      openDialogue(`guest:${guestId}`, [
        guestLine(guestId, REQUEST_LINE.meal),
        {
          text: isBuilt(sim, "restaurant")
            ? "La commande est partie en cuisine : préparez-la au fourneau, puis apportez le plateau."
            : "Le restaurant n'est pas encore ouvert.",
        },
      ]);
      return;
    }
    if (request.kind === "room-change") {
      const options = roomChangeOptions(sim, request.id).slice(0, 3);
      openDialogue(
        `guest:${guestId}`,
        [guestLine(guestId, REQUEST_LINE["room-change"])],
        [
          ...options.map((room) => ({
            label: `Je vous installe en chambre ${room.number}`,
            action: { type: "change-room" as const, requestId: request.id, roomId: room.id },
          })),
          {
            label: options.length
              ? "Je vous offre 10 % sur votre séjour"
              : "Tout est complet : je vous offre 10 %",
            action: { type: "complaint", requestId: request.id, answer: "gesture" },
          },
          {
            label: "Je n'y peux rien",
            action: { type: "complaint", requestId: request.id, answer: "ignore" },
          },
        ],
      );
      return;
    }
    if (request.kind === "complaint") {
      openDialogue(
        `guest:${guestId}`,
        [guestLine(guestId, REQUEST_LINE.complaint)],
        [
          {
            label: "Je suis sincèrement désolée",
            action: { type: "complaint", requestId: request.id, answer: "apology" },
          },
          {
            label: "Je vous offre 10 % sur votre séjour",
            action: { type: "complaint", requestId: request.id, answer: "gesture" },
          },
          {
            label: "Je n'y peux rien",
            action: { type: "complaint", requestId: request.id, answer: "ignore" },
          },
        ],
      );
      return;
    }
    // Repair: the lamp is fixed at the nightstand.
    openDialogue(
      `guest:${guestId}`,
      [guestLine(guestId, REQUEST_LINE.repair)],
      request.status === "open"
        ? [
            {
              label: "Je regarde ça immédiatement",
              action: { type: "accept-request", requestId: request.id },
            },
          ]
        : undefined,
    );
  };

  /* ------------------------------------------------------------ desk */

  const serveDesk = () => {
    const sim = state.sim;
    const guest = deskGuest(sim);
    if (!guest) return;
    if (guest.state === "awaiting-key") {
      if (sim.carrying?.kind !== "key") {
        toast("info", "La clé", "Prenez la clé sur le tableau, derrière le comptoir.");
        return;
      }
      if (!attempt(engine.handKey(guest.id))) return;
      const roomId = roomOf(guest.id);
      openDialogue(
        `guest:${guest.id}`,
        [guestLine(guest.id, `Merci ! Chambre ${roomId}… Par où dois-je aller ?`)],
        [
          {
            label: "Suivez-moi, je vous accompagne",
            action: { type: "escort", guestId: guest.id, escort: true },
          },
          {
            label: "Au fond du couloir, à gauche du hall",
            action: { type: "escort", guestId: guest.id, escort: false },
          },
        ],
      );
      return;
    }
    if (!attempt(engine.beginService())) return;
    if (guest.state === "checkout-queued") {
      if (wantsDiscount(guest)) {
        set({
          overlay: {
            kind: "dialogue",
            id: `guest:${guest.id}`,
            index: 0,
            lines: [
              guestLine(guest.id, "Vu le service, j'espère que vous ferez un geste sur la note…"),
            ],
            choices: [
              {
                label: "Accorder 10 % de remise",
                action: { type: "discount", guestId: guest.id, grant: true },
              },
              {
                label: "Refuser poliment",
                action: { type: "discount", guestId: guest.id, grant: false },
              },
            ],
          },
        });
        return;
      }
      set({ overlay: { kind: "invoice", guestId: guest.id } });
      return;
    }
    const booking = guest.reservationId ? sim.reservations[guest.reservationId] : undefined;
    openDialogue(`guest:${guest.id}`, [
      guestLine(guest.id, ARRIVAL_LINES[guest.profile]),
      guestLine(
        guest.id,
        booking
          ? `J'ai réservé au nom de ${guest.name}, ${guest.nights} nuit${guest.nights > 1 ? "s" : ""}.`
          : `Je n'ai pas réservé… Auriez-vous une chambre pour ${guest.nights} nuit${guest.nights > 1 ? "s" : ""} ?`,
      ),
    ]);
    // After the greeting, the room choice opens (see advanceDialogue).
    pendingDesk = guest.id;
  };
  let pendingDesk: string | null = null;

  /* ------------------------------------------------------------ actions */

  const runChoice = (action: ChoiceAction) => {
    set({ overlay: null });
    switch (action.type) {
      case "escort":
        engine.sendToRoom(action.guestId, action.escort);
        if (action.escort)
          toast("info", "Accompagnement", "Le client vous suit : guidez-le jusqu'à sa chambre.");
        break;
      case "discount":
        engine.answerDiscount(action.guestId, action.grant);
        set({ overlay: { kind: "invoice", guestId: action.guestId } });
        break;
      case "refuse":
        engine.refuseGuest(action.guestId);
        break;
      case "accept-request": {
        engine.acceptRequest(action.requestId);
        const request = engine.getState().requests[action.requestId];
        if (request) {
          const where: Partial<Record<CarriedKind, string>> = {
            towels: "Des serviettes propres sont à la lingerie.",
            pillow: "Les oreillers sont rangés à la lingerie.",
            water: "Les bouteilles sont dans le réfrigérateur de la lingerie.",
          };
          const item = REQUEST_ITEM[request.kind];
          toast(
            "info",
            REQUEST_LABEL[request.kind],
            item ? (where[item] ?? "") : "Réparez la lampe sur la table de chevet.",
          );
        }
        break;
      }
      case "info":
        engine.answerInfo(action.requestId, action.answer);
        break;
      case "complaint":
        engine.answerComplaint(action.requestId, action.answer);
        break;
      case "change-room":
        if (attempt(engine.changeRoom(action.requestId, action.roomId))) {
          toast(
            "info",
            "Changement de chambre",
            `La chambre quittée est à nettoyer ; le client rejoint la ${action.roomId}.`,
          );
        }
        break;
      case "take":
        attempt(engine.takeFromStore(action.item));
        break;
      case "put-back":
        attempt(engine.putBack());
        break;
      case "close":
        break;
    }
  };

  const activateTarget = (target: Target) => {
    const sim = state.sim;
    switch (target.kind) {
      case "static": {
        const id = target.id;
        const portal =
          id === "restaurant-door"
            ? PORTALS.find((p) => p.id === "restaurant")
            : id === "elevator"
              ? PORTALS.find((p) => p.id === "elevator")
              : undefined;
        if (portal && isBuilt(sim, portal.requires)) {
          emit({
            type: "travel",
            to: portal.b,
            area: portal.id === "restaurant" ? "restaurant" : "floor1",
          });
          emit({ type: "interacted", id });
          missionEvent(portal.id === "restaurant" ? "enter-restaurant" : "enter-floor1");
          return;
        }
        const interaction = INTERACTIONS[id];
        const update = applyInteraction(missionDef(), state.mission, id);
        const overlay: Overlay =
          interaction.kind === "dialogue"
            ? { kind: "dialogue", id, lines: interaction.lines(state.mission), index: 0 }
            : { kind: "panel", id };
        set({ overlay });
        emit({ type: "interacted", id });
        applyMission(update);
        return;
      }
      case "desk":
        serveDesk();
        return;
      case "key-rack":
        if (sim.carrying?.kind === "key") attempt(engine.putBack());
        else if (sim.pendingKey) attempt(engine.takeKey());
        // Nothing to take: the key rack shows the rooms and their state.
        else set({ overlay: { kind: "panel", id: "ledger" } });
        emit({ type: "interacted", id: "key-rack" });
        return;
      case "guest":
        talkToGuest(target.guestId);
        return;
      case "fixture": {
        if (fixtureRepair(sim, target.roomId, target.fixture)) {
          set({
            work: {
              key: `fixture:${target.roomId}:${target.fixture}`,
              label: "Réparation…",
              durationMs: taskDuration("repair"),
            },
          });
          return;
        }
        const task = fixtureTask(sim, target.roomId, target.fixture);
        if (!task) return;
        if ((task === "make-bed" || task === "towels") && sim.carrying?.kind !== "linen") {
          toast(
            "info",
            "Linge propre",
            "Prenez un kit de linge propre sur l'étagère de la lingerie.",
          );
          return;
        }
        set({
          work: {
            key: `fixture:${target.roomId}:${target.fixture}`,
            label: "Ménage…",
            durationMs: taskDuration(task),
          },
        });
        return;
      }
      case "linen-shelf": {
        const carrying = sim.carrying;
        const choices: Choice[] = carrying
          ? [{ label: "Reposer ce que je porte", action: { type: "put-back" } }]
          : [
              {
                label: "Un kit de linge (draps + serviettes)",
                action: { type: "take", item: "linen" },
                disabled: sim.laundry.clean > 0 ? undefined : "plus de linge propre",
              },
              {
                label: "Des serviettes propres (demande client)",
                action: { type: "take", item: "towels" },
                disabled: sim.laundry.clean > 0 ? undefined : "plus de linge propre",
              },
              { label: "Un oreiller", action: { type: "take", item: "pillow" } },
            ];
        choices.push({ label: "Rien", action: { type: "close" } });
        openDialogue(
          "linen-shelf",
          [
            {
              text: `Lingerie — ${sim.laundry.clean} kit(s) propre(s), ${sim.laundry.dirty} sale(s)${sim.laundry.washing ? `, ${sim.laundry.washing.count} en machine` : ""}.`,
            },
          ],
          choices,
        );
        return;
      }
      case "washer":
        if (sim.washerBroken) {
          set({
            work: {
              key: "washer",
              label: "Réparation…",
              durationMs: taskDuration("washer-repair"),
            },
          });
          return;
        }
        if (attempt(engine.startWash())) {
          toast(
            "info",
            "Lessive lancée",
            `Le linge sera propre dans ${washMinutes(engine.getState())} minutes.`,
          );
          missionEvent("wash");
        }
        return;
      case "stove":
        if (!sim.orders || !Object.values(sim.orders).some((o) => o.status === "ordered")) {
          toast("info", "Cuisine", "Aucune commande en attente.");
          return;
        }
        set({ work: { key: "stove", label: "Cuisine…", durationMs: taskDuration("cook") } });
        return;
      case "pass": {
        if (!attempt(engine.takeTray())) return;
        const carried = engine.getState().carrying;
        const order = carried?.orderId ? engine.getState().orders[carried.orderId] : undefined;
        if (order) {
          toast(
            "info",
            order.dish,
            order.where === "room"
              ? `Montez le plateau en chambre ${order.roomId}.`
              : `Servez la table ${(order.table ?? 0) + 1}.`,
          );
        }
        return;
      }
      case "exit": {
        const portal = PORTALS.find((p) => p.id === target.portal);
        if (portal) emit({ type: "travel", to: portal.a, area: "ground" });
        return;
      }
      case "door":
        set({
          work: {
            key: `door:${target.roomId}`,
            label: "Inspection…",
            durationMs: taskDuration("inspect"),
          },
        });
        return;
      case "fridge":
        if (sim.carrying?.kind === "water") attempt(engine.putBack());
        else attempt(engine.takeFromStore("water"));
        return;
      case "wc":
        set({ work: { key: "wc", label: "Nettoyage…", durationMs: taskDuration("wc") } });
        return;
      case "lobby-trash":
        set({
          work: {
            key: `lobby-trash:${target.index}`,
            label: "…",
            durationMs: taskDuration("lobby-trash"),
          },
        });
        return;
    }
  };

  const actions = {
    ready(portraits: Record<string, string>) {
      const hasSave = state.account ? state.hasSave : saves && readSave() !== null;
      set({ phase: "title", portraits, hasSave });
    },

    /** Starts a new game (from the title screen). */
    start() {
      if (state.phase !== "title") return;
      if (state.account) {
        void playOnline((s) => s.startNew());
        return;
      }
      if (
        state.sim.day !== 1 ||
        state.sim.minute !== RULES.time.dayStart ||
        state.mission.completed.length > 0
      ) {
        engine.newGame(Date.now());
        set({ mission: startMission(FIRST_MISSION) });
      }
      openNewHotel();
    },

    /** Resumes the game of the server when signed in, else the save of this browser. */
    continueGame(): boolean {
      if (state.account) {
        void playOnline((s) => s.resume());
        return true;
      }
      const data = readSave();
      if (!data) {
        set({ hasSave: false });
        return false;
      }
      openSave(data);
      toast("info", "Partie chargée", `Jour ${data.sim.day}, reprise de votre partie.`);
      return true;
    },

    newGame(seed: number = Date.now()) {
      if (state.account) {
        void playOnline((s) => s.startNew());
        return;
      }
      engine.newGame(seed);
      set({ mission: startMission(FIRST_MISSION), phase: "title", overlay: null });
      actions.start();
    },

    /** Account of the browser's last visit, if its token is still valid. */
    async restoreAccount() {
      if (!session) return;
      const error = await online(async () => {
        const account = await session.restore();
        if (account) await signedIn(account);
      });
      if (error) toast("alert", "Serveur de l'hôtel", error);
    },

    /** Signs in or creates an account. Resolves to the error to show, or null. */
    async signIn(
      mode: "login" | "register",
      username: string,
      password: string,
    ): Promise<string | null> {
      if (!session) return "Le jeu en ligne n'est pas disponible.";
      let refusal: string | null = null;
      const error = await online(async () => {
        try {
          await signedIn(await session[mode](username, password));
        } catch (cause) {
          const status = isApiError(cause) ? cause.status : 0;
          if (status === 401) refusal = "Pseudo ou mot de passe incorrect.";
          else if (status === 409) refusal = "Ce pseudo est déjà pris.";
          else throw cause;
        }
      });
      return refusal ?? error;
    },

    async logout() {
      if (!session) return;
      const error = await online(() => session.logout());
      if (error) toast("alert", "Serveur de l'hôtel", error);
      else if (state.account) signedOut();
    },

    saveNow(): boolean {
      if (state.account && session) {
        void session.flush().then((ok) => {
          if (ok) toast("info", "Sauvegarde", "Partie enregistrée sur le serveur.");
          else toast("alert", "Sauvegarde", "Serveur injoignable : nouvel essai automatique.");
        });
        return true;
      }
      const ok = save();
      if (ok) toast("info", "Sauvegarde", "Partie sauvegardée.");
      return ok;
    },

    deleteSave() {
      clearSave();
      set({ hasSave: false });
    },

    returnToTitle() {
      save();
      leaveGame();
    },

    setFocus(focus: string | null) {
      if (state.focus !== focus) set({ focus });
    },

    /** Interact with the focused object (E key). */
    interact() {
      if (state.phase !== "playing" || state.overlay || state.work || !state.focus) return;
      const target = parseTarget(state.focus);
      if (target) activateTarget(target);
    },

    advanceDialogue() {
      const overlay = state.overlay;
      if (overlay?.kind !== "dialogue") return;
      if (overlay.index + 1 < overlay.lines.length) {
        set({ overlay: { ...overlay, index: overlay.index + 1 } });
        return;
      }
      if (overlay.choices && overlay.choices.length > 0) return; // a choice is required
      set({ overlay: null });
      if (pendingDesk) {
        const guestId = pendingDesk;
        pendingDesk = null;
        if (state.sim.desk?.guestId === guestId) set({ overlay: { kind: "desk", guestId } });
      }
    },

    /** Picks a dialogue choice (index in the list of the last line). */
    choose(index: number) {
      const overlay = state.overlay;
      if (overlay?.kind !== "dialogue" || overlay.index !== overlay.lines.length - 1) return;
      const choice = overlay.choices?.[index];
      if (!choice || choice.disabled) return;
      runChoice(choice.action);
    },

    /** Check-in: the director gives this room to the guest at the desk. */
    chooseRoom(guestId: string, roomId: string) {
      if (state.overlay?.kind !== "desk") return;
      if (!attempt(engine.assignRoom(guestId, roomId), "Chambre indisponible")) return;
      set({ overlay: null });
      toast(
        "info",
        `Chambre ${roomId}`,
        "Prenez la clé sur le tableau des clés, puis remettez-la au client.",
      );
    },

    /** No room ready: the guest waits in the lounge (with or without a discount). */
    sendToLounge(guestId: string, discount: boolean) {
      if (!attempt(engine.sendToLounge(guestId, discount))) return;
      set({ overlay: null });
    },

    /** Ledger: holds a clean room for a booked arrival (or frees it). */
    preAssign(reservationId: string, roomId: string | null) {
      if (roomId) attempt(engine.preAssign(reservationId, roomId), "Préparation impossible");
      else attempt(engine.unassign(reservationId));
    },

    /* Management (staff board and office computer, M3.6–M3.7). */
    hire(candidateId: string, shift: Shift) {
      if (attempt(engine.hire(candidateId, shift), "Embauche impossible")) missionEvent("hired");
    },
    fire(employeeId: string) {
      attempt(engine.fire(employeeId));
    },
    setShift(employeeId: string, shift: Shift) {
      attempt(engine.setShift(employeeId, shift));
    },
    setPriority(employeeId: string, key: keyof Employee["priorities"], value: boolean) {
      attempt(engine.setPriority(employeeId, key, value));
    },
    build(itemId: string) {
      if (attempt(engine.build(itemId), "Commande impossible")) missionEvent("ordered");
    },
    upgradeRoom(roomId: string) {
      attempt(engine.upgradeRoom(roomId), "Rénovation impossible");
    },
    buyStock(kind: StockKind) {
      if (attempt(engine.buyStock(kind), "Achat impossible")) {
        toast(
          "info",
          "Livraison",
          kind === "linen" ? "Linge neuf rangé à la lingerie." : "Produits d'accueil livrés.",
        );
      }
    },

    /** Check-in impossible (no clean room): the guest is turned away. */
    refuseAtDesk(guestId: string) {
      set({ overlay: null });
      attempt(engine.refuseGuest(guestId));
    },

    /** Check-out: payment collected. */
    collectPayment(guestId: string) {
      if (state.overlay?.kind !== "invoice") return;
      if (!attempt(engine.checkOut(guestId))) return;
      set({ overlay: null });
      const room = state.sim.rooms[roomOf(guestId)];
      toast(
        "info",
        "Départ encaissé",
        room ? `La chambre ${room.number} est à nettoyer.` : "Merci et à bientôt !",
      );
    },

    closeOverlay() {
      const overlay = state.overlay;
      if (!overlay || overlay.kind === "summary" || overlay.kind === "gameover") return;
      if (
        overlay.kind === "dialogue" &&
        overlay.choices?.length &&
        overlay.index === overlay.lines.length - 1
      ) {
        // Escape on an escort question = let the guest go alone.
        const escort = overlay.choices.find((c) => c.action.type === "escort");
        if (escort && escort.action.type === "escort") {
          runChoice({ ...escort.action, escort: false });
          return;
        }
        const discount = overlay.choices.find((c) => c.action.type === "discount");
        if (discount) return; // the guest waits for an answer
      }
      pendingDesk = null;
      if (state.sim.desk) engine.endService();
      set({ overlay: null });
    },

    pause() {
      if (state.phase === "playing" && !state.overlay)
        set({ overlay: { kind: "pause" }, work: null });
    },

    resume() {
      if (state.overlay?.kind === "pause") set({ overlay: null });
    },

    /** Advances the game clock (called by the world every game minute). */
    tick(minutes: number) {
      engine.advance(minutes);
      const sim = engine.getState();
      const hour = Math.floor(sim.minute / 60);
      if (
        sim.phase === "running" &&
        hour !== lastAutosaveHour &&
        sim.minute % RULES.time.autosaveEveryMinutes === 0
      ) {
        lastAutosaveHour = hour;
        save();
      }
    },

    /** End-of-day summary closed: the night passes. */
    nextDay() {
      if (state.overlay?.kind !== "summary") return;
      engine.startNextDay();
      set({ overlay: null });
      save();
      toast("objective", `Jour ${engine.getState().day} — 07:00`, "Une nouvelle journée commence.");
    },

    cycleSpeed() {
      const speeds = RULES.time.speeds as readonly number[];
      const i = speeds.indexOf(state.speed);
      set({ speed: speeds[(i + 1) % speeds.length] ?? 1 });
    },

    /** The timed action is over (reported by the world). */
    finishWork() {
      const work = state.work;
      if (!work) return;
      set({ work: null });
      const target = parseTarget(work.key);
      if (!target) return;
      if (target.kind === "fixture") {
        if (fixtureRepair(state.sim, target.roomId, target.fixture)) {
          attempt(engine.repair(target.roomId));
        } else {
          const task = fixtureTask(state.sim, target.roomId, target.fixture);
          if (task) attempt(engine.doTask(target.roomId, task));
        }
      } else if (target.kind === "stove") {
        attempt(engine.cook());
      } else if (target.kind === "door") {
        attempt(engine.inspectRoom(target.roomId), "Inspection ratée");
      } else if (target.kind === "washer") {
        attempt(engine.repairWasher());
      } else if (target.kind === "wc") {
        attempt(engine.cleanWc());
      } else if (target.kind === "lobby-trash") {
        attempt(engine.pickLobbyTrash(target.index));
      }
      emit({ type: "work-done", key: work.key });
    },

    cancelWork() {
      if (state.work) set({ work: null });
    },

    /** Shows a notification coming from outside the simulation (server events). */
    notify(tone: Toast["tone"], title: string, text: string) {
      toast(tone, title, text);
    },

    setServerLink(server: ServerLink) {
      if (state.server !== server) set({ server });
    },

    dismissToast(id: number) {
      set({ toasts: state.toasts.filter((t) => t.id !== id) });
    },

    dismissFeed(id: number) {
      set({ feed: state.feed.filter((f) => f.id !== id) });
    },

    updateSettings(patch: Partial<GameSettings>) {
      set({ settings: { ...state.settings, ...patch } });
    },

    /** Director's feet position, reported by the scene (used by saves). */
    reportPlayer(x: number, y: number) {
      player.x = x;
      player.y = y;
    },

    /**
     * Central routing of discrete keys. Returns true when the key was used.
     * Movement keys are read by Phaser; buttons of menus and choice lists
     * handle E / Entrée / Espace themselves.
     */
    handleKey(key: string): boolean {
      const k = key.length === 1 ? key.toLowerCase() : key;
      const confirm = k === "e" || k === "Enter" || k === " ";
      if (state.phase === "title") {
        if (confirm && !state.busy) {
          if (state.hasSave) actions.continueGame();
          else actions.start();
          return true;
        }
        return false;
      }
      if (state.phase !== "playing") return false;
      const overlay = state.overlay;
      if (!overlay) {
        if (state.work) {
          if (k === "Escape") {
            actions.cancelWork();
            return true;
          }
          return false;
        }
        if (k === "e") {
          actions.interact();
          return true;
        }
        if (k === "t") {
          actions.cycleSpeed();
          return true;
        }
        if (k === "Escape") {
          actions.pause();
          return true;
        }
        return false;
      }
      if (overlay.kind === "dialogue") {
        const onChoices =
          overlay.choices &&
          overlay.choices.length > 0 &&
          overlay.index === overlay.lines.length - 1;
        if (confirm && !onChoices) {
          actions.advanceDialogue();
          return true;
        }
        if (k === "Escape") {
          actions.closeOverlay();
          return true;
        }
        return false;
      }
      if (overlay.kind === "panel") {
        if (k === "e" || k === "Escape") {
          actions.closeOverlay();
          return true;
        }
        return false;
      }
      if (overlay.kind === "desk" || overlay.kind === "invoice") {
        if (k === "Escape") {
          actions.closeOverlay();
          return true;
        }
        return false;
      }
      if (overlay.kind === "summary" || overlay.kind === "gameover") return false;
      // Pause menu: Escape resumes; Enter/Space activate the focused button natively.
      if (k === "Escape") {
        actions.resume();
        return true;
      }
      return false;
    },
  };

  return {
    getState: () => state,
    subscribe(listener: Listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    on(listener: EventListener) {
      eventListeners.add(listener);
      return () => eventListeners.delete(listener);
    },
    /** Current mission definition. */
    get mission(): MissionDefinition {
      return missionDef();
    },
    engine,
    /** Hotel of the online game, to read it through the REST API. */
    serverHotelId: () => session?.hotelId() ?? null,
    player,
    actions,
  };
}

export type GameStore = ReturnType<typeof createGameStore>;
