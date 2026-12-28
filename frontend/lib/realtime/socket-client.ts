/**
 * Real-time client: listens to the hotel events pushed by the backend over
 * Socket.IO (the transport of @nestjs/websockets, already a backend dependency).
 *
 * Protocol: docs/architecture.md §6.1, on the default namespace: `game:event`
 * (payload = a JSON object whose `type` names the event, REALTIME_EVENTS) and
 * `game:state` (another device of the player saved the game). Unknown types and other channels are ignored, so the
 * backend can add events without breaking the client. The client only
 * reports events: it never changes game state by itself.
 */

import { io, type ManagerOptions, type Socket, type SocketOptions } from "socket.io-client";

/** Socket.IO channel of hotel events (docs/architecture.md §6.1). */
export const REALTIME_CHANNEL = "game:event";

/** Channel telling that a game was saved: { sessionId, revision, day, minute }. */
export const STATE_CHANNEL = "game:state";

export interface StateUpdate {
  sessionId: string;
  revision: number;
}

export const REALTIME_EVENTS = [
  "reservation.created",
  "guest.checked-in",
  "guest.checked-out",
  "task.assigned",
  "random-event.triggered",
  "day.closed",
] as const;

export type RealtimeEventName = (typeof REALTIME_EVENTS)[number];
export type RealtimeStatus = "connecting" | "online" | "offline";
export type RealtimePayload = Record<string, unknown>;

export interface RealtimeEvent {
  name: RealtimeEventName;
  payload: RealtimePayload;
}

export interface RealtimeNotification {
  tone: "info" | "alert" | "mission";
  title: string;
  text: string;
}

export function isRealtimeEventName(name: string): name is RealtimeEventName {
  return (REALTIME_EVENTS as readonly string[]).includes(name);
}

function text(payload: RealtimePayload, key: string): string | undefined {
  const value = payload[key];
  if (typeof value === "string" && value.trim() !== "") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return undefined;
}

function room(payload: RealtimePayload): string {
  const number = text(payload, "roomNumber");
  return number ? `chambre ${number}` : "une chambre";
}

/** French notification shown in the game for a server event. */
export function describeEvent({ name, payload }: RealtimeEvent): RealtimeNotification {
  const guest = text(payload, "guestName") ?? "Un client";
  switch (name) {
    case "reservation.created":
      return {
        tone: "info",
        title: "Nouvelle réservation",
        text: `${guest} a réservé ${room(payload)}.`,
      };
    case "guest.checked-in":
      return { tone: "info", title: "Arrivée", text: `${guest} s'installe en ${room(payload)}.` };
    case "guest.checked-out":
      return { tone: "info", title: "Départ", text: `${guest} a libéré ${room(payload)}.` };
    case "task.assigned": {
      const employee = text(payload, "employeeName") ?? "Un employé";
      const task = text(payload, "taskType") ?? "une tâche";
      return {
        tone: "info",
        title: "Personnel",
        text: `${employee} : ${task} (${room(payload)}).`,
      };
    }
    case "random-event.triggered":
      return {
        tone: "alert",
        title: "Incident",
        text: text(payload, "description") ?? text(payload, "eventType") ?? "Un imprévu survient.",
      };
    case "day.closed": {
      const date = text(payload, "date");
      return {
        tone: "mission",
        title: "Journée clôturée",
        text: date ? `Les comptes du ${date} sont arrêtés.` : "Les comptes du jour sont arrêtés.",
      };
    }
  }
}

export type SocketFactory = (
  url: string,
  options: Partial<ManagerOptions & SocketOptions>,
) => Socket;

export interface RealtimeOptions {
  /** Server origin, e.g. env.wsUrl. */
  url: string;
  /** Credentials: the backend refuses a socket without the token of the player. */
  auth?: { token: string; clientId: string };
  onEvent: (event: RealtimeEvent) => void;
  onState?: (update: StateUpdate) => void;
  onStatus?: (status: RealtimeStatus) => void;
  /** Injected in tests; defaults to socket.io-client's io(). */
  socketFactory?: SocketFactory;
  /** Longest wait between two reconnection attempts (ms). */
  reconnectionDelayMax?: number;
}

export interface RealtimeConnection {
  status(): RealtimeStatus;
  disconnect(): void;
}

/** Opens the connection right away; reconnects automatically until disconnect(). */
export function connectRealtime(options: RealtimeOptions): RealtimeConnection {
  const factory = options.socketFactory ?? io;
  let status: RealtimeStatus = "connecting";
  const setStatus = (next: RealtimeStatus) => {
    if (next === status) return;
    status = next;
    options.onStatus?.(next);
  };
  options.onStatus?.(status);

  const socket = factory(options.url.replace(/\/+$/, ""), {
    transports: ["websocket"],
    ...(options.auth ? { auth: options.auth } : {}),
    reconnectionDelayMax: options.reconnectionDelayMax ?? 30_000,
  });

  socket.on("connect", () => setStatus("online"));
  socket.on("disconnect", () => setStatus(socket.active ? "connecting" : "offline"));
  socket.on("connect_error", () => setStatus(socket.active ? "connecting" : "offline"));
  socket.on(REALTIME_CHANNEL, (payload: unknown) => {
    if (typeof payload !== "object" || payload === null || Array.isArray(payload)) return;
    const data = payload as RealtimePayload;
    if (typeof data.type !== "string" || !isRealtimeEventName(data.type)) return;
    options.onEvent({ name: data.type, payload: data });
  });
  socket.on(STATE_CHANNEL, (payload: unknown) => {
    const update = payload as Partial<StateUpdate> | null;
    if (typeof update?.sessionId !== "string" || typeof update.revision !== "number") return;
    options.onState?.({ sessionId: update.sessionId, revision: update.revision });
  });

  return {
    status: () => status,
    disconnect: () => {
      socket.disconnect();
      setStatus("offline");
    },
  };
}

/** What the game exposes to the real-time link (store.actions fits). */
export interface RealtimeSink {
  notify(tone: RealtimeNotification["tone"], title: string, text: string): void;
  setServerLink(status: RealtimeStatus): void;
}

/**
 * Turns every server event into a game notification and mirrors the connection
 * state. Returns the cleanup function (closes the socket).
 */
export function attachRealtime(
  sink: RealtimeSink,
  options: Omit<RealtimeOptions, "onEvent" | "onStatus">,
): () => void {
  const connection = connectRealtime({
    ...options,
    onStatus: (status) => sink.setServerLink(status),
    onEvent: (event) => {
      const notification = describeEvent(event);
      sink.notify(notification.tone, notification.title, notification.text);
    },
  });
  return () => connection.disconnect();
}
