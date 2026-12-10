import type {
  ComplaintCategory,
  ComplaintSeverity,
  ComplaintStatus,
  EmployeeRole,
  LoyaltyLevel,
  ReservationStatus,
  RoomStatus,
  TaskStatus,
  TaskType,
  TransactionType,
} from "@shared/enums";

/**
 * DEMONSTRATION DATASET — no backend, no database.
 *
 * The NestJS API cannot be reached without PostgreSQL, so every screen reads
 * from this single, deterministic dataset. Values are invented on purpose and
 * clearly labelled in the UI ("Données de démonstration").
 *
 * Replacing it with the real API means swapping the selectors at the bottom of
 * this file for the documented endpoints (see lib/api/endpoints.ts); the
 * components only consume the *View types below, never the fixtures directly.
 * Business rules still live in backend/src/domain — nothing here is computed
 * that the domain owns (room state transitions, scoring, pricing).
 */

/** Fixed "game day" so the preview is identical on every machine and in tests. */
export const DEMO_TODAY = "2026-12-10";

export interface DemoRoomView {
  id: string;
  number: string;
  floor: number;
  typeName: "Standard" | "Confort" | "Suite";
  status: RoomStatus;
  /** 0-100, housekeeping cleanliness. */
  cleanliness: number;
  pricePerNightCents: number;
  capacity: number;
  guestName: string | null;
  guestCount: number;
  loyalty: LoyaltyLevel | null;
  staysUntil: string | null;
  note: string | null;
}

export interface DemoReservationView {
  id: string;
  reference: string;
  guestName: string;
  roomNumber: string;
  guests: number;
  checkIn: string;
  checkOut: string;
  status: ReservationStatus;
  totalCents: number;
  loyalty: LoyaltyLevel;
}

export interface DemoEmployeeView {
  id: string;
  name: string;
  role: EmployeeRole;
  shift: string;
  fatigue: number;
  tasksDone: number;
  tasksOpen: number;
}

export interface DemoTaskView {
  id: string;
  employeeName: string;
  type: TaskType;
  roomNumber: string | null;
  status: TaskStatus;
  dueAt: string;
  description: string;
}

export interface DemoComplaintView {
  id: string;
  guestName: string;
  roomNumber: string;
  category: ComplaintCategory;
  severity: ComplaintSeverity;
  status: ComplaintStatus;
  description: string;
  openedAt: string;
}

export interface DemoTransactionView {
  id: string;
  type: TransactionType;
  label: string;
  amountCents: number;
  at: string;
  reference: string;
}

export const demoHotel = {
  name: "Hôtel Le Grand Empire",
  city: "Lyon",
  stars: 4,
  currency: "EUR",
  reputationScore: 87,
  budgetCents: 48_250_00,
  day: 12,
} as const;

/** 3 floors × 8 rooms. Statuses are fixed so screenshots and tests are stable. */
const roomFixtures: readonly DemoRoomView[] = [
  // Floor 1
  room("101", 1, "Standard", "OCCUPIED", 92, 120_00, 2, "Camille Dubois", 2, "GOLD", "2026-12-12", null),
  room("102", 1, "Standard", "OCCUPIED", 88, 120_00, 2, "Yanis Bertrand", 1, "SILVER", "2026-12-11", null),
  room("103", 1, "Standard", "VACANT", 100, 120_00, 2, null, 0, null, null, null),
  room("104", 1, "Standard", "DIRTY", 34, 120_00, 2, null, 0, null, null, "Départ ce matin, ménage à faire"),
  room("105", 1, "Confort", "OCCUPIED", 95, 185_00, 3, "Amina Cherif", 3, "PLATINUM", "2026-12-14", null),
  room("106", 1, "Confort", "VACANT", 100, 185_00, 3, null, 0, null, null, null),
  room("107", 1, "Standard", "CLEANING", 61, 120_00, 2, null, 0, null, null, "Femme de chambre en cours"),
  room("108", 1, "Confort", "OCCUPIED", 90, 185_00, 3, "Lucas Moreau", 2, "BRONZE", "2026-12-13", null),
  // Floor 2
  room("201", 2, "Confort", "OCCUPIED", 87, 185_00, 3, "Sofia Rossi", 2, "GOLD", "2026-12-15", null),
  room("202", 2, "Confort", "RESERVED", 100, 185_00, 3, null, 0, null, null, "Arrivée prévue à 16 h"),
  room("203", 2, "Suite", "OCCUPIED", 96, 320_00, 4, "Julien Petit", 2, "PLATINUM", "2026-12-16", null),
  room("204", 2, "Standard", "VACANT", 98, 120_00, 2, null, 0, null, null, null),
  room("205", 2, "Standard", "OCCUPIED", 79, 120_00, 2, "Inès Lefèvre", 1, "SILVER", "2026-12-11", null),
  room("206", 2, "Standard", "DIRTY", 22, 120_00, 2, null, 0, null, null, "Réclamation propreté à vérifier"),
  room("207", 2, "Confort", "OCCUPIED", 93, 185_00, 3, "Marek Nowak", 2, "BRONZE", "2026-12-12", null),
  room("208", 2, "Confort", "MAINTENANCE", 70, 185_00, 3, null, 0, null, null, "Climatisation hors service"),
  // Floor 3
  room("301", 3, "Suite", "OCCUPIED", 97, 320_00, 4, "Chloé Martin", 2, "PLATINUM", "2026-12-18", null),
  room("302", 3, "Confort", "VACANT", 100, 185_00, 3, null, 0, null, null, null),
  room("303", 3, "Suite", "RESERVED", 100, 320_00, 4, null, 0, null, null, "Séjour anniversaire"),
  room("304", 3, "Confort", "OCCUPIED", 84, 185_00, 3, "Thomas Bernard", 2, "GOLD", "2026-12-13", null),
  room("305", 3, "Standard", "OCCUPIED", 91, 120_00, 2, "Nadia Haddad", 2, "SILVER", "2026-12-12", null),
  room("306", 3, "Standard", "VACANT", 96, 120_00, 2, null, 0, null, null, null),
  room("307", 3, "Confort", "OUT_OF_ORDER", 40, 185_00, 3, null, 0, null, null, "Dégât des eaux — hors service"),
  room("308", 3, "Suite", "OCCUPIED", 94, 320_00, 4, "Élodie Fontaine", 1, null, "2026-12-11", null),
];

function room(
  number: string,
  floor: number,
  typeName: DemoRoomView["typeName"],
  status: RoomStatus,
  cleanliness: number,
  pricePerNightCents: number,
  capacity: number,
  guestName: string | null,
  guestCount: number,
  loyalty: LoyaltyLevel | null,
  staysUntil: string | null,
  note: string | null,
): DemoRoomView {
  return {
    id: `room-${number}`,
    number,
    floor,
    typeName,
    status,
    cleanliness,
    pricePerNightCents,
    capacity,
    guestName,
    guestCount,
    loyalty,
    staysUntil,
    note,
  };
}

export const demoRooms: readonly DemoRoomView[] = roomFixtures;

export const demoReservations: readonly DemoReservationView[] = [
  {
    id: "res-1",
    reference: "HE-2026-0412",
    guestName: "Sophie Lemoine",
    roomNumber: "202",
    guests: 2,
    checkIn: DEMO_TODAY,
    checkOut: "2026-12-13",
    status: "CONFIRMED",
    totalCents: 555_00,
    loyalty: "SILVER",
  },
  {
    id: "res-2",
    reference: "HE-2026-0413",
    guestName: "Karim Benali",
    roomNumber: "303",
    guests: 2,
    checkIn: DEMO_TODAY,
    checkOut: "2026-12-15",
    status: "CONFIRMED",
    totalCents: 640_00,
    loyalty: "GOLD",
  },
  {
    id: "res-3",
    reference: "HE-2026-0389",
    guestName: "Yanis Bertrand",
    roomNumber: "102",
    guests: 1,
    checkIn: "2026-12-08",
    checkOut: DEMO_TODAY,
    status: "CHECKED_IN",
    totalCents: 360_00,
    loyalty: "SILVER",
  },
  {
    id: "res-4",
    reference: "HE-2026-0391",
    guestName: "Élodie Fontaine",
    roomNumber: "308",
    guests: 1,
    checkIn: "2026-12-07",
    checkOut: DEMO_TODAY,
    status: "CHECKED_IN",
    totalCents: 960_00,
    loyalty: "BRONZE",
  },
  {
    id: "res-5",
    reference: "HE-2026-0402",
    guestName: "Amina Cherif",
    roomNumber: "105",
    guests: 3,
    checkIn: "2026-12-09",
    checkOut: "2026-12-14",
    status: "CHECKED_IN",
    totalCents: 925_00,
    loyalty: "PLATINUM",
  },
  {
    id: "res-6",
    reference: "HE-2026-0418",
    guestName: "Hugo Girard",
    roomNumber: "204",
    guests: 2,
    checkIn: "2026-12-12",
    checkOut: "2026-12-14",
    status: "PENDING",
    totalCents: 240_00,
    loyalty: "BRONZE",
  },
];

export const demoEmployees: readonly DemoEmployeeView[] = [
  { id: "emp-1", name: "Claire Vasseur", role: "RECEPTIONIST", shift: "07:00 – 15:00", fatigue: 32, tasksDone: 9, tasksOpen: 2 },
  { id: "emp-2", name: "Marc Oliveira", role: "HOUSEKEEPER", shift: "07:00 – 15:00", fatigue: 58, tasksDone: 14, tasksOpen: 3 },
  { id: "emp-3", name: "Fatou Diallo", role: "HOUSEKEEPER", shift: "07:00 – 15:00", fatigue: 44, tasksDone: 11, tasksOpen: 2 },
  { id: "emp-4", name: "Pierre Lambert", role: "MAINTENANCE", shift: "09:00 – 17:00", fatigue: 27, tasksDone: 4, tasksOpen: 1 },
  { id: "emp-5", name: "Léa Fontaine", role: "CHEF", shift: "06:00 – 14:00", fatigue: 39, tasksDone: 7, tasksOpen: 1 },
  { id: "emp-6", name: "Antoine Riou", role: "WAITER", shift: "12:00 – 20:00", fatigue: 18, tasksDone: 5, tasksOpen: 0 },
];

export const demoTasks: readonly DemoTaskView[] = [
  { id: "task-1", employeeName: "Marc Oliveira", type: "CLEAN_ROOM", roomNumber: "104", status: "PENDING", dueAt: "10:30", description: "Ménage complet après départ" },
  { id: "task-2", employeeName: "Fatou Diallo", type: "CLEAN_ROOM", roomNumber: "107", status: "IN_PROGRESS", dueAt: "11:00", description: "Nettoyage en cours" },
  { id: "task-3", employeeName: "Pierre Lambert", type: "FIX_MAINTENANCE", roomNumber: "208", status: "IN_PROGRESS", dueAt: "13:00", description: "Réparer la climatisation" },
  { id: "task-4", employeeName: "Marc Oliveira", type: "CLEAN_ROOM", roomNumber: "206", status: "PENDING", dueAt: "11:30", description: "Contrôle propreté (réclamation)" },
  { id: "task-5", employeeName: "Antoine Riou", type: "DELIVER_ROOM_SERVICE", roomNumber: "203", status: "COMPLETED", dueAt: "09:45", description: "Petit-déjeuner en chambre" },
  { id: "task-6", employeeName: "Claire Vasseur", type: "CHECK_IN_GUEST", roomNumber: "202", status: "PENDING", dueAt: "16:00", description: "Arrivée de Sophie Lemoine" },
  { id: "task-7", employeeName: "Léa Fontaine", type: "PREPARE_MEAL", roomNumber: null, status: "COMPLETED", dueAt: "11:15", description: "Service du midi" },
  { id: "task-8", employeeName: "Claire Vasseur", type: "CHECK_OUT_GUEST", roomNumber: "102", status: "COMPLETED", dueAt: "08:30", description: "Départ de Yanis Bertrand" },
];

export const demoComplaints: readonly DemoComplaintView[] = [
  {
    id: "cmp-1",
    guestName: "Inès Lefèvre",
    roomNumber: "205",
    category: "NOISE",
    severity: "MEDIUM",
    status: "OPEN",
    description: "Bruit de couloir signalé vers 23 h.",
    openedAt: "2026-12-10T07:40:00",
  },
  {
    id: "cmp-2",
    guestName: "Marek Nowak",
    roomNumber: "207",
    category: "ROOM_CLEANLINESS",
    severity: "HIGH",
    status: "IN_PROGRESS",
    description: "Salle de bain non nettoyée à l'arrivée.",
    openedAt: "2026-12-10T08:15:00",
  },
  {
    id: "cmp-3",
    guestName: "Thomas Bernard",
    roomNumber: "304",
    category: "SERVICE_SPEED",
    severity: "LOW",
    status: "RESOLVED",
    description: "Room service livré avec 25 minutes de retard.",
    openedAt: "2026-12-09T20:05:00",
  },
];

export const demoTransactions: readonly DemoTransactionView[] = [
  { id: "tx-1", type: "INCOME", label: "Nuitée 101", amountCents: 120_00, at: "08:02", reference: "HE-2026-0412" },
  { id: "tx-2", type: "INCOME", label: "Nuitée 203 (Suite)", amountCents: 320_00, at: "08:15", reference: "HE-2026-0391" },
  { id: "tx-3", type: "INCOME", label: "Restaurant — service du midi", amountCents: 486_50, at: "13:20", reference: "REST-2026-0106" },
  { id: "tx-4", type: "EXPENSE", label: "Livraison blanchisserie", amountCents: 145_00, at: "09:30", reference: "SUP-2026-0088" },
  { id: "tx-5", type: "INCOME", label: "Spa — 2 massages", amountCents: 190_00, at: "14:05", reference: "SPA-2026-0031" },
  { id: "tx-6", type: "EXPENSE", label: "Réparation climatisation 208", amountCents: 210_00, at: "15:10", reference: "MTN-2026-0014" },
];

/** Seven-day revenue history, in euros, oldest first (index 0 = J-6). */
export const demoRevenueHistoryCents: readonly number[] = [
  1_240_00, 1_580_00, 1_390_00, 1_720_00, 2_050_00, 2_310_00, 1_961_50,
];

// ---------------------------------------------------------------------------
// Selectors — what the screens read. Swap these for API calls later.
// ---------------------------------------------------------------------------

export interface DashboardSummary {
  occupancyRate: number;
  sellableRooms: number;
  occupiedRooms: number;
  vacantRooms: number;
  arrivalsToday: number;
  departuresToday: number;
  revenueTodayCents: number;
  expenseTodayCents: number;
  openComplaints: number;
  openTasks: number;
  averageCleanliness: number;
}

export function getDashboardSummary(): DashboardSummary {
  const sellable = demoRooms.filter((r) => r.status !== "OUT_OF_ORDER");
  const occupied = demoRooms.filter((r) => r.status === "OCCUPIED");
  const revenue = demoTransactions
    .filter((t) => t.type === "INCOME")
    .reduce((sum, t) => sum + t.amountCents, 0);
  const expense = demoTransactions
    .filter((t) => t.type === "EXPENSE")
    .reduce((sum, t) => sum + t.amountCents, 0);

  return {
    occupancyRate: Math.round((occupied.length / sellable.length) * 100),
    sellableRooms: sellable.length,
    occupiedRooms: occupied.length,
    vacantRooms: demoRooms.filter((r) => r.status === "VACANT").length,
    arrivalsToday: demoReservations.filter(
      (r) => r.checkIn === DEMO_TODAY && (r.status === "CONFIRMED" || r.status === "PENDING"),
    ).length,
    departuresToday: demoReservations.filter(
      (r) => r.checkOut === DEMO_TODAY && r.status === "CHECKED_IN",
    ).length,
    revenueTodayCents: revenue,
    expenseTodayCents: expense,
    openComplaints: demoComplaints.filter((c) => c.status === "OPEN" || c.status === "IN_PROGRESS")
      .length,
    openTasks: demoTasks.filter((t) => t.status !== "COMPLETED" && t.status !== "CANCELLED").length,
    averageCleanliness: Math.round(
      demoRooms.reduce((sum, r) => sum + r.cleanliness, 0) / demoRooms.length,
    ),
  };
}

export interface RoomStatusCount {
  status: RoomStatus;
  label: string;
  count: number;
}

export function getRoomStatusCounts(): RoomStatusCount[] {
  const labels: Record<RoomStatus, string> = {
    VACANT: "Libres",
    RESERVED: "Réservées",
    OCCUPIED: "Occupées",
    DIRTY: "À nettoyer",
    CLEANING: "En nettoyage",
    MAINTENANCE: "Maintenance",
    OUT_OF_ORDER: "Hors service",
  };

  return (Object.keys(labels) as RoomStatus[]).map((status) => ({
    status,
    label: labels[status],
    count: demoRooms.filter((r) => r.status === status).length,
  }));
}

export function getOccupancyByFloor(): { floor: number; occupied: number; total: number }[] {
  const floors = [1, 2, 3];
  return floors.map((floor) => {
    const rooms = demoRooms.filter((r) => r.floor === floor && r.status !== "OUT_OF_ORDER");
    return {
      floor,
      occupied: rooms.filter((r) => r.status === "OCCUPIED").length,
      total: rooms.length,
    };
  });
}

export function getRoomsByFloor(floor: number): DemoRoomView[] {
  return demoRooms.filter((r) => r.floor === floor);
}

/** Arrivals and departures of the demo day, most urgent first. */
export function getTodayMovements(): {
  arrivals: DemoReservationView[];
  departures: DemoReservationView[];
} {
  return {
    arrivals: demoReservations.filter(
      (r) => r.checkIn === DEMO_TODAY && (r.status === "CONFIRMED" || r.status === "PENDING"),
    ),
    departures: demoReservations.filter(
      (r) => r.checkOut === DEMO_TODAY && r.status === "CHECKED_IN",
    ),
  };
}
