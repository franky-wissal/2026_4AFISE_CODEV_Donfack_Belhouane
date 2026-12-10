import type { WalkerArrival } from "@/phaser/types";

/**
 * Pure formatting helpers shared by the React HUD.
 *
 * They live outside the components so they can be unit-tested without a DOM or
 * a Phaser canvas. Nothing here is a business rule: the text only describes a
 * walk the scene already decided to play.
 */

/** Formats a clock payload (minutes since midnight) as `HH:MM`. */
export function formatClock(minutes: number): string {
  const safe = ((Math.trunc(minutes) % 1440) + 1440) % 1440;
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

/** One line for the hall ticker, e.g. "Fatou Diallo remet la chambre 204 à neuf". */
export function describeArrival(arrival: WalkerArrival): string {
  switch (arrival.kind) {
    case "guest":
      return `${arrival.label} rejoint la chambre ${arrival.roomNumber}`;
    case "housekeeper":
      return `${arrival.label} remet la chambre ${arrival.roomNumber} à neuf`;
    case "maintenance":
      return `${arrival.label} intervient en chambre ${arrival.roomNumber}`;
    case "waiter":
      return `${arrival.label} sert en salle`;
    case "chef":
      return `${arrival.label} est en cuisine`;
    default:
      return `${arrival.label} est à la réception`;
  }
}
