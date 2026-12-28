# HOTEL EMPIRE – Team Responsibilities

**Version:** 1.0  
**Status:** Draft – pending validation by both developers  
**Last updated:** 2026-12-28  
**Author:** Équipe HOTEL EMPIRE

> **ONE project, ONE repository, ONE architecture, ONE database.**  
> Both developers share responsibility for the whole application succeeding.

---

## 1. Developer 1 – Hotel Operations & Backend

### Primary responsibilities
- **Backend** (NestJS): controllers, services, exception filters, middleware
- **Domain model:** entities, value objects, business rules in `backend/src/domain`
- **Application layer:** use cases in `backend/src/application` (reservations, check-in/check-out, daily cycle, finances)
- **Database:** PostgreSQL, Prisma schema (`backend/prisma/schema.prisma`), migrations, repository implementations in `backend/src/infrastructure`
- **Hotel operations:** room management, reservation lifecycle, employee management, housekeeping, maintenance, restaurant services, financial transactions
- **Business rules:** room status transitions, reservation lifecycle, financial rules, satisfaction/reputation calculations
- **API implementation:** implementing the contracts in `docs/api-contracts.md`
- **Domain tests:** unit tests for entities and use cases (Jest)

### Deliverables
- `backend/` fully implemented and tested
- `backend/prisma/schema.prisma` (shared with Developer 2 via API contracts)
- `shared/entities.ts`, `shared/enums.ts` (domain types)
- Domain test suite with >80% coverage

---

## 2. Developer 2 – Frontend & Game Interface

### Primary responsibilities
- **Frontend** (Next.js + React + Tailwind CSS): pages, UI components, dashboards, layouts
- **Phaser 3 environment:** 2D top-down hotel rendering, scenes, game objects, map
- **NPC presentation:** guest and employee NPCs in Phaser
- **User interactions:** click-to-manage, menus, forms, notifications
- **Dashboards:** occupancy, revenue, satisfaction, reputation, employee performance
- **API consumption:** typed API client consuming `docs/api-contracts.md`
- **Shared types consumption:** importing from `shared/` (not redefining)
- **Frontend tests:** component tests (Vitest + React Testing Library), Phaser scene tests

### Deliverables
- `frontend/` fully implemented and tested
- Phaser hotel map with rooms, lobby, restaurant, housekeeping, maintenance, staff areas
- React dashboards and management UI
- Frontend test suite with >80% coverage

---

## 3. Shared Responsibilities (Both Developers)

| Area | Description |
|------|-------------|
| **Architecture** | Maintain Clean Architecture layering; review cross-layer dependencies |
| **Domain model** | Jointly own `docs/domain-model.md`; no independent redefinition |
| **API contracts** | Jointly own `docs/api-contracts.md`; communicate before changes |
| **Docker integration** | Maintain `docker-compose.yml`, `.env.example`, service configs |
| **End-to-end testing** | Playwright E2E tests covering full game flows |
| **Documentation** | Keep `docs/`, `milestones/`, `README.md` up to date |
| **Human-AI collaboration** | Follow the AI co-development process; document agent usage |
| **Milestone validation** | Jointly validate each milestone before moving to the next |

---

## 4. Collaboration Rules

1. **Do not overwrite another developer's files.** Respect file ownership.
2. **Communicate before modifying shared contracts.** `docs/api-contracts.md`, `docs/domain-model.md`, `shared/`, `backend/prisma/schema.prisma`.
3. **Pull `develop`** regularly (at least daily) to avoid divergence.
4. **Use Pull Requests** for all integration; review each other's code.
5. **No destructive Git operations** without human approval.
6. **If a shared type or contract changes,** both developers must update their code accordingly.
7. **Never create a separate repository or database.**

---

## 5. Escalation

If developers disagree on a shared contract, domain model, or architecture decision:
1. Open an issue in the repository describing the disagreement.
2. Attempt to resolve via discussion within 24 hours.
3. If unresolved, escalate to the project supervisor/instructor.
4. Do not merge conflicting changes until resolved.

---

## 6. Milestone Validation Sign-off

Each milestone requires sign-off from **both** developers before the next milestone begins:

| Milestone | Developer 1 sign-off | Developer 2 sign-off | Date |
|-----------|---------------------|---------------------|------|
| M0 – Repository audit | | | |
| M1 – Architecture & domain | | | |
| M2 – Backend & operations | | | |
| M3 – Frontend & 2D env | | | |
| M4 – Simulation & integration | | | |
| M5 – Gamification & scoring | | | |
| M6 – Testing & QA | | | |
| M7 – Docker & delivery | | | |