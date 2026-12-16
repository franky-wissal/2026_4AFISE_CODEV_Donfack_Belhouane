/**
 * Tiny pixel-drawing toolkit used by every texture generator.
 * Works on any CanvasRenderingContext2D, with integer coordinates only, so the
 * result is crisp pixel art once Phaser scales it with `pixelArt: true`.
 */
export type Ctx = CanvasRenderingContext2D;

export function fill(ctx: Ctx, x: number, y: number, w: number, h: number, color: string): void {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function dot(ctx: Ctx, x: number, y: number, color: string): void {
  fill(ctx, x, y, 1, 1, color);
}

export function hline(ctx: Ctx, x: number, y: number, w: number, color: string): void {
  fill(ctx, x, y, w, 1, color);
}

export function vline(ctx: Ctx, x: number, y: number, h: number, color: string): void {
  fill(ctx, x, y, 1, h, color);
}

/** Filled pixel ellipse (no anti-aliasing). */
export function ellipse(
  ctx: Ctx,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
): void {
  for (let dy = -ry; dy <= ry; dy++) {
    const span = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry + 0.0001))));
    hline(ctx, cx - span, cy + dy, span * 2 + 1, color);
  }
}

/** Thick line with a square brush (Bresenham). */
export function stroke(
  ctx: Ctx,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  width: number,
  color: string,
): void {
  let x = Math.round(x0);
  let y = Math.round(y0);
  const tx = Math.round(x1);
  const ty = Math.round(y1);
  const dx = Math.abs(tx - x);
  const dy = -Math.abs(ty - y);
  const sx = x < tx ? 1 : -1;
  const sy = y < ty ? 1 : -1;
  let err = dx + dy;
  const half = Math.floor(width / 2);
  for (;;) {
    fill(ctx, x - half, y - half, width, width, color);
    if (x === tx && y === ty) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

/** Raised box: fill with a light top edge and a dark bottom edge. */
export function bevel(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  base: string,
  light: string,
  dark: string,
): void {
  fill(ctx, x, y, w, h, base);
  hline(ctx, x, y, w, light);
  vline(ctx, x, y, h, light);
  hline(ctx, x, y + h - 1, w, dark);
  vline(ctx, x + w - 1, y, h, dark);
}

/** Recessed panel: dark top/left, light bottom/right. */
export function inset(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  base: string,
  light: string,
  dark: string,
): void {
  bevel(ctx, x, y, w, h, base, dark, light);
}

function hexToRgb(hex: string): [number, number, number] {
  const value = parseInt(hex.replace("#", ""), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** Lighten (amount > 0) or darken (amount < 0) a hex colour, amount in [-1, 1]. */
export function shade(hex: string, amount: number): string {
  const [r, g, b] = hexToRgb(hex);
  const target = amount >= 0 ? 255 : 0;
  const k = Math.abs(amount);
  const mix = (c: number) => Math.round(c + (target - c) * k);
  return `#${[mix(r), mix(g), mix(b)].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

/**
 * Adds a 1px outline around every opaque pixel (4-neighbourhood).
 * Textures reserve a 1px transparent margin so the outline never gets clipped.
 */
export function addOutline(ctx: Ctx, w: number, h: number, color: string): void {
  const image = ctx.getImageData(0, 0, w, h);
  const src = image.data;
  const out = new Uint8ClampedArray(src);
  const [r, g, b] = hexToRgb(color);
  const alphaAt = (x: number, y: number) =>
    x < 0 || y < 0 || x >= w || y >= h ? 0 : (src[(y * w + x) * 4 + 3] ?? 0);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (alphaAt(x, y) > 0) continue;
      if (
        alphaAt(x - 1, y) > 96 ||
        alphaAt(x + 1, y) > 96 ||
        alphaAt(x, y - 1) > 96 ||
        alphaAt(x, y + 1) > 96
      ) {
        const i = (y * w + x) * 4;
        out[i] = r;
        out[i + 1] = g;
        out[i + 2] = b;
        out[i + 3] = 255;
      }
    }
  }
  image.data.set(out);
  ctx.putImageData(image, 0, 0);
}

/** Deterministic pseudo-random generator (mulberry32) for repeatable textures. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 3×5 pixel glyphs for the few in-world signs. */
const GLYPHS: Record<string, string[]> = {
  H: ["101", "101", "111", "101", "101"],
  O: ["111", "101", "101", "101", "111"],
  T: ["111", "010", "010", "010", "010"],
  E: ["111", "100", "110", "100", "111"],
  L: ["100", "100", "100", "100", "111"],
  M: ["101", "111", "111", "101", "101"],
  P: ["110", "101", "110", "100", "100"],
  I: ["111", "010", "010", "010", "111"],
  R: ["110", "101", "110", "101", "101"],
  // Added in M3.2 (signs and door plaques of the west wing).
  A: ["010", "101", "111", "101", "101"],
  U: ["101", "101", "101", "101", "111"],
  V: ["101", "101", "101", "101", "010"],
  X: ["101", "101", "010", "101", "101"],
  // Added in M3.8 (restaurant sign).
  S: ["111", "100", "111", "001", "111"],
  "0": ["111", "101", "101", "101", "111"],
  "1": ["010", "110", "010", "010", "111"],
  "2": ["111", "001", "111", "100", "111"],
  "3": ["111", "001", "011", "001", "111"],
  "4": ["101", "101", "111", "001", "001"],
  "5": ["111", "100", "111", "001", "111"],
  "6": ["111", "100", "111", "101", "111"],
  "7": ["111", "001", "010", "010", "010"],
  "8": ["111", "101", "111", "101", "111"],
  "9": ["111", "101", "111", "001", "111"],
};

export function glyphTextWidth(text: string): number {
  return [...text].reduce((w, ch) => w + (ch === " " ? 3 : 4), 0) - 1;
}

export function glyphText(ctx: Ctx, text: string, x: number, y: number, color: string): void {
  let cx = x;
  for (const ch of text) {
    const glyph = GLYPHS[ch];
    if (glyph) {
      glyph.forEach((row, gy) => {
        [...row].forEach((bit, gx) => {
          if (bit === "1") dot(ctx, cx + gx, y + gy, color);
        });
      });
      cx += 4;
    } else {
      cx += 3;
    }
  }
}
