import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils/cn";

export interface KpiCardProps {
  id: string;
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
  /** Optional secondary line, e.g. "+12 % vs hier". */
  detail?: string;
  tone?: "neutral" | "success" | "warning" | "danger";
}

const valueTones = {
  neutral: "text-ink",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
} as const;

/** One dashboard indicator with a real value coming from the data layer. */
export function KpiCard({ id, label, value, hint, icon: Icon, detail, tone = "neutral" }: KpiCardProps) {
  return (
    <Card className="flex flex-col p-5" aria-labelledby={`kpi-${id}`}>
      <div className="flex items-start justify-between gap-3">
        <h3 id={`kpi-${id}`} className="text-sm font-medium text-ink-muted">
          {label}
        </h3>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brass-soft">
          <Icon aria-hidden="true" className="size-[1.125rem] text-brass-strong" />
        </span>
      </div>

      <p className={cn("mt-3 font-display text-3xl leading-none tabular-nums", valueTones[tone])}>
        {value}
      </p>

      {detail ? <p className="mt-2 text-xs font-medium text-ink-muted">{detail}</p> : null}

      <p className="mt-auto border-t border-line pt-3 text-[0.6875rem] leading-relaxed text-ink-subtle">
        {hint}
      </p>
    </Card>
  );
}
