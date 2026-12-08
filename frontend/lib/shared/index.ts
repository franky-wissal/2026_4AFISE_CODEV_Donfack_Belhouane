/**
 * Boundary for the repository's shared types (`shared/` at the repository root).
 *
 * STATUS (M1): intentionally empty.
 *
 * `shared/` is the single source of truth for domain types, enums, DTOs and Zod
 * schemas. It cannot be resolved from this standalone folder, and no local copy
 * or redefinition is allowed (docs/integration-issues.md INT-01, decision D-10).
 *
 * Once the frontend lives at `frontend/` in the repository, this file becomes:
 *
 *   export * from "@shared/index";
 *
 * with the alias "@shared/*" -> "../shared/*" (tsconfig + vitest) and Next.js
 * `experimental.externalDir: true`. All application code must import shared
 * types from "@/lib/shared" so that only this file changes.
 */

export {};
