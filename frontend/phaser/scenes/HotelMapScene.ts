import * as Phaser from "phaser";

import { ROOM_STATUS_STYLES } from "@/features/rooms/room-status";
import { phaserTheme } from "../theme";
import type { MapRoom } from "../types";

/**
 * Top-down hotel map: three floors of eight rooms plus the reception hall.
 *
 * The scene is render-only. It never decides a room status; it paints what the
 * data layer gives it and emits `room:click` on the game event emitter so React
 * can show the room sheet. State transitions stay in the backend domain.
 */
export class HotelMapScene extends Phaser.Scene {
  static readonly KEY = "HotelMapScene";

  /** Emitted on `game.events` when the player clicks a room. Payload: room id. */
  static readonly ROOM_CLICK_EVENT = "room:click";

  private readonly tiles = new Map<string, Phaser.GameObjects.Rectangle>();
  private readonly rooms: MapRoom[];
  private selectedId: string | null = null;

  constructor(rooms: MapRoom[]) {
    super(HotelMapScene.KEY);
    this.rooms = rooms;
  }

  create(): void {
    const { width } = this.scale;
    this.cameras.main.setBackgroundColor(phaserTheme.night);

    this.add
      .text(14, 8, "PLAN DE L'HÔTEL", {
        fontFamily: "monospace",
        fontSize: "10px",
        color: phaserTheme.textBrass,
      })
      .setOrigin(0, 0);

    this.add
      .text(width - 14, 8, `${this.rooms.length} CHAMBRES`, {
        fontFamily: "monospace",
        fontSize: "8px",
        color: phaserTheme.textLight,
      })
      .setOrigin(1, 0)
      .setAlpha(0.6);

    const floors = [1, 2, 3];
    const bandTops = [26, 88, 150];
    const roomWidth = 44;
    const roomHeight = 26;
    const gapX = 5;
    const startX = 58;

    floors.forEach((floor, index) => {
      const top = bandTops[index];

      // Floor slab
      this.add
        .rectangle(8, top, width - 16, 54, phaserTheme.nightSoft)
        .setOrigin(0, 0)
        .setStrokeStyle(1, phaserTheme.nightLine);

      this.add
        .text(14, top + 5, `ÉTAGE ${floor}`, {
          fontFamily: "monospace",
          fontSize: "7px",
          color: phaserTheme.textBrass,
        })
        .setOrigin(0, 0);

      // Corridor line
      this.add
        .rectangle(8, top + 50, width - 16, 1, phaserTheme.nightLine)
        .setOrigin(0, 0)
        .setAlpha(0.8);

      const floorRooms = this.rooms
        .filter((room) => room.floor === floor)
        .sort((a, b) => a.number.localeCompare(b.number));

      floorRooms.forEach((room, roomIndex) => {
        const x = startX + roomIndex * (roomWidth + gapX);
        const y = top + 16;
        this.drawRoom(room, x, y, roomWidth, roomHeight);
      });
    });

    // Reception hall
    const receptionTop = 212;
    this.add
      .rectangle(8, receptionTop, width - 16, 30, phaserTheme.nightSoft)
      .setOrigin(0, 0)
      .setStrokeStyle(1, phaserTheme.nightLine);

    this.add
      .text(width / 2, receptionTop + 15, "RÉCEPTION · HALL · RESTAURANT", {
        fontFamily: "monospace",
        fontSize: "8px",
        color: phaserTheme.textLight,
      })
      .setOrigin(0.5)
      .setAlpha(0.75);

    this.add
      .text(width / 2, 256, "Cliquez sur une chambre pour afficher sa fiche", {
        fontFamily: "monospace",
        fontSize: "7px",
        color: phaserTheme.textLight,
      })
      .setOrigin(0.5)
      .setAlpha(0.45);
  }

  /** Paints one room tile and wires hover/click feedback. */
  private drawRoom(room: MapRoom, x: number, y: number, width: number, height: number): void {
    const style = ROOM_STATUS_STYLES[room.status];

    const tile = this.add
      .rectangle(x, y, width, height, style.mapColor)
      .setOrigin(0, 0)
      .setStrokeStyle(1, phaserTheme.nightLine)
      .setInteractive({ useHandCursor: true });

    const label = this.add
      .text(x + width / 2, y + height / 2, room.number, {
        fontFamily: "monospace",
        fontSize: "9px",
        color: phaserTheme.textLight,
      })
      .setOrigin(0.5);

    tile.on("pointerover", () => {
      tile.setFillStyle(style.mapColorHover);
      tile.setStrokeStyle(2, phaserTheme.brass);
      label.setColor(phaserTheme.textBrass);
    });

    tile.on("pointerout", () => {
      tile.setFillStyle(style.mapColor);
      this.applyStroke(tile, room.id);
      label.setColor(phaserTheme.textLight);
    });

    tile.on("pointerdown", () => {
      this.selectRoom(room.id);
      this.game.events.emit(HotelMapScene.ROOM_CLICK_EVENT, room.id);
    });

    this.tiles.set(room.id, tile);
    if (this.selectedId === room.id) this.applyStroke(tile, room.id);
  }

  /** Draws the ivory outline on the selected tile, a thin line on the others. */
  private applyStroke(tile: Phaser.GameObjects.Rectangle, roomId: string): void {
    if (roomId === this.selectedId) {
      tile.setStrokeStyle(2, phaserTheme.ivory);
    } else {
      tile.setStrokeStyle(1, phaserTheme.nightLine);
    }
  }

  /** Highlights a room without emitting `room:click` (React owns the selection). */
  selectRoom(roomId: string | null): void {
    this.selectedId = roomId;
    this.tiles.forEach((tile, id) => this.applyStroke(tile, id));
  }

  /** Repaints a tile when its status changes (used once the API is wired). */
  updateRoomStatus(roomId: string, status: MapRoom["status"]): void {
    const tile = this.tiles.get(roomId);
    if (!tile) return;
    tile.setFillStyle(ROOM_STATUS_STYLES[status].mapColor);
  }
}
