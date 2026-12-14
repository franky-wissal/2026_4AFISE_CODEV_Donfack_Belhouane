import {
  px,
  type Point,
  type PropPlacement,
  type Rect,
  type TileKind,
  type WallStyle,
} from "./grid";

/**
 * WEST WING (M3.2, change V4): the four Standard rooms of the starting hotel,
 * the linen room, the public toilets and a works area for the next room.
 *
 * The wing is built WEST of the M3.1 lobby, in negative tile columns, so that
 * no coordinate of the lobby or of the office changes. The lobby west wall gets
 * a 2-tile passage (rows 12–13) into the corridor.
 *
 *   rows 0–9   : north rooms  — 108 | 106 ‖ 102 | 101 | linen room + public WC
 *   rows 10–13 : corridor     (north wall face 10–11, carpet 12–13)
 *   rows 14–23 : south rooms  — 109 | 107 ‖ 105 | 104 | 103
 *
 * ‖ is the end wall of the starting corridor (column -29): the corridor
 * extension (M3.7) opens it onto four more room slots (106–109). Room 105
 * replaces the works area. Unbuilt slots are painted as rooms but covered and
 * closed by the scene (see constructionPlan in extensions.ts).
 *
 * The first floor (M3.7, rooms 201–206) uses the same room layout far east of
 * the map (FLOOR1_BLOCKS), reached by the elevators.
 *
 * Every room: a bathroom (shower, sink, toilet, towels) behind a partition,
 * a bedroom (bed, nightstand lamp, desk, armchair, wardrobe), a door on the corridor.
 */
export const WING_MIN_COL = -49;

/** Left tile column of each 9-tile block (walls at -49, -39, -29, -19, -9 and 1). */
const B1 = -28;
const B2 = -18;
const B3 = -8;
const B4 = -38;
const B5 = -48;
/** End wall of the starting corridor, opened by the extension. */
export const CORRIDOR_END_COL = -29;
/** First-floor blocks (walls at 69, 79, 89, 99). */
export const FLOOR1_BLOCKS = [70, 80, 90] as const;

export type FixtureId =
  "bed" | "towels" | "sink" | "toilet" | "shower" | "desk" | "lamp" | "trash-0" | "trash-1";

export interface Fixture {
  /** Where the director's feet must be to use it. */
  point: Point;
  /** Where the dirt / litter marker is drawn. */
  marker: Point;
}

export interface RoomLayout {
  roomId: string;
  number: number;
  side: "north" | "south";
  /** Whole interior (bedroom + bathroom), used to know who is inside. */
  bounds: Rect;
  /** Walk target in the corridor, in front of the door. */
  door: Point;
  /** Just inside the door. */
  entry: Point;
  /** Where the guest stands or rests during the stay. */
  rest: Point[];
  fixtures: Record<FixtureId, Fixture>;
  /** Plaque next to the door (number + status light). */
  plaque: Point;
  /** Build item that creates the room (null: a starting room). */
  requires: string | null;
  /** Map area of the room. */
  area: "ground" | "floor1";
  /** Prop ids of the state-driven furniture. */
  bedProp: string;
  lampProp: string;
  towelsProp: string;
}

export function roomLayout(
  roomId: string,
  a: number,
  side: "north" | "south",
  requires: string | null = null,
): RoomLayout {
  const bx = px(a); // bathroom left edge
  const right = px(a + 9); // bedroom right edge
  const doorX = px(a + 6);
  const north = side === "north";
  const top = north ? px(3) : px(17);
  const bottom = north ? px(9) : px(23);
  // North rooms: furniture against the north (face) wall, door at the bottom.
  // South rooms: the same room mirrored vertically, door at the top.
  const fy = (fromTop: number, fromBottom: number) => (north ? top + fromTop : bottom - fromBottom);
  const bedX = right - 20;
  return {
    roomId,
    number: Number(roomId),
    side,
    bounds: { x: bx, y: top, w: right - bx, h: bottom - top },
    door: { x: doorX, y: north ? px(12) + 10 : px(14) - 4 },
    entry: { x: doorX, y: north ? bottom - 6 : top + 14 },
    rest: north
      ? [
          { x: bx + 104, y: top + 64 },
          { x: right - 28, y: top + 76 },
        ]
      : [
          { x: bx + 104, y: top + 40 },
          { x: right - 28, y: top + 30 },
        ],
    fixtures: {
      bed: { point: { x: bedX, y: fy(56, 44) }, marker: { x: bedX, y: fy(30, 20) } },
      lamp: { point: { x: bx + 100, y: fy(32, 18) }, marker: { x: bx + 100, y: fy(10, 10) } },
      desk: { point: { x: bx + 78, y: fy(34, 20) }, marker: { x: bx + 78, y: fy(14, 8) } },
      "trash-0": { point: { x: bx + 90, y: fy(70, 62) }, marker: { x: bx + 90, y: fy(70, 62) } },
      "trash-1": {
        point: { x: right - 40, y: fy(66, 56) },
        marker: { x: right - 40, y: fy(66, 56) },
      },
      shower: { point: { x: bx + 13, y: fy(40, 56) }, marker: { x: bx + 13, y: fy(16, 80) } },
      sink: { point: { x: bx + 36, y: fy(28, 68) }, marker: { x: bx + 36, y: fy(8, 86) } },
      toilet: { point: { x: bx + 12, y: fy(78, 18) }, marker: { x: bx + 12, y: fy(90, 6) } },
      towels: north
        ? { point: { x: bx + 22, y: top + 58 }, marker: { x: bx + 40, y: top + 104 - 52 } }
        : { point: { x: bx + 40, y: bottom - 18 }, marker: { x: bx + 40, y: bottom - 10 } },
    },
    plaque: north ? { x: doorX - 26, y: px(12) - 12 } : { x: doorX - 26, y: px(15) - 1 },
    requires,
    area: a >= FLOOR1_BLOCKS[0] ? "floor1" : "ground",
    bedProp: `bed-${roomId}`,
    lampProp: `nightstand-${roomId}`,
    towelsProp: `towels-${roomId}`,
  };
}

export const ROOM_LAYOUTS: RoomLayout[] = [
  roomLayout("101", B2, "north"),
  roomLayout("102", B1, "north"),
  roomLayout("103", B3, "south"),
  roomLayout("104", B2, "south"),
  roomLayout("105", B1, "south", "room-105"),
  roomLayout("106", B4, "north", "room-106"),
  roomLayout("107", B4, "south", "room-107"),
  roomLayout("108", B5, "north", "room-108"),
  roomLayout("109", B5, "south", "room-109"),
  roomLayout("201", FLOOR1_BLOCKS[0], "north", "room-201"),
  roomLayout("202", FLOOR1_BLOCKS[1], "north", "room-202"),
  roomLayout("203", FLOOR1_BLOCKS[2], "north", "room-203"),
  roomLayout("204", FLOOR1_BLOCKS[0], "south", "room-204"),
  roomLayout("205", FLOOR1_BLOCKS[1], "south", "room-205"),
  roomLayout("206", FLOOR1_BLOCKS[2], "south", "room-206"),
];

/** Left tile column of the block of a room (for painting and covers). */
export function roomBlock(layout: RoomLayout): number {
  return Math.round(layout.bounds.x / 16);
}

export function roomLayoutOf(roomId: string): RoomLayout | undefined {
  return ROOM_LAYOUTS.find((r) => r.roomId === roomId);
}

/* ------------------------------------------------------------ tiles */

type SetTiles = (x0: number, y0: number, x1: number, y1: number, kind: TileKind) => void;
type SetStyle = (x0: number, y0: number, x1: number, y1: number, style: WallStyle) => void;

export function paintRoom(set: SetTiles, style: SetStyle, a: number, side: "north" | "south") {
  const north = side === "north";
  const faceY = north ? 1 : 15;
  const floorY0 = north ? 3 : 17;
  const floorY1 = north ? 8 : 22;
  set(a, faceY, a + 8, faceY + 1, "face");
  style(a + 4, faceY, a + 8, faceY + 1, "room");
  style(a, faceY, a + 3, faceY + 1, "bath");
  set(a, floorY0, a + 2, floorY1, "tile");
  set(a + 4, floorY0, a + 8, floorY1, "carpet");
  // Bathroom partition with its opening next to the room door.
  if (north) set(a + 3, 7, a + 3, 8, "tile");
  else set(a + 3, 17, a + 3, 18, "tile");
  // Door on the corridor.
  if (north) set(a + 5, 9, a + 6, 11, "doorway");
  else set(a + 5, 14, a + 6, 16, "doorway");
}

/** Paints the wing into the map grid (called by hotelMap's grid builder). */
export function paintWestWing(set: SetTiles, style: SetStyle): void {
  set(WING_MIN_COL, 0, 1, 23, "cap");
  // Corridor and the passage through the lobby west wall (doors are cut after).
  set(B5, 10, 0, 11, "face");
  set(B5, 12, 0, 13, "corridor");
  set(1, 12, 1, 13, "corridor");

  paintRoom(set, style, B2, "north"); // 101
  paintRoom(set, style, B1, "north"); // 102
  paintRoom(set, style, B3, "south"); // 103
  paintRoom(set, style, B2, "south"); // 104

  // Linen room (-8..-5) and public toilets (-3..0), wall at -4.
  set(B3, 1, B3 + 3, 2, "face");
  style(B3, 1, B3 + 3, 2, "service");
  set(B3, 3, B3 + 3, 8, "concrete");
  set(B3 + 1, 9, B3 + 2, 11, "doorway");
  set(B3 + 5, 1, B3 + 8, 2, "face");
  style(B3 + 5, 1, B3 + 8, 2, "bath");
  set(B3 + 5, 3, B3 + 8, 8, "tile");
  set(B3 + 6, 9, B3 + 7, 11, "doorway");

  // Room 105 (the former works area) and the extension slots 106–109.
  paintRoom(set, style, B1, "south"); // 105
  paintRoom(set, style, B4, "north"); // 106
  paintRoom(set, style, B4, "south"); // 107
  paintRoom(set, style, B5, "north"); // 108
  paintRoom(set, style, B5, "south"); // 109
  // The extension wall face at the corridor end (closed until the works).
  style(CORRIDOR_END_COL, 10, CORRIDOR_END_COL, 11, "service");
}

/* ------------------------------------------------------------ props */

export function roomProps(room: RoomLayout): PropPlacement[] {
  const north = room.side === "north";
  const { x: bx, y: top } = room.bounds;
  const bottom = top + room.bounds.h;
  const right = bx + room.bounds.w;
  const id = room.roomId;
  const y = (fromTop: number) => (north ? top + fromTop : bottom - 2);
  const requires = room.requires ?? undefined;
  const list: PropPlacement[] = [
    {
      id: room.bedProp,
      texture: north ? "bed-made" : "bed-up-made",
      x: right - 20,
      y: north ? top + 42 : bottom - 2,
      layer: "floor",
      solid: { w: 30, h: 38 },
      shadow: true,
      dynamic: true,
    },
    {
      id: room.lampProp,
      texture: "nightstand",
      x: bx + 100,
      y: y(18),
      layer: "floor",
      solid: { w: 10, h: 8 },
      shadow: true,
      dynamic: true,
    },
    {
      id: `desk-${id}`,
      texture: "room-desk",
      x: bx + 78,
      y: y(20),
      layer: "floor",
      solid: { w: 22, h: 10 },
      shadow: true,
    },
    {
      id: `armchair-${id}`,
      texture: "armchair",
      x: right - 12,
      y: north ? bottom - 6 : top + 20,
      layer: "floor",
      flipX: true,
      solid: { w: 18, h: 14 },
      shadow: true,
    },
    {
      id: `shower-${id}`,
      texture: "shower",
      x: bx + 13,
      y: north ? top + 26 : top + 26,
      layer: "floor",
      solid: { w: 22, h: 22 },
    },
    {
      id: `sink-${id}`,
      texture: "bath-sink",
      x: bx + 36,
      y: top + 14,
      layer: "floor",
      solid: { w: 14, h: 6 },
    },
    {
      id: `toilet-${id}`,
      texture: "toilet",
      x: bx + 12,
      y: bottom - 2,
      layer: "floor",
      solid: { w: 12, h: 10 },
      shadow: true,
    },
    {
      id: room.towelsProp,
      texture: "towel-stand",
      x: bx + 40,
      y: north ? top + 60 : bottom - 2,
      layer: "floor",
      solid: { w: 10, h: 6 },
      dynamic: true,
    },
    {
      id: `wardrobe-${id}`,
      texture: "wardrobe",
      x: bx + 73,
      y: north ? bottom - 2 : top + 30,
      layer: "floor",
      solid: { w: 16, h: 8 },
      shadow: true,
    },
  ];
  return list.map((p) => ({ ...p, requires }));
}

/** Service points of the wing (linen room, public toilets, works). */
export const WING_POINTS = {
  linenShelf: { x: -110, y: 92 },
  washer: { x: -82, y: 92 },
  fridge: { x: -120, y: 116 },
  wc: { x: -24, y: 92 },
  /** Corridor end: where the extension works are announced. */
  works: { x: px(CORRIDOR_END_COL) + 8, y: px(13) + 6 },
} as const;

/** Where public-toilet dirt is drawn. */
export const WC_MARKER: Point = { x: -36, y: 70 };

export const WING_PROPS: PropPlacement[] = [
  ...ROOM_LAYOUTS.filter((r) => r.area === "ground").flatMap(roomProps),

  // Linen room
  {
    id: "linen-shelf",
    texture: "linen-shelf",
    x: -110,
    y: 72,
    layer: "floor",
    solid: { w: 28, h: 14 },
    shadow: true,
    dynamic: true,
  },
  {
    id: "washer",
    texture: "washer",
    x: -82,
    y: 72,
    layer: "floor",
    solid: { w: 18, h: 12 },
    shadow: true,
  },
  {
    id: "water-fridge",
    texture: "water-fridge",
    x: -120,
    y: 140,
    layer: "floor",
    solid: { w: 14, h: 8 },
    shadow: true,
  },
  { id: "linen-sign", texture: "linen-sign", x: -122, y: 176, layer: "wall" },

  // Public toilets
  {
    id: "wc-toilet",
    texture: "toilet",
    x: -36,
    y: 66,
    layer: "floor",
    solid: { w: 12, h: 10 },
    shadow: true,
  },
  {
    id: "wc-sink",
    texture: "bath-sink",
    x: -12,
    y: 62,
    layer: "floor",
    solid: { w: 14, h: 6 },
  },
  { id: "wc-sign", texture: "wc-sign", x: -42, y: 176, layer: "wall" },

  // Corridor
  ...[-26, -16, -10].map((tx, i): PropPlacement => ({
    id: `corridor-sconce-${i}`,
    texture: "sconce",
    x: px(tx),
    y: 178,
    layer: "wall",
  })),
  ...[-46, -36].map((tx, i): PropPlacement => ({
    id: `extension-sconce-${i}`,
    texture: "sconce",
    x: px(tx),
    y: 178,
    layer: "wall",
    requires: "corridor-west",
  })),
  {
    id: "corridor-plant",
    texture: "plant-small",
    x: px(B1) + 10,
    y: px(12) + 22,
    layer: "floor",
    solid: { w: 10, h: 6 },
    shadow: true,
  },
];

export const WING_LIGHTS = [
  ...[-46, -36, -26, -16, -10].map((tx) => ({
    x: px(tx),
    y: 176,
    radius: 46,
    color: 0xffc673,
    intensity: 0.85,
  })),
  ...ROOM_LAYOUTS.filter((r) => r.area === "ground").map((r) => ({
    x: r.fixtures.lamp.marker.x,
    y: r.fixtures.lamp.marker.y - 8,
    radius: 54,
    color: 0xffc673,
    intensity: 0.8,
  })),
  { x: -100, y: 90, radius: 50, color: 0xffe2a8, intensity: 0.5 },
  { x: -24, y: 90, radius: 44, color: 0xffe2a8, intensity: 0.5 },
];
