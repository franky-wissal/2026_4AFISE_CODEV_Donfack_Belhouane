import type { InteractableId } from "@/features/game/content/ids";
import type { PropTexture } from "./propCatalog";

/** Shared grid units of the hotel map (pure data, no Phaser). */
export const TILE = 16;

export const px = (tiles: number) => tiles * TILE;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Point {
  x: number;
  y: number;
}

export type TileKind =
  | "void"
  | "cap"
  | "face"
  | "marble"
  | "wood"
  | "doorway"
  | "window"
  | "entrance"
  | "street"
  /** West wing (M3.2): guest-room carpet, corridor carpet, bathroom tiles, service concrete. */
  | "carpet"
  | "corridor"
  | "tile"
  | "concrete";

export type WallStyle = "lobby" | "office" | "room" | "bath" | "service";

export const inRect = (p: Point, r: Rect) =>
  p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;

export interface PropPlacement {
  id: string;
  texture: PropTexture;
  /** Bottom-centre anchor, in pixels. */
  x: number;
  y: number;
  /** Wall props are drawn behind every character; floor props are depth-sorted. */
  layer: "wall" | "floor";
  flipX?: boolean;
  /** Collision footprint, centred on x, bottom edge at y + (dy ?? 0). */
  solid?: { w: number; h: number; dy?: number };
  /** Added to the depth (y) — used for small objects lying on a counter. */
  depthBias?: number;
  interactable?: InteractableId;
  /** Soft contact shadow painted on the floor under the prop. */
  shadow?: boolean;
  /** Drawn by the scene with a texture that follows the game state (bed, towels…). */
  dynamic?: boolean;
  /** Build item (M3.7) without which the prop is hidden. */
  requires?: string;
  /** Build item that removes the prop (e.g. the "closed" rope of the restaurant). */
  removedBy?: string;
}
