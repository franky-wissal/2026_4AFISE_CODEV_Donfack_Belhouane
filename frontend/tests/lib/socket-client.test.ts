// @vitest-environment node
import { createServer, type Server as HttpServer } from "node:http";
import type { AddressInfo } from "node:net";
import { Server } from "socket.io";
import type { Socket } from "socket.io-client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  attachRealtime,
  connectRealtime,
  describeEvent,
  isRealtimeEventName,
  REALTIME_EVENTS,
  REALTIME_CHANNEL,
  STATE_CHANNEL,
  type RealtimeEvent,
  type RealtimeStatus,
} from "@/lib/realtime/socket-client";

/** A real Socket.IO server, as the NestJS gateway would be. */
let http: HttpServer;
let io: Server;
let url: string;
let closed: boolean;

const closeServer = () =>
  new Promise<void>((resolve) => {
    if (closed) return resolve();
    closed = true;
    io.close(() => resolve());
  });

beforeEach(async () => {
  closed = false;
  http = createServer();
  io = new Server(http);
  await new Promise<void>((resolve) => http.listen(0, "127.0.0.1", resolve));
  url = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
});

afterEach(closeServer);

const until = (check: () => boolean, ms = 3000) =>
  vi.waitFor(() => expect(check()).toBe(true), { timeout: ms, interval: 10 });

describe("connectRealtime (real Socket.IO server)", () => {
  it("connects to the default namespace and reports online then offline", async () => {
    const statuses: RealtimeStatus[] = [];
    const joined = new Promise<string>((resolve) =>
      io.on("connection", (socket) => resolve(socket.nsp.name)),
    );
    const connection = connectRealtime({
      url: `${url}/`,
      onEvent: () => {},
      onStatus: (s) => statuses.push(s),
    });

    expect(await joined).toBe("/");
    await until(() => connection.status() === "online");
    connection.disconnect();
    expect(connection.status()).toBe("offline");
    expect(statuses).toEqual(["connecting", "online", "offline"]);
  });

  it("delivers the known game:event types and ignores everything else", async () => {
    const events: RealtimeEvent[] = [];
    io.on("connection", (socket) => {
      socket.emit("game:tick", { type: "guest.checked-in" }); // other channel
      socket.emit(REALTIME_CHANNEL, { type: "room.deleted" }); // unknown type
      socket.emit(REALTIME_CHANNEL, { guestName: "no type" });
      socket.emit(REALTIME_CHANNEL, "not an object");
      socket.emit(REALTIME_CHANNEL, [1, 2]);
      socket.emit(REALTIME_CHANNEL, {
        type: "guest.checked-in",
        guestName: "Mme Martin",
        roomNumber: "101",
      });
      socket.emit(REALTIME_CHANNEL, { type: "day.closed" });
    });
    const connection = connectRealtime({ url, onEvent: (e) => events.push(e) });

    await until(() => events.length === 2);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(events).toEqual([
      {
        name: "guest.checked-in",
        payload: { type: "guest.checked-in", guestName: "Mme Martin", roomNumber: "101" },
      },
      { name: "day.closed", payload: { type: "day.closed" } },
    ]);
    connection.disconnect();
  });

  it("goes back to connecting when the server drops the link, then reconnects", async () => {
    const statuses: RealtimeStatus[] = [];
    let connections = 0;
    io.on("connection", (socket) => {
      connections += 1;
      if (connections === 1) setTimeout(() => socket.conn.close(), 20);
    });
    const connection = connectRealtime({
      url,
      onEvent: () => {},
      onStatus: (s) => statuses.push(s),
      reconnectionDelayMax: 50,
    });

    await until(() => connections === 2 && connection.status() === "online");
    expect(statuses).toEqual(["connecting", "online", "connecting", "online"]);
    connection.disconnect();
  });

  it("stays connecting while the server is unreachable", async () => {
    await closeServer();
    const statuses: RealtimeStatus[] = [];
    const connection = connectRealtime({
      url,
      onEvent: () => {},
      onStatus: (s) => statuses.push(s),
      reconnectionDelayMax: 50,
    });
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(connection.status()).toBe("connecting");
    connection.disconnect();
    expect(statuses).toEqual(["connecting", "offline"]);
  });
});

describe("player link", () => {
  it("sends its credentials and reports the games saved elsewhere", async () => {
    const auth = { token: "t", clientId: "c" };
    const received = new Promise((resolve) =>
      io.on("connection", (socket) => {
        resolve(socket.handshake.auth);
        socket.emit(STATE_CHANNEL, null);
        socket.emit(STATE_CHANNEL, { sessionId: "s1" });
        socket.emit(STATE_CHANNEL, { sessionId: "s1", revision: 4, day: 2, minute: 500 });
      }),
    );
    const onState = vi.fn();
    const connection = connectRealtime({ url, auth, onEvent: () => {}, onState });
    expect(await received).toEqual(auth);
    await until(() => onState.mock.calls.length > 0);
    expect(onState.mock.calls).toEqual([[{ sessionId: "s1", revision: 4 }]]);
    connection.disconnect();
  });
});

describe("connectRealtime (injected socket)", () => {
  it("reports offline when the socket gives up after an error or a disconnect", () => {
    const handlers: Record<string, (...args: unknown[]) => void> = {};
    const fake = {
      active: false,
      on: (name: string, handler: (...args: unknown[]) => void) => {
        handlers[name] = handler;
        return fake;
      },
      disconnect: vi.fn(),
    };
    const statuses: RealtimeStatus[] = [];
    const factory = vi.fn(() => fake as unknown as Socket);
    connectRealtime({
      url: "http://x",
      onEvent: () => {},
      onStatus: (s) => statuses.push(s),
      socketFactory: factory,
    });

    expect(factory).toHaveBeenCalledWith(
      "http://x",
      expect.objectContaining({ transports: ["websocket"] }),
    );
    handlers.connect!();
    handlers.connect_error!(new Error("refused"));
    handlers.connect!();
    handlers.disconnect!("io server disconnect");
    expect(statuses).toEqual(["connecting", "online", "offline", "online", "offline"]);
  });
});

describe("attachRealtime", () => {
  it("turns server events into game notifications and mirrors the link state", async () => {
    io.on("connection", (socket) => {
      socket.emit(REALTIME_CHANNEL, {
        type: "random-event.triggered",
        eventType: "PIPE_LEAK",
        description: "Fuite au 2e étage",
      });
    });
    const sink = { notify: vi.fn(), setServerLink: vi.fn() };
    const detach = attachRealtime(sink, { url });

    await until(() => sink.notify.mock.calls.length === 1);
    expect(sink.notify).toHaveBeenCalledWith("alert", "Incident", "Fuite au 2e étage");
    expect(sink.setServerLink).toHaveBeenCalledWith("online");
    detach();
    expect(sink.setServerLink).toHaveBeenLastCalledWith("offline");
  });
});

describe("describeEvent", () => {
  it("knows every event of the protocol", () => {
    expect(REALTIME_EVENTS).toHaveLength(6);
    for (const name of REALTIME_EVENTS) expect(isRealtimeEventName(name)).toBe(true);
    expect(isRealtimeEventName("room.deleted")).toBe(false);
  });

  it("writes French notifications from the payload", () => {
    const d = (name: RealtimeEvent["name"], payload = {}) => describeEvent({ name, payload });
    expect(d("reservation.created", { guestName: "M. Durand", roomNumber: 102 })).toEqual({
      tone: "info",
      title: "Nouvelle réservation",
      text: "M. Durand a réservé chambre 102.",
    });
    expect(d("guest.checked-in").text).toBe("Un client s'installe en une chambre.");
    expect(d("guest.checked-out", { guestName: "  ", roomNumber: "103" }).text).toBe(
      "Un client a libéré chambre 103.",
    );
    expect(
      d("task.assigned", { employeeName: "Léa", taskType: "CLEANING", roomNumber: "104" }).text,
    ).toBe("Léa : CLEANING (chambre 104).");
    expect(d("task.assigned").text).toBe("Un employé : une tâche (une chambre).");
    expect(d("random-event.triggered", { eventType: "POWER_CUT" }).text).toBe("POWER_CUT");
    expect(d("random-event.triggered", { roomNumber: Number.NaN }).text).toBe(
      "Un imprévu survient.",
    );
    expect(d("day.closed", { date: "2026-12-19" })).toEqual({
      tone: "mission",
      title: "Journée clôturée",
      text: "Les comptes du 2026-12-19 sont arrêtés.",
    });
    expect(d("day.closed").text).toBe("Les comptes du jour sont arrêtés.");
  });
});
