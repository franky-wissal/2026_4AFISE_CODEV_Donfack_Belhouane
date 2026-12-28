# AGENTS.md — HOTEL EMPIRE

Instructions for AI agents (OpenCode, Claude Code) working in this repository.

## Session start (do this first, every session)

1. Load the `repo-sync` skill and run it **before answering the first request**:

   ```powershell
   powershell -ExecutionPolicy Bypass -File .assistant/skills/repo-sync/scripts/sync.ps1 -Apply
   ```

2. Mention the result in **one sentence** (`up-to-date`, `fast-forwarded 3 commits`, `behind-dirty`, …).
   A `warn` status is not a blocker — surface it and continue.

3. If it reports `diverged`, `behind-dirty` or `no-upstream`, **do not fix it yourself**:
   report the suggested command and ask the user.

Never replace this with a blind `git pull`, `git merge`, `git reset` or `git stash`.

## What this project is

A 2D top-down hotel management serious game: **Next.js + React + Phaser 3 + Tailwind**
(`frontend/`), **NestJS + Prisma + PostgreSQL** (`backend/`), shared TypeScript contracts in
`shared/`. Clean Architecture: `domain → application → infrastructure → presentation`.

Read before changing code:

| Topic | File |
|---|---|
| Architecture | `docs/architecture.md` |
| Domain model | `docs/domain-model.md` |
| API contracts | `docs/api-contracts.md` |
| Git workflow | `docs/git-workflow.md` |
| Testing strategy | `docs/testing-strategy.md` |
| AI collaboration | `docs/ai-collaboration.md` |
| Team split | `docs/team-responsibilities.md` |

## Branches

- `main` — stable, protected. Never commit directly.
- `develop` — integration branch.
- `feature/be-*` — backend work (Developer 1).
- `feature/fe-*` — frontend / Phaser work (Developer 2).
- `fix/*`, `test/*` — fixes and tests.

Feature branches are cut from `develop` and merged back into `develop`.

## Rules

- Business logic lives in `backend/src/domain` and `backend/src/application`, never in
  React or Phaser code.
- Import shared types from `shared/`; never redefine them locally.
- API contract changes need both developers' agreement.
- One repository, one database. No second repo, no second database.
- Prisma is the only ORM and the schema is the single source of truth for the database.
- No destructive git operation (force-push, reset --hard, branch deletion, history rewrite)
  without explicit human approval.
- Never commit secrets, `.env` files or tokens.

## Project skills

All project skills live in one place: `.assistant/skills/<name>/SKILL.md` (read by both AI assistants used by the team).
Agent personas live in `.assistant/agents/`. See `.assistant/README.md` for the list. Do not add skills anywhere else.
