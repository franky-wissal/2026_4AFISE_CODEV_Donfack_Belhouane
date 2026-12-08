import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { placeholderModules } from "@/config/navigation";

export function ModulesOverview() {
  return (
    <Card>
      <CardHeader
        title="Modules de gestion"
        description="Accès rapide aux espaces de l'hôtel. Les écrans de gestion seront livrés selon les jalons officiels."
      />
      <ul className="mt-2 divide-y divide-line px-2 pb-2">
        {placeholderModules.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className="group flex items-center gap-3 rounded-lg px-3 py-3 hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-muted group-hover:bg-surface">
                  <Icon aria-hidden="true" className="size-[1.125rem] text-ink-muted" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-ink">{item.label}</span>
                  <span className="block truncate text-xs text-ink-muted">{item.description}</span>
                </span>
                {item.plannedIn ? <Badge>{item.plannedIn}</Badge> : null}
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
