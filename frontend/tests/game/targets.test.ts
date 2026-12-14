import { describe, expect, it } from "vitest";
import { createSimState } from "@/features/game/sim/state";
import type { SimState } from "@/features/game/sim/types";
import {
  candidates,
  findTarget,
  fixtureTask,
  missionMarker,
  parseTarget,
  promptText,
  targetKey,
  type Target,
} from "@/features/game/world/targets";
import { DESK_SERVE, KEY_RACK_POINT } from "@/phaser/world/hotelMap";
import { ROOM_LAYOUTS, WING_POINTS } from "@/phaser/world/westWing";

const none = new Map<string, { x: number; y: number }>();

function withGuestAtDesk(
  state: "queued" | "awaiting-key" | "checkout-queued" = "queued",
): SimState {
  const s = createSimState(7);
  const guest = Object.values(s.guests)[0]!;
  guest.state = state;
  s.queue = [guest.id];
  return s;
}

describe("interaction targets", () => {
  it("round-trips every kind of target key", () => {
    const targets: Target[] = [
      { kind: "static", id: "ledger" },
      { kind: "desk" },
      { kind: "key-rack" },
      { kind: "guest", guestId: "g1" },
      { kind: "fixture", roomId: "101", fixture: "sink" },
      { kind: "linen-shelf" },
      { kind: "washer" },
      { kind: "fridge" },
      { kind: "wc" },
      { kind: "lobby-trash", index: 2 },
    ];
    for (const t of targets) expect(parseTarget(targetKey(t))).toEqual(t);
    expect(parseTarget("nonsense")).toBeNull();
    expect(parseTarget("static:not-an-object")).toBeNull();
  });

  it("offers the desk only when someone waits at the counter", () => {
    const empty = createSimState(7);
    expect(findTarget(DESK_SERVE, empty, none)?.target.kind).not.toBe("desk");
    const busy = withGuestAtDesk();
    expect(findTarget(DESK_SERVE, busy, none)?.target).toEqual({ kind: "desk" });
    const guest = busy.guests[busy.queue[0]!]!;
    expect(promptText("desk", busy)).toBe(`Accueillir ${guest.name}`);
    expect(promptText("desk", withGuestAtDesk("checkout-queued"))).toContain("Encaisser le départ");
    expect(promptText("desk", withGuestAtDesk("awaiting-key"))).toContain("attend sa clé");
  });

  it("names the key to take on the key rack", () => {
    const s = createSimState(7);
    expect(findTarget(KEY_RACK_POINT, s, none)?.target).toEqual({ kind: "key-rack" });
    expect(promptText("key-rack", s)).toBe("Tableau des clés");
    s.pendingKey = { guestId: "g1", roomId: "103" };
    expect(promptText("key-rack", s)).toBe("Prendre la clé de la chambre 103");
    s.carrying = { kind: "key", roomId: "103" };
    expect(promptText("key-rack", s)).toBe("Raccrocher la clé");
  });

  it("shows cleaning spots only in rooms that need them", () => {
    const s = createSimState(7);
    const room = ROOM_LAYOUTS.find((r) => r.roomId === "102")!;
    const fixtures = () =>
      candidates(s, none).filter((c) => c.target.kind === "fixture" && c.target.roomId === "102");
    expect(fixtures()).toHaveLength(0);
    s.rooms["102"]!.status = "DIRTY";
    s.rooms["102"]!.dirty.sink = true;
    expect(fixtureTask(s, "102", "sink")).not.toBeNull();
    const sink = findTarget(room.fixtures.sink.point, s, none);
    expect(sink?.target).toEqual({ kind: "fixture", roomId: "102", fixture: "sink" });
    expect(promptText(targetKey(sink!.target), s).length).toBeGreaterThan(3);
    s.rooms["102"]!.broken = "lamp";
    expect(promptText("fixture:102:lamp", s)).toBe("Réparer la lampe de chevet");
  });

  it("finds guests in the world and the service points of the wing", () => {
    const s = createSimState(7);
    const guest = Object.values(s.guests)[0]!;
    guest.state = "in-room";
    const at = { x: -190, y: 120 };
    const found = findTarget({ x: at.x, y: at.y + 6 }, s, new Map([[guest.id, at]]));
    expect(found?.target).toEqual({ kind: "guest", guestId: guest.id });
    expect(promptText(`guest:${guest.id}`, s)).toContain(guest.name);
    expect(findTarget(WING_POINTS.linenShelf, s, none)?.target.kind).toBe("linen-shelf");
    expect(promptText("linen-shelf", s)).toMatch(/kits propres/);
    expect(promptText("washer", s)).toMatch(/Lancer une lessive/);
    expect(promptText("fridge", s)).toBe("Prendre une bouteille d'eau");
    expect(promptText("static:ledger", s)).toBe("Consulter le registre");
  });
});

describe("mission markers", () => {
  it("points to the counter, then the key rack", () => {
    const s = withGuestAtDesk();
    expect(missionMarker("checked-in", s)?.x).toBe(DESK_SERVE.x);
    s.pendingKey = { guestId: s.queue[0]!, roomId: "101" };
    expect(missionMarker("checked-in", s)?.y).toBeLessThan(KEY_RACK_POINT.y);
    expect(missionMarker("checked-in", createSimState(7))).toBeNull();
  });

  it("points to the room of the guest to escort, and to dirty rooms", () => {
    const s = createSimState(7);
    const guest = Object.values(s.guests)[0]!;
    guest.state = "following";
    guest.roomId = "104";
    const door = ROOM_LAYOUTS.find((r) => r.roomId === "104")!.door;
    expect(missionMarker("in-room", s)?.x).toBe(door.x);
    expect(missionMarker("room-ready", s)).toBeNull();
    s.rooms["103"]!.status = "DIRTY";
    s.rooms["103"]!.bed = "stripped";
    expect(missionMarker("room-ready", s)?.x).toBe(WING_POINTS.linenShelf.x);
    expect(missionMarker("wash", s)?.x).toBe(WING_POINTS.washer.x);
    expect(missionMarker("unknown", s)).toBeNull();
  });
});
