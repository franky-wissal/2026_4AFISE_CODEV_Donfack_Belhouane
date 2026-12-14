/** Identifiers of every interactive object of the M3.1 hotel slice. */
export const INTERACTABLE_IDS = [
  "receptionist",
  "ledger",
  "notice-board",
  "staff-board",
  "office-computer",
  "guestbook",
  "elevator",
  "restaurant-door",
  "entrance",
] as const;

export type InteractableId = (typeof INTERACTABLE_IDS)[number];
