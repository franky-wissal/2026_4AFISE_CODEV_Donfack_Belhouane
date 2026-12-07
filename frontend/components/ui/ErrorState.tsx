import { TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export interface ErrorStateProps {
  title: string;
  message: string;
  /** Optional technical reference (e.g. error digest or requestId). */
  reference?: string;
  actions?: ReactNode;
  className?: string;
}

export function ErrorState({ title, message, reference, actions, className }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "mx-auto flex max-w-lg flex-col items-center rounded-card border border-danger/20 bg-surface p-8 text-center shadow-card",
        className,
      )}
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-danger/10">
        <TriangleAlert aria-hidden="true" className="size-6 text-danger" />
      </span>
      <h2 className="mt-4 font-display text-xl text-ink">{title}</h2>
      <p className="mt-2 text-sm text-ink-muted">{message}</p>
      {reference ? (
        <p className="mt-3 font-mono text-xs text-ink-subtle">Référence : {reference}</p>
      ) : null}
      {actions ? <div className="mt-6 flex flex-wrap justify-center gap-3">{actions}</div> : null}
    </div>
  );
}
