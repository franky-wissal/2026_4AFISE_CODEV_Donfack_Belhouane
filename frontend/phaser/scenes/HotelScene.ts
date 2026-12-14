import * as Phaser from "phaser";
import type { InteractableId } from "@/features/game/content/ids";
import { RULES } from "@/features/game/sim/rules";
import type { GameEvent, GameState, GameStore } from "@/features/game/state/gameStore";
import { currentStep } from "@/features/game/state/mission";
import {
  findTarget,
  missionMarker,
  targetKey,
  type Candidate,
} from "@/features/game/world/targets";
import { BuildVisuals } from "../actors/BuildVisuals";
import { GuestActors } from "../actors/GuestActors";
import { RoomVisuals } from "../actors/RoomVisuals";
import { StaffActors } from "../actors/StaffActors";
import { CHAR_H, frameIndex, type CharDir } from "../art/characters";
import { charTextureKey, PROP_MARGIN, propTextureKey } from "../art/registerTextures";
import { ambienceAt } from "../world/ambience";
import { areaAt, areaById, type AreaId } from "../world/extensions";
import {
  interactables,
  lights,
  lightShafts,
  MAP_HEIGHT,
  MAP_LEFT,
  MAP_WIDTH,
  playerSpawn,
  props,
  QUEUE_SLOTS,
  solidRects,
  type Point,
} from "../world/hotelMap";
import { roomLayoutOf } from "../world/westWing";

type Dir = "down" | "up" | "left" | "right";

interface Spot {
  id: InteractableId;
  points: Point[];
  radius: number;
  sprites: (Phaser.GameObjects.Image | Phaser.GameObjects.Sprite)[];
  highlights: Phaser.GameObjects.Image[];
}

const PLAYER_SPEED = 84;
/** The player is the director (V5). */
const PLAYER_LOOK = "director";
const DEPTH_WALL = -500;
const DEPTH_SHAFTS = -900;
const DEPTH_DARKNESS = 9000;
const DEPTH_UI = 9500;
const BELL: Point = { x: 304, y: 222 };

const sheetDir = (dir: Dir): CharDir => (dir === "right" ? "left" : dir);

/** Overlays during which the hotel's clock stops (menus, the night, management). */
const CLOCK_STOPPED = new Set(["pause", "summary", "gameover"]);
const MANAGEMENT_PANELS = new Set<string>(["staff-board", "office-computer", "notice-board"]);

export function clockStopped(overlay: GameState["overlay"]): boolean {
  if (!overlay) return false;
  if (CLOCK_STOPPED.has(overlay.kind)) return true;
  return overlay.kind === "panel" && MANAGEMENT_PANELS.has(overlay.id);
}

export class HotelScene extends Phaser.Scene {
  static readonly KEY = "HotelScene";

  private store!: GameStore;
  private player!: Phaser.Physics.Arcade.Sprite;
  private playerShadow!: Phaser.GameObjects.Image;
  private carried!: Phaser.GameObjects.Image;
  private workBar!: Phaser.GameObjects.Graphics;
  private workElapsed = 0;
  private facing: Dir = "up";
  private keys!: Record<Dir, Phaser.Input.Keyboard.Key[]>;
  private spots: Spot[] = [];
  private focus: Candidate | null = null;
  private focusKey: string | null = null;
  private keyPrompt!: Phaser.GameObjects.Image;
  private questMarker!: Phaser.GameObjects.Image;
  private bob = 0;
  private guests!: GuestActors;
  private staff!: StaffActors;
  private rooms!: RoomVisuals;
  private build!: BuildVisuals;
  private area: AreaId = "ground";
  private deskArrow!: Phaser.GameObjects.Image;
  private traveling = false;
  private darkness!: Phaser.GameObjects.RenderTexture;
  private glows: { image: Phaser.GameObjects.Image; intensity: number; flicker: boolean }[] = [];
  private shafts: Phaser.GameObjects.Image[] = [];
  private dust: Phaser.GameObjects.Particles.ParticleEmitter[] = [];
  private footsteps!: Phaser.GameObjects.Particles.ParticleEmitter;
  private sparkles!: Phaser.GameObjects.Particles.ParticleEmitter;
  private confetti!: Phaser.GameObjects.Particles.ParticleEmitter;
  private clockHands!: Phaser.GameObjects.Graphics;
  private clockAccumulator = 0;
  private stepAccumulator = 0;
  private lampLevel = 1;
  private attract?: Phaser.Tweens.Tween;
  private prev!: GameState;
  private cleanups: (() => void)[] = [];

  constructor() {
    super(HotelScene.KEY);
  }

  create(): void {
    this.store = this.registry.get("store") as GameStore;
    this.spots = [];
    this.glows = [];
    this.shafts = [];
    this.dust = [];
    this.focus = null;
    this.focusKey = null;

    this.add.image(MAP_LEFT, 0, "hotel-background").setOrigin(0).setDepth(-1000);
    this.physics.world.setBounds(MAP_LEFT, 0, MAP_WIDTH, MAP_HEIGHT);

    const walls = this.physics.add.staticGroup();
    for (const r of solidRects) {
      walls.add(this.add.zone(r.x + r.w / 2, r.y + r.h / 2, r.w, r.h));
    }
    walls.refresh();

    const propImages = this.createProps();
    this.build = new BuildVisuals(this, propImages);
    this.build.update(this.store.getState().sim);
    this.createClock();
    this.createPlayer(walls);
    this.physics.add.collider(this.player, this.build.solids);
    this.createSpots(propImages);
    this.guests = new GuestActors(this, this.store);
    this.staff = new StaffActors(this, this.store);
    this.rooms = new RoomVisuals(this, propImages);
    this.createLighting();
    this.createEffects();
    this.createInput();

    this.keyPrompt = this.add.image(0, 0, "fx-key-e").setDepth(DEPTH_UI).setVisible(false);
    this.questMarker = this.add.image(0, 0, "fx-quest-marker").setDepth(DEPTH_UI).setVisible(false);
    this.carried = this.add
      .image(0, 0, "fx-item-key")
      .setDepth(DEPTH_UI - 1)
      .setVisible(false);
    this.workBar = this.add.graphics().setDepth(DEPTH_UI);
    // Off-screen hint: guests are waiting at the desk.
    this.deskArrow = this.add
      .image(0, 0, "fx-bubble-bell")
      .setScrollFactor(0)
      .setDepth(DEPTH_UI + 5)
      .setVisible(false);
    this.tweens.add({
      targets: this,
      bob: 2,
      duration: 520,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    // Camera
    const cam = this.cameras.main;
    this.setArea("ground");
    cam.setRoundPixels(true);
    this.applyZoom();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.applyZoom, this);
    this.cleanups.push(() => this.scale.off(Phaser.Scale.Events.RESIZE, this.applyZoom, this));

    // Store wiring
    this.prev = this.store.getState();
    this.cleanups.push(this.store.subscribe(() => this.onState(this.store.getState())));
    this.cleanups.push(this.store.on((event) => this.onEvent(event)));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.cleanup());

    this.applyAmbience(this.prev.minute);
    this.applySettings(this.prev);
    this.rooms.update(this.prev.sim);
    if (this.prev.phase === "playing") this.followPlayer(false);
    else this.startAttractMode();

    const portraits = (this.registry.get("portraits") as Record<string, string>) ?? {};
    if (this.prev.phase === "loading") this.store.actions.ready(portraits);
    cam.fadeIn(600, 16, 12, 22);
  }

  /* --------------------------------------------------------------- build */

  private createProps(): Map<string, Phaser.GameObjects.Image> {
    const images = new Map<string, Phaser.GameObjects.Image>();
    for (const prop of props) {
      const image = this.add
        .image(prop.x, prop.y + PROP_MARGIN, propTextureKey(prop.texture))
        .setOrigin(0.5, 1)
        .setFlipX(prop.flipX ?? false);
      image.setDepth(prop.layer === "wall" ? DEPTH_WALL : prop.y + (prop.depthBias ?? 0));
      images.set(prop.id, image);
    }
    // Gentle sway of the big plants.
    images.forEach((image, id) => {
      if (!id.startsWith("plant") && id !== "office-plant") return;
      this.tweens.add({
        targets: image,
        angle: { from: -1.2, to: 1.2 },
        duration: 2600 + (id.length % 5) * 300,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    });
    return images;
  }

  private createClock(): void {
    this.clockHands = this.add.graphics().setDepth(DEPTH_WALL + 1);
    this.drawClockHands(this.store.getState().minute);
  }

  private drawClockHands(minute: number): void {
    const cx = 216;
    const cy = 173;
    const g = this.clockHands;
    g.clear();
    const hand = (angle: number, length: number, color: number) => {
      g.fillStyle(color, 1);
      for (let i = 0; i <= length; i++) {
        g.fillRect(
          Math.round(cx + Math.cos(angle) * i),
          Math.round(cy + Math.sin(angle) * i),
          1,
          1,
        );
      }
    };
    hand(((minute % 60) / 60) * Math.PI * 2 - Math.PI / 2, 4, 0x3a3346);
    hand((((minute / 60) % 12) / 12) * Math.PI * 2 - Math.PI / 2, 3, 0x8e2b3a);
  }

  private createPlayer(walls: Phaser.Physics.Arcade.StaticGroup): void {
    const key = charTextureKey(PLAYER_LOOK);
    this.player = this.physics.add
      .sprite(playerSpawn.x, playerSpawn.y, key, frameIndex("up", 0))
      .setOrigin(0.5, 1);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setSize(10, 6).setOffset(3, CHAR_H - 7);
    body.setCollideWorldBounds(true);
    this.physics.add.collider(this.player, walls);
    this.playerShadow = this.add.image(0, 0, "fx-shadow");
    // Clara, the groom and the M3.1 decorative guests are not at the hotel at
    // the start (V1, V2): staff is hired in M3.6, guests are real NPCs.
  }

  private createSpots(propImages: Map<string, Phaser.GameObjects.Image>): void {
    for (const spot of interactables) {
      if (spot.id === "receptionist") continue;
      const sprites: Spot["sprites"] = props
        .filter((p) => p.interactable === spot.id)
        .map((p) => propImages.get(p.id))
        .filter((img): img is Phaser.GameObjects.Image => Boolean(img));
      const highlights = sprites.map((sprite) =>
        this.add
          .image(sprite.x, sprite.y, sprite.texture.key, sprite.frame.name)
          .setOrigin(sprite.originX, sprite.originY)
          .setFlipX(sprite.flipX)
          .setTintFill(0xfff0c0)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(sprite.depth + 0.5)
          .setAlpha(0),
      );
      this.spots.push({ ...spot, sprites, highlights });
    }
  }

  private createLighting(): void {
    this.darkness = this.add
      .renderTexture(MAP_LEFT, 0, MAP_WIDTH, MAP_HEIGHT)
      .setOrigin(0)
      .setDepth(DEPTH_DARKNESS);
    this.darkness.fill(0x0b0a24, 1);
    const brush = this.make.image({ key: "fx-light", add: false }).setOrigin(0.5);
    for (const light of lights) {
      brush.setScale((light.radius * 2.2) / 128);
      this.darkness.erase(brush, light.x - MAP_LEFT, light.y);
    }
    brush.destroy();

    for (const light of lights) {
      const image = this.add
        .image(light.x, light.y, "fx-glow")
        .setScale((light.radius * 2) / 128)
        .setTint(light.color)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(DEPTH_DARKNESS + 1);
      this.glows.push({ image, intensity: light.intensity, flicker: light.flicker ?? false });
    }

    for (const shaft of lightShafts) {
      const up = shaft.direction === "up";
      const image = this.add
        .image(shaft.x, shaft.y, up ? "fx-shaft-up" : "fx-shaft-down")
        .setOrigin(0.5, up ? 1 : 0)
        .setScale(shaft.width / 96, shaft.length / 128)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(DEPTH_SHAFTS);
      this.shafts.push(image);
      if (up) {
        const emitter = this.add.particles(0, 0, "fx-dust", {
          emitZone: {
            type: "random",
            source: {
              getRandomPoint: (point: Phaser.Types.Math.Vector2Like) => {
                point.x = shaft.x - shaft.width / 2 + Math.random() * shaft.width;
                point.y = shaft.y - shaft.length + Math.random() * (shaft.length - 8);
              },
            },
          },
          lifespan: 5200,
          speedX: { min: -3, max: 3 },
          speedY: { min: -5, max: -1 },
          alpha: { start: 0.55, end: 0 },
          scale: { min: 0.5, max: 1 },
          frequency: 420,
          blendMode: Phaser.BlendModes.ADD,
        });
        emitter.setDepth(DEPTH_DARKNESS - 10);
        this.dust.push(emitter);
      }
    }
  }

  private createEffects(): void {
    this.footsteps = this.add.particles(0, 0, "fx-pixel", {
      lifespan: 380,
      speed: { min: 4, max: 14 },
      angle: { min: 180, max: 360 },
      scale: { start: 1, end: 0.3 },
      alpha: { start: 0.45, end: 0 },
      tint: 0xd8cbb2,
      emitting: false,
    });
    this.footsteps.setDepth(1);
    this.sparkles = this.add.particles(0, 0, "fx-sparkle", {
      lifespan: 700,
      speed: { min: 20, max: 60 },
      scale: { start: 1, end: 0 },
      alpha: { start: 1, end: 0 },
      blendMode: Phaser.BlendModes.ADD,
      emitting: false,
    });
    this.sparkles.setDepth(DEPTH_UI);
    this.confetti = this.add.particles(0, 0, "fx-pixel", {
      lifespan: 1600,
      speed: { min: 70, max: 150 },
      angle: { min: 210, max: 330 },
      gravityY: 180,
      rotate: { min: 0, max: 360 },
      alpha: { start: 1, end: 0 },
      tint: [0xd6ab52, 0xc43c3c, 0x3e6f68, 0xf3ead7, 0x4569a0],
      emitting: false,
    });
    this.confetti.setDepth(DEPTH_UI);
  }

  private createInput(): void {
    const keyboard = this.input.keyboard;
    if (!keyboard) throw new Error("Clavier indisponible");
    const K = Phaser.Input.Keyboard.KeyCodes;
    const add = (codes: number[]) => codes.map((code) => keyboard.addKey(code));
    // WASD (QWERTY), ZQSD (AZERTY) and arrows.
    this.keys = {
      up: add([K.UP, K.W, K.Z]),
      down: add([K.DOWN, K.S]),
      left: add([K.LEFT, K.A, K.Q]),
      right: add([K.RIGHT, K.D]),
    };
  }

  /* ------------------------------------------------------------- camera */

  private applyZoom(): void {
    const { width, height } = this.scale.gameSize;
    const cam = this.cameras.main;
    this.cameras.resize(width, height);
    const bounds = areaById(this.area).bounds;
    const preferred = Math.round(Math.min(width / 430, height / 260));
    // The view never shows past the edges of the current area.
    const minimum = Math.ceil(Math.max(width / bounds.w, height / bounds.h));
    cam.setZoom(Math.max(2, preferred, minimum));
  }

  /** The camera stays inside one area: the ground floor, the restaurant or the first floor. */
  private setArea(area: AreaId): void {
    this.area = area;
    const b = areaById(area).bounds;
    this.cameras.main.setBounds(b.x, b.y, b.w, b.h);
    this.applyZoom();
  }

  /** Restaurant door or elevator: a short fade, then the director is on the other side. */
  private travel(to: Point, area: AreaId): void {
    if (this.traveling) return;
    this.traveling = true;
    const cam = this.cameras.main;
    const reduced = this.store.getState().settings.reducedMotion;
    const arrive = () => {
      this.placePlayer(to);
      this.facing = "down";
      this.setArea(area);
      cam.centerOn(to.x, to.y);
      if (!reduced) cam.fadeIn(220, 16, 12, 22);
      this.traveling = false;
    };
    if (reduced) {
      arrive();
      return;
    }
    cam.fadeOut(200, 16, 12, 22);
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, arrive);
  }

  private startAttractMode(): void {
    const cam = this.cameras.main;
    cam.stopFollow();
    this.attract?.stop();
    this.setArea("ground");
    const ground = areaById("ground").bounds;
    const proxy = { x: 180, y: 260 };
    cam.centerOn(proxy.x, proxy.y);
    this.attract = this.tweens.add({
      targets: proxy,
      x: ground.x + ground.w - 180,
      y: 300,
      duration: 18000,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
      onUpdate: () => cam.centerOn(proxy.x, proxy.y),
    });
  }

  private followPlayer(animate: boolean): void {
    const cam = this.cameras.main;
    this.attract?.stop();
    this.attract = undefined;
    if (!animate) {
      cam.startFollow(this.player, true, 0.14, 0.14);
      return;
    }
    cam.pan(this.player.x, this.player.y - 12, 900, "Sine.easeInOut", true, (_c, progress) => {
      if (progress === 1) cam.startFollow(this.player, true, 0.14, 0.14);
    });
  }

  private placePlayer(p: Point): void {
    (this.player.body as Phaser.Physics.Arcade.Body).reset(p.x, p.y);
    this.facing = "up";
  }

  /* ------------------------------------------------------------- store */

  private onState(next: GameState): void {
    const prev = this.prev;
    this.prev = next;
    const wasPaused = prev.overlay?.kind === "pause";
    const isPaused = next.overlay?.kind === "pause";
    if (!wasPaused && isPaused) {
      // The scene freezes as is: hide world-space prompts before pausing.
      this.keyPrompt.setVisible(false);
      this.questMarker.setVisible(false);
      this.scene.pause();
    }
    if (wasPaused && !isPaused) this.scene.resume();
    if (prev.minute !== next.minute) {
      this.applyAmbience(next.minute);
      this.drawClockHands(next.minute);
    }
    if (prev.settings !== next.settings) this.applySettings(next);
    if (prev.sim !== next.sim) {
      this.build.update(next.sim);
      this.rooms.update(next.sim);
    }
    if (prev.work !== next.work) this.workElapsed = 0;
  }

  private onEvent(event: GameEvent): void {
    switch (event.type) {
      case "started":
        this.guests.reset();
        this.staff.reset();
        this.placePlayer(playerSpawn);
        this.setArea("ground");
        this.followPlayer(true);
        break;
      case "loaded":
        this.guests.reset();
        this.staff.reset();
        this.placePlayer(event.player);
        this.setArea(areaAt(event.player));
        this.followPlayer(false);
        break;
      case "travel":
        this.travel(event.to, event.area);
        break;
      case "returned-to-title":
        this.setFocus(null);
        this.startAttractMode();
        break;
      case "interacted": {
        const top = this.focus
          ? this.anchorOf(this.focus)
          : { x: this.player.x, y: this.player.y - 30 };
        this.sparkles.explode(8, top.x, top.y);
        break;
      }
      case "objective-completed":
        this.sparkles.explode(14, this.player.x, this.player.y - 14);
        break;
      case "mission-completed":
        if (this.store.getState().settings.reducedMotion) {
          this.sparkles.explode(20, this.player.x, this.player.y - 20);
          break;
        }
        this.confetti.explode(70, this.player.x, this.player.y - 20);
        this.cameras.main.flash(260, 255, 236, 190);
        break;
      case "work-done":
        this.sparkles.explode(10, this.player.x, this.player.y - 16);
        break;
      case "sim":
        this.onSimEvent(event.event);
        break;
    }
  }

  private onSimEvent(event: Extract<GameEvent, { type: "sim" }>["event"]): void {
    switch (event.type) {
      case "bell": {
        const note = this.add.image(BELL.x, BELL.y, "fx-note").setDepth(DEPTH_UI);
        this.tweens.add({
          targets: note,
          y: BELL.y - 18,
          alpha: 0,
          duration: 1100,
          onComplete: () => note.destroy(),
        });
        break;
      }
      case "checked-in":
      case "checked-out":
      case "request-done":
        this.sparkles.explode(10, this.player.x, this.player.y - 20);
        break;
      case "room-ready": {
        const room = roomLayoutOf(event.roomId);
        if (room) this.sparkles.explode(24, room.bounds.x + room.bounds.w / 2, room.bounds.y + 40);
        break;
      }
      case "escorted":
      case "order-served":
        this.sparkles.explode(10, this.player.x, this.player.y - 20);
        break;
      case "built":
        if (!this.store.getState().settings.reducedMotion) {
          this.confetti.explode(40, this.player.x, this.player.y - 20);
        }
        break;
      default:
    }
  }

  private applyAmbience(minute: number): void {
    const ambience = ambienceAt(minute);
    this.darkness.setAlpha(ambience.darkness);
    this.lampLevel = ambience.lamps;
    for (const shaft of this.shafts) shaft.setAlpha(ambience.shafts);
    for (const emitter of this.dust) emitter.emitting = ambience.daylight > 0.25;
  }

  private applySettings(state: GameState): void {
    const on = state.settings.lighting;
    this.darkness.setVisible(on);
    for (const glow of this.glows) glow.image.setVisible(on);
    for (const shaft of this.shafts) shaft.setVisible(on);
    for (const emitter of this.dust) emitter.setVisible(on);
  }

  /* ------------------------------------------------------------- frame */

  update(time: number, delta: number): void {
    const state = this.store.getState();
    const playing = state.phase === "playing";
    const free = playing && state.overlay === null && state.work === null;

    this.updatePlayer(free, delta);
    this.store.actions.reportPlayer(Math.round(this.player.x), Math.round(this.player.y));
    const clockRuns = playing && !clockStopped(state.overlay);
    this.guests.update(time, delta, { x: this.player.x, y: this.player.y }, clockRuns);
    this.staff.update(time, delta, clockRuns);
    this.updateDeskArrow(state);
    if (free) this.updateFocus(state);
    else if (!playing || state.work) this.setFocus(null);
    this.updateWork(state, delta);
    this.updateMarkers(state);
    this.updateGlows(time);

    if (clockRuns) {
      this.clockAccumulator += delta;
      const step = RULES.time.msPerGameMinute / state.speed;
      while (this.clockAccumulator >= step) {
        this.clockAccumulator -= step;
        this.store.actions.tick(1);
      }
    }
  }

  private pressed(dir: Dir): boolean {
    return this.keys[dir].some((key) => key.isDown);
  }

  private updatePlayer(free: boolean, delta: number): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    let vx = 0;
    let vy = 0;
    if (free) {
      if (this.pressed("left")) vx -= 1;
      if (this.pressed("right")) vx += 1;
      if (this.pressed("up")) vy -= 1;
      if (this.pressed("down")) vy += 1;
    }
    const moving = vx !== 0 || vy !== 0;
    if (moving) {
      const len = Math.hypot(vx, vy);
      body.setVelocity((vx / len) * PLAYER_SPEED, (vy / len) * PLAYER_SPEED);
      this.facing =
        Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? "left" : "right") : vy < 0 ? "up" : "down";
    } else {
      body.setVelocity(0, 0);
    }
    const key = charTextureKey(PLAYER_LOOK);
    const actuallyMoving = moving && body.velocity.length() > 1;
    this.player.setFlipX(this.facing === "right");
    this.player.anims.play(
      `${key}-${actuallyMoving ? "walk" : "idle"}-${sheetDir(this.facing)}`,
      true,
    );
    this.player.setDepth(this.player.y);
    this.playerShadow.setPosition(this.player.x, this.player.y - 2).setDepth(this.player.y - 1);

    // What the director carries floats above her head.
    const carrying = this.store.getState().sim.carrying;
    if (carrying) {
      this.carried
        .setTexture(`fx-item-${carrying.kind}`)
        .setPosition(this.player.x + 7, this.player.y - CHAR_H + 2)
        .setVisible(true);
    } else {
      this.carried.setVisible(false);
    }

    if (actuallyMoving) {
      this.stepAccumulator += delta;
      if (this.stepAccumulator > 260) {
        this.stepAccumulator = 0;
        this.footsteps.explode(2, this.player.x, this.player.y - 2);
      }
    }
  }

  /** Timed actions (cleaning, repairing): a progress bar above the director. */
  private updateWork(state: GameState, delta: number): void {
    const g = this.workBar;
    g.clear();
    const work = state.work;
    if (!work || state.overlay) return;
    this.workElapsed += delta;
    const ratio = Math.min(1, this.workElapsed / work.durationMs);
    const x = this.player.x - 10;
    const y = this.player.y - CHAR_H - 8;
    g.fillStyle(0x1b1422, 1).fillRect(x - 1, y - 1, 22, 5);
    g.fillStyle(0x94702f, 1).fillRect(x, y, 20, 3);
    g.fillStyle(0xf3d98d, 1).fillRect(x, y, Math.round(20 * ratio), 3);
    if (Math.floor(this.workElapsed / 300) !== Math.floor((this.workElapsed - delta) / 300)) {
      this.footsteps.explode(2, this.player.x + (Math.random() * 12 - 6), this.player.y - 8);
    }
    if (ratio >= 1) {
      this.workElapsed = 0;
      this.store.actions.finishWork();
    }
  }

  private updateFocus(state: GameState): void {
    const feet = { x: this.player.x, y: this.player.y - 1 };
    this.setFocus(findTarget(feet, state.sim, this.guests.positions()));
  }

  private setFocus(candidate: Candidate | null): void {
    this.focus = candidate;
    const key = candidate ? targetKey(candidate.target) : null;
    if (this.focusKey === key) return;
    this.focusKey = key;
    const staticId = candidate?.target.kind === "static" ? candidate.target.id : null;
    for (const spot of this.spots) {
      const active = spot.id === staticId;
      for (const h of spot.highlights) {
        this.tweens.killTweensOf(h);
        h.setAlpha(0);
        if (active) {
          this.tweens.add({
            targets: h,
            alpha: { from: 0.1, to: 0.38 },
            duration: 520,
            yoyo: true,
            repeat: -1,
          });
        }
      }
    }
    this.store.actions.setFocus(key);
  }

  private spotTop(spot: Spot): Point {
    let x = spot.points[0]?.x ?? 0;
    let y = Number.POSITIVE_INFINITY;
    for (const sprite of spot.sprites) {
      const top = sprite.y - sprite.displayHeight;
      if (top < y) {
        y = top;
        x = sprite.x;
      }
    }
    return { x, y: Number.isFinite(y) ? y : (spot.points[0]?.y ?? 0) - 24 };
  }

  private anchorOf(candidate: Candidate): Point {
    const t = candidate.target;
    if (t.kind === "static") {
      const spot = this.spots.find((s) => s.id === t.id);
      if (spot) return this.spotTop(spot);
    }
    if (t.kind === "guest") {
      const top = this.guests.top(t.guestId);
      if (top) return { x: top.x, y: top.y - 12 };
    }
    return candidate.anchor;
  }

  private updateMarkers(state: GameState): void {
    // Keep highlight overlays on top of their (possibly animated) sprites.
    for (const spot of this.spots) {
      spot.sprites.forEach((sprite, i) => {
        const h = spot.highlights[i];
        if (!h) return;
        h.setPosition(sprite.x, sprite.y);
        if (sprite instanceof Phaser.GameObjects.Sprite) {
          h.setFrame(sprite.frame.name).setFlipX(sprite.flipX);
        }
      });
    }

    const showPrompt =
      this.focus !== null && state.overlay === null && state.phase === "playing" && !state.work;
    if (this.focus && showPrompt) {
      const top = this.anchorOf(this.focus);
      this.keyPrompt.setPosition(top.x, top.y - 9 - this.bob).setVisible(true);
    } else {
      this.keyPrompt.setVisible(false);
    }

    const step = currentStep(this.store.mission, state.mission);
    let marker: Point | null = null;
    if (step?.target) {
      const spot = this.spots.find((s) => s.id === step.target);
      if (
        spot &&
        step.target !== (this.focus?.target.kind === "static" ? this.focus.target.id : null)
      ) {
        marker = this.spotTop(spot);
      }
    } else if (step) {
      marker = missionMarker(step.event, state.sim);
    }
    const showMarker =
      state.phase === "playing" && state.settings.showQuestMarkers && marker !== null;
    if (marker && showMarker) {
      this.questMarker.setPosition(marker.x, marker.y - 10 - this.bob).setVisible(true);
    } else {
      this.questMarker.setVisible(false);
    }
  }

  /** A bell at the edge of the screen points to the desk when guests wait out of sight. */
  private updateDeskArrow(state: GameState): void {
    const waiting =
      state.phase === "playing" && state.overlay === null && state.sim.queue.length > 0;
    const desk = QUEUE_SLOTS[0];
    const cam = this.cameras.main;
    if (!waiting || !desk) {
      this.deskArrow.setVisible(false);
      return;
    }
    const view = cam.worldView;
    const inView = this.area === "ground" && Phaser.Geom.Rectangle.Contains(view, desk.x, desk.y);
    if (inView) {
      this.deskArrow.setVisible(false);
      return;
    }
    // Direction from the screen centre; another area: towards the way back.
    const cx = cam.width / 2;
    const cy = cam.height / 2;
    let dx = (desk.x - view.centerX) * cam.zoom;
    let dy = (desk.y - view.centerY) * cam.zoom;
    if (this.area !== "ground") {
      dx = -1;
      dy = 0;
    }
    const scale = Math.min(
      (cx - 28) / Math.max(1, Math.abs(dx)),
      (cy - 28) / Math.max(1, Math.abs(dy)),
    );
    // Objects fixed to the screen are still zoomed around its centre.
    const z = cam.zoom;
    this.deskArrow
      .setPosition(cx + (dx * scale) / z, cy + (dy * scale) / z - this.bob)
      .setVisible(true);
  }

  private updateGlows(time: number): void {
    this.glows.forEach((glow, i) => {
      const flicker = glow.flicker ? 0.93 + 0.07 * Math.sin(time * 0.011 + i * 1.7) : 1;
      glow.image.setAlpha(Math.min(1, 0.3 * glow.intensity * this.lampLevel * flicker));
    });
  }

  private cleanup(): void {
    this.cleanups.forEach((fn) => fn());
    this.cleanups = [];
    this.attract?.stop();
    this.guests?.destroy();
    this.staff?.destroy();
    this.rooms?.destroy();
    this.build?.destroy();
  }
}
