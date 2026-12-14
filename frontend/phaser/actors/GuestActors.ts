import * as Phaser from "phaser";
import { absNow } from "@/features/game/sim/model";
import { openRequestOf } from "@/features/game/sim/requests";
import { RULES } from "@/features/game/sim/rules";
import type { Guest, SimState } from "@/features/game/sim/types";
import type { GameStore } from "@/features/game/state/gameStore";
import { CHAR_H, frameIndex, type CharDir } from "../art/characters";
import { charTextureKey } from "../art/registerTextures";
import { LOUNGE_SEATS, TABLE_SEATS } from "../world/extensions";
import { inRect, type Point } from "../world/grid";
import { ENTRY_POINT, QUEUE_SLOTS } from "../world/hotelMap";
import { findRoute, type RouteStep } from "../world/pathfinding";
import { roomLayoutOf } from "../world/westWing";

/**
 * The guests as characters of the world. The simulation decides WHAT a guest
 * does (state machine in features/game/sim); this class decides HOW it looks:
 * walking with pathfinding, queuing at the desk, following the director,
 * resting in the room, leaving. Arrivals of walks are reported to the engine.
 */
type Dir = "down" | "up" | "left" | "right";

interface Actor {
  id: string;
  look: string;
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Image;
  bubble: Phaser.GameObjects.Image;
  gauge: Phaser.GameObjects.Graphics;
  path: RouteStep[];
  goal: Point | null;
  goalKey: string;
  facing: Dir;
  restIndex: number;
  nextWander: number;
  lastRepath: number;
  leaving: boolean;
  reported: string;
}

/** Base walking speed (px per real second at ×1). */
const WALK_SPEED = 38;
const DEPTH_UI = 9500;

const sheetDir = (dir: Dir): CharDir => (dir === "right" ? "left" : dir);

const VISIBLE = new Set<Guest["state"]>([
  "arriving",
  "queued",
  "awaiting-key",
  "checked-in",
  "following",
  "to-room",
  "in-room",
  "going-out",
  "returning",
  "to-checkout",
  "checkout-queued",
  "leaving",
  "lounge",
  "to-restaurant",
  "dining",
]);

/** Seat of a guest in the lounge (stable: by arrival order among the lounge guests). */
function loungeSeat(sim: SimState, guest: Guest): { point: Point; index: number } {
  const waiting = Object.values(sim.guests)
    .filter((g) => g.state === "lounge")
    .sort((a, b) => a.id.localeCompare(b.id, "fr", { numeric: true }));
  const index = Math.max(0, waiting.indexOf(guest)) % LOUNGE_SEATS.length;
  return { point: LOUNGE_SEATS[index] ?? ENTRY_POINT, index };
}

export class GuestActors {
  private actors = new Map<string, Actor>();

  constructor(
    private scene: Phaser.Scene,
    private store: GameStore,
  ) {}

  /** Feet positions of the visible guests (for the director's interactions). */
  positions(): Map<string, Point> {
    const map = new Map<string, Point>();
    for (const actor of this.actors.values()) {
      if (!actor.leaving) map.set(actor.id, { x: actor.sprite.x, y: actor.sprite.y });
    }
    return map;
  }

  /** Top of a guest's head (for prompts and markers). */
  top(guestId: string): Point | null {
    const actor = this.actors.get(guestId);
    return actor ? { x: actor.sprite.x, y: actor.sprite.y - CHAR_H } : null;
  }

  /** Re-creates every actor at a plausible place (new game, loaded save). */
  reset(): void {
    for (const actor of this.actors.values()) this.destroyActor(actor);
    this.actors.clear();
  }

  destroy(): void {
    this.reset();
  }

  private spawnPoint(sim: SimState, guest: Guest): Point {
    const room = guest.roomId ? roomLayoutOf(guest.roomId) : undefined;
    switch (guest.state) {
      case "queued":
      case "awaiting-key":
      case "checkout-queued":
        return QUEUE_SLOTS[Math.max(0, sim.queue.indexOf(guest.id))] ?? ENTRY_POINT;
      case "in-room":
        return room?.rest[0] ?? ENTRY_POINT;
      case "lounge":
        return loungeSeat(sim, guest).point;
      case "dining":
        return TABLE_SEATS[guest.table ?? 0] ?? ENTRY_POINT;
      case "to-restaurant":
        return room?.entry ?? ENTRY_POINT;
      case "checked-in":
      case "following":
      case "to-room":
        return QUEUE_SLOTS[0] ?? ENTRY_POINT;
      case "going-out":
      case "leaving":
      case "to-checkout":
        return room?.entry ?? ENTRY_POINT;
      default:
        return ENTRY_POINT;
    }
  }

  private create(sim: SimState, guest: Guest): Actor {
    const at = this.spawnPoint(sim, guest);
    const key = charTextureKey(guest.look);
    const sprite = this.scene.add
      .sprite(at.x, at.y, key, frameIndex("up", 0))
      .setOrigin(0.5, 1)
      .setDepth(at.y);
    if (guest.state === "arriving" || guest.state === "returning") {
      sprite.setAlpha(0);
      this.scene.tweens.add({ targets: sprite, alpha: 1, duration: 500 });
    }
    return {
      id: guest.id,
      look: guest.look,
      sprite,
      shadow: this.scene.add.image(at.x, at.y - 2, "fx-shadow").setDepth(at.y - 1),
      bubble: this.scene.add
        .image(at.x, at.y, "fx-bubble-wait")
        .setDepth(DEPTH_UI - 2)
        .setVisible(false),
      gauge: this.scene.add.graphics().setDepth(DEPTH_UI - 2),
      path: [],
      goal: null,
      goalKey: "",
      facing: "up",
      restIndex: 0,
      nextWander: 0,
      lastRepath: 0,
      leaving: false,
      reported: "",
    };
  }

  private destroyActor(actor: Actor): void {
    actor.sprite.destroy();
    actor.shadow.destroy();
    actor.bubble.destroy();
    actor.gauge.destroy();
  }

  /** Where the guest should be now, and a key that changes when the goal changes. */
  private goalFor(
    sim: SimState,
    guest: Guest,
    actor: Actor,
    player: Point,
    time: number,
  ): { point: Point; key: string } | null {
    const room = guest.roomId ? roomLayoutOf(guest.roomId) : undefined;
    switch (guest.state) {
      case "arriving":
      case "to-checkout": {
        const walking = Object.values(sim.guests)
          .filter((g) => g.state === "arriving" || g.state === "to-checkout")
          .sort((a, b) => a.id.localeCompare(b.id, "fr", { numeric: true }));
        const slot = Math.min(QUEUE_SLOTS.length - 1, sim.queue.length + walking.indexOf(guest));
        const point = QUEUE_SLOTS[slot] ?? ENTRY_POINT;
        return { point, key: `slot-${slot}` };
      }
      case "queued":
      case "awaiting-key":
      case "checkout-queued": {
        const slot = Math.min(QUEUE_SLOTS.length - 1, Math.max(0, sim.queue.indexOf(guest.id)));
        return { point: QUEUE_SLOTS[slot] ?? ENTRY_POINT, key: `slot-${slot}` };
      }
      case "checked-in":
        return null;
      case "following": {
        const d = Math.hypot(player.x - actor.sprite.x, player.y - actor.sprite.y);
        if (d < 20) return null;
        const moved = actor.goal
          ? Math.hypot(player.x - actor.goal.x, player.y - actor.goal.y)
          : Infinity;
        if (moved < 14 && time - actor.lastRepath < 1200)
          return { point: actor.goal ?? player, key: actor.goalKey };
        actor.lastRepath = time;
        return { point: { ...player }, key: `follow-${Math.round(time / 400)}` };
      }
      case "to-room":
      case "returning":
        return room ? { point: room.entry, key: `entry-${room.roomId}` } : null;
      case "in-room": {
        if (!room) return null;
        if (time > actor.nextWander) {
          actor.restIndex = (actor.restIndex + 1) % room.rest.length;
          actor.nextWander = time + 9000 + Math.random() * 9000;
        }
        const point = room.rest[actor.restIndex] ?? room.entry;
        return { point, key: `rest-${room.roomId}-${actor.restIndex}` };
      }
      case "going-out":
      case "leaving":
        return { point: ENTRY_POINT, key: "exit" };
      case "lounge": {
        const seat = loungeSeat(sim, guest);
        return { point: seat.point, key: `lounge-${seat.index}` };
      }
      case "to-restaurant":
      case "dining": {
        const seat = TABLE_SEATS[guest.table ?? 0];
        return seat ? { point: seat, key: `table-${guest.table ?? 0}` } : null;
      }
      default:
        return null;
    }
  }

  /** One frame: create/remove actors, walk them, report arrivals, draw bubbles. */
  update(time: number, delta: number, player: Point, playing: boolean): void {
    const sim = this.store.getState().sim;
    const speedFactor = this.store.getState().speed;

    // Remove actors of guests who are gone (or away in town).
    for (const actor of [...this.actors.values()]) {
      const guest = sim.guests[actor.id];
      if (!guest || !VISIBLE.has(guest.state)) {
        if (!actor.leaving) {
          actor.leaving = true;
          this.scene.tweens.add({
            targets: [actor.sprite, actor.shadow],
            alpha: 0,
            duration: 400,
            onComplete: () => {
              this.destroyActor(actor);
              this.actors.delete(actor.id);
            },
          });
          actor.bubble.setVisible(false);
          actor.gauge.clear();
        }
      }
    }
    // Create actors for guests now in the hotel.
    for (const guest of Object.values(sim.guests)) {
      if (VISIBLE.has(guest.state) && !this.actors.has(guest.id)) {
        this.actors.set(guest.id, this.create(sim, guest));
      }
    }

    for (const actor of this.actors.values()) {
      const guest = sim.guests[actor.id];
      if (!guest || actor.leaving) continue;
      const sprite = actor.sprite;
      let walking = false;

      if (playing) {
        const goal = this.goalFor(sim, guest, actor, player, time);
        if (goal && goal.key !== actor.goalKey) {
          actor.goalKey = goal.key;
          actor.goal = goal.point;
          actor.path = findRoute({ x: sprite.x, y: sprite.y }, goal.point, {
            open: (portal) => sim.built.includes(portal.requires),
          }).slice(1);
        } else if (!goal) {
          actor.path = [];
          actor.goal = null;
          actor.goalKey = "";
        }

        let budget = (WALK_SPEED * speedFactor * delta) / 1000;
        while (budget > 0 && actor.path.length > 0) {
          const next = actor.path[0] as RouteStep;
          if (next.teleport) {
            // Restaurant door or elevator: the guest steps through.
            sprite.setPosition(next.x, next.y);
            actor.path.shift();
            sprite.setAlpha(0);
            this.scene.tweens.add({ targets: sprite, alpha: 1, duration: 300 });
            continue;
          }
          const dx = next.x - sprite.x;
          const dy = next.y - sprite.y;
          const dist = Math.hypot(dx, dy);
          if (dist <= budget) {
            sprite.setPosition(next.x, next.y);
            actor.path.shift();
            budget -= dist;
          } else {
            sprite.setPosition(sprite.x + (dx / dist) * budget, sprite.y + (dy / dist) * budget);
            budget = 0;
          }
          walking = true;
          if (Math.abs(dx) + Math.abs(dy) > 0.5) {
            actor.facing =
              Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down";
          }
        }

        this.report(sim, guest, actor);
      }

      if (!walking) {
        // Face the counter while queuing, the table while dining.
        if (["queued", "awaiting-key", "checkout-queued"].includes(guest.state))
          actor.facing = "up";
        if (guest.state === "dining") actor.facing = "right";
      }
      const key = charTextureKey(actor.look);
      sprite.setFlipX(actor.facing === "right");
      sprite.anims.play(`${key}-${walking ? "walk" : "idle"}-${sheetDir(actor.facing)}`, true);
      sprite.setDepth(sprite.y);
      actor.shadow.setPosition(sprite.x, sprite.y - 2).setDepth(sprite.y - 1);
      this.drawBubble(sim, guest, actor, time);
    }
  }

  /** Tells the engine when a walk is over (once per goal). */
  private report(sim: SimState, guest: Guest, actor: Actor): void {
    const engine = this.store.engine;
    const arrived = actor.path.length === 0;
    const stamp = `${guest.state}`;
    if (actor.reported === stamp) return;
    const room = guest.roomId ? roomLayoutOf(guest.roomId) : undefined;
    const feet = { x: actor.sprite.x, y: actor.sprite.y };
    switch (guest.state) {
      case "arriving":
      case "to-checkout":
        if (arrived && actor.goalKey.startsWith("slot")) {
          actor.reported = stamp;
          engine.guestAtDesk(guest.id);
        }
        break;
      case "following":
      case "to-room":
      case "returning":
        if (room && inRect(feet, room.bounds)) {
          actor.reported = stamp;
          engine.guestInRoom(guest.id);
        }
        break;
      case "to-restaurant":
        if (arrived && actor.goalKey.startsWith("table")) {
          actor.reported = stamp;
          engine.guestAtTable(guest.id);
        }
        break;
      case "going-out":
      case "leaving":
        if (arrived && actor.goalKey === "exit") {
          actor.reported = stamp;
          this.scene.tweens.add({
            targets: [actor.sprite, actor.shadow],
            alpha: 0,
            duration: 350,
            onComplete: () => engine.guestLeft(guest.id),
          });
        }
        break;
      default:
    }
    void sim;
  }

  private drawBubble(sim: SimState, guest: Guest, actor: Actor, time: number): void {
    const { sprite, bubble, gauge } = actor;
    gauge.clear();
    let icon: string | null = null;
    let ratio: number | null = null;
    const request =
      openRequestOf(sim, guest.id) ??
      Object.values(sim.requests).find((r) => r.guestId === guest.id && r.status === "expired");
    if (guest.state === "queued" || guest.state === "checkout-queued") {
      icon = guest.bellRung && sim.queue[0] === guest.id ? "bell" : "wait";
      ratio = guest.patience / guest.patienceMax;
    } else if (guest.state === "awaiting-key") {
      icon = "key";
      ratio = guest.patience / guest.patienceMax;
    } else if (guest.state === "following") {
      icon = "follow";
    } else if (guest.state === "lounge") {
      icon = "lounge";
      ratio = Math.max(0, guest.loungePatience) / RULES.patience.lounge;
    } else if (guest.state === "dining") {
      const order = Object.values(sim.orders).find(
        (o) => o.guestId === guest.id && o.status !== "served",
      );
      if (order) {
        icon = "meal";
        ratio = Math.max(
          0,
          1 - (absNow(sim) - order.createdAt) / (RULES.restaurant.mealPatience * 1.5),
        );
      }
    } else if (request && guest.state === "in-room") {
      icon = request.status === "expired" ? "late" : request.kind;
      ratio =
        request.status === "expired" ? null : Math.max(0, request.patience) / request.patienceMax;
    }
    if (!icon) {
      bubble.setVisible(false);
      return;
    }
    const bob = Math.sin(time / 260) > 0 ? 1 : 0;
    const top = sprite.y - CHAR_H - 9 - bob;
    bubble.setTexture(`fx-bubble-${icon}`).setPosition(sprite.x, top).setVisible(true);
    if (ratio !== null) {
      const w = 14;
      const color = ratio > 0.5 ? 0x5fbf6a : ratio > 0.25 ? 0xd6ab52 : 0xc43c3c;
      gauge.fillStyle(0x1b1422, 1).fillRect(sprite.x - w / 2 - 1, top + 9, w + 2, 4);
      gauge
        .fillStyle(color, 1)
        .fillRect(sprite.x - w / 2, top + 10, Math.max(1, Math.round(w * ratio)), 2);
    }
  }
}
