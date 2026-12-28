// shared/validation.ts
// Shared Zod validation schemas.
// Both frontend and backend MUST import from here. Do not redefine locally.

import { z } from "zod";
import { EMPLOYEE_ROLES, LOYALTY_LEVELS, ROOM_STATUSES, TRANSACTION_TYPES } from "./enums";

// ---------------------------------------------------------------------------
// Common reusable schemas
// ---------------------------------------------------------------------------

export const uuidSchema = z.string().uuid("Invalid UUID");

export const positiveMoneySchema = z
  .number()
  .int("Amount must be an integer (cents)")
  .positive("Amount must be positive");

export const nonNegativeMoneySchema = z
  .number()
  .int("Amount must be an integer (cents)")
  .nonnegative("Amount must be non-negative");

export const score0to100Schema = z
  .number()
  .int()
  .min(0, "Score must be between 0 and 100")
  .max(100, "Score must be between 0 and 100");

export const starsSchema = z.number().int().min(1).max(5);

// ---------------------------------------------------------------------------
// Hotel
// ---------------------------------------------------------------------------

export const createHotelSchema = z.object({
  name: z.string().min(1, "Name is required"),
  address: z.string().min(1, "Address is required"),
  stars: starsSchema,
  currency: z.string().length(3, "Currency must be a 3-letter code").optional().default("EUR"),
});

// ---------------------------------------------------------------------------
// Room
// ---------------------------------------------------------------------------

export const createRoomSchema = z.object({
  hotelId: uuidSchema,
  roomTypeId: uuidSchema,
  number: z.string().min(1, "Room number is required"),
  floor: z.number().int().nonnegative("Floor must be non-negative"),
  status: z.enum(ROOM_STATUSES).optional(),
  cleanliness: z.number().int().min(0).max(100).optional(),
});

// ---------------------------------------------------------------------------
// Reservation
// ---------------------------------------------------------------------------

export const createReservationSchema = z
  .object({
    roomId: uuidSchema,
    guestId: uuidSchema,
    checkInDate: z.string().datetime(),
    checkOutDate: z.string().datetime(),
    guestCount: z.number().int().min(1, "Guest count must be at least 1"),
    specialRequests: z.string().optional(),
  })
  .refine(
    (data) => new Date(data.checkOutDate) > new Date(data.checkInDate),
    { message: "Check-out date must be after check-in date", path: ["checkOutDate"] }
  );

// ---------------------------------------------------------------------------
// Guest
// ---------------------------------------------------------------------------

export const createGuestSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  phone: z.string().optional(),
  loyaltyLevel: z.enum(LOYALTY_LEVELS).optional(),
  vip: z.boolean().optional(),
});

// ---------------------------------------------------------------------------
// Employee
// ---------------------------------------------------------------------------

export const createEmployeeSchema = z.object({
  hotelId: uuidSchema,
  role: z.enum(EMPLOYEE_ROLES),
  name: z.string().min(1, "Name is required"),
  hireDate: z.string().date(),
  salary: positiveMoneySchema,
  skill: score0to100Schema,
});

// ---------------------------------------------------------------------------
// Financial Transaction
// ---------------------------------------------------------------------------

export const createFinancialTransactionSchema = z.object({
  type: z.enum(TRANSACTION_TYPES),
  amount: positiveMoneySchema,
  currency: z.string().length(3, "Currency must be a 3-letter code"),
  description: z.string().min(1, "Description is required"),
  date: z.string().datetime(),
  relatedId: uuidSchema.optional(),
});

// ---------------------------------------------------------------------------
// Daily Close
// ---------------------------------------------------------------------------

export const dailyCloseSchema = z.object({
  hotelId: uuidSchema,
  date: z.string().date(),
});

// ---------------------------------------------------------------------------
// Check-in / Check-out
// ---------------------------------------------------------------------------

export const checkInSchema = z.object({
  reservationId: uuidSchema,
});

export const checkOutSchema = z.object({
  reservationId: uuidSchema,
});