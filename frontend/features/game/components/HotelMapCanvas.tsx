"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type * as Phaser from "phaser";

import { Spinner } from "@/components/ui/Spinner";
import type { MapRoom } from "@/phaser/types";

/** Event name mirrored from HotelMapScene (importing it here would pull Phaser into SSR). */
const ROOM_CLICK_EVENT = "room:click";
const SCENE_KEY = "HotelMapScene";

interface HotelMapSceneHandle {
  selectRoom?: (roomId: string | null) => void;
}

export interface HotelMapCanvasProps {
  rooms: MapRoom[];
  /** Highlighted room; React owns the selection, the scene only paints it. */
  selectedRoomId?: string;
  /** Called with the room id when the player clicks a room on the map. */
  onRoomClick: (roomId: string) => void;
  /** Rendered under the canvas, e.g. the selected room sheet. */
  children?: ReactNode;
}

/**
 * Client bridge between React and Phaser.
 *
 * The scene is created once, on mount, from a dynamic import so Phaser never
 * reaches the server bundle. The game is destroyed on unmount, which also
 * detaches every pointer listener — no leak across client navigations.
 */
export function HotelMapCanvas({
  rooms,
  selectedRoomId,
  onRoomClick,
  children,
}: HotelMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const onRoomClickRef = useRef(onRoomClick);
  onRoomClickRef.current = onRoomClick;

  useEffect(() => {
    const parent = containerRef.current;
    if (!parent) return;

    let disposed = false;

    // Keep a stable host: React must not see a detached node if the component
    // re-renders before Phaser boots.
    const host = document.createElement("div");
    host.className = "h-full w-full";
    parent.appendChild(host);

    import("@/phaser/createHotelMap")
      .then(({ createHotelMap }) => {
        if (disposed) return;
        const game = createHotelMap(host, rooms);
        gameRef.current = game;
        game.events.on(ROOM_CLICK_EVENT, (roomId: string) => {
          onRoomClickRef.current(roomId);
        });
        setReady(true);
      })
      .catch((cause: unknown) => {
        if (disposed) return;
        setError(cause instanceof Error ? cause.message : "Moteur 2D indisponible");
      });

    return () => {
      disposed = true;
      gameRef.current?.destroy(true);
      gameRef.current = null;
      host.remove();
    };
  }, [rooms]);

  // Paint the selection once the game exists, and on every change afterwards.
  useEffect(() => {
    const game = gameRef.current;
    if (!game || !ready) return;
    const scene = game.scene.getScene(SCENE_KEY) as HotelMapSceneHandle | null;
    scene?.selectRoom?.(selectedRoomId ?? null);
  }, [selectedRoomId, ready]);

  return (
    <div className="space-y-4">
      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-card border border-night-line bg-night">
        <div ref={containerRef} className="absolute inset-0" aria-hidden="true" />

        {!ready && !error ? (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-white/70">
            <Spinner label="Chargement du plan 2D…" className="text-white/70" />
          </div>
        ) : null}

        {error ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center text-sm text-white/80">
            <p className="font-medium text-white">Le moteur 2D n&apos;a pas pu démarrer.</p>
            <p className="max-w-sm text-white/60">{error}</p>
          </div>
        ) : null}
      </div>

      {children}
    </div>
  );
}
