import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { ReservationsBoard } from "@/features/reservations/components/ReservationsBoard";
import { getDashboardSummary } from "@/lib/demo/hotel";

export const metadata: Metadata = { title: "Réservations" };

export default function ReservationsPage() {
  const { arrivalsToday, departuresToday } = getDashboardSummary();

  return (
    <>
      <PageHeader
        eyebrow="Opérations"
        title="Réservations"
        description="Arrivées, départs et dossiers clients de la journée. Les transitions de séjour passent par le domaine."
        actions={
          <div className="flex flex-wrap gap-2">
            <Badge tone="success">{arrivalsToday} arrivées</Badge>
            <Badge tone="warning">{departuresToday} départs</Badge>
          </div>
        }
      />
      <ReservationsBoard />
    </>
  );
}
