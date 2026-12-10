import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, BedDouble, LogIn, LogOut } from "lucide-react";

import { Badge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import {
  demoEmployees,
  demoTransactions,
  getRoomStatusCounts,
  getTodayMovements,
  type DemoRoomView,
} from "@/lib/demo/hotel";
import { formatEurosExact, formatPercent, formatSignedEuros } from "@/lib/utils/format";
import { LOYALTY_LABELS, ROLE_LABELS, ROOM_STATUS_STYLES } from "@/features/rooms/room-status";
import { cn } from "@/lib/utils/cn";

/** Distribution of the 24 rooms by status, with a link to the rooms screen. */
export function RoomStatusOverview({ rooms }: { rooms: readonly DemoRoomView[] }) {
  const counts = getRoomStatusCounts();
  const total = rooms.length;

  return (
    <Card>
      <CardHeader
        title="État des chambres"
        description={`${total} chambres réparties sur 3 étages`}
        action={
          <Link
            href="/chambres"
            className="rounded-lg px-2 py-1 text-sm font-medium text-brass-strong hover:bg-brass-soft"
          >
            Voir le détail
          </Link>
        }
      />
      <CardBody className="space-y-3">
        {counts.map(({ status, count }) => {
          const style = ROOM_STATUS_STYLES[status];
          return (
            <div key={status} className="flex items-center gap-3">
              <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-sm", style.dotClass)} />
              <span className="w-28 shrink-0 text-sm text-ink">{style.label}</span>
              <ProgressBar
                value={count}
                max={total}
                tone={
                  status === "VACANT"
                    ? "success"
                    : status === "OCCUPIED"
                      ? "danger"
                      : status === "RESERVED"
                        ? "warning"
                        : status === "CLEANING"
                          ? "info"
                          : "brass"
                }
                label={`${style.label} : ${count} chambres`}
                className="flex-1"
              />
              <span className="w-8 shrink-0 text-right font-mono text-sm tabular-nums text-ink-muted">
                {count}
              </span>
            </div>
          );
        })}
      </CardBody>
    </Card>
  );
}

/** Arrivals and departures of the current game day. */
export function TodayMovements() {
  const { arrivals, departures } = getTodayMovements();

  return (
    <Card>
      <CardHeader title="Mouvements du jour" description="Arrivées et départs à traiter" />
      <CardBody className="space-y-5">
        <section aria-labelledby="arrivals-heading">
          <h3
            id="arrivals-heading"
            className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted"
          >
            <LogIn aria-hidden="true" className="size-4 text-success" />
            Arrivées ({arrivals.length})
          </h3>
          <ul className="mt-3 space-y-2">
            {arrivals.map((reservation) => (
              <li
                key={reservation.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface-muted/60 px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">{reservation.guestName}</p>
                  <p className="text-xs text-ink-muted">
                    Ch. {reservation.roomNumber} · {reservation.guests} pers. ·{" "}
                    {LOYALTY_LABELS[reservation.loyalty]}
                  </p>
                </div>
                <Badge tone={reservation.status === "CONFIRMED" ? "success" : "neutral"}>
                  {reservation.status === "CONFIRMED" ? "Confirmée" : "En attente"}
                </Badge>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="departures-heading">
          <h3
            id="departures-heading"
            className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted"
          >
            <LogOut aria-hidden="true" className="size-4 text-warning" />
            Départs ({departures.length})
          </h3>
          <ul className="mt-3 space-y-2">
            {departures.map((reservation) => (
              <li
                key={reservation.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface-muted/60 px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">{reservation.guestName}</p>
                  <p className="text-xs text-ink-muted">Ch. {reservation.roomNumber}</p>
                </div>
                <span className="font-mono text-xs text-ink-muted">
                  {formatEurosExact(reservation.totalCents)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </CardBody>
    </Card>
  );
}

/** Staff fatigue and workload — the management side of the game. */
export function TeamLoad() {
  return (
    <Card>
      <CardHeader
        title="Équipe en service"
        description="Fatigue et charge de travail"
        action={
          <Badge tone="brass">
            <BedDouble aria-hidden="true" className="size-3" />
            {demoEmployees.reduce((sum, e) => sum + e.tasksOpen, 0)} tâches ouvertes
          </Badge>
        }
      />
      <CardBody>
        <ul className="divide-y divide-line">
          {demoEmployees.map((employee) => (
            <li key={employee.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
              <span
                aria-hidden="true"
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-night text-xs font-semibold text-white"
              >
                {employee.name
                  .split(" ")
                  .map((part) => part[0])
                  .join("")}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink">{employee.name}</p>
                <p className="text-xs text-ink-muted">
                  {ROLE_LABELS[employee.role]} · {employee.shift}
                </p>
              </div>
              <div className="w-24 shrink-0">
                <ProgressBar
                  value={employee.fatigue}
                  tone={employee.fatigue > 65 ? "danger" : employee.fatigue > 45 ? "warning" : "success"}
                  label={`Fatigue de ${employee.name}`}
                  valueLabel={formatPercent(employee.fatigue)}
                />
                <p className="mt-1 text-right text-[0.625rem] text-ink-subtle">
                  fatigue {formatPercent(employee.fatigue)}
                </p>
              </div>
              <span className="w-10 shrink-0 text-right font-mono text-xs tabular-nums text-ink-muted">
                {employee.tasksOpen}/{employee.tasksDone + employee.tasksOpen}
              </span>
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
}

/** Today's cash flow, newest first. */
export function RecentTransactions() {
  return (
    <Card>
      <CardHeader title="Dernières transactions" description="Journée en cours" />
      <CardBody>
        <ul className="divide-y divide-line">
          {demoTransactions.map((transaction) => {
            const income = transaction.type === "INCOME";
            return (
              <li key={transaction.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-full",
                    income ? "bg-success/10 text-success" : "bg-danger/10 text-danger",
                  )}
                >
                  {income ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-ink">{transaction.label}</p>
                  <p className="font-mono text-[0.6875rem] text-ink-subtle">
                    {transaction.at} · {transaction.reference}
                  </p>
                </div>
                <span
                  className={cn(
                    "shrink-0 font-mono text-sm tabular-nums",
                    income ? "text-success" : "text-danger",
                  )}
                >
                  {formatSignedEuros(income ? transaction.amountCents : -transaction.amountCents)}
                </span>
              </li>
            );
          })}
        </ul>
      </CardBody>
    </Card>
  );
}
