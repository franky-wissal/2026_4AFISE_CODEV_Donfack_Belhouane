import type * as Phaser from "phaser";
import type { GameStore } from "@/features/game/state/gameStore";

declare global {
  interface Window {
    __hotelEmpire?: {
      store: GameStore;
      game: Phaser.Game;
      route?: (
        from: { x: number; y: number },
        to: { x: number; y: number },
      ) => { x: number; y: number }[];
    };
  }
}
