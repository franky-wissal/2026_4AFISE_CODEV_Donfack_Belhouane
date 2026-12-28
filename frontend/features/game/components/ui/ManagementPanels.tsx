"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchHotelOverview, type HotelOverview } from "@/lib/api/hotel-service";
import { getUserMessage } from "@/lib/api/errors";
import type { RoomStatus } from "@/lib/shared";
import { formatMoneyFromCents } from "@/lib/utils/format";
import { formatClock } from "@/phaser/world/ambience";
import { catalog, upgradeBlocker, type CatalogEntry } from "../../sim/build";
import { preAssignable } from "../../sim/desk";
import { levelFor } from "../../sim/model";
import { RULES } from "../../sim/rules";
import { roleLockReason, ROLE_ORDER, salaries, taskText } from "../../sim/staff";
import type { Employee, Shift, SimState } from "../../sim/types";
import { useGameState, useGameStore } from "../../state/GameStoreContext";
import { STATUS_COLOR, STATUS_LABEL } from "./DeskPanels";
import { Stars } from "./Stars";

/**
 * Live management panels (M3.4, M3.6, M3.7, M3.9): what the director does at
 * the ledger, the staff board and the office computer. Every button sends an
 * intent to the engine through the store; refusals are shown as toasts.
 */

const money = formatMoneyFromCents;

function SmallButton({
  children,
  onClick,
  disabled,
  tone = "light",
  title,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  tone?: "light" | "dark";
  title?: string;
}) {
  const base =
    tone === "dark"
      ? "bg-black/30 text-cream hover:bg-gold hover:text-ink disabled:text-cream/40"
      : "bg-sepia/10 text-sepia hover:bg-sepia hover:text-parchment disabled:text-sepia/40";
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`px-2 py-0.5 text-base outline-none focus-visible:ring-2 focus-visible:ring-gold disabled:cursor-not-allowed disabled:hover:bg-transparent ${base}`}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------ ledger: pre-assignment */

export function PreAssignment({ sim }: { sim: SimState }) {
  const store = useGameStore();
  const list = preAssignable(sim);
  const vacant = sim.roomOrder
    .map((id) => sim.rooms[id])
    .filter((r) => r && r.status === "VACANT" && !r.broken);
  if (list.length === 0) return null;
  return (
    <div>
      <p className="text-sm uppercase tracking-widest text-wine">Préparer une chambre</p>
      <p className="text-sm text-sepia/70">
        Une chambre propre attribuée d&apos;avance : bonus à l&apos;arrivée (+
        {RULES.score.preAssigned} pts, client ravi).
      </p>
      <ul className="mt-1 space-y-1">
        {list.map((r) => {
          const held = r.roomId ? sim.rooms[r.roomId] : undefined;
          return (
            <li key={r.id} className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1">
                {r.guestName} ({RULES.rooms.label[r.roomType]})
              </span>
              {held ? (
                <>
                  <span className="text-teal">✓ {held.number}</span>
                  <SmallButton onClick={() => store.actions.preAssign(r.id, null)}>
                    Libérer
                  </SmallButton>
                </>
              ) : vacant.length === 0 ? (
                <span className="text-sm text-sepia/60">aucune chambre propre</span>
              ) : (
                vacant.map((room) =>
                  room ? (
                    <SmallButton
                      key={room.id}
                      onClick={() => store.actions.preAssign(r.id, room.id)}
                    >
                      {room.number}
                    </SmallButton>
                  ) : null,
                )
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------ staff board */

function EnergyBar({ value }: { value: number }) {
  const color = value > 60 ? "bg-[#5fbf6a]" : value > 30 ? "bg-gold" : "bg-[#c43c3c]";
  return (
    <span
      className="inline-block h-2 w-16 bg-sepia/20 align-middle"
      role="meter"
      aria-label="Énergie"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value)}
    >
      <span className={`block h-2 ${color}`} style={{ width: `${Math.max(4, value)}%` }} />
    </span>
  );
}

const SHIFT_LABEL: Record<Shift, string> = { morning: "Matin", evening: "Soir" };
const PRIORITY_LABEL: Record<keyof Employee["priorities"], string> = {
  escort: "Accompagner",
  publicAreas: "Parties communes",
  requests: "Demandes",
};

export function StaffBoard({ sim }: { sim: SimState }) {
  const store = useGameStore();
  const [shift, setShift] = useState<Shift>("morning");
  const employees = Object.values(sim.staff);
  const level = levelFor(sim.score);
  return (
    <div className="space-y-4">
      <section className="gui-paper p-4" aria-label="Équipe">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-sm uppercase tracking-widest text-wine">Équipe</p>
          <p className="text-sm text-sepia/80">
            Salaires : {money(salaries(sim))} / jour (payés à 23 h)
          </p>
        </div>
        {employees.length === 0 ? (
          <p className="text-lg">Vous êtes seule pour l&apos;instant.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {employees.map((e) => (
              <li key={e.id} className="border-b border-dashed border-sepia/20 pb-2 text-base">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-lg text-wine">
                    {e.name} · {RULES.staff.roles[e.role].label}
                  </span>
                  <span className="flex items-center gap-2 text-sm">
                    <EnergyBar value={e.energy} /> {money(e.salary)}/j
                  </span>
                </div>
                <p className="text-sepia/80">{taskText(sim, e)}</p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  {(["morning", "evening"] as Shift[]).map((s) => (
                    <SmallButton
                      key={s}
                      disabled={e.shift === s}
                      onClick={() => store.actions.setShift(e.id, s)}
                    >
                      {e.shift === s ? "● " : ""}
                      {SHIFT_LABEL[s]}
                    </SmallButton>
                  ))}
                  {(Object.keys(e.priorities) as (keyof Employee["priorities"])[])
                    .filter((key) =>
                      key === "escort"
                        ? e.role === "bellhop"
                        : key === "requests"
                          ? e.role === "bellhop"
                          : e.role === "housekeeper" || e.role === "maintenance",
                    )
                    .map((key) => (
                      <SmallButton
                        key={key}
                        onClick={() => store.actions.setPriority(e.id, key, !e.priorities[key])}
                      >
                        {e.priorities[key] ? "☑" : "☐"} {PRIORITY_LABEL[key]}
                      </SmallButton>
                    ))}
                  <SmallButton
                    title={`Indemnité : ${money(e.salary * RULES.staff.severanceDays)}`}
                    onClick={() => store.actions.fire(e.id)}
                  >
                    Licencier
                  </SmallButton>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Candidatures">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <p className="text-sm uppercase tracking-widest text-cream">
            Candidatures du jour {sim.day}
          </p>
          <span className="text-sm text-cream/80">Horaire proposé :</span>
          {(["morning", "evening"] as Shift[]).map((s) => (
            <SmallButton key={s} tone="dark" disabled={shift === s} onClick={() => setShift(s)}>
              {shift === s ? "● " : ""}
              {RULES.staff.shifts[s].label}
            </SmallButton>
          ))}
        </div>
        {sim.candidates.length === 0 ? (
          <p className="gui-paper p-3 text-lg">
            Pas de candidature aujourd&apos;hui : de nouvelles arrivent chaque matin.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-3">
            {sim.candidates.map((c, i) => (
              <div
                key={c.id}
                className={`px-3 py-2 text-base leading-5 text-sepia shadow-[0_0_0_2px_#1b1422,0_4px_0_0_rgb(0_0_0/0.3)] ${["bg-[#fff3a8]", "bg-[#cfe7f2]", "bg-[#f8c9d6]"][i % 3]} ${i % 2 ? "rotate-1" : "-rotate-1"}`}
              >
                <p className="text-lg text-wine">{c.name}</p>
                <p>{RULES.staff.roles[c.role].label}</p>
                <p className="mt-1 italic">« {c.pitch} »</p>
                <p className="mt-1">
                  Vitesse {Math.round(c.speed * 100)} % · amabilité{" "}
                  {Math.round(c.friendliness * 100)} %
                </p>
                <p>
                  Embauche {money(c.hireFee)} · {money(c.salary)}/j
                </p>
                <div className="mt-2">
                  <SmallButton
                    disabled={roleLockReason(sim, c.role) !== null || sim.money < c.hireFee}
                    title={roleLockReason(sim, c.role) ?? undefined}
                    onClick={() => store.actions.hire(c.id, shift)}
                  >
                    Embaucher
                  </SmallButton>
                </div>
              </div>
            ))}
          </div>
        )}
        <p className="mt-3 text-sm text-cream/80">
          Postes :{" "}
          {ROLE_ORDER.map((role) => {
            const lock = roleLockReason(sim, role);
            return `${RULES.staff.roles[role].label}${lock ? ` (${lock.toLowerCase()})` : ""}`;
          }).join(" · ")}
          . Niveau actuel : {level}. Un employé gagne la moitié des points d&apos;une tâche.
        </p>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------ office computer */

type Tab = "finances" | "travaux" | "chambres" | "fournitures" | "serveur";

/* ------------------------------------------------------ hotel server (API) */

const SERVER_ROOM_LABEL: Record<RoomStatus, string> = {
  VACANT: "libres",
  RESERVED: "réservées",
  OCCUPIED: "occupées",
  DIRTY: "sales",
  CLEANING: "en ménage",
  MAINTENANCE: "en maintenance",
  OUT_OF_ORDER: "hors service",
};

const LINK_LABEL = { online: "en ligne", connecting: "connexion…", offline: "hors ligne" };

type Load =
  | { state: "loading" }
  | { state: "empty" }
  | { state: "error"; message: string }
  | { state: "ready"; data: HotelOverview };

type OverviewLoader = (signal: AbortSignal) => Promise<HotelOverview | null>;

/**
 * Data stored by the backend (GET /hotels, /rooms, /reservations, /hotel-day,
 * /scoring, /constructions): the hotel being played when the game is online.
 * Read-only; refreshed after each save.
 */
export function ServerHotel({ load }: { load?: OverviewLoader }) {
  const store = useGameStore();
  const link = useGameState((s) => s.server);
  const online = useGameState((s) => s.account !== null);
  const savedOnline = useGameState((s) => (s.account ? s.lastSavedAt : null));
  const [result, setResult] = useState<Load>({ state: "loading" });
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    // A refresh keeps the previous figures on screen until the new ones arrive.
    setResult((shown) => (shown.state === "ready" ? shown : { state: "loading" }));
    const request = load
      ? load(controller.signal)
      : fetchHotelOverview(undefined, controller.signal, store.serverHotelId());
    request.then(
      (data) => {
        if (!controller.signal.aborted)
          setResult(data ? { state: "ready", data } : { state: "empty" });
      },
      (error: unknown) => {
        if (!controller.signal.aborted)
          setResult({ state: "error", message: getUserMessage(error) });
      },
    );
    return () => controller.abort();
  }, [load, attempt, store, savedOnline]);

  return (
    <div className="space-y-1 text-lg leading-6" aria-live="polite">
      <p>
        &gt; Événements en direct (WebSocket) :{" "}
        {online ? LINK_LABEL[link] : "réservés aux parties en ligne"}
      </p>
      {result.state === "loading" ? <p>&gt; Chargement des données du serveur…</p> : null}
      {result.state === "empty" ? <p>&gt; Le serveur ne contient encore aucun hôtel.</p> : null}
      {result.state === "error" ? (
        <p className="text-gold-light">&gt; Serveur indisponible : {result.message}</p>
      ) : null}
      {result.state === "ready" ? <ServerData data={result.data} /> : null}
      {result.state !== "loading" ? (
        <SmallButton tone="dark" onClick={retry}>
          Actualiser
        </SmallButton>
      ) : null}
    </div>
  );
}

function ServerData({ data }: { data: HotelOverview }) {
  const { hotel, day, score } = data;
  const statuses = Object.entries(data.roomsByStatus) as [RoomStatus, number][];
  const active = data.reservations.filter(
    (r) => r.status === "PENDING" || r.status === "CONFIRMED" || r.status === "CHECKED_IN",
  ).length;
  return (
    <>
      <p className="flex items-center gap-2">
        &gt; {hotel.name} · <Stars value={hotel.stars} /> · réputation {hotel.reputationScore}/100
      </p>
      <p>
        &gt; Budget : {money(hotel.budget, hotel.currency)} · occupation {data.occupancy} %
      </p>
      <p>
        &gt; Chambres ({data.rooms.length}) :{" "}
        {statuses.length === 0
          ? "aucune"
          : statuses.map(([status, n]) => `${n} ${SERVER_ROOM_LABEL[status]}`).join(", ")}
      </p>
      <p>
        &gt; Réservations : {data.reservations.length} au total, {active} en cours
      </p>
      <p>
        &gt;{" "}
        {day
          ? `Journée du ${day.date.slice(0, 10)} : recettes ${money(day.revenue, hotel.currency)}, dépenses ${money(day.expense, hotel.currency)}, ${day.guestCount} client(s)`
          : "Aucune journée clôturée pour l'instant."}
      </p>
      <p>
        &gt; Travaux et achats :{" "}
        {data.constructions.length === 0
          ? "aucun"
          : data.constructions
              .map((c) => (c.status === "COMPLETED" ? c.label : `${c.label} (jour ${c.readyDay})`))
              .join(", ")}
      </p>
      <p>
        &gt; Score {score.score} · niveau {score.level} · satisfaction {score.guestSatisfaction}/100
      </p>
    </>
  );
}

function Finances({ sim }: { sim: SimState }) {
  const revenue = sim.today.revenue.reduce((a, l) => a + l.amount, 0);
  const expenses = sim.today.expenses.reduce((a, l) => a + l.amount, 0);
  const charges = RULES.costs.chargePerRoomPerDay * sim.roomOrder.length;
  return (
    <div className="space-y-1 text-lg leading-6">
      <p>&gt; Trésorerie : {money(sim.money)}</p>
      <p>
        &gt; Aujourd&apos;hui : +{money(revenue)} / −{money(expenses)}
      </p>
      <p>
        &gt; À payer ce soir : charges {money(charges)} ({sim.roomOrder.length} chambres) · salaires{" "}
        {money(salaries(sim))}
      </p>
      <p>
        &gt; Linge : {sim.laundry.clean} propre(s), {sim.laundry.dirty} sale(s) · produits
        d&apos;accueil : {sim.stock.amenities}
      </p>
      <p className="flex items-center gap-2">
        &gt; Réputation : <Stars value={sim.stars} /> · niveau {levelFor(sim.score)} ({sim.score}{" "}
        pts)
      </p>
      {sim.negativeDays > 0 ? (
        <p className="text-gold-light">
          &gt; ATTENTION : trésorerie négative au dernier bilan. Encore un et c&apos;est la
          faillite.
        </p>
      ) : null}
      {sim.history.length > 0 ? (
        <>
          <p className="mt-2">&gt; Derniers jours :</p>
          <ul className="text-base">
            {sim.history.slice(-5).map((d) => (
              <li key={d.day}>
                [J{d.day}] résultat {money(d.revenue - d.expenses)} · satisfaction {d.satisfaction}{" "}
                · {d.arrivals} arrivée(s)
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}

function CatalogRow({ entry, sim }: { entry: CatalogEntry; sim: SimState }) {
  const store = useGameStore();
  const { item } = entry;
  const status =
    entry.state === "built"
      ? "construit"
      : entry.state === "works"
        ? "travaux cette nuit"
        : entry.state === "locked"
          ? (entry.reason ?? "verrouillé").toLowerCase()
          : item.works
            ? "prêt demain matin"
            : "immédiat";
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-2 border-b border-screen-dim/30 py-1">
      <span className="min-w-0 flex-1">
        <span className={entry.state === "available" ? "text-screen" : "text-screen-dim"}>
          {item.label}
        </span>{" "}
        <span className="text-base text-screen-dim">— {item.description}</span>
      </span>
      <span className="flex items-center gap-2 text-base">
        <span className="text-gold-light">{money(item.cost)}</span>
        <span className="text-screen-dim">[{status}]</span>
        {entry.state === "available" ? (
          <SmallButton
            tone="dark"
            disabled={sim.money < item.cost}
            onClick={() => store.actions.build(entry.id)}
          >
            Commander
          </SmallButton>
        ) : null}
      </span>
    </li>
  );
}

function Works({ sim }: { sim: SimState }) {
  const entries = catalog(sim).filter((e) => e.item.kind !== "decoration");
  const decorations = catalog(sim).filter((e) => e.item.kind === "decoration");
  // Built items go to the end, then locked ones.
  const order = { available: 0, works: 1, locked: 2, built: 3 } as const;
  const sort = (a: CatalogEntry, b: CatalogEntry) => order[a.state] - order[b.state];
  return (
    <div className="max-h-[46vh] overflow-y-auto pr-2 text-lg leading-6">
      <ul>
        {[...entries].sort(sort).map((e) => (
          <CatalogRow key={e.id} entry={e} sim={sim} />
        ))}
      </ul>
      <p className="mt-3">
        &gt; Décoration (+1 satisfaction à l&apos;arrivée par élément, 5 max) :
      </p>
      <ul>
        {[...decorations].sort(sort).map((e) => (
          <CatalogRow key={e.id} entry={e} sim={sim} />
        ))}
      </ul>
    </div>
  );
}

function Rooms({ sim }: { sim: SimState }) {
  const store = useGameStore();
  return (
    <div className="text-lg leading-6">
      <p>
        &gt; Rénover une chambre Standard en Supérieure ({money(RULES.upgrade.cost)}, niveau{" "}
        {RULES.upgrade.level}) : {money(RULES.rooms.price.SUPERIOR)} la nuit au lieu de{" "}
        {money(RULES.rooms.price.STANDARD)}. Chambre fermée {RULES.upgrade.days} jour.
      </p>
      <ul className="mt-2">
        {sim.roomOrder.map((id) => {
          const room = sim.rooms[id];
          if (!room) return null;
          const blocker = upgradeBlocker(sim, id);
          return (
            <li
              key={id}
              className="flex items-center justify-between gap-2 border-b border-screen-dim/30 py-1"
            >
              <span className="flex items-center gap-2">
                <span aria-hidden="true" className={`size-2.5 ${STATUS_COLOR[room.status]}`} />
                Chambre {room.number} · {RULES.rooms.label[room.type]} ·{" "}
                {STATUS_LABEL[room.status].toLowerCase()}
              </span>
              {room.type === "STANDARD" ? (
                <SmallButton
                  tone="dark"
                  disabled={blocker !== null}
                  title={blocker ?? undefined}
                  onClick={() => store.actions.upgradeRoom(id)}
                >
                  Rénover
                </SmallButton>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Supplies({ sim }: { sim: SimState }) {
  const store = useGameStore();
  const linen = RULES.stock.linenLot;
  const amenities = RULES.stock.amenitiesLot;
  return (
    <div className="space-y-2 text-lg leading-6">
      <p>
        &gt; Linge : {sim.laundry.clean} kit(s) propre(s), {sim.laundry.dirty} sale(s)
        {sim.laundry.washing ? `, ${sim.laundry.washing.count} en machine` : ""}
        {sim.washerBroken ? " — LAVE-LINGE EN PANNE" : ""}
      </p>
      <p className="flex flex-wrap items-center gap-2">
        &gt; {linen.kits} kits de linge neuf — {money(linen.cost)}
        <SmallButton tone="dark" onClick={() => store.actions.buyStock("linen")}>
          Acheter
        </SmallButton>
      </p>
      <p>&gt; Produits d&apos;accueil en stock : {sim.stock.amenities}</p>
      <p className="flex flex-wrap items-center gap-2">
        &gt; Lot de {amenities.units} produits d&apos;accueil — {money(amenities.cost)}
        <SmallButton tone="dark" onClick={() => store.actions.buyStock("amenities")}>
          Acheter
        </SmallButton>
      </p>
    </div>
  );
}

export function OfficeComputer({ sim }: { sim: SimState }) {
  const [tab, setTab] = useState<Tab>("finances");
  const tabs: [Tab, string][] = [
    ["finances", "Finances"],
    ["travaux", "Travaux et achats"],
    ["chambres", "Chambres"],
    ["fournitures", "Fournitures"],
    ["serveur", "Serveur"],
  ];
  return (
    <div className="mt-3">
      <div role="tablist" aria-label="Modules" className="mb-3 flex flex-wrap gap-1.5">
        {tabs.map(([id, label], i) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`px-2 py-0.5 text-lg outline-none focus-visible:ring-2 focus-visible:ring-gold ${tab === id ? "bg-screen text-ink" : "bg-black/30 text-screen hover:bg-screen-dim"}`}
          >
            [{i + 1}] {label}
          </button>
        ))}
      </div>
      {tab === "finances" ? <Finances sim={sim} /> : null}
      {tab === "travaux" ? <Works sim={sim} /> : null}
      {tab === "chambres" ? <Rooms sim={sim} /> : null}
      {tab === "fournitures" ? <Supplies sim={sim} /> : null}
      {tab === "serveur" ? <ServerHotel /> : null}
    </div>
  );
}

/* ------------------------------------------------------------ rules notebook */

/** The owner's notebook: every rule of the game, generated from RULES. */
export function RulesNotebook({ compact = false }: { compact?: boolean }) {
  const r = RULES;
  const pts = (n: number) => `${n > 0 ? "+" : ""}${n} pts`;
  const sections: [string, string[]][] = [
    [
      "La journée",
      [
        `L'hôtel ouvre à ${formatClock(r.time.dayStart)} et le bilan tombe à ${formatClock(r.time.dayEnd)}. Une minute de jeu dure une seconde (T : accélérer).`,
        `Les clients arrivent entre ${formatClock(r.time.arrivalsFrom)} et ${formatClock(r.time.arrivalsTo)} ; les départs ont lieu le matin.`,
        `Charges : ${money(r.costs.chargePerRoomPerDay)} par chambre et par jour. Faillite après ${r.bankruptcy.negativeDays} bilans négatifs de suite.`,
      ],
    ],
    [
      "Réception",
      [
        `Prix par nuit : Standard ${money(r.rooms.price.STANDARD)}, Supérieure ${money(r.rooms.price.SUPERIOR)}, Suite ${money(r.rooms.price.SUITE)}.`,
        `Enregistrement ${pts(r.score.checkIn)}, accueil rapide ${pts(r.score.checkInFast)}, chambre préparée d'avance ${pts(r.score.preAssigned)}, départ ${pts(r.score.checkOut)}.`,
        `Pas de chambre prête : salon (patience ${r.patience.lounge} min, ${pts(r.score.roomNotReady)} pour une réservation) ou refus. Réservation non honorée : ${money(r.costs.compensation)} de dédommagement et ${pts(r.score.reservationCancelled)}.`,
        `Pourboire de ${Math.round(r.tip.share * 100)} % au-dessus de ${r.tip.threshold} de satisfaction ; sous ${r.discountAskBelow}, le client demande une remise.`,
      ],
    ],
    [
      "Ménage",
      [
        "Une chambre libérée : défaire le lit, refaire avec du linge propre, serviettes, lavabo, produits d'accueil, toilettes, douche, bureau, déchets.",
        `Puis inspection à la porte : chambre prête ${pts(r.score.roomCleaned)}, inspection parfaite ${pts(r.score.inspectionPerfect)}.`,
        `Un kit de linge couvre ${r.housekeeping.linenUses / 2} chambre (${r.housekeeping.linenUsesWithCart / 2} avec le chariot). Lessive : ${money(r.costs.linenWash)} par kit, ${r.housekeeping.washMinutes} min.`,
        `Toilettes publiques ${pts(r.score.wcCleaned)}, déchets du hall ${pts(r.score.lobbyTrash)}.`,
      ],
    ],
    [
      "Clients et réputation",
      [
        `Demande servie ${pts(r.score.requestServed)} (+${r.score.requestOnTime} dans les temps), oubliée ${pts(r.score.requestExpired)}.`,
        `Note du jour = ${r.rating.weights.satisfaction * 100} % satisfaction + ${r.rating.weights.cleanliness * 100} % propreté + ${r.rating.weights.service * 100} % service ; les étoiles bougent d'une demi au plus par jour.`,
        `Niveaux : ${r.levels.map((l, i) => `${i + 1} = ${l}`).join(", ")} points. Trois objectifs du jour rapportent points et primes.`,
      ],
    ],
    [
      "Personnel et travaux",
      [
        `Une recrue arrive le lendemain matin ; salaires payés à 23 h ; licenciement : ${r.staff.severanceDays} jour de salaire. Une tâche faite par un employé rapporte ${r.score.staffShare * 100} % des points.`,
        "Les travaux se commandent à l'ordinateur du bureau et sont prêts le lendemain matin.",
        `Restaurant : repas ${money(r.restaurant.dishes[0]?.price ?? 0)}, boisson ${money(r.restaurant.drink.price)}, service de ${formatClock(r.restaurant.dinnerFrom)} à ${formatClock(r.restaurant.dinnerTo)}.`,
      ],
    ],
  ];
  return (
    <div className={`space-y-3 ${compact ? "text-base leading-5" : "text-lg leading-6"}`}>
      {sections.map(([title, lines]) => (
        <section key={title}>
          <p className="text-sm uppercase tracking-widest text-wine">{title}</p>
          <ul className="mt-1 space-y-1">
            {lines.map((line) => (
              <li key={line} className="flex gap-2">
                <span aria-hidden="true" className="mt-2 size-1.5 flex-none bg-wine" />
                {line}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
