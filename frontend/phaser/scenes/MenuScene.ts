import * as Phaser from "phaser";

export class MenuScene extends Phaser.Scene {
  constructor() {
    super("MenuScene");
  }

  create() {
    this.add
      .text(this.cameras.main.centerX, this.cameras.main.centerY - 50, "HOTEL EMPIRE", {
        fontSize: "48px",
        color: "#1e3a8a",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.add
      .text(
        this.cameras.main.centerX,
        this.cameras.main.centerY + 20,
        "Smart Hospitality Manager",
        {
          fontSize: "24px",
          color: "#4b5563",
        }
      )
      .setOrigin(0.5);

    const startBtn = this.add
      .text(this.cameras.main.centerX, this.cameras.main.centerY + 100, "Commencer", {
        fontSize: "24px",
        color: "#ffffff",
        backgroundColor: "#2563eb",
        padding: { x: 20, y: 10 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    startBtn.on("pointerdown", () => {
      this.scene.start("HotelMapScene");
    });
  }
}