import type { InteractableId } from "@/features/game/content/ids";
import {
  px,
  TILE,
  type Point,
  type PropPlacement,
  type Rect,
  type TileKind,
  type WallStyle,
} from "./grid";
import { PROP_SIZES, type PropTexture } from "./propCatalog";
import { closedGates, EXTENSION_LIGHTS, EXTENSION_PROPS, paintExtensions } from "./extensions";
import { paintWestWing, WING_LIGHTS, WING_MIN_COL, WING_PROPS } from "./westWing";

export { px, TILE };
export type { Point, PropPlacement, Rect, TileKind, WallStyle };

/**
 * HOTEL EMPIRE — map: grand lobby with reception, lounge, elevators, the
 * director's office behind it (M3.1) and the west wing of rooms (M3.2, see
 * westWing.ts). Pure data (no Phaser import) so it can be unit-tested.
 *
 * Coordinates: tiles of 16 px. Prop anchors are bottom-centre points in pixels.
 * Perspective: top-down 3/4 — north walls show a 2-tile face, other walls show
 * only their top ("cap"). The west wing uses NEGATIVE columns so that every
 * M3.1 coordinate is unchanged: the map spans columns MAP_MIN_COL..MAP_MAX_COL-1.
 */
export const MAP_MIN_COL = WING_MIN_COL - 1;
/** The restaurant (cols 41–63) and the first floor (cols 64–99) lie east of the lobby. */
export const MAP_MAX_COL = 100;
export const MAP_COLS = MAP_MAX_COL - MAP_MIN_COL;
export const MAP_ROWS = 31;
export const MAP_LEFT = MAP_MIN_COL * TILE;
export const MAP_RIGHT = MAP_MAX_COL * TILE;
export const MAP_WIDTH = MAP_COLS * TILE;
export const MAP_HEIGHT = MAP_ROWS * TILE;

export interface InteractableSpot {
  id: InteractableId;
  /** Points where the player's feet must be (within `radius`) to interact. */
  points: Point[];
  radius: number;
}

export interface Decal {
  kind: "runner" | "medallion-rug" | "lounge-rug" | "office-rug" | "doormat";
  rect: Rect;
}

export interface LightSource {
  x: number;
  y: number;
  radius: number;
  color: number;
  /** Strength multiplier of the additive glow. */
  intensity: number;
  flicker?: boolean;
}

export interface LightShaft {
  /** Bottom-centre of the shaft (window position). */
  x: number;
  y: number;
  width: number;
  length: number;
  direction: "up" | "down";
}

export const CHARACTER_LOOKS = [
  "manager",
  "receptionist",
  "bellhop",
  "guest-a",
  "guest-b",
  // M3.2: the player is the director (V5); more guest looks for real guests (V2).
  "director",
  "guest-c",
  "guest-d",
  "guest-e",
  "guest-f",
  // M3.6: staff uniforms.
  "staff-recep-b",
  "housekeeper",
  "housekeeper-b",
  "bellhop-b",
  "waiter",
  "cook",
  "maintenance",
] as const;

export type CharacterLook = (typeof CHARACTER_LOOKS)[number];

export interface RoutePoint extends Point {
  /** Pause at this point, in milliseconds. */
  wait: number;
}

export interface NpcDefinition {
  id: string;
  look: CharacterLook;
  name: string;
  route: RoutePoint[];
  speed: number;
}

const styleGrid = new Map<string, WallStyle>();

function buildTiles(): TileKind[][] {
  const grid: TileKind[][] = Array.from({ length: MAP_ROWS }, () =>
    Array.from({ length: MAP_COLS }, (): TileKind => "void"),
  );
  const set = (x0: number, y0: number, x1: number, y1: number, kind: TileKind) => {
    for (let y = y0; y <= y1; y++) {
      const row = grid[y];
      if (!row) continue;
      for (let x = x0; x <= x1; x++) row[x - MAP_MIN_COL] = kind;
    }
  };
  const style = (x0: number, y0: number, x1: number, y1: number, wallStyle: WallStyle) => {
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) styleGrid.set(`${x},${y}`, wallStyle);
  };
  // Manager's office (north-east).
  set(23, 0, 33, 8, "cap");
  set(24, 1, 32, 2, "face");
  set(24, 3, 32, 8, "wood");
  // Grand lobby.
  set(1, 9, 36, 28, "cap");
  set(2, 10, 35, 11, "face");
  set(2, 12, 35, 27, "marble");
  // Open doorway between the lobby and the office.
  set(27, 9, 28, 11, "doorway");
  // South façade: windows and the glass entrance doors.
  set(7, 28, 12, 28, "window");
  set(25, 28, 30, 28, "window");
  set(18, 28, 19, 28, "entrance");
  // Pavement outside the hotel.
  set(0, 29, 37, 30, "street");
  // West wing of rooms (M3.2) and its passage through the lobby west wall.
  paintWestWing(set, style);
  // Restaurant and first floor (M3.7–M3.8), separate areas reached by portals.
  paintExtensions(set, style);
  return grid;
}

export const tiles: TileKind[][] = buildTiles();

export function tileAt(tx: number, ty: number): TileKind {
  if (tx < MAP_MIN_COL) return "void";
  return tiles[ty]?.[tx - MAP_MIN_COL] ?? "void";
}

const WALKABLE = new Set<TileKind>([
  "marble",
  "wood",
  "doorway",
  "carpet",
  "corridor",
  "tile",
  "concrete",
]);

export function isWalkableTile(kind: TileKind): boolean {
  return WALKABLE.has(kind);
}

export function wallStyleAt(tx: number, ty: number): WallStyle {
  const wing = styleGrid.get(`${tx},${ty}`);
  if (wing) return wing;
  return tx >= 24 && tx <= 32 && ty <= 2 ? "office" : "lobby";
}

/* ------------------------------------------------------------------ props */

const LOBBY_WALL_BOTTOM = px(12);
const OFFICE_WALL_BOTTOM = px(3);

export const props: PropPlacement[] = [
  // Lobby north wall
  {
    id: "elevator-a",
    texture: "elevator",
    x: px(4),
    y: LOBBY_WALL_BOTTOM,
    layer: "wall",
    interactable: "elevator",
  },
  {
    id: "elevator-b",
    texture: "elevator",
    x: px(7),
    y: LOBBY_WALL_BOTTOM,
    layer: "wall",
    interactable: "elevator",
  },
  {
    id: "notice-board",
    texture: "notice-board",
    x: px(11),
    y: LOBBY_WALL_BOTTOM - 6,
    layer: "wall",
    interactable: "notice-board",
  },
  { id: "wall-clock", texture: "wall-clock", x: px(13.5), y: 180, layer: "wall" },
  { id: "sconce-reception-l", texture: "sconce", x: 244, y: 178, layer: "wall" },
  { id: "reception-plaque", texture: "reception-plaque", x: px(18), y: 178, layer: "wall" },
  { id: "sconce-reception-r", texture: "sconce", x: 332, y: 178, layer: "wall" },
  { id: "key-rack", texture: "key-rack", x: 364, y: 182, layer: "wall" },
  { id: "painting-hills", texture: "painting-hills", x: 400, y: 182, layer: "wall" },
  { id: "painting-sea", texture: "painting-sea", x: 472, y: 182, layer: "wall" },
  { id: "sconce-restaurant-l", texture: "sconce", x: 500, y: 178, layer: "wall" },
  {
    id: "restaurant-door",
    texture: "restaurant-door",
    x: px(33),
    y: LOBBY_WALL_BOTTOM,
    layer: "wall",
    interactable: "restaurant-door",
  },
  { id: "sconce-restaurant-r", texture: "sconce", x: 556, y: 178, layer: "wall" },

  // Reception
  {
    // V3: the left partition is shortened — the gap by the wall is the counter
    // flap through which the director goes behind the desk.
    id: "partition-left",
    texture: "partition-short",
    x: px(12.5),
    y: px(16),
    layer: "floor",
    solid: { w: 16, h: 30 },
  },
  {
    id: "partition-right",
    texture: "partition",
    x: px(23.5),
    y: px(16),
    layer: "floor",
    solid: { w: 16, h: 64 },
  },
  {
    id: "reception-desk",
    texture: "reception-desk",
    x: px(18),
    y: px(16),
    layer: "floor",
    solid: { w: 160, h: 32 },
    shadow: true,
  },
  {
    id: "counter-monitor",
    texture: "counter-monitor",
    x: 232,
    y: 232,
    layer: "floor",
    depthBias: 40,
  },
  { id: "bell", texture: "bell", x: 304, y: 231, layer: "floor", depthBias: 40 },
  {
    id: "ledger",
    texture: "ledger-book",
    x: 336,
    y: 232,
    layer: "floor",
    depthBias: 40,
    interactable: "ledger",
  },
  {
    id: "plant-reception-l",
    texture: "plant-large",
    x: px(8.5),
    y: 222,
    layer: "floor",
    solid: { w: 12, h: 8 },
    shadow: true,
  },
  {
    id: "plant-reception-r",
    texture: "plant-large",
    x: px(25.5),
    y: 222,
    layer: "floor",
    solid: { w: 12, h: 8 },
    shadow: true,
  },

  // Pillars
  ...[
    [13.5, 20],
    [24.5, 20],
    [13.5, 26],
    [24.5, 26],
  ].map(([tx, ty], i): PropPlacement => ({
    id: `pillar-${i}`,
    texture: "pillar",
    x: px(tx ?? 0),
    y: px(ty ?? 0),
    layer: "floor",
    solid: { w: 16, h: 10 },
    shadow: true,
  })),

  // Lounge (west)
  {
    id: "sofa-north",
    texture: "sofa-down",
    x: px(6),
    y: px(17),
    layer: "floor",
    solid: { w: 60, h: 20 },
    shadow: true,
  },
  {
    id: "coffee-table",
    texture: "coffee-table",
    x: px(6),
    y: px(20),
    layer: "floor",
    solid: { w: 32, h: 12 },
    shadow: true,
  },
  {
    id: "sofa-south",
    texture: "sofa-up",
    x: px(6),
    y: px(23),
    layer: "floor",
    solid: { w: 60, h: 18 },
    shadow: true,
  },
  {
    id: "armchair-lounge-w",
    texture: "armchair",
    x: 44,
    y: px(20),
    layer: "floor",
    solid: { w: 18, h: 14 },
    shadow: true,
  },
  {
    id: "armchair-lounge-e",
    texture: "armchair",
    x: 148,
    y: px(20),
    layer: "floor",
    flipX: true,
    solid: { w: 18, h: 14 },
    shadow: true,
  },
  {
    id: "floor-lamp",
    texture: "floor-lamp",
    x: 146,
    y: px(17),
    layer: "floor",
    solid: { w: 8, h: 6 },
    shadow: true,
  },
  {
    id: "side-table",
    texture: "side-table",
    x: 146,
    y: px(23),
    layer: "floor",
    solid: { w: 12, h: 8 },
    shadow: true,
  },
  {
    id: "plant-lounge-n",
    texture: "plant-small",
    x: 42,
    y: px(15),
    layer: "floor",
    solid: { w: 10, h: 6 },
    shadow: true,
  },
  {
    id: "plant-lounge-s",
    texture: "plant-large",
    x: 44,
    y: 440,
    layer: "floor",
    solid: { w: 12, h: 8 },
    shadow: true,
  },

  // Café corner (east)
  {
    id: "cafe-table",
    texture: "round-table",
    x: px(31),
    y: 276,
    layer: "floor",
    solid: { w: 16, h: 8 },
    shadow: true,
  },
  {
    id: "cafe-armchair-w",
    texture: "armchair",
    x: 470,
    y: 282,
    layer: "floor",
    solid: { w: 18, h: 14 },
    shadow: true,
  },
  {
    id: "cafe-armchair-e",
    texture: "armchair",
    x: 522,
    y: 282,
    layer: "floor",
    flipX: true,
    solid: { w: 18, h: 14 },
    shadow: true,
  },
  {
    id: "rope-stanchions",
    texture: "rope-stanchions",
    x: px(33),
    y: 206,
    layer: "floor",
    solid: { w: 40, h: 6 },
    removedBy: "restaurant",
  },
  {
    id: "plant-east-n",
    texture: "plant-large",
    x: 556,
    y: 232,
    layer: "floor",
    solid: { w: 12, h: 8 },
    shadow: true,
  },
  {
    id: "luggage-cart",
    texture: "luggage-cart",
    x: px(32),
    y: 400,
    layer: "floor",
    solid: { w: 30, h: 14 },
    shadow: true,
  },
  {
    id: "plant-east-s",
    texture: "plant-large",
    x: 556,
    y: 440,
    layer: "floor",
    solid: { w: 12, h: 8 },
    shadow: true,
  },
  {
    id: "guestbook",
    texture: "guestbook-lectern",
    x: 352,
    y: 424,
    layer: "floor",
    solid: { w: 12, h: 8 },
    shadow: true,
    interactable: "guestbook",
  },

  // Outside, flanking the entrance
  { id: "topiary-w", texture: "plant-small", x: 268, y: 478, layer: "floor", shadow: true },
  { id: "topiary-e", texture: "plant-small", x: 340, y: 478, layer: "floor", shadow: true },

  // Manager's office
  {
    id: "staff-board",
    texture: "staff-board",
    x: px(25),
    y: OFFICE_WALL_BOTTOM - 4,
    layer: "wall",
    interactable: "staff-board",
  },
  {
    id: "office-window",
    texture: "office-window",
    x: px(30),
    y: OFFICE_WALL_BOTTOM - 4,
    layer: "wall",
  },
  {
    id: "bookshelf",
    texture: "bookshelf",
    x: px(28),
    y: 72,
    layer: "floor",
    solid: { w: 32, h: 16 },
  },
  {
    id: "workstation",
    texture: "workstation",
    x: 488,
    y: 80,
    layer: "floor",
    solid: { w: 48, h: 18 },
    shadow: true,
  },
  {
    id: "office-computer",
    texture: "office-computer",
    x: 484,
    y: 66,
    layer: "floor",
    depthBias: 40,
    interactable: "office-computer",
  },
  {
    id: "office-chair",
    texture: "office-chair",
    x: 486,
    y: 98,
    layer: "floor",
    solid: { w: 12, h: 8 },
    shadow: true,
  },
  {
    id: "filing-cabinet",
    texture: "filing-cabinet",
    x: 520,
    y: 80,
    layer: "floor",
    solid: { w: 14, h: 14 },
    shadow: true,
  },
  {
    id: "office-table",
    texture: "round-table",
    x: 412,
    y: 122,
    layer: "floor",
    solid: { w: 16, h: 8 },
    shadow: true,
  },
  {
    id: "office-plant",
    texture: "plant-large",
    x: 520,
    y: 140,
    layer: "floor",
    solid: { w: 12, h: 8 },
    shadow: true,
  },
  // West wing (M3.2)
  ...WING_PROPS,
  // Extensions and purchases (M3.7–M3.9)
  ...EXTENSION_PROPS,
];

/* ---------------------------------------------------------- interactions */

export const INTERACTION_RADIUS = 20;

export const interactables: InteractableSpot[] = [
  { id: "receptionist", points: [{ x: 280, y: 270 }], radius: INTERACTION_RADIUS },
  {
    id: "ledger",
    points: [
      { x: 336, y: 270 },
      { x: 336, y: 212 },
    ],
    radius: INTERACTION_RADIUS,
  },
  { id: "notice-board", points: [{ x: 176, y: 204 }], radius: INTERACTION_RADIUS },
  {
    id: "elevator",
    points: [
      { x: 64, y: 204 },
      { x: 112, y: 204 },
    ],
    radius: INTERACTION_RADIUS,
  },
  { id: "restaurant-door", points: [{ x: 528, y: 222 }], radius: INTERACTION_RADIUS },
  { id: "entrance", points: [{ x: 304, y: 442 }], radius: INTERACTION_RADIUS },
  { id: "guestbook", points: [{ x: 352, y: 440 }], radius: INTERACTION_RADIUS },
  { id: "staff-board", points: [{ x: 400, y: 62 }], radius: INTERACTION_RADIUS },
  {
    id: "office-computer",
    points: [
      { x: 464, y: 102 },
      { x: 508, y: 102 },
    ],
    radius: INTERACTION_RADIUS,
  },
];

/* ---------------------------------------------------------------- decals */

export const decals: Decal[] = [
  { kind: "runner", rect: { x: px(17), y: px(16), w: px(4), h: px(12) } },
  { kind: "medallion-rug", rect: { x: px(15), y: px(18), w: px(8), h: px(6) } },
  { kind: "lounge-rug", rect: { x: px(3), y: px(15), w: px(7), h: px(9) } },
  { kind: "office-rug", rect: { x: px(25), y: px(5), w: px(7), h: px(4) } },
  { kind: "doormat", rect: { x: px(17), y: px(27), w: px(4), h: px(1) } },
];

/* ---------------------------------------------------------------- lights */

const WARM = 0xffc673;
const SOFT = 0xffe2a8;

export const lights: LightSource[] = [
  { x: 146, y: 240, radius: 70, color: WARM, intensity: 1, flicker: true },
  { x: 146, y: 350, radius: 46, color: WARM, intensity: 0.8, flicker: true },
  { x: 244, y: 172, radius: 46, color: WARM, intensity: 0.9 },
  { x: 332, y: 172, radius: 46, color: WARM, intensity: 0.9 },
  { x: 500, y: 172, radius: 42, color: WARM, intensity: 0.9 },
  { x: 556, y: 172, radius: 42, color: WARM, intensity: 0.9 },
  { x: 288, y: 236, radius: 96, color: SOFT, intensity: 0.7 },
  { x: 304, y: 340, radius: 110, color: SOFT, intensity: 0.45 },
  { x: 80, y: 190, radius: 50, color: SOFT, intensity: 0.5 },
  { x: 506, y: 56, radius: 52, color: WARM, intensity: 0.9, flicker: true },
  { x: 484, y: 60, radius: 30, color: 0x79e3c9, intensity: 0.7 },
  { x: 420, y: 110, radius: 64, color: SOFT, intensity: 0.5 },
  ...WING_LIGHTS,
  ...EXTENSION_LIGHTS,
];

export const lightShafts: LightShaft[] = [
  { x: px(10), y: px(28), width: px(6), length: 120, direction: "up" },
  { x: px(28), y: px(28), width: px(6), length: 120, direction: "up" },
  { x: px(30), y: px(3), width: 30, length: 70, direction: "down" },
];

/* -------------------------------------------------------- spawn and NPCs */

export const playerSpawn: Point = { x: 304, y: 420 };

/* ----------------------------------------------------- reception (M3.2) */

/** Behind the counter: where the director serves the first guest of the queue. */
export const DESK_SERVE: Point = { x: 288, y: 212 };
/** In front of the key rack, behind the counter. */
export const KEY_RACK_POINT: Point = { x: 358, y: 206 };
/** Bottom-centre of the key-rack prop (hooks are drawn over it by the scene). */
export const KEY_RACK: Point = { x: 364, y: 182 };
/** Queue in front of the counter (slot 0 = at the counter, facing the director). */
export const QUEUE_SLOTS: Point[] = [0, 1, 2, 3, 4, 5].map((i) => ({ x: 296, y: 274 + i * 20 }));
/** Just inside the glass doors: where guests appear and leave. */
export const ENTRY_POINT: Point = { x: 304, y: 444 };
/** Litter spots of the hall (indices of `publicAreas.lobbyTrash`). */
export const LOBBY_TRASH_POINTS: Point[] = [
  { x: 232, y: 400 },
  { x: 404, y: 360 },
  { x: 180, y: 432 },
  { x: 470, y: 244 },
];

/** Feet position of the receptionist, standing behind the counter. */
export const receptionistSpot: Point = { x: 280, y: 228 };

export const npcs: NpcDefinition[] = [
  {
    id: "guest-traveller",
    look: "guest-a",
    name: "Cliente",
    speed: 26,
    route: [
      { x: 300, y: 430, wait: 1800 },
      { x: 300, y: 292, wait: 2600 },
      { x: 440, y: 300, wait: 600 },
      { x: 440, y: 380, wait: 1200 },
    ],
  },
  {
    id: "guest-reader",
    look: "guest-b",
    name: "Client",
    speed: 22,
    route: [
      { x: 180, y: 250, wait: 2400 },
      { x: 180, y: 400, wait: 1600 },
      { x: 252, y: 400, wait: 400 },
      { x: 252, y: 300, wait: 900 },
      { x: 180, y: 300, wait: 0 },
    ],
  },
  {
    id: "bellhop",
    look: "bellhop",
    name: "Groom",
    speed: 34,
    route: [
      { x: 470, y: 420, wait: 2200 },
      { x: 440, y: 300, wait: 0 },
      { x: 180, y: 290, wait: 0 },
      { x: 180, y: 248, wait: 0 },
      { x: 112, y: 240, wait: 0 },
      { x: 112, y: 212, wait: 2600 },
      { x: 112, y: 240, wait: 0 },
      { x: 180, y: 248, wait: 0 },
      { x: 180, y: 290, wait: 0 },
      { x: 440, y: 300, wait: 0 },
    ],
  },
];

/* ------------------------------------------------------------- collision */

/** Horizontal runs of non-walkable tiles, merged into rectangles. */
function tileSolids(): Rect[] {
  const rects: Rect[] = [];
  for (let ty = 0; ty < MAP_ROWS; ty++) {
    let start = Number.NaN;
    for (let tx = MAP_MIN_COL; tx <= MAP_MAX_COL; tx++) {
      const solid = tx < MAP_MAX_COL && !isWalkableTile(tileAt(tx, ty));
      if (solid && Number.isNaN(start)) start = tx;
      if (!solid && !Number.isNaN(start)) {
        rects.push({ x: px(start), y: px(ty), w: px(tx - start), h: TILE });
        start = Number.NaN;
      }
    }
  }
  return rects;
}

export function propSolid(prop: PropPlacement): Rect | null {
  if (!prop.solid) return null;
  const { w, h, dy = 0 } = prop.solid;
  return { x: prop.x - w / 2, y: prop.y + dy - h, w, h };
}

/** Walls and the furniture that is always there. */
export const solidRects: Rect[] = [
  ...tileSolids(),
  ...props
    .filter((p) => !p.requires && !p.removedBy)
    .map(propSolid)
    .filter((r): r is Rect => r !== null),
];

/**
 * Collision that depends on what is built (M3.7): the gates of the closed
 * construction sites, and the furniture of what is already built.
 */
export function dynamicSolids(built: readonly string[]): Rect[] {
  return [
    ...closedGates(built),
    ...props
      .filter(
        (p) =>
          (p.requires && built.includes(p.requires)) ||
          (p.removedBy && !built.includes(p.removedBy)),
      )
      .map(propSolid)
      .filter((r): r is Rect => r !== null),
  ];
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** Character collision box (feet), matching the Arcade body set in the scene. */
export const FEET_BOX = { w: 10, h: 6 };

export function feetRect(p: Point): Rect {
  return { x: p.x - FEET_BOX.w / 2, y: p.y - FEET_BOX.h, w: FEET_BOX.w, h: FEET_BOX.h };
}

/**
 * Dynamic blockers: the gates of the construction sites that are still closed
 * (M3.7). The scene updates them when something is built; the pathfinding
 * grids are rebuilt when the version changes.
 */
let blockers: Rect[] = [];
let blockersVersion = 0;

export function setBlockers(rects: Rect[]): void {
  const same =
    rects.length === blockers.length &&
    rects.every((r, i) => {
      const b = blockers[i];
      return b && b.x === r.x && b.y === r.y && b.w === r.w && b.h === r.h;
    });
  if (same) return;
  blockers = rects;
  blockersVersion += 1;
}

export function currentBlockers(): Rect[] {
  return blockers;
}

export function blockerVersion(): number {
  return blockersVersion;
}

/** True when a character standing at `p` overlaps no wall, furniture or closed gate. */
export function isFree(p: Point, solids: Rect[] = solidRects): boolean {
  const box = feetRect(p);
  if (box.x < MAP_LEFT || box.y < 0 || box.x + box.w > MAP_RIGHT || box.y + box.h > MAP_HEIGHT) {
    return false;
  }
  return !solids.some((r) => rectsOverlap(box, r)) && !blockers.some((r) => rectsOverlap(box, r));
}

/** Grid search (4 px steps) of every position a character can reach from `start`. */
export function reachableFrom(start: Point, step = 4): Set<string> {
  const key = (p: Point) => `${p.x},${p.y}`;
  const seen = new Set<string>();
  if (!isFree(start)) return seen;
  const queue: Point[] = [start];
  seen.add(key(start));
  while (queue.length > 0) {
    const p = queue.shift() as Point;
    for (const [dx, dy] of [
      [step, 0],
      [-step, 0],
      [0, step],
      [0, -step],
    ] as const) {
      const n = { x: p.x + dx, y: p.y + dy };
      const k = key(n);
      if (!seen.has(k) && isFree(n)) {
        seen.add(k);
        queue.push(n);
      }
    }
  }
  return seen;
}

export function propSize(texture: PropTexture): { w: number; h: number } {
  return PROP_SIZES[texture];
}
