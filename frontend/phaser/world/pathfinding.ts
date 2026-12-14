import { areaAt, PORTALS, type AreaId, type Portal } from "./extensions";
import { inRect, type Point, type Rect } from "./grid";
import { blockerVersion, isFree, MAP_HEIGHT, MAP_LEFT, MAP_WIDTH } from "./hotelMap";

/**
 * Grid pathfinding for the guests (A* on 8 px cells, 8 directions without
 * corner cutting). Pure data: no Phaser, unit-tested.
 */
export const CELL = 8;
const COLS = Math.ceil(MAP_WIDTH / CELL);
const ROWS = Math.ceil(MAP_HEIGHT / CELL);

/** Staff-only area behind the reception counter: guests never walk there. */
export const STAFF_ONLY: Rect[] = [{ x: 192, y: 192, w: 184, h: 36 }];

const toCell = (p: Point) => ({
  cx: Math.floor((p.x - MAP_LEFT) / CELL),
  cy: Math.floor(p.y / CELL),
});
/** Feet position used for a cell (centre of the cell). */
const cellPoint = (cx: number, cy: number): Point => ({
  x: MAP_LEFT + cx * CELL + CELL / 2,
  y: cy * CELL + CELL / 2,
});

function buildGrid(staff: boolean): Uint8Array {
  const grid = new Uint8Array(COLS * ROWS);
  for (let cy = 0; cy < ROWS; cy++) {
    for (let cx = 0; cx < COLS; cx++) {
      const p = cellPoint(cx, cy);
      const blocked = !staff && STAFF_ONLY.some((r) => inRect(p, r));
      grid[cy * COLS + cx] = !blocked && isFree(p) ? 1 : 0;
    }
  }
  return grid;
}

let guestGrid: Uint8Array | null = null;
let staffGrid: Uint8Array | null = null;
let gridVersion = -1;

/** Guests never go behind the counter; staff (the director) may. */
function grid(staff = false): Uint8Array {
  if (gridVersion !== blockerVersion()) {
    // A gate opened or closed (construction): rebuild both grids.
    guestGrid = null;
    staffGrid = null;
    gridVersion = blockerVersion();
  }
  if (staff) {
    staffGrid ??= buildGrid(true);
    return staffGrid;
  }
  guestGrid ??= buildGrid(false);
  return guestGrid;
}

export function walkable(p: Point): boolean {
  const { cx, cy } = toCell(p);
  if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return false;
  return grid()[cy * COLS + cx] === 1;
}

/** Nearest walkable cell to `p` (search in growing rings). */
function nearestWalkable(
  cx: number,
  cy: number,
  g: Uint8Array = grid(),
): { cx: number; cy: number } | null {
  for (let r = 0; r < 12; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = cx + dx;
        const y = cy + dy;
        if (x >= 0 && y >= 0 && x < COLS && y < ROWS && g[y * COLS + x] === 1) {
          return { cx: x, cy: y };
        }
      }
    }
  }
  return null;
}

const DIRS = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, Math.SQRT2],
  [1, -1, Math.SQRT2],
  [-1, 1, Math.SQRT2],
  [-1, -1, Math.SQRT2],
] as const;

/**
 * Path of feet positions from `from` to `to` (both included, simplified to
 * the turning points). Empty when unreachable.
 */
export function findPath(from: Point, to: Point, opts: { staff?: boolean } = {}): Point[] {
  const g = grid(opts.staff);
  const startCell = nearestWalkable(toCell(from).cx, toCell(from).cy, g);
  const goalCell = nearestWalkable(toCell(to).cx, toCell(to).cy, g);
  if (!startCell || !goalCell) return [];
  const start = startCell.cy * COLS + startCell.cx;
  const goal = goalCell.cy * COLS + goalCell.cx;
  const gx = goalCell.cx;
  const gy = goalCell.cy;
  const h = (i: number) => {
    const dx = Math.abs((i % COLS) - gx);
    const dy = Math.abs(Math.floor(i / COLS) - gy);
    return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
  };
  const cost = new Float64Array(COLS * ROWS).fill(Infinity);
  const came = new Int32Array(COLS * ROWS).fill(-1);
  const closed = new Uint8Array(COLS * ROWS);
  // Binary heap of [f, index].
  const heap: [number, number][] = [];
  const push = (f: number, i: number) => {
    heap.push([f, i]);
    let n = heap.length - 1;
    while (n > 0) {
      const parent = (n - 1) >> 1;
      if ((heap[parent]?.[0] ?? 0) <= f) break;
      [heap[n], heap[parent]] = [heap[parent] as [number, number], heap[n] as [number, number]];
      n = parent;
    }
  };
  const pop = (): number => {
    const top = heap[0] as [number, number];
    const last = heap.pop() as [number, number];
    if (heap.length > 0) {
      heap[0] = last;
      let n = 0;
      for (;;) {
        const l = 2 * n + 1;
        const r = l + 1;
        let m = n;
        if (l < heap.length && (heap[l]?.[0] ?? 0) < (heap[m]?.[0] ?? 0)) m = l;
        if (r < heap.length && (heap[r]?.[0] ?? 0) < (heap[m]?.[0] ?? 0)) m = r;
        if (m === n) break;
        [heap[n], heap[m]] = [heap[m] as [number, number], heap[n] as [number, number]];
        n = m;
      }
    }
    return top[1];
  };

  cost[start] = 0;
  push(h(start), start);
  while (heap.length > 0) {
    const current = pop();
    if (current === goal) break;
    if (closed[current]) continue;
    closed[current] = 1;
    const cx = current % COLS;
    const cy = Math.floor(current / COLS);
    for (const [dx, dy, step] of DIRS) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const next = ny * COLS + nx;
      if (g[next] !== 1 || closed[next]) continue;
      // No corner cutting through furniture.
      if (dx !== 0 && dy !== 0 && (g[cy * COLS + nx] !== 1 || g[ny * COLS + cx] !== 1)) continue;
      const c = (cost[current] ?? Infinity) + step;
      if (c < (cost[next] ?? Infinity)) {
        cost[next] = c;
        came[next] = current;
        push(c + h(next), next);
      }
    }
  }
  if (start !== goal && came[goal] === -1) return [];

  const cells: number[] = [];
  for (let i = goal; i !== -1; i = came[i] ?? -1) {
    cells.push(i);
    if (i === start) break;
  }
  cells.reverse();
  // Keep only the turning points.
  const points: Point[] = [from];
  for (let k = 1; k < cells.length - 1; k++) {
    const a = cells[k - 1] as number;
    const b = cells[k] as number;
    const c = cells[k + 1] as number;
    if (b - a !== c - b) points.push(cellPoint(b % COLS, Math.floor(b / COLS)));
  }
  points.push(walkableOr(to, goalCell));
  return points;
}

function walkableOr(p: Point, cell: { cx: number; cy: number }): Point {
  return isFree(p) && walkable(p) ? p : cellPoint(cell.cx, cell.cy);
}

/* ------------------------------------------------------------ routes across areas */

/** A point of a route; `teleport` = appear there at once (portal). */
export interface RouteStep extends Point {
  teleport?: boolean;
}

/** Portal leading from `from` area towards `to` area (always through the ground floor). */
function portalTowards(from: AreaId, to: AreaId): { portal: Portal; out: Point; in: Point } | null {
  if (from === to) return null;
  if (from === "ground") {
    const portal = PORTALS.find((p) =>
      to === "restaurant" ? p.id === "restaurant" : p.id === "elevator",
    );
    return portal ? { portal, out: portal.a, in: portal.b } : null;
  }
  const portal = PORTALS.find((p) =>
    from === "restaurant" ? p.id === "restaurant" : p.id === "elevator",
  );
  return portal ? { portal, out: portal.b, in: portal.a } : null;
}

/**
 * Route between any two points of the hotel: a normal path inside an area,
 * otherwise walk to the portal, appear at its other end and go on. `open`
 * tells which portals can be used (built). Empty when unreachable.
 */
export function findRoute(
  from: Point,
  to: Point,
  opts: { staff?: boolean; open?: (portal: Portal) => boolean } = {},
): RouteStep[] {
  const route: RouteStep[] = [];
  let at = from;
  for (let guard = 0; guard < 3; guard++) {
    const here = areaAt(at);
    const target = areaAt(to);
    if (here === target) {
      const path = findPath(at, to, opts);
      if (path.length === 0) return [];
      route.push(...(route.length > 0 ? path.slice(1) : path));
      return route;
    }
    const step = portalTowards(here, here === "ground" ? target : "ground");
    if (!step || (opts.open && !opts.open(step.portal))) return [];
    const path = findPath(at, step.out, opts);
    if (path.length === 0) return [];
    route.push(...(route.length > 0 ? path.slice(1) : path));
    route.push({ ...step.in, teleport: true });
    at = step.in;
  }
  return [];
}
