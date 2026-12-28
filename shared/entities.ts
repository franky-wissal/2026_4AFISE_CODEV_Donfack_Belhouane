// shared/entities.ts
// Shared domain entity type shapes.
// Both frontend and backend MUST import from here. Do not redefine locally.

import type { ConstructionStatus, EntityId, Money, Coordinates, RoomStatus, ReservationStatus, EmployeeRole, TaskStatus, TaskType, TransactionType, ComplaintStatus, ComplaintSeverity, ComplaintCategory, LoyaltyLevel, ServiceCategory } from "./enums";

export interface Hotel {
  id: EntityId;
  name: string;
  address: string;
  stars: number; // 1-5
  reputationScore: number; // 0-100
  budget: Money;
  currency: string;
  createdAt: string;
  updatedAt: string;
}

export interface RoomType {
  id: EntityId;
  hotelId: EntityId;
  name: string;
  basePrice: Money;
  capacity: number;
  amenities: string[];
  createdAt: string;
}

export interface Room {
  id: EntityId;
  hotelId: EntityId;
  roomTypeId: EntityId;
  number: string;
  floor: number;
  status: RoomStatus;
  cleanliness: number; // 0-100
  lastCleanedAt: string | null;
  coordinates?: Coordinates;
  createdAt: string;
  updatedAt: string;
}

export interface Reservation {
  id: EntityId;
  hotelId: EntityId;
  /** Null until a room is assigned (a guest may book before choosing a room). */
  roomId: EntityId | null;
  guestId: EntityId;
  checkInDate: string;
  checkOutDate: string;
  status: ReservationStatus;
  totalAmount: Money;
  guestCount: number;
  specialRequests: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Guest {
  id: EntityId;
  name: string;
  email: string;
  phone: string | null;
  satisfactionScore: number; // 0-100
  loyaltyLevel: LoyaltyLevel;
  vip: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Employee {
  id: EntityId;
  hotelId: EntityId;
  role: EmployeeRole;
  name: string;
  hireDate: string;
  salary: Money;
  skill: number; // 0-100
  fatigue: number; // 0-100
  performance: number; // 0-100
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EmployeeTask {
  id: EntityId;
  employeeId: EntityId;
  type: TaskType;
  roomId: EntityId | null;
  status: TaskStatus;
  dueDate: string;
  completedAt: string | null;
  description: string | null;
  createdAt: string;
}

export interface Service {
  id: EntityId;
  hotelId: EntityId;
  name: string;
  category: ServiceCategory;
  price: Money;
  isActive: boolean;
  createdAt: string;
}

export interface Complaint {
  id: EntityId;
  hotelId: EntityId;
  reservationId: EntityId | null;
  guestId: EntityId;
  category: ComplaintCategory;
  severity: ComplaintSeverity;
  status: ComplaintStatus;
  description: string;
  resolution: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface FinancialTransaction {
  id: EntityId;
  hotelId: EntityId;
  type: TransactionType;
  amount: Money; // integer cents
  currency: string;
  description: string;
  date: string;
  relatedId: EntityId | null;
  createdAt: string;
}

/** Building works or purchase of the hotel (extension, room, renovation, equipment). */
export interface Construction {
  id: EntityId;
  hotelId: EntityId;
  /** Id of the catalogue (shared/sim/rules.ts), or "upgrade-<room>". */
  itemId: string;
  label: string;
  kind: string;
  cost: Money;
  status: ConstructionStatus;
  /** Day of the game on which the works end. */
  readyDay: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface HotelDay {
  id: EntityId;
  hotelId: EntityId;
  date: string; // YYYY-MM-DD
  revenue: Money;
  expense: Money;
  occupancyRate: number; // 0-100
  guestCount: number;
  events: string[];
  createdAt: string;
}

export interface GameSession {
  id: EntityId;
  hotelId: EntityId;
  playerId: EntityId;
  startDate: string;
  currentDay: number;
  score: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}