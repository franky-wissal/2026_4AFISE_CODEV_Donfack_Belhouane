import * as Phaser from "phaser";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("BootScene");
  }

  preload() {
    // Chargement des assets de base
    this.load.image("room", "assets/images/room.png");
    this.load.image("hotel-bg", "assets/images/hotel-bg.png");
    this.load.image("staff-icon", "assets/images/staff-icon.png");
    this.load.image("guest-icon", "assets/images/guest-icon.png");
  }

  create() {
    this.scene.start("MenuScene");
  }
}