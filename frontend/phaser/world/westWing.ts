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
 *   rows 0–9   : north rooms  — 102 | 101 | linen room + public WC
 *   rows 10–13 : corridor     (north wall face 10–11, carpet 12–13)
 *   rows 14–23 : south rooms  — works (future 105) | 104 | 103
 *
 * Every room: a bathroom (shower, sink, toilet, towels) behind a partition,
 * a bedroom (bed, nightstand lamp, desk, armchair), a door on the corridor.
 */
export const WING_MIN_COL = -29;

/** Left tile column of each 9-tile block (walls at -29, -19, -9 and 1). */
const B1 = -28;
const B2 = -18;
const B3 = -8;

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
  /** Prop ids of the state-driven furniture. */
  bedProp: string;
  lampProp: string;
  towelsProp: string;
}

function roomLayout(roomId: string, a: number, side: "north" | "south"): RoomLayout {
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
];

export function roomLayoutOf(roomId: string): RoomLayout | undefined {
  return ROOM_LAYOUTS.find((r) => r.roomId === roomId);
}

/* ------------------------------------------------------------ tiles */

type SetTiles = (x0: number, y0: number, x1: number, y1: number, kind: TileKind) => void;
type SetStyle = (x0: number, y0: number, x1: number, y1: number, style: WallStyle) => void;

function paintRoom(set: SetTiles, style: SetStyle, a: number, side: "north" | "south") {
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
  set(B1, 10, 0, 11, "face");
  set(B1, 12, 0, 13, "corridor");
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

  // Works area: future room 105, closed by a barrier.
  set(B1, 15, B1 + 8, 16, "face");
  style(B1, 15, B1 + 8, 16, "service");
  set(B1, 17, B1 + 8, 22, "concrete");
  set(B1 + 5, 14, B1 + 6, 16, "doorway");
}

/* ------------------------------------------------------------ props */

function roomProps(room: RoomLayout): PropPlacement[] {
  const north = room.side === "north";
  const { x: bx, y: top } = room.bounds;
  const bottom = top + room.bounds.h;
  const right = bx + room.bounds.w;
  const id = room.roomId;
  const y = (fromTop: number) => (north ? top + fromTop : bottom - 2);
  return [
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
  ];
}

/** Service points of the wing (linen room, public toilets, works). */
export const WING_POINTS = {
  linenShelf: { x: -110, y: 92 },
  washer: { x: -82, y: 92 },
  fridge: { x: -120, y: 116 },
  wc: { x: -24, y: 92 },
  works: { x: px(B1 + 6), y: px(13) + 6 },
} as const;

/** Where public-toilet dirt is drawn. */
export const WC_MARKER: Point = { x: -36, y: 70 };

export const WING_PROPS: PropPlacement[] = [
  ...ROOM_LAYOUTS.flatMap(roomProps),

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

  // Works area (future room 105)
  {
    id: "works-barrier",
    texture: "barrier",
    x: px(B1 + 6),
    y: px(16) - 2,
    layer: "floor",
    solid: { w: 34, h: 10 },
  },
  { id: "works-sign", texture: "works-sign", x: px(B1 + 3), y: px(14) + 12, layer: "wall" },
  {
    id: "scaffold",
    texture: "scaffold",
    x: px(B1 + 3),
    y: px(21),
    layer: "floor",
    solid: { w: 40, h: 10 },
  },
  {
    id: "cement-bags",
    texture: "cement-bags",
    x: px(B1 + 7),
    y: px(22) + 10,
    layer: "floor",
    solid: { w: 20, h: 8 },
  },

  // Corridor
  ...[-26, -16, -10].map((tx, i): PropPlacement => ({
    id: `corridor-sconce-${i}`,
    texture: "sconce",
    x: px(tx),
    y: 178,
    layer: "wall",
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
  ...[-26, -16, -10].map((tx) => ({
    x: px(tx),
    y: 176,
    radius: 46,
    color: 0xffc673,
    intensity: 0.85,
  })),
  ...ROOM_LAYOUTS.map((r) => ({
    x: r.fixtures.lamp.marker.x,
    y: r.fixtures.lamp.marker.y - 8,
    radius: 54,
    color: 0xffc673,
    intensity: 0.8,
  })),
  { x: -100, y: 90, radius: 50, color: 0xffe2a8, intensity: 0.5 },
  { x: -24, y: 90, radius: 44, color: 0xffe2a8, intensity: 0.5 },
];
