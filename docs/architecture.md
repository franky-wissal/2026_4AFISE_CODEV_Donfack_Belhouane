# HOTEL EMPIRE – Technical Architecture

**Version:** 1.0  
**Status:** Draft – pending validation by both developers  
**Last updated:** 2026-12-02  
**Author:** Senior Software Architect (OpenCode)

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
- Migrations (`prisma/migrations/`)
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

Because the game runs in **continuous real-time**, the backend pushes live state updates to the frontend via **WebSocket** (NestJS Gateway + Socket.io), in addition to the REST API.

| Channel | Direction | Payload |
|---------|-----------|---------|
| `game:tick` | Backend → Frontend | Current simulation time, hotel state, room statuses, employee positions/fatigue, guest states, active incidents |
| `game:event` | Backend → Frontend | Random event triggered (pipe leak, elevator failure, power outage, etc.) |
| `game:action` | Frontend → Backend | Player interaction (check-in, check-out, assign task, cancel reservation, etc.) |
| `game:state` | Bidirectional | Full game state synchronization on connect / reconnect |

- The frontend maintains a local copy of the game state and reconciles it with server pushes.
- The backend runs a periodic **tick** (simulation step) that advances time, updates employee fatigue, spawns guests, and checks for incidents.
- REST endpoints remain for CRUD operations and configuration; WebSocket handles the live game loop.

---

## 7. Database (Single Shared)

- **Engine:** PostgreSQL (via Docker)
- **ORM:** Prisma
- **Schema:** `prisma/schema.prisma` (single source of truth for both developers)
- **Migrations:** `prisma/migrations/` — version-controlled; applied via `prisma migrate dev` / `prisma migrate deploy`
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
│   ├── components/
│   ├── phaser/
│   ├── lib/
│   │   └── shared/          # re-exports of shared types
│   ├── tests/
│   ├── package.json
│   ├── next.config.js
│   └── tailwind.config.ts
├── shared/                  # Shared TypeScript types, enums, DTOs, validation
│   ├── entities.ts
│   ├── enums.ts
│   ├── dtos.ts
│   └── validation.ts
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
├── tests/                   # E2E and shared test fixtures
├── rapport/                 # Final project report
├── docker-compose.yml
├── .env.example
├── .gitignore
├── README.md
└── package.json (optional root workspace)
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

## 11. Open Items (to validate in M1)

- [ ] Backend framework: NestJS vs Express (proposed: NestJS)
- [ ] Database: PostgreSQL (proposed)
- [ ] Authentication strategy (session vs JWT; MVP: simple manager session)
- [ ] Shared types location: root `shared/` vs `frontend/lib/shared`
- [ ] Phaser scene structure and asset pipeline

These must be confirmed in **M1** before implementation begins.