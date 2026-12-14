/**
 * Original pixel icons for the game UI, drawn as SVG grids (one rect per pixel).
 */
const PALETTE: Record<string, string> = {
  o: "#1b1422",
  g: "#d6ab52",
  l: "#f3d98d",
  d: "#94702f",
  y: "#f1cf5a",
  w: "#6a1f33",
  c: "#f3ead7",
  e: "#4a3d57",
  t: "#79e3c9",
};

const ICONS = {
  coin: [
    "..ooooo..",
    ".ollgggo.",
    "olggggdgo",
    "olgdddgdo",
    "oggdgggdo",
    "oggdddgdo",
    "ogggggddo",
    ".odddddo.",
    "..ooooo..",
  ],
  star: [
    "....o....",
    "...oyo...",
    "...oyo...",
    "oooylyooo",
    "oyyyyyyyo",
    ".oyyyyyo.",
    "..oyyyo..",
    ".oyyoyyo.",
    ".ooo.ooo.",
  ],
  "star-empty": [
    "....o....",
    "...oeo...",
    "...oeo...",
    "oooeeeooo",
    "oeeeeeeeo",
    ".oeeeeeo.",
    "..oeeeo..",
    ".oeeoeeo.",
    ".ooo.ooo.",
  ],
  sun: [
    "....y....",
    ".y.....y.",
    "...yyy...",
    "..yllyy..",
    "y.yllyy.y",
    "..yyyyy..",
    "...yyy...",
    ".y.....y.",
    "....y....",
  ],
  moon: [
    "...ccc...",
    "..cco....",
    ".ccc.....",
    ".ccc.....",
    ".ccc.....",
    ".cccc....",
    "..ccccc..",
    "...ccc...",
    ".........",
  ],
  crest: [
    "ooooooooooo",
    "ogggggggggo",
    "ogwwwwwwwgo",
    "ogwlwwwlwgo",
    "ogwlwwwlwgo",
    "ogwlllllwgo",
    "ogwlwwwlwgo",
    "ogwlwwwlwgo",
    ".ogwwwwwgo.",
    "..ogwwwgo..",
    "...ogggo...",
    "....ooo....",
  ],
  check: ["......g", ".....gg", "g...gg.", "gg.gg..", ".ggg...", "..g...."],
  // M3.2
  "star-half": [
    "....o....",
    "...oyo...",
    "...oye...",
    "oooyleooo",
    "oyyyyeeeo",
    ".oyyyeeo.",
    "..oyyeo..",
    ".oyyoeeo.",
    ".ooo.ooo.",
  ],
  key: [
    "..ooo....",
    ".oglgo...",
    ".ogogo...",
    ".oglgo...",
    "..ogo....",
    "..ogo....",
    "..oggo...",
    "..ogo....",
    "..oggo...",
    "...o.....",
  ],
  heart: [".oo.oo.", "owwowwo", "owwwwwo", ".owwwo.", "..owo..", "...o..."],
  bell: ["...o...", "..ogo..", ".ogllo.", ".oggdo.", ".oggdo.", "oggggdo", "ooooooo", "...o..."],
  bubble: [
    ".ooooooo.",
    "occcccco",
    "occcccco",
    "occcccco",
    ".ooooooo.",
    "..oo.....",
    ".o.......",
  ].map((r) => r.padEnd(9, ".")),
} as const;

export type PixelIconName = keyof typeof ICONS;

export function PixelIcon({
  name,
  scale = 2,
  className,
  title,
}: {
  name: PixelIconName;
  scale?: number;
  className?: string;
  title?: string;
}) {
  const rows = ICONS[name];
  const w = Math.max(...rows.map((r) => r.length));
  const h = rows.length;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={w * scale}
      height={h * scale}
      shapeRendering="crispEdges"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {rows.flatMap((row, y) =>
        [...row].map((ch, x) => {
          const fill = PALETTE[ch];
          return fill ? (
            <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />
          ) : null;
        }),
      )}
    </svg>
  );
}
