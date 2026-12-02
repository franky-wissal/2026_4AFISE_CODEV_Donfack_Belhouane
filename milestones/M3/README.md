# M3 – Frontend and 2D Environment

**Version:** 1.0  
**Status:** Planned

## Objectives
- Set up Next.js + React + Tailwind CSS frontend
- Implement Phaser 3 2D top-down hotel environment
- Render hotel areas: reception/lobby, guest rooms, restaurant, housekeeping, maintenance, staff area
- Implement React dashboards (occupancy, revenue, satisfaction, reputation)
- Connect frontend to backend API via typed client

## Tasks (Developer 2 lead, Developer 1 reviews shared contracts)
- [ ] frontend/ Next.js App Router setup
- [ ] Tailwind CSS configuration
- [ ] Phaser 3 integration (boot, preload, create, update scenes)
- [ ] Hotel map: rooms, lobby, restaurant, housekeeping, maintenance, staff areas
- [ ] React UI: dashboards, forms, modals, notifications
- [ ] Typed API client consuming shared/dtos.ts and docs/api-contracts.md
- [ ] Frontend unit tests (Vitest + React Testing Library, >80% coverage)
- [ ] Phaser scene tests

## Acceptance Criteria
- [ ] Phaser renders 2D top-down hotel with all areas
- [ ] React dashboards display hotel data from API
- [ ] Frontend consumes API contracts without redefining types
- [ ] Frontend test suite passes (>80% coverage)
- [ ] No business logic in frontend (delegates to API)

## Tests
- frontend/tests/components/ – React component tests
- frontend/tests/phaser/ – Phaser scene tests
- frontend/tests/lib/ – API client tests

## Status
**Planned** – not started

## Validation Evidence
- PR merged to develop with frontend implementation
- Test coverage report
- Screenshots of Phaser hotel map and React dashboards