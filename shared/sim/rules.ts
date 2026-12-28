/**
 * HOTEL EMPIRE — every number of the game rules, in one place.
 *
 * ⚠️ PROVISIONAL STARTING VALUES (decision D-G5, GAMEPLAY-DESIGN-PROPOSAL.md §6.0):
 * validated to start with, then tuned by simulated runs and play-tests (M3.9
 * balancing log in PROGRESS.md). Nothing outside this file may hard-code a
 * price, a duration, a score or a threshold.
 *
 * Money is always integer cents (FR-API-04). Durations are game minutes unless
 * the name ends with `Ms` (real milliseconds of a gesture of the director).
 */
import type { RoomType, StaffRole } from "./types";

export const MINUTES_PER_DAY = 24 * 60;

export interface StaffRoleRule {
  label: string;
  /** Level needed to see candidates for this role. */
  level: number;
  /** Extension that must be built first (restaurant staff). */
  requires?: string;
  hireFee: number;
  salary: number;
  /** Character look of the first candidate (M3.1 sprites reused, V1/V2). */
  looks: string[];
  duties: string;
}

export type BuildKind = "room" | "zone" | "upgrade" | "equipment" | "decoration" | "restock";

export interface BuildItem {
  label: string;
  kind: BuildKind;
  cost: number;
  level: number;
  /** Another item that must be built first. */
  requires?: string;
  /** Room created by a "room" item. */
  room?: { id: string; floor: number; type: RoomType };
  /** Built over the night (true) or effective immediately (purchases). */
  works: boolean;
  description: string;
}

const room = (id: string, floor: number, type: RoomType, requires?: string): BuildItem => ({
  label: `Chambre ${id}${type === "SUITE" ? " (suite)" : ""}`,
  kind: "room",
  cost: type === "SUITE" ? 250_000 : 120_000,
  level: type === "SUITE" ? 5 : 1,
  requires,
  room: { id, floor, type },
  works: true,
  description:
    type === "SUITE"
      ? "Une suite au premier étage : 240 € la nuit. +10 €/jour de charges."
      : "Une chambre Standard de plus, visible et accessible le lendemain. +10 €/jour de charges.",
});

export const RULES = {
  time: {
    /** Real milliseconds per game minute (V8: 1 game minute = 1 s). */
    msPerGameMinute: 1000,
    /** Time multipliers the player can choose (key T). */
    speeds: [1, 2, 4],
    dayStart: 7 * 60,
    dayEnd: 23 * 60,
    /** Guests stop arriving after this time (gameplay window, see PROGRESS.md). */
    arrivalsFrom: 8 * 60 + 30,
    arrivalsTo: 19 * 60 + 30,
    /** Day-1 tutorial: the first booked guest walks in at this time. */
    firstArrival: 7 * 60 + 40,
    /** Departure guests come down between these times on their last morning. */
    wakeFrom: 7 * 60 + 30,
    wakeTo: 10 * 60 + 30,
    /** Multi-night guests may spend the day in town. */
    outingFrom: 10 * 60,
    outingTo: 12 * 60,
    returnFrom: 15 * 60,
    returnTo: 18 * 60,
    autosaveEveryMinutes: 60,
    /**
     * Fallbacks when the world does not report a walk (hidden tab, tests
     * without Phaser): after this many minutes the walk counts as done.
     */
    walkTimeout: 40,
    followTimeout: 60,
    /** Days of the week with more guests (day 6 and 7 of each week). */
    weekendDays: [6, 0] as number[],
  },

  start: {
    money: 150_000,
    stars: 2,
    /** Reputation note (0–100) the hotel starts with: 2 stars. */
    reputation: 40,
    cleanLinen: 8,
    amenities: 10,
  },

  rooms: {
    /** Price per night by room type. */
    price: { STANDARD: 9_000, SUPERIOR: 14_000, SUITE: 24_000 } as Record<RoomType, number>,
    label: { STANDARD: "Standard", SUPERIOR: "Supérieure", SUITE: "Suite" } as Record<
      RoomType,
      string
    >,
  },

  costs: {
    /** Energy, water, taxes per built room per day. */
    chargePerRoomPerDay: 1_000,
    /** Washing one linen kit (paid when the wash starts). */
    linenWash: 400,
    /** Washing one kit once the equipped laundry is built. */
    linenWashEquipped: 200,
    /**
     * Compensation when a booked guest cannot be housed: the night is offered
     * elsewhere (design §5.3). Raised from 45 € to 90 € on 2026-12-14 so that
     * an idle player goes bankrupt in about a week (M3.9 balancing).
     */
    compensation: 9_000,
  },

  housekeeping: {
    /** A clean linen kit makes one bed and changes one set of towels. */
    linenUses: 2,
    /** With the housekeeping cart, one kit covers three rooms. */
    linenUsesWithCart: 6,
    washMinutes: 45,
    /** The equipped laundry washes faster. */
    washMinutesEquipped: 25,
    /** Litter spots left in a room after a departure (1 sure + chance for more). */
    extraTrashChance: 0.5,
    /** Real milliseconds of each gesture of the director. */
    taskMs: {
      "strip-bed": 1600,
      "make-bed": 2200,
      towels: 1000,
      sink: 1500,
      toilet: 1800,
      shower: 1800,
      surfaces: 1400,
      amenities: 800,
      trash: 700,
      repair: 2400,
      wc: 2200,
      "lobby-trash": 700,
      inspect: 900,
      cook: 4000,
      "washer-repair": 2600,
    } as Record<string, number>,
    /** Chance per minute and per guest inside that the WC / the hall get dirty. */
    wcSoilPerGuest: 0.012,
    lobbySoilPerGuest: 0.006,
    wcMaxDirt: 3,
    lobbyTrashSpots: 4,
  },

  stock: {
    /** Linen lot bought at the terminal (clean kits added). */
    linenLot: { kits: 4, cost: 4_000 },
    /** Toiletries lot (one set per room prepared). */
    amenitiesLot: { units: 10, cost: 3_000 },
  },

  extras: {
    water: { label: "Bouteille d'eau", price: 300 },
  },

  /** Tip when satisfaction is at least `threshold` (share of the bill). */
  tip: { threshold: 85, share: 0.05 },
  /** Guests below this satisfaction ask for a discount at check-out. */
  discountAskBelow: 40,
  discountShare: 0.1,
  /** Discount offered to a booked guest whose room is not ready (lounge). */
  lateRoomDiscount: 0.2,
  /** Automatic late check-out when nobody comes to the desk: share of the bill paid. */
  lateCheckoutShare: 0.9,

  patience: {
    /** Desk patience (minutes) by profile. */
    desk: {
      business: 40,
      couple: 50,
      tourist: 60,
      regular: 70,
      demanding: 35,
      critic: 35,
    } as Record<string, number>,
    /** While waiting for the key behind the counter, patience drops at this rate. */
    keyWaitRate: 0.5,
    request: { min: 45, max: 90 },
    /** A guest waiting this long for the director at the desk rings the bell. */
    bellAfter: 6,
    /** Minutes a guest accepts to wait in the lounge for a room. */
    lounge: 120,
  },

  satisfaction: {
    start: 70,
    /** At the desk, after half patience: -1 every `deskEvery` minutes. */
    deskEvery: 2,
    /** In the lounge: -1 every `loungeEvery` minutes (slower once the lounge is built). */
    loungeEvery: 5,
    loungeEveryBuilt: 12,
    patienceOut: -15,
    roomPerfect: 10,
    preferenceMet: 5,
    escorted: 5,
    requestOnTime: 8,
    requestLate: -5,
    requestExpired: -15,
    complaintApology: 5,
    complaintGesture: 15,
    complaintIgnored: -20,
    roomChanged: 12,
    infoGood: 6,
    infoBad: -4,
    discountGranted: 10,
    discountRefused: -8,
    dirtyArea: -2,
    leaveEarlyBelow: 25,
    /** Bonus at check-in for each decoration bought (max `decorationMax`). */
    decoration: 1,
    decorationMax: 5,
    /** Superior rooms and suites please the guests a little more. */
    roomType: { STANDARD: 0, SUPERIOR: 4, SUITE: 8 } as Record<RoomType, number>,
    mealServed: 6,
    mealLate: -6,
    vending: 2,
    loungeBuilt: 4,
  },

  score: {
    checkIn: 50,
    checkInFast: 25,
    roomCleaned: 40,
    inspectionPerfect: 20,
    requestServed: 30,
    requestOnTime: 15,
    complaintResolved: 40,
    checkOut: 60,
    /** At check-out: +1 point per satisfaction point above this. */
    checkOutSatisfactionFrom: 70,
    preAssigned: 20,
    wcCleaned: 10,
    lobbyTrash: 5,
    mealServed: 30,
    guestLeftUnserved: -100,
    roomNotReady: -40,
    reservationCancelled: -120,
    requestExpired: -30,
    checkoutMissed: -50,
    /** Share of the points earned when an employee does the task (design §6.4). */
    staffShare: 0.5,
  },

  /** Score needed to reach each level (index 0 = level 1). */
  levels: [0, 1_500, 4_000, 8_000, 14_000],

  rating: {
    weights: { satisfaction: 0.5, cleanliness: 0.3, service: 0.2 },
    /** Days in the moving average used for the stars. */
    window: 3,
    /** Stars move by at most this much per day. */
    maxDailyChange: 0.5,
    /** Weight of the incognito critic's satisfaction in the day's average. */
    criticWeight: 3,
    cleanliness: { perDirtyRoom: 20, perWcDirt: 10, perLobbyTrash: 5 },
    service: { perUnserved: 25, perExpired: 15, perRefused: 10 },
  },

  demand: {
    /** Guests per day ≈ base + perStar × (stars − 1), ± 1. */
    base: 2,
    perStar: 1.5,
    weekendExtra: 1,
    reservationShare: 0.7,
    maxNights: 2,
    /** Share of booked guests asking for a better room type when one exists. */
    superiorShare: 0.35,
    suiteShare: 0.15,
  },

  requests: {
    /** Expected requests per guest per evening (17:00–22:30). */
    perEvening: 0.6,
    windowFrom: 17 * 60,
    windowTo: 22 * 60 + 30,
    weights: {
      towels: 24,
      pillow: 14,
      water: 18,
      info: 14,
      repair: 9,
      complaint: 11,
      "room-change": 4,
      meal: 0,
    } as Record<string, number>,
    /** Weight of room-service meals once the restaurant is open. */
    mealWeightWithRestaurant: 16,
  },

  bankruptcy: { negativeDays: 2 },

  /* ---------------------------------------------------------- staff (M3.6) */

  staff: {
    roles: {
      receptionist: {
        label: "Réceptionniste",
        level: 1,
        hireFee: 25_000,
        salary: 10_000,
        looks: ["receptionist", "staff-recep-b"],
        duties: "Accueil, check-in avec une chambre propre, départs et encaissements.",
      },
      housekeeper: {
        label: "Femme de chambre",
        level: 1,
        hireFee: 20_000,
        salary: 8_500,
        looks: ["housekeeper", "housekeeper-b"],
        duties: "Ménage complet des chambres, linge et lessives, inspection.",
      },
      bellhop: {
        label: "Groom",
        level: 2,
        hireFee: 15_000,
        salary: 7_000,
        looks: ["bellhop", "bellhop-b"],
        duties: "Accompagne les clients et livre les petites demandes.",
      },
      waiter: {
        label: "Serveur",
        level: 3,
        requires: "restaurant",
        hireFee: 20_000,
        salary: 8_000,
        looks: ["waiter"],
        duties: "Sert les tables du restaurant et monte les plateaux en chambre.",
      },
      cook: {
        label: "Cuisinier",
        level: 3,
        requires: "restaurant",
        hireFee: 30_000,
        salary: 11_000,
        looks: ["cook"],
        duties: "Prépare les repas en cuisine.",
      },
      maintenance: {
        label: "Agent d'entretien",
        level: 4,
        hireFee: 20_000,
        salary: 8_500,
        looks: ["maintenance"],
        duties: "Toilettes publiques, propreté du hall, réparations.",
      },
    } as Record<StaffRole, StaffRoleRule>,
    candidatesPerDay: 3,
    /** Salary asked varies by ± this share; better skills ask more. */
    salarySpread: 0.15,
    speed: { min: 0.85, max: 1.2 },
    shifts: {
      morning: { from: 7 * 60, to: 15 * 60, label: "Matin (07:00–15:00)" },
      evening: { from: 14 * 60, to: 23 * 60, label: "Soir (14:00–23:00)" },
    },
    /** Game minutes of each task done by an employee (at speed 1, fresh). */
    minutes: {
      checkIn: 5,
      checkOut: 4,
      cleanRoom: 18,
      linen: 6,
      deliver: 8,
      escort: 6,
      repair: 8,
      wc: 6,
      lobbyTrash: 3,
      cook: 12,
      serve: 4,
    },
    /** Energy lost per minute of work; tired employees are slower. */
    fatiguePerWorkMinute: 0.16,
    minEnergySpeed: 0.7,
    /** The staff room halves the fatigue. */
    staffRoomFatigueFactor: 0.5,
    /** Severance when firing: days of salary. */
    severanceDays: 1,
  },

  /* ---------------------------------------------------------- construction (M3.7) */

  build: {
    "room-105": room("105", 1, "STANDARD"),
    "corridor-west": {
      label: "Extension du couloir ouest",
      kind: "zone",
      cost: 250_000,
      level: 2,
      works: true,
      description: "Prolonge l'aile des chambres : 4 emplacements de chambres (106 à 109).",
    },
    "room-106": room("106", 1, "STANDARD", "corridor-west"),
    "room-107": room("107", 1, "STANDARD", "corridor-west"),
    "room-108": room("108", 1, "STANDARD", "corridor-west"),
    "room-109": room("109", 1, "STANDARD", "corridor-west"),
    cart: {
      label: "Chariot de ménage",
      kind: "equipment",
      cost: 35_000,
      level: 2,
      works: false,
      description: "Un kit de linge couvre trois chambres au lieu d'une.",
    },
    "staff-room": {
      label: "Coin repos du personnel",
      kind: "equipment",
      cost: 70_000,
      level: 2,
      works: true,
      description: "Le personnel se fatigue deux fois moins vite.",
    },
    vending: {
      label: "Distributeur de boissons",
      kind: "equipment",
      cost: 60_000,
      level: 1,
      works: true,
      description: "Petite recette chaque jour par client présent, et un peu de satisfaction.",
    },
    restaurant: {
      label: "Restaurant et cuisine",
      kind: "zone",
      cost: 500_000,
      level: 3,
      works: true,
      description:
        "Ouvre la porte du restaurant : repas à table le soir et plateaux en chambre. Serveur et cuisinier recrutables.",
    },
    lounge: {
      label: "Salon de détente",
      kind: "zone",
      cost: 180_000,
      level: 4,
      works: true,
      description:
        "Le salon du hall est réaménagé : l'attente y pèse moins, les clients l'adorent.",
    },
    laundry: {
      label: "Buanderie équipée",
      kind: "equipment",
      cost: 90_000,
      level: 4,
      works: true,
      description: "Lessive deux fois moins chère et plus rapide.",
    },
    "floor-1": {
      label: "Premier étage",
      kind: "zone",
      cost: 800_000,
      level: 5,
      works: true,
      description:
        "Les ascenseurs desservent enfin le premier étage : 6 emplacements de chambres et de suites.",
    },
    "room-201": room("201", 2, "STANDARD", "floor-1"),
    "room-202": room("202", 2, "STANDARD", "floor-1"),
    "room-203": room("203", 2, "STANDARD", "floor-1"),
    "room-204": room("204", 2, "STANDARD", "floor-1"),
    "room-205": room("205", 2, "SUITE", "floor-1"),
    "room-206": room("206", 2, "SUITE", "floor-1"),
    "deco-plants": {
      label: "Plantes du couloir",
      kind: "decoration",
      cost: 5_000,
      level: 1,
      works: false,
      description: "Des plantes vertes dans le couloir des chambres.",
    },
    "deco-paintings": {
      label: "Tableaux du couloir",
      kind: "decoration",
      cost: 15_000,
      level: 1,
      works: false,
      description: "Des toiles encadrées le long du couloir.",
    },
    "deco-chandelier": {
      label: "Lustre du hall",
      kind: "decoration",
      cost: 30_000,
      level: 2,
      works: false,
      description: "Un lustre doré au-dessus du grand tapis.",
    },
    "deco-fountain": {
      label: "Fontaine d'accueil",
      kind: "decoration",
      cost: 25_000,
      level: 3,
      works: false,
      description: "Une petite fontaine près de l'entrée.",
    },
    "deco-piano": {
      label: "Piano du salon",
      kind: "decoration",
      cost: 30_000,
      level: 4,
      requires: "lounge",
      works: false,
      description: "Un piano à queue pour le salon de détente.",
    },
  } as Record<string, BuildItem>,

  /** Standard → Superior upgrade of a built room. */
  upgrade: {
    cost: 90_000,
    level: 3,
    /** Days the room is out of order (works end during the night). */
    days: 1,
  },

  /* ---------------------------------------------------------- restaurant (M3.8) */

  restaurant: {
    dinnerFrom: 19 * 60,
    dinnerTo: 22 * 60,
    /** Chance per evening that a guest in the hotel goes to dinner. */
    dinnerChance: 0.45,
    tables: 4,
    dishes: [
      { name: "Filet de bar, beurre blanc", price: 1_800 },
      { name: "Risotto aux cèpes", price: 1_800 },
      { name: "Blanquette de veau", price: 1_800 },
      { name: "Velouté et tartine gratinée", price: 1_800 },
    ],
    drink: { label: "Boisson", price: 600 },
    /** A guest at a table orders a drink with this chance. */
    drinkChance: 0.5,
    /** Minutes a dish needs on the stove (director: one gesture of `cook` ms). */
    cookMinutes: 12,
    /** Minutes a guest waits for the dish before being disappointed. */
    mealPatience: 60,
    /** Minutes spent eating at the table. */
    eatMinutes: 40,
  },

  vending: {
    /** Revenue per guest in the hotel per day (cents). */
    perGuestPerDay: 150,
  },

  /* ---------------------------------------------------------- progression (M3.9) */

  objectives: {
    perDay: 3,
    /** Points and euro bonus of a daily objective, by level (index 0 = level 1). */
    points: [100, 150, 200, 250, 300],
    bonus: [2_000, 3_000, 4_000, 5_000, 6_000],
    satisfactionTarget: 80,
    roomsReadyBy: 15 * 60,
  },

  events: {
    /** No random event before this day (tutorial). */
    fromDay: 3,
    /** Chance that a random event happens on a given morning. */
    chancePerDay: 0.35,
    weights: { critic: 25, leak: 25, group: 20, washer: 15, festival: 15 } as Record<
      string,
      number
    >,
    /** Festival in town: extra arrivals. Group: walk-ins arriving together. */
    festivalExtra: 2,
    groupSize: 3,
  },
} as const;

export const ROOM_PRICE = (type: string): number =>
  RULES.rooms.price[type as RoomType] ?? RULES.rooms.price.STANDARD;

export const BUILD_IDS = Object.keys(RULES.build);

/** Rooms of the first hotel (west wing, built at the start). */
export const START_ROOMS = ["101", "102", "103", "104"];
