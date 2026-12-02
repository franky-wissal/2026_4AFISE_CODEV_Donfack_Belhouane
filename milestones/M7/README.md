# M7 – Docker, Report and Final Delivery

**Version:** 1.0  
**Status:** Planned

## Objectives
- Configure Docker + Docker Compose for full stack (db, backend, frontend)
- Environment variables via .env (not committed)
- Final project report in rapport/
- Final delivery: main branch stable, all milestones complete
- Milestone validation sign-off from both developers

## Tasks (Shared)
- [ ] docker-compose.yml: db (PostgreSQL), backend (NestJS), frontend (Next.js)
- [ ] .env.example with all required variables
- [ ] Dockerfiles for backend and frontend
- [ ] README.md: setup, run, test commands
- [ ] rapport/ final report
- [ ] Merge develop → main (with tag)
- [ ] Both developers sign off on M7

## Acceptance Criteria
- [ ] `docker compose up` starts full stack successfully
- [ ] All services communicate via environment variables
- [ ] README.md allows a new developer to clone and run the app
- [ ] rapport/ final report delivered
- [ ] main branch stable with tag
- [ ] Both developers sign off

## Tests
- Full test suite runs in Docker
- `docker compose up` smoke test

## Status
**Planned** – not started

## Validation Evidence
- docker-compose.yml
- README.md
- rapport/ report
- main branch tag (e.g., v1.0.0)
- Both developers' sign-off