import { describe, expect, it } from "vitest";
import { INTERACTABLE_IDS } from "@/features/game/content/ids";
import { INTERACTIONS } from "@/features/game/content/interactables";
import {
  FLOOR1_LANDING,
  KITCHEN,
  LOUNGE_SEATS,
  PORTALS,
  RESTAURANT_ENTRY,
  TABLE_SEATS,
} from "@/phaser/world/extensions";
import {
  dynamicSolids,
  feetRect,
  interactables,
  isFree,
  isWalkableTile,
  DESK_SERVE,
  ENTRY_POINT,
  KEY_RACK_POINT,
  LOBBY_TRASH_POINTS,
  MAP_COLS,
  MAP_HEIGHT,
  MAP_LEFT,
  MAP_MAX_COL,
  MAP_MIN_COL,
  MAP_ROWS,
  MAP_WIDTH,
  QUEUE_SLOTS,
  npcs,
  playerSpawn,
  props,
  propSolid,
  px,
  reachableFrom,
  rectsOverlap,
  setBlockers,
  solidRects,
  tileAt,
  tiles,
  TILE,
} from "@/phaser/world/hotelMap";
import { findPath, findRoute, walkable } from "@/phaser/world/pathfinding";
import { PROP_SIZES } from "@/phaser/world/propCatalog";
import { ROOM_LAYOUTS, WING_POINTS } from "@/phaser/world/westWing";

const reachable = reachableFrom(playerSpawn);
const reachablePoints = [...reachable].map((k) => {
  const [x, y] = k.split(",").map(Number);
  return { x: x ?? 0, y: y ?? 0 };
});

describe("hotel map layout", () => {
  it("has a consistent grid", () => {
    expect(tiles).toHaveLength(MAP_ROWS);
    for (const row of tiles) expect(row).toHaveLength(MAP_COLS);
    expect(MAP_WIDTH).toBe(MAP_COLS * TILE);
    expect(MAP_LEFT).toBe(MAP_MIN_COL * TILE);
    expect(MAP_COLS).toBe(MAP_MAX_COL - MAP_MIN_COL);
    expect(MAP_HEIGHT).toBe(MAP_ROWS * TILE);
  });

  it("is closed: every walkable tile is surrounded by walkable tiles or walls, never the void", () => {
    for (let y = 0; y < MAP_ROWS; y++) {
      for (let x = MAP_MIN_COL; x < MAP_MAX_COL; x++) {
        if (!isWalkableTile(tileAt(x, y))) continue;
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const) {
          expect(tileAt(x + dx, y + dy), `voisin de ${x},${y}`).not.toBe("void");
        }
      }
    }
  });

  it("connects the lobby to the office through an open doorway", () => {
    expect(tileAt(27, 10)).toBe("doorway");
    expect(tileAt(28, 9)).toBe("doorway");
    expect(reachable.has("448,60") || reachablePoints.some((p) => p.y < 100 && p.x > 384)).toBe(
      true,
    );
  });

  it("only uses textures declared in the prop catalogue", () => {
    for (const prop of props) expect(PROP_SIZES[prop.texture]).toBeDefined();
    expect(new Set(props.map((p) => p.id)).size).toBe(props.length);
  });

  it("computes collision footprints centred on the anchor", () => {
    const desk = props.find((p) => p.id === "reception-desk");
    expect(desk && propSolid(desk)).toEqual({ x: 208, y: 224, w: 160, h: 32 });
    expect(solidRects.length).toBeGreaterThan(20);
  });
});

describe("player movement space", () => {
  it("spawns the player on a free spot", () => {
    expect(isFree(playerSpawn)).toBe(true);
  });

  it("blocks walls, furniture and the outside of the map", () => {
    expect(isFree({ x: 304, y: 250 })).toBe(false); // reception desk
    expect(isFree({ x: 304, y: 470 })).toBe(false); // street (outside)
    expect(isFree({ x: 10, y: 10 })).toBe(false); // void
    expect(isFree({ x: MAP_LEFT - 20, y: 300 })).toBe(false); // out of bounds
    expect(isFree({ x: 24, y: 400 })).toBe(false); // lobby west wall
    expect(rectsOverlap(feetRect({ x: 0, y: 0 }), { x: 100, y: 100, w: 5, h: 5 })).toBe(false);
  });

  it("lets the player reach every interactive object from the entrance", () => {
    for (const spot of interactables) {
      const ok = spot.points.some((point) =>
        reachablePoints.some((p) => Math.hypot(p.x - point.x, p.y - point.y) <= spot.radius - 2),
      );
      expect(ok, `objet inatteignable : ${spot.id}`).toBe(true);
    }
  });

  it("keeps every interactive object wired to a world spot and to game content", () => {
    // Clara (receptionist) is not at the hotel at the start: she is hired in M3.6.
    for (const id of INTERACTABLE_IDS.filter((i) => i !== "receptionist")) {
      expect(
        interactables.some((s) => s.id === id),
        id,
      ).toBe(true);
      expect(INTERACTIONS[id].id).toBe(id);
    }
  });
});

const near = (point: { x: number; y: number }, radius = 6) =>
  reachablePoints.some((p) => Math.hypot(p.x - point.x, p.y - point.y) <= radius);

describe("west wing (M3.2)", () => {
  it("keeps the M3.1 lobby where it was and opens a passage in its west wall", () => {
    expect(tileAt(2, 12)).toBe("marble");
    expect(tileAt(1, 12)).toBe("corridor");
    expect(tileAt(1, 13)).toBe("corridor");
    expect(tileAt(1, 14)).toBe("cap");
    expect(tileAt(27, 10)).toBe("doorway");
  });

  it("gives every room a door, a bathroom and a bedroom reachable from its floor", () => {
    const upstairs = [...reachableFrom(FLOOR1_LANDING)].map((k) => {
      const [x, y] = k.split(",").map(Number);
      return { x: x ?? 0, y: y ?? 0 };
    });
    const nearUp = (point: { x: number; y: number }) =>
      upstairs.some((p) => Math.hypot(p.x - point.x, p.y - point.y) <= 6);
    for (const room of ROOM_LAYOUTS) {
      const reach = room.area === "floor1" ? nearUp : near;
      expect(reach(room.door), `porte ${room.roomId}`).toBe(true);
      expect(reach(room.entry), `entrée ${room.roomId}`).toBe(true);
      for (const [id, fixture] of Object.entries(room.fixtures)) {
        expect(isFree(fixture.point), `${room.roomId} ${id} libre`).toBe(true);
        expect(reach(fixture.point), `${room.roomId} ${id} atteignable`).toBe(true);
      }
      for (const rest of room.rest) expect(isFree(rest), `${room.roomId} repos`).toBe(true);
    }
  });

  it("makes the linen room, the public toilets and the reception points reachable", () => {
    for (const [id, point] of Object.entries(WING_POINTS)) {
      if (id === "works") continue;
      expect(near(point), id).toBe(true);
    }
    expect(near(DESK_SERVE), "derrière le comptoir (abattant)").toBe(true);
    expect(near(KEY_RACK_POINT), "tableau des clés").toBe(true);
    for (const p of [...QUEUE_SLOTS, ENTRY_POINT, ...LOBBY_TRASH_POINTS]) {
      expect(near(p), `${p.x},${p.y}`).toBe(true);
    }
  });

  it("closes every construction site until it is built, then opens it", () => {
    const inside105 = { x: px(-23), y: px(20) };
    const inside108 = { x: px(-43), y: px(5) };
    setBlockers(dynamicSolids([]));
    const closed = reachableFrom(ENTRY_POINT);
    const has = (set: Set<string>, p: { x: number; y: number }) =>
      [...set].some((k) => {
        const [x, y] = k.split(",").map(Number);
        return Math.hypot((x ?? 0) - p.x, (y ?? 0) - p.y) <= 6;
      });
    expect(has(closed, inside105)).toBe(false);
    expect(has(closed, inside108)).toBe(false);
    expect(findPath(ENTRY_POINT, inside105).length).toBe(0);
    setBlockers(dynamicSolids(["room-105", "corridor-west", "room-108"]));
    const open = reachableFrom(ENTRY_POINT);
    expect(has(open, inside105)).toBe(true);
    expect(has(open, inside108)).toBe(true);
    expect(findPath(ENTRY_POINT, inside105).length).toBeGreaterThan(1);
    setBlockers([]);
  });

  it("reaches the restaurant and the first floor only through their portals", () => {
    expect(near(RESTAURANT_ENTRY, 10)).toBe(false);
    expect(near(FLOOR1_LANDING, 10)).toBe(false);
    for (const portal of PORTALS) expect(near(portal.a), portal.id).toBe(true);
    const toTable = findRoute(ENTRY_POINT, TABLE_SEATS[0]!);
    expect(toTable.some((p) => p.teleport)).toBe(true);
    expect(toTable.at(-1)).toBeTruthy();
    const closed = findRoute(ENTRY_POINT, TABLE_SEATS[0]!, { open: () => false });
    expect(closed).toEqual([]);
    const room201 = ROOM_LAYOUTS.find((r) => r.roomId === "201")!;
    const up = findRoute(ENTRY_POINT, room201.entry);
    expect(up.filter((p) => p.teleport)).toHaveLength(1);
    const across = findRoute(TABLE_SEATS[0]!, room201.entry);
    expect(across.filter((p) => p.teleport)).toHaveLength(2);
    expect(findPath(KITCHEN.pass, KITCHEN.stove, { staff: true }).length).toBeGreaterThan(1);
  });

  it("lets guests walk from the entrance to every room and back, never behind the counter", () => {
    for (const room of ROOM_LAYOUTS.filter((r) => r.area === "ground")) {
      const path = findPath(ENTRY_POINT, room.entry);
      expect(path.length, `chemin vers ${room.roomId}`).toBeGreaterThan(1);
      for (const p of path) expect(walkable(p) || p === path[0] || p === path.at(-1)).toBe(true);
      expect(path.some((p) => p.y < 228 && p.x > 192 && p.x < 376)).toBe(false);
    }
    expect(findPath(ENTRY_POINT, QUEUE_SLOTS[0]!).length).toBeGreaterThan(1);
    expect(walkable(DESK_SERVE)).toBe(false);
  });
});

describe("NPC routes", () => {
  it("never cross walls or furniture", () => {
    for (const npc of npcs) {
      const route = npc.route;
      route.forEach((from, i) => {
        const to = route[(i + 1) % route.length] ?? from;
        const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 2);
        for (let s = 0; s <= steps; s++) {
          const t = steps === 0 ? 0 : s / steps;
          const p = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
          expect(
            isFree(p),
            `${npc.id} segment ${i} bloqué en ${p.x.toFixed(0)},${p.y.toFixed(0)}`,
          ).toBe(true);
        }
      });
    }
  });

  it("seats every lounge guest on free floor, never on the furniture, and the seats are reachable", () => {
    const built = ["lounge", "deco-piano", "deco-fountain", "vending"];
    setBlockers(dynamicSolids(built));
    const solids = [...solidRects, ...dynamicSolids(built)];
    for (const seat of LOUNGE_SEATS) {
      expect(solids.some((r) => rectsOverlap(feetRect(seat), r))).toBe(false);
      expect(isFree(seat)).toBe(true);
      const path = findPath(ENTRY_POINT, seat);
      expect(path.length).toBeGreaterThan(0);
      const end = path[path.length - 1]!;
      expect(Math.hypot(end.x - seat.x, end.y - seat.y)).toBeLessThan(2);
    }
    // Two guests never share a seat.
    expect(new Set(LOUNGE_SEATS.map((p) => `${p.x},${p.y}`)).size).toBe(LOUNGE_SEATS.length);
    setBlockers([]);
  });
});
