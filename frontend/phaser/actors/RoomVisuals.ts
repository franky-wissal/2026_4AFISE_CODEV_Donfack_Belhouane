import * as Phaser from "phaser";
import type { Room, RoomStatus, SimState } from "@/features/game/sim/types";
import { plaqueTextureKey, propTextureKey } from "../art/registerTextures";
import type { Point } from "../world/grid";
import { KEY_RACK, LOBBY_TRASH_POINTS } from "../world/hotelMap";
import { ROOM_LAYOUTS, WC_MARKER, type RoomLayout } from "../world/westWing";

/**
 * Everything in the world that shows the real state of the hotel: beds made
 * or not, dirty towels, stains, litter, broken lamps, door plaques with their
 * status light, keys on the key rack, linen stock, dirty public toilets.
 * Redrawn only when the simulation state changes.
 */
export const STATUS_TINT: Record<RoomStatus, number> = {
  VACANT: 0x5fbf6a,
  RESERVED: 0xd6ab52,
  OCCUPIED: 0xc43c3c,
  DIRTY: 0xb07a2e,
  CLEANING: 0x4f7fc4,
  OUT_OF_ORDER: 0x8d8d96,
};

const DEPTH_WALL = -500;

export class RoomVisuals {
  private overlays: Phaser.GameObjects.Image[] = [];
  private lights = new Map<string, Phaser.GameObjects.Rectangle>();
  private icons = new Map<string, Phaser.GameObjects.Image>();
  private plaques = new Map<string, Phaser.GameObjects.Image[]>();
  private keys!: Phaser.GameObjects.Graphics;
  private last: SimState | null = null;

  constructor(
    private scene: Phaser.Scene,
    private props: Map<string, Phaser.GameObjects.Image>,
  ) {
    for (const room of ROOM_LAYOUTS) {
      const plaque = this.scene.add
        .image(room.plaque.x, room.plaque.y, plaqueTextureKey(room.roomId))
        .setOrigin(0.5, 1)
        .setDepth(DEPTH_WALL + 2);
      const light = this.scene.add
        .rectangle(room.plaque.x + 12, room.plaque.y - 5, 4, 4, STATUS_TINT.VACANT)
        .setStrokeStyle(1, 0x1b1422)
        .setDepth(DEPTH_WALL + 3);
      // Shape of the status, for players who do not tell the colours apart.
      const icon = this.scene.add
        .image(room.plaque.x - 15, room.plaque.y - 0.5, "fx-plaque-VACANT")
        .setOrigin(0.5, 1)
        .setDepth(DEPTH_WALL + 3);
      this.lights.set(room.roomId, light);
      this.icons.set(room.roomId, icon);
      this.plaques.set(room.roomId, [plaque, icon]);
    }
    this.keys = this.scene.add.graphics().setDepth(DEPTH_WALL + 2);
  }

  private texture(id: string, texture: string): void {
    const image = this.props.get(id);
    const key = propTextureKey(texture);
    if (image && image.texture.key !== key) image.setTexture(key);
  }

  private overlay(at: Point, texture: string, depth: number): void {
    this.overlays.push(
      this.scene.add.image(at.x, at.y, `fx-${texture}`).setOrigin(0.5, 1).setDepth(depth),
    );
  }

  private drawRoom(layout: RoomLayout, room: Room): void {
    const up = layout.side === "south" ? "up-" : "";
    this.texture(layout.bedProp, `bed-${up}${room.bed}`);
    this.texture(layout.lampProp, room.broken ? "nightstand-off" : "nightstand");
    this.texture(layout.towelsProp, room.towelsClean ? "towel-stand" : "towel-stand-dirty");
    const f = layout.fixtures;
    const on = (p: Point) => p.y + 1;
    if (room.dirty.sink) this.overlay(f.sink.marker, "stain", on(f.sink.marker) + 30);
    if (room.dirty.toilet) this.overlay(f.toilet.marker, "stain", on(f.toilet.marker) + 30);
    if (room.dirty.shower) this.overlay(f.shower.marker, "stain", on(f.shower.marker) + 30);
    if (room.dirty.surfaces) this.overlay(f.desk.marker, "dust-patch", on(f.desk.marker) + 30);
    for (const i of room.trash) {
      const spot = i === 0 ? f["trash-0"] : f["trash-1"];
      this.overlay(spot.marker, "litter", spot.marker.y - 6);
    }
    this.lights.get(room.id)?.setFillStyle(STATUS_TINT[room.status]);
    const icon = room.inspectionPending ? "INSPECT" : room.status;
    this.icons.get(room.id)?.setTexture(`fx-plaque-${icon}`);
    if (room.broken === "leak") this.overlay(f.sink.marker, "stain", on(f.sink.marker) + 31);
    if (room.amenitiesMissing) this.overlay(f.sink.marker, "dust-patch", on(f.sink.marker) + 29);
  }

  /** Brass hooks of the key rack: a key hangs when nobody holds it. */
  private drawKeys(sim: SimState): void {
    const g = this.keys;
    g.clear();
    // Up to five hooks on one row; a bigger hotel uses two compact rows of eight.
    const compact = sim.roomOrder.length > 5;
    sim.roomOrder.forEach((id, i) => {
      const room = sim.rooms[id];
      if (!room) return;
      const held =
        room.status === "OCCUPIED" || (sim.carrying?.kind === "key" && sim.carrying.roomId === id);
      if (!compact) {
        const x = KEY_RACK.x - 7 + i * 4;
        const y = KEY_RACK.y - 11;
        g.fillStyle(0x1b1422, 1).fillRect(x, y, 3, 1);
        if (!held) {
          g.fillStyle(0xf3d98d, 1).fillRect(x + 1, y + 1, 1, 4);
          g.fillStyle(0xd6ab52, 1).fillRect(x, y + 5, 3, 2);
        }
        g.fillStyle(STATUS_TINT[room.status], 1).fillRect(x, y + 8, 3, 2);
        return;
      }
      const x = KEY_RACK.x - 11 + (i % 8) * 3;
      const y = KEY_RACK.y - 13 + Math.floor(i / 8) * 6;
      g.fillStyle(0x1b1422, 1).fillRect(x, y, 2, 1);
      if (!held) g.fillStyle(0xd6ab52, 1).fillRect(x, y + 1, 2, 2);
      g.fillStyle(STATUS_TINT[room.status], 1).fillRect(x, y + 3, 2, 1);
    });
  }

  update(sim: SimState): void {
    // Plaques of rooms not built yet stay hidden.
    for (const [roomId, images] of this.plaques) {
      const built = Boolean(sim.rooms[roomId]);
      for (const image of images) image.setVisible(built);
      this.lights.get(roomId)?.setVisible(built);
    }
    const prev = this.last;
    if (
      prev &&
      prev.rooms === sim.rooms &&
      prev.carrying === sim.carrying &&
      prev.laundry === sim.laundry &&
      prev.publicAreas === sim.publicAreas
    ) {
      return;
    }
    this.last = sim;
    for (const image of this.overlays) image.destroy();
    this.overlays = [];
    for (const layout of ROOM_LAYOUTS) {
      const room = sim.rooms[layout.roomId];
      if (room) this.drawRoom(layout, room);
    }
    this.drawKeys(sim);
    this.texture("linen-shelf", sim.laundry.clean > 0 ? "linen-shelf" : "linen-shelf-empty");
    for (let i = 0; i < sim.publicAreas.wcDirt; i++) {
      this.overlay({ x: WC_MARKER.x - 6 + i * 7, y: WC_MARKER.y + 6 + (i % 2) * 3 }, "stain", 90);
    }
    for (const index of sim.publicAreas.lobbyTrash) {
      const p = LOBBY_TRASH_POINTS[index];
      if (p) this.overlay({ x: p.x, y: p.y - 2 }, "litter", p.y - 8);
    }
  }

  destroy(): void {
    for (const image of this.overlays) image.destroy();
    this.overlays = [];
  }
}
