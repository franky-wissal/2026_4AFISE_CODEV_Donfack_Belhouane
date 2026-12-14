import { P } from "./palette";
import { addOutline, dot, ellipse, fill, hline, vline, type Ctx } from "./pixel";

/** Effect textures: lights, shafts, shadows and interaction markers. */
export interface FxArt {
  w: number;
  h: number;
  draw: (ctx: Ctx) => void;
}

function radial(size: number, stops: [number, string][]): FxArt {
  return {
    w: size,
    h: size,
    draw: (ctx) => {
      const r = size / 2;
      const g = ctx.createRadialGradient(r, r, 0, r, r, r);
      for (const [offset, color] of stops) g.addColorStop(offset, color);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    },
  };
}

function shaft(direction: "up" | "down"): FxArt {
  const w = 128;
  const h = 128;
  return {
    w,
    h,
    draw: (ctx) => {
      // Parallelogram slanted to the left, fading away from the window.
      const g =
        direction === "up"
          ? ctx.createLinearGradient(0, h, 0, 0)
          : ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "rgba(255,240,200,0.9)");
      g.addColorStop(0.6, "rgba(255,226,170,0.35)");
      g.addColorStop(1, "rgba(255,226,170,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      if (direction === "up") {
        ctx.moveTo(16, h);
        ctx.lineTo(w - 16, h);
        ctx.lineTo(w - 48, 0);
        ctx.lineTo(0, 0);
      } else {
        ctx.moveTo(16, 0);
        ctx.lineTo(w - 16, 0);
        ctx.lineTo(w - 32, h);
        ctx.lineTo(0, h);
      }
      ctx.closePath();
      ctx.fill();
    },
  };
}

export const FX_ART: Record<string, FxArt> = {
  light: radial(128, [
    [0, "rgba(255,255,255,1)"],
    [0.45, "rgba(255,255,255,0.75)"],
    [1, "rgba(255,255,255,0)"],
  ]),
  glow: radial(128, [
    [0, "rgba(255,255,255,0.9)"],
    [0.35, "rgba(255,255,255,0.35)"],
    [1, "rgba(255,255,255,0)"],
  ]),
  "shaft-up": shaft("up"),
  "shaft-down": shaft("down"),
  shadow: {
    w: 12,
    h: 5,
    draw: (ctx) => ellipse(ctx, 6, 2, 5, 2, "rgba(20,10,30,0.38)"),
  },
  dust: {
    w: 2,
    h: 2,
    draw: (ctx) => fill(ctx, 0, 0, 2, 2, "#fff6dc"),
  },
  pixel: {
    w: 2,
    h: 2,
    draw: (ctx) => fill(ctx, 0, 0, 2, 2, "#ffffff"),
  },
  "key-e": {
    w: 13,
    h: 14,
    draw: (ctx) => {
      fill(ctx, 1, 1, 11, 12, P.goldDark);
      fill(ctx, 1, 1, 11, 10, P.cream);
      hline(ctx, 2, 1, 9, "#ffffff");
      // Letter E
      vline(ctx, 4, 3, 6, P.ink);
      hline(ctx, 4, 3, 5, P.ink);
      hline(ctx, 4, 5, 4, P.ink);
      hline(ctx, 4, 8, 5, P.ink);
      addOutline(ctx, 13, 14, P.outline);
    },
  },
  "quest-marker": {
    w: 9,
    h: 14,
    draw: (ctx) => {
      fill(ctx, 3, 1, 3, 8, P.gold);
      vline(ctx, 3, 1, 8, P.goldLight);
      fill(ctx, 3, 10, 3, 3, P.gold);
      dot(ctx, 3, 10, P.goldLight);
      addOutline(ctx, 9, 14, P.outline);
    },
  },
  sparkle: {
    w: 5,
    h: 5,
    draw: (ctx) => {
      dot(ctx, 2, 0, "#fff6dc");
      hline(ctx, 0, 2, 5, "#fff6dc");
      dot(ctx, 2, 1, "#ffffff");
      dot(ctx, 2, 3, "#ffffff");
      dot(ctx, 2, 4, "#fff6dc");
    },
  },
};
