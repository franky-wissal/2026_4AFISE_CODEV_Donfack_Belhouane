import { P } from "./palette";
import {
  bevel,
  dot,
  ellipse,
  fill,
  glyphText,
  hline,
  inset,
  stroke,
  vline,
  type Ctx,
} from "./pixel";

/**
 * Furniture of the extensions (M3.6–M3.9) drawn in the M3.1/M3.2 style: same
 * palette, light from the top, 1px plum outline added by the texture registry.
 * Each function draws inside the size declared in propCatalog.ts.
 */
type Draw = (ctx: Ctx) => void;

const STEEL = "#b9c2c9";
const STEEL_LIGHT = "#e3e8ec";
const STEEL_DARK = "#7b858f";

/** Walnut wardrobe of the bedrooms, 16×28. */
const wardrobe: Draw = (ctx) => {
  fill(ctx, 0, 0, 16, 28, P.woodDark);
  fill(ctx, 1, 1, 14, 25, P.wood);
  hline(ctx, 1, 1, 14, P.woodLight);
  vline(ctx, 8, 2, 23, P.woodDeep);
  inset(ctx, 2, 3, 5, 20, P.wood, P.woodLight, P.woodDark);
  inset(ctx, 9, 3, 5, 20, P.wood, P.woodLight, P.woodDark);
  dot(ctx, 7, 13, P.gold);
  dot(ctx, 9, 13, P.gold);
  fill(ctx, 1, 26, 2, 2, P.woodDeep);
  fill(ctx, 13, 26, 2, 2, P.woodDeep);
};

/** Professional stove with two pans, 32×26. */
const stove: Draw = (ctx) => {
  // Hood on the wall
  fill(ctx, 2, 0, 28, 6, STEEL_DARK);
  fill(ctx, 3, 0, 26, 4, STEEL);
  hline(ctx, 3, 0, 26, STEEL_LIGHT);
  // Body
  fill(ctx, 0, 8, 32, 18, STEEL_DARK);
  fill(ctx, 1, 8, 30, 6, STEEL);
  hline(ctx, 1, 8, 30, STEEL_LIGHT);
  // Burners and pans
  ellipse(ctx, 9, 10, 5, 2, "#2b2b33");
  ellipse(ctx, 23, 10, 5, 2, "#2b2b33");
  ellipse(ctx, 9, 9, 4, 2, P.metalDark);
  fill(ctx, 13, 8, 5, 1, P.metalDark);
  ellipse(ctx, 23, 9, 4, 2, P.potDark);
  dot(ctx, 22, 8, P.potLight);
  // Oven door
  inset(ctx, 3, 15, 26, 9, STEEL, STEEL_LIGHT, STEEL_DARK);
  fill(ctx, 6, 17, 20, 4, "#3a2f3a");
  fill(ctx, 7, 18, 18, 2, "#e0782f");
  hline(ctx, 8, 15, 16, P.metalLight);
  for (const x of [4, 10, 16, 22, 28]) dot(ctx, x, 13, P.red);
};

/** The pass: a steel counter where the dishes wait under heat lamps, 44×20. */
const passCounter: Draw = (ctx) => {
  fill(ctx, 0, 6, 44, 14, STEEL_DARK);
  fill(ctx, 0, 6, 44, 5, STEEL);
  hline(ctx, 0, 6, 44, STEEL_LIGHT);
  fill(ctx, 2, 12, 40, 6, P.wood);
  hline(ctx, 2, 12, 40, P.woodLight);
  // Heat lamps
  for (const x of [8, 22, 36]) {
    vline(ctx, x, 0, 4, P.metalDark);
    fill(ctx, x - 3, 3, 7, 2, P.gold);
    dot(ctx, x, 5, P.goldLight);
  }
  // Order slips
  for (const x of [4, 14, 28]) {
    fill(ctx, x, 7, 4, 3, P.paper);
    hline(ctx, x + 1, 8, 2, P.ink);
  }
};

/** Drinks vending machine, 20×34. */
const vending: Draw = (ctx) => {
  fill(ctx, 0, 0, 20, 34, P.velvetDark);
  fill(ctx, 1, 1, 18, 31, P.velvet);
  hline(ctx, 1, 1, 18, P.velvetLight);
  fill(ctx, 3, 4, 10, 20, P.glassDark);
  fill(ctx, 4, 5, 8, 18, P.glass);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) {
      const colors = [P.red, P.yellow, P.leafLight];
      fill(ctx, 5 + col * 2, 6 + row * 4, 1, 3, colors[(row + col) % 3] ?? P.red);
    }
    hline(ctx, 4, 9 + row * 4, 8, P.glassDark);
  }
  vline(ctx, 4, 5, 18, P.glassLight);
  fill(ctx, 14, 6, 3, 2, P.screenLight);
  for (let y = 10; y < 18; y += 2) fill(ctx, 14, y, 3, 1, P.metalLight);
  fill(ctx, 4, 26, 12, 4, "#2b1520");
  hline(ctx, 4, 26, 12, P.velvetDark);
  fill(ctx, 1, 32, 18, 2, P.velvetDark);
};

/** Housekeeping cart with linen and a bin, 30×24. */
const housekeepingCart: Draw = (ctx) => {
  fill(ctx, 1, 4, 28, 16, P.metalDark);
  fill(ctx, 2, 4, 26, 2, P.metalLight);
  // Shelves of linen
  for (const y of [6, 12]) {
    fill(ctx, 3, y, 10, 5, "#ffffff");
    hline(ctx, 3, y + 2, 10, "#cfe0f4");
    hline(ctx, 3, y + 4, 10, "#d9d2c3");
  }
  // Bin bag
  fill(ctx, 15, 6, 12, 12, "#3b3448");
  hline(ctx, 15, 6, 12, "#5a5068");
  dot(ctx, 20, 7, "#7a6f8a");
  // Handle and wheels
  vline(ctx, 28, 0, 6, P.metal);
  hline(ctx, 26, 0, 4, P.metal);
  for (const x of [3, 25]) {
    fill(ctx, x, 20, 3, 3, "#2b2b33");
    dot(ctx, x + 1, 21, P.metal);
  }
};

/** Golden chandelier hanging over the hall, 28×22. */
const chandelier: Draw = (ctx) => {
  vline(ctx, 14, 0, 6, P.goldDark);
  fill(ctx, 11, 6, 7, 4, P.gold);
  hline(ctx, 11, 6, 7, P.goldLight);
  stroke(ctx, 3, 12, 11, 9, 1, P.gold);
  stroke(ctx, 25, 12, 17, 9, 1, P.gold);
  hline(ctx, 3, 12, 23, P.goldDark);
  for (const x of [3, 9, 14, 19, 25]) {
    fill(ctx, x - 1, 13, 3, 2, P.goldDark);
    fill(ctx, x, 15, 1, 3, P.cream);
    dot(ctx, x, 14, P.yellow);
    dot(ctx, x, 18, "#ffe9a8");
  }
  for (const x of [6, 12, 17, 22]) dot(ctx, x, 20, P.glassLight);
};

/** Small stone fountain, 32×28. */
const fountain: Draw = (ctx) => {
  ellipse(ctx, 16, 22, 15, 5, P.stoneDark);
  ellipse(ctx, 16, 21, 14, 4, P.marbleShade);
  ellipse(ctx, 16, 20, 12, 3, P.glassDark);
  ellipse(ctx, 16, 20, 10, 2, P.glass);
  fill(ctx, 14, 8, 4, 12, P.marbleShade);
  vline(ctx, 14, 8, 12, P.marbleLight);
  ellipse(ctx, 16, 8, 6, 2, P.marbleA);
  // Water jets
  for (const [x, y] of [
    [12, 5],
    [20, 5],
    [16, 2],
    [10, 9],
    [22, 9],
  ] as const) {
    dot(ctx, x, y, P.glassLight);
    dot(ctx, x, y + 1, P.glass);
  }
  dot(ctx, 9, 19, P.glassLight);
  dot(ctx, 23, 21, P.glassLight);
};

/** Baby grand piano, 36×28. */
const piano: Draw = (ctx) => {
  fill(ctx, 2, 4, 32, 16, "#16121a");
  ellipse(ctx, 26, 12, 9, 8, "#16121a");
  fill(ctx, 3, 5, 30, 2, "#3a3346");
  // Lid open
  stroke(ctx, 6, 4, 26, 0, 1, "#2b2532");
  // Keyboard
  fill(ctx, 2, 16, 20, 4, P.cream);
  for (let x = 3; x < 22; x += 2) vline(ctx, x, 16, 2, "#16121a");
  // Legs and bench
  vline(ctx, 4, 20, 6, "#16121a");
  vline(ctx, 30, 20, 6, "#16121a");
  fill(ctx, 6, 24, 12, 3, P.velvetDark);
  hline(ctx, 6, 24, 12, P.velvet);
  dot(ctx, 7, 27, "#16121a");
  dot(ctx, 16, 27, "#16121a");
};

/** Dining table set for two, 24×20. */
const diningTable: Draw = (ctx) => {
  ellipse(ctx, 12, 8, 11, 6, P.cream);
  ellipse(ctx, 12, 9, 11, 6, P.creamDark);
  ellipse(ctx, 12, 8, 10, 5, P.paper);
  fill(ctx, 10, 13, 4, 6, P.woodDark);
  hline(ctx, 7, 19, 10, P.woodDeep);
  // Two plates and a candle
  ellipse(ctx, 6, 8, 3, 2, "#ffffff");
  ellipse(ctx, 18, 8, 3, 2, "#ffffff");
  vline(ctx, 12, 4, 3, P.cream);
  dot(ctx, 12, 3, P.yellow);
};

/** Upholstered dining chair, 12×20. */
const diningChair: Draw = (ctx) => {
  fill(ctx, 1, 0, 10, 10, P.woodDark);
  fill(ctx, 2, 1, 8, 8, P.velvet);
  hline(ctx, 2, 1, 8, P.velvetLight);
  fill(ctx, 0, 10, 12, 4, P.velvet);
  hline(ctx, 0, 10, 12, P.velvetLight);
  vline(ctx, 1, 14, 6, P.woodDark);
  vline(ctx, 10, 14, 6, P.woodDark);
};

/** Kitchen shelf with plates and pots, 30×30. */
const kitchenShelf: Draw = (ctx) => {
  fill(ctx, 0, 0, 30, 30, STEEL_DARK);
  for (const y of [1, 10, 19]) {
    fill(ctx, 1, y, 28, 8, "#d7dde2");
    hline(ctx, 1, y + 7, 28, STEEL);
  }
  for (let x = 3; x < 27; x += 3) fill(ctx, x, 3, 2, 5, "#ffffff");
  ellipse(ctx, 8, 15, 4, 2, P.potDark);
  ellipse(ctx, 20, 15, 5, 2, P.metal);
  fill(ctx, 4, 21, 6, 5, P.leafLight);
  fill(ctx, 13, 22, 5, 4, P.yellow);
  fill(ctx, 21, 21, 6, 5, P.red);
};

/** Restaurant sign above the exit door, 32×10. */
const restaurantSign: Draw = (ctx) => {
  bevel(ctx, 0, 0, 32, 10, P.velvetDark, P.velvet, "#3a1020");
  glyphText(ctx, "SORTIE", 4, 2, P.goldLight);
};

/** Status icons of the door plaques (7×7), drawn in a small key. */
export const PLAQUE_ICONS: Record<string, Draw> = {
  VACANT: (ctx) => {
    stroke(ctx, 1, 4, 3, 6, 1, "#2f7d3a");
    stroke(ctx, 3, 6, 6, 1, 1, "#2f7d3a");
  },
  RESERVED: (ctx) => {
    fill(ctx, 1, 0, 5, 7, P.gold);
    fill(ctx, 3, 5, 1, 2, "#7a5a1f");
    dot(ctx, 1, 0, P.goldLight);
  },
  OCCUPIED: (ctx) => {
    ellipse(ctx, 3, 2, 1, 1, P.red);
    fill(ctx, 1, 4, 5, 3, P.red);
  },
  DIRTY: (ctx) => {
    stroke(ctx, 1, 0, 4, 4, 1, P.woodDark);
    fill(ctx, 3, 4, 4, 3, "#b07a2e");
    dot(ctx, 4, 5, "#e0b060");
  },
  CLEANING: (ctx) => {
    ellipse(ctx, 3, 3, 2, 2, "#4f7fc4");
    dot(ctx, 3, 3, "#dff4f5");
    stroke(ctx, 5, 5, 6, 6, 1, "#2f4c7a");
  },
  OUT_OF_ORDER: (ctx) => {
    stroke(ctx, 1, 6, 5, 2, 1, P.metalDark);
    fill(ctx, 4, 0, 3, 3, P.metal);
    dot(ctx, 5, 1, P.metalDark);
  },
  INSPECT: (ctx) => {
    ellipse(ctx, 3, 3, 2, 2, P.ink);
    dot(ctx, 3, 3, P.glassLight);
    stroke(ctx, 5, 5, 6, 6, 1, P.ink);
  },
};

export const EXTENSION_PROP_ART = {
  wardrobe,
  stove,
  "pass-counter": passCounter,
  vending,
  "housekeeping-cart": housekeepingCart,
  chandelier,
  fountain,
  piano,
  "dining-table": diningTable,
  "dining-chair": diningChair,
  "kitchen-shelf": kitchenShelf,
  "restaurant-sign": restaurantSign,
} satisfies Record<string, Draw>;
