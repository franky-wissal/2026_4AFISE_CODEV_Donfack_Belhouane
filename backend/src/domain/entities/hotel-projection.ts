import { createHash } from 'node:crypto';
import type {
  ComplaintStatus,
  EmployeeRole,
  EntityId,
  ReservationStatus,
  TaskType,
} from '@shared/enums';
import type {
  Complaint,
  Construction,
  Employee,
  EmployeeTask,
  FinancialTransaction,
  Guest as GuestEntity,
  Hotel,
  HotelDay,
  Reservation as ReservationEntity,
  Room as RoomEntity,
  RoomType as RoomTypeEntity,
  Service,
} from '@shared/entities';
import { remainingTasks } from '@shared/sim/housekeeping';
import { RULES, ROOM_PRICE } from '@shared/sim/rules';
import { REQUEST_LINE } from '@shared/sim/content';
import type {
  DaySummary,
  Employee as SimEmployee,
  GuestRequest,
  RoomType,
  SimState,
  StaffRole,
  StaffTask,
} from '@shared/sim/types';

/**
 * Projection of a game into the relational model (rooms, reservations, staff,
 * finances…). The engine state is the source; these rows let every REST endpoint
 * read the hotel. Pure functions: no database, no clock.
 */
type Stamps = 'createdAt' | 'updatedAt';
type Dated<T, K extends keyof T> = Omit<T, K | Stamps> & Record<K, Date>;

export interface HotelProjection {
  hotel: Pick<Hotel, 'stars' | 'reputationScore' | 'budget'>;
  roomTypes: Omit<RoomTypeEntity, Stamps>[];
  rooms: Omit<RoomEntity, Stamps | 'lastCleanedAt' | 'coordinates'>[];
  guests: Omit<GuestEntity, Stamps>[];
  reservations: Dated<ReservationEntity, 'checkInDate' | 'checkOutDate'>[];
  employees: Dated<Employee, 'hireDate'>[];
  tasks: (Omit<EmployeeTask, Stamps | 'dueDate' | 'completedAt'> & {
    dueDate: Date;
    completedAt: Date | null;
  })[];
  services: Omit<Service, Stamps>[];
  complaints: (Omit<Complaint, Stamps | 'resolvedAt'> & { resolvedAt: Date | null })[];
  transactions: Dated<FinancialTransaction, 'date'>[];
  constructions: Omit<Construction, Stamps>[];
  days: Dated<HotelDay, 'date'>[];
}

const ROLE: Record<StaffRole, EmployeeRole> = {
  receptionist: 'RECEPTIONIST',
  housekeeper: 'HOUSEKEEPER',
  bellhop: 'BELLHOP',
  waiter: 'WAITER',
  cook: 'CHEF',
  maintenance: 'MAINTENANCE',
};

const TASK: Record<StaffTask['kind'], TaskType> = {
  desk: 'CHECK_IN_GUEST',
  clean: 'CLEAN_ROOM',
  linen: 'OTHER',
  deliver: 'DELIVER_ROOM_SERVICE',
  escort: 'OTHER',
  repair: 'FIX_MAINTENANCE',
  wc: 'OTHER',
  'lobby-trash': 'OTHER',
  cook: 'PREPARE_MEAL',
  serve: 'DELIVER_ROOM_SERVICE',
};

const COMPLAINT: Record<GuestRequest['status'], ComplaintStatus> = {
  open: 'OPEN',
  accepted: 'IN_PROGRESS',
  done: 'RESOLVED',
  expired: 'CLOSED',
};

const ROOM_TYPES = Object.keys(RULES.rooms.price) as RoomType[];
const MINUTE_MS = 60_000;
const DAY_MS = 1440 * MINUTE_MS;

const percent = (value: number) => Math.min(100, Math.max(0, Math.round(value)));

/** Stable UUID of an element of the game (same hotel + same id = same row). */
export function rowId(hotelId: EntityId, kind: string, id: string | number): EntityId {
  const hash = createHash('sha1').update(`${hotelId}/${kind}/${id}`).digest();
  hash[6] = (hash[6] & 0x0f) | 0x50; // version 5
  hash[8] = (hash[8] & 0x3f) | 0x80;
  const hex = hash.toString('hex');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join('-');
}

/** Real-calendar date of a moment of the game: day 1 is the day it was started. */
export function gameDate(startDate: Date, day: number, minute = 0): Date {
  const midnight = Math.floor(startDate.getTime() / DAY_MS) * DAY_MS;
  return new Date(midnight + (day - 1) * DAY_MS + minute * MINUTE_MS);
}

/** Row of the task an employee is doing (completed once `completedAt` is known). */
export function taskRow(
  hotelId: EntityId,
  startDate: Date,
  employee: SimEmployee,
  task: StaffTask,
  completedAt: Date | null = null,
): HotelProjection['tasks'][number] {
  const roomId = 'roomId' in task && task.roomId !== 'washer' ? task.roomId : null;
  return {
    id: rowId(hotelId, 'task', `${employee.id}/${task.kind}/${task.until}`),
    employeeId: rowId(hotelId, 'employee', employee.id),
    type: TASK[task.kind],
    roomId: roomId === null ? null : rowId(hotelId, 'room', roomId),
    status: completedAt ? 'COMPLETED' : 'IN_PROGRESS',
    dueDate: gameDate(startDate, 1, task.until),
    completedAt,
    description: task.kind,
  };
}

export function projectHotel(hotelId: EntityId, startDate: Date, s: SimState): HotelProjection {
  const id = (kind: string, key: string | number) => rowId(hotelId, kind, key);
  const at = (day: number, minute = 0) => gameDate(startDate, day, minute);
  const rooms = Object.values(s.rooms);
  const restaurant = s.built.includes('restaurant');

  // Guests without a booking are unknown until they push the door.
  const guests = Object.values(s.guests).filter((g) => g.state !== 'expected' || g.reservationId);

  const requests = Object.values(s.requests).filter(
    (r) =>
      (r.kind === 'complaint' || r.kind === 'room-change') &&
      // The engine turns yesterday's expired requests into "done": keep what was stored.
      !(r.status === 'done' && r.createdAt < (s.day - 1) * 1440),
  );

  const closed = new Set(s.history.map((d) => d.day));
  const days: Pick<
    DaySummary,
    'day' | 'revenueLines' | 'expenseLines' | 'occupiedTonight' | 'rooms' | 'arrivals'
  >[] = [...s.history];
  if (!closed.has(s.day)) {
    days.push({
      day: s.day,
      revenueLines: s.today.revenue,
      expenseLines: s.today.expenses,
      occupiedTonight: rooms.filter((r) => r.status === 'OCCUPIED').length,
      rooms: rooms.length,
      arrivals: s.today.arrivals,
    });
  }
  const total = (lines: { amount: number }[]) => lines.reduce((sum, l) => sum + l.amount, 0);

  return {
    hotel: {
      stars: Math.min(5, Math.max(1, Math.round(s.stars))),
      reputationScore: percent(s.reputation),
      // The hotel has no debt in the domain model: an overdraft shows as an empty
      // till here, its exact amount is in the game state and in /scoring.
      budget: Math.max(0, s.money),
    },
    roomTypes: ROOM_TYPES.map((type) => ({
      id: id('room-type', type),
      hotelId,
      name: RULES.rooms.label[type],
      basePrice: RULES.rooms.price[type],
      capacity: 2,
      amenities: [],
    })),
    rooms: rooms.map((r) => ({
      id: id('room', r.id),
      hotelId,
      roomTypeId: id('room-type', r.type),
      number: String(r.number),
      floor: r.floor,
      status: r.status,
      cleanliness: percent(100 - 10 * remainingTasks(r).length),
    })),
    guests: guests.map((g) => ({
      id: id('guest', g.id),
      name: g.name,
      // Fictional guests have no address; the model requires a unique one.
      email: `${id('guest', g.id)}@guests.hotel-empire.invalid`,
      phone: null,
      satisfactionScore: percent(g.satisfaction),
      loyaltyLevel: g.profile === 'regular' ? 'SILVER' : 'BRONZE',
      vip: false,
    })),
    reservations: Object.values(s.reservations).map((r) => ({
      id: id('reservation', r.id),
      hotelId,
      roomId: r.roomId === null ? null : id('room', r.roomId),
      guestId: id('guest', r.guestId),
      checkInDate: at(r.arrivalDay, 15 * 60),
      checkOutDate: at(r.arrivalDay + r.nights, 11 * 60),
      status: r.status satisfies ReservationStatus,
      totalAmount: ROOM_PRICE(r.roomType) * r.nights,
      guestCount: 1,
      specialRequests: null,
    })),
    employees: Object.values(s.staff).map((e) => ({
      id: id('employee', e.id),
      hotelId,
      role: ROLE[e.role],
      name: e.name,
      hireDate: at(e.startsDay),
      salary: e.salary,
      skill: percent(
        ((e.speed - RULES.staff.speed.min) / (RULES.staff.speed.max - RULES.staff.speed.min)) * 100,
      ),
      fatigue: percent(100 - e.energy),
      performance: percent(e.friendliness * 100),
      isActive: true,
    })),
    tasks: Object.values(s.staff).flatMap((e) =>
      e.task ? [taskRow(hotelId, startDate, e, e.task)] : [],
    ),
    services: [
      {
        id: id('service', 'water'),
        hotelId,
        name: RULES.extras.water.label,
        category: 'OTHER' as const,
        price: RULES.extras.water.price,
        isActive: true,
      },
      ...[...RULES.restaurant.dishes, { name: 'Boisson', price: RULES.restaurant.drink.price }].map(
        (dish) => ({
          id: id('service', dish.name),
          hotelId,
          name: dish.name,
          category: 'RESTAURANT' as const,
          price: dish.price,
          isActive: restaurant,
        }),
      ),
    ],
    complaints: requests.map((r) => {
      const reservationId = s.guests[r.guestId]?.reservationId;
      return {
        id: id('complaint', r.id),
        hotelId,
        reservationId: reservationId ? id('reservation', reservationId) : null,
        guestId: id('guest', r.guestId),
        category: 'NOISE' as const,
        severity: r.kind === 'room-change' ? ('HIGH' as const) : ('MEDIUM' as const),
        status: COMPLAINT[r.status],
        description: REQUEST_LINE[r.kind],
        resolution: r.status === 'done' ? 'Réclamation traitée à la réception.' : null,
        resolvedAt: r.status === 'done' ? at(s.day, s.minute) : null,
      };
    }),
    transactions: days.flatMap((d) =>
      (
        [
          ['INCOME', d.revenueLines],
          ['EXPENSE', d.expenseLines],
        ] as const
      ).flatMap(([type, lines]) =>
        lines.map((line, i) => ({
          id: id('transaction', `${d.day}/${type}/${i}`),
          hotelId,
          type,
          amount: line.amount,
          currency: 'EUR',
          description: line.label,
          date: at(d.day),
          relatedId: null,
        })),
      ),
    ),
    constructions: [
      ...s.built.map((itemId) => ({ itemId, readyDay: null, status: 'COMPLETED' as const })),
      // A renovation is not in `built`: the type of the room tells it is finished.
      ...rooms
        .filter((r) => r.type === 'SUPERIOR')
        .map((r) => ({
          itemId: `upgrade-${r.id}`,
          readyDay: null,
          status: 'COMPLETED' as const,
        })),
      ...s.projects.map((p) => ({
        itemId: p.id,
        readyDay: p.readyDay,
        status: 'IN_PROGRESS' as const,
      })),
    ].map((c) => {
      const item = RULES.build[c.itemId];
      return {
        id: id('construction', c.itemId),
        hotelId,
        itemId: c.itemId,
        label: item?.label ?? `Rénovation de la chambre ${c.itemId.replace('upgrade-', '')}`,
        kind: item?.kind ?? 'upgrade',
        cost: item?.cost ?? RULES.upgrade.cost,
        status: c.status,
        readyDay: c.readyDay,
      };
    }),
    days: days.map((d) => ({
      id: id('day', d.day),
      hotelId,
      date: at(d.day),
      revenue: total(d.revenueLines),
      expense: total(d.expenseLines),
      occupancyRate: d.rooms === 0 ? 0 : Math.round((d.occupiedTonight / d.rooms) * 100),
      guestCount: d.arrivals,
      events: s.events.filter((e) => e.day === d.day).map((e) => e.text),
    })),
  };
}

const LISTS = [
  'roomTypes',
  'rooms',
  'guests',
  'reservations',
  'employees',
  'tasks',
  'services',
  'complaints',
  'transactions',
  'constructions',
  'days',
] as const;

/**
 * Rows to write to go from `before` to the last of `steps`. Intermediate steps
 * keep what the engine forgets on the way (guests gone, tasks finished, the
 * accounts of the day that just ended). Nothing is ever deleted.
 */
export function changedRows(before: HotelProjection | null, steps: HotelProjection[]) {
  const last = steps[steps.length - 1];
  const result = { hotel: last.hotel } as Record<string, unknown>;
  for (const list of LISTS) {
    const known = new Map((before?.[list] ?? []).map((row) => [row.id, JSON.stringify(row)]));
    const rows = new Map<string, { id: string }>();
    for (const step of steps) for (const row of step[list]) rows.set(row.id, row);
    result[list] = [...rows.values()].filter((row) => known.get(row.id) !== JSON.stringify(row));
  }
  const changed = result as unknown as HotelProjection;

  // Dismissed employees stay in the database, inactive.
  const present = new Set(last.employees.map((e) => e.id));
  const seen = new Map(
    [...(before?.employees ?? []), ...steps.flatMap((p) => p.employees)].map((e) => [e.id, e]),
  );
  const dismissed = [...seen.values()].filter((e) => !present.has(e.id));
  changed.employees = [
    ...changed.employees.filter((e) => present.has(e.id)),
    ...dismissed.map((e) => ({ ...e, isActive: false })),
  ];
  return changed;
}
