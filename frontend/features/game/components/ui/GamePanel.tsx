"use client";

import { useEffect, useRef } from "react";
import { formatMoneyFromCents } from "@/lib/utils/format";
import type { InteractableId } from "../../content/ids";
import { INTERACTIONS, type PanelContent } from "../../content/interactables";
import { formatClock } from "@/phaser/world/ambience";
import type { SimState } from "../../sim/types";
import { useGameState, useGameStore } from "../../state/GameStoreContext";
import { STATUS_COLOR, STATUS_LABEL } from "./DeskPanels";
import { KeyCap } from "./KeyCap";
import { Stars } from "./Stars";

const SERVER_NOTE: Record<PanelContent["availableIn"], string> = {
  live: "Mode démo : données de votre partie (moteur local). Liaison serveur au jalon M4.",
  "M3.6": "Le recrutement ouvrira avec le développement de l'hôtel (jalon M3.6).",
  "M3.3": "Liaison avec le serveur de l'hôtel : bientôt disponible.",
  M5: "Disponible avec le système de score.",
};

/* ------------------------------------------------------- live game data */

function LedgerLive({ sim }: { sim: SimState }) {
  const today = Object.values(sim.reservations).filter(
    (r) => r.arrivalDay === sim.day && !r.walkIn,
  );
  const arrivalOf = (guestId: string) => sim.guests[guestId]?.arrivalMinute;
  return (
    <div className="space-y-3 text-base leading-6">
      <div>
        <p className="text-sm uppercase tracking-widest text-wine">
          Arrivées prévues — jour {sim.day}
        </p>
        {today.length === 0 ? (
          <p>Aucune réservation aujourd&apos;hui.</p>
        ) : (
          <ul>
            {today.map((r) => {
              const at = arrivalOf(r.guestId);
              return (
                <li key={r.id} className="flex justify-between gap-2">
                  <span>
                    {r.guestName} · {r.nights} nuit{r.nights > 1 ? "s" : ""}
                  </span>
                  <span className="text-sepia/70">
                    {r.status === "CHECKED_IN"
                      ? "arrivé"
                      : r.status === "CANCELLED"
                        ? "annulée"
                        : at !== undefined
                          ? `vers ${formatClock(at)}`
                          : ""}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <div>
        <p className="text-sm uppercase tracking-widest text-wine">Chambres</p>
        <ul>
          {sim.roomOrder.map((id) => {
            const room = sim.rooms[id];
            if (!room) return null;
            const guest = room.occupantId ? sim.guests[room.occupantId] : undefined;
            return (
              <li key={id} className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <span aria-hidden="true" className={`size-2.5 ${STATUS_COLOR[room.status]}`} />
                  {room.number}
                </span>
                <span className="text-sepia/80">
                  {STATUS_LABEL[room.status]}
                  {guest ? ` · ${guest.name}, départ jour ${guest.departureDay}` : ""}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function FinanceLive({ sim }: { sim: SimState }) {
  const revenue = sim.today.revenue.reduce((a, l) => a + l.amount, 0);
  const expenses = sim.today.expenses.reduce((a, l) => a + l.amount, 0);
  return (
    <div className="mt-3 space-y-1 text-lg leading-6">
      <p>&gt; Trésorerie : {formatMoneyFromCents(sim.money)}</p>
      <p>
        &gt; Aujourd&apos;hui : +{formatMoneyFromCents(revenue)} / −{formatMoneyFromCents(expenses)}
      </p>
      <p>
        &gt; Charges quotidiennes : {formatMoneyFromCents(1_000 * sim.roomOrder.length)} (à 23 h)
      </p>
      <p>
        &gt; Linge : {sim.laundry.clean} propre(s), {sim.laundry.dirty} sale(s)
      </p>
      <p className="flex items-center gap-2">
        &gt; Réputation : <Stars value={sim.stars} />
      </p>
      {sim.history.length > 0 ? (
        <>
          <p className="mt-2">&gt; Derniers jours :</p>
          <ul className="text-base">
            {sim.history.slice(-5).map((d) => (
              <li key={d.day}>
                [J{d.day}] résultat {formatMoneyFromCents(d.revenue - d.expenses)} · satisfaction{" "}
                {d.satisfaction} · {d.arrivals} arrivée(s)
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}

function ReviewsLive({ sim }: { sim: SimState }) {
  if (sim.reviews.length === 0) {
    return (
      <p className="text-lg">Aucun avis pour l&apos;instant : vos premiers clients écriront ici.</p>
    );
  }
  return (
    <ul className="max-h-64 space-y-2 overflow-y-auto text-base leading-6">
      {sim.reviews.map((r, i) => (
        <li key={`${r.guestName}-${i}`}>
          <span className="text-wine">
            {r.guestName} (jour {r.day}, {r.satisfaction}/100)
          </span>{" "}
          — « {r.text} »
        </li>
      ))}
    </ul>
  );
}

function LiveData({ id, sim }: { id: InteractableId; sim: SimState }) {
  if (id === "ledger") return <LedgerLive sim={sim} />;
  if (id === "office-computer") return <FinanceLive sim={sim} />;
  if (id === "guestbook") return <ReviewsLive sim={sim} />;
  return null;
}

function Actions({ panel, tone }: { panel: PanelContent; tone: "dark" | "light" }) {
  return (
    <ul className="mt-3 space-y-1.5">
      {panel.actions.map((action) => (
        <li key={action} className="flex items-start gap-2 text-lg leading-6">
          <span
            aria-hidden="true"
            className={`mt-2 size-2 flex-none ${tone === "dark" ? "bg-gold" : "bg-wine"}`}
          />
          {action}
        </li>
      ))}
    </ul>
  );
}

function CloseHint({ onClose, tone }: { onClose: () => void; tone: "dark" | "light" }) {
  return (
    <div
      className={`mt-4 flex items-center justify-between gap-3 text-sm ${tone === "dark" ? "text-cream/70" : "text-sepia/70"}`}
    >
      <span className="flex items-center gap-2">
        <KeyCap>E</KeyCap> ou <KeyCap>Échap</KeyCap> pour fermer
      </span>
      <button
        type="button"
        onClick={onClose}
        className={`px-3 py-1 text-base outline-none focus-visible:ring-2 focus-visible:ring-gold ${tone === "dark" ? "bg-black/30 text-cream hover:bg-gold hover:text-ink" : "bg-sepia/10 text-sepia hover:bg-sepia hover:text-parchment"}`}
      >
        Fermer
      </button>
    </div>
  );
}

function LedgerPanel({
  panel,
  onClose,
  live,
}: {
  panel: PanelContent;
  onClose: () => void;
  live?: React.ReactNode;
}) {
  return (
    <div className="gui-ledger w-full max-w-3xl p-3">
      <div className="grid gap-1 bg-parchment text-sepia shadow-[inset_0_0_24px_rgb(140_100_50/0.3)] sm:grid-cols-2">
        <div className="border-r-2 border-dashed border-sepia/20 p-5">
          <p className="text-sm uppercase tracking-widest text-wine">{panel.location}</p>
          <h2 id="panel-title" className="mt-1 font-title text-sm leading-6 text-wine">
            {panel.title}
          </h2>
          <p className="mt-3 text-lg leading-6">{panel.intro}</p>
        </div>
        <div className="p-5">
          {live ?? (
            <>
              <p className="text-base text-sepia/70">Ici, vous pourrez :</p>
              <Actions panel={panel} tone="light" />
            </>
          )}
          <p className="mt-4 bg-sepia/10 px-2 py-1 text-sm">{SERVER_NOTE[panel.availableIn]}</p>
          <CloseHint onClose={onClose} tone="light" />
        </div>
      </div>
    </div>
  );
}

function PaperPanel({
  panel,
  onClose,
}: {
  panel: PanelContent;
  onClose: () => void;
  live?: React.ReactNode;
}) {
  return (
    <div className="gui-paper w-full max-w-xl rotate-[-0.6deg] p-6">
      <span
        aria-hidden="true"
        className="absolute left-1/2 top-2 size-3 -translate-x-1/2 bg-red-700 shadow-[0_0_0_2px_#1b1422]"
      />
      <p className="text-sm uppercase tracking-widest text-wine">{panel.location}</p>
      <h2 id="panel-title" className="mt-1 font-title text-sm leading-6 text-wine">
        {panel.title}
      </h2>
      <p className="mt-3 text-lg leading-6">{panel.intro}</p>
      <Actions panel={panel} tone="light" />
      <p className="mt-4 text-right text-lg italic">— La direction</p>
      <CloseHint onClose={onClose} tone="light" />
    </div>
  );
}

function CorkPanel({
  panel,
  onClose,
}: {
  panel: PanelContent;
  onClose: () => void;
  live?: React.ReactNode;
}) {
  return (
    <div className="gui-cork w-full max-w-2xl p-6">
      <div className="gui-paper p-5">
        <p className="text-sm uppercase tracking-widest text-wine">{panel.location}</p>
        <h2 id="panel-title" className="mt-1 font-title text-sm leading-6 text-wine">
          {panel.title}
        </h2>
        <p className="mt-3 text-lg leading-6">{panel.intro}</p>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {panel.actions.map((action, i) => (
          <p
            key={action}
            className={`px-3 py-2 text-lg leading-6 text-sepia shadow-[0_0_0_2px_#1b1422,0_4px_0_0_rgb(0_0_0/0.3)] ${["bg-[#fff3a8]", "bg-[#cfe7f2]", "bg-[#f8c9d6]", "bg-[#c9ecc9]"][i % 4]} ${i % 2 ? "rotate-1" : "-rotate-1"}`}
          >
            {action}
          </p>
        ))}
      </div>
      <div className="gui-paper mt-4 px-4 py-2">
        <p className="text-sm">{SERVER_NOTE[panel.availableIn]}</p>
        <CloseHint onClose={onClose} tone="light" />
      </div>
    </div>
  );
}

function TerminalPanel({
  panel,
  onClose,
  live,
}: {
  panel: PanelContent;
  onClose: () => void;
  live?: React.ReactNode;
}) {
  return (
    <div className="gui-terminal w-full max-w-2xl p-6 font-pixel">
      <p className="text-base text-screen-dim">HOTEL EMPIRE OS v0.3 — {panel.location}</p>
      <h2 id="panel-title" className="mt-2 font-title text-sm leading-6">
        {panel.title}
      </h2>
      <p className="mt-3 text-lg leading-6">&gt; {panel.intro}</p>
      {live ?? (
        <>
          <p className="mt-3 text-lg">&gt; Modules disponibles :</p>
          <ul className="mt-1 space-y-1">
            {panel.actions.map((action, i) => (
              <li key={action} className="text-lg leading-6">
                [{i + 1}] {action}
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-4 text-lg">
        &gt; Connexion au serveur de l&apos;hôtel…{" "}
        <span className="text-gold-light">{live ? "mode démo (local)" : "hors ligne"}</span>
        <span className="animate-gui-blink">_</span>
      </p>
      <p className="text-base text-screen-dim">{SERVER_NOTE[panel.availableIn]}</p>
      <CloseHint onClose={onClose} tone="dark" />
    </div>
  );
}

/** Management panel opened by an object of the hotel (desk, board, computer…). */
export function GamePanel({ id }: { id: InteractableId }) {
  const store = useGameStore();
  const sim = useGameState((s) => s.sim);
  const ref = useRef<HTMLDivElement>(null);
  const interaction = INTERACTIONS[id];

  useEffect(() => {
    ref.current?.focus();
  }, [id]);

  if (interaction.kind !== "panel") return null;
  const close = () => store.actions.closeOverlay();
  const panel = interaction.panel;
  const Body = {
    ledger: LedgerPanel,
    paper: PaperPanel,
    cork: CorkPanel,
    terminal: TerminalPanel,
  }[panel.variant];

  return (
    <div className="absolute inset-0 flex items-center justify-center p-6">
      <div className="gui-scrim animate-gui-fade" onClick={close} aria-hidden="true" />
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="panel-title"
        className="animate-gui-pop relative flex w-full justify-center outline-none"
      >
        <Body
          panel={panel}
          onClose={close}
          live={panel.availableIn === "live" ? <LiveData id={id} sim={sim} /> : undefined}
        />
      </div>
    </div>
  );
}
