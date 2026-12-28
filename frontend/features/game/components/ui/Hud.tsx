"use client";

import { useEffect } from "react";
import { formatMoneyFromCents } from "@/lib/utils/format";
import { ambienceAt, formatClock } from "@/phaser/world/ambience";
import { CONTROLS, DEMO_NOTICE, ONLINE_NOTICE, HUD_RESOURCES } from "../../content/hud";
import { REQUEST_LABEL } from "../../sim/content";
import { levelFor } from "../../sim/model";
import { EVENT_TEXT, todaysEvent } from "../../sim/progression";
import { activeRequests, pendingOrLate } from "../../sim/requests";
import { RULES } from "../../sim/rules";
import type { CarriedKind, SimState } from "../../sim/types";
import type { FeedItem } from "../../state/gameStore";
import { useGameState, useGameStore } from "../../state/GameStoreContext";
import { currentStep } from "../../state/mission";
import { KeyCap } from "./KeyCap";
import { PixelIcon } from "./PixelIcon";
import { Stars } from "./Stars";

/** Average satisfaction of the guests staying at the hotel (or of today's departures). */
export function averageSatisfaction(sim: SimState): number | null {
  const values = Object.values(sim.guests)
    .filter((g) => g.roomId && g.state !== "gone" && g.state !== "leaving")
    .map((g) => g.satisfaction);
  const pool = values.length ? values : sim.today.satisfactionSamples;
  if (!pool.length) return sim.lastSummary?.satisfaction ?? null;
  return Math.round(pool.reduce((a, b) => a + b, 0) / pool.length);
}

const SYNC_LABEL = {
  saved: "Partie en ligne · enregistrée",
  saving: "Partie en ligne · envoi…",
  offline: "Serveur injoignable · nouvel essai",
};

function ModeBanner() {
  const online = useGameState((s) => s.account !== null);
  const sync = useGameState((s) => s.sync);
  return (
    <p
      className="gui-frame-thin pointer-events-auto px-3 py-0.5 font-title text-[8px] uppercase tracking-widest text-gold"
      title={online ? ONLINE_NOTICE : DEMO_NOTICE}
    >
      {online ? SYNC_LABEL[sync] : "Mode démo · partie locale"}
    </p>
  );
}

function HotelPlate() {
  const money = useGameState((s) => s.sim.money);
  const stars = useGameState((s) => s.sim.stars);
  const score = useGameState((s) => s.sim.score);
  const satisfaction = useGameState((s) => averageSatisfaction(s.sim));
  const level = levelFor(score);
  const nextLevel = RULES.levels[level];
  const floor = RULES.levels[level - 1] ?? 0;
  const progress = nextLevel ? Math.min(1, (score - floor) / (nextLevel - floor)) : 1;
  return (
    <section aria-label="Votre hôtel" className="gui-frame flex items-center gap-3 px-3 py-2">
      <PixelIcon name="crest" scale={3} />
      <div className="min-w-0">
        <p className="font-title text-[11px] leading-5 tracking-wide text-gold-light">
          HOTEL EMPIRE
        </p>
        <p
          className="text-sm leading-5 text-cream/80"
          title={nextLevel ? `Prochain niveau à ${nextLevel} points` : "Niveau maximal"}
        >
          Directrice · Niv. {level} · {score} pts
        </p>
        <span
          className="mt-0.5 block h-1 w-40 bg-black/40"
          role="progressbar"
          aria-label="Progression vers le niveau suivant"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
        >
          <span className="block h-full bg-gold" style={{ width: `${progress * 100}%` }} />
        </span>
        <div className="mt-1 flex items-center gap-4 text-base leading-5">
          <span
            className={`flex items-center gap-1.5 ${money < 0 ? "text-[#ff8a7a]" : ""}`}
            title={`${HUD_RESOURCES.funds.label} (${HUD_RESOURCES.funds.source})`}
          >
            <PixelIcon name="coin" scale={2} />
            <span className="sr-only">{HUD_RESOURCES.funds.label} : </span>
            <span data-testid="hud-money">{formatMoneyFromCents(money)}</span>
          </span>
          <span title={`${HUD_RESOURCES.reputation.label} : ${stars} / 5`} data-testid="hud-stars">
            <Stars value={stars} />
          </span>
          <span className="flex items-center gap-1" title="Satisfaction moyenne des clients">
            <PixelIcon name="heart" scale={2} />
            <span className="sr-only">Satisfaction : </span>
            {satisfaction === null ? "—" : satisfaction}
            {satisfaction !== null ? (
              <span aria-hidden="true" className="ml-1 inline-block h-1.5 w-10 bg-black/40">
                <span
                  className={`block h-full ${satisfaction >= 70 ? "bg-[#5fbf6a]" : satisfaction >= 45 ? "bg-gold" : "bg-[#c43c3c]"}`}
                  style={{ width: `${satisfaction}%` }}
                />
              </span>
            ) : null}
          </span>
        </div>
      </div>
    </section>
  );
}

function ClockPlate() {
  const minute = useGameState((s) => s.minute);
  const day = useGameState((s) => s.day);
  const speed = useGameState((s) => s.speed);
  const ambience = ambienceAt(minute);
  const night = ambience.period === "Nuit" || ambience.period === "Soir";
  return (
    <section
      aria-label="Heure de l'hôtel"
      title="1 minute de jeu = 1 seconde. Touche T pour accélérer."
      className="gui-frame flex items-center gap-3 px-3 py-2"
    >
      <PixelIcon name={night ? "moon" : "sun"} scale={3} />
      <div className="text-right">
        <p className="font-title text-[10px] leading-4 text-gold-light">JOUR {day}</p>
        <p
          className="font-title text-lg leading-6 text-cream"
          aria-live="off"
          data-testid="hud-clock"
        >
          {formatClock(minute)}
        </p>
        <p className="flex items-center justify-end gap-1.5 text-sm leading-4 text-cream/70">
          {ambience.period}
          <span className={speed > 1 ? "text-gold-light" : ""}>×{speed}</span>
        </p>
      </div>
    </section>
  );
}

function ObjectiveTracker() {
  const store = useGameStore();
  const progress = useGameState((s) => s.mission);
  const mission = store.mission;
  const step = currentStep(mission, progress);
  return (
    <section aria-label="Mission en cours" className="gui-frame-thin w-72 px-3 py-2.5">
      <p className="flex items-center justify-between font-title text-[9px] uppercase tracking-wider text-gold">
        <span>Mission</span>
        <span className="text-cream/70">
          {progress.completed.length}/{mission.steps.length}
        </span>
      </p>
      <h2 className="mt-1 text-xl leading-6 text-gold-light">{mission.title}</h2>
      <ol className="mt-1.5 space-y-1 text-[15px] leading-5">
        {mission.steps.map((s) => {
          const done = progress.completed.includes(s.id);
          const active = step?.id === s.id;
          return (
            <li
              key={s.id}
              className={
                done
                  ? "flex gap-2 text-cream/45 line-through"
                  : active
                    ? "flex gap-2 text-cream"
                    : "flex gap-2 text-cream/55"
              }
              aria-current={active ? "step" : undefined}
            >
              <span className="mt-1 flex w-3 flex-none justify-center">
                {done ? (
                  <PixelIcon name="check" scale={2} />
                ) : (
                  <span
                    className={active ? "animate-gui-blink size-2 bg-gold" : "size-2 bg-cream/30"}
                  />
                )}
              </span>
              {s.label}
            </li>
          );
        })}
      </ol>
      {progress.done ? <p className="mt-2 text-sm text-gold-light">Mission accomplie !</p> : null}
    </section>
  );
}

/** The three objectives of the day (M3.9). */
function DailyObjectives() {
  const objectives = useGameState((s) => s.sim.objectives);
  if (!objectives.length) return null;
  return (
    <section
      aria-label="Objectifs du jour"
      className="gui-frame-thin w-72 px-3 py-2"
      data-testid="hud-objectives"
    >
      <p className="font-title text-[9px] uppercase tracking-wider text-gold">Objectifs du jour</p>
      <ul className="mt-1 space-y-0.5 text-[15px] leading-5">
        {objectives.map((o) => (
          <li
            key={o.id}
            className={
              o.done ? "text-[#8fe08f]" : o.failed ? "text-cream/40 line-through" : "text-cream/85"
            }
          >
            {o.done ? "✓ " : "· "}
            {o.label} <span className="text-sm text-cream/60">+{o.points}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The random event of the day, shown at the top of the screen. */
function EventBanner() {
  const event = useGameState((s) => todaysEvent(s.sim));
  if (!event) return null;
  return (
    <p
      className="gui-frame-thin pointer-events-auto max-w-xl px-3 py-1 text-center text-base leading-5 text-gold-light"
      role="status"
    >
      {EVENT_TEXT[event.kind]}
    </p>
  );
}

/** Pending requests, waiting guests and rooms to clean: the director's to-do list. */
function DutyTracker() {
  const sim = useGameState((s) => s.sim);
  const requests = pendingOrLate(sim);
  const waiting = sim.queue.length;
  const dirty = Object.values(sim.rooms).filter(
    (r) => r.status === "DIRTY" || r.status === "CLEANING",
  ).length;
  const lounge = Object.values(sim.guests).filter((g) => g.state === "lounge").length;
  const kitchen = Object.values(sim.orders).filter((o) => o.status !== "served").length;
  if (!requests.length && !waiting && !dirty && !sim.pendingKey && !lounge && !kitchen) return null;
  return (
    <section
      aria-label="À faire"
      className="gui-frame-thin w-72 px-3 py-2.5"
      data-testid="hud-duties"
    >
      <p className="font-title text-[9px] uppercase tracking-wider text-gold">À faire</p>
      <ul className="mt-1.5 space-y-1 text-[15px] leading-5">
        {waiting > 0 ? (
          <li className="flex items-center gap-2">
            <PixelIcon name="bell" scale={2} />
            {waiting} client{waiting > 1 ? "s" : ""} au comptoir
          </li>
        ) : null}
        {lounge > 0 ? (
          <li className="flex items-center gap-2">
            <PixelIcon name="bell" scale={2} />
            {lounge} client{lounge > 1 ? "s" : ""} au salon
          </li>
        ) : null}
        {kitchen > 0 ? (
          <li className="text-cream/90">
            {kitchen} commande{kitchen > 1 ? "s" : ""} en cuisine
          </li>
        ) : null}
        {sim.pendingKey ? (
          <li className="flex items-center gap-2">
            <PixelIcon name="key" scale={1} />
            Clé de la {sim.pendingKey.roomId} à remettre
          </li>
        ) : null}
        {requests.map((r) => {
          const ratio = Math.max(0, r.patience) / r.patienceMax;
          const late = r.status === "expired";
          return (
            <li key={r.id} className={late ? "text-[#ff8a7a]" : ""}>
              <span className="flex items-center justify-between gap-2">
                <span>
                  Ch. {r.roomId} · {REQUEST_LABEL[r.kind]}
                </span>
                {late ? <span className="text-sm">en retard</span> : null}
              </span>
              {!late ? (
                <span className="mt-0.5 block h-1 bg-black/40">
                  <span
                    className={`block h-full ${ratio > 0.5 ? "bg-[#5fbf6a]" : ratio > 0.25 ? "bg-gold" : "bg-[#c43c3c]"}`}
                    style={{ width: `${ratio * 100}%` }}
                  />
                </span>
              ) : null}
            </li>
          );
        })}
        {dirty > 0 ? (
          <li className="text-cream/80">
            {dirty} chambre{dirty > 1 ? "s" : ""} à nettoyer
          </li>
        ) : null}
      </ul>
      <span className="sr-only">{activeRequests(sim).length} demandes en cours</span>
    </section>
  );
}

const CARRY_LABEL: Record<CarriedKind, string> = {
  key: "Clé",
  linen: "Kit de linge propre",
  towels: "Serviettes propres",
  pillow: "Oreiller",
  water: "Bouteille d'eau",
  tray: "Plateau-repas",
};

function CarryBadge() {
  const carrying = useGameState((s) => s.sim.carrying);
  const laundry = useGameState((s) => s.sim.laundry);
  const orders = useGameState((s) => s.sim.orders);
  if (!carrying) return null;
  return (
    <p className="gui-frame-thin px-3 py-1.5 text-lg" data-testid="hud-carry">
      En main : {CARRY_LABEL[carrying.kind]}
      {carrying.kind === "key" ? ` (chambre ${carrying.roomId})` : ""}
      {carrying.kind === "linen" ? ` · ${carrying.uses ?? 0} usage(s)` : ""}
      {carrying.kind === "tray" && carrying.orderId
        ? ` · ${orders[carrying.orderId]?.dish ?? ""}`
        : ""}
      <span className="sr-only"> · {laundry.clean} kits propres en réserve</span>
    </p>
  );
}

function FeedLine({ item }: { item: FeedItem }) {
  const store = useGameStore();
  useEffect(() => {
    const timer = window.setTimeout(() => store.actions.dismissFeed(item.id), 2600);
    return () => window.clearTimeout(timer);
  }, [store, item.id]);
  const positive = item.value >= 0;
  const value =
    item.unit === "pts"
      ? `${positive ? "+" : ""}${item.value} pts`
      : `${positive ? "+" : "−"}${formatMoneyFromCents(Math.abs(item.value))}`;
  return (
    <p className="animate-gui-rise text-right text-lg leading-6 [text-shadow:0_2px_0_#1b1422]">
      <span className={positive ? "text-[#8fe08f]" : "text-[#ff8a7a]"}>{value}</span>{" "}
      <span className="text-cream/80">{item.text}</span>
    </p>
  );
}

function Feed() {
  const feed = useGameState((s) => s.feed);
  return (
    <div className="flex flex-col items-end gap-0.5" aria-live="polite">
      {feed.map((item) => (
        <FeedLine key={item.id} item={item} />
      ))}
    </div>
  );
}

function ControlsHint() {
  return (
    <section
      aria-label="Commandes"
      className="gui-frame-thin flex flex-col gap-1 px-3 py-2 text-sm leading-5 text-cream/85"
    >
      {CONTROLS.map((c) => (
        <p key={c.action} className="flex items-center gap-2">
          <span className="flex gap-1">
            {c.keys.map((k) => (
              <KeyCap key={k}>{k}</KeyCap>
            ))}
          </span>
          {c.action}
        </p>
      ))}
    </section>
  );
}

export function Hud() {
  // The controls hint steps aside while a dialogue, panel or menu is open.
  const showControls = useGameState((s) => s.settings.showControls && s.overlay === null);
  return (
    <div className="animate-gui-fade pointer-events-none absolute inset-0 p-4">
      <div className="absolute inset-x-0 top-2 flex flex-col items-center gap-1">
        <ModeBanner />
        <EventBanner />
      </div>
      <div className="pointer-events-auto absolute left-5 top-5">
        <HotelPlate />
      </div>
      <div className="pointer-events-auto absolute right-5 top-5 flex max-h-[calc(100vh-2.5rem)] flex-col items-end gap-4 overflow-hidden">
        <ClockPlate />
        <ObjectiveTracker />
        <DailyObjectives />
        <DutyTracker />
      </div>
      <div className="absolute bottom-5 left-5 flex flex-col items-start gap-3">
        <CarryBadge />
        {showControls ? (
          <div className="pointer-events-auto">
            <ControlsHint />
          </div>
        ) : null}
      </div>
      <div className="absolute bottom-24 right-6">
        <Feed />
      </div>
    </div>
  );
}
