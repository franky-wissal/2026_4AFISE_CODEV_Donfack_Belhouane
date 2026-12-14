import * as Phaser from "phaser";
import { registerTextures } from "../art/registerTextures";

/** Generates every texture and animation (all art is drawn in code), then opens the hotel. */
export class BootScene extends Phaser.Scene {
  static readonly KEY = "BootScene";

  constructor() {
    super(BootScene.KEY);
  }

  create(): void {
    const portraits = registerTextures(this);
    this.registry.set("portraits", portraits);
    this.scene.start("HotelScene");
  }
}
