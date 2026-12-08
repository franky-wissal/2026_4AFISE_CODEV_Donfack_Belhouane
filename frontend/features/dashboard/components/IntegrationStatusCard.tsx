import { Badge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { env } from "@/lib/config/env";

/**
 * Factual integration status. No request is sent: the backend is not
 * available yet, so the connection is reported as "not tested".
 */
const pendingDependencies = [
  { id: "INT-01", label: "Import des types partagés (shared/)" },
  { id: "INT-03", label: "Format des réponses de succès" },
  { id: "INT-05", label: "Authentification (aucun endpoint de connexion)" },
  { id: "INT-02", label: "Protocole temps réel (Socket.io à confirmer)" },
];

export function IntegrationStatusCard() {
  return (
    <Card>
      <CardHeader
        title="Intégration backend"
        description="État de la connexion à l'API de l'hôtel."
      />
      <CardBody className="space-y-5">
        <dl className="space-y-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <dt className="text-ink-muted">URL de l&apos;API</dt>
            <dd className="break-all font-mono text-xs text-ink">{env.apiUrl}</dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <dt className="text-ink-muted">Configuration</dt>
            <dd>
              {env.apiUrlConfigured ? (
                <Badge tone="success">Définie (NEXT_PUBLIC_API_URL)</Badge>
              ) : (
                <Badge>Valeur par défaut</Badge>
              )}
            </dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <dt className="text-ink-muted">Connexion</dt>
            <dd>
              <Badge tone="warning">Non testée</Badge>
            </dd>
          </div>
        </dl>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-subtle">
            Dépendances en attente
          </h3>
          <ul className="mt-2 space-y-2">
            {pendingDependencies.map((dependency) => (
              <li key={dependency.id} className="flex items-start gap-2 text-sm text-ink-muted">
                <span className="mt-0.5 font-mono text-[0.6875rem] text-ink-subtle">{dependency.id}</span>
                <span>{dependency.label}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-ink-subtle">Détails : docs/integration-issues.md</p>
        </div>
      </CardBody>
    </Card>
  );
}
