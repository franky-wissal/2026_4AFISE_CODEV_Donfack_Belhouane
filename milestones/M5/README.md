# M5 – Gamification and Scoring

**Version:** 1.0  
**Status:** Planned

## Objectives
- Implement scoring system (score, level, reputation, satisfaction, profitability)
- Implement daily objectives
- Implement gamification UI (score display, level progress, objectives list)
- Connect scoring to backend /api/scoring endpoint

## Tasks (Shared)
- [ ] Backend: scoring calculation use case + /api/scoring endpoint
- [ ] Backend: daily objectives tracking
- [ ] Frontend: score/level display, reputation gauge, satisfaction meter
- [ ] Frontend: daily objectives UI
- [ ] Frontend: gamification feedback (animations, notifications)
- [ ] Unit and integration tests for scoring

## Acceptance Criteria
- [ ] Score increases/decreases based on hotel performance
- [ ] Reputation and satisfaction affect score
- [ ] Daily objectives tracked and completable
- [ ] /api/scoring returns correct metrics
- [ ] Gamification UI reflects backend state

## Tests
- backend/tests/application/ scoring use case tests
- frontend/tests/components/ gamification UI tests
- tests/e2e/ scoring flow E2E

## Status
**Planned** – not started

## Validation Evidence
- Scoring PR merged to develop
- Gamification UI screenshots
- Test results