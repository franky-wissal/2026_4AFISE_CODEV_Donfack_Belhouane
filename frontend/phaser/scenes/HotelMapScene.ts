import Phaser from "phaser";

export class HotelMapScene extends Phaser.Scene {
  private roomSprites: Map<string, Phaser.GameObjects.Arc> = new Map();

  constructor() {
    super("HotelMapScene");
  }

  create() {
    // Fond de l'hôtel
    this.add
      .image(400, 300, "hotel-bg")
      ?.setDisplaySize(800, 600);

    // Titre de la scène
    this.add
      .text(400, 50, "Plan de l'hôtel", {
        fontSize: "32px",
        color: "#1e3a8a",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // Légende des statuts de chambres
    this.add
      .text(400, 555, "Vert = VACANT | Orange = RESERVED | Rouge = OCCUPIED | Gris = MAINTENANCE", {
        fontSize: "12px",
        color: "#6b7280",
      })
      .setOrigin(0.5);
  }

  renderRoom(roomId: string, x: number, y: number, status: string) {
    const colorMap: Record<string, number> = {
      VACANT: 0x22c55e,
      RESERVED: 0xf59e0b,
      OCCUPIED: 0xef4444,
      DIRTY: 0xef4444,
      CLEANING: 0xa855f7,
      MAINTENANCE: 0x6b7280,
      OUT_OF_ORDER: 0x4b5563,
    };

    const existing = this.roomSprites.get(roomId);
    if (existing) {
      existing.setPosition(x, y);
      existing.setFillStyle(colorMap[status] ?? 0x6b7280);
    } else {
      const sprite = this.add.circle(x, y, 15, colorMap[status] ?? 0x6b7280);
      sprite.setInteractive({ useHandCursor: true });
      sprite.on("pointerdown", () => {
        this.events.emit("room:click", roomId);
      });
      this.roomSprites.set(roomId, sprite);
    }
  }

  updateRoomStatus(roomId: string, status: string) {
    const sprite = this.roomSprites.get(roomId);
    if (sprite) {
      const colorMap: Record<string, number> = {
        VACANT: 0x22c55e,
        RESERVED: 0xf59e0b,
        OCCUPIED: 0xef4444,
        DIRTY: 0xef4444,
        CLEANING: 0xa855f7,
        MAINTENANCE: 0x6b7280,
        OUT_OF_ORDER: 0x4b5563,
      };
      sprite.setFillStyle(colorMap[status] ?? 0x6b7280);
    }
  }
}