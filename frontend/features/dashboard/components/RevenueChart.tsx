import { demoRevenueHistoryCents } from "@/lib/demo/hotel";
import { formatEuros, formatWeekday } from "@/lib/utils/format";

/** Deterministic day labels for the last 7 days of the demo dataset. */
const DAYS = ["2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10"];

/**
 * Seven-day revenue bars. Pure markup (no chart library) so it renders on the
 * server and stays readable without JavaScript.
 */
export function RevenueChart() {
  const max = Math.max(...demoRevenueHistoryCents);
  const total = demoRevenueHistoryCents.reduce((sum, value) => sum + value, 0);

  return (
    <figure className="w-full">
      <div className="flex items-end justify-between gap-2" role="img" aria-label={`Revenu des sept derniers jours, total ${formatEuros(total)}`}>
        {demoRevenueHistoryCents.map((value, index) => {
          const height = Math.max(8, Math.round((value / max) * 100));
          const isToday = index === demoRevenueHistoryCents.length - 1;
          return (
            <div key={DAYS[index]} className="flex flex-1 flex-col items-center gap-1.5">
              <span className="text-[0.625rem] tabular-nums text-ink-subtle">{formatEuros(value)}</span>
              <div className="flex h-28 w-full items-end">
                <div
                  className={
                    isToday
                      ? "w-full rounded-t bg-brass"
                      : "w-full rounded-t bg-night/15"
                  }
                  style={{ height: `${height}%` }}
                />
              </div>
              <span
                className={
                  isToday
                    ? "text-[0.6875rem] font-semibold uppercase tracking-wide text-brass-strong"
                    : "text-[0.6875rem] uppercase tracking-wide text-ink-subtle"
                }
              >
                {formatWeekday(DAYS[index])}
              </span>
            </div>
          );
        })}
      </div>
      <figcaption className="mt-3 border-t border-line pt-3 text-xs text-ink-muted">
        Total sur 7 jours : <span className="font-medium text-ink">{formatEuros(total)}</span> · pic à{" "}
        <span className="font-medium text-ink">{formatEuros(max)}</span>
      </figcaption>
    </figure>
  );
}
