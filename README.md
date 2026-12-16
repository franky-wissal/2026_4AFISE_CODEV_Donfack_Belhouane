# HOTEL EMPIRE – Smart Hospitality Manager

**One shared project. One repository. One architecture. One database.**

A 2D top-down hotel management serious game built by two developers using Clean Architecture.

---

## Repository Structure

| Path | Purpose |
|------|---------|
| `backend/` | NestJS API (Clean Architecture: domain, application, infrastructure, presentation) |
| `frontend/` | Next.js + React + Phaser 3 + Tailwind CSS |
| `shared/` | Shared TypeScript types, enums, DTOs, validation schemas |
| `docs/` | Architecture, domain model, API contracts, git workflow, responsibilities, testing, AI collaboration |
| `milestones/` | M0–M7 milestone definitions |
| `.claude/skills/` | AI skills (repo sync, milestone management, GitHub CLI, NestJS backend, Next.js frontend, Prisma schema, AI collaboration) |
| `.claude/agents/` | AI agents (Backend Developer, Frontend Developer, Reviewer, Orchestrator, Game Designer, Phaser Developer, Simulation Engineer, Game Balancer) |
| `tests/` | E2E tests (Playwright) and shared fixtures |
| `rapport/` | Final project report |
| `.github/` | CI/CD workflows, PR and issue templates |
| `docker-compose.yml` | Full-stack Docker setup (db, backend, frontend) |
| `.env.example` | Environment variables template |

---

## Mandatory Technologies

- **Frontend:** Next.js, React, TypeScript, Phaser 3, Tailwind CSS
- **Backend:** Node.js + NestJS (TypeScript)
- **Database:** PostgreSQL (single shared)
- **ORM:** Prisma
- **Infrastructure:** Docker, Docker Compose, environment variables

---

## Getting Started

### Prerequisites

- Node.js 18+
- Docker & Docker Compose
- Git

### Setup

```bash
# Clone the repository
git clone https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane.git
cd 2026_4AFISE_CODEV_Donfack_Belhouane

# Create environment file
cp .env.example .env

# Start all services
docker compose up

# Backend: http://localhost:3001/api
# Frontend: http://localhost:3000
# pgAdmin (optional): http://localhost:5050
```

### Without Docker

```bash
# Backend
cd backend
npm install
npx prisma migrate dev
npm run start:dev

# Frontend
cd frontend
npm install
npm run dev
```

### Without Git (manual upload)

Si vous ne pouvez pas utiliser git en ligne de commande, vous pouvez uploader les fichiers manuellement sur GitHub via l'interface web. Voir la procédure dans `.github/README.md` ou la section "Push manuel" ci-dessous.

---

## Git Workflow

- `main` – stable (protected)
- `develop` – integration
- `feature/hotel-operations` – Developer 1 (backend, operations)
- `feature/game-interface` – Developer 2 (frontend, Phaser)
- `fix/*`, `test/*` – bug fixes and tests

See `docs/git-workflow.md` for full rules.

---

## Milestones

| Milestone | Focus | Status |
|-----------|-------|--------|
| M0 | Repository audit and requirements | See `milestones/M0/` |
| M1 | Common architecture and domain model | See `milestones/M1/` |
| M2 | Backend and hotel operations | See `milestones/M2/` |
| M3 | Frontend and 2D environment | See `milestones/M3/` |
| M4 | Simulation and integration | See `milestones/M4/` |
| M5 | Gamification and scoring | See `milestones/M5/` |
| M6 | Testing and quality assurance | See `milestones/M6/` |
| M7 | Docker, report and final delivery | See `milestones/M7/` |

---

## Documentation

| Doc | Path |
|-----|------|
| Architecture | `docs/architecture.md` |
| Domain model | `docs/domain-model.md` |
| API contracts | `docs/api-contracts.md` |
| Git workflow | `docs/git-workflow.md` |
| Team responsibilities | `docs/team-responsibilities.md` |
| Testing strategy | `docs/testing-strategy.md` |
| AI collaboration | `docs/ai-collaboration.md` |

---

## AI Skills & Agents

| Type | Path | Description |
|------|------|-------------|
| Skills | `.claude/skills/` | Reusable AI competencies: repo sync, create/close milestone, GitHub CLI bootstrap, NestJS backend, Next.js frontend, Prisma schema, AI collaboration |
| Agents | `.claude/agents/` | Specialized AI agents: Backend Developer, Frontend Developer, Reviewer, Orchestrator, Game Designer, Phaser Developer, Simulation Engineer, Game Balancer |

---

## Rules

- One repository. Never create a second one.
- One database. Never provision an independent database.
- Shared domain model: import from `shared/`, do not redefine locally.
- Shared API contracts: changes require both developers' agreement.
- No destructive Git operations without human approval.
- Business logic stays in `backend/src/domain` and `backend/src/application` — independent of React and Phaser.

---

## Push manuel sur GitHub (si git ne fonctionne pas)

1. Allez sur https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane
2. Connectez-vous avec votre compte GitHub
3. Cliquez sur le bouton **"Add file"** → **"Upload files"**
4. Glissez-déposez ou sélectionnez les fichiers/dossiers à uploader
5. Saisissez un message de commit (ex: `feat: add backend NestJS structure`)
6. Cliquez sur **"Commit changes"**
7. Pour créer une branche : cliquez sur le sélecteur de branche (qui affiche `main`) → tapez le nom de la nouvelle branche (ex: `feature/hotel-operations`) → cliquez sur "Create branch"

Pour plus de détails, consultez `.github/README.md`.