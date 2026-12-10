"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type * as Phaser from "phaser";
import { BedDouble, FastForward, Pause, Play, Star, Wallet } from "lucide-react";

import { Spinner } from "@/components/ui/Spinner";
import { ROOM_STATUS_STYLES } from "@/features/rooms/room-status";
import { formatEuros, formatPercent } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { describeArrival, formatClock } from "@/phaser/hud";
import type { GameClock, MapRoom, MapWalker, WalkerArrival } from "@/phaser/types";

/** Event names mirrored from HotelMapScene (importing it here would pull Phaser into SSR). */
const ROOM_CLICK_EVENT = "room:click";
const WALKER_EVENT = "walker:arrive";
const CLOCK_EVENT = "clock:tick";
const SCENE_KEY = "HotelMapScene";

interface HotelMapSceneHandle {
  selectRoom?: (roomId: string | null) => void;
  setSpeed?: (speed: number) => number;
}

export interface HotelGameStats {
  day: number;
  budgetCents: number;
  reputation: number;
  occupancyRate: number;
  occupiedRooms: number;
  sellableRooms: number;
}

export interface HotelMapCanvasProps {
  rooms: MapRoom[];
  walkers: MapWalker[];
  /** Highlighted room; React owns the selection, the scene only paints it. */
  selectedRoomId?: string;
  stats: HotelGameStats;
  /** Called with the room id when the player clicks a room on the map. */
  onRoomClick: (roomId: string) => void;
  /** Rendered under the canvas, e.g. the selected room sheet. */
  children?: ReactNode;
}

interface TickerEntry {
  id: number;
  text: string;
}

const SPEED_OPTIONS = [
  { value: 0, label: "Pause", Icon: Pause },
  { value: 1, label: "Vitesse normale", Icon: Play },
  { value: 2, label: "Vitesse rapide", Icon: FastForward },
] as const;

/**
 * Client bridge between React and Phaser, plus the in-game HUD.
 *
 * The scene is created once, on mount, from a dynamic import so Phaser never
 * reaches the server bundle. The game is destroyed on unmount, which also
 * detaches every pointer listener — no leak across client navigations.
 */
export function HotelMapCanvas({
  rooms,
  walkers,
  selectedRoomId,
  stats,
  onRoomClick,
  children,
}: HotelMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [speed, setSpeed] = useState(1);
  const [clock, setClock] = useState<GameClock>({ minutes: 9 * 60, day: stats.day });
  const [ticker, setTicker] = useState<TickerEntry[]>([]);
  const tickerId = useRef(0);

  const onRoomClickRef = useRef(onRoomClick);
  onRoomClickRef.current = onRoomClick;

  const selectedRoom = rooms.find((room) => room.id === selectedRoomId) ?? null;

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
        const game = createHotelMap(host, rooms, walkers);
        gameRef.current = game;
        // The scene is drawn with vector shapes, so let the browser smooth the
        // downscale instead of applying the global pixelated canvas rule.
        game.canvas.style.imageRendering = "auto";

        game.events.on(ROOM_CLICK_EVENT, (roomId: string) => {
          onRoomClickRef.current(roomId);
        });

        game.events.on(WALKER_EVENT, (arrival: WalkerArrival) => {
          tickerId.current += 1;
          const entry = { id: tickerId.current, text: describeArrival(arrival) };
          setTicker((previous) => [entry, ...previous].slice(0, 3));
        });

        game.events.on(CLOCK_EVENT, (payload: GameClock) => {
          setClock(payload);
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
  }, [rooms, walkers]);

  // Paint the selection once the game exists, and on every change afterwards.
  useEffect(() => {
    const game = gameRef.current;
    if (!game || !ready) return;
    const scene = game.scene.getScene(SCENE_KEY) as HotelMapSceneHandle | null;
    scene?.selectRoom?.(selectedRoomId ?? null);
  }, [selectedRoomId, ready]);

  function changeSpeed(next: number) {
    setSpeed(next);
    const game = gameRef.current;
    if (!game) return;
    const scene = game.scene.getScene(SCENE_KEY) as HotelMapSceneHandle | null;
    scene?.setSpeed?.(next);
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-card border border-night-line bg-night shadow-raised">
        {/* Console bar: identity, clock, resources, speed */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-white/10 bg-gradient-to-r from-night via-night-soft to-night px-3 py-2.5 sm:px-4">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className={cn(
                "size-2.5 shrink-0 rounded-full ring-4",
                speed === 0
                  ? "bg-white/30 ring-white/5"
                  : "animate-pulse bg-danger ring-danger/15",
              )}
            />
            <div className="min-w-0">
              <p className="text-[9px] font-semibold uppercase tracking-[0.24em] text-brass">
                Jour {clock.day} · {speed === 0 ? "En pause" : "En direct"}
              </p>
              <p className="truncate font-display text-sm leading-tight text-white sm:text-base">
                Le Grand Empire
              </p>
            </div>
            <p className="ml-1 font-mono text-2xl leading-none text-brass-soft sm:text-3xl">
              {formatClock(clock.minutes)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <HudStat icon={Wallet} label="Caisse" value={formatEuros(stats.budgetCents)} />
            <HudStat icon={Star} label="Réputation" value={`${stats.reputation}/100`} />
            <HudStat
              icon={BedDouble}
              label="Occupation"
              value={`${stats.occupiedRooms}/${stats.sellableRooms}`}
              hint={formatPercent(stats.occupancyRate)}
            />

            <div className="ml-1 flex items-center gap-0.5 rounded-full border border-white/15 bg-night/85 p-1">
              {SPEED_OPTIONS.map(({ value, label, Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => changeSpeed(value)}
                  aria-label={label}
                  aria-pressed={speed === value}
                  title={label}
                  className={cn(
                    "flex size-7 items-center justify-center rounded-full transition",
                    speed === value
                      ? "bg-brass text-night"
                      : "text-white/70 hover:bg-white/10 hover:text-white",
                  )}
                >
                  {value === 1 || value === 2 ? (
                    <span className="font-mono text-[10px] font-bold">{value}×</span>
                  ) : (
                    <Icon aria-hidden="true" className="size-3.5" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Screen */}
        <div className="relative aspect-[16/9] w-full bg-night">
          <div ref={containerRef} className="absolute inset-0" aria-hidden="true" />

          {!ready && !error ? (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-night/85 text-sm text-white/70">
              <Spinner label="Chargement du plan 2D…" className="text-white/70" />
            </div>
          ) : null}

          {error ? (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-night/95 p-6 text-center text-sm text-white/80">
              <p className="font-medium text-white">Le moteur 2D n&apos;a pas pu démarrer.</p>
              <p className="max-w-sm text-white/60">{error}</p>
            </div>
          ) : null}
        </div>

        {/* Ticker deck */}
        <div className="flex items-center gap-3 border-t border-white/10 bg-night px-3 py-2 text-white sm:px-4">
          <span className="shrink-0 text-[9px] font-semibold uppercase tracking-[0.22em] text-brass">
            Fil du hall
          </span>
          <ul
            aria-live="polite"
            className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:gap-4"
          >
            {ticker.length === 0 ? (
              <li className="truncate text-xs text-white/55">Le hall s&apos;anime…</li>
            ) : (
              ticker.slice(0, 2).map((entry, index) => (
                <li
                  key={entry.id}
                  className={cn(
                    "min-w-0 truncate text-xs",
                    index === 0 ? "text-white" : "text-white/55",
                  )}
                >
                  <span aria-hidden="true" className="mr-1 text-brass">
                    ›
                  </span>
                  {entry.text}
                </li>
              ))
            )}
          </ul>
          <span className="hidden shrink-0 text-[10px] text-white/35 md:inline">
            {selectedRoom
              ? `Chambre ${selectedRoom.number} · ${
                  selectedRoom.guestName ?? ROOM_STATUS_STYLES[selectedRoom.status].label
                }`
              : "Cliquez sur une chambre"}
          </span>
        </div>
      </div>

      {children}
    </div>
  );
}

function HudStat({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Wallet;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-night/70 px-2 py-1 backdrop-blur-sm">
      <Icon aria-hidden="true" className="size-3.5 shrink-0 text-brass" />
      <div className="leading-tight">
        <p className="hidden text-[8px] uppercase tracking-[0.14em] text-white/45 sm:block">
          {label}
        </p>
        <p className="font-mono text-[11px] text-white">
          {value}
          {hint ? <span className="ml-2 text-white/40">· {hint}</span> : null}
        </p>
      </div>
    </div>
  );
}
