import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList, Coins, Gauge, Star } from "lucide-react";

import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { KpiCard } from "@/features/dashboard/components/KpiCard";
import {
  RecentTransactions,
  RoomStatusOverview,
  TeamLoad,
  TodayMovements,
} from "@/features/dashboard/components/DashboardPanels";
import { RevenueChart } from "@/features/dashboard/components/RevenueChart";
import { demoHotel, demoRooms, DEMO_TODAY, getDashboardSummary } from "@/lib/demo/hotel";
import { formatEuros, formatLongDate, formatPercent } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Tableau de bord" };

export default function DashboardPage() {
  const summary = getDashboardSummary();
  const netCents = summary.revenueTodayCents - summary.expenseTodayCents;

  return (
    <>
      <PageHeader
        eyebrow={`Jour ${demoHotel.day}`}
        title="Tableau de bord"
        description={`${demoHotel.name} · ${demoHotel.city} · ${formatLongDate(DEMO_TODAY)}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Badge tone="brass">{demoHotel.stars} étoiles</Badge>
            <Badge tone="neutral">{demoHotel.currency}</Badge>
          </div>
        }
      />

      <Notice title="Mode démonstration" className="mb-6">
        L&apos;API NestJS n&apos;est pas joignable sur cette machine (PostgreSQL n&apos;est pas
        installé). Les chiffres ci-dessous viennent d&apos;un jeu de données figé, clairement
        identifié, en attendant le branchement sur les endpoints documentés. Aucune règle métier
        n&apos;est calculée ici : le domaine reste dans <code>backend/src/domain</code>.
      </Notice>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          id="occupancy"
          label="Taux d'occupation"
          value={formatPercent(summary.occupancyRate)}
          detail={`${summary.occupiedRooms} occupées · ${summary.vacantRooms} libres`}
          icon={Gauge}
          hint={`${summary.sellableRooms} chambres vendables (hors hors service)`}
        />
        <KpiCard
          id="revenue"
          label="Résultat du jour"
          value={formatEuros(netCents)}
          detail={`${formatEuros(summary.revenueTodayCents)} encaissés · ${formatEuros(summary.expenseTodayCents)} dépensés`}
          icon={Coins}
          tone={netCents >= 0 ? "success" : "danger"}
          hint="Somme des transactions du jour (centimes entiers)"
        />
        <KpiCard
          id="reputation"
          label="Réputation"
          value={`${demoHotel.reputationScore}`}
          detail={`Propreté moyenne ${formatPercent(summary.averageCleanliness)}`}
          icon={Star}
          hint={`Budget : ${formatEuros(demoHotel.budgetCents)}`}
        />
        <KpiCard
          id="workload"
          label="Charge opérationnelle"
          value={`${summary.openTasks}`}
          detail={`${summary.arrivalsToday} arrivées · ${summary.departuresToday} départs`}
          icon={ClipboardList}
          tone={summary.openComplaints > 0 ? "warning" : "neutral"}
          hint={`${summary.openComplaints} réclamation(s) à traiter`}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Revenu des 7 derniers jours"
            description="Encaissements journaliers, hors dépenses"
            action={
              <Link
                href="/finances"
                className="rounded-lg px-2 py-1 text-sm font-medium text-brass-strong hover:bg-brass-soft"
              >
                Finances
              </Link>
            }
          />
          <CardBody>
            <RevenueChart />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Plan de l'hôtel" description="Vue 2D interactive" />
          <CardBody className="space-y-3">
            <p className="text-sm text-ink-muted">
              Ouvrez le plan pour voir les {demoRooms.length} chambres sur trois étages et cliquer
              sur une chambre.
            </p>
            <Link
              href="/plan"
              className="inline-flex h-10 items-center justify-center rounded-lg bg-night px-4 text-sm font-medium text-white hover:bg-night-soft"
            >
              Ouvrir le plan 2D
            </Link>
            <dl className="grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm">
              {[1, 2, 3].map((floor) => {
                const rooms = demoRooms.filter((r) => r.floor === floor && r.status !== "OUT_OF_ORDER");
                const occupied = rooms.filter((r) => r.status === "OCCUPIED").length;
                return (
                  <div key={floor}>
                    <dt className="text-xs text-ink-muted">Étage {floor}</dt>
                    <dd className="font-display text-lg text-ink">
                      {occupied}/{rooms.length}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </CardBody>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <RoomStatusOverview rooms={demoRooms} />
        <TodayMovements />
        <TeamLoad />
        <RecentTransactions />
      </div>
    </>
  );
}
