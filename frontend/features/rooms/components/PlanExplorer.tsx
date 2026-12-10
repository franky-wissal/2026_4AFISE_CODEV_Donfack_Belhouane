"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BedDouble, Sparkles, UserRound } from "lucide-react";

import { Badge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { HotelMapCanvas } from "@/features/game/components/HotelMapCanvas";
import { demoRooms, type DemoRoomView } from "@/lib/demo/hotel";
import { formatDay, formatEuros, formatPercent } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import {
  LOYALTY_LABELS,
  ROOM_STATUS_ORDER,
  ROOM_STATUS_STYLES,
} from "@/features/rooms/room-status";
import type { MapRoom } from "@/phaser/types";

/** Stable list handed to Phaser: rebuilt only if the dataset itself changes. */
const MAP_ROOMS: MapRoom[] = demoRooms.map(({ id, number, floor, status }) => ({
  id,
  number,
  floor,
  status,
}));

/**
 * Interactive plan: the Phaser canvas on the left, the room sheet on the right.
 * Selection lives here, not in the scene — the scene only emits clicks.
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
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="space-y-4">
        <HotelMapCanvas rooms={MAP_ROOMS} selectedRoomId={selectedId} onRoomClick={setSelectedId} />

        <Card>
          <CardHeader title="Légende" description="Un clic sur le plan sélectionne la chambre" />
          <CardBody>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
              {ROOM_STATUS_ORDER.map((status) => {
                const style = ROOM_STATUS_STYLES[status];
                return (
                  <li key={status} className="flex items-center gap-2 text-xs text-ink-muted">
                    <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-sm", style.dotClass)} />
                    <span className="truncate">{style.label}</span>
                    <span className="ml-auto font-mono tabular-nums text-ink-subtle">
                      {counts.get(status) ?? 0}
                    </span>
                  </li>
                );
              })}
            </ul>
          </CardBody>
        </Card>
      </div>

      <div className="lg:sticky lg:top-24 lg:self-start">
        {selected ? <SelectedRoomCard room={selected} /> : null}
      </div>
    </div>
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
