# Architecture Decision Records

This directory contains Architecture Decision Records (ADRs) for significant
technical decisions made during the project.

## Convention

Each ADR is a markdown file named `NNNN-title.md` where `NNNN` is a sequential
number. Each ADR should contain:

- **Status** (proposed / accepted / deprecated / superseded)
- **Context** (the problem we're solving)
- **Decision** (what we decided)
- **Consequences** (positive and negative)
- **Alternatives considered**

## ADRs

| # | Title | Status | Date |
|---|-------|--------|------|
| 0001 | Backend framework: NestJS | Proposed | 2026-12-02 |
| 0002 | Database: PostgreSQL | Proposed | 2026-12-02 |
| 0003 | ORM: Prisma | Proposed | 2026-12-02 |
| 0004 | Shared types location: root `shared/` | Proposed | 2026-12-02 |

All four choices are implemented and justified in `docs/architecture.md` §2, but
these ADRs are **not written yet**: no `NNNN-*.md` file exists in this
directory. Both developers must write, review and accept each one.