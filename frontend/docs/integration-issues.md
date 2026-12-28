# HOTEL EMPIRE — Integration Issues & Existing Frontend Defects

**Owner:** Developer 2 (Frontend)
**Milestone:** produced during frontend M0
**Audit date:** 2026-12-06
**Purpose:** list every backend/shared dependency that affects the frontend, with a provisional frontend strategy, so the work can continue without blocking on the teammate. Each INT item is written so it can be turned into a GitHub issue **by Developer 2** (this document does not open issues).

## Legend

| Tag | Meaning |
|-----|---------|
| **[VERIFIED]** | Observed directly in the repository (branch @ commit cited) |
| **[RECOMMENDATION]** | Provisional frontend strategy, justified |
| **[ASSUMPTION]** | Provisional assumption, to be confirmed |
| **[PENDING]** | Needs the teammate's agreement |

Severity: **Blocking** (prevents a milestone acceptance criterion) · **High** (forces rework if guessed wrong) · **Medium** · **Low**.

Branches referenced: `main` @ `36d9beb`, `feature/m1-architecture-domain` @ `e25390a` (unmerged), `hotel-operations` @ `fd5ac86` (unmerged).

---

## Status after the integration (2026-12-28)

| Item | Status |
|------|--------|
| INT-01 shared imports | Done: alias `@shared/*`, `externalDir`, rules engine in `shared/sim/` |
| INT-02 real-time | Done: Socket.IO gateway, `game:state` and `game:event` (`docs/architecture.md` §6.1) |
| INT-03 envelope | Settled: raw success bodies |
| INT-04 room types | **Open**: no endpoint; `GET /rooms` gives `roomTypeId` only |
| INT-05 login | Done: `/auth/register`, `/auth/login`, `/auth/me` |
| INT-06 room positions | Settled: layout owned by the frontend |
| INT-07 `shared/validation.ts` | Done: `z.enum` on imported lists |
| INT-09 error codes | Done: 401, 403, domain and database errors mapped; `details` still not sent |

The sections below are the original audit, kept as history.

## Part A — Integration issues

### INT-01 — How the frontend imports `shared/` · Blocking (M3)

- **[VERIFIED]** `shared/` lives at the repository root (`main`). `shared/index.ts` re-exports `enums`, `entities`, `dtos`, `validation`. There is no `shared/package.json`. The skeleton maps `@shared/*` → `../shared/*` (`hotel-operations` `frontend/tsconfig.json`).
- **[VERIFIED]** The frontend currently lives in a standalone folder (`C:\Users\Wissal\Documents\frontend`), so `../shared` does not exist.
- **Impact:** typed API services, DTO usage and shared Zod validation cannot compile against the real types.
- **[RECOMMENDATION] target solution:** once the frontend is placed at `frontend/` in the repository, use one path alias `@shared/*` → `../shared/*`, enable Next.js `experimental.externalDir: true` so files outside the app root are compiled, and mirror the alias in the Vitest config. All app code imports shared types through **one boundary module** `lib/shared/index.ts` (matches `docs/architecture.md` §9), so the resolution strategy can change in one place. An npm workspace (`shared/package.json`) is the cleaner alternative but changes a shared file and needs agreement.
- **[RECOMMENDATION] interim (standalone folder):** M1 code does not depend on domain types. If typed work must start before integration, the only acceptable option is a **read-only, documented snapshot** of `shared/` pinned to a commit SHA, with a provenance file and never edited locally — **to be explicitly approved by Developer 2 in M1**; it is not created in M0.
- **[PENDING]** Teammate: agree on alias vs workspace; agree that `shared/` must compile on its own (see INT-07).

### INT-02 — Real-time protocol (Socket.io) · High (M4)

- **[VERIFIED]** `feature/m1-architecture-domain` adds `docs/architecture.md` §6.1: NestJS Gateway + **Socket.io**; channels `game:tick`, `game:event`, `game:action`, `game:state`. Not merged into `main`; not present in `docs/api-contracts.md`.
- **[VERIFIED]** The skeleton's `lib/websocket.ts` uses the native browser `WebSocket` with a `{channel, payload}` JSON frame. A native WebSocket client cannot talk to a Socket.io server (Socket.io has its own protocol).
- **[VERIFIED]** No payload schemas, URL/namespace, auth handshake, tick rate, or reconnection semantics are documented. `shared/` has no `GameState` type (it exists only in the Prisma schema / domain doc on the unmerged branch).
- **[RECOMMENDATION]** Use `socket.io-client` v4 as the provisional target, behind a `RealtimeService` interface with two implementations: a disabled/no-op one (default) and a mock one for development. Socket created with `autoConnect: false`. Activation only via an explicit env flag (e.g. `NEXT_PUBLIC_REALTIME_ENABLED`, default `false`). Payloads typed as `unknown` and validated at the boundary until shared types exist. **No connection to a real server** until INT-02 is closed.
- **[PENDING]** Teammate: confirm Socket.io; provide URL/namespace, event names, payload types (ideally added to `shared/`), auth mechanism, merge date of the branch.

### INT-03 — Success response envelope · High (M3)

- **[VERIFIED]** Errors have a single documented envelope (`docs/api-contracts.md` §2). Success responses are documented as raw objects/arrays ("Response 200: Array of Room objects"), **but** `shared/dtos.ts` and `api-contracts.md` §5 define `ApiResponse<T> { data?, error?, timestamp, requestId }`.
- **[VERIFIED]** Backend stub `hotel-operations` `src/presentation/controllers/room.controller.ts` returns `{ rooms: [], hotelId, status }` for `GET /rooms` — neither raw array nor `ApiResponse`.
- **[RECOMMENDATION]** Each service function declares how its success body is decoded (one decoder per endpoint). Default decoder follows the contract as written (raw body). A tolerant decoder accepts `{ data: T }` only where explicitly configured. Mismatches raise a typed `ApiContractError` (logged in development) instead of silently producing `undefined`.
- **[PENDING]** Teammate: state whether success responses are raw or wrapped, and fix the stub controllers accordingly.

### INT-04 — RoomType endpoint missing · High (M3)

- **[VERIFIED]** `RoomType` is an entity (`docs/domain-model.md` §2.2) referenced by `Room.roomTypeId` and `POST /rooms`, and needed for capacity/price display — but no RoomType endpoint exists in `docs/api-contracts.md`.
- **[RECOMMENDATION]** Do not invent `GET /room-types`. Room UI shows `roomTypeId` only (or a "type inconnu" fallback) until the contract is extended. Room creation form is deferred.
- **[PENDING]** Teammate: add a RoomType endpoint to the contract (or embed room type in Room responses).

### INT-05 — Authentication: no login endpoint · High (M3)

- **[VERIFIED]** Contract §3: Bearer token (or session cookie) on mutating endpoints, role `manager`. No login/token endpoint documented. `docker-compose.yml` sets `JWT_SECRET`. Backend `AuthGuard` (`hotel-operations` `src/presentation/middleware/auth.middleware.ts`) currently **returns `true` for every request** (MVP).
- **[VERIFIED]** `POST /game-session` requires `playerId`, whose origin is undefined.
- **[RECOMMENDATION]** `TokenProvider` abstraction in the API layer: `getToken(): string | null`, set at runtime (in-memory). The `Authorization` header is attached only when a token is present. **No token in source code or committed env files.** A dev-only token may be supplied through an uncommitted `.env.local` if ever needed. `playerId` is a [PENDING] input — no UI generates one until defined.
- **[PENDING]** Teammate: login endpoint (or decision that MVP has no auth), token format/lifetime, origin of `playerId`.

### INT-06 — Room positions on the 2D map · High (M3)

- **[VERIFIED]** `shared/entities.ts` has optional `Room.coordinates?: Coordinates`. `docs/domain-model.md` §2.3 Room table has no coordinates. Prisma schema (`feature/m1-architecture-domain`) has no coordinate columns.
- **[RECOMMENDATION]** The hotel **layout is a presentation concern owned by the frontend**: a static layout definition (areas, tiles, room slots keyed by `floor` + `number`) inside `phaser/`. API rooms are matched to slots by `floor`/`number`. If the backend later returns `coordinates`, they take precedence. This keeps business data in the backend and rendering in the frontend (`docs/architecture.md` §4).
- **[ASSUMPTION]** Room numbers are unique per hotel + floor (contract §6 validation rule), so `floor`+`number` is a stable key.
- **[PENDING]** Teammate: confirm layout ownership; decide whether `coordinates` stays in `shared/`.

### INT-07 — `shared/validation.ts` portability · Medium (M3)

- **[VERIFIED]** It uses `require("./enums")` inside `z.nativeEnum(...)` and imports `zod`, which is declared in no `package.json` on `main`. `z.string().date()` requires zod ≥ 3.23.
- **[ASSUMPTION]** `require` inside an ESM/TypeScript module may fail or lose typing under Next.js bundling and Vitest; to be verified in M3, not assumed.
- **[RECOMMENDATION]** Frontend declares `zod` (≥ 3.23, < 4) as its own dependency when shared validation is first used. Request that `require(...)` be replaced by normal `import { RoomStatus } from "./enums"`.
- **[PENDING]** Teammate: fix the imports; agree on zod version.

### INT-08 — `TaskType` inconsistency · Medium (M3/M4)

- **[VERIFIED]** `docs/domain-model.md` §3 defines `TaskType` twice: (`CLEAN_ROOM, MAINTENANCE_ROOM, DELIVER_SERVICE, PREPARE_MEAL, GREET_GUEST, OTHER`) and an "extended" list (`CLEAN_ROOM, FIX_MAINTENANCE, DELIVER_ROOM_SERVICE, PREPARE_MEAL, CHECK_IN_GUEST, CHECK_OUT_GUEST, OTHER`). `shared/enums.ts` implements the extended list. The role → task mapping uses names from the first list (`MAINTENANCE_ROOM`, `GREET_GUEST`) that do not exist in code.
- **[RECOMMENDATION]** Frontend uses only `shared/enums.ts` values (source of truth in code). Task assignment UI does not hardcode a role → task mapping (it is a business rule; the backend validates).
- **[PENDING]** Teammate: clean up the domain doc.

### INT-09 — Error code mapping in backend · Medium (M3)

- **[VERIFIED]** `hotel-operations` `src/presentation/exception-filters/http-exception.filter.ts` maps every 4xx other than 404/409 to `VALIDATION_ERROR` (so 401/403 become `VALIDATION_ERROR`) and never sends `details`.
- **[RECOMMENDATION]** Frontend error handling branches on **HTTP status first**, then on `error.code`; `details` is optional.
- **[PENDING]** Teammate: map 401 → `UNAUTHORIZED`, 403 → `FORBIDDEN`, include validation `details`.

### INT-10 — CORS and API base URL · Low

- **[VERIFIED]** Backend enables CORS (`NestFactory.create(AppModule, { cors: true })`), global prefix `api`, Swagger at `/api/docs` (`hotel-operations` `src/main.ts`). Compose sets `NEXT_PUBLIC_API_URL=http://localhost:3001/api`.
- **[RECOMMENDATION]** Browser calls the backend directly at `NEXT_PUBLIC_API_URL`. **No Next.js `/api` rewrite** (avoids the double `/api/api` defect SK-04 and keeps `/api` free in the Next app). Revisit only if cookies/session auth require same-origin.
- **[ASSUMPTION]** Production CORS will be restricted; not a frontend concern in M1–M3.

### INT-11 — Backend location vs compose · Low (M7)

- **[VERIFIED]** Backend code on `hotel-operations` is at repository root `src/` and `prisma/`; `docker-compose.yml` builds `./backend`; `feature/m1-architecture-domain` puts Prisma at `backend/prisma/`.
- **Impact on frontend:** none until M7 Docker integration. Recorded for completeness.
- **[PENDING]** Teammate: align with `docs/architecture.md` §9.

### INT-12 — Two competing `frontend/` implementations · High (merge time)

- **[VERIFIED]** `hotel-operations` contains a `frontend/` skeleton authored on the backend branch. Developer 2 builds the frontend independently in a local folder.
- **[RECOMMENDATION]** Before the local frontend is merged, the teammate's `frontend/` should be removed from `hotel-operations` (by its author, or replaced via Developer 2's `feature/game-interface` PR). Frontend files are Developer 2's ownership area (`docs/team-responsibilities.md` §2), but per collaboration rule 1 we do not overwrite without communicating.
- **[PENDING]** Teammate: agree on how the skeleton is retired.

### INT-13 — Documentation inconsistencies affecting the frontend · Low

- **[VERIFIED]** `docs/architecture.md` §3 lists `frontend/shared/` while §9 lists `frontend/lib/shared/`. The skeleton has both `frontend/shared/index.ts` and (in its README) `lib/shared.ts`.
- **[RECOMMENDATION]** Use `lib/shared/` (§9, the detailed structure).
- **[VERIFIED]** `docs/domain-model.md` §2.7: "`completedAt` must be >= `dueDate`" (a task cannot be completed before it is due) — probably inverted; backend concern. Frontend will display backend 409 messages and not enforce the rule.
- **[VERIFIED]** No pagination is defined for list endpoints. **[RECOMMENDATION]** Frontend handles full arrays; paging is client-side until defined.
- **[VERIFIED]** `POST /hotels` is not documented although `CreateHotelDto` exists. **[RECOMMENDATION]** No hotel-creation UI until documented.

### INT-14 — Team rule on AI tooling · Process

- **[VERIFIED]** `docs/ai-collaboration.md` (draft): "Do not create Claude Code configuration or documentation. Use OpenCode as the coding harness."
- **Decision (Developer 2):** keep using Claude Code for now; create no AI configuration files until the rule is clarified. AI usage should still be recorded honestly per `docs/ai-collaboration.md` §3.
- **[PENDING]** Team: clarify the rule.

### INT-15 — Official M0 sign-off · Process

- **[VERIFIED]** `milestones/M0/README.md` status: "Completed – foundation documents created, pending human validation by both developers". The sign-off table in `docs/team-responsibilities.md` §6 is empty.
- **[PENDING]** Both developers: sign off the official M0. Frontend M0 (this work) does not replace it.

---

## Part B — Existing frontend skeleton defects

**Location:** branch `hotel-operations` @ `fd5ac86`, folder `frontend/` (authored 2026-12-04). **Not reused automatically; left untouched** (decision of Developer 2). All defects below were found by **static reading only** — the skeleton was not installed, built or run.

Verdict meaning: **Reuse** = may be taken as-is (after approval) · **Repair** = the idea is right, the code needs fixing · **Replace** = rewrite from scratch · **Reference** = useful only as documentation of intent.

| ID | File | Defect [VERIFIED by reading] | Consequence | Verdict |
|----|------|------------------------------|-------------|---------|
| SK-01 | `app/error.tsx` | Starts with `"use strict"` instead of `"use client"` | Next.js requires error boundaries to be Client Components → build error | Replace |
| SK-02 | `lib/websocket.ts` | Native `WebSocket` with custom `{channel,payload}` frames, while the architecture specifies Socket.io; handlers typed `any`; `console.log` everywhere; no reconnection | Cannot talk to a Socket.io gateway | Replace (INT-02) |
| SK-03 | `package.json` | Declares `axios` and `socket.io-client` but code uses `fetch` and native WebSocket; `playwright` instead of `@playwright/test`; `@vitejs/plugin-react` used in config but not declared; no `@testing-library/user-event`; caret ranges (`^14.0.0`) not pinned to 14.2.x; `phaser ^3.60.0` | Unused deps, broken test config, non-reproducible installs | Replace |
| SK-04 | `next.config.js` | Rewrite `/api/:path*` → `${NEXT_PUBLIC_API_URL}/api/:path*`; with the compose value (`…:3001/api`) this produces `/api/api/...`. `images.domains` is deprecated | Broken proxy | Replace (INT-10) |
| SK-05 | `lib/api.ts` | Calls `POST /reservations/:id/cancel` and `PATCH /tasks/:id/complete`, which are **not in the contract** (contract: `PATCH /reservations/:id` with `status`, `PATCH /tasks/:id`); assumes every response is `ApiResponse<T>`; no `Authorization` header; throws plain `Error` losing `code`/`details`; most calls untyped; `RequestInfo` concatenated into a string | Contract violations, lost error information | Repair (structure per resource is a good idea) → in practice rewrite |
| SK-06 | `phaser/scenes/HotelMapScene.ts` | Stores `this.add.circle()` (an `Arc`) in a `Map<string, Sprite>` and calls `setTint` (Arc has no `setTint`) → TypeScript error; emits on `this.scene.events` instead of `this.events`; colour map duplicated; `DIRTY` same colour as `OCCUPIED`; hardcoded French text inside Phaser | Does not type-check; wrong event bus | Reference (status colour idea) |
| SK-07 | `phaser/scenes/BootScene.ts` | Loads `assets/images/*.png` that do not exist in the repo | 404 at runtime, missing textures | Replace |
| SK-08 | `phaser/scenes/DashboardScene.ts` | Dashboard drawn in Phaser text | Conflicts with React dashboards (M3: "React dashboards display hotel data") | Replace (dashboards belong to React) |
| SK-09 | `phaser/` (whole) | No React ↔ Phaser bridge, no client-only/dynamic import (Phaser accesses `window` → SSR failure risk), no game config | Cannot be mounted in Next.js as is | Replace |
| SK-10 | `tsconfig.json` | Excludes `tests` from type-checking; `@/*` maps to `./*` while separate aliases also exist | Type errors in tests undetected | Repair |
| SK-11 | `vite.config.ts` | Should be `vitest.config.ts`; no setup file for jest-dom; no coverage config | Coverage target not measurable | Replace |
| SK-12 | `tests/**` | All three tests are `expect(true).toBe(true)` placeholders | 0 real coverage | Replace |
| SK-13 | `tailwind.config.ts` | Scans `./pages/**` (unused with App Router), no theme | Fine but empty | Reuse/Repair (trivial) |
| SK-14 | `app/page.tsx` | Hardcoded `http://localhost:3001/api/docs`; uses `<a>` instead of `next/link` for `/dashboard` (route does not exist) | Broken link, environment-specific URL | Replace |
| SK-15 | `Dockerfile` | Builds for production (`npm run build` + `start`) while compose runs `npm run dev` with volumes; `package-lock.json*` optional → non-reproducible | Mismatch with compose | Repair in M7 |
| SK-16 | `shared/index.ts` | `export * from "../../shared"` — resolves to repo-root `shared/` only when inside the repo; duplicate of alias strategy | Two resolution mechanisms | Replace (INT-01) |
| SK-17 | `postcss.config.js`, `app/globals.css`, `app/layout.tsx`, `app/loading.tsx` | Standard boilerplate; `layout.tsx` already `lang="fr"` | No defect found | Reuse-equivalent (standard scaffold output) |

**Overall recommendation [RECOMMENDATION]:** create a fresh scaffold in M1 (standard Next.js 14.2 output is equivalent to the reusable files SK-13/SK-17) and use the skeleton only as a **reference of intent** (folder layout, scene names, per-resource API services, French UI). Nothing in it is worth copying verbatim.
