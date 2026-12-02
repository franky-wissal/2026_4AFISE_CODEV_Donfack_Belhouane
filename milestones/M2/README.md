# M2 – Backend and Hotel Operations

**Version:** 1.0  
**Status:** Planned

## Objectives
- Implement backend domain layer (entities, value objects, business rules, repository interfaces)
- Implement backend application layer (use cases for reservations, check-in/check-out, employees, finances)
- Implement backend infrastructure layer (Prisma repositories, PostgreSQL)
- Implement backend presentation layer (NestJS controllers per API contracts)
- Implement hotel operations: rooms, reservations, employees, tasks, services, complaints, financial transactions

## Tasks (Developer 1 lead, Developer 2 reviews shared contracts)
- [ ] backend/src/domain/ entities and value objects
- [ ] backend/src/domain/ repository interfaces
- [ ] backend/src/application/ use cases (book, cancel, check-in, check-out, assign task, complete task, record transaction, daily close)
- [ ] backend/src/infrastructure/ Prisma repositories + mappers
- [ ] backend/src/presentation/ NestJS controllers (all /api endpoints)
- [ ] Backend unit tests (domain + use cases, >80% coverage)
- [ ] Backend integration tests (API + test database)
- [ ] Prisma migrations applied

## Acceptance Criteria
- [ ] All API endpoints from docs/api-contracts.md implemented
- [ ] Room status transitions enforced by domain
- [ ] Reservation lifecycle enforced by domain
- [ ] Financial transactions use integer cents
- [ ] Backend test suite passes (>80% coverage on domain/application)
- [ ] API returns standard error format

## Tests
- backend/tests/domain/ – entity business rules
- backend/tests/application/ – use case tests
- backend/tests/integration/ – API endpoint tests against test DB

## Status
**Planned** – not started

## Validation Evidence
- PR merged to develop with backend implementation
- Test coverage report
- Swagger/OpenAPI or manual API verification