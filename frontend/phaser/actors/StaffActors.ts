import * as Phaser from "phaser";
import { presentStaff } from "@/features/game/sim/staff";
import type { Employee, SimState, StaffRole } from "@/features/game/sim/types";
import type { GameStore } from "@/features/game/state/gameStore";
import { CHAR_H, frameIndex, type CharDir } from "../art/characters";
import { charTextureKey } from "../art/registerTextures";
import { KITCHEN, RESTAURANT_ENTRY, TABLE_SEATS } from "../world/extensions";
import type { Point } from "../world/grid";
import {
  ENTRY_POINT,
  KEY_RACK_POINT,
  LOBBY_TRASH_POINTS,
  receptionistSpot,
} from "../world/hotelMap";
import { findRoute, type RouteStep } from "../world/pathfinding";
import { roomLayoutOf, WING_POINTS } from "../world/westWing";

/**
 * The employees as characters (M3.6). The simulation times their tasks; this
 * class only shows them: an employee walks to the place of the current task
 * and works there with a small bubble, or waits at the post of the role. Off
 * shift, the employee leaves the hotel.
 */
type Dir = "down" | "up" | "left" | "right";

interface Actor {
  id: string;
  look: string;
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Image;
  bubble: Phaser.GameObjects.Image;
  path: RouteStep[];
  goalKey: string;
  facing: Dir;
  leaving: boolean;
}

const WALK_SPEED = 46;
const DEPTH_UI = 9500;
const sheetDir = (dir: Dir): CharDir => (dir === "right" ? "left" : dir);

/** Where an employee waits for work. */
const POST: Record<StaffRole, Point> = {
  receptionist: receptionistSpot,
  housekeeper: { x: WING_POINTS.linenShelf.x + 14, y: WING_POINTS.linenShelf.y + 10 },
  bellhop: { x: 344, y: 250 },
  maintenance: { x: 414, y: 160 },
  cook: KITCHEN.stove,
  waiter: { x: KITCHEN.pass.x - 20, y: KITCHEN.pass.y + 6 },
};

const TASK_ICON: Record<NonNullable<Employee["task"]>["kind"], string> = {
  desk: "key",
  clean: "towels",
  linen: "towels",
  deliver: "water",
  escort: "follow",
  repair: "repair",
  wc: "towels",
  "lobby-trash": "towels",
  cook: "meal",
  serve: "meal",
};

/** Where the current task of an employee takes place. */
export function taskPoint(sim: SimState, e: Employee): Point {
  const task = e.task;
  if (!task) return POST[e.role];
  switch (task.kind) {
    case "desk":
      return receptionistSpot;
    case "clean":
    case "repair": {
      const layout = roomLayoutOf(task.roomId);
      return layout?.fixtures.bed.point ?? POST[e.role];
    }
    case "linen":
      return WING_POINTS.washer;
    case "deliver": {
      const request = sim.requests[task.requestId];
      const layout = request ? roomLayoutOf(request.roomId) : undefined;
      return layout?.entry ?? KEY_RACK_POINT;
    }
    case "escort": {
      const guest = sim.guests[task.guestId];
      const layout = guest?.roomId ? roomLayoutOf(guest.roomId) : undefined;
      return layout?.entry ?? POST[e.role];
    }
    case "wc":
      return WING_POINTS.wc;
    case "lobby-trash":
      return LOBBY_TRASH_POINTS[task.index] ?? POST[e.role];
    case "cook":
      return KITCHEN.stove;
    case "serve": {
      const order = sim.orders[task.orderId];
      if (!order) return KITCHEN.pass;
      if (order.where === "table") return TABLE_SEATS[order.table ?? 0] ?? RESTAURANT_ENTRY;
      return roomLayoutOf(order.roomId ?? "")?.entry ?? KITCHEN.pass;
    }
  }
}

export class StaffActors {
  private actors = new Map<string, Actor>();

  constructor(
    private scene: Phaser.Scene,
    private store: GameStore,
  ) {}

  reset(): void {
    for (const actor of this.actors.values()) this.destroyActor(actor);
    this.actors.clear();
  }

  destroy(): void {
    this.reset();
  }

  private create(sim: SimState, e: Employee): Actor {
    // Employees come in through the staff door (or appear at their post after a load).
    const at = sim.minute < 5 ? taskPoint(sim, e) : ENTRY_POINT;
    const sprite = this.scene.add
      .sprite(at.x, at.y, charTextureKey(e.look), frameIndex("down", 0))
      .setOrigin(0.5, 1)
      .setDepth(at.y)
      .setAlpha(0);
    this.scene.tweens.add({ targets: sprite, alpha: 1, duration: 500 });
    return {
      id: e.id,
      look: e.look,
      sprite,
      shadow: this.scene.add.image(at.x, at.y - 2, "fx-shadow").setDepth(at.y - 1),
      bubble: this.scene.add
        .image(at.x, at.y, "fx-bubble-wait")
        .setDepth(DEPTH_UI - 3)
        .setVisible(false),
      path: [],
      goalKey: "",
      facing: "down",
      leaving: false,
    };
  }

  private destroyActor(actor: Actor): void {
    actor.sprite.destroy();
    actor.shadow.destroy();
    actor.bubble.destroy();
  }

  update(time: number, delta: number, running: boolean): void {
    const state = this.store.getState();
    const sim = state.sim;
    const present = new Set(presentStaff(sim).map((e) => e.id));

    for (const actor of [...this.actors.values()]) {
      if (present.has(actor.id) || actor.leaving) continue;
      actor.leaving = true;
      actor.bubble.setVisible(false);
      this.scene.tweens.add({
        targets: [actor.sprite, actor.shadow],
        alpha: 0,
        duration: 500,
        onComplete: () => {
          this.destroyActor(actor);
          this.actors.delete(actor.id);
        },
      });
    }
    for (const id of present) {
      const e = sim.staff[id];
      if (e && !this.actors.has(id)) this.actors.set(id, this.create(sim, e));
    }

    for (const actor of this.actors.values()) {
      const e = sim.staff[actor.id];
      if (!e || actor.leaving) continue;
      const sprite = actor.sprite;
      let walking = false;
      if (running) {
        const goal = taskPoint(sim, e);
        const key = `${e.task?.kind ?? "post"}-${Math.round(goal.x)}-${Math.round(goal.y)}`;
        if (key !== actor.goalKey) {
          actor.goalKey = key;
          const route = findRoute({ x: sprite.x, y: sprite.y }, goal, {
            staff: true,
            open: (portal) => sim.built.includes(portal.requires),
          });
          // Unreachable (a closed site, a portal not built): appear there.
          actor.path = route.length > 0 ? route.slice(1) : [{ ...goal, teleport: true }];
        }
        let budget = (WALK_SPEED * state.speed * delta) / 1000;
        while (budget > 0 && actor.path.length > 0) {
          const next = actor.path[0] as RouteStep;
          if (next.teleport) {
            sprite.setPosition(next.x, next.y).setAlpha(0);
            this.scene.tweens.add({ targets: sprite, alpha: 1, duration: 300 });
            actor.path.shift();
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
      }
      if (!walking && e.role === "receptionist") actor.facing = "down";
      const texture = charTextureKey(actor.look);
      sprite.setFlipX(actor.facing === "right");
      sprite.anims.play(`${texture}-${walking ? "walk" : "idle"}-${sheetDir(actor.facing)}`, true);
      sprite.setDepth(sprite.y);
      actor.shadow.setPosition(sprite.x, sprite.y - 2).setDepth(sprite.y - 1);

      // Working: a bubble with the task, bobbing.
      if (e.task && !walking && actor.path.length === 0) {
        const bob = Math.sin(time / 300) > 0 ? 1 : 0;
        actor.bubble
          .setTexture(`fx-bubble-${TASK_ICON[e.task.kind]}`)
          .setPosition(sprite.x, sprite.y - CHAR_H - 9 - bob)
          .setVisible(true);
      } else {
        actor.bubble.setVisible(false);
      }
    }
  }
}
