import * as Phaser from "phaser";

import { HotelMapScene } from "./scenes/HotelMapScene";
import { phaserTheme } from "./theme";
import type { MapRoom, MapWalker } from "./types";

/**
 * Creates the top-down hotel map inside `parent`.
 * Must only be imported dynamically from a client component: Phaser accesses
 * `window` at import time and cannot run during server-side rendering.
 */
export function createHotelMap(
  parent: HTMLElement,
  rooms: MapRoom[],
  walkers: MapWalker[] = [],
): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: phaserTheme.night,
    pixelArt: false,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: 960,
      height: 540,
    },
    banner: false,
    scene: [new HotelMapScene(rooms, walkers)],
  });
}
