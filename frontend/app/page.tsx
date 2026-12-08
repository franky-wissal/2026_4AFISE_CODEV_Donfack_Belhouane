export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-4">
      <h1 className="text-4xl font-bold text-blue-900 mb-2">
        Hotel Empire – Smart Hospitality Manager
      </h1>
      <p className="text-gray-600 mb-8">
        Jeu de gestion hôtelière 2D top-down – Serious Game
      </p>
      <div className="flex gap-4">
        <a
          href="/dashboard"
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          Accéder au jeu
        </a>
        <a
          href="http://localhost:3001/api/docs"
          target="_blank"
          rel="noopener noreferrer"
          className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition"
        >
          Documentation API
        </a>
      </div>
    </main>
  );
}
import { PageHeader } from "@/components/layout/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { IntegrationStatusCard } from "@/features/dashboard/components/IntegrationStatusCard";
import { KpiPlaceholderCard } from "@/features/dashboard/components/KpiPlaceholderCard";
import { ModulesOverview } from "@/features/dashboard/components/ModulesOverview";
import { dashboardKpis } from "@/features/dashboard/kpi-definitions";

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        eyebrow="Tableau de bord"
        title="Bienvenue à l'Hotel Empire"
        description="Pilotez votre établissement : occupation, finances, satisfaction des clients et réputation."
        actions={
          <ButtonLink href="/plan" variant="primary">
            Voir le plan de l&apos;hôtel
          </ButtonLink>
        }
      />

      <Notice tone="warning" title="Aperçu de l'interface — aucune donnée réelle" className="mb-6">
        Les indicateurs ci-dessous sont des emplacements réservés. Ils afficheront les données de
        l&apos;API lorsque le backend sera connecté (jalon M3). Aucune valeur n&apos;est simulée.
      </Notice>

      <section aria-labelledby="indicateurs-titre">
        <h2 id="indicateurs-titre" className="sr-only">
          Indicateurs clés
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {dashboardKpis.map((kpi) => (
            <KpiPlaceholderCard key={kpi.id} kpi={kpi} />
          ))}
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <ModulesOverview />
        </div>
        <div className="lg:col-span-2">
          <IntegrationStatusCard />
        </div>
      </div>
    </>
  );
}
