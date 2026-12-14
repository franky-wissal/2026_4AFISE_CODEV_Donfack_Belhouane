/**
 * Visual ambience for a time of day (presentation only — the real hotel day
 * belongs to the backend, see GET /api/hotel-day).
 */
export interface Ambience {
  /** 0 = night, 1 = full daylight. */
  daylight: number;
  /** Alpha of the darkness layer. */
  darkness: number;
  /** Multiplier of lamp glows. */
  lamps: number;
  /** Alpha of the window light shafts. */
  shafts: number;
  period: "Nuit" | "Matin" | "Après-midi" | "Soir";
}

export const MINUTES_PER_DAY = 24 * 60;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function daylightAt(minuteOfDay: number): number {
  const m = ((minuteOfDay % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const dawnStart = 5.5 * 60;
  const dawnEnd = 8 * 60;
  const duskStart = 17.5 * 60;
  const duskEnd = 20.5 * 60;
  if (m < dawnStart || m >= duskEnd) return 0;
  if (m < dawnEnd) return clamp01((m - dawnStart) / (dawnEnd - dawnStart));
  if (m < duskStart) return 1;
  return clamp01(1 - (m - duskStart) / (duskEnd - duskStart));
}

export function periodAt(minuteOfDay: number): Ambience["period"] {
  const h = Math.floor(
    (((minuteOfDay % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY) / 60,
  );
  if (h < 6 || h >= 21) return "Nuit";
  if (h < 12) return "Matin";
  if (h < 18) return "Après-midi";
  return "Soir";
}

export function ambienceAt(minuteOfDay: number): Ambience {
  const daylight = daylightAt(minuteOfDay);
  return {
    daylight,
    darkness: 0.12 + (1 - daylight) * 0.48,
    lamps: 0.45 + (1 - daylight) * 0.55,
    shafts: daylight * 0.3,
    period: periodAt(minuteOfDay),
  };
}

/** "08:05" from a minute of the day. */
export function formatClock(minuteOfDay: number): string {
  const m = ((Math.floor(minuteOfDay) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const hh = String(Math.floor(m / 60)).padStart(2, "0");
  const mm = String(m % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}
