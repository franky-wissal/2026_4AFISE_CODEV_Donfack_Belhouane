"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BedDouble, ClipboardList, Gamepad2, Sparkles, UserRound } from "lucide-react";

import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { HotelMapCanvas, type HotelGameStats } from "@/features/game/components/HotelMapCanvas";
import {
  demoHotel,
  demoReservations,
  demoRooms,
  demoTasks,
  getDashboardSummary,
  type DemoRoomView,
} from "@/lib/demo/hotel";
import { formatDay, formatEuros, formatPercent } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import {
  LOYALTY_LABELS,
  ROOM_STATUS_ORDER,
  ROOM_STATUS_STYLES,
  TASK_STATUS_LABELS,
} from "@/features/rooms/room-status";
import type { MapRoom, MapWalker } from "@/phaser/types";

/** Stable list handed to Phaser: rebuilt only if the dataset itself changes. */
const MAP_ROOMS: MapRoom[] = demoRooms.map(
  ({ id, number, floor, status, typeName, guestName, cleanliness, pricePerNightCents }) => ({
    id,
    number,
    floor,
    status,
    typeName,
    guestName,
    cleanliness,
    pricePerNightCents,
  }),
);

/**
 * Cosmetic roster: who may be seen walking on the map. Built from the demo
 * dataset, but it does not derive any business value — the scene only uses it
 * to animate characters and narrate the hall.
 */
function buildWalkers(): MapWalker[] {
  const walkers: MapWalker[] = [];

  for (const room of demoRooms) {
    if (room.status === "OCCUPIED" && room.guestName) {
      walkers.push({ kind: "guest", roomId: room.id, label: room.guestName });
      continue;
    }

    if (room.status === "RESERVED") {
      const reservation = demoReservations.find(
        (candidate) =>
          candidate.roomNumber === room.number &&
          (candidate.status === "CONFIRMED" || candidate.status === "PENDING"),
      );
      walkers.push({
        kind: "guest",
        roomId: room.id,
        label: reservation?.guestName ?? `Arrivée chambre ${room.number}`,
      });
      continue;
    }

    if (room.status === "CLEANING" || room.status === "DIRTY") {
      const task = demoTasks.find(
        (candidate) =>
          candidate.roomNumber === room.number &&
          candidate.type === "CLEAN_ROOM" &&
          candidate.status !== "COMPLETED" &&
          candidate.status !== "CANCELLED",
      );
      walkers.push({
        kind: "housekeeper",
        roomId: room.id,
        label: task?.employeeName ?? "Équipe d'entretien",
      });
      continue;
    }

    if (room.status === "MAINTENANCE") {
      const task = demoTasks.find(
        (candidate) =>
          candidate.roomNumber === room.number && candidate.type === "FIX_MAINTENANCE",
      );
      walkers.push({
        kind: "maintenance",
        roomId: room.id,
        label: task?.employeeName ?? "Maintenance",
      });
    }
  }

  return walkers;
}

const MAP_WALKERS = buildWalkers();

const OPEN_TASKS = demoTasks.filter(
  (task) => task.status === "IN_PROGRESS" || task.status === "PENDING",
);

const TASK_TONES: Record<string, BadgeTone> = {
  PENDING: "warning",
  IN_PROGRESS: "info",
  COMPLETED: "success",
  CANCELLED: "neutral",
};

const summary = getDashboardSummary();
const GAME_STATS: HotelGameStats = {
  day: demoHotel.day,
  budgetCents: demoHotel.budgetCents,
  reputation: demoHotel.reputationScore,
  occupancyRate: summary.occupancyRate,
  occupiedRooms: summary.occupiedRooms,
  sellableRooms: summary.sellableRooms,
};

/**
 * Interactive game view: the animated Phaser hotel on the left, the room sheet
 * on the right. Selection lives here, not in the scene — the scene only emits
 * clicks and cosmetic walker arrivals.
 */
export function PlanExplorer() {
  const [selectedId, setSelectedId] = useState<string>(demoRooms[0]?.id ?? "");
  const selected = demoRooms.find((room) => room.id === selectedId) ?? null;

  const counts = useMemo(() => {
    const byStatus = new Map<string, number>();
    for (const room of demoRooms) {
      byStatus.set(room.status, (byStatus.get(room.status) ?? 0) + 1);
    }
    return byStatus;
  }, []);

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="space-y-4">
        <HotelMapCanvas
          rooms={MAP_ROOMS}
          walkers={MAP_WALKERS}
          selectedRoomId={selectedId}
          stats={GAME_STATS}
          onRoomClick={setSelectedId}
        />

        <Card>
          <CardHeader
            title="Légende"
            description="Cliquez sur une chambre du plan pour ouvrir sa fiche"
            action={
              <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
                <Gamepad2 aria-hidden="true" className="size-4 text-brass-strong" />
                24 chambres
              </span>
            }
          />
          <CardBody>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
              {ROOM_STATUS_ORDER.map((status) => {
                const style = ROOM_STATUS_STYLES[status];
                return (
                  <li key={status} className="flex items-center gap-2 text-xs text-ink-muted">
                    <span
                      aria-hidden="true"
                      className={cn("size-2.5 shrink-0 rounded-sm", style.dotClass)}
                    />
                    <span className="truncate">{style.label}</span>
                    <span className="ml-auto font-mono tabular-nums text-ink-subtle">
                      {counts.get(status) ?? 0}
                    </span>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-3 text-xs text-ink-muted">
              <span className="font-medium text-ink">Sur le plan :</span>
              <span className="flex items-center gap-2">
                <span aria-hidden="true" className="size-2.5 rounded-full bg-sky-300" />
                Clients
              </span>
              <span className="flex items-center gap-2">
                <span aria-hidden="true" className="size-2.5 rounded-full bg-teal-400" />
                Entretien
              </span>
              <span className="flex items-center gap-2">
                <span aria-hidden="true" className="size-2.5 rounded-full bg-amber-400" />
                Maintenance
              </span>
              <span className="flex items-center gap-2">
                <span aria-hidden="true" className="size-2.5 rounded-full bg-brass" />
                Réception
              </span>
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="space-y-4">
        {selected ? <SelectedRoomCard room={selected} /> : null}
        <TasksCard />
      </div>
    </div>
  );
}

function TasksCard() {
  return (
    <Card>
      <CardHeader
        title="Objectifs du jour"
        description="Les tâches encore ouvertes sur le terrain"
        action={
          <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
            <ClipboardList aria-hidden="true" className="size-4 text-brass-strong" />
            {OPEN_TASKS.length}
          </span>
        }
      />
      <CardBody className="space-y-3">
        <ul className="space-y-3">
          {OPEN_TASKS.map((task) => (
            <li key={task.id} className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">{task.description}</p>
                <p className="truncate text-xs text-ink-muted">
                  {task.employeeName}
                  {task.roomNumber ? ` · Ch. ${task.roomNumber}` : ""} · {task.dueAt}
                </p>
              </div>
              <Badge tone={TASK_TONES[task.status] ?? "neutral"}>
                {TASK_STATUS_LABELS[task.status] ?? task.status}
              </Badge>
            </li>
          ))}
        </ul>

        <Link
          href="/personnel"
          className="inline-flex items-center gap-1 text-sm font-medium text-brass-strong hover:underline"
        >
          Voir le tableau du personnel
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
      </CardBody>
    </Card>
  );
}

function SelectedRoomCard({ room }: { room: DemoRoomView }) {
  const style = ROOM_STATUS_STYLES[room.status];

  return (
    <Card>
      <CardHeader
        title={`Chambre ${room.number}`}
        description={`${room.typeName} · Étage ${room.floor}`}
        action={<Badge tone={style.tone}>{style.label}</Badge>}
      />
      <CardBody className="space-y-4">
        <dl className="space-y-2.5 text-sm">
          <Row icon={BedDouble} label="Capacité" value={`${room.capacity} personnes`} />
          <Row icon={Sparkles} label="Propreté" value={formatPercent(room.cleanliness)} />
          <Row icon={UserRound} label="Client" value={room.guestName ?? "Aucun"} />
        </dl>

        <ProgressBar
          value={room.cleanliness}
          tone={room.cleanliness >= 80 ? "success" : room.cleanliness >= 50 ? "warning" : "danger"}
          label={`Propreté de la chambre ${room.number}`}
          valueLabel={formatPercent(room.cleanliness)}
        />

        <div className="rounded-lg border border-line bg-surface-muted/60 p-3 text-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
            Tarif & séjour
          </p>
          <p className="mt-2 font-medium text-ink">{formatEuros(room.pricePerNightCents)} / nuit</p>
          {room.staysUntil ? (
            <p className="text-xs text-ink-muted">Départ prévu le {formatDay(room.staysUntil)}</p>
          ) : (
            <p className="text-xs text-ink-muted">Aucun séjour en cours</p>
          )}
          {room.loyalty ? (
            <p className="mt-1 text-xs text-ink-muted">
              Fidélité : {LOYALTY_LABELS[room.loyalty]}
            </p>
          ) : null}
        </div>

        {room.note ? (
          <p className="rounded-lg border border-warning/30 bg-warning/5 p-3 text-xs text-ink-muted">
            <span className="font-semibold text-warning">Note : </span>
            {room.note}
          </p>
        ) : null}

        <Link
          href="/chambres"
          className="inline-flex items-center gap-1 text-sm font-medium text-brass-strong hover:underline"
        >
          Ouvrir la liste des chambres
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
      </CardBody>
    </Card>
  );
}

function Row({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof BedDouble;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="flex items-center gap-2 text-ink-muted">
        <Icon aria-hidden="true" className="size-4" />
        {label}
      </dt>
      <dd className="truncate font-medium text-ink">{value}</dd>
    </div>
  );
}
