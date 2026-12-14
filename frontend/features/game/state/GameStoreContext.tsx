"use client";

import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";
import type { GameState, GameStore } from "./gameStore";

const GameStoreContext = createContext<GameStore | null>(null);

export function GameStoreProvider({ store, children }: { store: GameStore; children: ReactNode }) {
  return <GameStoreContext.Provider value={store}>{children}</GameStoreContext.Provider>;
}

export function useGameStore(): GameStore {
  const store = useContext(GameStoreContext);
  if (!store) throw new Error("useGameStore doit être utilisé dans <GameStoreProvider>");
  return store;
}

/** Subscribes to a slice of the game state. The selector must return a stable value. */
export function useGameState<T>(selector: (state: GameState) => T): T {
  const store = useGameStore();
  const read = () => selector(store.getState());
  return useSyncExternalStore(store.subscribe, read, read);
}
