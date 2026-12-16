import * as Phaser from "phaser";
import type { SimState } from "@/features/game/sim/types";
import { propTextureKey } from "../art/registerTextures";
import { CONSTRUCTION_SITES, type ConstructionSite } from "../world/extensions";
import { dynamicSolids, props, setBlockers } from "../world/hotelMap";

/**
 * What is built shows in the world (M3.7): the furniture of a purchase
 * appears, a construction site is covered by a hoarding with a barrier and a
 * "TRAVAUX" sign until it opens, and the collisions follow (gates of the
 * closed sites, furniture of what is built). The pathfinding reads the same
 * blockers through `setBlockers`.
 */
const DEPTH_WALL = -500;

interface SiteVisual {
  site: ConstructionSite;
  objects: Phaser.GameObjects.GameObject[];
}

export class BuildVisuals {
  /** Collisions of the director (gates and built furniture). */
  readonly solids: Phaser.Physics.Arcade.StaticGroup;
  private sites = new Map<string, SiteVisual>();
  private last: string | null = null;
  private works: Phaser.GameObjects.Image[] = [];

  constructor(
    private scene: Phaser.Scene,
    private propImages: Map<string, Phaser.GameObjects.Image>,
  ) {
    this.solids = scene.physics.add.staticGroup();
  }

  update(sim: SimState): void {
    // The state is cloned by every intent: compare contents, not references.
    const key = `${sim.built.join(",")}|${sim.projects.map((p) => p.id).join(",")}`;
    if (this.last === key) return;
    const first = this.last === null;
    this.last = key;
    const built = sim.built;

    // Furniture of the purchases.
    for (const prop of props) {
      if (!prop.requires && !prop.removedBy) continue;
      const image = this.propImages.get(prop.id);
      if (!image) continue;
      const visible = prop.requires
        ? built.includes(prop.requires)
        : !built.includes(prop.removedBy ?? "");
      if (visible && !image.visible && !first) {
        image.setAlpha(0);
        this.scene.tweens.add({ targets: image, alpha: 1, duration: 700 });
      }
      image.setVisible(visible);
    }

    // Construction sites.
    for (const site of CONSTRUCTION_SITES) {
      const open = built.includes(site.id);
      const visual = this.sites.get(site.id);
      if (open && visual) {
        this.scene.tweens.add({
          targets: visual.objects,
          alpha: 0,
          duration: first ? 0 : 600,
          onComplete: () => visual.objects.forEach((o) => o.destroy()),
        });
        this.sites.delete(site.id);
      } else if (!open && !visual) {
        this.sites.set(site.id, { site, objects: this.drawSite(site) });
      }
    }

    // Works in progress tonight: a few crates in front of the site.
    for (const image of this.works) image.destroy();
    this.works = [];
    for (const project of sim.projects) {
      const site = CONSTRUCTION_SITES.find((s) => s.id === project.id);
      if (!site) continue;
      this.works.push(
        this.scene.add
          .image(site.barrier.x - 22, site.barrier.y, propTextureKey("cement-bags"))
          .setOrigin(0.5, 1)
          .setDepth(site.barrier.y - 1),
      );
    }

    // Collisions.
    const rects = dynamicSolids(built);
    setBlockers(rects);
    this.solids.clear(true, true);
    for (const r of rects) {
      this.solids.add(this.scene.add.zone(r.x + r.w / 2, r.y + r.h / 2, r.w, r.h));
    }
    this.solids.refresh();
  }

  private drawSite(site: ConstructionSite): Phaser.GameObjects.GameObject[] {
    const { cover } = site;
    const g = this.scene.add.graphics().setDepth(DEPTH_WALL + 4);
    // Plywood hoarding: planks with darker joints and a few nails.
    g.fillStyle(0x6b5a45, 1).fillRect(cover.x, cover.y, cover.w, cover.h);
    g.fillStyle(0x5a4a38, 1);
    for (let x = cover.x; x < cover.x + cover.w; x += 16) g.fillRect(x, cover.y, 1, cover.h);
    g.fillStyle(0x7e6a52, 1);
    for (let y = cover.y + 6; y < cover.y + cover.h; y += 24) g.fillRect(cover.x, y, cover.w, 1);
    // Warning stripes along the bottom edge.
    for (let x = cover.x; x < cover.x + cover.w; x += 8) {
      g.fillStyle(((x - cover.x) / 8) % 2 === 0 ? 0xd6ab52 : 0x1b1422, 1);
      g.fillRect(x, cover.y + cover.h - 4, 8, 4);
    }
    g.lineStyle(1, 0x1b1422, 1).strokeRect(cover.x + 0.5, cover.y + 0.5, cover.w - 1, cover.h - 1);
    const objects: Phaser.GameObjects.GameObject[] = [g];
    objects.push(
      this.scene.add
        .image(site.barrier.x, site.barrier.y, propTextureKey("barrier"))
        .setOrigin(0.5, 1)
        .setDepth(site.barrier.y),
    );
    if (site.sign) {
      objects.push(
        this.scene.add
          .image(site.sign.x, site.sign.y, propTextureKey("works-sign"))
          .setOrigin(0.5, 1)
          .setDepth(DEPTH_WALL + 5),
      );
    }
    return objects;
  }

  destroy(): void {
    for (const visual of this.sites.values()) visual.objects.forEach((o) => o.destroy());
    this.sites.clear();
    for (const image of this.works) image.destroy();
    this.works = [];
  }
}
