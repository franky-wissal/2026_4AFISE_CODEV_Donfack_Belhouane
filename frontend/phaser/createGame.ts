import * as Phaser from "phaser";
import type { GameStore } from "@/features/game/state/gameStore";
import { BootScene } from "./scenes/BootScene";
import { HotelScene } from "./scenes/HotelScene";
import { phaserTheme } from "./theme";

/**
 * Creates the full-screen Phaser game inside `parent`.
 * Must only be imported dynamically from a client component: Phaser accesses
 * `window` at import time and cannot run during server-side rendering.
 */
export function createGame(parent: HTMLElement, store: GameStore): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: phaserTheme.void,
    pixelArt: true,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: parent.clientWidth || 960,
      height: parent.clientHeight || 540,
    },
    physics: {
      default: "arcade",
      arcade: { debug: false },
    },
    banner: false,
    callbacks: {
      preBoot: (game) => {
        game.registry.set("store", store);
      },
    },
    scene: [BootScene, HotelScene],
  });
}
