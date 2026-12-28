# HOTEL EMPIRE – API Contracts

**Version:** 1.0  
**Status:** Draft – pending validation by both developers  
**Last updated:** 2026-12-02  
**Author:** Backend Developer (OpenCode)

> **This is the single source of truth for all API contracts.**  
> The frontend developer consumes these contracts.  
> The backend developer implements these contracts.  
> Any change requires mutual agreement and a Pull Request.

---

## 1. Conventions

- **Base path:** `/api`
- **Format:** JSON
- **Character encoding:** UTF-8
- **Identifiers:** UUID v4 strings
- **Money:** Integer cents (e.g., `1500` = 15.00 EUR)
- **Dates:** ISO 8601 strings (e.g., `2026-12-02T14:30:00Z`)
- **Trailing slash:** Not required; both `/api/rooms` and `/api/rooms/` work

---

## 2. Error Format

All error responses use this structure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human readable error message",
    "details": { "field": "reason" }
  },
  "timestamp": "2026-12-02T14:30:00Z",
  "requestId": "uuid-v4"
}
```

### Standard HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200 | OK |
| 201 | Created |
| 204 | No Content |
| 400 | Bad Request (validation error) |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 409 | Conflict (business rule violation) |
| 422 | Unprocessable Entity (semantic error) |
| 500 | Internal Server Error |

### Error Codes

| Code | HTTP | Meaning |
|------|------|---------|
| `VALIDATION_ERROR` | 400 | Request body validation failed |
| `NOT_FOUND` | 404 | Resource not found |
| `CONFLICT` | 409 | Business rule violation (e.g., invalid room status transition) |
| `UNAUTHORIZED` | 401 | Missing or invalid authentication |
| `FORBIDDEN` | 403 | Insufficient permissions |
| `INTERNAL_ERROR` | 500 | Unexpected server error |

---

## 3. Authentication

- **Scheme:** Bearer token (JWT, valid 7 days), obtained from §4.16
- **Header:** `Authorization: Bearer <token>`
- **Role:** `manager` (player)
- Auth applies to all mutating endpoints (POST, PATCH, DELETE).

---

## 4. Endpoints

### 4.1 Hotels

#### GET /api/hotels
List all hotels.

**Query params:** none

**Response 200:**
```json
[
  {
    "id": "uuid",
    "name": "Grand Hotel",
    "address": "123 Main St",
    "stars": 4,
    "reputationScore": 85,
    "budget": 50000,
    "currency": "EUR",
    "createdAt": "2026-12-01T00:00:00Z",
    "updatedAt": "2026-12-01T00:00:00Z"
  }
]
```

#### GET /api/hotels/:id
Get a single hotel by ID.

**Response 200:** Hotel object (same shape as above)

**Response 404:** `NOT_FOUND`

---

### 4.2 Rooms

#### GET /api/rooms
List rooms. Optional filters: `hotelId`, `status`, `roomTypeId`.

**Query params:**
- `hotelId?: string`
- `status?: RoomStatus`
- `roomTypeId?: string`

**Response 200:** Array of Room objects

#### POST /api/rooms
Create a new room.

**Request body:**
```json
{
  "hotelId": "uuid",
  "roomTypeId": "uuid",
  "number": "101",
  "floor": 1,
  "status": "VACANT",
  "cleanliness": 100
}
```

**Response 201:** Created Room object

**Response 400:** `VALIDATION_ERROR`

**Response 409:** `CONFLICT` (room number already exists on this floor/hotel)

#### GET /api/rooms/:id
Get a single room.

**Response 200:** Room object

**Response 404:** `NOT_FOUND`

#### PATCH /api/rooms/:id
Update a room (partial). Allows status transitions.

**Request body:** Partial Room fields

**Response 200:** Updated Room object

**Response 400:** `VALIDATION_ERROR`

**Response 404:** `NOT_FOUND`

**Response 409:** `CONFLICT` (invalid status transition)

#### DELETE /api/rooms/:id
Delete a room (only if no active reservations).

**Response 204:** No Content

**Response 404:** `NOT_FOUND`

**Response 409:** `CONFLICT` (room has active reservations)

---

### 4.3 Reservations

#### GET /api/reservations
List reservations. Filters: `hotelId`, `roomId`, `guestId`, `status`, `checkInDate`, `checkOutDate`.

**Response 200:** Array of Reservation objects

#### POST /api/reservations
Create a reservation.

**Request body:**
```json
{
  "roomId": "uuid",
  "guestId": "uuid",
  "checkInDate": "2026-12-05T15:00:00Z",
  "checkOutDate": "2026-12-07T11:00:00Z",
  "guestCount": 2,
  "specialRequests": "Late check-in"
}
```

**Response 201:** Created Reservation object

**Response 400:** `VALIDATION_ERROR`

**Response 409:** `CONFLICT` (room not available for dates)

#### GET /api/reservations/:id
Get a single reservation.

**Response 200:** Reservation object

**Response 404:** `NOT_FOUND`

#### PATCH /api/reservations/:id
Update/cancel a reservation.

**Request body:** `{ "status": "CONFIRMED" }` (the room is then `RESERVED` and check-in possible) or `{ "status": "CANCELLED" }`

**Response 200:** Updated Reservation object

**Response 400:** `VALIDATION_ERROR`

**Response 404:** `NOT_FOUND`

**Response 409:** `CONFLICT` (invalid lifecycle transition)

---

### 4.4 Check-in / Check-out

#### POST /api/check-in
Check a guest into a room.

**Request body:**
```json
{
  "reservationId": "uuid"
}
```

**Response 200:**
```json
{
  "reservationId": "uuid",
  "roomId": "uuid",
  "guestId": "uuid",
  "checkedInAt": "2026-12-05T15:00:00Z"
}
```

**Response 400:** `VALIDATION_ERROR`

**Response 409:** `CONFLICT` (already checked in, or room not ready)

#### POST /api/check-out
Check a guest out of a room.

**Request body:**
```json
{
  "reservationId": "uuid"
}
```

**Response 200:**
```json
{
  "reservationId": "uuid",
  "roomId": "uuid",
  "guestId": "uuid",
  "checkedOutAt": "2026-12-07T11:00:00Z",
  "roomStatus": "DIRTY"
}
```

**Response 400:** `VALIDATION_ERROR`

**Response 404:** `NOT_FOUND`

**Response 409:** `CONFLICT` (not currently checked in)

---

### 4.5 Guests

#### GET /api/guests
List guests.

**Response 200:** Array of Guest objects

#### POST /api/guests
Create a guest.

**Request body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "+33600000000",
  "loyaltyLevel": "BRONZE",
  "vip": false
}
```

**Response 201:** Created Guest object

**Response 400:** `VALIDATION_ERROR`

**Response 409:** `CONFLICT` (email already exists)

#### GET /api/guests/:id
Get a single guest.

**Response 200:** Guest object

**Response 404:** `NOT_FOUND`

---

### 4.6 Employees

#### GET /api/employees
List employees. Filter: `hotelId`, `role`, `isActive`.

**Response 200:** Array of Employee objects

#### POST /api/employees
Create an employee.

**Request body:**
```json
{
  "hotelId": "uuid",
  "role": "HOUSEKEEPER",
  "name": "Jane Smith",
  "hireDate": "2026-01-15",
  "salary": 200000,
  "skill": 75
}
```

**Response 201:** Created Employee object

#### GET /api/employees/:id
Get a single employee.

**Response 200:** Employee object

#### PATCH /api/employees/:id
Update an employee.

**Request body:** Partial Employee fields

**Response 200:** Updated Employee object

---

### 4.7 Employee Tasks

#### GET /api/employees/:id/tasks
List tasks for an employee. Filter: `status`.

**Response 200:** Array of EmployeeTask objects

#### POST /api/employees/:id/tasks
Assign a task to an employee.

**Request body:**
```json
{
  "type": "CLEAN_ROOM",
  "roomId": "uuid",
  "dueDate": "2026-12-02T16:00:00Z",
  "description": "Clean room 101 after checkout"
}
```

**Response 201:** Created EmployeeTask object

**Response 409:** `CONFLICT` (employee already has an in-progress task)

#### PATCH /api/tasks/:id
Update task status (e.g., mark completed).

**Request body:**
```json
{
  "status": "COMPLETED",
  "completedAt": "2026-12-02T15:45:00Z"
}
```

**Response 200:** Updated EmployeeTask object

---

### 4.8 Services

#### GET /api/services
List services. Filter: `hotelId`, `category`, `isActive`.

**Response 200:** Array of Service objects

#### POST /api/services
Create a service.

**Request body:**
```json
{
  "hotelId": "uuid",
  "name": "Breakfast",
  "category": "RESTAURANT",
  "price": 1500,
  "isActive": true
}
```

**Response 201:** Created Service object

---

### 4.9 Complaints

#### GET /api/complaints
List complaints. Filter: `hotelId`, `guestId`, `status`, `severity`.

**Response 200:** Array of Complaint objects

#### POST /api/complaints
Create a complaint.

**Request body:**
```json
{
  "guestId": "uuid",
  "reservationId": "uuid",
  "category": "ROOM_CLEANLINESS",
  "severity": "MEDIUM",
  "description": "Room was not cleaned"
}
```

**Response 201:** Created Complaint object

#### PATCH /api/complaints/:id
Update complaint status/resolution.

**Request body:**
```json
{
  "status": "RESOLVED",
  "resolution": "Room cleaned and discount applied"
}
```

**Response 200:** Updated Complaint object

---

### 4.10 Financial Transactions

#### GET /api/finance/transactions
List transactions. Filter: `hotelId`, `type`, `dateFrom`, `dateTo`.

**Response 200:** Array of FinancialTransaction objects

#### POST /api/finance/transactions
Record a financial transaction.

**Request body:**
```json
{
  "type": "INCOME",
  "amount": 15000,
  "currency": "EUR",
  "description": "Room 101 – 2 nights",
  "date": "2026-12-05T11:00:00Z",
  "relatedId": "uuid"
}
```

**Response 201:** Created FinancialTransaction object

**Response 400:** `VALIDATION_ERROR`

---

### 4.11 Daily Close

#### POST /api/finance/daily-close
Close the current hotel day and compute revenue/expense.

**Request body:**
```json
{
  "hotelId": "uuid",
  "date": "2026-12-02"
}
```

**Response 200:** HotelDay object

**Response 409:** `CONFLICT` (day already closed)

---

### 4.12 Hotel Day

#### GET /api/hotel-day
Get current/open hotel day. Query: `hotelId`, `date`.

**Response 200:** HotelDay object

**Response 404:** `NOT_FOUND` (no day recorded yet)

---

### 4.13 Game Session

#### GET /api/game-session
Get active game session. Query: `hotelId`.

**Response 200:** GameSession object

#### POST /api/game-session
Create or update a game session.

**Request body:**
```json
{
  "hotelId": "uuid",
  "playerId": "uuid",
  "currentDay": 1,
  "score": 0
}
```

**Response 200/201:** GameSession object

#### PATCH /api/game-session/:id
Update game session (score, currentDay).

**Request body:** Partial GameSession fields

**Response 200:** Updated GameSession object

---

### 4.14 Random Events

#### POST /api/random-events
Trigger a random event for the hotel day.

**Request body:**
```json
{
  "hotelId": "uuid",
  "date": "2026-12-02"
}
```

**Response 200:**
```json
{
  "eventType": "PIPE_LEAK",
  "description": "A pipe leaked in room 205. Maintenance required.",
  "affectedRoomId": "uuid",
  "cost": 5000
}
```

**Response 409:** `CONFLICT` (event already triggered today)

---

### 4.15 Scoring

#### GET /api/scoring
Get current score and gamification metrics. Query: `hotelId`.

**Response 200:**
```json
{
  "score": 1250,
  "level": 1,
  "reputationScore": 85,
  "guestSatisfaction": 78,
  "profitability": 42000,
  "dailyObjectivesCompleted": 3
}
```

`level` follows the thresholds of the game: 0, 1 500, 4 000, 8 000 and 14 000 points. For a hotel run by a game, every value is computed from the stored game state.

---

### 4.16 Accounts

#### POST /api/auth/register
Create a player account.

**Request body:** `{ "username": "wissal", "password": "at least 8 characters" }`. The username has 3 to 24 letters, digits, `-` or `_`; case is ignored.

**Response 201:** `{ "token": "jwt", "player": { "id": "uuid", "username": "wissal" } }`

**Response 400:** `VALIDATION_ERROR` · **Response 409:** `CONFLICT` (username taken)

#### POST /api/auth/login
Same body as register.

**Response 200:** same as register · **Response 401:** `UNAUTHORIZED`

#### GET /api/auth/me
Player of the token. **Response 200:** `{ "id", "username" }` · **Response 401:** `UNAUTHORIZED`

---

### 4.17 Game Saves

The backend owns the state of an online game. The browser applies each action at once with the shared rules engine (`shared/sim/`) and sends the same **commands**; the backend replays them on its own state. It never accepts a state, an amount or a score from the browser. All endpoints need a token and only give access to the player's own game.

#### POST /api/game-saves
Start a new game: creates the hotel of day 1. The previous game is closed; its hotel stays readable.

**Response 201:** GameSaveDto
```json
{
  "sessionId": "uuid",
  "hotelId": "uuid",
  "revision": 0,
  "checksum": "1522c27ce1c913",
  "state": { "day": 1, "minute": 420, "...": "SimState, shared/sim/types.ts" },
  "client": null,
  "savedAt": "2026-12-28T18:00:00.000Z"
}
```

#### GET /api/game-saves/current
**Response 200:** GameSaveDto · **Response 404:** `NOT_FOUND` (no game in progress)

#### POST /api/game-saves/:id/commands
Play commands (`:id` = `sessionId`). An optional `X-Client-Id` header names the device, which is then not notified of its own changes (§6.1 of the architecture).

**Request body:**
```json
{
  "batchId": "uuid",
  "revision": 12,
  "commands": [{ "name": "advance", "args": [1] }, { "name": "assignRoom", "args": ["g5", "101"] }],
  "checksum": "optional: state of the browser after the last command",
  "client": { "player": { "x": 336, "y": 212 }, "mission": {}, "speed": 1 }
}
```

- `commands`: 0 to 500; names and arguments are listed in `shared/sim/commands.ts`. An empty batch takes the game over from another device.
- `batchId`: sending the same batch again (lost answer) applies it once.
- `client`: interface data, stored but not interpreted.

**Response 200:** `{ "revision": 13, "checksum": "...", "savedAt": "..." }`

**Response 400:** `VALIDATION_ERROR` (unknown command, bad argument, too many commands) · **Response 403:** `FORBIDDEN` (game of another player) · **Response 404:** `NOT_FOUND` (game closed)

**Response 409:** `CONFLICT` (the game is at another revision, or the checksum differs). Nothing is written: the browser loads the current game again.

Each accepted batch also updates, in the same transaction, the rooms, guests, reservations, employees, tasks, services, complaints, transactions, constructions, hotel days and the game session of the hotel, so every GET endpoint above shows the game. **Writing** to such a hotel through the other endpoints answers 403 `FORBIDDEN`.

---

### 4.18 Constructions

#### GET /api/constructions
Works and purchases of a hotel. Query: `hotelId` (required).

**Response 200:** Array of Construction objects (`itemId`, `label`, `kind`, `cost`, `status`: `IN_PROGRESS` | `COMPLETED`, `readyDay`)

---

## 5. Shared TypeScript DTOs

These types live in `shared/dtos.ts` and are imported by both frontend and backend:

```ts
// Example DTO shapes (full definitions in shared/dtos.ts)
export interface CreateRoomDto {
  hotelId: string;
  roomTypeId: string;
  number: string;
  floor: number;
  status: RoomStatus;
  cleanliness: number;
}

export interface CreateReservationDto {
  roomId: string;
  guestId: string;
  checkInDate: string;
  checkOutDate: string;
  guestCount: number;
  specialRequests?: string;
}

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
```

---

## 6. Validation Rules

| Field | Rule |
|-------|------|
| `email` | Valid email format, unique |
| `checkOutDate` | Must be after `checkInDate` |
| `guestCount` | Must be >= 1 and <= room type capacity |
| `amount` (money) | Integer cents, > 0 |
| `stars` | 1-5 |
| `reputationScore` | 0-100 |
| `cleanliness` | 0-100 |
| `skill`, `fatigue`, `performance` | 0-100 |
| `occupancyRate` | 0-100 |
| Room number | Unique per hotel + floor |
| `date` | Cannot be in the future |

---

## 7. Versioning

- API version 1 is under `/api` (no version prefix for MVP).
- Breaking changes require a new minor version (e.g., `/api/v2`) and mutual agreement.
- Non-breaking changes (new optional fields, new endpoints) are backward-compatible.

---

## 8. Change Process

1. Propose change in issue/PR discussion.
2. Both developers agree.
3. Update `docs/api-contracts.md` and `shared/dtos.ts`.
4. Backend implements; frontend consumes.
5. Update tests accordingly.

No endpoint may be modified without updating this document first.