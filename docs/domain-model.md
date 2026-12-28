# HOTEL EMPIRE – Shared Domain Model

**Version:** 1.0  
**Status:** Draft – pending validation by both developers  
**Last updated:** 2026-12-02  
**Author:** Hotel Domain Expert (OpenCode)

> **This is the single source of truth for all domain entities.**  
> Both developers MUST use these definitions. No independent redefinition is permitted.

---

## 1. Identifiers

All entities use a string-based UUID v4 identifier:

```ts
type EntityId = string; // UUID v4
```

Every entity has an `id: EntityId` primary key.

---

## 2. Entities

### 2.1 Hotel

| Attribute | Type | Required | Description |
|-----------|------|----------|-------------|
| id | EntityId | Yes | Primary key |
| name | string | Yes | Hotel name |
| address | string | Yes | Physical address |
| stars | number (1-5) | Yes | Hotel star rating |
| reputationScore | number (0-100) | Yes | Current reputation (0-100) |
| budget | Money | Yes | Available operating budget |
| currency | string | Yes | Currency code (e.g., "EUR") |
| createdAt | DateTime | Yes | Creation timestamp |
| updatedAt | DateTime | Yes | Last update timestamp |

**Relationships:**
- One hotel has many `Room`s
- One hotel has many `Employee`s
- One hotel has many `Reservation`s (via rooms)
- One hotel has many `FinancialTransaction`s
- One hotel has many `HotelDay`s
- One hotel has many `GameSession`s

**Business rules:**
- `stars` must be between 1 and 5.
- `reputationScore` must be between 0 and 100.
- `budget` cannot go below 0 (hotel cannot operate with negative budget).

---

### 2.2 RoomType

| Attribute | Type | Required | Description |
|-----------|------|----------|-------------|
| id | EntityId | Yes | Primary key |
| hotelId | EntityId | Yes | FK → Hotel |
| name | string | Yes | e.g., "Single", "Double", "Suite" |
| basePrice | Money | Yes | Base price per night |
| capacity | number | Yes | Max guests |
| amenities | string[] | Yes | List of amenities |
| createdAt | DateTime | Yes | Creation timestamp |

**Relationships:**
- Belongs to one `Hotel`
- One room type has many `Room`s

**Business rules:**
- `capacity` must be >= 1.
- `basePrice` must be > 0.

---

### 2.3 Room

| Attribute | Type | Required | Description |
|-----------|------|----------|-------------|
| id | EntityId | Yes | Primary key |
| hotelId | EntityId | Yes | FK → Hotel |
| roomTypeId | EntityId | Yes | FK → RoomType |
| number | string | Yes | Room number (e.g., "101") |
| floor | number | Yes | Floor number |
| status | RoomStatus | Yes | Current status |
| cleanliness | number (0-100) | Yes | Cleanliness score |
| lastCleanedAt | DateTime | No | Last cleaning timestamp |
| createdAt | DateTime | Yes | Creation timestamp |
| updatedAt | DateTime | Yes | Last update timestamp |

**Relationships:**
- Belongs to one `Hotel`
- Belongs to one `RoomType`
- Has many `Reservation`s (historical)
- Has many `EmployeeTask`s (housekeeping/maintenance)

**Business rules:**
- `cleanliness` must be between 0 and 100.
- A room in `OCCUPIED` or `RESERVED` status cannot be assigned to a new reservation until checked out.
- A room in `MAINTENANCE` or `OUT_OF_ORDER` cannot be reserved.

---

### 2.4 Reservation

| Attribute | Type | Required | Description |
|-----------|------|----------|-------------|
| id | EntityId | Yes | Primary key |
| hotelId | EntityId | Yes | FK → Hotel |
| roomId | EntityId | No | FK → Room; null until a room is assigned |
| guestId | EntityId | Yes | FK → Guest |
| checkInDate | DateTime | Yes | Check-in date/time |
| checkOutDate | DateTime | Yes | Check-out date/time |
| status | ReservationStatus | Yes | Lifecycle status |
| totalAmount | Money | Yes | Total paid amount |
| guestCount | number | Yes | Number of guests |
| specialRequests | string | No | Guest special requests |
| createdAt | DateTime | Yes | Creation timestamp |
| updatedAt | DateTime | Yes | Last update timestamp |

**Relationships:**
- Belongs to one `Hotel`
- Belongs to one `Room`
- Belongs to one `Guest`
- Has many `FinancialTransaction`s
- Has many `Complaint`s

**Business rules:**
- `checkOutDate` must be after `checkInDate`.
- `guestCount` must be <= room type capacity.
- `totalAmount` must be >= 0.

---

### 2.5 Guest

| Attribute | Type | Required | Description |
|-----------|------|----------|-------------|
| id | EntityId | Yes | Primary key |
| name | string | Yes | Full name |
| email | string | Yes | Email address |
| phone | string | No | Phone number |
| satisfactionScore | number (0-100) | Yes | Current satisfaction (0-100) |
| loyaltyLevel | LoyaltyLevel | Yes | Loyalty tier |
| vip | boolean | Yes | VIP status |
| createdAt | DateTime | Yes | Creation timestamp |
| updatedAt | DateTime | Yes | Last update timestamp |

**Relationships:**
- Has many `Reservation`s
- Has many `Complaint`s

**Business rules:**
- `satisfactionScore` must be between 0 and 100.
- Email must be unique.

---

### 2.6 Employee

| Attribute | Type | Required | Description |
|-----------|------|----------|-------------|
| id | EntityId | Yes | Primary key |
| hotelId | EntityId | Yes | FK → Hotel |
| role | EmployeeRole | Yes | Job role |
| name | string | Yes | Full name |
| hireDate | Date | Yes | Hire date |
| salary | Money | Yes | Salary (periodic) |
| skill | number (0-100) | Yes | Skill level |
| fatigue | number (0-100) | Yes | Current fatigue (0-100) |
| performance | number (0-100) | Yes | Performance score (0-100) |
| isActive | boolean | Yes | Currently employed |
| createdAt | DateTime | Yes | Creation timestamp |
| updatedAt | DateTime | Yes | Last update timestamp |

**Relationships:**
- Belongs to one `Hotel`
- Has many `EmployeeTask`s

**Business rules:**
- `skill`, `fatigue`, `performance` must be between 0 and 100.
- An employee with `fatigue >= 90` cannot be assigned new tasks until rested.
- `salary` must be > 0.

---

### 2.7 EmployeeTask

| Attribute | Type | Required | Description |
|-----------|------|----------|-------------|
| id | EntityId | Yes | Primary key |
| employeeId | EntityId | Yes | FK → Employee |
| type | TaskType | Yes | Task type |
| roomId | EntityId | No | FK → Room (if room-related) |
| status | TaskStatus | Yes | Task status |
| dueDate | DateTime | Yes | Due date/time |
| completedAt | DateTime | No | Completion timestamp |
| description | string | No | Task description |
| createdAt | DateTime | Yes | Creation timestamp |

**Relationships:**
- Belongs to one `Employee`
- Optionally related to one `Room`

**Business rules:**
- `completedAt` must be >= `dueDate` if set (task cannot be completed before due).
- Only one active (IN_PROGRESS) task per employee at a time.

---

### 2.8 Service

| Attribute | Type | Required | Description |
|-----------|------|----------|-------------|
| id | EntityId | Yes | Primary key |
| hotelId | EntityId | Yes | FK → Hotel |
| name | string | Yes | Service name |
| category | ServiceCategory | Yes | Category (restaurant, spa, etc.) |
| price | Money | Yes | Service price |
| isActive | boolean | Yes | Service available |
| createdAt | DateTime | Yes | Creation timestamp |

**Relationships:**
- Belongs to one `Hotel`

**Business rules:**
- `price` must be >= 0.

---

### 2.9 Complaint

| Attribute | Type | Required | Description |
|-----------|------|----------|-------------|
| id | EntityId | Yes | Primary key |
| hotelId | EntityId | Yes | FK → Hotel |
| reservationId | EntityId | No | FK → Reservation |
| guestId | EntityId | Yes | FK → Guest |
| category | ComplaintCategory | Yes | Complaint category |
| severity | ComplaintSeverity | Yes | Severity level |
| status | ComplaintStatus | Yes | Resolution status |
| description | string | Yes | Complaint details |
| resolution | string | No | Resolution notes |
| createdAt | DateTime | Yes | Creation timestamp |
| resolvedAt | DateTime | No | Resolution timestamp |

**Relationships:**
- Belongs to one `Hotel`
- Optionally related to one `Reservation`
- Belongs to one `Guest`

**Business rules:**
- Unresolved complaints with `severity = CRITICAL` reduce `Hotel.reputationScore`.
- `resolvedAt` must be set when `status = RESOLVED`.

---

### 2.10 FinancialTransaction

| Attribute | Type | Required | Description |
|-----------|------|----------|-------------|
| id | EntityId | Yes | Primary key |
| hotelId | EntityId | Yes | FK → Hotel |
| type | TransactionType | Yes | INCOME or EXPENSE |
| amount | Money | Yes | Amount in cents (integer) |
| currency | string | Yes | Currency code |
| description | string | Yes | Transaction description |
| date | DateTime | Yes | Transaction date |
| relatedId | EntityId | No | FK to related entity (reservation, task, etc.) |
| createdAt | DateTime | Yes | Creation timestamp |

**Relationships:**
- Belongs to one `Hotel`

**Business rules:**
- `amount` stored as integer cents to avoid floating-point errors.
- `amount` must be > 0.
- `date` cannot be in the future.

---

### 2.11 HotelDay

| Attribute | Type | Required | Description |
|-----------|------|----------|-------------|
| id | EntityId | Yes | Primary key |
| hotelId | EntityId | Yes | FK → Hotel |
| date | Date | Yes | Simulation date |
| revenue | Money | Yes | Total revenue for the day |
| expense | Money | Yes | Total expense for the day |
| occupancyRate | number (0-100) | Yes | Occupancy percentage |
| guestCount | number | Yes | Number of guests checked in |
| events | string[] | No | Random events that occurred |
| createdAt | DateTime | Yes | Creation timestamp |

**Relationships:**
- Belongs to one `Hotel`

**Business rules:**
- One `HotelDay` per hotel per date (unique constraint on hotelId + date).
- `occupancyRate` must be between 0 and 100.
- `revenue` and `expense` must be >= 0.

---

### 2.12 GameSession

| Attribute | Type | Required | Description |
|-----------|------|----------|-------------|
| id | EntityId | Yes | Primary key |
| hotelId | EntityId | Yes | FK → Hotel |
| playerId | EntityId | Yes | Player identifier |
| startDate | DateTime | Yes | Session start |
| currentDay | number | Yes | Current simulation day number |
| score | number | Yes | Current gamification score |
| isActive | boolean | Yes | Session active |
| createdAt | DateTime | Yes | Creation timestamp |
| updatedAt | DateTime | Yes | Last update timestamp |

**Relationships:**
- Belongs to one `Hotel`

**Business rules:**
- Only one active game session per hotel at a time.
- `score` must be >= 0.
- `currentDay` must be >= 1.

---

### 2.13 GameState

| Attribute | Type | Required | Description |
|-----------|------|----------|-------------|
| id | EntityId | Yes | Primary key |
| hotelId | EntityId | Yes | FK → Hotel |
| currentDay | number | Yes | Current simulation day number (>= 1) |
| currentTime | DateTime | Yes | Current simulation time |
| isPaused | boolean | Yes | Whether the simulation is paused |
| speedMultiplier | number | Yes | Time speed multiplier (1.0 = real-time) |
| lastTickAt | DateTime | Yes | Timestamp of the last save |
| revision | number | Yes | Grows with each accepted batch of commands (optimistic lock) |
| snapshot | string | No | Full state of the rules engine (JSON text, `shared/sim/types.ts`) |
| checksum | string | No | Checksum of the snapshot |
| lastBatchId | EntityId | No | Last batch applied (a retry is applied once) |
| client | JSON | No | Interface data (position, mission, speed) |
| createdAt | DateTime | Yes | Creation timestamp |
| updatedAt | DateTime | Yes | Last update timestamp |

**Relationships:**
- Belongs to one `Hotel`

**Business rules:**
- Only one `GameState` per hotel at a time (unique constraint on hotelId).
- `speedMultiplier` must be > 0.
- `currentDay` must be >= 1.
- Time only advances through the commands replayed by the backend (`docs/architecture.md` §6.1).

---

### 2.14 Player

`id`, `username` (unique, lower case), `passwordHash` (bcrypt), `createdAt`. `GameSession.playerId` is the id of a player; one active session per player.

---

### 2.15 Construction

`id`, `hotelId`, `itemId` (catalogue id, unique per hotel), `label`, `kind`, `cost` (cents), `status` (`IN_PROGRESS` | `COMPLETED`), `readyDay`, `createdAt`, `updatedAt`. Written by the game only.

---

## 3. Enums

### RoomStatus
```
VACANT        → room is empty and available
RESERVED      → room has a future reservation
OCCUPIED      → guest is checked in
DIRTY         → guest checked out, needs cleaning
CLEANING      → housekeeper is cleaning
MAINTENANCE   → under maintenance
OUT_OF_ORDER  → not usable
```

### Room Status Transitions
```
VACANT → RESERVED (reservation created)
RESERVED → OCCUPIED (check-in)
OCCUPIED → DIRTY (check-out)
DIRTY → CLEANING (housekeeping assigned)
CLEANING → VACANT (cleaning complete)
VACANT → MAINTENANCE (maintenance issue found)
MAINTENANCE → VACANT (maintenance complete)
VACANT → OUT_OF_ORDER (severe issue)
OUT_OF_ORDER → VACANT (repaired)
```

### ReservationStatus
```
PENDING    → reservation created, not yet confirmed
CONFIRMED  → reservation confirmed
CHECKED_IN → guest checked in
CHECKED_OUT → guest checked out
CANCELLED  → reservation cancelled
NO_SHOW    → guest did not arrive
```

### Reservation Lifecycle
```
PENDING → CONFIRMED (confirmation)
CONFIRMED → CHECKED_IN (check-in)
CONFIRMED → CANCELLED (cancellation)
CONFIRMED → NO_SHOW (no-show timeout)
CHECKED_IN → CHECKED_OUT (check-out)
```

### EmployeeRole
```
RECEPTIONIST, HOUSEKEEPER, MAINTENANCE, CHEF, WAITER, BELLHOP, MANAGER
```

### TaskType
```
CLEAN_ROOM, MAINTENANCE_ROOM, DELIVER_SERVICE, PREPARE_MEAL, GREET_GUEST, OTHER
```

### TaskStatus
```
PENDING, IN_PROGRESS, COMPLETED, CANCELLED
```

### EmployeeRole → TaskType mapping (business rule)
- HOUSEKEEPER → CLEAN_ROOM
- MAINTENANCE → MAINTENANCE_ROOM
- RECEPTIONIST → GREET_GUEST
- CHEF / WAITER → PREPARE_MEAL
- MANAGER → OTHER

### LoyaltyLevel
```
BRONZE, SILVER, GOLD, PLATINUM
```

### ServiceCategory
```
RESTAURANT, BAR, SPA, LAUNDRY, OTHER
```

### ComplaintCategory
```
ROOM_CLEANLINESS, ROOM_MAINTENANCE, NOISE, SERVICE_SPEED, FOOD_QUALITY, STAFF_BEHAVIOR, BILLING, OTHER
```

### ComplaintSeverity
```
LOW, MEDIUM, HIGH, CRITICAL
```

### ComplaintStatus
```
OPEN, IN_PROGRESS, RESOLVED, CLOSED
```

### TransactionType
```
INCOME, EXPENSE
```

### TaskType (extended)
```
CLEAN_ROOM, FIX_MAINTENANCE, DELIVER_ROOM_SERVICE, PREPARE_MEAL, CHECK_IN_GUEST, CHECK_OUT_GUEST, OTHER
```

---

## 4. Value Objects

### Money
- Stored as integer cents (e.g., 1500 = 15.00 EUR)
- Cannot be negative
- Currency is a 3-letter ISO code (ISO 4217)

### Coordinates (for Phaser rendering)
- `x: number`, `y: number` — position in the 2D hotel map

---

## 5. Business Rules Summary

1. **One database, one domain.** All entities defined here are shared by both developers.
2. **Room status transitions** are strictly enforced; invalid transitions are rejected by the domain layer.
3. **Reservation lifecycle** is strictly enforced; a reservation cannot skip states.
4. **Financial transactions** use integer cents; every transaction must have a type (INCOME/EXPENSE).
5. **Employee fatigue** increases with tasks; rest reduces it. Fatigued employees cannot be assigned new tasks.
6. **Guest satisfaction** affects hotel reputation. Unresolved critical complaints reduce reputation.
7. **One active game session** per hotel at a time.
8. **One HotelDay** per hotel per date.

---

## 6. Shared TypeScript Types (Reference)

The following TypeScript types mirror this domain model and live in `shared/entities.ts`, `shared/enums.ts`, and `shared/dtos.ts`. Both frontend and backend import from `shared/`:

```ts
// shared/enums.ts
export enum RoomStatus { VACANT, RESERVED, OCCUPIED, DIRTY, CLEANING, MAINTENANCE, OUT_OF_ORDER }
export enum ReservationStatus { PENDING, CONFIRMED, CHECKED_IN, CHECKED_OUT, CANCELLED, NO_SHOW }
export enum EmployeeRole { RECEPTIONIST, HOUSEKEEPER, MAINTENANCE, CHEF, WAITER, MANAGER }
export enum TaskStatus { PENDING, IN_PROGRESS, COMPLETED, CANCELLED }
export enum TransactionType { INCOME, EXPENSE }
export enum ComplaintStatus { OPEN, IN_PROGRESS, RESOLVED, CLOSED }
export enum ComplaintSeverity { LOW, MEDIUM, HIGH, CRITICAL }
```

These types **must not** be redefined in `frontend/` or `backend/` locally.