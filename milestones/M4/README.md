# M4 – Simulation and Integration

**Version:** 1.0  
**Status:** Planned

## Objectives
- Integrate frontend with backend API end-to-end
- Implement guest NPC simulation (arrival, stay, departure, satisfaction)
- Implement employee task simulation (task assignment, completion, fatigue)
- Implement hotel day cycle (daily close, revenue/expense computation)
- Implement random events
- End-to-end testing of full game flows

## Tasks (Shared)
- [ ] Wire frontend Phaser scene to backend API (fetch room/guest/employee state)
- [ ] Guest NPC simulation logic (backend use case + frontend presentation)
- [ ] Employee simulation (task queue, fatigue, performance)
- [ ] HotelDay daily close flow
- [ ] Random events trigger and presentation
- [ ] E2E tests: check-in → stay → check-out → daily close → score update
- [ ] Fix integration bugs found during E2E

## Acceptance Criteria
- [ ] Frontend and backend communicate correctly via API contracts
- [ ] Guest NPCs transition through arrival/stay/departure
- [ ] Employees receive and complete tasks; fatigue updates
- [ ] HotelDay closes correctly with revenue/expense
- [ ] Random events fire and affect hotel state
- [ ] E2E test suite passes (100% of main flows)

## Tests
- tests/e2e/ – Playwright E2E tests (full game flows)
- Shared test fixtures in tests/fixtures/

## Status
**Planned** – not started

## Validation Evidence
- E2E test report
- Integration PR merged to develop
- Recorded demo of full game flow