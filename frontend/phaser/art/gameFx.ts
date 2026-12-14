import type { FxArt } from "./fx";
import { P } from "./palette";
import { addOutline, dot, ellipse, fill, hline, stroke, vline, type Ctx } from "./pixel";

/**
 * Small state markers of the M3.2+ gameplay: guest bubbles, dirt, litter,
 * carried items. Same palette and outline as the rest of the art.
 */
type Icon = (ctx: Ctx, x: number, y: number) => void;

const ICONS: Record<string, Icon> = {
  wait: (ctx, x, y) => {
    for (const dx of [0, 3, 6]) fill(ctx, x + dx, y + 3, 2, 2, P.ink);
  },
  key: (ctx, x, y) => {
    ellipse(ctx, x + 2, y + 2, 2, 2, P.gold);
    dot(ctx, x + 2, y + 2, P.cream);
    hline(ctx, x + 4, y + 2, 4, P.goldDark);
    vline(ctx, x + 6, y + 3, 2, P.goldDark);
    vline(ctx, x + 8, y + 3, 1, P.goldDark);
  },
  towels: (ctx, x, y) => {
    fill(ctx, x, y + 1, 8, 6, "#ffffff");
    hline(ctx, x, y + 3, 8, "#cfe0f4");
    hline(ctx, x, y + 6, 8, P.blueLight);
  },
  pillow: (ctx, x, y) => {
    fill(ctx, x, y + 2, 8, 5, "#ffffff");
    dot(ctx, x, y + 2, P.creamDark);
    dot(ctx, x + 7, y + 6, P.creamDark);
    hline(ctx, x + 1, y + 6, 6, "#d9d2c3");
  },
  water: (ctx, x, y) => {
    fill(ctx, x + 3, y, 2, 2, P.blueDark);
    fill(ctx, x + 2, y + 2, 4, 6, "#7fc6e6");
    vline(ctx, x + 3, y + 3, 4, "#dff4f5");
  },
  info: (ctx, x, y) => {
    fill(ctx, x + 3, y, 2, 2, P.blueDark);
    fill(ctx, x + 3, y + 3, 2, 5, P.blueDark);
  },
  repair: (ctx, x, y) => {
    stroke(ctx, x + 1, y + 7, x + 6, y + 2, 2, P.metalDark);
    fill(ctx, x + 5, y, 3, 3, P.metal);
  },
  complaint: (ctx, x, y) => {
    fill(ctx, x + 3, y, 2, 5, P.red);
    fill(ctx, x + 3, y + 6, 2, 2, P.red);
  },
  late: (ctx, x, y) => {
    stroke(ctx, x, y + 1, x + 3, y + 3, 1, P.red);
    stroke(ctx, x + 7, y + 1, x + 4, y + 3, 1, P.red);
    hline(ctx, x + 1, y + 6, 6, P.red);
  },
  bell: (ctx, x, y) => {
    fill(ctx, x + 2, y + 1, 4, 5, P.gold);
    hline(ctx, x + 1, y + 6, 6, P.goldDark);
    dot(ctx, x + 3, y, P.goldDark);
  },
  meal: (ctx, x, y) => {
    // A cloche on its plate.
    hline(ctx, x, y + 7, 8, P.metalDark);
    fill(ctx, x + 1, y + 3, 6, 4, P.metal);
    hline(ctx, x + 2, y + 2, 4, P.metal);
    dot(ctx, x + 3, y + 1, P.metalDark);
    dot(ctx, x + 2, y + 4, "#ffffff");
  },
  "room-change": (ctx, x, y) => {
    // Two arrows: change of room.
    hline(ctx, x, y + 2, 7, P.blueDark);
    dot(ctx, x + 5, y + 1, P.blueDark);
    dot(ctx, x + 5, y + 3, P.blueDark);
    hline(ctx, x + 1, y + 6, 7, P.red);
    dot(ctx, x + 2, y + 5, P.red);
    dot(ctx, x + 2, y + 7, P.red);
  },
  lounge: (ctx, x, y) => {
    // Coffee cup: waiting in the lounge.
    fill(ctx, x + 1, y + 3, 5, 4, P.cream);
    hline(ctx, x + 1, y + 3, 5, P.wood);
    vline(ctx, x + 6, y + 4, 2, P.cream);
    hline(ctx, x, y + 7, 8, P.metalDark);
    dot(ctx, x + 2, y + 1, "#d9d2c3");
    dot(ctx, x + 4, y, "#d9d2c3");
  },
  follow: (ctx, x, y) => {
    // Small heart: the guest follows the director.
    fill(ctx, x + 1, y + 2, 2, 2, P.pink);
    fill(ctx, x + 5, y + 2, 2, 2, P.pink);
    fill(ctx, x + 1, y + 3, 6, 2, P.pink);
    fill(ctx, x + 2, y + 5, 4, 1, P.pink);
    fill(ctx, x + 3, y + 6, 2, 1, P.pink);
  },
};

function bubble(icon: Icon, frameColor: string = P.cream): FxArt {
  return {
    w: 14,
    h: 15,
    draw: (ctx) => {
      fill(ctx, 1, 1, 12, 10, frameColor);
      fill(ctx, 2, 0, 10, 12, frameColor);
      fill(ctx, 5, 12, 3, 1, frameColor);
      fill(ctx, 6, 13, 1, 1, frameColor);
      icon(ctx, 3, 2);
      addOutline(ctx, 14, 15, P.outline);
    },
  };
}

function item(icon: Icon): FxArt {
  return {
    w: 11,
    h: 11,
    draw: (ctx) => {
      icon(ctx, 1, 1);
      addOutline(ctx, 11, 11, P.outline);
    },
  };
}

export const GAME_FX: Record<string, FxArt> = {
  ...Object.fromEntries(
    Object.entries(ICONS).map(([name, icon]) => [
      `bubble-${name}`,
      bubble(icon, name === "late" || name === "complaint" ? "#ffd9d2" : P.cream),
    ]),
  ),
  "item-key": item(ICONS.key as Icon),
  "item-linen": item((ctx, x, y) => {
    fill(ctx, x, y + 1, 8, 7, "#ffffff");
    hline(ctx, x, y + 3, 8, "#d9d2c3");
    hline(ctx, x, y + 5, 8, "#cfe0f4");
    hline(ctx, x, y + 7, 8, "#d9d2c3");
  }),
  "item-towels": item(ICONS.towels as Icon),
  "item-pillow": item(ICONS.pillow as Icon),
  "item-water": item(ICONS.water as Icon),
  "item-tray": item(ICONS.meal as Icon),
  stain: {
    w: 9,
    h: 5,
    draw: (ctx) => {
      ellipse(ctx, 4, 2, 4, 2, "rgba(120,96,48,0.75)");
      dot(ctx, 2, 1, "rgba(90,70,30,0.8)");
      dot(ctx, 6, 3, "rgba(90,70,30,0.8)");
    },
  },
  "dust-patch": {
    w: 18,
    h: 4,
    draw: (ctx) => {
      for (let x = 0; x < 18; x += 2) dot(ctx, x, (x * 7) % 4, "rgba(150,140,120,0.85)");
      hline(ctx, 2, 2, 12, "rgba(170,160,140,0.45)");
    },
  },
  litter: {
    w: 9,
    h: 7,
    draw: (ctx) => {
      fill(ctx, 0, 2, 5, 4, P.paper);
      dot(ctx, 1, 3, P.creamDark);
      fill(ctx, 5, 1, 3, 3, "#c43c3c");
      fill(ctx, 3, 5, 4, 2, "#7fc6e6");
      addOutline(ctx, 9, 7, P.outline);
    },
  },
  note: {
    w: 7,
    h: 9,
    draw: (ctx) => {
      vline(ctx, 4, 0, 7, P.goldLight);
      hline(ctx, 4, 0, 3, P.goldLight);
      fill(ctx, 1, 5, 4, 3, P.goldLight);
    },
  },
};
