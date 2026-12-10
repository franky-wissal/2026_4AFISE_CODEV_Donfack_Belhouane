import * as Phaser from "phaser";

export class DashboardScene extends Phaser.Scene {
  constructor() {
    super("DashboardScene");
  }

  create() {
    this.add
      .text(400, 100, "Tableau de bord", {
        fontSize: "32px",
        color: "#1e3a8a",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // Indicateurs clés (placeholders, reliés à l'API via le frontend React)
    this.add.text(100, 180, "Taux d'occupation: --%", {
      fontSize: "20px",
      color: "#374151",
    });
    this.add.text(100, 220, "Revenu quotidien: -- €", {
      fontSize: "20px",
      color: "#374151",
    });
    this.add.text(100, 260, "Satisfaction client: --/100", {
      fontSize: "20px",
      color: "#374151",
    });
    this.add.text(100, 300, "Réputation hôtel: --/100", {
      fontSize: "20px",
      color: "#374151",
    });
  }
}