"use client";

import { useMemo, useState } from "react";
import { BedDouble, CircleDollarSign, Sparkles, UserRound } from "lucide-react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { demoRooms, type DemoRoomView } from "@/lib/demo/hotel";
import { formatDay, formatEuros, formatPercent } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import {
  LOYALTY_LABELS,
  ROOM_STATUS_ORDER,
  ROOM_STATUS_STYLES,
} from "@/features/rooms/room-status";
import type { RoomStatus } from "@shared/enums";

type StatusFilter = RoomStatus | "ALL";
type FloorFilter = 1 | 2 | 3 | "ALL";

const FLOORS: FloorFilter[] = ["ALL", 1, 2, 3];

export function RoomsExplorer() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [floorFilter, setFloorFilter] = useState<FloorFilter>("ALL");
  const [selectedId, setSelectedId] = useState<string>(demoRooms[0]?.id ?? "");

  const visibleRooms = useMemo(
    () =>
      demoRooms.filter(
        (room) =>
          (statusFilter === "ALL" || room.status === statusFilter) &&
          (floorFilter === "ALL" || room.floor === floorFilter),
      ),
    [statusFilter, floorFilter],
  );

  const selected = demoRooms.find((room) => room.id === selectedId) ?? null;

  const counts = useMemo(() => {
    const byStatus = new Map<RoomStatus, number>();
    for (const room of demoRooms) {
      byStatus.set(room.status, (byStatus.get(room.status) ?? 0) + 1);
    }
    return byStatus;
  }, []);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="space-y-5">
        <Card>
          <CardBody className="flex flex-col gap-4">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                État
              </p>
              <div className="flex flex-wrap gap-2">
                <FilterChip
                  active={statusFilter === "ALL"}
                  onClick={() => setStatusFilter("ALL")}
                  label={`Toutes (${demoRooms.length})`}
                />
                {ROOM_STATUS_ORDER.map((status) => (
                  <FilterChip
                    key={status}
                    active={statusFilter === status}
                    onClick={() => setStatusFilter(status)}
                    label={`${ROOM_STATUS_STYLES[status].label} (${counts.get(status) ?? 0})`}
                    dotClass={ROOM_STATUS_STYLES[status].dotClass}
                  />
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                Étage
              </p>
              <div className="flex flex-wrap gap-2">
                {FLOORS.map((floor) => (
                  <FilterChip
                    key={String(floor)}
                    active={floorFilter === floor}
                    onClick={() => setFloorFilter(floor)}
                    label={floor === "ALL" ? "Tous" : `Étage ${floor}`}
                  />
                ))}
              </div>
            </div>
          </CardBody>
        </Card>

        <p className="text-sm text-ink-muted" aria-live="polite">
          {visibleRooms.length} chambre{visibleRooms.length > 1 ? "s" : ""} affichée
          {visibleRooms.length > 1 ? "s" : ""}
        </p>

        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {visibleRooms.map((room) => {
            const style = ROOM_STATUS_STYLES[room.status];
            const active = room.id === selectedId;
            return (
              <li key={room.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(room.id)}
                  aria-pressed={active}
                  className={cn(
                    "w-full rounded-card border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
                    style.tileClass,
                    active && "ring-2 ring-brass ring-offset-2 ring-offset-canvas",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xl text-ink">{room.number}</span>
                    <span aria-hidden="true" className={cn("size-2.5 rounded-sm", style.dotClass)} />
                  </div>
                  <p className="mt-1 text-xs font-medium text-ink-muted">{room.typeName}</p>
                  <p className={cn("mt-2 text-[0.6875rem] font-semibold uppercase tracking-wide", style.textClass)}>
                    {style.label}
                  </p>
                  <p className="mt-1 truncate text-[0.6875rem] text-ink-subtle">
                    {room.guestName ?? `${room.capacity} pers. · ${formatEuros(room.pricePerNightCents)}`}
                  </p>
                </button>
              </li>
            );
          })}
        </ul>

        {visibleRooms.length === 0 ? (
          <Card>
            <CardBody>
              <p className="text-sm text-ink-muted">
                Aucune chambre ne correspond à ces filtres.
              </p>
            </CardBody>
          </Card>
        ) : null}
      </div>

      <div className="lg:sticky lg:top-24 lg:self-start">
        {selected ? <RoomDetailPanel room={selected} /> : null}
      </div>
    </div>
  );
}

function FilterChip({
  active,
  label,
  onClick,
  dotClass,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
  dotClass?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
        active
          ? "border-night bg-night text-white"
          : "border-line bg-surface text-ink-muted hover:border-ink-subtle/50 hover:text-ink",
      )}
    >
      {dotClass ? <span aria-hidden="true" className={cn("size-2 rounded-sm", dotClass)} /> : null}
      {label}
    </button>
  );
}

function RoomDetailPanel({ room }: { room: DemoRoomView }) {
  const style = ROOM_STATUS_STYLES[room.status];

  return (
    <Card>
      <CardHeader
        title={`Chambre ${room.number}`}
        description={`${room.typeName} · Étage ${room.floor}`}
        action={<Badge tone={style.tone}>{style.label}</Badge>}
      />
      <CardBody className="space-y-4">
        <dl className="space-y-3 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="flex items-center gap-2 text-ink-muted">
              <BedDouble aria-hidden="true" className="size-4" /> Capacité
            </dt>
            <dd className="font-medium text-ink">{room.capacity} personnes</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="flex items-center gap-2 text-ink-muted">
              <CircleDollarSign aria-hidden="true" className="size-4" /> Tarif
            </dt>
            <dd className="font-medium text-ink">{formatEuros(room.pricePerNightCents)} / nuit</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="flex items-center gap-2 text-ink-muted">
              <Sparkles aria-hidden="true" className="size-4" /> Propreté
            </dt>
            <dd className="font-medium text-ink">{formatPercent(room.cleanliness)}</dd>
          </div>
        </dl>

        <ProgressBar
          value={room.cleanliness}
          tone={room.cleanliness >= 80 ? "success" : room.cleanliness >= 50 ? "warning" : "danger"}
          label={`Propreté de la chambre ${room.number}`}
          valueLabel={formatPercent(room.cleanliness)}
        />

        <div className="rounded-lg border border-line bg-surface-muted/60 p-3">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
            <UserRound aria-hidden="true" className="size-4" />
            {room.guestName ? "Client en séjour" : "Aucun client"}
          </p>
          {room.guestName ? (
            <>
              <p className="mt-2 text-sm font-medium text-ink">{room.guestName}</p>
              <p className="text-xs text-ink-muted">
                {room.guestCount} personne{room.guestCount > 1 ? "s" : ""}
                {room.loyalty ? ` · fidélité ${LOYALTY_LABELS[room.loyalty]}` : ""}
              </p>
              {room.staysUntil ? (
                <p className="mt-1 text-xs text-ink-muted">
                  Départ prévu le {formatDay(room.staysUntil)}
                </p>
              ) : null}
            </>
          ) : (
            <p className="mt-2 text-sm text-ink-muted">
              Chambre disponible à la vente.
            </p>
          )}
        </div>

        {room.note ? (
          <p className="rounded-lg border border-warning/30 bg-warning/5 p-3 text-xs text-ink-muted">
            <span className="font-semibold text-warning">Note d&apos;exploitation : </span>
            {room.note}
          </p>
        ) : null}

        <div className="space-y-2 border-t border-line pt-4">
          <Button className="w-full" disabled title="Disponible quand l'API sera branchée">
            Changer l&apos;état
          </Button>
          <Button variant="secondary" className="w-full" disabled title="Disponible quand l'API sera branchée">
            Assigner une tâche
          </Button>
          <p className="text-center text-[0.6875rem] text-ink-subtle">
            Les mutations passent par l&apos;API (PATCH /api/rooms/:id) : elles seront activées
            avec le backend.
          </p>
        </div>
      </CardBody>
    </Card>
  );
}
