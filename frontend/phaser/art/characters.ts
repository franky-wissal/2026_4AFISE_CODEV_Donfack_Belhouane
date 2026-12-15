import type { CharacterLook } from "../world/hotelMap";
import { P } from "./palette";
import { addOutline, fill, shade, type Ctx } from "./pixel";

/**
 * Character sprite sheets drawn pixel by pixel.
 * Sheet layout: 3 columns (idle, step A, step B) × 3 rows (down, up, left).
 * "Right" is the left row mirrored by Phaser (flipX).
 */
export const CHAR_W = 16;
export const CHAR_H = 26;
export const CHAR_COLS = 3;
export const CHAR_ROWS = 3;
export const CHAR_DIRS = ["down", "up", "left"] as const;
export type CharDir = (typeof CHAR_DIRS)[number];

interface Look {
  skin: string;
  hair: string;
  hairStyle: "short" | "bun" | "long" | "cap";
  top: string;
  accent: string;
  bottom: string;
  shoes: string;
  outfit: "suit" | "dress" | "bellhop" | "casual";
}

export const LOOKS: Record<CharacterLook, Look> = {
  manager: {
    skin: "#f0c6a0",
    hair: "#4a2c1a",
    hairStyle: "short",
    top: "#26365a",
    accent: P.gold,
    bottom: "#1d2840",
    shoes: "#2a1a12",
    outfit: "suit",
  },
  receptionist: {
    skin: "#e8b48a",
    hair: "#2b1a14",
    hairStyle: "bun",
    top: P.velvet,
    accent: P.goldLight,
    bottom: "#3b1a24",
    shoes: "#24141a",
    outfit: "dress",
  },
  bellhop: {
    skin: "#a86b47",
    hair: "#1a1210",
    hairStyle: "cap",
    top: "#a3262f",
    accent: "#e3c06a",
    bottom: "#2a2230",
    shoes: "#17121a",
    outfit: "bellhop",
  },
  "guest-a": {
    skin: "#f2d0b0",
    hair: "#c58b3c",
    hairStyle: "long",
    top: "#3f7d6e",
    accent: P.cream,
    bottom: "#cbbd9f",
    shoes: "#6b3f2a",
    outfit: "casual",
  },
  "guest-b": {
    skin: "#6e4530",
    hair: "#151010",
    hairStyle: "short",
    top: "#d4883a",
    accent: "#f6e2b8",
    bottom: "#2f3d5a",
    shoes: "#2a1d16",
    outfit: "casual",
  },
  // M3.2
  director: {
    skin: "#e9b996",
    hair: "#5a2e1a",
    hairStyle: "long",
    top: "#26365a",
    accent: P.gold,
    bottom: "#1d2840",
    shoes: "#2a1a12",
    outfit: "dress",
  },
  "guest-c": {
    skin: "#f0c6a0",
    hair: "#8a8a8a",
    hairStyle: "short",
    top: "#4a4a58",
    accent: "#d8d8e0",
    bottom: "#2a2a34",
    shoes: "#1a1416",
    outfit: "suit",
  },
  "guest-d": {
    skin: "#c98e66",
    hair: "#2b1a14",
    hairStyle: "bun",
    top: "#8e4a8a",
    accent: P.cream,
    bottom: "#3a2a44",
    shoes: "#24141a",
    outfit: "dress",
  },
  "guest-e": {
    skin: "#8a5a3c",
    hair: "#1a1210",
    hairStyle: "cap",
    top: "#3a7ab0",
    accent: "#f1cf5a",
    bottom: "#5a5040",
    shoes: "#2a1d16",
    outfit: "casual",
  },
  "guest-f": {
    skin: "#f2d0b0",
    hair: "#d8b060",
    hairStyle: "bun",
    top: "#c9504a",
    accent: P.cream,
    bottom: "#cbbd9f",
    shoes: "#6b3f2a",
    outfit: "casual",
  },
  // M3.6: staff uniforms.
  "staff-recep-b": {
    skin: "#c98e64",
    hair: "#5a3a22",
    hairStyle: "short",
    top: P.velvet,
    accent: P.goldLight,
    bottom: "#3b1a24",
    shoes: "#24141a",
    outfit: "suit",
  },
  housekeeper: {
    skin: "#f0c6a0",
    hair: "#7a4a2a",
    hairStyle: "bun",
    top: "#3e6f68",
    accent: "#f3ead7",
    bottom: "#2e5752",
    shoes: "#1f1a1a",
    outfit: "dress",
  },
  "housekeeper-b": {
    skin: "#8d5a3b",
    hair: "#1a1210",
    hairStyle: "long",
    top: "#3e6f68",
    accent: "#f3ead7",
    bottom: "#2e5752",
    shoes: "#1f1a1a",
    outfit: "dress",
  },
  "bellhop-b": {
    skin: "#f2d0b0",
    hair: "#3a2414",
    hairStyle: "cap",
    top: "#a3262f",
    accent: "#e3c06a",
    bottom: "#2a2230",
    shoes: "#17121a",
    outfit: "bellhop",
  },
  waiter: {
    skin: "#e8b48a",
    hair: "#1d1410",
    hairStyle: "short",
    top: "#f3ead7",
    accent: "#1b1422",
    bottom: "#1b1422",
    shoes: "#120e10",
    outfit: "suit",
  },
  cook: {
    skin: "#d9a074",
    hair: "#f3f3f3",
    hairStyle: "cap",
    top: "#ffffff",
    accent: "#c43c3c",
    bottom: "#3a3346",
    shoes: "#1f1a1a",
    outfit: "casual",
  },
  maintenance: {
    skin: "#b07a52",
    hair: "#2a1a10",
    hairStyle: "short",
    top: "#4569a0",
    accent: "#d6ab52",
    bottom: "#2a3550",
    shoes: "#2a1a12",
    outfit: "casual",
  },
};

const EYE = "#2a1d2e";

/** Draws one 16×26 frame at (ox, oy). The figure starts 1px down for the outline. */
function drawFrame(ctx: Ctx, ox: number, oy: number, look: Look, dir: CharDir, frame: number) {
  const r = (x: number, y: number, w: number, h: number, c: string) =>
    fill(ctx, ox + x, oy + y + 1, w, h, c);

  const skinDark = shade(look.skin, -0.18);
  const topDark = shade(look.top, -0.25);
  const topLight = shade(look.top, 0.18);
  const bottomDark = shade(look.bottom, -0.25);
  const hairLight = shade(look.hair, 0.22);
  const bob = frame === 0 ? 0 : 1;
  const stepA = frame === 1;
  const stepB = frame === 2;

  /* ---- legs and shoes (drawn first, body overlaps them) ---- */
  const skirt = look.outfit === "dress";
  if (dir === "left") {
    const legColor = skirt ? skinDark : look.bottom;
    if (stepA) {
      r(4, 19, 3, 4, legColor);
      r(3, 23, 4, 1, look.shoes);
      r(8, 19, 3, 3, skirt ? skinDark : bottomDark);
      r(9, 22, 3, 1, look.shoes);
    } else if (stepB) {
      r(8, 19, 3, 4, legColor);
      r(7, 23, 4, 1, look.shoes);
      r(4, 19, 3, 3, skirt ? skinDark : bottomDark);
      r(4, 22, 3, 1, look.shoes);
    } else {
      r(6, 19, 4, 4, legColor);
      r(5, 23, 5, 1, look.shoes);
    }
  } else {
    const legColor = skirt ? skinDark : look.bottom;
    const leftShort = stepA;
    const rightShort = stepB;
    r(5, 19, 3, leftShort ? 3 : 4, legColor);
    r(5, leftShort ? 22 : 23, 3, 1, look.shoes);
    r(8, 19, 3, rightShort ? 3 : 4, skirt ? skinDark : shade(legColor, -0.08));
    r(8, rightShort ? 22 : 23, 3, 1, look.shoes);
  }

  const by = bob; // upper-body vertical offset

  /* ---- torso ---- */
  if (dir === "left") {
    r(5, 12 + by, 6, 6, look.top);
    r(10, 12 + by, 1, 6, topDark);
    r(5, 12 + by, 1, 1, topLight);
    if (skirt) {
      r(4, 17 + by, 8, 3, look.bottom);
      r(10, 17 + by, 2, 3, bottomDark);
    } else {
      r(5, 18 + by, 6, 1, bottomDark);
    }
    if (look.outfit === "suit") r(5, 13 + by, 1, 3, look.accent);
    if (look.outfit === "bellhop") r(5, 14 + by, 1, 1, look.accent);
    // Visible arm swings forward / backward.
    const armX = stepA ? 5 : stepB ? 9 : 7;
    r(armX, 12 + by, 2, 5, topDark);
    r(armX, 17 + by, 2, 1, look.skin);
  } else {
    r(4, 12 + by, 8, 6, look.top);
    r(11, 12 + by, 1, 6, topDark);
    r(4, 12 + by, 1, 1, topLight);
    if (skirt) {
      r(4, 17 + by, 8, 3, look.bottom);
      r(10, 17 + by, 2, 3, bottomDark);
    } else {
      r(4, 18 + by, 8, 1, bottomDark);
    }
    if (dir === "down") {
      if (look.outfit === "suit") {
        r(7, 12 + by, 2, 1, P.cream);
        r(7, 13 + by, 2, 3, look.accent);
        r(6, 12 + by, 1, 4, topDark);
        r(9, 12 + by, 1, 4, topDark);
      } else if (look.outfit === "dress") {
        r(6, 12 + by, 4, 1, look.accent);
        r(7, 14 + by, 1, 1, look.accent);
        r(7, 16 + by, 1, 1, look.accent);
      } else if (look.outfit === "bellhop") {
        r(6, 13 + by, 1, 1, look.accent);
        r(9, 13 + by, 1, 1, look.accent);
        r(6, 15 + by, 1, 1, look.accent);
        r(9, 15 + by, 1, 1, look.accent);
        r(4, 12 + by, 8, 1, look.accent);
      } else {
        r(4, 15 + by, 8, 1, look.accent);
        r(7, 12 + by, 2, 1, skinDark);
      }
    } else if (look.outfit === "bellhop") {
      r(4, 12 + by, 8, 1, look.accent);
    }
    // Arms swing alternately.
    const leftArm = stepA ? 4 : 5;
    const rightArm = stepB ? 4 : 5;
    r(3, 12 + by, 1, leftArm, look.top);
    r(3, 12 + by + leftArm, 1, 1, look.skin);
    r(12, 12 + by, 1, rightArm, topDark);
    r(12, 12 + by + rightArm, 1, 1, look.skin);
  }

  /* ---- head ---- */
  const hy = by;
  if (dir === "left") {
    r(4, 4 + hy, 7, 7, look.skin);
    r(3, 8 + hy, 1, 1, look.skin); // nose
    r(5, 7 + hy, 1, 2, EYE);
    r(7, 11 + hy, 2, 1, skinDark);
    // hair: top, back of the head and fringe
    r(4, 2 + hy, 7, 3, look.hair);
    r(5, 1 + hy, 5, 1, look.hair);
    r(8, 4 + hy, 3, look.hairStyle === "long" ? 9 : 5, look.hair);
    r(4, 4 + hy, 2, 1, look.hair);
    r(5, 2 + hy, 3, 1, hairLight);
    if (look.hairStyle === "bun") r(10, 1 + hy, 3, 3, look.hair);
  } else {
    r(4, 3 + hy, 8, 8, look.skin);
    r(4, 10 + hy, 8, 1, skinDark);
    r(7, 11 + hy, 2, 1, skinDark);
    if (dir === "down") {
      r(6, 7 + hy, 1, 2, EYE);
      r(9, 7 + hy, 1, 2, EYE);
      r(5, 9 + hy, 1, 1, shade(look.skin, -0.08));
      r(10, 9 + hy, 1, 1, shade(look.skin, -0.08));
      r(4, 2 + hy, 8, 3, look.hair);
      r(5, 1 + hy, 6, 1, look.hair);
      r(4, 5 + hy, 1, 2, look.hair);
      r(11, 5 + hy, 1, 2, look.hair);
      r(5, 2 + hy, 3, 1, hairLight);
      if (look.hairStyle === "long") {
        r(3, 5 + hy, 1, 8, look.hair);
        r(12, 5 + hy, 1, 8, look.hair);
      }
    } else {
      r(4, 2 + hy, 8, look.hairStyle === "long" ? 11 : 8, look.hair);
      r(5, 1 + hy, 6, 1, look.hair);
      r(5, 3 + hy, 4, 1, hairLight);
    }
    if (look.hairStyle === "bun") r(6, 0 + hy, 4, 2, look.hair);
  }
  if (look.hairStyle === "cap") {
    r(5, 0 + hy, 6, 3, look.top);
    r(5, 2 + hy, 6, 1, look.accent);
  }
}

/** Fills a CHAR_COLS×CHAR_ROWS sheet for one look, then outlines it. */
export function drawCharacterSheet(ctx: Ctx, look: CharacterLook): void {
  const def = LOOKS[look];
  CHAR_DIRS.forEach((dir, row) => {
    for (let col = 0; col < CHAR_COLS; col++) {
      drawFrame(ctx, col * CHAR_W, row * CHAR_H, def, dir, col);
    }
  });
  addOutline(ctx, CHAR_W * CHAR_COLS, CHAR_H * CHAR_ROWS, P.outline);
}

export function frameIndex(dir: CharDir, col: number): number {
  return CHAR_DIRS.indexOf(dir) * CHAR_COLS + col;
}
