# HOTEL EMPIRE — Frontend Progress

**Last updated:** 2026-12-14
**Workspace:** `C:\Users\Wissal\Documents\frontend` (source) — published as `frontend/` on branch **`feature/fe-hotel-empire`** of the team repository (merged into `develop` by PR #19, then into `main` by PR #20 on 2026-12-14; later work is pushed to `feature/fe-hotel-empire` only)
**Reference repository state (2026-12-12):** `main` @ `aaca3a0` · `develop` @ `6011635` (contains Developer 1's dashboard frontend, unchanged) · `interface` = this game frontend
**Contract version consumed:** `docs/api-contracts.md` v1.0 (Draft, 2026-12-02)

## Milestones

| Milestone | Official title | Frontend status | Approved by Developer 2 | Doc |
|-----------|----------------|-----------------|-------------------------|-----|
| M0 | Repository audit and requirements | ✅ **COMPLETED** (frontend scope, 2026-12-06) — official team sign-off pending (INT-15) | Pending review | [M0.md](M0.md) |
| M1 | Common architecture and domain model | ✅ **COMPLETED** (frontend scope, validated 2026-12-12) — team sign-off pending | Pending review | [M1.md](M1.md) |
| M2 | Backend and hotel operations | 📋 PLANNED — frontend reviews contracts only | Not started | [M2.md](M2.md) |
| M3 | Frontend and 2D environment | 🟡 **IN PROGRESS** — M3.1 implemented and tested, awaiting formal validation · gameplay design validated · **M3.2–M3.10 implemented and verified by tests** (Vitest 153/153, Playwright 5/5 in Edge, production build) — **à valider par la joueuse**; remaining items in [M3.md §9–§10](M3.md) | Design ✅ · M3.1–M3.10 pending | [M3.md](M3.md) |
| M4 | Simulation and integration | 📋 PLANNED | Not started | [M4.md](M4.md) |
| M5 | Gamification and scoring | 📋 PLANNED | Not started | [M5.md](M5.md) |
| M6 | Testing and quality assurance | 📋 PLANNED | Not started | [M6.md](M6.md) |
| M7 | Docker, report and final delivery | 📋 PLANNED | Not started | [M7.md](M7.md) |

## Checklist (maintained)

`[x]` = implemented **and** verified by tests that were actually run · `[ ]` = not done, partial, or not verified. Details per task: [M3.md §9](M3.md).

- [x] **M0** — Repository audit and requirements (frontend scope; documentation only, checked by the cross-check in [M0.md §8/§10](M0.md))
  - [ ] Review of M0 by Developer 2
  - [ ] Official team sign-off (INT-15)
- [x] **M1** — Common architecture and domain model, frontend scaffold validated (typecheck, lint, 46/46 tests, build — 2026-12-12)
  - [ ] Tasks 4, 5, 7, 10 partly superseded by the game pivot or incomplete (`components/`, `lib/realtime`, README e2e commands) — [M1.md §7](M1.md)
  - [ ] Team sign-off (both developers)
- [ ] **M2** — Backend and hotel operations (backend-led; frontend reviews contracts only)
- [ ] **M3** — Frontend and 2D environment
  - [x] Gameplay design v3 (decision document, validated by the player)
  - [x] M3.1 — Playable vertical slice, implemented and verified by tests
  - [ ] M3.1 — Formal validation by Developer 2
  - [ ] M3.2 — Foundations, empty hotel — implemented and tested, **à valider par la joueuse** (remaining: file split, A3, A6, A7 — [M3.md §9.1](M3.md))
  - [ ] M3.3 — Solo guest loop — implemented and tested, **à valider par la joueuse** ([M3.md §9.2](M3.md))
  - [ ] M3.4 — Housekeeping — implemented and tested, **à valider par la joueuse** ([M3.md §9.3](M3.md))
  - [ ] M3.5 — Requests and living hotel — implemented and tested, **à valider par la joueuse** ([M3.md §9.4](M3.md))
  - [ ] M3.6 — Hiring and delegation — implemented and tested, **à valider par la joueuse** ([M3.md §10](M3.md))
  - [ ] M3.7 — Expansion and purchases — implemented and tested, **à valider par la joueuse** ([M3.md §10](M3.md))
  - [ ] M3.8 — Restaurant and services — implemented and tested, **à valider par la joueuse** ([M3.md §10](M3.md))
  - [ ] M3.9 — Progression and balancing — implemented and tested, **à valider par la joueuse** ([M3.md §10](M3.md))
  - [ ] M3.10 — Polish — implemented and tested, **à valider par la joueuse** ([M3.md §10](M3.md))
- [ ] **M4** — Simulation and integration (backend) — [M4.md §4](M4.md); needs the backend, not verifiable in standalone mode
- [ ] **M5** — Gamification and scoring — [M5.md §3](M5.md)
- [ ] **M6** — Testing and quality assurance — [M6.md §3](M6.md)
- [ ] **M7** — Docker, report and final delivery — [M7.md §3](M7.md)
  - [ ] `frontend/Dockerfile` — the team's file is kept on `feature/fe-hotel-empire` (from `develop`); not part of the local workspace and not checked against the game

## M3.2–M3.10 record (2026-12-14) — the whole game

- **Authorization:** "termine tout" brief (M3.2→M3.10 without stopping at each sub-milestone; commit and push to `feature/fe-hotel-empire` authorized). Backend, `main` and `develop` untouched; no new branch.
- **Delivered:** simulation v2 with v1 save migration; lounge, pre-assignment, inspection, room change, room types; staff (6 roles, shifts, priorities, fatigue, salaries, autonomous tasks, characters in the world); works and purchases (rooms 105–109 and 201–206, west corridor, restaurant, first floor, cart, laundry, vending, lounge, decorations, upgrades) with hoardings, gates and portals; restaurant (dinner, orders, stove, pass, trays, room service); daily objectives, random events, critic, weekend demand, 7-mission chain; management panels (staff board, office computer, ledger, rules notebook); HUD gauges; synthesized sounds; reduced motion; status icons on plaques; off-screen desk hint. Details: [M3.md §10](M3.md).
- **Bugs found by playing in Edge and fixed:** no candidate on day 1; the restaurant's "closed" rope kept blocking its door once built; no texture for a carried tray; two lounge seats over the sofa; a staff helper named like a React hook.
- **Checks (real runs, 2026-12-14):** `tsc` 0 error · ESLint 0 warning · Prettier clean · Vitest **153/153** · Playwright **5/5 run together** in Edge (main cycle, room states, growth: works → hiring → night → restaurant → cook → serve, settings) · `next build` OK.
- **Balancing log (seed 77, scripted players):** attentive solo player +300 to +450 €/day, 4.5 stars by day 5, ~15 000 points by day 10; growth player builds room 105 on day 2, the corridor on day 9, room 106 on day 12, hires from day 13; skill 0.6 solo ~5 880 € on day 14; idle player bankrupt on day 7. Compensation raised 45 € → 90 € so that an idle hotel fails within a week. Values stay provisional (D-G5) until the player's play-tests.
- **Status:** every sub-milestone is **à valider par la joueuse**; nothing is marked complete before that validation.

## Audit note — 2026-12-12 (game pivot)

- **Direction change [DECISION, approved 2026-12-12]:** the frontend becomes a pure 2D hotel management game; the admin dashboard is no longer the target. Approved roadmap: [GAME-PIVOT-PROPOSAL.md](GAME-PIVOT-PROPOSAL.md) — M1 closure → **M3.1 playable vertical slice** → M3.2 → M3.3 → M3.4. M2 stays backend-led. Art: original pixel art drawn in code. M3–M7 docs are rewritten when each milestone starts.
- **M1 status correction [VERIFIED]:** on 2026-12-12 morning the M1 scaffold existed but had never been installed or run (Node.js absent). It was then validated the same day — see M1 record below.
- **Gameplay design ✅ VALIDATED BY THE PLAYER (Developer 2), 2026-12-12 — v3:** [GAMEPLAY-DESIGN-PROPOSAL.md](GAMEPLAY-DESIGN-PROPOSAL.md) §0bis records decisions D-G1…D-G8:
  - **D-G1/D-G2** Option A: local game engine split into per-domain services, replaceable one by one by the NestJS backend in M4; three layers (rules / game state / React+Phaser UI). Accepted, documented deviation from FR-ARC-01, limited to demo mode during M3 (recommendation: inform the teammate). Backend never modified.
  - **D-G3** Start: the owner-director alone, no staff, 4 rooms, 1 500 €, 2 stars.
  - **D-G4** Visible changes V1–V9 accepted, **no graphic redesign**: M3.1 visual identity fully preserved.
  - **D-G5** Economic values accepted as **provisional starting values**, to be tested and balanced (never "balanced" before simulated runs and play-tests; adjustments logged here; global balancing in M3.9).
  - **D-G6** Sub-milestones M3.2 → M3.10 + M4, after a coherence check (§11.1, corrections C1–C8).
  - **D-G7** Playwright as a dev dependency (Edge channel, no browser download), **installed in M3.2, not before**; scenarios per sub-milestone (§13).
  - **D-G8** Keep Next.js 14, React 18, TypeScript, Phaser 3, Tailwind and the current architecture; no deletion without explicit approval.
  - **Next:** M3.2 "Foundations, empty hotel" may be **prepared**; scope §11.2, completion criteria A1–A12 §11.3. **Development not started**; waits for explicit authorization. Documentation-only update: no code changed.

## Stay length record (2026-12-13) — balancing

- **Request:** guests stayed too long before check-out; shorten stays by about 50 % without breaking requests, check-out, payment, invoicing or cleaning.
- **Where it is defined:** `NIGHTS` per profile in `features/game/sim/planning.ts` (nights drawn at guest creation → `departureDay`), capped by `RULES.demand.maxNights` in `features/game/sim/rules.ts`. On the departure morning the guest comes down at a random time 07:30–10:30 (`wakeFrom`/`wakeTo`, unchanged).
- **Change:** `NIGHTS` business 1 · couple 2–3 → **1–2** · tourist 1–3 → **1** · regular 1–2 → **1** · demanding 1–2 → **1**; `maxNights` 3 → **2**. Nothing else changed (arrival window, wake-up window, requests, early departure under 25 satisfaction, prices).
- **Measured** (8 000 generated guests, played time from check-in to the check-out walk, night skip excluded; 1 game minute = 1 s at ×1): before **21.9 h of game time on average** (≈ 22 min real time; min 3.8 h, max 49.7 h; nights 1/2/3 = 47 %/37 %/16 %) → after **12.3 h** (≈ 12 min; min 3.8 h, max 33.6 h; nights 1/2 = 90 %/10 %): **−44 %**. Variety kept by the arrival time, the wake-up time and couples staying one or two nights. The shortest stay is unchanged, so no new early departures.
- **Tests:** new Vitest test "keeps stays short but varied" (nights within 1–2, departure day, wake-up window, couples 1 or 2). Existing tests for the full cycle, check-out, invoice, payment, cleaning, requests and the 4-day run pass unchanged.
- **E2E fix (test helper only):** after the change, `main-cycle.spec.ts` stopped at the sink of room 101 1–2 px off target and the keyboard steering (3 px tolerance) pressed only "down" against the towel-rail corner. `tests/e2e/play.ts` now also corrects the small offset once the player stalls. No game code changed for this.
- **Validation:** tsc ✅ · ESLint ✅ · Prettier ✅ · Vitest **123/123** ✅ (coverage 87.05 % lines, 80.88 % branches) · `next build` ✅ (`/` 125 kB first load) · Playwright Edge **3/3** ✅ (two full runs). Backend not needed, not started.
- **Milestone checklists:** added to `M0.md` §12, `M1.md` §7, `M3.md` §9, `M4.md` §4, `M5.md`–`M7.md` §3, and the summary above. `M2.md` (backend-led) not modified.

## M3.2–M3.5 record (2026-12-12) — the main cycle is playable

- **Authorization:** "MISSION GLOBALE" brief (M3.2→M3.10, no confirmation per small change). Backend untouched. Published later on branch `interface` (explicitly authorized).
- **Delivered:** local simulation engine (rules / state / services / engine port), west wing with 4 real rooms + bathrooms, linen room, WC, works area; autonomous guests (NPCs with profile, booking, budget, preferences, patience, satisfaction); check-in with key rack; escort; requests; day summary; check-out with invoice and payment; multi-step cleaning; laundry; stars/reputation/score/levels; bankruptcy; save/continue. Details: [M3.md §7](M3.md).
- **Validation:** tsc ✅ · lint ✅ · Prettier ✅ · Vitest **117/117** ✅ · coverage 86.8 % lines ✅ · `next build` ✅ · Playwright Edge **2/2** ✅ (full stay played with the keyboard, 0 console errors).
- **Balancing log:** `walkTimeout` 20 → 40 game minutes (guests at ×1 need ~30 s to cross the hotel). All other values unchanged from the approved proposal.
- **Remaining:** see the checklist in [M3.md §9](M3.md) (open items of M3.2–M3.5, then M3.6–M3.10).
- **Cleaning hardening (same day, tests + docs only):** unassignable after a real check-out (DIRTY), CLEANING unavailable, interrupted cleaning resumes without loss (Escape, save/continue, E2E), VACANT only on the last task, plaque + key-rack colours pixel-checked in Edge for all 5 states. Vitest **122/122**, Playwright **3/3**. Details: [M3.md §8](M3.md).

## M1 record (2026-12-12)

- **Toolchain:** official portable Node **22.24.0** (SHA-256 verified) in `%LOCALAPPDATA%\Programs\nodejs22`, npm 10.9.9; no admin rights, system PATH unchanged.
- **Fixes:** dependencies installed + `package-lock.json`; `jest-dom` 6.10.0 → 6.9.1 (deprecated upstream); JSDoc `*/` parse error in `types/navigation.ts`; Prettier formatting of 24 files; Phaser namespace import.
- **Validation:** typecheck ✅ · lint ✅ · format ✅ · tests 46/46 ✅ · coverage 83.8 % lines ✅ · build ✅ · `npm run validate` exit 0 ✅ · dev server + Phaser canvas rendered ✅. Details: [M1.md §6](M1.md).

## M3.1 record (2026-12-12) — playable vertical slice, awaiting validation

- **Repair first:** build error "`font-pixel` class does not exist" — `tailwind.config.ts` and `app/globals.css` were valid (Tailwind CLI compiles them); the running dev server had cached the previous Tailwind config. Fixed by restarting it on a clean `.next`. Also fixed: `GameCanvas.tsx` (old `createGame` signature), `HotelScene.ts` (emit zone type); removed obsolete `EngineCheckScene.ts`, `app/plan/`, `GamePreview.tsx`.
- **Website removed:** AppShell/sidebar/header, dashboard, module pages, `components/`, `config/`, `types/`, `hooks/`, `lucide-react`. The only page is the game.
- **Playable:** lobby + office, walking (ZQSD/WASD/arrows), collisions, camera follow, 3 animated NPCs, Clara at the desk, E interactions (ledger → reservations, staff board → employees, office computer → finances, notice board, guestbook, elevator, restaurant door, entrance), mission "Premier jour" (5 steps), toasts, HUD (demo values labelled DÉMO), day clock + lighting, pause menu (controls, settings, title screen).
- **Validation (real runs):** typecheck ✅ · lint ✅ · format ✅ · tests **89/89** ✅ · coverage **98.4 % lines** ✅ · `next build` ✅ (`/` 98.3 kB first load; Phaser lazy-loaded) · automated play-test in headless Edge with real key events: full mission completed, pause/resume, no console errors ✅.
- **Bugs found by play-testing and fixed:** two NPCs could trap the player (NPCs no longer hard-block the player); NPC routes crossing the reception partition and a floor lamp; key prompt visible over the pause menu; controls hint overlapping dialogues; toasts vanishing instantly with reduced motion.
- **Known limits:** headless frame rate is low (~27 fps, software WebGL), so movement speed was verified with Phaser's warm-up clamp bypassed; panels are previews ("bientôt disponible") until M3.3 API wiring; no sound.
- **Known risk:** `next@14.2.x` production advisories (fixed only in Next 15/16) — kept per stack decision D-04, re-assess before M7.
- **Remaining:** team sign-off of architecture/domain (official M1, both developers).

## M0 record

- **Completed tasks:** project audit; official milestone check; requirements (`docs/frontend-requirements.md`); integration issues INT-01…INT-15 and skeleton defects SK-01…SK-17 (`docs/integration-issues.md`); decisions D-01…D-12, recommendations TR-01…TR-15, assumptions A-01…A-06, risks RK-01…RK-12 (`M0.md`); preliminary M1–M7 scope.
- **Created files:** `docs/frontend-requirements.md`, `docs/integration-issues.md`, `docs/milestones/M0.md` … `M7.md`, `docs/milestones/PROGRESS.md` (11 files).
- **Modified files:** none.
- **Tests / validation:** no code → no tests. Validation by folder listing (only `docs/`), absence of `package.json` / `node_modules` / `.git`, and ID/status cross-check.
- **Remaining:** Developer 2 review of M0; Node.js installation; teammate answers on INT items.

## Open blockers

| ID | Blocks | Owner |
|----|--------|-------|
| ~~RK-01 Node.js not installed~~ — ✅ resolved 2026-12-12 (portable Node 22.24.0) | — | — |
| INT-01 shared import | M3 typed integration | Both |
| INT-02 real-time protocol | M4 | Developer 1 |
| INT-03 success envelope | M3 API services | Developer 1 |
| INT-05 authentication | M3 mutations | Developer 1 |
| INT-12 duplicate `frontend/` | First PR | Both |

## Endpoint conformance (filled from M2 onwards)

| Endpoint group | Documented | Implemented in backend | Shape matches contract |
|----------------|-----------|------------------------|------------------------|
| — | — | — | — |
