"use client";

import { formatMoneyFromCents } from "@/lib/utils/format";
import { useGameState, useGameStore } from "../../state/GameStoreContext";
import { ChoiceList } from "./ChoiceList";
import { Stars } from "./Stars";

function Row({ label, value, tone }: { label: string; value: string; tone?: "good" | "bad" }) {
  return (
    <div className="flex justify-between gap-4 text-lg leading-7">
      <dt className="text-cream/80">{label}</dt>
      <dd className={tone === "good" ? "text-[#8fe08f]" : tone === "bad" ? "text-[#ff8a7a]" : ""}>
        {value}
      </dd>
    </div>
  );
}

/** End of day (23:00): revenue, expenses, guests, rooms, satisfaction, stars. */
export function DaySummary() {
  const store = useGameStore();
  const summary = useGameState((s) => s.sim.lastSummary);
  const money = useGameState((s) => s.sim.money);
  const negativeDays = useGameState((s) => s.sim.negativeDays);
  if (!summary) return null;
  const result = summary.revenue - summary.expenses;
  return (
    <div className="absolute inset-0 flex items-center justify-center p-6">
      <div className="gui-scrim animate-gui-fade" aria-hidden="true" />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="summary-title"
        className="gui-frame animate-gui-pop relative w-full max-w-2xl px-6 py-5"
      >
        <h2 id="summary-title" className="gui-title-text text-center text-xl">
          BILAN DU JOUR {summary.day}
        </h2>
        <div className="mt-4 grid gap-6 sm:grid-cols-2">
          <dl>
            <Row label="Recettes" value={formatMoneyFromCents(summary.revenue)} tone="good" />
            <Row label="Dépenses" value={`−${formatMoneyFromCents(summary.expenses)}`} tone="bad" />
            <Row
              label="Résultat"
              value={formatMoneyFromCents(result)}
              tone={result >= 0 ? "good" : "bad"}
            />
            <Row
              label="Trésorerie"
              value={formatMoneyFromCents(money)}
              tone={money >= 0 ? undefined : "bad"}
            />
            <ul className="mt-2 max-h-28 space-y-0.5 overflow-y-auto text-sm text-cream/65">
              {summary.revenueLines.map((l, i) => (
                <li key={`r-${l.label}-${i}`} className="flex justify-between gap-2">
                  <span>{l.label}</span>
                  <span>+{formatMoneyFromCents(l.amount)}</span>
                </li>
              ))}
              {summary.expenseLines.map((l, i) => (
                <li key={`${l.label}-${i}`} className="flex justify-between gap-2">
                  <span>{l.label}</span>
                  <span>−{formatMoneyFromCents(l.amount)}</span>
                </li>
              ))}
            </ul>
          </dl>
          <dl>
            <Row label="Arrivées" value={String(summary.arrivals)} />
            <Row label="Départs" value={String(summary.departures)} />
            <Row
              label="Chambres occupées ce soir"
              value={`${summary.occupiedTonight} / ${summary.rooms}`}
            />
            {summary.leftUnserved + summary.refused > 0 ? (
              <Row
                label="Clients perdus"
                value={String(summary.leftUnserved + summary.refused)}
                tone="bad"
              />
            ) : null}
            <Row label="Satisfaction moyenne" value={`${summary.satisfaction} / 100`} />
            <Row label="Note du jour" value={`${summary.rating.toFixed(1)} / 5`} />
            <div className="flex items-center justify-between gap-4 text-lg leading-7">
              <dt className="text-cream/80">Réputation</dt>
              <dd>
                <Stars value={summary.starsAfter} />
              </dd>
            </div>
            <Row
              label="Points gagnés"
              value={`${summary.scoreGained >= 0 ? "+" : ""}${summary.scoreGained}`}
              tone={summary.scoreGained >= 0 ? "good" : "bad"}
            />
            {summary.objectivesTotal > 0 ? (
              <Row
                label="Objectifs du jour"
                value={`${summary.objectivesDone} / ${summary.objectivesTotal}`}
                tone={summary.objectivesDone > 0 ? "good" : undefined}
              />
            ) : null}
            {summary.scoreLines.length > 0 ? (
              <ul
                className="mt-2 max-h-28 space-y-0.5 overflow-y-auto text-sm text-cream/65"
                aria-label="Détail des points"
              >
                {summary.scoreLines.map((l, i) => (
                  <li key={`${l.label}-${i}`} className="flex justify-between gap-2">
                    <span>{l.label}</span>
                    <span className={l.amount >= 0 ? "text-[#8fe08f]" : "text-[#ff8a7a]"}>
                      {l.amount >= 0 ? "+" : ""}
                      {l.amount}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </dl>
        </div>
        {negativeDays > 0 ? (
          <p role="alert" className="mt-4 bg-black/30 px-3 py-2 text-lg text-[#ff8a7a]">
            Trésorerie négative ! Encore une journée dans le rouge et l&apos;hôtel fera faillite.
          </p>
        ) : null}
        <div className="mx-auto mt-5 max-w-xs">
          <ChoiceList
            label="Suite"
            items={[
              {
                key: "next",
                label: `Passer la nuit → Jour ${summary.day + 1}`,
                onChoose: () => store.actions.nextDay(),
              },
            ]}
          />
        </div>
      </section>
    </div>
  );
}

/** Bankruptcy: two days in a row with negative money. */
export function GameOver() {
  const store = useGameStore();
  const day = useGameState((s) => s.sim.day);
  const score = useGameState((s) => s.sim.score);
  return (
    <div className="absolute inset-0 flex items-center justify-center p-6">
      <div className="gui-scrim animate-gui-fade" aria-hidden="true" />
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="gameover-title"
        className="gui-frame animate-gui-pop relative w-full max-w-md px-6 py-5 text-center"
      >
        <h2 id="gameover-title" className="gui-title-text text-xl">
          FAILLITE
        </h2>
        <p className="mt-4 text-xl leading-7">
          Après {day} jours, la trésorerie est restée dans le rouge deux soirs de suite : les
          créanciers reprennent l&apos;Hotel Empire.
        </p>
        <p className="mt-2 text-lg text-gold-light">Score final : {score} points</p>
        <div className="mx-auto mt-5 max-w-xs">
          <ChoiceList
            label="Suite"
            items={[
              { key: "new", label: "Nouvelle partie", onChoose: () => store.actions.newGame() },
              { key: "title", label: "Écran titre", onChoose: () => store.actions.returnToTitle() },
            ]}
          />
        </div>
      </section>
    </div>
  );
}
