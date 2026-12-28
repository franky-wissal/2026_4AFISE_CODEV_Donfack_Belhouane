# HOTEL EMPIRE — Frontend Requirements

> Requirements written at the start of the project (M0). For what is available today, including accounts and online games, see `docs/api-contracts.md` and `integration-issues.md`.

**Owner:** Developer 2 (Frontend & Game Interface)
**Milestone:** produced during frontend M0
**Audit date:** 2026-12-06
**Status:** Baseline — official sources are themselves "Draft – pending validation by both developers"

## Legend

Every statement is tagged with its nature:

| Tag | Meaning |
|-----|---------|
| **[VERIFIED]** | Read directly in an official repository document (source cited) |
| **[DECISION]** | Confirmed by the frontend developer (Developer 2) |
| **[RECOMMENDATION]** | Technical recommendation made during M0, with justification |
| **[ASSUMPTION]** | Provisional assumption, to be confirmed |
| **[PENDING]** | Integration decision requiring the teammate — see `docs/integration-issues.md` |

## Sources

Repository: `https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane`

| Ref | Branch @ commit | Documents |
|-----|-----------------|-----------|
| S-MAIN | `main` @ `36d9beb` (2026-12-02) | `README.md`, `docs/*.md`, `milestones/M0–M7/README.md`, `shared/*.ts`, `docker-compose.yml` |
| S-M1 | `feature/m1-architecture-domain` @ `e25390a` (2026-12-02, **not merged**) | WebSocket section in `docs/architecture.md`, `GameState` in `docs/domain-model.md`, `backend/prisma/schema.prisma` |
| S-OPS | `hotel-operations` @ `fd5ac86` (2026-12-04, **not merged**) | Backend at `src/`, frontend skeleton at `frontend/` |

---

## 1. Technology stack

| ID | Requirement | Tag | Source |
|----|-------------|-----|--------|
| FR-STK-01 | Next.js with the **App Router** | [VERIFIED] | S-MAIN `docs/architecture.md` §2 |
| FR-STK-02 | Next.js version **14.2.x** | [DECISION] | Developer 2 |
| FR-STK-03 | React **18** | [DECISION] / [VERIFIED] React mandatory | `docs/architecture.md` §2 |
| FR-STK-04 | TypeScript throughout | [VERIFIED] | `docs/architecture.md` §2 |
| FR-STK-05 | **Phaser 3** for the 2D canvas (not Phaser 4) | [VERIFIED] | `docs/architecture.md` §2 |
| FR-STK-06 | Tailwind CSS | [VERIFIED] | `docs/architecture.md` §2 |
| FR-STK-07 | Unit tests: **Vitest + React Testing Library** | [VERIFIED] | `docs/testing-strategy.md` §2.1 |
| FR-STK-08 | Phaser tests: custom utilities + Vitest | [VERIFIED] | `docs/testing-strategy.md` §9 |
| FR-STK-09 | E2E tests: **Playwright** (shared, `tests/e2e/` at repo root) | [VERIFIED] | `docs/testing-strategy.md` §2.3 |
| FR-STK-10 | API simulation with **Mock Service Worker (MSW)**, opt-in only, never replacing real integration | [DECISION] | Developer 2 |
| FR-STK-11 | Real-time transport: **Socket.io client**, provisional | [DECISION] / [PENDING] INT-02 | S-M1 `docs/architecture.md` §6.1 |
| FR-STK-12 | Node.js **18+** required by the project; Next.js 14.2 itself needs ≥ 18.17 | [VERIFIED] (project) / [RECOMMENDATION] use Node 20 LTS | S-MAIN `README.md`; skeleton Dockerfile uses `node:20-alpine` |

## 2. Architecture rules

| ID | Requirement | Tag | Source |
|----|-------------|-----|--------|
| FR-ARC-01 | **No business logic in the frontend.** Business rules (status transitions, lifecycle, finances, scoring) belong to the backend domain/application layers | [VERIFIED] | `docs/architecture.md` §3.1, §10; M3 acceptance criteria |
| FR-ARC-02 | Phaser rendering is a **view concern**, not a domain concern | [VERIFIED] | `docs/architecture.md` §4 |
| FR-ARC-03 | Frontend knows nothing about backend internals beyond the API contract | [VERIFIED] | `docs/architecture.md` §4 |
| FR-ARC-04 | Shared types/enums/DTOs/validation are imported from `shared/` and **never redefined locally** | [VERIFIED] | `README.md` Rules; `docs/domain-model.md` §6 |
| FR-ARC-05 | No independent copy of `shared/` without documented provenance | [DECISION] | Developer 2 |
| FR-ARC-06 | Folder layout: `app/`, `components/`, `phaser/`, `lib/` (with `lib/shared/` re-exports), `tests/{components,phaser,lib}` | [VERIFIED] | `docs/architecture.md` §9 (note: §3 says `frontend/shared/`, §9 says `frontend/lib/shared/` — inconsistency INT-13) |
| FR-ARC-07 | All HTTP calls centralised in dedicated service modules (one per resource group) | [DECISION] | Developer 2 |
| FR-ARC-08 | Real-time implementation isolated behind a dedicated service, not connected until protocol is verified | [DECISION] | Developer 2 |
| FR-ARC-09 | Frontend developed in `C:\Users\Wissal\Documents\frontend`, independent from the repository until integration is organised | [DECISION] | Developer 2 |

## 3. API consumption

| ID | Requirement | Tag | Source |
|----|-------------|-----|--------|
| FR-API-01 | Base path `/api`, JSON, UTF-8 | [VERIFIED] | `docs/api-contracts.md` §1 |
| FR-API-02 | Base URL configured by `NEXT_PUBLIC_API_URL`, default `http://localhost:3001/api` | [VERIFIED] | `docker-compose.yml` (frontend service) |
| FR-API-03 | Identifiers are UUID v4 strings | [VERIFIED] | `docs/api-contracts.md` §1 |
| FR-API-04 | **Money is integer cents**; the UI formats it (e.g. `1500` → `15,00 €`) and never does float arithmetic on amounts | [VERIFIED] cents / [RECOMMENDATION] formatting via `Intl.NumberFormat('fr-FR')` | `docs/api-contracts.md` §1 |
| FR-API-05 | Dates are ISO 8601 strings; displayed in French locale | [VERIFIED] / [DECISION] French | `docs/api-contracts.md` §1 |
| FR-API-06 | Error responses: `{ error: { code, message, details? }, timestamp, requestId }` with codes `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `UNAUTHORIZED`, `FORBIDDEN`, `INTERNAL_ERROR` | [VERIFIED] | `docs/api-contracts.md` §2 |
| FR-API-07 | The client must **not assume one success envelope** for every endpoint (raw vs `ApiResponse<T>` is unresolved) | [DECISION] / [PENDING] INT-03 | Developer 2 |
| FR-API-08 | Only endpoints listed in `docs/api-contracts.md` §4 may be called; **no invented endpoints** | [DECISION] / [VERIFIED] change process §8 | Developer 2 |
| FR-API-09 | Mutating requests (POST/PATCH/DELETE) carry `Authorization: Bearer <token>` | [VERIFIED] | `docs/api-contracts.md` §3 |
| FR-API-10 | Token supplied through a configurable token provider; **no hardcoded token or credential** | [DECISION] / [PENDING] INT-05 (no login endpoint) | Developer 2 |
| FR-API-11 | 409 `CONFLICT` responses (business rule violations) must be shown to the user as understandable French messages, not swallowed | [RECOMMENDATION] | 409 is the backend's business-rule signal (`docs/api-contracts.md` §2) |

### 3.1 Endpoints available to the frontend [VERIFIED] (`docs/api-contracts.md` §4)

| Group | Endpoints |
|-------|-----------|
| Hotels | `GET /hotels`, `GET /hotels/:id` |
| Rooms | `GET /rooms` (`hotelId`, `status`, `roomTypeId`), `POST /rooms`, `GET /rooms/:id`, `PATCH /rooms/:id`, `DELETE /rooms/:id` |
| Reservations | `GET /reservations` (filters), `POST /reservations`, `GET /reservations/:id`, `PATCH /reservations/:id` (cancel = `{status:"CANCELLED"}`) |
| Check-in/out | `POST /check-in`, `POST /check-out` |
| Guests | `GET /guests`, `POST /guests`, `GET /guests/:id` |
| Employees | `GET /employees` (filters), `POST /employees`, `GET /employees/:id`, `PATCH /employees/:id` |
| Tasks | `GET /employees/:id/tasks`, `POST /employees/:id/tasks`, `PATCH /tasks/:id` |
| Services | `GET /services`, `POST /services` |
| Complaints | `GET /complaints`, `POST /complaints`, `PATCH /complaints/:id` |
| Finance | `GET /finance/transactions`, `POST /finance/transactions`, `POST /finance/daily-close` |
| Hotel day | `GET /hotel-day` |
| Game session | `GET /game-session`, `POST /game-session`, `PATCH /game-session/:id` |
| Random events | `POST /random-events` |
| Scoring | `GET /scoring` |

Not available (do **not** call): `POST /hotels` (DTO exists, endpoint not documented), any RoomType endpoint, any login endpoint, `/reservations/:id/cancel`, `/tasks/:id/complete` — see INT-04, INT-05, SK-05.

## 4. Real-time communication

| ID | Requirement | Tag | Source |
|----|-------------|-----|--------|
| FR-RT-01 | Backend pushes live state via NestJS Gateway + **Socket.io** | [VERIFIED] on unmerged branch only | S-M1 `docs/architecture.md` §6.1 |
| FR-RT-02 | Channels: `game:tick` (B→F), `game:event` (B→F), `game:action` (F→B), `game:state` (bidirectional, full sync on connect/reconnect) | [VERIFIED] on unmerged branch only | S-M1 §6.1 |
| FR-RT-03 | Frontend keeps a local copy of game state and reconciles it with server pushes | [VERIFIED] on unmerged branch only | S-M1 §6.1 |
| FR-RT-04 | REST stays for CRUD; WebSocket for the live loop | [VERIFIED] on unmerged branch only | S-M1 §6.1 |
| FR-RT-05 | Payload schemas, URL/namespace, auth handshake are **undefined** | [PENDING] INT-02 | — |
| FR-RT-06 | No connection to a real server until protocol and events are verified | [DECISION] | Developer 2 |

## 5. 2D environment (Phaser)

| ID | Requirement | Tag | Source |
|----|-------------|-----|--------|
| FR-2D-01 | 2D **top-down** hotel | [VERIFIED] | `README.md`; M3 |
| FR-2D-02 | Areas: **reception/lobby, guest rooms, restaurant, housekeeping, maintenance, staff area** | [VERIFIED] | M3 objectives; `docs/team-responsibilities.md` §2 |
| FR-2D-03 | Scenes lifecycle: boot, preload, create, update | [VERIFIED] | M3 tasks |
| FR-2D-04 | Guest and employee **NPC presentation** in Phaser | [VERIFIED] | `docs/team-responsibilities.md` §2; M4 |
| FR-2D-05 | Room visual state reflects `RoomStatus` (VACANT, RESERVED, OCCUPIED, DIRTY, CLEANING, MAINTENANCE, OUT_OF_ORDER) | [VERIFIED] enum / [RECOMMENDATION] distinct colour + icon per status for accessibility | `shared/enums.ts` |
| FR-2D-06 | Click-to-manage: clicking a map element opens React management UI | [VERIFIED] "click-to-manage" | `docs/team-responsibilities.md` §2 |
| FR-2D-07 | Visual direction: modern **pixel-art-inspired**, premium hotel identity | [DECISION] | Developer 2 |
| FR-2D-08 | Room positions on the map: source undecided (no coordinates in Prisma; optional `coordinates` in `shared/entities.ts`) | [PENDING] INT-06 | — |
| FR-2D-09 | `Coordinates {x, y}` value object exists for Phaser rendering | [VERIFIED] | `docs/domain-model.md` §4; `shared/enums.ts` |

## 6. Management UI (React)

| ID | Requirement | Tag | Source |
|----|-------------|-----|--------|
| FR-UI-01 | Dashboards: **occupancy, revenue, satisfaction, reputation, employee performance** | [VERIFIED] | `docs/team-responsibilities.md` §2; M3 |
| FR-UI-02 | Forms, modals, notifications, menus | [VERIFIED] | M3 tasks; `docs/team-responsibilities.md` §2 |
| FR-UI-03 | Operations UI covering: rooms, reservations, check-in/out, guests, employees & tasks, services, complaints, finance, daily close | [ASSUMPTION] derived from the endpoints the frontend is expected to consume | `docs/api-contracts.md` §4 |
| FR-UI-04 | Gamification UI: score/level, reputation gauge, satisfaction meter, daily objectives, feedback animations | [VERIFIED] | M5 tasks |
| FR-UI-05 | Random event presentation | [VERIFIED] | M4 tasks |
| FR-UI-06 | **Interface language: French** (`<html lang="fr">`); code identifiers stay English to match `shared/` | [DECISION] | Developer 2 |
| FR-UI-07 | Premium hotel management dashboard look | [DECISION] | Developer 2 |
| FR-UI-08 | Client-side form validation uses the shared Zod schemas (`shared/validation.ts`) once importable | [VERIFIED] schemas exist / [PENDING] INT-01, INT-07 | `docs/architecture.md` §5 |

## 7. Quality

| ID | Requirement | Tag | Source |
|----|-------------|-----|--------|
| FR-QA-01 | Frontend component coverage **> 80%** | [VERIFIED] | `docs/testing-strategy.md` §6; M3, M6 |
| FR-QA-02 | Test locations: `tests/components/`, `tests/phaser/`, `tests/lib/`; names `*.test.ts(x)` or `*.spec.ts(x)` | [VERIFIED] | `docs/testing-strategy.md` §4 |
| FR-QA-03 | E2E: 100% of main flows (check-in → stay → check-out → daily close → score) | [VERIFIED] | M4, M6 |
| FR-QA-04 | Performance check includes Phaser FPS | [VERIFIED] | M6 |
| FR-QA-05 | Test results recorded in docs must be real executed results, never invented | [VERIFIED] | `docs/ai-collaboration.md` §4 |
| FR-QA-06 | Conventional commits, scope `frontend`; PRs reference the milestone | [VERIFIED] | `docs/git-workflow.md` §5, §7 |
| FR-QA-07 | Developer 2 works on branch `feature/game-interface` (from `develop`) when the frontend joins the repository | [VERIFIED] | `docs/git-workflow.md` §2 |

## 8. Delivery

| ID | Requirement | Tag | Source |
|----|-------------|-----|--------|
| FR-DEL-01 | `frontend/Dockerfile`; compose service `frontend` on port 3000 runs `npm run dev`, volume-mounts `./frontend` | [VERIFIED] | `docker-compose.yml` |
| FR-DEL-02 | Env vars in `.env.example`; `.env` never committed | [VERIFIED] | M7; `docs/architecture.md` §8 |
| FR-DEL-03 | Frontend README with setup, run and test commands | [VERIFIED] | M7 |
