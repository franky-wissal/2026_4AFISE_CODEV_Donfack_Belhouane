// shared/dtos.ts
// Shared API request/response DTOs.
// Both frontend and backend MUST import from here. Do not redefine locally.

import type {
  EntityId,
  Money,
  RoomStatus,
  ReservationStatus,
  EmployeeRole,
  TaskStatus,
  TaskType,
  TransactionType,
  ComplaintStatus,
  ComplaintSeverity,
  ComplaintCategory,
  LoyaltyLevel,
  ServiceCategory,
} from "./enums";
import type { GameCommand } from "./sim/commands";
import type { SimState } from "./sim/types";
import type {
  Hotel,
  Room,
  Reservation,
  Guest,
  Employee,
  EmployeeTask,
  Service,
  Complaint,
  FinancialTransaction,
  HotelDay,
  GameSession,
} from "./entities";

// ---------------------------------------------------------------------------
// Generic API envelope
// ---------------------------------------------------------------------------

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, string>;
}

export interface ApiResponse<T> {
  data?: T;
  error?: ApiError;
  timestamp: string;
  requestId: string;
}

// ---------------------------------------------------------------------------
// Hotel DTOs
// ---------------------------------------------------------------------------

export interface CreateHotelDto {
  name: string;
  address: string;
  stars: number;
  currency?: string;
}

export interface UpdateHotelDto {
  name?: string;
  address?: string;
  stars?: number;
}

// ---------------------------------------------------------------------------
// Room DTOs
// ---------------------------------------------------------------------------

export interface CreateRoomDto {
  hotelId: EntityId;
  roomTypeId: EntityId;
  number: string;
  floor: number;
  status?: RoomStatus;
  cleanliness?: number;
}

export interface UpdateRoomDto {
  number?: string;
  floor?: number;
  status?: RoomStatus;
  cleanliness?: number;
}

// ---------------------------------------------------------------------------
// Reservation DTOs
// ---------------------------------------------------------------------------

export interface CreateReservationDto {
  roomId: EntityId;
  guestId: EntityId;
  checkInDate: string;
  checkOutDate: string;
  guestCount: number;
  specialRequests?: string;
}

export interface UpdateReservationDto {
  status?: ReservationStatus;
  checkInDate?: string;
  checkOutDate?: string;
  guestCount?: number;
  specialRequests?: string;
}

// ---------------------------------------------------------------------------
// Check-in / Check-out DTOs
// ---------------------------------------------------------------------------

export interface CheckInDto {
  reservationId: EntityId;
}

export interface CheckOutDto {
  reservationId: EntityId;
}

export interface CheckInResult {
  reservationId: EntityId;
  roomId: EntityId;
  guestId: EntityId;
  checkedInAt: string;
}

export interface CheckOutResult {
  reservationId: EntityId;
  roomId: EntityId;
  guestId: EntityId;
  checkedOutAt: string;
  roomStatus: RoomStatus;
}

// ---------------------------------------------------------------------------
// Guest DTOs
// ---------------------------------------------------------------------------

export interface CreateGuestDto {
  name: string;
  email: string;
  phone?: string;
  loyaltyLevel?: LoyaltyLevel;
  vip?: boolean;
}

export interface UpdateGuestDto {
  name?: string;
  email?: string;
  phone?: string;
  loyaltyLevel?: LoyaltyLevel;
  vip?: boolean;
}

// ---------------------------------------------------------------------------
// Employee DTOs
// ---------------------------------------------------------------------------

export interface CreateEmployeeDto {
  hotelId: EntityId;
  role: EmployeeRole;
  name: string;
  hireDate: string;
  salary: Money;
  skill: number;
}

export interface UpdateEmployeeDto {
  role?: EmployeeRole;
  name?: string;
  salary?: Money;
  skill?: number;
  isActive?: boolean;
}

// ---------------------------------------------------------------------------
// Employee Task DTOs
// ---------------------------------------------------------------------------

export interface CreateEmployeeTaskDto {
  type: TaskType;
  roomId?: EntityId;
  dueDate: string;
  description?: string;
}

export interface UpdateEmployeeTaskDto {
  status?: TaskStatus;
  completedAt?: string;
}

// ---------------------------------------------------------------------------
// Service DTOs
// ---------------------------------------------------------------------------

export interface CreateServiceDto {
  hotelId: EntityId;
  name: string;
  category: ServiceCategory;
  price: Money;
  isActive?: boolean;
}

export interface UpdateServiceDto {
  name?: string;
  category?: ServiceCategory;
  price?: Money;
  isActive?: boolean;
}

// ---------------------------------------------------------------------------
// Complaint DTOs
// ---------------------------------------------------------------------------

export interface CreateComplaintDto {
  guestId: EntityId;
  reservationId?: EntityId;
  category: ComplaintCategory;
  severity: ComplaintSeverity;
  description: string;
}

export interface UpdateComplaintDto {
  status?: ComplaintStatus;
  resolution?: string;
}

// ---------------------------------------------------------------------------
// Financial Transaction DTOs
// ---------------------------------------------------------------------------

export interface CreateFinancialTransactionDto {
  type: TransactionType;
  amount: Money;
  currency: string;
  description: string;
  date: string;
  relatedId?: EntityId;
}

// ---------------------------------------------------------------------------
// Hotel Day DTOs
// ---------------------------------------------------------------------------

export interface DailyCloseDto {
  hotelId: EntityId;
  date: string;
}

// ---------------------------------------------------------------------------
// Game Session DTOs
// ---------------------------------------------------------------------------

export interface CreateGameSessionDto {
  hotelId: EntityId;
  playerId: EntityId;
  currentDay?: number;
  score?: number;
}

export interface UpdateGameSessionDto {
  currentDay?: number;
  score?: number;
  isActive?: boolean;
}

// ---------------------------------------------------------------------------
// Random Event DTOs
// ---------------------------------------------------------------------------

export interface TriggerRandomEventDto {
  hotelId: EntityId;
  date: string;
}

export interface RandomEventResult {
  eventType: string;
  description: string;
  affectedRoomId: EntityId | null;
  cost: Money;
}

// ---------------------------------------------------------------------------
// Scoring DTOs
// ---------------------------------------------------------------------------

export interface ScoringResult {
  score: number;
  level: number;
  reputationScore: number;
  guestSatisfaction: number;
  profitability: Money;
  dailyObjectivesCompleted: number;
}

// ---------------------------------------------------------------------------
// Authentication DTOs (docs/api-contracts.md §4.16)
// ---------------------------------------------------------------------------

export interface CredentialsDto {
  username: string;
  password: string;
}

export interface PlayerDto {
  id: EntityId;
  username: string;
}

export interface AuthResult {
  token: string;
  player: PlayerDto;
}

// ---------------------------------------------------------------------------
// Game save DTOs (docs/api-contracts.md §4.17)
// ---------------------------------------------------------------------------

/** Interface data of the player. The backend stores it and never interprets it. */
export type GameClientData = Record<string, unknown>;

export interface GameSaveDto {
  sessionId: EntityId;
  hotelId: EntityId;
  /** Grows by one with every accepted batch (optimistic lock). */
  revision: number;
  checksum: string;
  state: SimState;
  client: GameClientData | null;
  savedAt: string;
}

export interface PlayCommandsDto {
  /** Unique per batch: sending the same batch twice applies it once. */
  batchId: EntityId;
  /** Revision the commands start from. */
  revision: number;
  commands: GameCommand[];
  /** Checksum of the state in the browser after the last command. */
  checksum?: string;
  client?: GameClientData;
}

export interface PlayCommandsResult {
  revision: number;
  checksum: string;
  savedAt: string;
}
