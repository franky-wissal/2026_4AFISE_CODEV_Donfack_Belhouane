import { Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export type NoticeTone = "info" | "warning";

export interface NoticeProps {
  title: string;
  children?: ReactNode;
  tone?: NoticeTone;
  className?: string;
}

const tones: Record<NoticeTone, { box: string; icon: string }> = {
  info: { box: "border-info/25 bg-info/5", icon: "text-info" },
  warning: { box: "border-warning/30 bg-warning/5", icon: "text-warning" },
};

/** Inline informational banner (not an alert: it does not interrupt screen readers). */
export function Notice({ title, children, tone = "info", className }: NoticeProps) {
  const Icon = tone === "warning" ? TriangleAlert : Info;
  return (
    <div className={cn("flex gap-3 rounded-card border p-4", tones[tone].box, className)}>
      <Icon aria-hidden="true" className={cn("mt-0.5 size-5 shrink-0", tones[tone].icon)} />
      <div className="min-w-0 text-sm">
        <p className="font-medium text-ink">{title}</p>
        {children ? <div className="mt-1 text-ink-muted">{children}</div> : null}
      </div>
    </div>
  );
}
