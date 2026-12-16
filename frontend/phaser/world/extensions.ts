import {
  px,
  type Point,
  type PropPlacement,
  type Rect,
  type TileKind,
  type WallStyle,
} from "./grid";
import {
  CORRIDOR_END_COL,
  FLOOR1_BLOCKS,
  paintRoom,
  roomBlock,
  ROOM_LAYOUTS,
  roomProps,
  WING_MIN_COL,
  type RoomLayout,
} from "./westWing";

/**
 * EXTENSIONS (M3.7–M3.8): the restaurant with its kitchen and the first floor
 * are separate areas of the same map, far east of the lobby, reached through
 * portals (the restaurant door, the elevators). Pure data, unit-tested.
 *
 *   cols -49..1  : west wing (starting rooms, 105, corridor extension 106–109)
 *   cols  1..38  : lobby and office (M3.1)
 *   cols 41..63  : restaurant (dining room) and kitchen
 *   cols 64..99  : first floor (landing and rooms 201–206)
 *
 * Everything is painted from the start; what is not built yet is hidden by a
 * cover drawn by the scene and closed by a gate (dynamic collision rectangle).
 */
export const RESTAURANT_COLS = { from: 41, to: 63 } as const;
export const FLOOR1_COLS = { from: 64, to: 99 } as const;

type SetTiles = (x0: number, y0: number, x1: number, y1: number, kind: TileKind) => void;
type SetStyle = (x0: number, y0: number, x1: number, y1: number, style: WallStyle) => void;

/* ------------------------------------------------------------ areas */

export type AreaId = "ground" | "restaurant" | "floor1";

export interface Area {
  id: AreaId;
  label: string;
  /** Pixel bounds (camera and physics). */
  bounds: Rect;
}

export const AREAS: Area[] = [
  {
    id: "ground",
    label: "Rez-de-chaussée",
    bounds: { x: px(WING_MIN_COL - 1), y: 0, w: px(39 - (WING_MIN_COL - 1)), h: px(31) },
  },
  {
    id: "restaurant",
    label: "Restaurant",
    bounds: { x: px(RESTAURANT_COLS.from), y: 0, w: px(23), h: px(22) },
  },
  {
    id: "floor1",
    label: "Premier étage",
    bounds: { x: px(FLOOR1_COLS.from), y: 0, w: px(36), h: px(24) },
  },
];

export function areaAt(p: Point): AreaId {
  if (p.x >= px(FLOOR1_COLS.from)) return "floor1";
  if (p.x >= px(RESTAURANT_COLS.from)) return "restaurant";
  return "ground";
}

export function areaById(id: AreaId): Area {
  return AREAS.find((a) => a.id === id) ?? (AREAS[0] as Area);
}

/** A two-way passage between two areas (both ends are walkable points). */
export interface Portal {
  id: "restaurant" | "elevator";
  /** Build item that opens it. */
  requires: string;
  a: Point;
  b: Point;
}

export const RESTAURANT_ENTRY: Point = { x: px(47), y: px(19) + 6 };
export const FLOOR1_LANDING: Point = { x: px(67), y: px(13) + 6 };

export const PORTALS: Portal[] = [
  { id: "restaurant", requires: "restaurant", a: { x: 528, y: 222 }, b: RESTAURANT_ENTRY },
  { id: "elevator", requires: "floor-1", a: { x: 88, y: 210 }, b: FLOOR1_LANDING },
];

/* ------------------------------------------------------------ restaurant */

/** Dining tables (centre of the table, bottom of the prop). */
export const TABLES: Point[] = [
  { x: px(45), y: px(13) },
  { x: px(50), y: px(13) },
  { x: px(45), y: px(17) },
  { x: px(50), y: px(17) },
];

/** Where guests wait in the lobby lounge (feet), when no room is ready yet. */
export const LOUNGE_SEATS: Point[] = [
  // Between the armchairs and the coffee table, in front of the north sofa,
  // and at both ends of the south sofa: never on a piece of furniture.
  { x: 68, y: 318 },
  { x: 124, y: 318 },
  { x: 80, y: 292 },
  { x: 112, y: 292 },
  { x: 58, y: 346 },
  { x: 134, y: 346 },
];

/** Where the guest of each table sits (feet). */
export const TABLE_SEATS: Point[] = TABLES.map((t) => ({ x: t.x - 18, y: t.y + 2 }));

export const KITCHEN = {
  /** In front of the stove. */
  stove: { x: px(57), y: px(6) + 6 },
  /** Dining side of the pass: dishes are picked up here. */
  pass: { x: px(57) + 8, y: px(12) + 8 },
  /** Kitchen side of the pass (the cook puts the dishes). */
  passInside: { x: px(57) + 8, y: px(8) + 6 },
} as const;

function paintRestaurant(set: SetTiles, style: SetStyle): void {
  const { from, to } = RESTAURANT_COLS;
  set(from, 0, to, 21, "cap");
  // Dining room: walnut floor, teal wallpaper.
  set(from + 1, 1, 52, 2, "face");
  set(from + 1, 3, 52, 19, "wood");
  set(53, 10, to - 1, 19, "wood");
  // Kitchen: white tiles, separated by a wall with a staff door at its east end.
  set(54, 1, to - 1, 2, "face");
  style(54, 1, to - 1, 2, "bath");
  set(54, 3, to - 1, 8, "tile");
  set(53, 9, to - 1, 9, "cap");
  set(to - 2, 9, to - 1, 9, "doorway");
  // Glass doors back to the lobby.
  set(46, 20, 47, 20, "entrance");
}

function restaurantProps(): PropPlacement[] {
  const R = "restaurant";
  const list: PropPlacement[] = [
    {
      id: "kitchen-stove",
      texture: "stove",
      x: px(57),
      y: px(4) + 6,
      layer: "floor",
      solid: { w: 32, h: 12 },
    },
    {
      id: "kitchen-shelf",
      texture: "kitchen-shelf",
      x: px(61),
      y: px(4) + 4,
      layer: "floor",
      solid: { w: 28, h: 8 },
    },
    {
      id: "kitchen-fridge",
      texture: "water-fridge",
      x: px(55),
      y: px(4) + 8,
      layer: "floor",
      solid: { w: 14, h: 8 },
    },
    {
      id: "pass-counter",
      texture: "pass-counter",
      x: px(57) + 8,
      y: px(11) + 4,
      layer: "floor",
      solid: { w: 44, h: 8 },
    },
    { id: "restaurant-sign", texture: "restaurant-sign", x: px(47), y: px(20) - 2, layer: "wall" },
    { id: "restaurant-painting", texture: "painting-sea", x: px(44), y: px(3) - 4, layer: "wall" },
    {
      id: "restaurant-painting-2",
      texture: "painting-hills",
      x: px(50),
      y: px(3) - 4,
      layer: "wall",
    },
    { id: "restaurant-sconce-l", texture: "sconce", x: px(42) + 8, y: px(3) - 6, layer: "wall" },
    { id: "restaurant-sconce-r", texture: "sconce", x: px(52), y: px(3) - 6, layer: "wall" },
    {
      id: "restaurant-plant-n",
      texture: "plant-large",
      x: px(42) + 8,
      y: px(5),
      layer: "floor",
      solid: { w: 12, h: 8 },
      shadow: true,
    },
    {
      id: "restaurant-plant-s",
      texture: "plant-large",
      x: px(61),
      y: px(19) + 8,
      layer: "floor",
      solid: { w: 12, h: 8 },
      shadow: true,
    },
  ];
  TABLES.forEach((t, i) => {
    list.push(
      {
        id: `table-${i}`,
        texture: "dining-table",
        x: t.x,
        y: t.y,
        layer: "floor",
        solid: { w: 20, h: 8 },
        shadow: true,
      },
      { id: `chair-${i}-l`, texture: "dining-chair", x: t.x - 16, y: t.y - 2, layer: "floor" },
      {
        id: `chair-${i}-r`,
        texture: "dining-chair",
        x: t.x + 16,
        y: t.y - 2,
        layer: "floor",
        flipX: true,
      },
    );
  });
  return list.map((p) => ({ ...p, requires: R }));
}

/* ------------------------------------------------------------ first floor */

function paintFloor1(set: SetTiles, style: SetStyle): void {
  const { from, to } = FLOOR1_COLS;
  set(from, 0, to, 23, "cap");
  set(from + 1, 10, to - 1, 11, "face");
  set(from + 1, 12, to - 1, 13, "corridor");
  for (const a of FLOOR1_BLOCKS) {
    paintRoom(set, style, a, "north");
    paintRoom(set, style, a, "south");
  }
}

function floor1Props(): PropPlacement[] {
  const rooms = ROOM_LAYOUTS.filter((r) => r.area === "floor1").flatMap(roomProps);
  return [
    ...rooms,
    {
      id: "floor1-elevator",
      texture: "elevator",
      x: px(67),
      y: px(12),
      layer: "wall",
      requires: "floor-1",
    },
    ...[74, 84, 94].map((tx, i): PropPlacement => ({
      id: `floor1-sconce-${i}`,
      texture: "sconce",
      x: px(tx),
      y: 178,
      layer: "wall",
      requires: "floor-1",
    })),
    {
      id: "floor1-plant",
      texture: "plant-large",
      x: px(65) + 10,
      y: px(13) + 14,
      layer: "floor",
      solid: { w: 12, h: 8 },
      shadow: true,
      requires: "floor-1",
    },
  ];
}

/* ------------------------------------------------------------ purchases in the hotel */

function purchaseProps(): PropPlacement[] {
  return [
    // Vending machine against the lobby north wall, between elevators and board.
    {
      id: "vending",
      texture: "vending",
      x: 144,
      y: px(13) + 6,
      layer: "floor",
      solid: { w: 18, h: 8 },
      shadow: true,
      requires: "vending",
    },
    // Housekeeping cart in the linen room.
    {
      id: "housekeeping-cart",
      texture: "housekeeping-cart",
      x: -92,
      y: 140,
      layer: "floor",
      solid: { w: 28, h: 8 },
      shadow: true,
      requires: "cart",
    },
    // Staff corner in the office.
    {
      id: "staff-armchair-l",
      texture: "armchair",
      x: 398,
      y: 140,
      layer: "floor",
      solid: { w: 18, h: 12 },
      shadow: true,
      requires: "staff-room",
    },
    {
      id: "staff-armchair-r",
      texture: "armchair",
      x: 430,
      y: 140,
      layer: "floor",
      flipX: true,
      solid: { w: 18, h: 12 },
      shadow: true,
      requires: "staff-room",
    },
    // Lounge (zone): two more armchairs around the lobby lounge.
    {
      id: "lounge-armchair-n",
      texture: "armchair",
      x: 44,
      y: px(16) + 4,
      layer: "floor",
      solid: { w: 18, h: 12 },
      shadow: true,
      requires: "lounge",
    },
    {
      id: "lounge-lamp",
      texture: "floor-lamp",
      x: 160,
      y: px(22),
      layer: "floor",
      solid: { w: 8, h: 6 },
      shadow: true,
      requires: "lounge",
    },
    // Decorations
    ...[-24, -14, -4].map((tx, i): PropPlacement => ({
      id: `deco-plant-${i}`,
      texture: "plant-small",
      x: px(tx),
      y: px(12) + 22,
      layer: "floor",
      solid: { w: 10, h: 6 },
      shadow: true,
      requires: "deco-plants",
    })),
    {
      id: "deco-painting-0",
      texture: "painting-hills",
      x: px(-22),
      y: 182,
      layer: "wall",
      requires: "deco-paintings",
    },
    {
      id: "deco-painting-1",
      texture: "painting-sea",
      x: px(-12),
      y: 182,
      layer: "wall",
      requires: "deco-paintings",
    },
    {
      id: "deco-chandelier",
      texture: "chandelier",
      x: px(19),
      y: px(19),
      layer: "floor",
      depthBias: 600,
      requires: "deco-chandelier",
    },
    {
      id: "deco-fountain",
      texture: "fountain",
      x: 448,
      y: 424,
      layer: "floor",
      solid: { w: 28, h: 10 },
      shadow: true,
      requires: "deco-fountain",
    },
    {
      id: "deco-piano",
      texture: "piano",
      x: 112,
      y: 446,
      layer: "floor",
      solid: { w: 34, h: 10 },
      shadow: true,
      requires: "deco-piano",
    },
  ];
}

export function paintExtensions(set: SetTiles, style: SetStyle): void {
  paintRestaurant(set, style);
  paintFloor1(set, style);
}

export const EXTENSION_PROPS: PropPlacement[] = [
  ...restaurantProps(),
  ...floor1Props(),
  ...purchaseProps(),
];

export const EXTENSION_LIGHTS = [
  { x: px(42) + 8, y: px(3) - 8, radius: 46, color: 0xffc673, intensity: 0.9 },
  { x: px(52), y: px(3) - 8, radius: 46, color: 0xffc673, intensity: 0.9 },
  ...TABLES.map((t) => ({ x: t.x, y: t.y - 8, radius: 30, color: 0xffd27f, intensity: 0.8 })),
  { x: px(57), y: px(5), radius: 60, color: 0xffe2a8, intensity: 0.7 },
  ...[74, 84, 94].map((tx) => ({
    x: px(tx),
    y: 176,
    radius: 46,
    color: 0xffc673,
    intensity: 0.85,
  })),
  { x: px(67), y: 190, radius: 50, color: 0xffe2a8, intensity: 0.6 },
  ...ROOM_LAYOUTS.filter((r) => r.area === "floor1").map((r) => ({
    x: r.fixtures.lamp.marker.x,
    y: r.fixtures.lamp.marker.y - 8,
    radius: 54,
    color: 0xffc673,
    intensity: 0.8,
  })),
];

/* ------------------------------------------------------------ construction plan */

export interface ConstructionSite {
  /** Build item that opens the site. */
  id: string;
  /** Collision rectangle while the site is closed. */
  gate: Rect;
  /** Area hidden by the cover while the site is closed. */
  cover: Rect;
  /** Where the barrier is drawn (bottom-centre). */
  barrier: Point;
  /** Where the "TRAVAUX" sign is drawn (bottom-centre), if any. */
  sign?: Point;
  /** Room slot (a room) or a whole zone. */
  kind: "room" | "zone";
}

function roomSite(layout: RoomLayout): ConstructionSite {
  const a = roomBlock(layout);
  const north = layout.side === "north";
  return {
    id: layout.requires ?? "",
    kind: "room",
    gate: north
      ? { x: px(a + 5), y: px(9), w: px(2), h: px(2) }
      : { x: px(a + 5), y: px(14), w: px(2), h: px(2) },
    cover: north
      ? { x: px(a), y: px(1), w: px(9), h: px(8) }
      : { x: px(a), y: px(15), w: px(9), h: px(8) },
    barrier: north ? { x: px(a + 6), y: px(12) - 2 } : { x: px(a + 6), y: px(16) - 2 },
    sign: north ? { x: px(a + 3), y: px(12) - 6 } : { x: px(a + 3), y: px(14) + 12 },
  };
}

export const CONSTRUCTION_SITES: ConstructionSite[] = [
  ...ROOM_LAYOUTS.filter((r) => r.requires).map(roomSite),
  {
    id: "corridor-west",
    kind: "zone",
    gate: { x: px(CORRIDOR_END_COL), y: px(12), w: px(1), h: px(2) },
    cover: { x: px(WING_MIN_COL), y: 0, w: px(CORRIDOR_END_COL - WING_MIN_COL), h: px(24) },
    barrier: { x: px(CORRIDOR_END_COL) + 8, y: px(14) - 1 },
  },
];

/** Gates closed for this list of built items. */
export function closedGates(built: readonly string[]): Rect[] {
  return CONSTRUCTION_SITES.filter((site) => !built.includes(site.id)).map((site) => site.gate);
}
