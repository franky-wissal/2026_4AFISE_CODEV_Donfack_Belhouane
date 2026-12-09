# HOTEL EMPIRE – Git Workflow

**Version:** 1.0  
**Status:** Draft – pending validation by both developers  
**Last updated:** 2026-12-02  
**Author:** Software Architect (OpenCode)

> **ONE shared repository.** No developer may create a separate repository or independent database.

---

## 1. Repository

- **URL:** https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane
- **Owner:** franky-wissal
- **Visibility:** Private (recommended for academic project)

---

## 2. Branch Model

| Branch | Purpose | Protection | Who works on it |
|--------|---------|------------|-----------------|
| `main` | Stable, production-ready code | **Protected** – no direct commits | Merged only via PR |
| `develop` | Shared integration branch | Protected | Both developers merge feature branches here |
| `feature/be-hotel-operations` | Developer 1: backend, domain, DB, operations | Unprotected | Developer 1 |
| `feature/fe-game-interface` | Developer 2: frontend, Phaser, UI | Unprotected | Developer 2 |
| `fix/*` | Bug fixes | Unprotected | Either developer |
| `test/*` | Testing improvements | Unprotected | Either developer |

---

## 3. Working Rules

1. **Never work directly on `main`.** All changes flow through `develop` → `main` via PR.
2. **Both developers start from `develop`.** Create feature branches from `develop`.
3. **Each developer works on their assigned branch.** Developer 1 → `feature/be-hotel-operations`, Developer 2 → `feature/fe-game-interface`.
4. **Pull the latest `develop` changes regularly.** Rebase or merge `develop` into your feature branch at least once per day.
5. **Never create another repository.** One repo only.
6. **Never create another independent database.** One shared database only.
7. **Do not overwrite another developer's files.** Respect file ownership; coordinate on shared files.
8. **Communicate before modifying shared contracts.** `docs/api-contracts.md`, `docs/domain-model.md`, `shared/` types, `prisma/schema.prisma` are shared — discuss before editing.
9. **Use Pull Requests for integration.** Feature branch → `develop` via PR.
10. **Review and test before merging.** PR requires review by the other developer + passing tests.
11. **No destructive Git operations without human approval.** `git push --force`, `git reset --hard`, `git branch -D` on shared branches require explicit approval.

---

## 4. Standard Workflow (per developer)

```bash
# 1. Clone once
git clone https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane.git
cd 2026_4AFISE_CODEV_Donfack_Belhouane

# 2. Create your feature branch from develop
git checkout develop
git pull origin develop
git checkout -b feature/be-hotel-operations   # Developer 1
# OR: git checkout -b feature/fe-game-interface  # Developer 2

# 3. Work, commit, push
git add .
git commit -m "feat: description of change"
git push -u origin feature/be-hotel-operations

# 4. Pull latest develop regularly (at least daily)
git checkout develop
git pull origin develop
git checkout feature/be-hotel-operations
git merge develop   # or git rebase develop

# 5. When ready, open PR: feature/* → develop
#    Review + tests pass → merge → delete feature branch
```

---

## 5. Pull Request Rules

- PR title format: `type: short description` (e.g., `feat: add room reservation use case`)
- PR must reference the milestone (e.g., `M2`, `M3`)
- PR description must include:
  - What changed
  - Which shared contracts were touched (if any)
  - How to test
  - Screenshots (for UI changes)
- PR requires:
  - Review approval from the other developer
  - All tests passing
  - No merge conflicts with `develop`

---

## 6. Shared Contracts – Change Process

Shared files that require mutual agreement before editing:

- `docs/api-contracts.md`
- `docs/domain-model.md`
- `shared/` directory (all TypeScript types/enums/DTOs)
- `backend/prisma/schema.prisma`
- `docker-compose.yml`
- `.env.example`

Process:
1. Open an issue describing the proposed change.
2. Both developers comment and agree.
3. One developer makes the change on a `fix/*` or `feature/*` branch.
4. PR reviewed and merged by the other developer.
5. Both developers rebase their feature branches on the updated `develop`.

---

## 7. Commit Message Convention

Use conventional commits:

```
type(scope): description

[optional body]

[type]: feat | fix | docs | test | refactor | chore | style | ci
[scope]: domain | api | frontend | backend | db | docker | docs
```

Examples:
- `feat(domain): add Room entity and status transitions`
- `fix(api): resolve validation error on reservation dates`
- `docs(api-contracts): add check-in/check-out endpoints`
- `test(backend): add room repository unit tests`

---

## 8. Merging to `main`

- `main` is released from `develop` when a milestone is complete and validated.
- PR: `develop` → `main`
- Requires review by both developers + milestone validation evidence.
- Tag the commit (e.g., `v1.0.0-m2`).

---

## 9. Prohibited Operations (without human approval)

- `git push --force` on `main` or `develop`
- `git reset --hard` on shared branches
- `git branch -D develop` or `git branch -D main`
- Deleting the remote repository
- Force-pushing to overwrite another developer's work

---

## 10. Conflict Resolution

If two developers touch the same shared file:
1. Stop and communicate (chat/issue).
2. Agree on the final version.
3. One developer incorporates both changes.
4. PR reviewed by the other.
5. Both rebase locally.

Never silently overwrite the other's work.