import * as Phaser from "phaser";
import { PLAQUE_ICONS } from "./extensionProps";
import { CHARACTER_LOOKS } from "../world/hotelMap";
import { PROP_SIZES, PROP_TEXTURES } from "../world/propCatalog";
import { BACKGROUND_SIZE, paintBackground } from "./background";
import {
  CHAR_COLS,
  CHAR_DIRS,
  CHAR_H,
  CHAR_ROWS,
  CHAR_W,
  drawCharacterSheet,
  frameIndex,
} from "./characters";
import { ROOM_LAYOUTS } from "../world/westWing";
import { FX_ART } from "./fx";
import { GAME_FX } from "./gameFx";
import { P } from "./palette";
import { addOutline, fill, glyphText, glyphTextWidth, type Ctx } from "./pixel";
import { PROP_ART } from "./props";

/** 1px transparent margin around props so the outline is never clipped. */
export const PROP_MARGIN = 1;

function canvasTexture(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: Ctx) => void,
): Phaser.Textures.CanvasTexture {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const texture = scene.textures.createCanvas(key, w, h);
  if (!texture) throw new Error(`Texture impossible à créer : ${key}`);
  const ctx = texture.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  texture.refresh();
  return texture;
}

export const charTextureKey = (look: string) => `char-${look}`;
export const propTextureKey = (texture: string) => `prop-${texture}`;
export const plaqueTextureKey = (roomId: string) => `plaque-${roomId}`;

/** Generates every texture and animation of the game. Returns portrait data URLs. */
export function registerTextures(scene: Phaser.Scene): Record<string, string> {
  canvasTexture(scene, "hotel-background", BACKGROUND_SIZE.w, BACKGROUND_SIZE.h, paintBackground);

  for (const name of PROP_TEXTURES) {
    const { w, h } = PROP_SIZES[name];
    const fw = w + PROP_MARGIN * 2;
    const fh = h + PROP_MARGIN * 2;
    canvasTexture(scene, propTextureKey(name), fw, fh, (ctx) => {
      ctx.save();
      ctx.translate(PROP_MARGIN, PROP_MARGIN);
      PROP_ART[name](ctx);
      ctx.restore();
      addOutline(ctx, fw, fh, P.outline);
    });
  }

  for (const [key, art] of Object.entries({ ...FX_ART, ...GAME_FX })) {
    canvasTexture(scene, `fx-${key}`, art.w, art.h, art.draw);
  }

  // Status icons of the door plaques: a cream tag with a shape per status
  // (readable without colours).
  for (const [status, draw] of Object.entries(PLAQUE_ICONS)) {
    canvasTexture(scene, `fx-plaque-${status}`, 11, 11, (ctx) => {
      fill(ctx, 1, 1, 9, 9, P.cream);
      ctx.save();
      ctx.translate(2, 2);
      draw(ctx);
      ctx.restore();
      addOutline(ctx, 11, 11, P.outline);
    });
  }

  // Door plaques of the rooms (brass plate, engraved number).
  for (const room of ROOM_LAYOUTS) {
    const text = String(room.number);
    const w = glyphTextWidth(text) + 6;
    canvasTexture(scene, plaqueTextureKey(room.roomId), w + 2, 11, (ctx) => {
      fill(ctx, 1, 1, w, 9, P.goldDark);
      fill(ctx, 2, 2, w - 2, 7, P.gold);
      glyphText(ctx, text, 4, 3, P.ink);
      addOutline(ctx, w + 2, 11, P.outline);
    });
  }

  const portraits: Record<string, string> = {};
  for (const look of CHARACTER_LOOKS) {
    const key = charTextureKey(look);
    const texture = canvasTexture(scene, key, CHAR_W * CHAR_COLS, CHAR_H * CHAR_ROWS, (ctx) =>
      drawCharacterSheet(ctx, look),
    );
    for (let row = 0; row < CHAR_ROWS; row++) {
      for (let col = 0; col < CHAR_COLS; col++) {
        texture.add(row * CHAR_COLS + col, 0, col * CHAR_W, row * CHAR_H, CHAR_W, CHAR_H);
      }
    }
    for (const dir of CHAR_DIRS) {
      const frames = (cols: number[]) => cols.map((c) => ({ key, frame: frameIndex(dir, c) }));
      if (!scene.anims.exists(`${key}-walk-${dir}`)) {
        scene.anims.create({
          key: `${key}-walk-${dir}`,
          frames: frames([1, 0, 2, 0]),
          frameRate: 8,
          repeat: -1,
        });
      }
      if (!scene.anims.exists(`${key}-idle-${dir}`)) {
        scene.anims.create({ key: `${key}-idle-${dir}`, frames: frames([0]), frameRate: 1 });
      }
    }
    portraits[look] = scene.textures.getBase64(key, frameIndex("down", 0));
  }
  return portraits;
}
