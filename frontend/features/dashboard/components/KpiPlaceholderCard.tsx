import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import type { KpiDefinition } from "../kpi-definitions";

/** Indicator slot without data: shows where the value will come from, never a fake value. */
export function KpiPlaceholderCard({ kpi }: { kpi: KpiDefinition }) {
  const Icon = kpi.icon;
  return (
    <Card className="flex flex-col p-5" aria-labelledby={`kpi-${kpi.id}`}>
      <div className="flex items-start justify-between gap-3">
        <h3 id={`kpi-${kpi.id}`} className="text-sm font-medium text-ink-muted">
          {kpi.label}
        </h3>
        <span className="flex size-9 items-center justify-center rounded-lg bg-brass-soft">
          <Icon aria-hidden="true" className="size-[1.125rem] text-brass-strong" />
        </span>
      </div>
      <p className="mt-3 font-display text-3xl text-ink-subtle" aria-label="Valeur indisponible">
        —
      </p>
      <div className="mt-3">
        <Badge>Donnée non disponible</Badge>
      </div>
      <p className="mt-4 border-t border-line pt-3 font-mono text-[0.6875rem] leading-relaxed text-ink-subtle">
        Source prévue : {kpi.source}
      </p>
    </Card>
  );
}
