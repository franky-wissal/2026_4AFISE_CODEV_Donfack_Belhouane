import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Gamepad2, Radio, Star } from "lucide-react";

import { Badge } from "@/components/ui/Badge";
import {
  demoHotel,
  demoRooms,
  DEMO_TODAY,
  getDashboardSummary,
} from "@/lib/demo/hotel";
import { ROOM_STATUS_STYLES } from "@/features/rooms/room-status";
import { formatEuros, formatLongDate, formatPercent } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

/**
 * Game-style lobby shown above the management numbers: day, live status,
 * hotel identity and a shortcut into the animated 2D hotel. Figures come from
 * the demo selectors, exactly like the rest of the dashboard.
 */
export function DashboardHero() {
  const summary = getDashboardSummary();
  const netCents = summary.revenueTodayCents - summary.expenseTodayCents;

  return (
    <section className="relative mb-6 overflow-hidden rounded-card border border-night-line bg-night text-white shadow-raised">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full bg-brass/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #f8f6f1 1px, transparent 1px), linear-gradient(to bottom, #f8f6f1 1px, transparent 1px)",
          backgroundSize: "34px 34px",
        }}
      />

      <div className="relative p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="min-w-0 max-w-2xl flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-brass">
                <span className="size-1.5 animate-pulse rounded-full bg-success" />
                Jour {demoHotel.day} · Service du matin
              </p>
              <Badge tone="brass" className="bg-brass/15 text-brass-soft ring-brass/30">
                Données de démonstration
              </Badge>
            </div>

            <h1 className="mt-2 font-display text-2xl leading-tight text-white sm:text-3xl">
              Le Grand Empire, en direct
            </h1>
            <p className="mt-1 text-xs text-white/45">
              {demoHotel.city} · {demoHotel.stars} étoiles · {formatLongDate(DEMO_TODAY)}
            </p>
            <p className="mt-3 max-w-xl text-sm text-white/70">
              {summary.occupiedRooms} chambres occupées, {summary.arrivalsToday} arrivées et{" "}
              {summary.openTasks} tâches en cours. Entrez dans l&apos;hôtel pour suivre les équipes
              étage par étage.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Link
                href="/plan"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-brass px-4 text-sm font-semibold text-night transition hover:bg-brass-soft"
              >
                <Gamepad2 aria-hidden="true" className="size-4" />
                Entrer dans l&apos;hôtel
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
              <Link
                href="/reservations"
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/20 px-4 text-sm font-medium text-white/85 transition hover:bg-white/10"
              >
                Voir les arrivées
              </Link>
            </div>
          </div>

          <div className="w-full max-w-xs shrink-0 sm:w-72">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-brass">
                  <Radio aria-hidden="true" className="size-3" />
                  Plan du jour
                </p>
                <p className="font-mono text-[10px] text-white/45">24 chambres</p>
              </div>

              <div className="mt-2 grid grid-cols-8 gap-1">
                {demoRooms.map((room) => (
                  <span
                    key={room.id}
                    title={`Chambre ${room.number} · ${
                      ROOM_STATUS_STYLES[room.status].label
                    }`}
                    className={cn(
                      "h-2.5 rounded-[2px] ring-1 ring-inset ring-white/10",
                      ROOM_STATUS_STYLES[room.status].dotClass,
                    )}
                  />
                ))}
              </div>

              <div className="mt-3 flex items-center justify-between text-[10px] text-white/50">
                <span>
                  {summary.occupiedRooms}/{summary.sellableRooms} occupées
                </span>
                <span className="font-mono text-brass-soft">
                  {formatPercent(summary.occupancyRate)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 grid max-w-lg grid-cols-3 gap-2 border-t border-white/10 pt-3">
          <HeroMetric
            label="Résultat du jour"
            value={formatEuros(netCents)}
            tone={netCents >= 0 ? "text-success" : "text-danger"}
          />
          <HeroMetric
            label="Réputation"
            value={`${demoHotel.reputationScore}/100`}
            icon={<Star aria-hidden="true" className="size-3 text-brass" />}
          />
          <HeroMetric label="Budget" value={formatEuros(demoHotel.budgetCents)} />
        </div>
      </div>
    </section>
  );
}

function HeroMetric({
  label,
  value,
  tone,
  icon,
}: {
  label: string;
  value: string;
  tone?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <p className="truncate text-[9px] uppercase tracking-[0.16em] text-white/40">{label}</p>
      <p className={cn("mt-0.5 flex items-center gap-1 font-mono text-sm text-white", tone)}>
        {icon}
        <span className="truncate">{value}</span>
      </p>
    </div>
  );
}
