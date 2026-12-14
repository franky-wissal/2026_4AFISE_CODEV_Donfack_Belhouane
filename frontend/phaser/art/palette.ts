/**
 * HOTEL EMPIRE pixel-art palette.
 *
 * One coherent palette for every texture drawn in code: warm marble and brass,
 * walnut wood, wine velvet, deep teal wallpaper and a dark plum outline.
 * The React game UI mirrors the main tones in app/globals.css.
 */
export const P = {
  outline: "#1b1422",
  void: "#100c16",

  // Marble floor
  marbleA: "#ece3d1",
  marbleB: "#dfd3bb",
  marbleLight: "#f7f1e4",
  marbleShade: "#c7b797",
  marbleVein: "#cdbd9c",

  // Carpets
  carpet: "#8e2b3a",
  carpetDark: "#661d2a",
  carpetLight: "#ad4153",

  // Wood
  woodLight: "#a5693d",
  wood: "#7d4a2a",
  woodDark: "#5a321c",
  woodDeep: "#3a2013",

  // Walls
  wallTop: "#2a2131",
  wallRim: "#4a3d57",
  wallRimDark: "#1d1623",
  wallpaper: "#2e5752",
  wallpaperLight: "#3e6f68",
  wallpaperDark: "#244641",
  officePaper: "#e6d8bb",
  officeStripe: "#d6c39d",

  // Metals
  gold: "#d6ab52",
  goldLight: "#f3d98d",
  goldDark: "#94702f",
  metal: "#9aa3ad",
  metalLight: "#d3d9de",
  metalDark: "#5d6670",

  // Fabrics
  velvet: "#7e2638",
  velvetLight: "#a03a4e",
  velvetDark: "#55162a",
  blue: "#2f4c7a",
  blueLight: "#4569a0",
  blueDark: "#1f3456",
  cream: "#f3ead7",
  creamDark: "#d9caa8",

  // Plants
  leaf: "#3f8f4e",
  leafLight: "#6cbb6c",
  leafDark: "#245c34",
  pot: "#c0643c",
  potLight: "#de8656",
  potDark: "#8a4226",

  // Glass and screens
  glass: "#8fc9d4",
  glassLight: "#dff4f5",
  glassDark: "#4f8797",
  screen: "#1f6f6a",
  screenLight: "#79e3c9",

  // Outside
  stone: "#4b505d",
  stoneLight: "#5c6271",
  stoneDark: "#363a45",

  // Accents
  red: "#c43c3c",
  pink: "#e889a5",
  yellow: "#f1cf5a",
  paper: "#f6f0e0",
  ink: "#3a3346",
} as const;

export type PaletteColor = (typeof P)[keyof typeof P];
