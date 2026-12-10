import type { BadgeTone } from "@/components/ui/Badge";
import type { RoomStatus } from "@shared/enums";

/**
 * One source of truth for how a room status looks, in the UI and in the 2D map.
 * `mapColor` is the Phaser hex value; the CSS classes are Tailwind literals so
 * they survive the content scan.
 */
export interface RoomStatusStyle {
  status: RoomStatus;
  label: string;
  /** Two-letter code shown on the compact map tiles. */
  code: string;
  tone: BadgeTone;
  dotClass: string;
  tileClass: string;
  textClass: string;
  mapColor: number;
  mapColorHover: number;
}

export const ROOM_STATUS_ORDER: RoomStatus[] = [
  "VACANT",
  "OCCUPIED",
  "RESERVED",
  "DIRTY",
  "CLEANING",
  "MAINTENANCE",
  "OUT_OF_ORDER",
];

export const ROOM_STATUS_STYLES: Record<RoomStatus, RoomStatusStyle> = {
  VACANT: {
    status: "VACANT",
    label: "Libre",
    code: "LI",
    tone: "success",
    dotClass: "bg-success",
    tileClass: "border-success/30 bg-success/10 hover:border-success/60",
    textClass: "text-success",
    mapColor: 0x22c55e,
    mapColorHover: 0x4ade80,
  },
  OCCUPIED: {
    status: "OCCUPIED",
    label: "Occupée",
    code: "OC",
    tone: "danger",
    dotClass: "bg-danger",
    tileClass: "border-danger/30 bg-danger/10 hover:border-danger/60",
    textClass: "text-danger",
    mapColor: 0xef4444,
    mapColorHover: 0xf87171,
  },
  RESERVED: {
    status: "RESERVED",
    label: "Réservée",
    code: "RE",
    tone: "warning",
    dotClass: "bg-warning",
    tileClass: "border-warning/30 bg-warning/10 hover:border-warning/60",
    textClass: "text-warning",
    mapColor: 0xf59e0b,
    mapColorHover: 0xfbbf24,
  },
  DIRTY: {
    status: "DIRTY",
    label: "À nettoyer",
    code: "AN",
    tone: "brass",
    dotClass: "bg-brass",
    tileClass: "border-brass/40 bg-brass-soft hover:border-brass/70",
    textClass: "text-brass-strong",
    mapColor: 0xb8955a,
    mapColorHover: 0xd4b072,
  },
  CLEANING: {
    status: "CLEANING",
    label: "En nettoyage",
    code: "EN",
    tone: "info",
    dotClass: "bg-info",
    tileClass: "border-info/30 bg-info/10 hover:border-info/60",
    textClass: "text-info",
    mapColor: 0x60a5fa,
    mapColorHover: 0x93c5fd,
  },
  MAINTENANCE: {
    status: "MAINTENANCE",
    label: "Maintenance",
    code: "MT",
    tone: "neutral",
    dotClass: "bg-ink-subtle",
    tileClass: "border-ink-subtle/30 bg-ink-subtle/10 hover:border-ink-subtle/60",
    textClass: "text-ink-muted",
    mapColor: 0x6b7280,
    mapColorHover: 0x9ca3af,
  },
  OUT_OF_ORDER: {
    status: "OUT_OF_ORDER",
    label: "Hors service",
    code: "HS",
    tone: "neutral",
    dotClass: "bg-ink",
    tileClass: "border-ink/30 bg-ink/10 hover:border-ink/60",
    textClass: "text-ink",
    mapColor: 0x374151,
    mapColorHover: 0x4b5563,
  },
};

export const TASK_STATUS_LABELS: Record<string, string> = {
  PENDING: "À faire",
  IN_PROGRESS: "En cours",
  COMPLETED: "Terminée",
  CANCELLED: "Annulée",
};

export const TASK_TYPE_LABELS: Record<string, string> = {
  CLEAN_ROOM: "Ménage",
  FIX_MAINTENANCE: "Maintenance",
  DELIVER_ROOM_SERVICE: "Room service",
  PREPARE_MEAL: "Cuisine",
  CHECK_IN_GUEST: "Arrivée",
  CHECK_OUT_GUEST: "Départ",
  OTHER: "Autre",
};

export const COMPLAINT_STATUS_LABELS: Record<string, string> = {
  OPEN: "Ouverte",
  IN_PROGRESS: "En cours",
  RESOLVED: "Résolue",
  CLOSED: "Fermée",
};

export const COMPLAINT_CATEGORY_LABELS: Record<string, string> = {
  ROOM_CLEANLINESS: "Propreté",
  ROOM_MAINTENANCE: "Maintenance",
  NOISE: "Bruit",
  SERVICE_SPEED: "Rapidité",
  FOOD_QUALITY: "Restauration",
  STAFF_BEHAVIOR: "Personnel",
  BILLING: "Facturation",
  OTHER: "Autre",
};

export const SEVERITY_LABELS: Record<string, string> = {
  LOW: "Faible",
  MEDIUM: "Moyenne",
  HIGH: "Haute",
  CRITICAL: "Critique",
};

export const ROLE_LABELS: Record<string, string> = {
  RECEPTIONIST: "Réception",
  HOUSEKEEPER: "Entretien",
  MAINTENANCE: "Maintenance",
  CHEF: "Cuisine",
  WAITER: "Service",
  MANAGER: "Direction",
};

export const LOYALTY_LABELS: Record<string, string> = {
  BRONZE: "Bronze",
  SILVER: "Argent",
  GOLD: "Or",
  PLATINUM: "Platine",
};
