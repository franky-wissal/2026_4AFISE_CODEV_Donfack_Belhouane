"use client";

import { useEffect, useState } from "react";
import { env } from "@/lib/config/env";
import { attachRealtime } from "@/lib/realtime/socket-client";
import { attachSounds } from "../audio/sfx";
import { createServerSession } from "../net/serverSession";
import { createGameStore } from "../state/gameStore";
import { GameStoreProvider, useGameState } from "../state/GameStoreContext";
import { GameViewport } from "./GameViewport";
import { DaySummary, GameOver } from "./ui/DaySummary";
import { DeskPanel, InvoicePanel } from "./ui/DeskPanels";
import { DialogueBox } from "./ui/DialogueBox";
import { GamePanel } from "./ui/GamePanel";
import { Hud } from "./ui/Hud";
import { InteractionPrompt } from "./ui/InteractionPrompt";
import { PauseMenu } from "./ui/PauseMenu";
import { LoadingScreen, TitleScreen, Toasts } from "./ui/Screens";

/** Everything drawn by React on top of the Phaser world. */
export function GameUI() {
  const phase = useGameState((s) => s.phase);
  const overlay = useGameState((s) => s.overlay);
  return (
    <div className="absolute inset-0">
      {phase === "loading" ? <LoadingScreen /> : null}
      {phase === "title" ? <TitleScreen /> : null}
      {phase === "playing" ? (
        <>
          <Hud />
          <InteractionPrompt />
          {overlay?.kind === "dialogue" ? <DialogueBox /> : null}
          {overlay?.kind === "panel" ? <GamePanel id={overlay.id} /> : null}
          {overlay?.kind === "desk" ? <DeskPanel guestId={overlay.guestId} /> : null}
          {overlay?.kind === "invoice" ? <InvoicePanel guestId={overlay.guestId} /> : null}
          {overlay?.kind === "summary" ? <DaySummary /> : null}
          {overlay?.kind === "gameover" ? <GameOver /> : null}
          {overlay?.kind === "pause" ? <PauseMenu /> : null}
        </>
      ) : null}
      <Toasts />
    </div>
  );
}

/**
 * The game: one full-screen world, no pages, no navigation.
 * Discrete keys (E, Échap, Entrée, Espace) are routed through the store;
 * movement keys are read by Phaser.
 */
export function GameRoot() {
  // Created together: React may run an initializer twice (strict mode), and a
  // session must report to the store that is really displayed.
  const [{ session, store }] = useState(() => {
    const session = createServerSession();
    return { session, store: createGameStore({ session }) };
  });
  const [playerId, setPlayerId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = store.subscribe(() => setPlayerId(store.getState().account?.id ?? null));
    void store.actions.restoreAccount();
    return () => void unsubscribe();
  }, [store]);

  // Last commands of an online game when the tab is closed.
  useEffect(() => {
    window.addEventListener("pagehide", session.flushOnExit);
    return () => window.removeEventListener("pagehide", session.flushOnExit);
  }, [session]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const onButton = event.target instanceof HTMLButtonElement;
      if (onButton && (event.key === "Enter" || event.key === " ")) return;
      if (store.actions.handleKey(event.key)) event.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [store]);

  useEffect(() => attachSounds(store), [store]);

  // Hotel server events (WebSocket) become in-game notifications.
  useEffect(() => {
    const token = session.token();
    if (!playerId || !token) return;
    return attachRealtime(store.actions, {
      url: env.wsUrl,
      auth: { token, clientId: session.clientId },
      onState: session.remoteChange,
    });
  }, [store, session, playerId]);

  return (
    <GameStoreProvider store={store}>
      <main className="fixed inset-0 select-none overflow-hidden bg-void">
        <h1 className="sr-only">Hotel Empire — jeu de gestion hôtelière</h1>
        <GameViewport store={store} />
        <div className="gui-vignette" aria-hidden="true" />
        <GameUI />
      </main>
    </GameStoreProvider>
  );
}
