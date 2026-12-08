import { ArrowLeft, Construction } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { describeEndpoint, type EndpointDefinition } from "@/lib/api/endpoints";
import type { NavItem } from "@/types/navigation";

export interface ModulePlaceholderProps {
  module: NavItem;
  endpoints: EndpointDefinition[];
}

/** Page shown for a navigation module whose features are not built yet. */
export function ModulePlaceholder({ module, endpoints }: ModulePlaceholderProps) {
  return (
    <>
      <PageHeader
        eyebrow={module.plannedIn ? `Module prévu — jalon ${module.plannedIn}` : "Module"}
        title={module.label}
        description={module.description}
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardBody className="flex flex-col items-start gap-4 py-8 sm:flex-row">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brass-soft">
              <Construction aria-hidden="true" className="size-6 text-brass-strong" />
            </span>
            <div>
              <h2 className="font-display text-xl text-ink">Module en préparation</h2>
              <p className="mt-2 max-w-xl text-sm text-ink-muted">
                Cet espace est réservé. Ses écrans seront développés
                {module.plannedIn ? ` au jalon ${module.plannedIn}` : " ultérieurement"}, à partir des
                contrats d&apos;API validés avec le backend. Aucune donnée n&apos;est affichée pour le
                moment.
              </p>
              <ButtonLink href="/" variant="secondary" className="mt-6">
                <ArrowLeft aria-hidden="true" className="size-4" />
                Retour au tableau de bord
              </ButtonLink>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Endpoints prévus"
            description="Contrat d'API documenté (docs/api-contracts.md)."
          />
          <CardBody>
            {endpoints.length > 0 ? (
              <ul className="space-y-2">
                {endpoints.map((definition) => (
                  <li
                    key={`${definition.method} ${definition.path}`}
                    className="rounded-md bg-surface-muted px-3 py-2 font-mono text-xs text-ink"
                  >
                    {describeEndpoint(definition)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-muted">Aucun endpoint documenté pour ce module.</p>
            )}
          </CardBody>
        </Card>
      </div>
    </>
  );
}
