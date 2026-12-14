"use client";

import { useEffect, useRef, useState } from "react";
import type { GameStore } from "../state/gameStore";

/**
 * Mounts the full-screen Phaser game. Phaser is imported inside an effect, so it
 * is never evaluated on the server. The game is destroyed on unmount (also covers
 * React Strict Mode double effects in development).
 */
export default function GameCanvas({ store }: { store: GameStore }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let game: { destroy: (removeCanvas: boolean) => void } | null = null;

    import("@/phaser/createGame")
      .then(({ createGame }) => {
        if (cancelled || !containerRef.current) return;
        const created = createGame(containerRef.current, store);
        game = created;
        if (process.env.NODE_ENV !== "production") {
          // Development handle for inspecting the running game from the console.
          const handle = { store, game: created };
          Object.assign(window, { __hotelEmpire: handle });
          // Route finder for the end-to-end tests (they steer with the real keyboard).
          void import("@/phaser/world/pathfinding").then(({ findPath }) =>
            Object.assign(handle, {
              route: (from: { x: number; y: number }, to: { x: number; y: number }) =>
                findPath(from, to, { staff: true }),
            }),
          );
        }
      })
      .catch((error: unknown) => {
        console.error("Échec du chargement du moteur 2D", error);
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      game?.destroy(true);
      game = null;
    };
  }, [store]);

  return (
    <>
      <div
        ref={containerRef}
        className="absolute inset-0 [&_canvas]:[image-rendering:pixelated]"
        role="application"
        aria-label="Hotel Empire — l'hôtel, vue de dessus"
      />
      {failed ? (
        <div role="alert" className="absolute inset-0 grid place-items-center bg-void p-6">
          <div className="gui-frame max-w-md px-6 py-5 text-center text-lg">
            Le moteur du jeu n&apos;a pas pu démarrer. Rechargez la page pour réessayer.
          </div>
        </div>
      ) : null}
    </>
  );
}
