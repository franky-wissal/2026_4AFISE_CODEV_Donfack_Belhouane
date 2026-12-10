import * as Phaser from "phaser";
import { phaserTheme } from "../theme";

/**
 * Technical scene used in M1 only to prove that Phaser runs client-side inside
 * Next.js (risk RK-06). It is NOT the hotel map: the 2D hotel environment is
 * built in milestone M3.
 */
export class EngineCheckScene extends Phaser.Scene {
  static readonly KEY = "EngineCheckScene";

  constructor() {
    super(EngineCheckScene.KEY);
  }

  create(): void {
    const { width, height } = this.scale;
    const tile = 16;

    const grid = this.add.graphics();
    grid.lineStyle(1, phaserTheme.nightLine, 1);
    for (let x = 0; x <= width; x += tile) grid.lineBetween(x, 0, x, height);
    for (let y = 0; y <= height; y += tile) grid.lineBetween(0, y, width, y);

    const marker = this.add.rectangle(width / 2, height / 2 - 24, tile * 2, tile * 2, phaserTheme.brass);
    this.tweens.add({
      targets: marker,
      angle: 90,
      duration: 1200,
      ease: "Sine.easeInOut",
      yoyo: true,
      repeat: -1,
    });

    this.add
      .text(width / 2, height / 2 + 24, "Moteur 2D opérationnel", {
        fontFamily: "monospace",
        fontSize: "14px",
        color: phaserTheme.textLight,
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height / 2 + 46, `Phaser ${Phaser.VERSION}`, {
        fontFamily: "monospace",
        fontSize: "11px",
        color: phaserTheme.textBrass,
      })
      .setOrigin(0.5);
  }
}
