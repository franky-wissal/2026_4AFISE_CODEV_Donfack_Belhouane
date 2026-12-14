import {
  decals,
  MAP_HEIGHT,
  MAP_LEFT,
  MAP_MAX_COL,
  MAP_MIN_COL,
  MAP_ROWS,
  MAP_WIDTH,
  props,
  propSolid,
  TILE,
  tileAt,
  wallStyleAt,
  type Decal,
  type TileKind,
} from "../world/hotelMap";
import { P } from "./palette";
import { dot, ellipse, fill, glyphText, hline, seeded, shade, vline, type Ctx } from "./pixel";

/**
 * Paints the whole static hotel (floors, walls, rugs, contact shadows) into a
 * single canvas. Characters and furniture are separate, depth-sorted sprites.
 */
export const BACKGROUND_SIZE = { w: MAP_WIDTH, h: MAP_HEIGHT };

const isFloor = (k: TileKind) =>
  k === "marble" ||
  k === "wood" ||
  k === "doorway" ||
  k === "carpet" ||
  k === "corridor" ||
  k === "tile" ||
  k === "concrete";
const isWallLike = (k: TileKind) =>
  k === "cap" || k === "window" || k === "entrance" || k === "void";

function marble(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE;
  const y = ty * TILE;
  const rnd = seeded(tx * 73 + ty * 911);
  const base = (tx + ty) % 2 === 0 ? P.marbleA : P.marbleB;
  fill(ctx, x, y, TILE, TILE, base);
  // Veins
  let vx = x + Math.floor(rnd() * TILE);
  for (let vy = y + 1; vy < y + TILE - 1; vy++) {
    if (rnd() > 0.55) vx += rnd() > 0.5 ? 1 : -1;
    if (vx > x && vx < x + TILE - 1 && rnd() > 0.25) dot(ctx, vx, vy, P.marbleVein);
  }
  for (let i = 0; i < 5; i++) {
    dot(ctx, x + 1 + Math.floor(rnd() * 14), y + 1 + Math.floor(rnd() * 14), shade(base, -0.04));
  }
  hline(ctx, x, y, TILE, P.marbleLight);
  vline(ctx, x, y, TILE, shade(base, 0.25));
  hline(ctx, x, y + TILE - 1, TILE, P.marbleShade);
  vline(ctx, x + TILE - 1, y, TILE, P.marbleShade);
}

function brassInlays(ctx: Ctx) {
  for (let ty = 0; ty < MAP_ROWS; ty++) {
    for (let tx = MAP_MIN_COL; tx < MAP_MAX_COL; tx++) {
      if ((tx + ty) % 2 !== 0) continue;
      const here = tileAt(tx, ty);
      if (here !== "marble" || tileAt(tx - 1, ty - 1) !== "marble") continue;
      const x = tx * TILE;
      const y = ty * TILE;
      dot(ctx, x, y - 1, P.goldDark);
      dot(ctx, x - 1, y, P.goldDark);
      dot(ctx, x, y, P.goldLight);
      dot(ctx, x + 1, y, P.gold);
      dot(ctx, x, y + 1, P.gold);
    }
  }
}

function wood(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE;
  const y = ty * TILE;
  // Parquet computed in world coordinates so planks run across tiles:
  // 5 px rows, 32 px planks staggered per row, soft seams and a little grain.
  const PLANK = 32;
  const ROW = 5;
  const tones = [P.woodLight, shade(P.woodLight, -0.05), shade(P.woodLight, -0.1)];
  const seam = shade(P.woodLight, -0.22);
  for (let wy = y; wy < y + TILE; wy++) {
    const row = Math.floor(wy / ROW);
    const inRow = wy % ROW;
    const offset = (row * 13) % PLANK;
    for (let wx = x; wx < x + TILE; wx++) {
      const along = wx + offset;
      const plank = Math.floor(along / PLANK);
      const rnd = seeded(row * 977 + plank * 131);
      let color = tones[Math.floor(rnd() * tones.length)] ?? P.woodLight;
      if (inRow === ROW - 1 || along % PLANK === 0) color = seam;
      else if (inRow === 0) color = shade(color, 0.06);
      else if ((along * 7 + row * 3) % 23 === 0) color = shade(color, -0.08);
      dot(ctx, wx, wy, color);
    }
  }
}

/** West-wing wall faces (M3.2): bedroom paper, bathroom tiles, service paint. */
function wingFace(
  ctx: Ctx,
  tx: number,
  ty: number,
  part: 0 | 1,
  style: "room" | "bath" | "service",
) {
  const x = tx * TILE;
  const y = ty * TILE;
  for (let ly = 0; ly < TILE; ly++) {
    const fy = part * TILE + ly;
    const yy = y + ly;
    if (fy <= 1) {
      hline(ctx, x, yy, TILE, fy === 0 ? P.wood : P.woodDark);
    } else if (style === "bath") {
      // White wall tiles with a blue frieze.
      const base = fy >= 14 && fy <= 15 ? P.blueLight : "#e8f0f1";
      hline(ctx, x, yy, TILE, base);
      if ((fy - 2) % 6 === 0) hline(ctx, x, yy, TILE, "#c9d6d9");
      for (let lx = 0; lx < TILE; lx++) {
        if ((x + lx + (Math.floor((fy - 2) / 6) % 2) * 3) % 6 === 0)
          dot(ctx, x + lx, yy, "#c9d6d9");
      }
    } else if (style === "service") {
      hline(ctx, x, yy, TILE, fy < 22 ? "#b9b3a6" : "#8f897c");
      if (fy === 22) hline(ctx, x, yy, TILE, "#6f6a60");
    } else if (fy <= 20) {
      // Bedroom: soft cream paper with a thin gold pinstripe.
      for (let lx = 0; lx < TILE; lx++) {
        dot(ctx, x + lx, yy, (x + lx) % 8 === 0 ? P.creamDark : "#efe2c6");
      }
    } else if (fy <= 22) {
      hline(ctx, x, yy, TILE, fy === 21 ? P.goldDark : P.goldLight);
    } else if (fy <= 29) {
      hline(ctx, x, yy, TILE, P.blueDark);
      if (fy === 23) hline(ctx, x, yy, TILE, P.blue);
    } else {
      hline(ctx, x, yy, TILE, P.woodDeep);
    }
  }
  if (tileAt(tx + 1, ty) === "doorway") {
    fill(ctx, x + TILE - 3, y, 3, TILE, P.woodDark);
    vline(ctx, x + TILE - 3, y, TILE, P.woodLight);
  }
  if (tileAt(tx - 1, ty) === "doorway") {
    fill(ctx, x, y, 3, TILE, P.woodDark);
    vline(ctx, x + 2, y, TILE, P.woodLight);
  }
  if (isWallLike(tileAt(tx - 1, ty))) fill(ctx, x, y, 2, TILE, "rgba(20,10,30,0.28)");
  if (isWallLike(tileAt(tx + 1, ty))) fill(ctx, x + TILE - 2, y, 2, TILE, "rgba(20,10,30,0.28)");
}

/** Wall face slice. `part` 0 = upper 16 px, 1 = lower 16 px of a 32 px face. */
function face(ctx: Ctx, tx: number, ty: number, part: 0 | 1) {
  const style = wallStyleAt(tx, ty);
  if (style === "room" || style === "bath" || style === "service") {
    wingFace(ctx, tx, ty, part, style);
    return;
  }
  const x = tx * TILE;
  const y = ty * TILE;
  const office = style === "office";
  for (let ly = 0; ly < TILE; ly++) {
    const fy = part * TILE + ly; // 0..31 within the face
    const yy = y + ly;
    if (fy <= 1) {
      hline(
        ctx,
        x,
        yy,
        TILE,
        office ? (fy === 0 ? P.wood : P.woodDark) : fy === 0 ? P.goldLight : P.goldDark,
      );
    } else if (fy <= 3) {
      hline(ctx, x, yy, TILE, office ? shade(P.officePaper, -0.1) : P.wallpaperDark);
    } else if (fy <= 20) {
      if (office) {
        for (let lx = 0; lx < TILE; lx++) {
          dot(ctx, x + lx, yy, (x + lx) % 6 < 3 ? P.officePaper : P.officeStripe);
        }
      } else {
        hline(ctx, x, yy, TILE, P.wallpaper);
        // Damask diamonds every 8 px
        const my = (fy - 4) % 8;
        for (let lx = 0; lx < TILE; lx++) {
          const mx = (x + lx + (Math.floor((fy - 4) / 8) % 2) * 4) % 8;
          const d = Math.abs(mx - 4) + Math.abs(my - 4);
          if (d === 2) dot(ctx, x + lx, yy, P.wallpaperLight);
          else if (d === 0) dot(ctx, x + lx, yy, P.gold);
        }
      }
    } else if (fy === 21) {
      hline(ctx, x, yy, TILE, office ? P.woodDark : P.goldDark);
    } else if (fy === 22) {
      hline(ctx, x, yy, TILE, office ? P.wood : P.goldLight);
    } else if (fy <= 29) {
      hline(ctx, x, yy, TILE, P.wood);
      const py = fy - 23; // 0..6
      for (let lx = 0; lx < TILE; lx++) {
        const px = (x + lx) % 16;
        if (py === 0 || py === 6 || px === 1 || px === 14) {
          if (px >= 1 && px <= 14)
            dot(ctx, x + lx, yy, py === 6 || px === 14 ? P.woodLight : P.woodDark);
        }
      }
    } else {
      hline(ctx, x, yy, TILE, P.woodDeep);
    }
  }
  // Door frames next to the office doorway
  if (tileAt(tx + 1, ty) === "doorway") {
    fill(ctx, x + TILE - 3, y, 3, TILE, P.woodDark);
    vline(ctx, x + TILE - 3, y, TILE, P.woodLight);
  }
  if (tileAt(tx - 1, ty) === "doorway") {
    fill(ctx, x, y, 3, TILE, P.woodDark);
    vline(ctx, x + 2, y, TILE, P.woodLight);
  }
  // Corner shading where the face meets a side wall
  if (isWallLike(tileAt(tx - 1, ty))) fill(ctx, x, y, 2, TILE, "rgba(20,10,30,0.28)");
  if (isWallLike(tileAt(tx + 1, ty))) fill(ctx, x + TILE - 2, y, 2, TILE, "rgba(20,10,30,0.28)");
}

function cap(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE;
  const y = ty * TILE;
  fill(ctx, x, y, TILE, TILE, P.wallTop);
  const rnd = seeded(tx * 17 + ty * 131);
  for (let i = 0; i < 4; i++) {
    dot(ctx, x + Math.floor(rnd() * TILE), y + Math.floor(rnd() * TILE), shade(P.wallTop, 0.06));
  }
  const open = (k: TileKind) => isFloor(k) || k === "face" || k === "street";
  if (open(tileAt(tx, ty + 1))) {
    hline(ctx, x, y + TILE - 2, TILE, P.wallRim);
    hline(ctx, x, y + TILE - 1, TILE, P.wallRimDark);
  }
  if (open(tileAt(tx, ty - 1))) hline(ctx, x, y, TILE, P.wallRim);
  if (open(tileAt(tx - 1, ty))) vline(ctx, x, y, TILE, P.wallRim);
  if (open(tileAt(tx + 1, ty))) vline(ctx, x + TILE - 1, y, TILE, P.wallRim);
}

function windowCap(ctx: Ctx, tx: number, ty: number) {
  cap(ctx, tx, ty);
  const x = tx * TILE;
  const y = ty * TILE;
  fill(ctx, x, y + 4, TILE, 8, P.glassDark);
  fill(ctx, x, y + 5, TILE, 6, P.glass);
  for (let i = 0; i < 4; i++)
    dot(ctx, x + ((tx * 5 + i * 4) % TILE), y + 6 + (i % 3), P.glassLight);
  hline(ctx, x, y + 4, TILE, P.gold);
  hline(ctx, x, y + 11, TILE, P.goldDark);
  if (tileAt(tx - 1, ty) !== "window") vline(ctx, x, y + 4, 8, P.gold);
  vline(ctx, x + TILE - 1, y + 4, 8, P.goldDark);
}

function entranceCap(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE;
  const y = ty * TILE;
  fill(ctx, x, y, TILE, TILE, P.goldDark);
  hline(ctx, x, y, TILE, P.goldLight);
  fill(ctx, x, y + 3, TILE, 10, P.glass);
  fill(ctx, x, y + 3, TILE, 2, P.glassLight);
  const leftDoor = tileAt(tx + 1, ty) === "entrance";
  if (leftDoor) {
    vline(ctx, x + TILE - 1, y + 2, 12, P.goldDark);
    vline(ctx, x + TILE - 3, y + 5, 6, P.goldLight);
  } else {
    vline(ctx, x, y + 2, 12, P.goldDark);
    vline(ctx, x + 2, y + 5, 6, P.goldLight);
  }
  hline(ctx, x, y + 13, TILE, P.goldDark);
  hline(ctx, x, y + 15, TILE, P.woodDeep);
}

function street(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE;
  const y = ty * TILE;
  fill(ctx, x, y, TILE, TILE, (tx + ty) % 2 ? P.stone : shade(P.stone, -0.04));
  hline(ctx, x, y, TILE, P.stoneLight);
  vline(ctx, x, y, TILE, P.stoneLight);
  hline(ctx, x, y + TILE - 1, TILE, P.stoneDark);
  vline(ctx, x + TILE - 1, y, TILE, P.stoneDark);
}

function doorway(ctx: Ctx, tx: number, ty: number) {
  wood(ctx, tx, ty);
  const x = tx * TILE;
  const y = ty * TILE;
  if (!isFloor(tileAt(tx - 1, ty))) fill(ctx, x, y, 3, TILE, "rgba(20,10,30,0.35)");
  if (!isFloor(tileAt(tx + 1, ty))) fill(ctx, x + TILE - 3, y, 3, TILE, "rgba(20,10,30,0.35)");
}

/* ------------------------------------------------------- west wing floors */

/** Guest-room carpet: warm beige with a small woven pattern. */
function carpetFloor(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE;
  const y = ty * TILE;
  fill(ctx, x, y, TILE, TILE, "#c9b28c");
  for (let ly = 0; ly < TILE; ly += 4) {
    for (let lx = (ly / 4) % 2 ? 2 : 0; lx < TILE; lx += 4) dot(ctx, x + lx, y + ly, "#bba37c");
  }
  const rnd = seeded(tx * 31 + ty * 557);
  for (let i = 0; i < 3; i++) {
    dot(ctx, x + Math.floor(rnd() * TILE), y + Math.floor(rnd() * TILE), "#d6c19c");
  }
}

/** Corridor carpet: hotel red with gold borders along the walls. */
function corridorFloor(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE;
  const y = ty * TILE;
  fill(ctx, x, y, TILE, TILE, P.carpet);
  const up = isFloor(tileAt(tx, ty - 1));
  const down = isFloor(tileAt(tx, ty + 1));
  if (!up) {
    hline(ctx, x, y + 2, TILE, P.gold);
    hline(ctx, x, y + 3, TILE, P.carpetDark);
  }
  if (!down) {
    hline(ctx, x, y + TILE - 4, TILE, P.carpetDark);
    hline(ctx, x, y + TILE - 3, TILE, P.gold);
  }
  if (up && !down) return;
  // Diamond motif every other tile.
  if (tx % 2 === 0 && !up) {
    const cx = x + 8;
    const cy = y + 12;
    for (let d = 0; d < 3; d++) {
      hline(ctx, cx - d, cy - 2 + d, d * 2 + 1, P.carpetLight);
      hline(ctx, cx - d, cy + 4 - d, d * 2 + 1, P.carpetLight);
    }
  }
}

/** Bathroom and public-toilet floor: small white and blue tiles. */
function tileFloor(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE;
  const y = ty * TILE;
  for (let ly = 0; ly < TILE; ly += 8) {
    for (let lx = 0; lx < TILE; lx += 8) {
      const blue = ((x + lx) / 8 + (y + ly) / 8) % 2 === 0;
      fill(ctx, x + lx, y + ly, 8, 8, blue ? "#bcd3da" : "#eef3f3");
      hline(ctx, x + lx, y + ly, 8, "#ffffff");
      vline(ctx, x + lx + 7, y + ly, 8, "#a9bcc2");
      hline(ctx, x + lx, y + ly + 7, 8, "#a9bcc2");
    }
  }
}

/** Service rooms and works: grey concrete. */
function concreteFloor(ctx: Ctx, tx: number, ty: number) {
  const x = tx * TILE;
  const y = ty * TILE;
  fill(ctx, x, y, TILE, TILE, "#8d8a84");
  const rnd = seeded(tx * 101 + ty * 37);
  for (let i = 0; i < 7; i++) {
    dot(
      ctx,
      x + Math.floor(rnd() * TILE),
      y + Math.floor(rnd() * TILE),
      i % 2 ? "#7c7972" : "#a19e97",
    );
  }
  if (ty % 3 === 0) hline(ctx, x, y, TILE, "#7a776f");
}

/* ---------------------------------------------------------------- rugs */

function drawDecal(ctx: Ctx, decal: Decal) {
  const { x, y, w, h } = decal.rect;
  switch (decal.kind) {
    case "runner": {
      fill(ctx, x, y, w, h, P.carpet);
      fill(ctx, x, y, 2, h, P.carpetDark);
      fill(ctx, x + w - 2, y, 2, h, P.carpetDark);
      vline(ctx, x + 3, y, h, P.gold);
      vline(ctx, x + w - 4, y, h, P.gold);
      for (let py = y + 8; py < y + h; py += 16) {
        const cx = x + w / 2;
        for (let d = 0; d < 4; d++) {
          hline(ctx, cx - d - 1, py - 3 + d, (d + 1) * 2, P.carpetLight);
          hline(ctx, cx - d - 1, py + 3 - d, (d + 1) * 2, P.carpetLight);
        }
        dot(ctx, cx, py, P.goldLight);
      }
      break;
    }
    case "medallion-rug": {
      fill(ctx, x, y, w, h, P.carpetDark);
      fill(ctx, x + 2, y + 2, w - 4, h - 4, P.carpet);
      const border = (inset: number, color: string) => {
        hline(ctx, x + inset, y + inset, w - inset * 2, color);
        hline(ctx, x + inset, y + h - inset - 1, w - inset * 2, color);
        vline(ctx, x + inset, y + inset, h - inset * 2, color);
        vline(ctx, x + w - inset - 1, y + inset, h - inset * 2, color);
      };
      border(3, P.gold);
      border(6, P.carpetLight);
      const cx = x + w / 2;
      const cy = y + h / 2;
      ellipse(ctx, cx, cy, 34, 22, P.gold);
      ellipse(ctx, cx, cy, 32, 20, P.carpetDark);
      ellipse(ctx, cx, cy, 28, 17, P.carpet);
      ellipse(ctx, cx, cy, 16, 10, P.carpetLight);
      ellipse(ctx, cx, cy, 14, 8, P.carpetDark);
      // Star of the house
      for (let d = 0; d < 10; d++) {
        dot(ctx, cx + d, cy, P.gold);
        dot(ctx, cx - d, cy, P.gold);
      }
      for (let d = 0; d < 7; d++) {
        dot(ctx, cx, cy + d, P.gold);
        dot(ctx, cx, cy - d, P.gold);
      }
      fill(ctx, cx - 5, cy - 4, 11, 9, P.carpetDark);
      glyphText(ctx, "H", cx - 1, cy - 2, P.goldLight);
      for (const [ox, oy] of [
        [8, 8],
        [w - 9, 8],
        [8, h - 9],
        [w - 9, h - 9],
      ] as const) {
        dot(ctx, x + ox, y + oy, P.goldLight);
        dot(ctx, x + ox + 1, y + oy, P.gold);
        dot(ctx, x + ox, y + oy + 1, P.gold);
      }
      break;
    }
    case "lounge-rug": {
      fill(ctx, x, y + 2, w, h - 4, P.blueDark);
      fill(ctx, x + 2, y + 4, w - 4, h - 8, P.blue);
      for (let py = y + 10; py < y + h - 8; py += 12) {
        for (let pxx = x + 10; pxx < x + w - 8; pxx += 12) {
          dot(ctx, pxx, py - 1, P.blueLight);
          dot(ctx, pxx - 1, py, P.blueLight);
          dot(ctx, pxx + 1, py, P.blueLight);
          dot(ctx, pxx, py + 1, P.blueLight);
          dot(ctx, pxx, py, P.cream);
        }
      }
      for (let pxx = x + 1; pxx < x + w - 1; pxx += 2) {
        vline(ctx, pxx, y, 2, P.cream);
        vline(ctx, pxx, y + h - 2, 2, P.cream);
      }
      hline(ctx, x + 2, y + 5, w - 4, P.gold);
      hline(ctx, x + 2, y + h - 6, w - 4, P.gold);
      break;
    }
    case "office-rug": {
      fill(ctx, x, y, w, h, P.velvetDark);
      fill(ctx, x + 2, y + 2, w - 4, h - 4, "#8a3a3a");
      hline(ctx, x + 4, y + 4, w - 8, P.creamDark);
      hline(ctx, x + 4, y + h - 5, w - 8, P.creamDark);
      vline(ctx, x + 4, y + 4, h - 8, P.creamDark);
      vline(ctx, x + w - 5, y + 4, h - 8, P.creamDark);
      break;
    }
    case "doormat": {
      fill(ctx, x + 4, y + 2, w - 8, h - 4, "#3d3434");
      for (let pxx = x + 5; pxx < x + w - 5; pxx += 2) vline(ctx, pxx, y + 3, h - 6, "#4d4242");
      hline(ctx, x + 4, y + 2, w - 8, P.goldDark);
      break;
    }
  }
}

/* ------------------------------------------------------------- shadows */

function ambientOcclusion(ctx: Ctx) {
  for (let ty = 0; ty < MAP_ROWS; ty++) {
    for (let tx = MAP_MIN_COL; tx < MAP_MAX_COL; tx++) {
      const here = tileAt(tx, ty);
      if (!isFloor(here)) continue;
      const x = tx * TILE;
      const y = ty * TILE;
      const above = tileAt(tx, ty - 1);
      if (above === "face" || above === "cap") {
        [0.34, 0.24, 0.15, 0.08, 0.04].forEach((a, i) =>
          hline(ctx, x, y + i, TILE, `rgba(20,10,30,${a})`),
        );
      }
      if (!isFloor(tileAt(tx - 1, ty)) && tileAt(tx - 1, ty) !== "face") {
        vline(ctx, x, y, TILE, "rgba(20,10,30,0.25)");
        vline(ctx, x + 1, y, TILE, "rgba(20,10,30,0.12)");
      }
      if (!isFloor(tileAt(tx + 1, ty)) && tileAt(tx + 1, ty) !== "face") {
        vline(ctx, x + TILE - 1, y, TILE, "rgba(20,10,30,0.25)");
        vline(ctx, x + TILE - 2, y, TILE, "rgba(20,10,30,0.12)");
      }
      if (!isFloor(tileAt(tx, ty + 1))) hline(ctx, x, y + TILE - 1, TILE, "rgba(20,10,30,0.2)");
    }
  }
}

function contactShadows(ctx: Ctx) {
  for (const prop of props) {
    if (!prop.shadow) continue;
    const solid = propSolid(prop);
    const w = solid ? solid.w : 12;
    const rx = Math.round(w / 2) + 2;
    const ry = Math.max(3, Math.round((solid ? solid.h : 6) / 2));
    ellipse(
      ctx,
      Math.round(prop.x + 2),
      Math.round(prop.y - ry + 2),
      rx,
      ry,
      "rgba(20,10,30,0.22)",
    );
  }
}

/**
 * The canvas starts at the map's left edge (MAP_LEFT, negative since the west
 * wing): drawing is translated so that world coordinates are used throughout.
 */
export function paintBackground(ctx: Ctx): void {
  ctx.save();
  ctx.translate(-MAP_LEFT, 0);
  fill(ctx, MAP_LEFT, 0, MAP_WIDTH, MAP_HEIGHT, P.void);
  for (let ty = 0; ty < MAP_ROWS; ty++) {
    for (let tx = MAP_MIN_COL; tx < MAP_MAX_COL; tx++) {
      const kind = tileAt(tx, ty);
      switch (kind) {
        case "carpet":
          carpetFloor(ctx, tx, ty);
          break;
        case "corridor":
          corridorFloor(ctx, tx, ty);
          break;
        case "tile":
          tileFloor(ctx, tx, ty);
          break;
        case "concrete":
          concreteFloor(ctx, tx, ty);
          break;
        case "marble":
          marble(ctx, tx, ty);
          break;
        case "wood":
          wood(ctx, tx, ty);
          break;
        case "doorway":
          doorway(ctx, tx, ty);
          break;
        case "face":
          face(ctx, tx, ty, tileAt(tx, ty - 1) === "face" ? 1 : 0);
          break;
        case "cap":
          cap(ctx, tx, ty);
          break;
        case "window":
          windowCap(ctx, tx, ty);
          break;
        case "entrance":
          entranceCap(ctx, tx, ty);
          break;
        case "street":
          street(ctx, tx, ty);
          break;
        case "void":
          break;
      }
    }
  }
  brassInlays(ctx);
  for (const decal of decals) drawDecal(ctx, decal);
  ambientOcclusion(ctx);
  contactShadows(ctx);
  ctx.restore();
}
