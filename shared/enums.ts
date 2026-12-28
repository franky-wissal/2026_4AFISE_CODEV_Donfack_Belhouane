// shared/enums.ts
// Shared enums for the Hotel Empire domain.
// Both frontend and backend MUST import from here. Do not redefine locally.
//
// These are string unions, not TypeScript `enum`s: with `enum`, a plain string
// literal ("CANCELLED") is not assignable to the enum type, which made the
// backend fail to compile everywhere a status was built from a string. Unions
// keep the same type safety while allowing literal values.
//
// Each union has a companion `const` array so runtimes can iterate or validate
// (e.g. `@IsIn(ROOM_STATUSES)`).

export type EntityId = string; // UUID v4

export const ROOM_STATUSES = [
  "VACANT",
  "RESERVED",
  "OCCUPIED",
  "DIRTY",
  "CLEANING",
  "MAINTENANCE",
  "OUT_OF_ORDER",
] as const;
export type RoomStatus = (typeof ROOM_STATUSES)[number];

export const RESERVATION_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "CHECKED_IN",
  "CHECKED_OUT",
  "CANCELLED",
  "NO_SHOW",
] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export const EMPLOYEE_ROLES = [
  "RECEPTIONIST",
  "HOUSEKEEPER",
  "MAINTENANCE",
  "CHEF",
  "WAITER",
  "BELLHOP",
  "MANAGER",
] as const;
export type EmployeeRole = (typeof EMPLOYEE_ROLES)[number];

export const CONSTRUCTION_STATUSES = ["IN_PROGRESS", "COMPLETED"] as const;
export type ConstructionStatus = (typeof CONSTRUCTION_STATUSES)[number];

export const TASK_STATUSES = [
  "PENDING",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_TYPES = [
  "CLEAN_ROOM",
  "FIX_MAINTENANCE",
  "DELIVER_ROOM_SERVICE",
  "PREPARE_MEAL",
  "CHECK_IN_GUEST",
  "CHECK_OUT_GUEST",
  "OTHER",
] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const TRANSACTION_TYPES = ["INCOME", "EXPENSE"] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export const COMPLAINT_STATUSES = [
  "OPEN",
  "IN_PROGRESS",
  "RESOLVED",
  "CLOSED",
] as const;
export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];

export const COMPLAINT_SEVERITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const;
export type ComplaintSeverity = (typeof COMPLAINT_SEVERITIES)[number];

export const COMPLAINT_CATEGORIES = [
  "ROOM_CLEANLINESS",
  "ROOM_MAINTENANCE",
  "NOISE",
  "SERVICE_SPEED",
  "FOOD_QUALITY",
  "STAFF_BEHAVIOR",
  "BILLING",
  "OTHER",
] as const;
export type ComplaintCategory = (typeof COMPLAINT_CATEGORIES)[number];

export const LOYALTY_LEVELS = ["BRONZE", "SILVER", "GOLD", "PLATINUM"] as const;
export type LoyaltyLevel = (typeof LOYALTY_LEVELS)[number];

export const SERVICE_CATEGORIES = [
  "RESTAURANT",
  "BAR",
  "SPA",
  "LAUNDRY",
  "OTHER",
] as const;
export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number];

export type Money = number; // integer cents

export interface Coordinates {
  x: number;
  y: number;
}
