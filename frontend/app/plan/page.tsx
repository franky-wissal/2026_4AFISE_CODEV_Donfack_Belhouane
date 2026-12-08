import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { GamePreview } from "@/features/game/components/GamePreview";

export const metadata: Metadata = { title: "Plan de l'hôtel" };

const plannedAreas = [
  "Réception / hall",
  "Chambres",
  "Restaurant",
  "Entretien (housekeeping)",
  "Maintenance",
  "Espace du personnel",
];

export default function PlanPage() {
  return (
    <>
      <PageHeader
        eyebrow="Module prévu — jalon M3"
        title="Plan de l'hôtel"
        description="Vue 2D de dessus de l'établissement, inspirée du pixel art."
      />

      <Notice title="Vérification technique uniquement" className="mb-6">
        Ce cadre confirme que le moteur 2D (Phaser 3) se charge côté navigateur. Le plan de
        l&apos;hôtel lui-même sera construit au jalon M3.
      </Notice>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Moteur 2D" description="Chargé uniquement côté client." />
          <CardBody>
            <GamePreview />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Zones prévues" description="Définies par le jalon officiel M3." />
          <CardBody>
            <ul className="space-y-2 text-sm text-ink">
              {plannedAreas.map((area) => (
                <li key={area} className="flex items-center gap-2">
                  <span aria-hidden="true" className="size-2 rounded-sm bg-brass" />
                  {area}
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
