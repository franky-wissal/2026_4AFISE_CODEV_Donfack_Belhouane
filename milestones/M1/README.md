# M1 – Common Architecture and Domain Model

**Version:** 1.0  
**Status:** Planned

## Objectives
- Validate and finalize the common architecture (Clean Architecture, tech stack)
- Validate and finalize the shared domain model (12 entities, enums, business rules)
- Set up shared TypeScript types package (`shared/`)
- Set up Prisma schema matching the domain model
- Create repository structure (frontend/, backend/, shared/, docs/, tests/, rapport/)

## Tasks
- [ ] Both developers review and sign off on docs/architecture.md
- [ ] Both developers review and sign off on docs/domain-model.md
- [ ] Create shared/ package with entities.ts, enums.ts, dtos.ts, validation.ts
- [ ] Create backend/prisma/schema.prisma matching domain model
- [ ] Create repository directory structure (empty folders + .gitkeep)
- [ ] Configure TypeScript project references (frontend, backend, shared)
- [ ] Create .env.example with required environment variables
- [ ] Create .gitignore

## Acceptance Criteria
- [ ] Both developers sign off on architecture and domain model
- [ ] shared/ types compile without errors
- [ ] Prisma schema passes `prisma validate`
- [ ] Directory structure matches docs/architecture.md section 9
- [ ] .env.example lists all required variables

## Tests
- `npx prisma validate` passes
- TypeScript compilation (`tsc --noEmit`) passes on shared/

## Status
**Planned** – not started

## Validation Evidence
- Signed-off docs/architecture.md and docs/domain-model.md
- shared/ package files
- backend/prisma/schema.prisma
- `prisma validate` output