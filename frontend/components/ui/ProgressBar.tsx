import { cn } from "@/lib/utils/cn";

export type ProgressTone = "brass" | "success" | "warning" | "danger" | "info" | "neutral";

const barTones: Record<ProgressTone, string> = {
  brass: "bg-brass",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
  neutral: "bg-ink-subtle",
};

export interface ProgressBarProps {
  value: number;
  max?: number;
  tone?: ProgressTone;
  label: string;
  valueLabel?: string;
  className?: string;
}

/** Accessible meter used by every rate/battery/fatigue indicator. */
export function ProgressBar({
  value,
  max = 100,
  tone = "brass",
  label,
  valueLabel,
  className,
}: ProgressBarProps) {
  const ratio = Math.max(0, Math.min(1, max === 0 ? 0 : value / max));

  return (
    <div className={cn("w-full", className)}>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={valueLabel}
        className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted ring-1 ring-inset ring-line"
      >
        <div
          className={cn("h-full rounded-full transition-[width] duration-500", barTones[tone])}
          style={{ width: `${ratio * 100}%` }}
        />
      </div>
    </div>
  );
}
