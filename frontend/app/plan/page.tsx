import type { Metadata } from "next";
import { Gamepad2 } from "lucide-react";

import { Badge } from "@/components/ui/Badge";
import { PlanExplorer } from "@/features/rooms/components/PlanExplorer";
import { demoHotel, demoRooms, getDashboardSummary } from "@/lib/demo/hotel";
import { formatPercent } from "@/lib/utils/format";

export const metadata: Metadata = { title: "L'hôtel en direct" };

export default function PlanPage() {
  const { occupancyRate, occupiedRooms, sellableRooms } = getDashboardSummary();

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-full bg-brass-soft text-brass-strong ring-1 ring-inset ring-brass/30">
            <Gamepad2 aria-hidden="true" className="size-4" />
          </span>
          <div>
            <h1 className="font-display text-xl leading-tight text-ink sm:text-2xl">
              L&apos;hôtel en direct
            </h1>
            <p className="text-xs text-ink-muted">
              Simulation 2D · Jour {demoHotel.day} · Cliquez sur une chambre pour ouvrir sa fiche
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="brass">Données de démonstration</Badge>
          <Badge tone="neutral">
            {demoRooms.length} chambres · {occupiedRooms}/{sellableRooms} occupées ·{" "}
            {formatPercent(occupancyRate)}
          </Badge>
        </div>
      </div>

      <PlanExplorer />
    </>
  );
}
