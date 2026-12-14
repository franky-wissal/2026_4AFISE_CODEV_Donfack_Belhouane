# HOTEL EMPIRE — Game Pivot: Audit and Revised Roadmap (PROPOSAL)

**Date:** 2026-12-12
**Status:** ✅ **APPROVED by Developer 2 on 2026-12-12** (Q1: portable Node 22 instead of winget — see M1.md §6; Q2: original pixel art drawn in code; Q3: roadmap and removals approved). Milestone documents are updated as each milestone starts.
**Trigger:** Developer 2 decision (2026-12-12): the frontend becomes a **pure 2D hotel management game**. The traditional admin dashboard is no longer the target experience. Management features become gameplay (interactive objects, HUD, missions, in-game panels).

Legend: **[VERIFIED]** observed directly · **[DECISION]** Developer 2 · **[RECOMMENDATION]** proposed · **[PENDING]** needs teammate/teacher

---

## 1. Audit of the current frontend (2026-12-12)

### 1.1 Toolchain — BLOCKING

| Check | Result |
|-------|--------|
| `node` / `npm` on PATH (Git Bash + PowerShell) | **[VERIFIED] Not installed** — `C:\Program Files\nodejs` absent, no nvm/fnm/volta |
| `node_modules/` | **[VERIFIED] Absent** |
| `package-lock.json` | **[VERIFIED] Absent** (README says `npm ci`, which requires it) |
| Package manager available to install Node | `winget` present |

**Consequence [VERIFIED]:** the M1 code has **never been installed, type-checked, linted, tested, built or run**. No validation output exists.

### 1.2 Milestone status discrepancy

| Source | Says |
|--------|------|
| `PROGRESS.md` (2026-12-06) | M0 ✅ completed · **M1 📋 PLANNED** |
| `M1.md` | **PLANNED — not started** |
| `README.md` | "État : fondation M1" |
| File system | M1 scaffold code present (≈1,850 lines across app/, components/, features/, lib/, phaser/, tests/) |

**Honest status:** M1 code is **written but unvalidated**. M1 cannot be marked completed until its own planned validation (`M1.md` §5: lint, typecheck, test, build, dev) has actually run. This proposal does **not** claim M1 is complete.

### 1.3 Inventory and verdict

| Element | Files | Verdict under the game pivot |
|---------|-------|------------------------------|
| Sidebar/header app shell | `components/layout/AppShell.tsx`, `Sidebar.tsx`, `Header.tsx`, `PageHeader.tsx`, `BrandMark.tsx` | **Remove from the game.** Root layout must be full-screen. `BrandMark` reusable on the title screen. |
| Dashboard home | `app/page.tsx`, `features/dashboard/components/*` (KPI cards, modules overview, integration status) | **Remove** (dashboard approach abandoned). Replace `/` with the game title screen. |
| KPI definitions | `features/dashboard/kpi-definitions.ts` | **Transform** → HUD stat definitions (occupancy, revenue, satisfaction, reputation keep their documented API source). |
| Module placeholder pages | `app/[module]/page.tsx`, `features/modules/components/ModulePlaceholder.tsx` | **Remove** (one web page per module is the admin-panel model). |
| Navigation config | `config/navigation.ts`, `types/navigation.ts` | **Transform**: `moduleEndpoints` becomes the *interactive object → endpoints* map (reception desk → reservations/check-in, staff board → employees/tasks, office terminal → finances, etc.). Sidebar groups removed. |
| Plan page | `app/plan/page.tsx` | **Remove**: the game itself replaces it. |
| Phaser mount | `features/game/components/GameCanvas.tsx`, `GamePreview.tsx` | **Reuse**: client-only dynamic import, destroy on unmount, strict-mode safe. Resized to full screen. |
| Phaser bootstrap | `phaser/createGame.ts`, `phaser/theme.ts` | **Reuse + extend** (scene list, scale mode, physics, game palette). |
| Engine check scene | `phaser/scenes/EngineCheckScene.ts` | **Replace** with Boot → Preload → Lobby scenes. |
| UI kit | `components/ui/*` (Button, Badge, Spinner, Notice, Card, ErrorState) | **Restyle** into game UI (panels, pixel buttons). Spinner/ErrorState reused for loading/error screens. |
| Hooks | `useEscapeKey`, `useDisclosure` | **Reuse** (pause menu, panels). |
| API layer | `lib/api/*`, `lib/config/env.ts` | **Reuse unchanged.** It is UI-agnostic and still needed for in-game panels (M3.3). |
| Shared boundary | `lib/shared/index.ts` | **Keep** (INT-01 still open). |
| Utils | `lib/utils/cn.ts`, `format.ts` | **Reuse** (French money/number formatting in the HUD). |
| Tests | `tests/lib/*` (5 files) | **Keep.** `tests/components/AppShell.test.tsx`, `placeholders.test.tsx` → **remove with the components they test**, replaced by game UI tests. |
| Assets | `public/assets/.gitkeep` only | **None exist.** Art pipeline to decide (§4, Q2). |
| Fonts | Inter + Playfair Display via `next/font/google` | Keep a serif for the logo; add a **pixel font** for in-game UI (decision in M3.1). |

### 1.4 Technical problems found

| ID | Problem | Fix |
|----|---------|-----|
| GP-01 | Node.js not installed; nothing ever ran | Install Node 22 LTS (matches `.nvmrc`) — **needs approval, system-wide change** |
| GP-02 | No `package-lock.json` | Generate it on first `npm install` |
| GP-03 | Pinned versions never resolved against the registry (e.g. `lucide-react@1.73.0`, `@types/node@22.20.7`, `prettier@3.10.1`) — some may not exist | Verify on install; correct pins only where resolution fails |
| GP-04 | Node version inconsistency: M0 TR-01 says 20 LTS, `.nvmrc`/README say 22 | Use 22 (Active LTS, satisfies Next 14.2), update TR-01 note |
| GP-05 | Phaser canvas fixed at 480×270 inside a card; no physics, no input, no scene pipeline | Full-viewport game with Arcade physics and Boot/Preload/World scenes |
| GP-06 | No React ↔ Phaser bridge (TR-07 planned, not implemented) | Typed event bus (`phaser/events.ts`) for HUD, prompts, panels, pause |
| GP-07 | Coverage config excludes `features/game/**` entirely | Keep game rules in pure modules (map data, collision grid, objectives state machine) that *are* covered; Phaser scenes tested at the boundary |
| GP-08 | Root layout forces the admin shell on every route | Full-screen layout |
| GP-09 | `next/font/google` needs network at build time | Acceptable; note for Docker (M7) |

---

## 2. Game direction (what changes, what does not)

**[DECISION]** Pure 2D top-down management game, French UI, pixel-art direction. Hotel = main screen. Management via interactive objects, HUD, missions and in-game panels.

**Unchanged constraints (official, must be preserved):**

- Stack: Next.js 14.2, React 18, TypeScript, Phaser 3, Tailwind (FR-STK-*).
- **No business logic in the frontend** (FR-ARC-01): reservation lifecycle, room status transitions, money, scoring stay in the backend. The game *presents* backend state and *sends* player actions to the API.
- Shared types from `shared/` only (FR-ARC-04); contract endpoints only (D-09).
- Official areas: reception/lobby, guest rooms, restaurant, housekeeping, maintenance, staff area (FR-2D-02).
- Official M3 acceptance includes "dashboards display hotel data from API" and M5 "gamification UI reflects backend state".

**Reconciling the pivot with FR-ARC-01:** until the backend is ready, the game runs in an explicit **Mode démo**: HUD values are fixed, visibly labelled demo values. *Tutorial/exploration* objectives ("talk to the receptionist", "inspect the reception desk") are pure UI progression, not business rules, and are allowed. Business objectives/score come from `/api/scoring` in M5.

**[PENDING] Teacher/teammate:** the official M3 criterion "*React dashboards (occupancy, revenue, satisfaction, reputation)*" is proposed to be satisfied by **in-game management panels and the HUD** (React overlays styled as game UI) showing the same four API indicators. This is a reinterpretation of form, not of content; it should be confirmed with Developer 1 / the supervisor.

---

## 3. Revised frontend roadmap (proposal)

Official milestone titles and lead roles are unchanged. Only the *frontend scope* inside them changes. M3 is split into four approvable sub-milestones.

| Milestone | Official title | Proposed frontend scope (game) | Status |
|-----------|----------------|-------------------------------|--------|
| M0 | Repository audit and requirements | Unchanged | ✅ Completed (frontend scope) |
| M1 | Common architecture and domain model | Unchanged scope. **Close it**: install toolchain, run lint/typecheck/test/build/dev on the existing scaffold, fix failures, record real results | ⚠️ Code written, **unvalidated** |
| M2 | Backend and hotel operations | Unchanged (backend lead; frontend reviews contracts). Optional, if approved: game design document + art direction | 📋 Planned |
| **M3.1** | Frontend and 2D Environment — **Playable vertical slice** | Title screen; full-screen game layout; lobby + reception map; player character with walk animations; WASD/arrows, collisions, camera follow, world bounds; 4–6 interactive objects (E); interaction prompts; HUD (hotel name, level, money, reputation, day/time — **Mode démo**); first mission (tutorial chain); pause menu (ESC) with settings; React ↔ Phaser event bus | 📋 Proposed **next** |
| M3.2 | — **Full hotel map** | All six official areas (rooms corridor, restaurant + kitchen, housekeeping, maintenance, staff area); doors/transitions; room visual states per `RoomStatus` (colour + icon); minimap; ambient NPC placeholders (non-simulated) | 📋 |
| M3.3 | — **In-game management** | Interactive objects open game-styled panels wired to typed API services (reservations ledger at the desk, staff board, office terminal for finances, complaints book…); MSW mocks from contracts; the four official indicators in HUD/panels from the API | 📋 Gated by INT-01/03/05 + backend M2 |
| M3.4 | — **Quality pass** | Vitest + RTL > 80 % on game UI and pure game modules; Phaser scene boundary tests; screenshots; M3 evidence | 📋 |
| M4 | Simulation and integration | Guests and staff NPCs animated from backend state (arrive, walk to room, check out; staff tasks, fatigue indicators); day/night cycle driven by hotel day; random events as in-game pop-ups/alerts; Playwright E2E of check-in → check-out → daily close | 📋 Gated by INT-02 |
| M5 | Gamification and scoring | Score/level/reputation in the HUD from `/api/scoring`; mission log; level-up and reward animations, toasts, sounds | 📋 Gated by objectives endpoint |
| M6 | Testing and QA | Coverage, FPS measurements on the full map with N NPCs, accessibility (keyboard-only play, contrast, non-colour status cues) | 📋 |
| M7 | Docker, report, delivery | Frontend Dockerfile, README, report chapter with screenshots | 📋 |

### Next milestone according to the official scope

- Officially, after M1 comes **M2 (backend-led)**: the frontend only reviews contracts.
- The next **frontend implementation** milestone is **M3**. Its first part, **M3.1 (vertical slice)**, needs no backend, so it can start in parallel with backend M2.
- **Precondition:** M1 must be validated first (GP-01).

---

## 4. M3.1 implementation plan (for approval)

### Objective
A small but polished, playable hotel lobby: you open `http://localhost:3000`, see a title screen, press *Jouer*, and walk a character around a detailed reception lobby, interact with objects and complete a first mission.

### Tasks
1. **Layout:** remove the admin shell from the root layout; `/` = title screen (logo, *Jouer*, *Paramètres*, *Crédits*); `/jeu` = full-screen game.
2. **Phaser architecture:** `BootScene` → `PreloadScene` (loading bar) → `LobbyScene` (world) + `UIScene`-free design (HUD in React). Arcade physics. `Scale.RESIZE` with integer pixel zoom.
3. **Art:** original pixel-art tileset (floor, carpet, walls, doors, windows), furniture (reception desk, sofas, plants, luggage cart, elevator, columns, rug, lamps, bell, notice board), player sprite sheet with 4-direction walk cycle, receptionist NPC with idle animation. Credits listed in `ASSETS_CREDITS.md`.
4. **Map data** as a pure module (`phaser/maps/lobby.ts`): tile layers + collision layer + object list → unit-tested.
5. **Player:** WASD + arrows, normalised diagonal speed, collisions, camera follow with smoothing and world bounds.
6. **Interactions:** proximity detection, floating "E" prompt + highlight outline, dialogue/info panel in React; objects: reception desk, receptionist, notice board, elevator, luggage cart, guestbook.
7. **Event bus** (`phaser/events.ts`, typed): `interaction:available`, `interaction:open`, `objective:progress`, `game:pause`, etc.
8. **HUD (React overlay):** hotel name + level, money, reputation stars, day + clock, current objective tracker, interaction prompt, controls hint — all labelled **Mode démo** where values are not from the API.
9. **First mission** (pure state machine, unit-tested): "Premier jour" → explore the lobby → talk to the receptionist → read the notice board → inspect the reception desk → mission complete toast.
10. **Pause menu (ESC):** Reprendre, Paramètres (volume placeholder, show/hide controls), Commandes, Quitter vers l'écran titre; game input paused while open.
11. **Tests:** map/collision data, objectives state machine, event bus, HUD and pause menu components.
12. **Validation:** typecheck, lint, tests, build, dev server running; screenshots captured with headless Microsoft Edge (already on Windows, no new dependency) and inspected.

### Deliverables
Playable `/jeu`, title screen, HUD, pause menu, first mission, original asset set + credits, tests, updated `M3.md` and `PROGRESS.md`, screenshots in `docs/screenshots/`.

### Acceptance criteria
- `npm run typecheck`, `lint`, `test`, `build` pass (real output recorded).
- No console errors on load and during play.
- Player moves with WASD and arrows, cannot pass through walls/furniture, camera follows, cannot leave the map.
- ≥ 5 interactive objects with prompt + feedback.
- First mission completable end to end; HUD tracker updates.
- ESC pauses movement and opens the menu; *Reprendre* resumes.
- No admin sidebar/dashboard anywhere; every demo value labelled as such.
- All assets original or properly licensed and credited.

### Out of scope for M3.1
Other areas (M3.2), API calls (M3.3), NPC simulation (M4), scoring (M5), sound beyond placeholders.

---

## 5. Decisions requested

| Q | Question | Recommendation |
|---|----------|----------------|
| Q1 | Install Node.js 22 LTS on this machine with `winget` (system-wide, outside the project folder)? | Yes: nothing can run without it |
| Q2 | Art source: (a) original pixel art drawn in code and generated into textures at boot (fully original, licence-free, consistent, but simpler shapes); (b) a CC0 pixel-art pack (e.g. Kenney, CC0) downloaded into `public/assets/` with credits (richer, faster); (c) mix: CC0 base + original hotel-specific pieces | (a) for M3.1 (no licence risk, all in the repo), upgradeable later |
| Q3 | Approve this roadmap (M1 closure → M3.1) and the removals listed in §1.3? | Yes |
