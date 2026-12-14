import { P } from "./palette";
import {
  bevel,
  dot,
  ellipse,
  fill,
  glyphText,
  hline,
  inset,
  shade,
  stroke,
  vline,
  type Ctx,
} from "./pixel";

/**
 * Furniture of the west wing (M3.2), drawn in code in the M3.1 style: same
 * palette, same 1px plum outline added by the registry, same light from the top.
 * Each function draws inside the size declared in propCatalog.ts.
 */
type Draw = (ctx: Ctx) => void;

const SHEET = "#f7f3ea";
const SHEET_SHADE = "#d9d2c3";
const DUVET = "#4569a0";
const DUVET_LIGHT = "#6a8cc2";
const DUVET_DARK = "#2f4c7a";
const MATTRESS = "#e9e0cc";
const TILE_WALL = "#cfe0e4";
const CERAMIC = "#f4f6f6";
const CERAMIC_SHADE = "#c9d3d6";

/* ------------------------------------------------------------- bed */

type BedState = "made" | "messy" | "stripped";

function pillow(ctx: Ctx, x: number, y: number, crumpled: boolean) {
  fill(ctx, x, y, 11, 6, SHEET);
  hline(ctx, x, y + 5, 11, SHEET_SHADE);
  vline(ctx, x + 10, y, 6, SHEET_SHADE);
  if (crumpled) {
    dot(ctx, x + 3, y + 2, SHEET_SHADE);
    dot(ctx, x + 7, y + 3, SHEET_SHADE);
  }
}

/** Double bed, 32×44. `up`: headboard at the bottom (south rooms, seen from the door). */
function bed(state: BedState, up: boolean): Draw {
  return (ctx) => {
    // Coordinates are written for a headboard at the top, then mirrored.
    const Y = (y: number, h = 1) => (up ? 44 - y - h : y);
    const f = (x: number, y: number, w: number, h: number, c: string) =>
      fill(ctx, x, Y(y, h), w, h, c);
    const hl = (x: number, y: number, w: number, c: string) => f(x, y, w, 1, c);
    // Headboard
    f(0, 0, 32, 9, P.woodDark);
    f(1, 1, 30, 6, P.wood);
    hl(1, 1, 30, P.woodLight);
    f(4, 3, 24, 2, P.velvet);
    // Frame
    f(1, 9, 30, 33, P.woodDeep);
    f(2, 9, 28, 31, MATTRESS);
    if (state !== "stripped") {
      f(2, 9, 28, 31, SHEET);
      vline(ctx, 29, Y(9, 31), 31, SHEET_SHADE);
    } else {
      // Bare mattress: quilting dots
      for (let y = 12; y < 38; y += 5)
        for (let x = 5; x < 28; x += 6) f(x, y, 1, 1, shade(MATTRESS, -0.12));
    }
    if (state === "made") {
      pillow(ctx, 4, Y(10, 6), false);
      pillow(ctx, 17, Y(10, 6), false);
      f(2, 18, 28, 22, DUVET);
      hl(2, 18, 28, DUVET_LIGHT);
      hl(2, 19, 28, SHEET);
      f(2, 21, 28, 1, DUVET_LIGHT);
      vline(ctx, 2, Y(18, 22), 22, DUVET_LIGHT);
      vline(ctx, 29, Y(18, 22), 22, DUVET_DARK);
      for (let x = 6; x < 28; x += 8) f(x, 28, 3, 1, DUVET_LIGHT);
    } else if (state === "messy") {
      pillow(ctx, 3, Y(11, 6), true);
      pillow(ctx, 18, Y(9, 6), true);
      // Duvet thrown aside, folds
      f(8, 20, 22, 19, DUVET);
      f(2, 26, 10, 12, DUVET);
      stroke(ctx, 10, Y(24), 26, Y(30), 1, DUVET_DARK);
      stroke(ctx, 4, Y(30), 14, Y(36), 1, DUVET_LIGHT);
      stroke(ctx, 16, Y(34), 28, Y(36), 1, DUVET_DARK);
      f(14, 22, 2, 1, SHEET_SHADE);
      dot(ctx, 6, Y(17), SHEET_SHADE);
    }
    // Foot board
    f(0, 40, 32, 4, P.woodDark);
    hl(0, 40, 32, P.wood);
  };
}

/* ------------------------------------------------------------- bedroom */

function nightstand(lit: boolean): Draw {
  return (ctx) => {
    // Lamp
    fill(ctx, 4, 0, 6, 5, lit ? "#fff1b8" : P.creamDark);
    hline(ctx, 4, 4, 6, lit ? P.yellow : shade(P.creamDark, -0.15));
    fill(ctx, 6, 5, 2, 3, P.goldDark);
    if (!lit) {
      dot(ctx, 9, 1, P.ink);
      dot(ctx, 10, 0, P.ink);
    }
    // Table
    bevel(ctx, 0, 8, 14, 5, P.wood, P.woodLight, P.woodDark);
    fill(ctx, 1, 13, 12, 5, P.woodDark);
    dot(ctx, 7, 15, P.gold);
    fill(ctx, 1, 18, 2, 2, P.woodDeep);
    fill(ctx, 11, 18, 2, 2, P.woodDeep);
  };
}

const roomDesk: Draw = (ctx) => {
  // Mirror on the wall side, desk top, drawer, chair tucked in front.
  bevel(ctx, 0, 6, 26, 5, P.woodLight, shade(P.woodLight, 0.15), P.wood);
  fill(ctx, 1, 11, 24, 7, P.wood);
  inset(ctx, 3, 12, 9, 4, P.wood, P.woodLight, P.woodDark);
  dot(ctx, 7, 14, P.gold);
  fill(ctx, 1, 18, 2, 6, P.woodDark);
  fill(ctx, 23, 18, 2, 6, P.woodDark);
  // Notepad and pen on the desk
  fill(ctx, 15, 6, 6, 4, P.paper);
  hline(ctx, 16, 7, 4, P.ink);
  stroke(ctx, 21, 6, 23, 9, 1, P.blueDark);
  // Small mirror
  fill(ctx, 5, 0, 10, 6, P.goldDark);
  fill(ctx, 6, 1, 8, 4, P.glass);
  dot(ctx, 7, 1, P.glassLight);
};

/* ------------------------------------------------------------- bathroom */

const shower: Draw = (ctx) => {
  // Tiled back, glass screen, tray.
  fill(ctx, 0, 0, 24, 10, TILE_WALL);
  for (let x = 0; x < 24; x += 4) vline(ctx, x, 0, 10, shade(TILE_WALL, -0.1));
  hline(ctx, 0, 5, 24, shade(TILE_WALL, -0.1));
  fill(ctx, 16, 1, 2, 6, P.metal);
  ellipse(ctx, 17, 2, 2, 1, P.metalLight);
  bevel(ctx, 0, 10, 24, 20, CERAMIC, "#ffffff", CERAMIC_SHADE);
  fill(ctx, 3, 13, 18, 14, "#dbe6e8");
  dot(ctx, 12, 24, P.metalDark);
  vline(ctx, 23, 4, 26, P.glassLight);
  vline(ctx, 22, 4, 26, P.glass);
};

const bathSink: Draw = (ctx) => {
  fill(ctx, 3, 0, 10, 6, P.goldDark);
  fill(ctx, 4, 1, 8, 4, P.glass);
  dot(ctx, 5, 1, P.glassLight);
  bevel(ctx, 0, 7, 16, 6, CERAMIC, "#ffffff", CERAMIC_SHADE);
  ellipse(ctx, 8, 9, 4, 1, "#c4dde2");
  fill(ctx, 7, 6, 2, 2, P.metal);
  fill(ctx, 6, 13, 4, 5, CERAMIC_SHADE);
};

const toilet: Draw = (ctx) => {
  bevel(ctx, 2, 0, 10, 6, CERAMIC, "#ffffff", CERAMIC_SHADE);
  fill(ctx, 6, 1, 2, 1, P.metal);
  ellipse(ctx, 7, 11, 6, 5, CERAMIC);
  ellipse(ctx, 7, 11, 4, 3, "#dbe6e8");
  hline(ctx, 3, 15, 8, CERAMIC_SHADE);
  fill(ctx, 5, 16, 4, 2, CERAMIC_SHADE);
};

function towelStand(clean: boolean): Draw {
  return (ctx) => {
    vline(ctx, 1, 2, 18, P.goldDark);
    vline(ctx, 10, 2, 18, P.goldDark);
    hline(ctx, 1, 2, 10, P.gold);
    hline(ctx, 1, 9, 10, P.gold);
    const towel = clean ? "#ffffff" : "#c8bfa5";
    const shadow = clean ? "#d8e2e6" : "#a2977c";
    fill(ctx, 2, 3, 8, 7, towel);
    hline(ctx, 2, 9, 8, shadow);
    fill(ctx, 3, 10, 6, 5, clean ? P.blueLight : "#8a8270");
    if (!clean) {
      dot(ctx, 4, 5, shadow);
      dot(ctx, 7, 7, shadow);
    }
    hline(ctx, 0, 19, 12, P.goldDark);
  };
}

/* ------------------------------------------------------------- service */

function linenShelf(stocked: boolean): Draw {
  return (ctx) => {
    fill(ctx, 0, 0, 30, 36, P.woodDark);
    fill(ctx, 1, 1, 28, 33, P.wood);
    for (const y of [11, 22, 33]) {
      hline(ctx, 1, y, 28, P.woodLight);
      hline(ctx, 1, y + 1, 28, P.woodDeep);
    }
    if (stocked) {
      for (const [y, colors] of [
        [3, ["#ffffff", "#ffffff", "#e7eef2"]],
        [14, ["#cfe0f4", "#ffffff", "#cfe0f4"]],
        [25, ["#ffffff", "#f3ead7", "#ffffff"]],
      ] as const) {
        colors.forEach((c, i) => {
          fill(ctx, 3 + i * 9, y, 7, 8, c);
          hline(ctx, 3 + i * 9, y + 3, 7, SHEET_SHADE);
          hline(ctx, 3 + i * 9, y + 7, 7, SHEET_SHADE);
        });
      }
    } else {
      fill(ctx, 4, 6, 6, 5, "#ffffff");
      hline(ctx, 4, 8, 6, SHEET_SHADE);
    }
  };
}

const washer: Draw = (ctx) => {
  bevel(ctx, 0, 0, 20, 24, "#e9eef0", "#ffffff", "#b9c4c8");
  fill(ctx, 2, 2, 16, 3, "#cfd8db");
  dot(ctx, 4, 3, P.red);
  dot(ctx, 7, 3, P.screenLight);
  ellipse(ctx, 10, 14, 6, 6, P.metalDark);
  ellipse(ctx, 10, 14, 5, 5, P.glassDark);
  ellipse(ctx, 10, 14, 3, 3, P.glass);
  dot(ctx, 8, 12, P.glassLight);
};

const waterFridge: Draw = (ctx) => {
  bevel(ctx, 0, 0, 16, 28, P.metal, P.metalLight, P.metalDark);
  fill(ctx, 2, 3, 12, 20, P.glassDark);
  for (const y of [5, 12, 19]) {
    hline(ctx, 2, y + 3, 12, P.metalLight);
    for (let x = 3; x < 14; x += 3) {
      fill(ctx, x, y, 2, 3, "#7fc6e6");
      dot(ctx, x, y - 1, P.blueLight);
    }
  }
  fill(ctx, 13, 10, 1, 6, P.metalLight);
};

function sign(text: string, w: number, bg: string, fg: string): Draw {
  return (ctx) => {
    fill(ctx, 0, 0, w, 10, P.goldDark);
    fill(ctx, 1, 1, w - 2, 8, bg);
    glyphText(ctx, text, 3, 3, fg);
  };
}

const wcSign: Draw = (ctx) => {
  fill(ctx, 0, 0, 16, 10, P.goldDark);
  fill(ctx, 1, 1, 14, 8, P.cream);
  // Two little figures
  for (const x of [4, 10]) {
    dot(ctx, x, 2, P.ink);
    fill(ctx, x - 1, 4, 3, 3, x === 4 ? P.blueDark : P.velvet);
    vline(ctx, x - 1, 7, 1, P.ink);
    vline(ctx, x + 1, 7, 1, P.ink);
  }
};

const barrier: Draw = (ctx) => {
  for (const x of [2, 31]) {
    fill(ctx, x, 4, 3, 16, P.metalDark);
    fill(ctx, x - 2, 18, 7, 2, P.metalDark);
  }
  fill(ctx, 0, 4, 36, 6, P.yellow);
  for (let x = 0; x < 36; x += 6) {
    fill(ctx, x, 4, 3, 6, P.ink);
  }
  hline(ctx, 0, 4, 36, "#fff1b8");
  fill(ctx, 0, 0, 4, 4, P.red);
  dot(ctx, 1, 1, "#ff8a7a");
};

const scaffold: Draw = (ctx) => {
  for (const x of [1, 21, 41]) vline(ctx, x, 0, 52, P.metalDark);
  for (const x of [2, 22, 42]) vline(ctx, x, 0, 52, P.metal);
  for (const y of [4, 24, 44]) {
    fill(ctx, 0, y, 44, 3, P.woodLight);
    hline(ctx, 0, y + 2, 44, P.wood);
  }
  stroke(ctx, 2, 6, 21, 24, 1, P.metal);
  stroke(ctx, 22, 26, 41, 44, 1, P.metal);
  fill(ctx, 26, 38, 8, 6, "#9c8e7a");
  hline(ctx, 26, 38, 8, "#b8aa95");
};

const cementBags: Draw = (ctx) => {
  for (const [x, y] of [
    [0, 4],
    [10, 4],
    [5, 0],
  ] as const) {
    bevel(ctx, x, y, 12, 8, "#cbbd9f", "#e3d6bb", "#9a8d72");
    hline(ctx, x + 2, y + 3, 8, "#9a8d72");
  }
};

const partitionShort: Draw = (ctx) => {
  // Same marble cap and walnut base as the M3.1 partition, shorter, with the
  // brass hinge of the counter flap on top.
  fill(ctx, 1, 0, 14, 22, P.marbleA);
  vline(ctx, 1, 0, 22, P.marbleLight);
  vline(ctx, 14, 0, 22, P.marbleShade);
  hline(ctx, 1, 0, 14, P.marbleLight);
  fill(ctx, 6, 1, 4, 2, P.gold);
  dot(ctx, 6, 1, P.goldLight);
  hline(ctx, 0, 22, 16, P.goldLight);
  hline(ctx, 0, 23, 16, P.goldDark);
  fill(ctx, 0, 24, 16, 14, P.wood);
  inset(ctx, 3, 26, 10, 9, P.wood, P.woodLight, P.woodDark);
  fill(ctx, 0, 38, 16, 2, P.woodDeep);
};

export const WING_PROP_ART = {
  "partition-short": partitionShort,
  "bed-made": bed("made", false),
  "bed-messy": bed("messy", false),
  "bed-stripped": bed("stripped", false),
  "bed-up-made": bed("made", true),
  "bed-up-messy": bed("messy", true),
  "bed-up-stripped": bed("stripped", true),
  nightstand: nightstand(true),
  "nightstand-off": nightstand(false),
  "room-desk": roomDesk,
  shower,
  "bath-sink": bathSink,
  toilet,
  "towel-stand": towelStand(true),
  "towel-stand-dirty": towelStand(false),
  "linen-shelf": linenShelf(true),
  "linen-shelf-empty": linenShelf(false),
  washer,
  "water-fridge": waterFridge,
  "linen-sign": sign("LI", 16, P.cream, P.ink),
  "wc-sign": wcSign,
  "works-sign": sign("TRAVAUX", 32, P.yellow, P.ink),
  barrier,
  scaffold,
  "cement-bags": cementBags,
} satisfies Record<string, Draw>;
