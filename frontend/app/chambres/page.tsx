import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { RoomsExplorer } from "@/features/rooms/components/RoomsExplorer";
import { getDashboardSummary } from "@/lib/demo/hotel";
import { formatPercent } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Chambres" };

export default function RoomsPage() {
  const { occupancyRate, occupiedRooms, sellableRooms } = getDashboardSummary();

  return (
    <>
      <PageHeader
        eyebrow="Opérations"
        title="Chambres"
        description="État, propreté et disponibilité des 24 chambres. Sélectionnez une chambre pour afficher sa fiche."
        actions={
          <Badge tone="brass">
            {occupiedRooms}/{sellableRooms} occupées · {formatPercent(occupancyRate)}
          </Badge>
        }
      />

      <RoomsExplorer />
    </>
  );
}
