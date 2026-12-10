import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { PlanExplorer } from "@/features/rooms/components/PlanExplorer";
import { demoRooms, getDashboardSummary } from "@/lib/demo/hotel";
import { formatPercent } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Plan de l'hôtel" };

export default function PlanPage() {
  const { occupancyRate, occupiedRooms, sellableRooms } = getDashboardSummary();

  return (
    <>
      <PageHeader
        eyebrow="Vue 2D"
        title="Plan de l'hôtel"
        description="Trois étages de huit chambres, la réception et le restaurant, rendus avec Phaser 3. Cliquez sur une chambre pour afficher sa fiche."
        actions={
          <Badge tone="brass">
            {demoRooms.length} chambres · {occupiedRooms}/{sellableRooms} occupées ·{" "}
            {formatPercent(occupancyRate)}
          </Badge>
        }
      />

      <PlanExplorer />
    </>
  );
}
