import { describe, expect, it, vi } from "vitest";
import { createGameStore } from "@/features/game/state/gameStore";

/**
 * Scene flow (issue #13): createGame registers BootScene then HotelScene;
 * BootScene draws every texture and hands over to HotelScene. Phaser needs a
 * real canvas, so it is replaced here by a minimal stand-in; the same flow is
 * checked in a real browser by tests/e2e/scenes.spec.ts.
 */
const games: { config: Record<string, unknown> }[] = [];

vi.mock("phaser", () => {
  class Scene {
    sys: { settings: { key: string } };
    constructor(key: string) {
      this.sys = { settings: { key } };
    }
  }
  class Game {
    config: Record<string, unknown>;
    constructor(config: Record<string, unknown>) {
      this.config = config;
      games.push(this);
    }
  }
  return { Scene, Game, AUTO: 0, Scale: { RESIZE: 3 } };
});
vi.mock("@/phaser/art/registerTextures", () => ({
  registerTextures: vi.fn(() => ({ director: "data:image/png;base64,AAAA" })),
}));

const { BootScene } = await import("@/phaser/scenes/BootScene");
const { HotelScene } = await import("@/phaser/scenes/HotelScene");
const { createGame } = await import("@/phaser/createGame");
const { registerTextures } = await import("@/phaser/art/registerTextures");

describe("Phaser scenes", () => {
  it("have distinct keys", () => {
    expect(BootScene.KEY).toBe("BootScene");
    expect(HotelScene.KEY).toBe("HotelScene");
    expect(
      (new BootScene() as unknown as { sys: { settings: { key: string } } }).sys.settings.key,
    ).toBe("BootScene");
    expect(
      (new HotelScene() as unknown as { sys: { settings: { key: string } } }).sys.settings.key,
    ).toBe("HotelScene");
  });

  it("BootScene draws the textures, keeps the portraits and starts HotelScene", () => {
    const boot = new BootScene();
    const registry = { set: vi.fn() };
    const scene = { start: vi.fn() };
    Object.assign(boot, { registry, scene });

    boot.create();

    expect(registerTextures).toHaveBeenCalledWith(boot);
    expect(registry.set).toHaveBeenCalledWith("portraits", {
      director: "data:image/png;base64,AAAA",
    });
    expect(scene.start).toHaveBeenCalledExactlyOnceWith("HotelScene");
    expect(registry.set.mock.invocationCallOrder[0]).toBeLessThan(
      scene.start.mock.invocationCallOrder[0]!,
    );
  });

  it("createGame boots on BootScene, then HotelScene, with the store in the registry", () => {
    const parent = document.createElement("div");
    const store = createGameStore({ saves: false });
    createGame(parent, store);

    const config = games.at(-1)!.config as {
      parent: HTMLElement;
      scene: unknown[];
      scale: { width: number; height: number };
      callbacks: {
        preBoot: (game: { registry: { set: (k: string, v: unknown) => void } }) => void;
      };
    };
    expect(config.parent).toBe(parent);
    expect(config.scene).toEqual([BootScene, HotelScene]);
    expect(config.scale).toMatchObject({ width: 960, height: 540 });

    const registry = { set: vi.fn() };
    config.callbacks.preBoot({ registry });
    expect(registry.set).toHaveBeenCalledWith("store", store);
  });
});
