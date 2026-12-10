import { CalendarCheck, LogIn, LogOut, Users } from "lucide-react";

import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import {
  DEMO_TODAY,
  demoReservations,
  getTodayMovements,
  type DemoReservationView,
} from "@/lib/demo/hotel";
import { formatDay, formatEurosExact } from "@/lib/utils/format";
import { LOYALTY_LABELS } from "@/features/rooms/room-status";

const STATUS_META: Record<DemoReservationView["status"], { label: string; tone: BadgeTone }> = {
  PENDING: { label: "En attente", tone: "warning" },
  CONFIRMED: { label: "Confirmée", tone: "success" },
  CHECKED_IN: { label: "En séjour", tone: "info" },
  CHECKED_OUT: { label: "Terminée", tone: "neutral" },
  CANCELLED: { label: "Annulée", tone: "danger" },
  NO_SHOW: { label: "No-show", tone: "danger" },
};

/**
 * Reservations board. Read-only for now: check-in / check-out are mutations and
 * must go through the domain (POST /api/check-in, POST /api/check-out), so the
 * buttons stay disabled until the backend is reachable.
 */
export function ReservationsBoard() {
  const { arrivals, departures } = getTodayMovements();
  const nights = demoReservations.reduce(
    (sum, r) => sum + nightsBetween(r.checkIn, r.checkOut),
    0,
  );
  const revenue = demoReservations
    .filter((r) => r.status === "CONFIRMED" || r.status === "CHECKED_IN")
    .reduce((sum, r) => sum + r.totalCents, 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard
          icon={LogIn}
          label="Arrivées du jour"
          value={String(arrivals.length)}
          hint="Réservations confirmées ou en attente"
          tone="text-success"
        />
        <MetricCard
          icon={LogOut}
          label="Départs du jour"
          value={String(departures.length)}
          hint="Clients encore en séjour ce matin"
          tone="text-warning"
        />
        <MetricCard
          icon={CalendarCheck}
          label="Chiffre attendu"
          value={formatEurosExact(revenue)}
          hint={`${demoReservations.length} réservations · ${nights} nuits`}
          tone="text-ink"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <MovementCard
          title="Arrivées à traiter"
          description="Préparer les chambres et l'accueil"
          reservations={arrivals}
          actionLabel="Check-in"
          emptyLabel="Aucune arrivée prévue aujourd'hui."
        />
        <MovementCard
          title="Départs à traiter"
          description="Facturer et remettre les chambres au ménage"
          reservations={departures}
          actionLabel="Check-out"
          emptyLabel="Aucun départ prévu aujourd'hui."
        />
      </div>

      <Card>
        <CardHeader
          title="Toutes les réservations"
          description={`Journée du ${formatDay(DEMO_TODAY)} · ${demoReservations.length} dossiers`}
        />
        <CardBody className="pt-2">
          <ul className="divide-y divide-line">
            {demoReservations.map((reservation) => {
              const meta = STATUS_META[reservation.status];
              return (
                <li
                  key={reservation.id}
                  className="flex flex-col gap-2 py-3 first:pt-1 sm:flex-row sm:items-center sm:gap-4"
                >
                  <div className="min-w-0 sm:w-40">
                    <p className="truncate text-sm font-medium text-ink">{reservation.guestName}</p>
                    <p className="font-mono text-[0.6875rem] text-ink-subtle">
                      {reservation.reference}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted sm:flex-1">
                    <span className="inline-flex items-center gap-1.5">
                      <Users aria-hidden="true" className="size-3.5" />
                      {reservation.guests} pers.
                    </span>
                    <span>
                      Ch. <span className="font-medium text-ink">{reservation.roomNumber}</span>
                    </span>
                    <span>
                      {formatDay(reservation.checkIn)} → {formatDay(reservation.checkOut)}
                    </span>
                    <span className="text-ink-subtle">{LOYALTY_LABELS[reservation.loyalty]}</span>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <span className="font-mono text-sm tabular-nums text-ink">
                      {formatEurosExact(reservation.totalCents)}
                    </span>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </div>
                </li>
              );
            })}
          </ul>

          <p className="mt-4 rounded-lg border border-line bg-surface-muted/60 p-3 text-xs text-ink-muted">
            Le check-in et le check-out déclenchent des transitions de chambre : ils passent par
            le domaine (<code>POST /api/check-in</code>, <code>POST /api/check-out</code>) et
            seront activés quand l&apos;API sera branchée.
          </p>
        </CardBody>
      </Card>
    </div>
  );
}

function MovementCard({
  title,
  description,
  reservations,
  actionLabel,
  emptyLabel,
}: {
  title: string;
  description: string;
  reservations: readonly DemoReservationView[];
  actionLabel: string;
  emptyLabel: string;
}) {
  return (
    <Card>
      <CardHeader title={title} description={description} />
      <CardBody>
        {reservations.length === 0 ? (
          <p className="text-sm text-ink-muted">{emptyLabel}</p>
        ) : (
          <ul className="space-y-2">
            {reservations.map((reservation) => (
              <li
                key={reservation.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface-muted/60 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">{reservation.guestName}</p>
                  <p className="text-xs text-ink-muted">
                    Ch. {reservation.roomNumber} · {reservation.guests} pers. ·{" "}
                    {nightsBetween(reservation.checkIn, reservation.checkOut)} nuit
                    {nightsBetween(reservation.checkIn, reservation.checkOut) > 1 ? "s" : ""}
                  </p>
                </div>
                <span className="shrink-0 rounded-md border border-line px-2.5 py-1 text-xs font-medium text-ink-subtle">
                  {actionLabel}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: typeof LogIn;
  label: string;
  value: string;
  hint: string;
  tone: string;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-ink-muted">{label}</p>
        <Icon aria-hidden="true" className={`size-4 ${tone}`} />
      </div>
      <p className="mt-2 font-display text-2xl tabular-nums text-ink">{value}</p>
      <p className="mt-1 text-xs text-ink-subtle">{hint}</p>
    </Card>
  );
}

/** Inclusive of the check-in night, exclusive of the check-out day. */
function nightsBetween(checkIn: string, checkOut: string): number {
  const start = new Date(`${checkIn}T12:00:00`).getTime();
  const end = new Date(`${checkOut}T12:00:00`).getTime();
  return Math.max(1, Math.round((end - start) / 86_400_000));
}
