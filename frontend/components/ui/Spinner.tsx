import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface SpinnerProps {
  /** Accessible label announced to screen readers. */
  label?: string;
  className?: string;
}

export function Spinner({ label = "Chargement…", className }: SpinnerProps) {
  return (
    <span role="status" className={cn("inline-flex items-center gap-2 text-sm text-ink-muted", className)}>
      <LoaderCircle aria-hidden="true" className="size-5 animate-spin text-brass" />
      <span>{label}</span>
    </span>
  );
}
