import * as Phaser from "phaser";

import { ROOM_STATUS_STYLES } from "@/features/rooms/room-status";
import { phaserTheme } from "../theme";
import type { GameClock, MapRoom, MapWalker, WalkerArrival, WalkerKind } from "../types";

const WORLD_WIDTH = 960;
const WORLD_HEIGHT = 540;

const FLOOR_TOPS = [14, 154, 294] as const;

const ROOM_X = 96;
const ROOM_WIDTH = 100;
const ROOM_GAP = 6;
const ROOM_TOP_OFFSET = 8;
const ROOM_HEIGHT = 84;

const CORRIDOR_TOP_OFFSET = 94;
const CORRIDOR_HEIGHT = 30;

const LOBBY_TOP = 430;
const LOBBY_HEIGHT = 96;

const ELEVATOR_X = 16;
const ELEVATOR_WIDTH = 68;
const ELEVATOR_BOTTOM = 422;

/** Where characters enter the corridor from the elevator. */
const ELEVATOR_MOUTH_X = 104;

const CHARACTER_DEPTH = 60;
const ROOM_DEPTH = 40;
const TOOLTIP_DEPTH = 300;

interface RoomLayout {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Centre of the room, used for tooltips and character destinations. */
  cx: number;
  /** Centre of the corridor on this floor. */
  corridorY: number;
}

interface CharacterPalette {
  body: number;
  accent: number;
  skin: number;
}

const CHARACTERS: Record<WalkerKind, CharacterPalette> = {
  guest: { body: 0x7dd3fc, accent: 0x0c4a6e, skin: 0xf1c9a5 },
  housekeeper: { body: 0x2dd4bf, accent: 0x115e59, skin: 0xd9a06b },
  maintenance: { body: 0xfbbf24, accent: 0x92400e, skin: 0xe8b48a },
  receptionist: { body: 0xb8955a, accent: 0x6b4f27, skin: 0xf1c9a5 },
  waiter: { body: 0xe5e7eb, accent: 0x1f2937, skin: 0xe8b48a },
  chef: { body: 0xf8fafc, accent: 0x334155, skin: 0xe8b48a },
};

/**
 * Top-down, animated cutaway of the hotel.
 *
 * The scene is presentation-only. It paints the room statuses it is given,
 * animates cosmetic walkers and a decorative clock, and emits `room:click`
 * when the player selects a room. It never computes occupancy, revenue or a
 * room transition: those stay in backend/src/domain.
 */
export class HotelMapScene extends Phaser.Scene {
  static readonly KEY = "HotelMapScene";

  /** Emitted on `game.events` when the player clicks a room. Payload: room id. */
  static readonly ROOM_CLICK_EVENT = "room:click";

  /** Emitted when a character reaches its room. Payload: WalkerArrival. */
  static readonly WALKER_EVENT = "walker:arrive";

  /** Emitted every in-game tick. Payload: GameClock. */
  static readonly CLOCK_EVENT = "clock:tick";

  private readonly rooms: MapRoom[];
  private readonly walkers: MapWalker[];
  private readonly layouts = new Map<string, RoomLayout>();
  private readonly frames = new Map<string, Phaser.GameObjects.Rectangle>();
  private readonly statusTints = new Map<string, Phaser.GameObjects.Rectangle>();
  private readonly statusDots = new Map<string, Phaser.GameObjects.Arc>();

  private selectedId: string | null = null;
  private hoverLabel?: Phaser.GameObjects.Text;
  private walkerCursor = 0;
  private activeWalkers = 0;
  private speed = 1;
  private minutes = 9 * 60;

  constructor(rooms: MapRoom[], walkers: MapWalker[] = []) {
    super(HotelMapScene.KEY);
    this.rooms = rooms;
    this.walkers = walkers;
  }

  create(): void {
    this.cameras.main.setBackgroundColor(phaserTheme.night);

    this.drawBuilding();
    this.drawElevator();
    this.drawLobby();
    this.drawFloors();

    this.hoverLabel = this.add
      .text(0, 0, "", {
        fontFamily: "monospace",
        fontSize: "10px",
        color: "#0b1220",
        backgroundColor: "#f5ecda",
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5, 0)
      .setDepth(TOOLTIP_DEPTH)
      .setVisible(false);

    if (this.selectedId) this.selectRoom(this.selectedId);

    this.game.events.emit(HotelMapScene.CLOCK_EVENT, this.clockPayload());

    // Decorative rhythm: the clock advances and characters keep walking.
    this.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => {
        if (this.speed === 0) return;
        this.minutes = (this.minutes + 2 * this.speed) % (24 * 60);
        this.game.events.emit(HotelMapScene.CLOCK_EVENT, this.clockPayload());
      },
    });

    this.time.addEvent({
      delay: 1700,
      loop: true,
      callback: () => this.spawnNextWalker(),
    });

    this.time.delayedCall(500, () => this.spawnNextWalker());
    this.time.delayedCall(1200, () => this.spawnNextWalker());
    this.time.delayedCall(1900, () => this.spawnNextWalker());
  }

  // -------------------------------------------------------------------------
  // Building
  // -------------------------------------------------------------------------

  private drawBuilding(): void {
    this.add
      .rectangle(8, 8, WORLD_WIDTH - 16, WORLD_HEIGHT - 16, 0x000000, 0)
      .setOrigin(0, 0)
      .setStrokeStyle(1, phaserTheme.nightLine, 0.9);
  }

  private drawElevator(): void {
    this.add
      .rectangle(ELEVATOR_X, FLOOR_TOPS[0], ELEVATOR_WIDTH, ELEVATOR_BOTTOM - FLOOR_TOPS[0], 0x141d31)
      .setOrigin(0, 0)
      .setStrokeStyle(1, phaserTheme.nightLine);

    this.add
      .text(ELEVATOR_X + ELEVATOR_WIDTH / 2, FLOOR_TOPS[0] + 6, "ASC.", {
        fontFamily: "monospace",
        fontSize: "8px",
        color: phaserTheme.textBrass,
      })
      .setOrigin(0.5, 0)
      .setAlpha(0.7);

    // Guide rails.
    this.add.rectangle(ELEVATOR_X + 5, FLOOR_TOPS[0] + 18, 2, 380, 0x2d3a58).setOrigin(0, 0);
    this.add
      .rectangle(ELEVATOR_X + ELEVATOR_WIDTH - 7, FLOOR_TOPS[0] + 18, 2, 380, 0x2d3a58)
      .setOrigin(0, 0);

    // Doors opening onto each corridor.
    FLOOR_TOPS.forEach((top) => {
      const corridorY = top + CORRIDOR_TOP_OFFSET + CORRIDOR_HEIGHT / 2;
      this.add
        .rectangle(ELEVATOR_X + ELEVATOR_WIDTH - 4, corridorY - 15, 6, 30, phaserTheme.brass, 0.8)
        .setOrigin(0, 0);
      this.add
        .rectangle(ELEVATOR_X + ELEVATOR_WIDTH - 4, corridorY - 1, 6, 1, 0x0b1220)
        .setOrigin(0, 0);
    });

    // Moving cab, purely decorative.
    const cab = this.add.container(ELEVATOR_X + ELEVATOR_WIDTH / 2, FLOOR_TOPS[0] + 60);
    const cabBody = this.add
      .rectangle(0, 0, 52, 46, 0x2b3854)
      .setStrokeStyle(1, phaserTheme.brass, 0.9);
    const cabSeam = this.add.rectangle(0, 0, 1, 46, 0x0b1220, 0.8);
    const cabLight = this.add.rectangle(0, -20, 10, 2, phaserTheme.brassSoft, 0.9);
    cab.add([cabBody, cabSeam, cabLight]);
    cab.setDepth(20);

    this.tweens.add({
      targets: cab,
      y: FLOOR_TOPS[2] + 60,
      duration: 7000,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
  }

  private drawLobby(): void {
    this.add
      .rectangle(8, LOBBY_TOP, WORLD_WIDTH - 16, LOBBY_HEIGHT, 0x1a2439)
      .setOrigin(0, 0)
      .setStrokeStyle(1, phaserTheme.nightLine);

    // Hall floor pattern.
    for (let x = 16; x < WORLD_WIDTH - 16; x += 46) {
      this.add.rectangle(x, LOBBY_TOP + 2, 1, LOBBY_HEIGHT - 4, 0x263352, 0.55).setOrigin(0, 0);
    }

    // Receptionist behind the desk (drawn first so the desk overlaps them).
    const clerk = this.createCharacter("receptionist");
    clerk.setPosition(418, 458).setDepth(45);

    const desk = this.add.graphics();
    desk.fillStyle(0x4a3a28, 1);
    desk.fillRoundedRect(296, 466, 244, 34, 7);
    desk.lineStyle(1, phaserTheme.brass, 0.65);
    desk.strokeRoundedRect(296, 466, 244, 34, 7);
    desk.fillStyle(phaserTheme.brass, 0.22);
    desk.fillRect(302, 469, 232, 5);
    desk.setDepth(46);

    this.add
      .text(418, 512, "RÉCEPTION", {
        fontFamily: "monospace",
        fontSize: "8px",
        color: phaserTheme.textBrass,
      })
      .setOrigin(0.5)
      .setAlpha(0.85);

    // Lounge.
    this.add
      .rectangle(700, 478, 88, 26, 0x2d3a58)
      .setOrigin(0, 0)
      .setStrokeStyle(1, phaserTheme.nightLine);
    this.add.rectangle(700, 474, 88, 6, 0x3a4763).setOrigin(0, 0);
    this.add.rectangle(710, 482, 30, 16, 0x35425f).setOrigin(0, 0);
    this.add.rectangle(748, 482, 30, 16, 0x35425f).setOrigin(0, 0);

    // Restaurant hint.
    this.add
      .text(836, 452, "RESTAURANT", {
        fontFamily: "monospace",
        fontSize: "8px",
        color: phaserTheme.textMuted,
      })
      .setOrigin(0.5)
      .setAlpha(0.8);
    [
      [806, 492],
      [856, 492],
    ].forEach(([x, y]) => {
      this.add.circle(x, y, 11, 0x3a4763).setStrokeStyle(1, phaserTheme.nightLine);
      this.add.circle(x, y, 3, phaserTheme.brass, 0.5);
    });

    // Entrance.
    this.add.rectangle(584, 514, 92, 5, phaserTheme.brass, 0.55).setOrigin(0, 0);
    this.add.rectangle(628, 500, 2, 28, 0x0b1220, 0.7).setOrigin(0, 0);
    this.add
      .text(630, 523, "ENTRÉE", {
        fontFamily: "monospace",
        fontSize: "8px",
        color: phaserTheme.textMuted,
      })
      .setOrigin(0.5)
      .setAlpha(0.7);

    // Plants.
    [
      [130, 494],
      [910, 512],
    ].forEach(([x, y]) => {
      this.add.rectangle(x - 5, y - 2, 10, 9, 0x6b4f27).setOrigin(0, 0);
      this.add.circle(x, y - 8, 9, 0x2f6b4f, 0.85);
      this.add.circle(x - 3, y - 10, 4, 0x3f8a68, 0.7);
    });

    // Soft chandelier glow.
    this.add.circle(180, 470, 44, 0xf5d9a8, 0.05).setDepth(1);
    this.add.circle(180, 470, 4, 0xf5d9a8, 0.9).setDepth(2);

    // Ambient staff and guests: the hall should never feel empty.
    const waiter = this.createCharacter("waiter");
    waiter.setPosition(610, 506).setDepth(55);
    this.tweens.add({
      targets: waiter,
      x: 782,
      duration: 6800,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    const chef = this.createCharacter("chef");
    chef.setPosition(856, 470).setDepth(57);

    const porter = this.createCharacter("guest");
    porter.setPosition(112, 448).setDepth(57);
    this.tweens.add({
      targets: porter,
      y: 456,
      duration: 2400,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    const loungeGuestA = this.createCharacter("guest");
    loungeGuestA.setPosition(706, 508).setDepth(56);
    const loungeGuestB = this.createCharacter("guest");
    loungeGuestB.setPosition(762, 508).setDepth(56);
  }

  private drawFloors(): void {
    FLOOR_TOPS.forEach((top, floorIndex) => {
      const floorNumber = floorIndex + 1;
      const corridorY = top + CORRIDOR_TOP_OFFSET + CORRIDOR_HEIGHT / 2;

      // Slab.
      this.add
        .rectangle(8, top, WORLD_WIDTH - 16, CORRIDOR_TOP_OFFSET + CORRIDOR_HEIGHT + 4, 0x000000, 0)
        .setOrigin(0, 0);

      // Corridor.
      this.add
        .rectangle(84, top + CORRIDOR_TOP_OFFSET, WORLD_WIDTH - 92, CORRIDOR_HEIGHT, 0x18223a)
        .setOrigin(0, 0)
        .setStrokeStyle(1, phaserTheme.nightLine, 0.9);

      // Runner carpet.
      this.add
        .rectangle(96, corridorY - 5, WORLD_WIDTH - 112, 10, 0x2b2036, 0.85)
        .setOrigin(0, 0);
      this.add
        .rectangle(96, corridorY - 0.5, WORLD_WIDTH - 112, 1, phaserTheme.brass, 0.3)
        .setOrigin(0, 0);

      // Sconces on the corridor wall.
      for (let x = 150; x < WORLD_WIDTH - 60; x += 212) {
        this.add.circle(x, top + CORRIDOR_TOP_OFFSET + 3, 18, 0xf5d9a8, 0.06);
        this.add.circle(x, top + CORRIDOR_TOP_OFFSET + 3, 2.5, 0xf5d9a8, 0.9);
      }

      this.add
        .text(WORLD_WIDTH - 22, corridorY, `NIVEAU ${floorNumber}`, {
          fontFamily: "monospace",
          fontSize: "8px",
          color: phaserTheme.textMuted,
        })
        .setOrigin(1, 0.5)
        .setAlpha(0.45);

      const floorRooms = this.rooms
        .filter((room) => room.floor === floorNumber)
        .sort((a, b) => a.number.localeCompare(b.number));

      floorRooms.forEach((room, roomIndex) => {
        const x = ROOM_X + roomIndex * (ROOM_WIDTH + ROOM_GAP);
        const y = top + ROOM_TOP_OFFSET;
        this.layouts.set(room.id, {
          x,
          y,
          width: ROOM_WIDTH,
          height: ROOM_HEIGHT,
          cx: x + ROOM_WIDTH / 2,
          corridorY,
        });
        this.drawRoom(room, x, y);
      });
    });
  }

  // -------------------------------------------------------------------------
  // Rooms
  // -------------------------------------------------------------------------

  private drawRoom(room: MapRoom, x: number, y: number): void {
    const style = ROOM_STATUS_STYLES[room.status];
    const width = ROOM_WIDTH;
    const height = ROOM_HEIGHT;

    // Floor + walls.
    this.add
      .rectangle(x, y, width, height, 0x232f4a)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0x3a4765);

    // Status wash, strong enough to read the map at a glance.
    const tint = this.add
      .rectangle(x + 2, y + 2, width - 4, height - 4, style.mapColor, 0.1)
      .setOrigin(0, 0);
    this.statusTints.set(room.id, tint);
    this.add.rectangle(x + 2, y + 2, width - 4, 3, style.mapColor, 0.8).setOrigin(0, 0);

    // Out-of-order rooms are closed: dim the artwork before the labels so the
    // number and the status light stay readable.
    if (room.status === "OUT_OF_ORDER") {
      this.add.rectangle(x + 2, y + 2, width - 4, height - 4, 0x0b1220, 0.55).setOrigin(0, 0);
    }

    // Bed (top-left).
    this.add
      .rectangle(x + 10, y + 10, 36, 26, 0x33405e)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0x46557a);
    this.add.rectangle(x + 13, y + 13, 12, 8, 0xded7c8, 0.85).setOrigin(0, 0);
    const blanket =
      room.typeName === "Suite" ? 0xb8955a : room.typeName === "Confort" ? 0x5b7fb5 : 0x50607f;
    this.add.rectangle(x + 11, y + 23, 34, 11, blanket, 0.9).setOrigin(0, 0);

    // Bathroom (top-right).
    this.add
      .rectangle(x + width - 32, y + 8, 24, 22, 0x1d2942)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0x3f4d6c);
    this.add.rectangle(x + width - 28, y + 12, 8, 8, 0x7f8daa, 0.5).setOrigin(0, 0);

    // Desk (bottom-left).
    this.add
      .rectangle(x + 9, y + height - 26, 20, 10, 0x394765)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0x4a5878);

    // Warm light for occupied rooms.
    if (room.status === "OCCUPIED") {
      const glow = this.add.circle(x + width - 30, y + height - 22, 18, 0xf5b971, 0.07);
      this.tweens.add({
        targets: glow,
        alpha: { from: 0.05, to: 0.13 },
        duration: 2200 + (x % 5) * 180,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
      this.add.circle(x + width - 26, y + height - 20, 3, 0xf5d9a8, 0.9);
    }

    // Plant in suites.
    if (room.typeName === "Suite") {
      this.add.rectangle(x + width - 14, y + height - 18, 7, 6, 0x6b4f27).setOrigin(0.5);
      this.add.circle(x + width - 14, y + height - 24, 5, 0x2f6b4f, 0.85);
    }

    // Door threshold + status light.
    this.add.rectangle(x + width / 2 - 11, y + height - 2, 22, 3, phaserTheme.brass, 0.45).setOrigin(0, 0);
    this.add.circle(x + width - 8, y + height - 8, 7, style.mapColor, 0.22);
    const dot = this.add.circle(x + width - 8, y + height - 8, 3, style.mapColor, 1);
    this.statusDots.set(room.id, dot);

    // Room number plate, inside the room above the door.
    this.add
      .text(x + width / 2, y + height - 15, room.number, {
        fontFamily: "monospace",
        fontSize: "12px",
        color: phaserTheme.textLight,
      })
      .setOrigin(0.5)
      .setAlpha(0.92);

    if (room.status === "OCCUPIED" && room.guestName) {
      this.add
        .text(x + 6, y + height - 36, room.guestName.split(" ")[0], {
          fontFamily: "monospace",
          fontSize: "10px",
          color: "#cbd5e1",
        })
        .setOrigin(0, 0)
        .setAlpha(0.7);
    }

    if (room.status === "OUT_OF_ORDER") {
      const cross = this.add.graphics();
      cross.lineStyle(2, 0xf87171, 0.75);
      cross.lineBetween(x + 12, y + 12, x + width - 12, y + height - 12);
      cross.lineBetween(x + width - 12, y + 12, x + 12, y + height - 12);
    }

    if (room.status === "DIRTY" || room.status === "CLEANING") {
      // Housekeeping cart parked by the door.
      this.add
        .rectangle(x + width / 2 + 13, y + height - 20, 9, 7, 0xd9d2c3, 0.9)
        .setOrigin(0, 0)
        .setStrokeStyle(1, 0x6b7280);
      this.add.circle(x + width / 2 + 15, y + height - 11, 1.8, 0x111827);
      this.add.circle(x + width / 2 + 21, y + height - 11, 1.8, 0x111827);
    }

    // Transparent hit area above the artwork.
    const frame = this.add
      .rectangle(x, y, width, height, 0xffffff, 0)
      .setOrigin(0, 0)
      .setStrokeStyle(0, phaserTheme.ivory, 0)
      .setDepth(ROOM_DEPTH)
      .setInteractive({ useHandCursor: true });

    frame.on("pointerover", () => {
      if (room.id !== this.selectedId) {
        frame.setStrokeStyle(1, phaserTheme.brass, 1);
      }
      this.showHover(room, x, y);
    });

    frame.on("pointerout", () => {
      this.applyFrame(room.id);
      this.hoverLabel?.setVisible(false);
    });

    frame.on("pointerdown", () => {
      this.selectRoom(room.id);
      this.game.events.emit(HotelMapScene.ROOM_CLICK_EVENT, room.id);
    });

    this.frames.set(room.id, frame);
  }

  private showHover(room: MapRoom, x: number, y: number): void {
    if (!this.hoverLabel) return;
    const style = ROOM_STATUS_STYLES[room.status];
    const detail = room.guestName ?? style.label;
    this.hoverLabel.setText(`${room.number} · ${detail}`);
    const clampedX = Phaser.Math.Clamp(x + ROOM_WIDTH / 2, 60, WORLD_WIDTH - 60);
    this.hoverLabel.setPosition(clampedX, y + ROOM_HEIGHT + 3).setVisible(true);
  }

  private applyFrame(roomId: string): void {
    const frame = this.frames.get(roomId);
    if (!frame) return;
    const selected = roomId === this.selectedId;
    frame.setStrokeStyle(selected ? 2 : 0, phaserTheme.ivory, selected ? 1 : 0);
    frame.setFillStyle(0xffffff, 0);
  }

  /** Draws the ivory outline on the selected room, a thin line on the others. */
  selectRoom(roomId: string | null): void {
    this.selectedId = roomId;
    this.frames.forEach((_, id) => this.applyFrame(id));
    this.hoverLabel?.setVisible(false);
  }

  /** Repaints a room's status colour (used once the API is wired). */
  updateRoomStatus(roomId: string, status: MapRoom["status"]): void {
    const style = ROOM_STATUS_STYLES[status];
    this.statusTints.get(roomId)?.setFillStyle(style.mapColor, 0.1);
    this.statusDots.get(roomId)?.setFillStyle(style.mapColor, 1);
  }

  // -------------------------------------------------------------------------
  // Simulated life (cosmetic only)
  // -------------------------------------------------------------------------

  /** 0 = paused, 1 = normal, 2 = fast. Pauses cosmetic tweens, not React state. */
  setSpeed(speed: number): number {
    this.speed = Phaser.Math.Clamp(Math.round(speed), 0, 2);
    this.tweens.timeScale = this.speed === 0 ? 0 : this.speed;
    return this.speed;
  }

  getSpeed(): number {
    return this.speed;
  }

  private clockPayload(): GameClock {
    return { minutes: this.minutes, day: 12 };
  }

  private spawnNextWalker(): void {
    if (this.speed === 0 || this.activeWalkers >= 8 || this.walkers.length === 0) return;

    const walker = this.walkers[this.walkerCursor % this.walkers.length];
    this.walkerCursor += 1;

    const room = this.rooms.find((candidate) => candidate.id === walker.roomId);
    const layout = this.layouts.get(walker.roomId);
    if (!room || !layout) return;

    const character = this.createCharacter(walker.kind);
    character
      .setPosition(ELEVATOR_MOUTH_X, layout.corridorY)
      .setDepth(CHARACTER_DEPTH)
      .setAlpha(0);

    this.activeWalkers += 1;
    this.tweens.add({ targets: character, alpha: 1, duration: 220 });

    const distance = Math.abs(layout.cx - ELEVATOR_MOUTH_X);
    this.tweens.add({
      targets: character,
      x: layout.cx,
      duration: 700 + distance * 2.4,
      ease: "Sine.easeInOut",
      onComplete: () => {
        if (!this.scene.isActive()) return;
        const arrival: WalkerArrival = {
          kind: walker.kind,
          roomId: room.id,
          roomNumber: room.number,
          label: walker.label,
        };
        this.game.events.emit(HotelMapScene.WALKER_EVENT, arrival);

        this.tweens.add({
          targets: character,
          y: layout.y + ROOM_HEIGHT / 2,
          alpha: 0,
          duration: 420,
          ease: "Sine.easeIn",
          onComplete: () => {
            character.destroy();
            this.activeWalkers = Math.max(0, this.activeWalkers - 1);
          },
        });
      },
    });
  }

  private createCharacter(kind: WalkerKind): Phaser.GameObjects.Container {
    const palette = CHARACTERS[kind];
    const root = this.add.container(0, 0);
    const shadow = this.add.ellipse(0, 12, 24, 9, 0x000000, 0.35);

    const bob = this.add.container(0, 0);
    const body = this.add
      .rectangle(0, 3, 16, 18, palette.body)
      .setStrokeStyle(1, 0x0b1220, 0.7);
    const head = this.add.circle(0, -9, 6.5, palette.skin).setStrokeStyle(1, 0x8a5a3b, 0.4);
    const hair = this.add.rectangle(0, -14, 11, 4, palette.accent).setOrigin(0.5);

    bob.add([body, head, hair]);

    if (kind === "housekeeper") {
      const cart = this.add
        .rectangle(15, 7, 13, 10, 0xd9d2c3)
        .setOrigin(0.5)
        .setStrokeStyle(1, 0x6b7280);
      const wheelA = this.add.circle(11, 13, 2, 0x111827);
      const wheelB = this.add.circle(19, 13, 2, 0x111827);
      root.add([shadow, cart, wheelA, wheelB, bob]);
    } else if (kind === "maintenance") {
      const toolbox = this.add
        .rectangle(15, 7, 13, 8, 0x92400e)
        .setOrigin(0.5)
        .setStrokeStyle(1, 0x451a03);
      root.add([shadow, toolbox, bob]);
    } else {
      root.add([shadow, bob]);
    }

    this.tweens.add({
      targets: bob,
      y: -2,
      duration: 260 + (this.walkerCursor % 5) * 30,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    return root;
  }
}
