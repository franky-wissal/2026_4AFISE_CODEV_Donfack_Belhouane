import { PROP_SIZES, type PropTexture } from "../world/propCatalog";
import { P } from "./palette";
import { EXTENSION_PROP_ART } from "./extensionProps";
import { WING_PROP_ART } from "./wingProps";
import {
  bevel,
  dot,
  ellipse,
  fill,
  glyphText,
  glyphTextWidth,
  hline,
  inset,
  seeded,
  shade,
  stroke,
  vline,
  type Ctx,
} from "./pixel";

/**
 * Furniture and decoration drawn in code. Every function draws inside the
 * logical size declared in propCatalog.ts; the registry adds a 1px margin and
 * an outline afterwards.
 */
type Draw = (ctx: Ctx) => void;

/* ------------------------------------------------------------- helpers */

function woodPanel(ctx: Ctx, x: number, y: number, w: number, h: number) {
  inset(ctx, x, y, w, h, P.wood, P.woodLight, P.woodDark);
  hline(ctx, x + 2, y + 2, w - 4, shade(P.wood, 0.06));
}

function leafFan(ctx: Ctx, cx: number, cy: number, tips: [number, number][]) {
  for (const [tx, ty] of tips) stroke(ctx, cx, cy, cx + tx, cy + ty, 3, P.leafDark);
  for (const [tx, ty] of tips) stroke(ctx, cx, cy, cx + tx * 0.92, cy + ty * 0.92, 2, P.leaf);
  for (const [tx, ty] of tips) {
    stroke(
      ctx,
      cx + tx * 0.35,
      cy + ty * 0.35 - 1,
      cx + tx * 0.8,
      cy + ty * 0.8 - 1,
      1,
      P.leafLight,
    );
  }
}

function pot(ctx: Ctx, x: number, y: number, w: number, h: number) {
  fill(ctx, x + 1, y + 2, w - 2, h - 2, P.pot);
  vline(ctx, x + w - 3, y + 2, h - 2, P.potDark);
  vline(ctx, x + 2, y + 3, h - 4, P.potLight);
  fill(ctx, x, y, w, 3, P.potDark);
  hline(ctx, x + 1, y, w - 2, P.potLight);
  hline(ctx, x + 2, y + h - 1, w - 4, P.potDark);
}

function frame(ctx: Ctx, x: number, y: number, w: number, h: number) {
  fill(ctx, x, y, w, h, P.goldDark);
  hline(ctx, x, y, w, P.goldLight);
  vline(ctx, x, y, h, P.gold);
}

/* --------------------------------------------------------------- props */

const receptionDesk: Draw = (ctx) => {
  const rnd = seeded(7);
  // Marble counter top
  fill(ctx, 0, 0, 160, 7, P.marbleA);
  hline(ctx, 0, 0, 160, P.marbleLight);
  hline(ctx, 0, 6, 160, P.marbleShade);
  for (let i = 0; i < 26; i++)
    dot(ctx, Math.floor(rnd() * 160), 1 + Math.floor(rnd() * 5), P.marbleVein);
  // Brass lip
  hline(ctx, 0, 7, 160, P.goldLight);
  hline(ctx, 0, 8, 160, P.goldDark);
  // Walnut front with panels
  fill(ctx, 0, 9, 160, 27, P.wood);
  vline(ctx, 0, 9, 27, P.woodDark);
  vline(ctx, 159, 9, 27, P.woodDark);
  for (let x = 4; x < 150; x += 22) {
    if (x === 70) continue;
    woodPanel(ctx, x, 12, 18, 16);
  }
  // Emblem plaque
  frame(ctx, 69, 13, 20, 13);
  fill(ctx, 71, 15, 16, 9, P.woodDeep);
  glyphText(ctx, "H", 77, 17, P.goldLight);
  dot(ctx, 73, 19, P.gold);
  dot(ctx, 84, 19, P.gold);
  // Trim and plinth
  hline(ctx, 0, 30, 160, P.goldDark);
  hline(ctx, 0, 31, 160, P.gold);
  fill(ctx, 0, 32, 160, 4, P.woodDeep);
};

const partition: Draw = (ctx) => {
  fill(ctx, 1, 0, 14, 46, P.marbleA);
  vline(ctx, 1, 0, 46, P.marbleLight);
  vline(ctx, 14, 0, 46, P.marbleShade);
  hline(ctx, 1, 0, 14, P.marbleLight);
  hline(ctx, 0, 46, 16, P.goldLight);
  hline(ctx, 0, 47, 16, P.goldDark);
  fill(ctx, 0, 48, 16, 14, P.wood);
  woodPanel(ctx, 3, 50, 10, 9);
  fill(ctx, 0, 62, 16, 2, P.woodDeep);
};

const sofaDown: Draw = (ctx) => {
  const { velvet: V, velvetLight: VL, velvetDark: VD } = P;
  // Backrest with gold tufting
  fill(ctx, 4, 0, 56, 13, VD);
  fill(ctx, 5, 1, 54, 10, V);
  hline(ctx, 5, 1, 54, VL);
  for (const x of [13, 23, 32, 41, 51]) {
    dot(ctx, x, 5, P.goldLight);
    dot(ctx, x, 6, P.goldDark);
  }
  // Arms
  for (const ax of [0, 56]) {
    fill(ctx, ax, 4, 8, 24, VD);
    fill(ctx, ax + 1, 5, 6, 21, V);
    hline(ctx, ax + 1, 5, 6, VL);
  }
  // Seat cushions
  fill(ctx, 8, 12, 48, 13, V);
  hline(ctx, 8, 12, 48, VL);
  vline(ctx, 31, 12, 13, VD);
  vline(ctx, 32, 12, 13, shade(V, 0.08));
  hline(ctx, 8, 24, 48, VD);
  // Front skirt and legs
  fill(ctx, 3, 25, 58, 6, VD);
  hline(ctx, 3, 25, 58, shade(VD, 0.12));
  hline(ctx, 3, 28, 58, P.goldDark);
  fill(ctx, 4, 31, 3, 3, P.goldDark);
  fill(ctx, 57, 31, 3, 3, P.goldDark);
};

const sofaUp: Draw = (ctx) => {
  const { velvet: V, velvetLight: VL, velvetDark: VD } = P;
  fill(ctx, 8, 0, 48, 7, V);
  hline(ctx, 8, 0, 48, VL);
  vline(ctx, 31, 0, 7, VD);
  for (const ax of [0, 56]) {
    fill(ctx, ax, 0, 8, 26, VD);
    fill(ctx, ax + 1, 1, 6, 5, V);
    hline(ctx, ax + 1, 1, 6, VL);
  }
  fill(ctx, 4, 6, 56, 20, VD);
  fill(ctx, 5, 7, 54, 17, shade(V, -0.12));
  hline(ctx, 5, 7, 54, V);
  hline(ctx, 5, 16, 54, VD);
  for (const x of [14, 32, 50]) dot(ctx, x, 11, P.goldDark);
  hline(ctx, 3, 24, 58, P.goldDark);
  fill(ctx, 4, 26, 3, 4, P.goldDark);
  fill(ctx, 57, 26, 3, 4, P.goldDark);
};

const armchair: Draw = (ctx) => {
  const { velvet: V, velvetLight: VL, velvetDark: VD } = P;
  fill(ctx, 0, 0, 7, 27, VD); // backrest (left side, chair faces right)
  fill(ctx, 1, 1, 5, 24, V);
  vline(ctx, 1, 1, 24, VL);
  dot(ctx, 3, 8, P.goldLight);
  dot(ctx, 3, 17, P.goldLight);
  fill(ctx, 6, 0, 16, 7, VD); // far arm
  fill(ctx, 7, 1, 14, 4, V);
  hline(ctx, 7, 1, 14, VL);
  fill(ctx, 7, 7, 13, 13, V); // seat
  hline(ctx, 7, 7, 13, VL);
  vline(ctx, 19, 7, 13, VD);
  fill(ctx, 6, 19, 16, 8, VD); // near arm
  fill(ctx, 7, 20, 14, 5, V);
  hline(ctx, 7, 20, 14, VL);
  fill(ctx, 1, 27, 3, 3, P.goldDark);
  fill(ctx, 18, 27, 3, 3, P.goldDark);
};

const coffeeTable: Draw = (ctx) => {
  fill(ctx, 1, 0, 32, 14, P.woodDark);
  fill(ctx, 2, 1, 30, 12, P.wood);
  hline(ctx, 2, 1, 30, P.woodLight);
  hline(ctx, 1, 14, 32, P.goldDark);
  fill(ctx, 2, 15, 30, 3, P.woodDeep);
  fill(ctx, 3, 18, 2, 4, P.woodDeep);
  fill(ctx, 29, 18, 2, 4, P.woodDeep);
  // Tea tray
  bevel(ctx, 5, 3, 11, 7, P.metalLight, "#ffffff", P.metal);
  dot(ctx, 7, 5, P.cream);
  dot(ctx, 8, 5, P.red);
  fill(ctx, 11, 4, 3, 3, P.cream);
  dot(ctx, 14, 5, P.cream);
  // Magazines
  fill(ctx, 19, 3, 9, 7, P.blueLight);
  hline(ctx, 20, 5, 6, P.cream);
  fill(ctx, 21, 5, 9, 6, "#b23a48");
  hline(ctx, 22, 7, 6, P.cream);
  hline(ctx, 22, 9, 4, P.cream);
};

const floorLamp: Draw = (ctx) => {
  fill(ctx, 3, 0, 6, 2, P.cream);
  fill(ctx, 2, 2, 8, 3, P.cream);
  fill(ctx, 1, 5, 10, 4, P.cream);
  vline(ctx, 9, 2, 7, P.creamDark);
  vline(ctx, 10, 5, 4, P.creamDark);
  hline(ctx, 1, 8, 10, "#fff4c8");
  fill(ctx, 5, 9, 2, 27, P.goldDark);
  vline(ctx, 5, 9, 27, P.gold);
  fill(ctx, 2, 36, 8, 4, P.goldDark);
  hline(ctx, 2, 36, 8, P.goldLight);
};

const sideTable: Draw = (ctx) => {
  fill(ctx, 4, 0, 8, 5, P.cream);
  vline(ctx, 11, 0, 5, P.creamDark);
  hline(ctx, 4, 4, 8, "#fff4c8");
  fill(ctx, 7, 5, 2, 3, P.gold);
  fill(ctx, 5, 8, 6, 2, P.goldDark);
  fill(ctx, 0, 10, 16, 6, P.woodDark);
  fill(ctx, 1, 11, 14, 4, P.wood);
  hline(ctx, 1, 11, 14, P.woodLight);
  fill(ctx, 1, 16, 14, 4, P.woodDeep);
  dot(ctx, 8, 17, P.gold);
  fill(ctx, 1, 20, 2, 4, P.woodDeep);
  fill(ctx, 13, 20, 2, 4, P.woodDeep);
};

const plantLarge: Draw = (ctx) => {
  pot(ctx, 5, 27, 14, 13);
  fill(ctx, 7, 27, 10, 1, "#3a2418");
  leafFan(ctx, 12, 26, [
    [-11, -14],
    [11, -14],
    [-11, -4],
    [11, -4],
    [-6, -21],
    [6, -21],
    [0, -24],
    [-9, 1],
    [9, 1],
  ]);
};

const plantSmall: Draw = (ctx) => {
  pot(ctx, 3, 13, 10, 9);
  ellipse(ctx, 8, 8, 7, 6, P.leafDark);
  ellipse(ctx, 8, 7, 6, 5, P.leaf);
  ellipse(ctx, 6, 5, 3, 2, P.leafLight);
  dot(ctx, 4, 8, P.pink);
  dot(ctx, 10, 5, P.pink);
  dot(ctx, 11, 9, P.cream);
  dot(ctx, 7, 10, P.pink);
};

const pillar: Draw = (ctx) => {
  fill(ctx, 0, 0, 20, 4, P.marbleShade);
  fill(ctx, 1, 0, 18, 3, P.marbleA);
  hline(ctx, 1, 0, 18, P.marbleLight);
  fill(ctx, 1, 4, 18, 4, P.goldDark);
  hline(ctx, 1, 4, 18, P.goldLight);
  hline(ctx, 2, 6, 16, P.gold);
  fill(ctx, 3, 8, 14, 37, P.marbleA);
  for (const x of [5, 8, 11, 14]) vline(ctx, x, 8, 37, P.marbleShade);
  for (const x of [4, 7, 10, 13]) vline(ctx, x, 8, 37, P.marbleLight);
  fill(ctx, 15, 8, 2, 37, P.marbleShade);
  fill(ctx, 2, 45, 16, 2, P.goldDark);
  hline(ctx, 2, 45, 16, P.gold);
  fill(ctx, 0, 47, 20, 5, P.marbleShade);
  fill(ctx, 1, 47, 18, 3, P.marbleB);
  hline(ctx, 1, 47, 18, P.marbleLight);
};

const luggageCart: Draw = (ctx) => {
  // Brass frame
  hline(ctx, 3, 0, 28, P.goldLight);
  hline(ctx, 3, 1, 28, P.goldDark);
  fill(ctx, 3, 0, 2, 28, P.goldDark);
  vline(ctx, 3, 0, 28, P.goldLight);
  fill(ctx, 29, 0, 2, 28, P.goldDark);
  vline(ctx, 29, 0, 28, P.gold);
  // Suitcases
  bevel(ctx, 6, 14, 13, 12, "#8a5a2e", "#a8733f", "#5e3b1d");
  hline(ctx, 9, 13, 6, "#3a2418");
  dot(ctx, 8, 16, P.gold);
  dot(ctx, 16, 16, P.gold);
  hline(ctx, 6, 20, 13, "#5e3b1d");
  bevel(ctx, 18, 9, 10, 17, P.blue, P.blueLight, P.blueDark);
  hline(ctx, 21, 8, 4, P.blueDark);
  vline(ctx, 22, 10, 15, P.blueDark);
  ellipse(ctx, 12, 9, 5, 3, "#c9504f");
  hline(ctx, 8, 7, 8, "#e0726c");
  hline(ctx, 7, 10, 10, "#9e3a3a");
  // Carpeted base and wheels
  fill(ctx, 1, 26, 32, 6, P.carpet);
  hline(ctx, 1, 26, 32, P.gold);
  hline(ctx, 1, 31, 32, P.goldDark);
  fill(ctx, 3, 33, 5, 5, "#2a2230");
  dot(ctx, 5, 35, P.metal);
  fill(ctx, 26, 33, 5, 5, "#2a2230");
  dot(ctx, 28, 35, P.metal);
};

const guestbookLectern: Draw = (ctx) => {
  fill(ctx, 0, 1, 18, 11, "#6a1f2e");
  fill(ctx, 1, 2, 8, 8, P.paper);
  fill(ctx, 9, 2, 8, 8, P.paper);
  vline(ctx, 8, 2, 8, P.creamDark);
  vline(ctx, 9, 2, 8, "#e6dcc4");
  for (const y of [4, 6, 8]) {
    hline(ctx, 2, y, 5, "#b9ae98");
    hline(ctx, 10, y, 5, "#b9ae98");
  }
  vline(ctx, 13, 9, 5, P.red);
  fill(ctx, 0, 11, 18, 3, P.woodDark);
  hline(ctx, 0, 11, 18, P.wood);
  fill(ctx, 6, 14, 6, 12, P.wood);
  vline(ctx, 6, 14, 12, P.woodLight);
  vline(ctx, 11, 14, 12, P.woodDark);
  fill(ctx, 2, 26, 14, 4, P.woodDark);
  hline(ctx, 2, 26, 14, P.wood);
};

const ledgerBook: Draw = (ctx) => {
  fill(ctx, 0, 0, 16, 9, "#5a1828");
  fill(ctx, 1, 1, 7, 7, P.paper);
  fill(ctx, 8, 1, 7, 7, P.paper);
  vline(ctx, 7, 1, 7, P.creamDark);
  for (const y of [2, 4, 6]) {
    hline(ctx, 2, y, 4, "#a89c84");
    hline(ctx, 9, y, 5, "#a89c84");
  }
  stroke(ctx, 12, 0, 15, 3, 1, P.cream);
  vline(ctx, 4, 7, 2, P.red);
};

const counterMonitor: Draw = (ctx) => {
  fill(ctx, 1, 0, 12, 8, "#3a3f4a");
  hline(ctx, 1, 0, 12, "#5a6170");
  dot(ctx, 11, 6, P.screenLight);
  fill(ctx, 5, 8, 4, 2, "#2c3038");
  fill(ctx, 3, 10, 8, 2, "#2c3038");
};

const bell: Draw = (ctx) => {
  dot(ctx, 3, 0, P.goldLight);
  fill(ctx, 2, 1, 4, 1, P.goldLight);
  fill(ctx, 1, 2, 6, 3, P.gold);
  dot(ctx, 2, 2, "#fff2c2");
  hline(ctx, 1, 4, 6, P.goldDark);
  fill(ctx, 0, 5, 8, 2, P.woodDark);
};

const noticeBoard: Draw = (ctx) => {
  fill(ctx, 0, 0, 32, 22, P.woodDark);
  hline(ctx, 0, 0, 32, P.wood);
  fill(ctx, 2, 2, 28, 18, "#b98a52");
  const rnd = seeded(11);
  for (let i = 0; i < 40; i++)
    dot(ctx, 2 + Math.floor(rnd() * 28), 2 + Math.floor(rnd() * 18), "#a47843");
  bevel(ctx, 4, 4, 10, 12, P.paper, "#ffffff", P.creamDark);
  for (const y of [7, 9, 11, 13]) hline(ctx, 6, y, 6, "#a89c84");
  bevel(ctx, 16, 3, 11, 8, "#fff3a8", "#fffbe0", "#d9c46a");
  hline(ctx, 18, 6, 7, "#9b8a40");
  bevel(ctx, 17, 12, 10, 6, "#cfe7f2", "#ffffff", "#93b6c6");
  dot(ctx, 9, 4, P.red);
  dot(ctx, 21, 3, P.blueLight);
  dot(ctx, 22, 12, P.red);
};

const elevator: Draw = (ctx) => {
  frame(ctx, 0, 0, 32, 30);
  fill(ctx, 2, 2, 28, 5, "#1b1422");
  for (const [i, x] of [6, 10, 14, 18, 22, 26].entries()) {
    dot(ctx, x, 4, i === 0 ? "#ffcf5a" : "#4a3d2a");
  }
  fill(ctx, 3, 8, 26, 22, P.metal);
  for (const x of [4, 17]) vline(ctx, x, 8, 22, P.metalLight);
  vline(ctx, 15, 8, 22, P.metalDark);
  vline(ctx, 16, 8, 22, "#7e8791");
  stroke(ctx, 6, 26, 12, 12, 1, "#b8c0c8");
  stroke(ctx, 19, 26, 25, 12, 1, "#b8c0c8");
  hline(ctx, 3, 29, 26, P.metalDark);
};

const restaurantDoor: Draw = (ctx) => {
  fill(ctx, 0, 2, 32, 28, P.woodDeep);
  fill(ctx, 1, 0, 30, 2, P.woodDeep);
  fill(ctx, 3, 3, 13, 27, P.wood);
  fill(ctx, 16, 3, 13, 27, P.wood);
  vline(ctx, 15, 3, 27, P.woodDeep);
  vline(ctx, 16, 3, 27, P.woodDark);
  for (const x of [5, 18]) {
    woodPanel(ctx, x, 6, 9, 9);
    woodPanel(ctx, x, 18, 9, 9);
  }
  fill(ctx, 13, 15, 2, 5, P.goldLight);
  fill(ctx, 17, 15, 2, 5, P.goldLight);
  // Small plaque with fork and knife
  frame(ctx, 11, 0, 10, 5);
  fill(ctx, 12, 1, 8, 3, P.woodDeep);
  vline(ctx, 14, 1, 3, P.goldLight);
  vline(ctx, 17, 1, 3, P.goldLight);
};

const receptionPlaque: Draw = (ctx) => {
  frame(ctx, 0, 0, 64, 14);
  fill(ctx, 2, 2, 60, 10, P.woodDeep);
  const text = "HOTEL EMPIRE";
  const width = glyphTextWidth(text);
  glyphText(ctx, text, Math.floor((64 - width) / 2), 4, P.goldLight);
  dot(ctx, 5, 7, P.gold);
  dot(ctx, 58, 7, P.gold);
};

const wallClock: Draw = (ctx) => {
  ellipse(ctx, 7, 7, 6, 6, P.goldDark);
  ellipse(ctx, 7, 7, 5, 5, P.cream);
  for (const [x, y] of [
    [7, 3],
    [11, 7],
    [7, 11],
    [3, 7],
  ]) {
    dot(ctx, x ?? 0, y ?? 0, P.ink);
  }
};

const keyRack: Draw = (ctx) => {
  bevel(ctx, 0, 0, 18, 14, P.wood, P.woodLight, P.woodDark);
  for (const [i, x] of [3, 7, 11, 15].entries()) {
    dot(ctx, x, 2, P.goldLight);
    if (i !== 2) {
      vline(ctx, x, 3, 2, P.gold);
      dot(ctx, x, 5, i % 2 ? P.red : P.blueLight);
    }
    dot(ctx, x, 8, P.goldLight);
    if (i !== 0) {
      vline(ctx, x, 9, 2, P.gold);
      dot(ctx, x, 11, i % 2 ? P.blueLight : P.red);
    }
  }
};

const sconce: Draw = (ctx) => {
  fill(ctx, 1, 0, 6, 4, P.cream);
  hline(ctx, 1, 3, 6, "#fff4c8");
  vline(ctx, 6, 0, 4, P.creamDark);
  fill(ctx, 3, 4, 2, 5, P.gold);
  fill(ctx, 2, 9, 4, 3, P.goldDark);
  dot(ctx, 3, 9, P.goldLight);
};

function painting(sea: boolean): Draw {
  return (ctx) => {
    frame(ctx, 0, 0, 28, 20);
    const sky = sea ? ["#8ec5df", "#b4d8e6", "#f2d6b0"] : ["#9fc6e0", "#f4c99b", "#f2a77e"];
    sky.forEach((c, i) => fill(ctx, 2, 2 + i * 3, 24, 3, c));
    if (sea) {
      fill(ctx, 2, 11, 24, 7, "#2f6f8f");
      hline(ctx, 4, 13, 6, "#5fa0bf");
      hline(ctx, 14, 15, 7, "#5fa0bf");
      fill(ctx, 16, 7, 1, 4, P.cream);
      fill(ctx, 14, 9, 2, 2, P.cream);
      fill(ctx, 14, 11, 5, 1, P.woodDark);
      ellipse(ctx, 7, 5, 1, 1, "#fff2c2");
    } else {
      ellipse(ctx, 20, 6, 2, 2, "#fff2c2");
      for (let x = 2; x < 26; x++) {
        const h1 = 4 + Math.round(3 * Math.sin(x / 3));
        fill(ctx, x, 18 - h1 - 2, 1, h1 + 2, "#3e6b5a");
        const h2 = 2 + Math.round(2 * Math.sin(x / 2 + 1));
        fill(ctx, x, 18 - h2, 1, h2, "#2c5244");
      }
    }
  };
}

const staffBoard: Draw = (ctx) => {
  bevel(ctx, 0, 0, 32, 22, P.metal, P.metalLight, P.metalDark);
  fill(ctx, 2, 2, 28, 16, "#f7f7f2");
  fill(ctx, 2, 2, 28, 3, P.blueDark);
  for (const x of [5, 9, 13]) dot(ctx, x, 3, P.goldLight);
  for (const x of [11, 20]) vline(ctx, x, 5, 13, "#cfd3da");
  const cards = [
    [4, 7, P.yellow],
    [4, 12, P.pink],
    [13, 7, "#8fd19e"],
    [13, 11, P.yellow],
    [13, 15, "#9cc7ef"],
    [22, 7, "#9cc7ef"],
    [22, 12, "#8fd19e"],
  ] as const;
  for (const [x, y, c] of cards) {
    fill(ctx, x, y, 6, 3, c);
    hline(ctx, x + 1, y + 1, 3, shade(c, -0.35));
  }
  fill(ctx, 6, 19, 20, 2, P.metalDark);
  fill(ctx, 9, 18, 4, 1, P.red);
  fill(ctx, 15, 18, 4, 1, P.blueLight);
};

const officeWindow: Draw = (ctx) => {
  fill(ctx, 0, 0, 32, 24, P.woodDark);
  const sky = ["#2a3a6b", "#3d4f86", "#6a5e94", "#b07a8a", "#e0a27a"];
  sky.forEach((c, i) => fill(ctx, 3, 2 + i * 3, 26, 3, c));
  fill(ctx, 3, 17, 26, 5, "#e0a27a");
  const rnd = seeded(5);
  let x = 3;
  while (x < 29) {
    const w = 3 + Math.floor(rnd() * 4);
    const h = 5 + Math.floor(rnd() * 9);
    fill(ctx, x, 22 - h, Math.min(w, 29 - x), h, "#1d2140");
    for (let wy = 22 - h + 2; wy < 21; wy += 3) {
      if (rnd() > 0.45) dot(ctx, x + 1, wy, "#ffd36e");
    }
    x += w;
  }
  dot(ctx, 24, 4, "#fff2c2");
  vline(ctx, 16, 2, 20, P.woodDark);
  hline(ctx, 3, 11, 26, P.woodDark);
  fill(ctx, 0, 0, 4, 24, P.velvet);
  vline(ctx, 2, 0, 24, P.velvetDark);
  fill(ctx, 28, 0, 4, 24, P.velvet);
  vline(ctx, 29, 0, 24, P.velvetDark);
  hline(ctx, 0, 0, 32, P.gold);
};

const bookshelf: Draw = (ctx) => {
  fill(ctx, 0, 0, 32, 40, P.woodDark);
  hline(ctx, 0, 0, 32, P.wood);
  const rnd = seeded(3);
  const colors = [P.velvet, P.blue, P.leafDark, P.goldDark, "#6b4a7a", P.cream, "#2f6f8f"];
  for (const shelfY of [3, 13, 23]) {
    fill(ctx, 2, shelfY, 28, 9, P.woodDeep);
    let x = 3;
    while (x < 29) {
      const w = 2 + Math.floor(rnd() * 2);
      const h = 6 + Math.floor(rnd() * 3);
      const c = colors[Math.floor(rnd() * colors.length)] ?? P.velvet;
      fill(ctx, x, shelfY + 9 - h, w, h, c);
      vline(ctx, x, shelfY + 9 - h, h, shade(c, 0.2));
      x += w + (rnd() > 0.8 ? 2 : 0);
    }
    hline(ctx, 1, shelfY + 9, 30, P.wood);
  }
  fill(ctx, 2, 33, 28, 6, P.wood);
  dot(ctx, 16, 35, P.gold);
};

const workstation: Draw = (ctx) => {
  fill(ctx, 0, 0, 48, 15, P.woodDark);
  fill(ctx, 1, 1, 46, 13, P.wood);
  hline(ctx, 1, 1, 46, P.woodLight);
  fill(ctx, 6, 8, 16, 4, "#3a3f4a"); // keyboard
  for (const x of [8, 11, 14, 17]) hline(ctx, x, 9, 2, "#5a6170");
  fill(ctx, 25, 9, 4, 3, "#2c3038"); // mouse pad
  fill(ctx, 36, 6, 7, 6, P.paper); // papers
  hline(ctx, 37, 8, 5, "#a89c84");
  fill(ctx, 30, 3, 3, 4, P.cream); // mug
  dot(ctx, 33, 4, P.cream);
  // Banker's lamp
  fill(ctx, 40, 1, 7, 3, "#2f7a4f");
  hline(ctx, 40, 1, 7, "#58b07a");
  fill(ctx, 43, 4, 1, 3, P.gold);
  // Front with drawers
  fill(ctx, 0, 15, 48, 11, P.woodDark);
  woodPanel(ctx, 2, 17, 12, 7);
  woodPanel(ctx, 34, 17, 12, 7);
  dot(ctx, 8, 20, P.gold);
  dot(ctx, 40, 20, P.gold);
  fill(ctx, 2, 26, 3, 4, P.woodDeep);
  fill(ctx, 43, 26, 3, 4, P.woodDeep);
};

const officeComputer: Draw = (ctx) => {
  fill(ctx, 0, 0, 18, 12, "#262a33");
  hline(ctx, 0, 0, 18, "#3c4250");
  fill(ctx, 2, 2, 14, 8, P.screen);
  for (const [y, w] of [
    [3, 8],
    [5, 11],
    [7, 6],
  ] as const) {
    hline(ctx, 3, y, w, P.screenLight);
  }
  dot(ctx, 15, 2, "#ffffff");
  fill(ctx, 7, 12, 4, 2, "#3a3f4a");
  fill(ctx, 4, 14, 10, 2, "#2c3038");
};

const officeChair: Draw = (ctx) => {
  fill(ctx, 2, 0, 12, 12, "#3a2418");
  fill(ctx, 3, 1, 10, 10, "#5a3a26");
  hline(ctx, 3, 1, 10, "#7a5236");
  for (const x of [5, 8, 11]) dot(ctx, x, 6, "#3a2418");
  fill(ctx, 1, 12, 14, 3, "#3a2418");
  fill(ctx, 7, 15, 2, 3, P.metalDark);
  hline(ctx, 3, 18, 10, P.metalDark);
  dot(ctx, 3, 19, "#2a2230");
  dot(ctx, 12, 19, "#2a2230");
  dot(ctx, 8, 19, "#2a2230");
};

const filingCabinet: Draw = (ctx) => {
  fill(ctx, 0, 0, 16, 30, P.metalDark);
  fill(ctx, 1, 1, 14, 28, P.metal);
  hline(ctx, 1, 1, 14, P.metalLight);
  for (const y of [2, 11, 20]) {
    hline(ctx, 1, y + 8, 14, P.metalDark);
    fill(ctx, 6, y + 3, 4, 1, P.metalLight);
    fill(ctx, 6, y + 5, 3, 2, P.paper);
  }
};

const roundTable: Draw = (ctx) => {
  ellipse(ctx, 10, 6, 9, 5, P.creamDark);
  ellipse(ctx, 10, 5, 9, 4, P.cream);
  ellipse(ctx, 8, 4, 4, 1, "#ffffff");
  fill(ctx, 9, 1, 2, 4, P.glass); // vase
  dot(ctx, 9, 0, P.pink);
  dot(ctx, 11, 0, P.red);
  fill(ctx, 8, 11, 4, 5, P.woodDark);
  fill(ctx, 5, 16, 10, 2, P.woodDeep);
};

const ropeStanchions: Draw = (ctx) => {
  for (let x = 5; x <= 34; x++) {
    const y = 6 + Math.round(5 * Math.sin((Math.PI * (x - 5)) / 29));
    fill(ctx, x, y, 1, 2, P.velvet);
    dot(ctx, x, y, P.velvetLight);
  }
  for (const x of [1, 35]) {
    ellipse(ctx, x + 2, 2, 2, 2, P.goldLight);
    fill(ctx, x + 1, 4, 3, 13, P.goldDark);
    vline(ctx, x + 1, 4, 13, P.gold);
    fill(ctx, x, 17, 5, 3, P.goldDark);
    hline(ctx, x, 17, 5, P.goldLight);
  }
};

export const PROP_ART: Record<PropTexture, Draw> = {
  "reception-desk": receptionDesk,
  partition,
  "sofa-down": sofaDown,
  "sofa-up": sofaUp,
  armchair,
  "coffee-table": coffeeTable,
  "floor-lamp": floorLamp,
  "side-table": sideTable,
  "plant-large": plantLarge,
  "plant-small": plantSmall,
  pillar,
  "luggage-cart": luggageCart,
  "guestbook-lectern": guestbookLectern,
  "ledger-book": ledgerBook,
  "counter-monitor": counterMonitor,
  bell,
  "notice-board": noticeBoard,
  elevator,
  "restaurant-door": restaurantDoor,
  "reception-plaque": receptionPlaque,
  "wall-clock": wallClock,
  "key-rack": keyRack,
  sconce,
  "painting-hills": painting(false),
  "painting-sea": painting(true),
  "staff-board": staffBoard,
  "office-window": officeWindow,
  bookshelf,
  workstation,
  "office-computer": officeComputer,
  "office-chair": officeChair,
  "filing-cabinet": filingCabinet,
  "round-table": roundTable,
  "rope-stanchions": ropeStanchions,
  ...WING_PROP_ART,
  ...EXTENSION_PROP_ART,
};

export { PROP_SIZES };
