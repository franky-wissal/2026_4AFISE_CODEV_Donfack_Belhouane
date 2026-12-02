# HOTEL EMPIRE – Testing Strategy

**Version:** 1.0  
**Status:** Draft – pending validation by both developers  
**Last updated:** 2026-12-02  
**Author:** QA Engineer (OpenCode)

---

## 1. Testing Pyramid

```
        /\
       /E2E\      (Playwright) – few, critical flows
      /------\
     /  INT   \     (Jest/Supertest) – API integration
    /----------\
   /   UNIT    \    (Jest / Vitest) – many, fast
  /--------------\
```

---

## 2. Test Levels

### 2.1 Unit Tests

**Backend (Developer 1):**
- Domain entities: business rules, status transitions, reservation lifecycle
- Use cases: booking, check-in/check-out, daily cycle, financial transactions
- Location: `backend/tests/`
- Runner: Jest
- Target coverage: >80% on domain + application layers

**Frontend (Developer 2):**
- React components: rendering, user interactions, form validation
- Phaser scenes: scene initialization, entity placement, state transitions
- Location: `frontend/tests/`
- Runner: Vitest + React Testing Library
- Target coverage: >80% on components

### 2.2 Integration Tests

**Backend (Developer 1):**
- API endpoints: full request/response cycle against test database
- Repository implementations: Prisma queries against test PostgreSQL
- Location: `backend/tests/integration/`
- Runner: Jest + Supertest
- Uses test database (separate from dev/prod)

### 2.3 End-to-End Tests (Shared)

- Full game flows: create reservation → check-in → manage room → check-out → daily close → score update
- Cross-cutting: frontend + backend + database
- Location: `tests/e2e/`
- Runner: Playwright
- Both developers contribute

### 2.4 Domain Tests (Developer 1)

- Pure domain logic without database or framework dependencies
- Room status transitions, reservation lifecycle, financial rules
- Location: `backend/tests/domain/`
- Runner: Jest

---

## 3. Test Environment

- **Database:** Test PostgreSQL instance (Docker service `db-test`)
- **Environment variables:** `.env.test` (never committed)
- **Test data:** Seed fixtures in `tests/fixtures/`
- **CI:** Tests run on every push and PR (GitHub Actions recommended)

---

## 4. Test Naming Convention

```
backend/tests/
  domain/          # pure domain tests
  integration/     # API + DB integration tests
  repositories/    # repository adapter tests

frontend/tests/
  components/      # React component tests
  phaser/          # Phaser scene tests
  lib/             # API client tests

tests/
  e2e/             # Playwright E2E tests
  fixtures/        # shared test data
```

Test file naming: `*.spec.ts` or `*.test.ts`

---

## 5. Test Data & Fixtures

Shared fixtures in `tests/fixtures/`:
- `hotel.fixture.ts` – sample hotel
- `room.fixture.ts` – sample rooms by type
- `guest.fixture.ts` – sample guests
- `reservation.fixture.ts` – sample reservations
- `employee.fixture.ts` – sample employees

Both developers use the same fixtures for consistency.

---

## 6. Coverage Targets

| Layer | Target |
|-------|--------|
| Domain (backend) | >85% |
| Application (backend) | >80% |
| Infrastructure (backend) | >70% |
| Frontend components | >80% |
| E2E critical paths | 100% of main flows |

---

## 7. When to Run Tests

- **Before every commit:** run relevant unit tests locally
- **Before every PR:** run full backend + frontend test suite
- **On every push/PR:** CI runs all tests (unit + integration + E2E)
- **Before merging to `develop`:** all tests must pass
- **Before milestone validation:** full test suite + E2E must pass

---

## 8. Definition of Done (Testing)

A feature is complete only when:
- [ ] Unit tests written and passing
- [ ] Integration tests written and passing (backend features)
- [ ] E2E scenario added (shared features)
- [ ] Coverage targets met
- [ ] Tests reviewed in PR

---

## 9. Tools Summary

| Purpose | Tool |
|---------|------|
| Backend unit/integration | Jest + Supertest |
| Frontend unit | Vitest + React Testing Library |
| Phaser tests | Custom test utilities + Vitest |
| E2E | Playwright |
| Test database | PostgreSQL (Docker) |
| Coverage | Jest/Vitest coverage reports |
| CI | GitHub Actions (recommended) |

---

## 10. Shared Test Responsibilities

- Developer 1: backend unit + integration + domain tests
- Developer 2: frontend component + Phaser tests
- Both: E2E tests, test fixtures, CI configuration, coverage monitoring