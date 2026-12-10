import * as Phaser from "phaser";
import { EngineCheckScene } from "./scenes/EngineCheckScene";
import { phaserTheme } from "./theme";

/**
 * Creates the Phaser game inside `parent`.
 * Must only be imported dynamically from a client component: Phaser accesses
 * `window` at import time and cannot run during server-side rendering.
 */
export function createGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: phaserTheme.night,
    pixelArt: true,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: 480,
      height: 270,
    },
    banner: false,
    scene: [EngineCheckScene],
  });
}
