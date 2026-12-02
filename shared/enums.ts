// shared/enums.ts
// Shared enums for the Hotel Empire domain.
// Both frontend and backend MUST import from here. Do not redefine locally.

export type EntityId = string; // UUID v4

export enum RoomStatus {
  VACANT = "VACANT",
  RESERVED = "RESERVED",
  OCCUPIED = "OCCUPIED",
  DIRTY = "DIRTY",
  CLEANING = "CLEANING",
  MAINTENANCE = "MAINTENANCE",
  OUT_OF_ORDER = "OUT_OF_ORDER",
}

export enum ReservationStatus {
  PENDING = "PENDING",
  CONFIRMED = "CONFIRMED",
  CHECKED_IN = "CHECKED_IN",
  CHECKED_OUT = "CHECKED_OUT",
  CANCELLED = "CANCELLED",
  NO_SHOW = "NO_SHOW",
}

export enum EmployeeRole {
  RECEPTIONIST = "RECEPTIONIST",
  HOUSEKEEPER = "HOUSEKEEPER",
  MAINTENANCE = "MAINTENANCE",
  CHEF = "CHEF",
  WAITER = "WAITER",
  MANAGER = "MANAGER",
}

export enum TaskStatus {
  PENDING = "PENDING",
  IN_PROGRESS = "IN_PROGRESS",
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED",
}

export enum TaskType {
  CLEAN_ROOM = "CLEAN_ROOM",
  FIX_MAINTENANCE = "FIX_MAINTENANCE",
  DELIVER_ROOM_SERVICE = "DELIVER_ROOM_SERVICE",
  PREPARE_MEAL = "PREPARE_MEAL",
  CHECK_IN_GUEST = "CHECK_IN_GUEST",
  CHECK_OUT_GUEST = "CHECK_OUT_GUEST",
  OTHER = "OTHER",
}

export enum TransactionType {
  INCOME = "INCOME",
  EXPENSE = "EXPENSE",
}

export enum ComplaintStatus {
  OPEN = "OPEN",
  IN_PROGRESS = "IN_PROGRESS",
  RESOLVED = "RESOLVED",
  CLOSED = "CLOSED",
}

export enum ComplaintSeverity {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
  CRITICAL = "CRITICAL",
}

export enum ComplaintCategory {
  ROOM_CLEANLINESS = "ROOM_CLEANLINESS",
  ROOM_MAINTENANCE = "ROOM_MAINTENANCE",
  NOISE = "NOISE",
  SERVICE_SPEED = "SERVICE_SPEED",
  FOOD_QUALITY = "FOOD_QUALITY",
  STAFF_BEHAVIOR = "STAFF_BEHAVIOR",
  BILLING = "BILLING",
  OTHER = "OTHER",
}

export enum LoyaltyLevel {
  BRONZE = "BRONZE",
  SILVER = "SILVER",
  GOLD = "GOLD",
  PLATINUM = "PLATINUM",
}

export enum ServiceCategory {
  RESTAURANT = "RESTAURANT",
  BAR = "BAR",
  SPA = "SPA",
  LAUNDRY = "LAUNDRY",
  OTHER = "OTHER",
}

export type Money = number; // integer cents

export interface Coordinates {
  x: number;
  y: number;
}