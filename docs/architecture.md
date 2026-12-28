# HOTEL EMPIRE – Technical Architecture

**Version:** 1.0  
**Status:** Draft – pending validation by both developers  
**Last updated:** 2026-12-28  
**Author:** Équipe HOTEL EMPIRE

---

## 1. Overview

Hotel Empire is a **single, coherent application** built by two developers sharing:

- **One** GitHub repository (`franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane`)
- **One** application architecture
- **One** shared database
- **One** shared domain model
- **One** shared API contract

No separate applications or independent databases are permitted. The application is a 2D top-down hotel management simulation (serious game) with a Next.js/Phaser frontend and a TypeScript backend.

---

## 2. Technology Stack

| Layer | Technology | Justification |
|-------|-----------|---------------|
| Frontend framework | Next.js (App Router) | React-based, SSR/SSG, API routes, TypeScript-first |
| UI library | React | Mandatory; component-based UI |
| 2D rendering | Phaser 3 | Mandatory; top-down hotel simulation canvas |
| Styling | Tailwind CSS | Mandatory; utility-first, rapid UI iteration |
| Language | TypeScript | Mandatory; shared types across frontend/backend |
| Backend | **Node.js + NestJS** | TypeScript throughout; clean modular architecture; shared DTOs/types with frontend; strong ecosystem; easy for academic team |
| Database | **PostgreSQL** | Single shared relational DB; ACID for financial transactions; rich relationships; JSONB for flexible simulation state |
| ORM | Prisma | Type-safe TypeScript client; migrations; single source of truth for schema |
| API | REST (JSON) | Simple, frontend-friendly; contracts documented in `docs/api-contracts.md` |
| Infrastructure | Docker + Docker Compose | Reproducible dev/prod environments; environment variables |
| Tests (backend) | Jest + Supertest | Domain, integration, API tests |
| Tests (frontend) | Vitest + React Testing Library | Component tests |
| Tests (Phaser) | Custom test utilities | Scene/simulation logic tests |
| E2E | Playwright | Full-game flows across frontend + backend |

### Backend Justification (NestJS)

NestJS enforces a modular structure that maps cleanly to Clean Architecture (domain → application → infrastructure → presentation). It runs TypeScript natively, letting both developers share the same type definitions and validation schemas. For a two-student academic project, a single-language (TypeScript) full-stack stack reduces context-switching and integration friction.

---

## 3. Clean Architecture Layering

```
backend/
  src/
    domain/           # Entities, value objects, business rules, repository INTERFACES (ports)
    application/      # Use cases, application services, DTOs, validators
    infrastructure/   # Prisma repositories, PostgreSQL, external services, mappers
    presentation/     # NestJS controllers, DTOs, exception filters, middleware
frontend/
  app/                # Next.js App Router (pages, API routes, layouts)
  components/         # React UI components
  phaser/             # Phaser 3 scenes, game objects, simulation entities
  lib/                # API client, shared types
  shared/             # Re-exported shared types/contracts
shared/               # Shared TypeScript types, constants, enums, validation schemas
```

### 3.1 Layer Responsibilities

**Domain** (`backend/src/domain`)
- Pure TypeScript entities (Hotel, Room, Reservation, Guest, Employee, etc.)
- Value objects (Money, RoomStatus, ReservationStatus, EmployeeRole, etc.)
- Business rules and invariants (encapsulated in entities/domain services)
- Repository interfaces (ports): `IHotelRepository`, `IRoomRepository`, `IReservationRepository`, `IGuestRepository`, `IEmployeeRepository`, `IEmployeeTaskRepository`, `IServiceRepository`, `IComplaintRepository`, `IFinancialTransactionRepository`, `IHotelDayRepository`, `IGameSessionRepository`
- **No dependency** on React, Phaser, NestJS, Prisma, or the database.

**Application** (`backend/src/application`)
- Use cases orchestrating domain logic:
  - `BookRoomUseCase`, `CancelReservationUseCase`
  - `CheckInGuestUseCase`, `CheckOutGuestUseCase`
  - `AssignEmployeeTaskUseCase`, `CompleteTaskUseCase`
  - `ProcessDailyCycleUseCase`, `TriggerRandomEventUseCase`
  - `RecordFinancialTransactionUseCase`
- Application services and DTOs
- Translates between domain entities and DTOs
- Depends only on Domain.

**Infrastructure** (`backend/src/infrastructure`)
- Prisma ORM client and PostgreSQL connection
- Repository implementations (adapters) implementing domain interfaces
- External services (random event generator, notification service)
- Mappers between domain entities and Prisma models
- Migrations (`backend/prisma/migrations/`)
- Depends on Domain + Application.

**Presentation** (`backend/src/presentation`)
- NestJS controllers (REST endpoints)
- Request/DTO validation
- Exception handling and error formatting
- Depends on Application + Domain.

**Presentation (Frontend)** (`frontend/`)
- Next.js pages, React components, Phaser scenes
- API client consuming the shared contracts
- **No business logic** — delegates to the backend API.

---

## 4. Dependency Rule

Dependencies point **inward**:

```
Outer (Presentation) → Application → Domain (Inner)
Infrastructure → Domain
```

- Domain knows nothing about outer layers.
- Frontend knows nothing about backend internals beyond the shared API contract.
- Phaser rendering is a **view concern**, not a domain concern.

---

## 5. Shared Types (Single Source of Truth)

A `shared/` package holds TypeScript types, enums, and validation schemas imported by both frontend and backend:

- `shared/entities.ts` — domain entity shapes
- `shared/enums.ts` — RoomStatus, ReservationStatus, EmployeeRole, etc.
- `shared/dtos.ts` — API request/response DTOs
- `shared/validation.ts` — Zod schemas for request validation

Both developers **must** import from this shared location and must not redefine types locally.

---

## 6. API Layer

The backend exposes a REST API under `/api`. The frontend consumes it via a typed API client. Full contract details are in `docs/api-contracts.md`.

Authentication is scoped to the academic project: a simple session/token identifies the player as hotel manager. Role-based access is limited to `manager` (player) for now.

---

### 6.1 Real-time Communication (WebSocket)

The game is a 2D world that must react at once, so the simulation **runs in the browser** and is **replayed by the backend**, which is the authority (server-authoritative replay):

```
Browser                                       Backend
action → shared/sim engine → screen
       → queue of commands ── POST /game-saves/:id/commands ──► same engine on the stored state
                                                               checksum equal? → one transaction:
                                                               snapshot + relational tables
       ◄────────────── 200 revision / 409 load again ─────────
other devices of the player ◄──────── Socket.IO ─────────────── game:state, game:event
```

- The rules engine lives in **`shared/sim/`**. It must stay deterministic: random numbers only from the seed kept in the state, no clock, no browser or Node API. `frontend/features/game/sim/*` only re-exports it.
- Commands are sent every 2 s, on "Sauvegarder", at the end of the day and when the tab closes. Without a network the game goes on and the queue is sent later.
- `GameState.revision` is an optimistic lock: the last device that opens a game plays it, the others go back to the title screen.
- `backend/src/domain/entities/hotel-projection.ts` turns the game state into the rows of §7, so the REST endpoints show the hotel of the game.
- Without an account the game stays in **demo mode**: same engine, saved in the browser only.

Socket.IO gateway (`backend/src/infrastructure/realtime/game.gateway.ts`), default namespace, same port as the API. The handshake carries `auth: { token, clientId }`; a socket without a valid token is closed.

| Channel | Direction | Payload |
|---------|-----------|---------|
| `game:state` | Backend → Frontend | `{ sessionId, revision, day, minute }`: the game was saved by another device |
| `game:event` | Backend → Frontend | JSON object whose `type` is `guest.checked-in`, `guest.checked-out`, `random-event.triggered` or `day.closed`, with display fields (`guestName`, `roomNumber`, `eventType`, `description`, `date`) |

The client also knows `reservation.created` and `task.assigned`, which the backend does not send. The channels `game:tick` and `game:action` of the first design are **not used**: the clock runs in the browser and actions go through REST, which gives an answer and a transaction to each batch.

---

## 7. Database (Single Shared)

- **Engine:** PostgreSQL (via Docker)
- **ORM:** Prisma
- **Schema:** `backend/prisma/schema.prisma` (single source of truth for both developers)
- **Migrations:** `backend/prisma/migrations/` — version-controlled; applied via `prisma migrate dev` / `prisma migrate deploy`
- **Persistent game state:** table `gameState` stores the live simulation state (current time, day, paused/speed settings, last tick timestamp) so the game can resume between sessions.
- No developer may create a separate database or schema.

See `docs/domain-model.md` for the entity-relationship design.

---

## 8. Infrastructure (Docker Compose)

`docker-compose.yml` defines one shared stack:

- `db` — PostgreSQL
- `backend` — NestJS API
- `frontend` — Next.js
- (optional) `pgadmin` — database inspection

Environment variables are centralized in `.env.example` and loaded at runtime. Developers copy `.env.example` → `.env` locally and never commit secrets.

---

## 9. Repository Structure

```
hotel-empire/
├── backend/                 # NestJS API (Clean Architecture)
│   ├── src/
│   │   ├── domain/
│   │   ├── application/
│   │   ├── infrastructure/
│   │   └── presentation/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   ├── tests/
│   ├── package.json
│   ├── tsconfig.json
│   └── nest-cli.json
├── frontend/                # Next.js + React + Phaser + Tailwind
│   ├── app/
│   ├── features/game/       # game store, UI, saves, server session
│   ├── phaser/
│   ├── lib/                 # API and Socket.IO clients, config
│   │   └── shared/          # re-exports of shared types
│   ├── tests/
│   ├── package.json
│   ├── next.config.mjs
│   └── tailwind.config.ts
├── shared/                  # Shared TypeScript types, enums, DTOs, validation
│   ├── entities.ts
│   ├── enums.ts
│   ├── dtos.ts
│   ├── validation.ts
│   └── sim/                 # deterministic game rules engine
├── docs/
│   ├── architecture.md
│   ├── domain-model.md
│   ├── api-contracts.md
│   ├── git-workflow.md
│   ├── team-responsibilities.md
│   ├── testing-strategy.md
│   ├── ai-collaboration.md
│   └── decisions/           # ADRs (Architecture Decision Records)
├── milestones/
│   ├── M0/
│   ├── M1/
│   ├── M2/
│   ├── M3/
│   ├── M4/
│   ├── M5/
│   ├── M6/
│   └── M7/
├── tests/                   # E2E drafts and shared test fixtures
├── rapport/                 # Final project report
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

---

## 10. Rules for Both Developers

1. **One repository.** Never create a second repository.
2. **One database.** Never provision an independent database.
3. **Shared domain.** Import entities/enums from `shared/`; do not redefine locally.
4. **Shared contracts.** Any API change requires mutual agreement and a PR.
5. **Clean Architecture.** Keep business logic in `backend/src/domain` and `backend/src/application` — independent of React and Phaser.
6. **No destructive Git ops** without human approval (see `docs/git-workflow.md`).

---

## 11. Choices made since M1

- Backend framework: **NestJS** (implemented)
- Database: **PostgreSQL** with Prisma (implemented)
- Authentication strategy: **JWT** accounts (implemented, §6.1)
- Shared types location: root **`shared/`** (implemented)
- Phaser scene structure: **`BootScene` → `HotelScene`**, art drawn in code (implemented, §12)

This is what the code does today. The matching ADRs are still to be written (`docs/decisions/README.md`).

---

## 12. 2D Hotel Map (Phaser)

The game shows one top-down hotel (3/4 perspective) drawn in code: no image asset is loaded. The map is **pure data** (no Phaser import), so it is unit-tested in `frontend/tests/game/hotelMap.test.ts`. The rendering is checked in a real browser by `frontend/tests/e2e/scenes.spec.ts`, which also takes the captures below.

### 12.1 Scenes

| Scene | Role | Next |
|-------|------|------|
| `BootScene` | Draws every texture and animation (`phaser/art/registerTextures.ts`) and stores the portraits in the registry | Starts `HotelScene` |
| `HotelScene` | The world: map, director, NPCs, rooms, lighting. It reports `ready` to the store (title screen), then keeps running while the player plays | Stays active. Changing area only moves the camera |

`phaser/createGame.ts` registers the scenes in this order and puts the game store in the registry (`preBoot`). React draws the HUD and the panels on top of the canvas.

### 12.2 Grid and files

- Tiles are 16 px (`phaser/world/grid.ts`). The map spans columns −50 to 99 and 31 rows. The west wing uses **negative** columns, so the M3.1 lobby coordinates never changed.
- `hotelMap.ts`: tiles, wall styles, props, interactable spots, lights, NPC routes, collision rectangles and the lobby/office layout.
- `westWing.ts`: the room block of the ground floor. `extensions.ts`: restaurant, first floor, areas, portals and construction sites. `propCatalog.ts`: prop sizes. `pathfinding.ts`: walking routes of the NPCs. `ambience.ts`: time-of-day lighting.
- `phaser/actors/`: guests, staff, room states (door lights, key rack) and the visuals of what is built.

### 12.3 Areas and zones

The camera is bound to one **area** at a time (`AREAS` in `extensions.ts`). The player moves between areas through two **portals**: the restaurant door and the elevators (`PORTALS`). A portal works only once its area is built.

| Area | Columns | Zones (M3 requirement) |
|------|---------|------------------------|
| Ground floor (`ground`) | −50 to 38 | **Reception**: desk, key rack, guest queue, ledger and entrance. Lobby lounge, elevators and notice board. **Rooms** 101–109 in the west wing. **Housekeeping**: linen room with washer and cart, public toilets. **Maintenance**: works areas behind barriers. **Staff**: director's office with the staff board, the office computer and the staff corner |
| Restaurant (`restaurant`) | 41 to 63 | **Restaurant**: dining room with tables, and the kitchen (stove, counter, pass) behind a staff door |
| First floor (`floor1`) | 64 to 99 | Landing at the elevators and **rooms** 201–206 (two suites) |

Everything is painted from the start. What is not built yet (rooms 105–109, restaurant, first floor) is covered by the scene and closed by a gate, which is a dynamic collision rectangle. It is opened when the works end overnight.

| Ground floor | Restaurant | First floor |
|---|---|---|
| ![Ground floor](images/map-ground.png) | ![Restaurant](images/map-restaurant.png) | ![First floor](images/map-floor1.png) |

The captures show every area once all of the construction catalogue is built.
