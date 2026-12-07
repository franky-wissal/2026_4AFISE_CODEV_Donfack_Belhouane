"use client";

import { useEffect, useRef, useState } from "react";
import { Spinner } from "@/components/ui/Spinner";

type Status = "loading" | "ready" | "error";

/**
 * Mounts the Phaser game. Phaser is loaded with a dynamic import inside an
 * effect, so it is never evaluated on the server. The game is destroyed on
 * unmount (also covers React Strict Mode double effects in development).
 */
export default function GameCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>("loading");

  useEffect(() => {
    let cancelled = false;
    let game: { destroy: (removeCanvas: boolean) => void } | null = null;

    import("@/phaser/createGame")
      .then(({ createGame }) => {
        if (cancelled || !containerRef.current) return;
        game = createGame(containerRef.current);
        setStatus("ready");
      })
      .catch((error: unknown) => {
        console.error("Échec du chargement du moteur 2D", error);
        if (!cancelled) setStatus("error");
      });

    return () => {
      cancelled = true;
      game?.destroy(true);
      game = null;
    };
  }, []);

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-night">
      <div
        ref={containerRef}
        className="absolute inset-0 [&_canvas]:[image-rendering:pixelated]"
        aria-label="Aperçu du moteur 2D"
        role="img"
      />
      {status === "loading" ? (
        <div className="absolute inset-0 flex items-center justify-center bg-night">
          <Spinner label="Chargement du moteur 2D…" className="text-white/70" />
        </div>
      ) : null}
      {status === "error" ? (
        <div role="alert" className="absolute inset-0 flex items-center justify-center bg-night p-6 text-center text-sm text-white/80">
          Le moteur 2D n&apos;a pas pu être chargé. Rechargez la page pour réessayer.
        </div>
      ) : null}
    </div>
  );
}
