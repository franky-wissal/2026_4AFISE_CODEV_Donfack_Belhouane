/**
 * HOTEL EMPIRE — every number of the game rules, in one place.
 *
 * ⚠️ PROVISIONAL STARTING VALUES (decision D-G5, GAMEPLAY-DESIGN-PROPOSAL.md §6.0):
 * validated to start with, NOT balanced. They are tuned by simulated runs and
 * play-tests during the milestones; every change is logged in PROGRESS.md.
 * Nothing outside this file may hard-code a price, a duration, a score or a threshold.
 *
 * Money is always integer cents (FR-API-04). Durations are game minutes.
 */

export const MINUTES_PER_DAY = 24 * 60;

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
  },

  start: {
    money: 150_000,
    stars: 2,
    /** Reputation note (0–100) the hotel starts with: 2 stars. */
    reputation: 40,
    cleanLinen: 8,
  },

  rooms: {
    /** Price per night by room type. */
    price: { STANDARD: 9_000 } as Record<string, number>,
  },

  costs: {
    /** Energy, water, taxes per built room per day. */
    chargePerRoomPerDay: 1_000,
    /** Washing one linen kit (paid at night when the laundry is done). */
    linenWash: 400,
    /** Toiletries placed in a room at inspection. */
    amenities: 300,
    /** Compensation when a booked guest cannot be housed. */
    compensation: 4_500,
  },

  extras: {
    water: { label: "Bouteille d'eau", price: 300 },
  },

  /** Tip when satisfaction is at least `threshold` (share of the bill). */
  tip: { threshold: 85, share: 0.05 },
  /** Guests below this satisfaction ask for a discount at check-out. */
  discountAskBelow: 40,
  discountShare: 0.1,

  patience: {
    /** Desk patience (minutes) by profile. */
    desk: { business: 40, couple: 50, tourist: 60, regular: 70, demanding: 35 } as Record<
      string,
      number
    >,
    /** While waiting for the key behind the counter, patience drops at this rate. */
    keyWaitRate: 0.5,
    request: { min: 45, max: 90 },
    /** A guest waiting this long for the director at the desk rings the bell. */
    bellAfter: 6,
  },

  satisfaction: {
    start: 70,
    /** At the desk, after half patience: -1 every `deskEvery` minutes. */
    deskEvery: 2,
    loungeEvery: 5,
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
    infoGood: 6,
    infoBad: -4,
    discountGranted: 10,
    discountRefused: -8,
    dirtyArea: -2,
    leaveEarlyBelow: 25,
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
    guestLeftUnserved: -100,
    roomNotReady: -40,
    reservationCancelled: -120,
    requestExpired: -30,
    checkoutMissed: -50,
  },

  /** Score needed to reach each level (index 0 = level 1). */
  levels: [0, 1_500, 4_000, 8_000, 14_000],

  rating: {
    weights: { satisfaction: 0.5, cleanliness: 0.3, service: 0.2 },
    /** Days in the moving average used for the stars. */
    window: 3,
    /** Stars move by at most this much per day. */
    maxDailyChange: 0.5,
  },

  demand: {
    /** Guests per day ≈ base + perStar × (stars − 1), ± 1. */
    base: 2,
    perStar: 1.5,
    reservationShare: 0.7,
    maxNights: 2,
  },

  requests: {
    /** Expected requests per guest per evening (17:00–22:30). */
    perEvening: 0.6,
    windowFrom: 17 * 60,
    windowTo: 22 * 60 + 30,
    weights: { towels: 25, pillow: 15, water: 20, info: 15, repair: 10, complaint: 15 } as Record<
      string,
      number
    >,
  },

  bankruptcy: { negativeDays: 2 },
} as const;

export const ROOM_PRICE = (type: string): number =>
  RULES.rooms.price[type] ?? RULES.rooms.price.STANDARD ?? 0;
