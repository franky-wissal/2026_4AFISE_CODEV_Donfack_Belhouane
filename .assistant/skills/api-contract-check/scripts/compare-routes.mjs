#!/usr/bin/env node
/**
 * Compare three lists of REST routes, without starting anything:
 *   1. the contract  : "#### METHOD /api/..." headings in docs/api-contracts.md
 *   2. the backend   : @Controller('x') + @Get(':id') ... in backend/src/presentation/controllers
 *   3. the frontend  : endpoint("METHOD", "/path", ...) in frontend/lib/api/endpoints.ts
 *
 * Route parameters are normalised (":employeeId" and ":id" both become ":param").
 *
 * Usage (from the repository root):
 *   node .assistant/skills/api-contract-check/scripts/compare-routes.mjs          # report
 *   node .assistant/skills/api-contract-check/scripts/compare-routes.mjs --strict # exit 1 on any gap
 *   node .assistant/skills/api-contract-check/scripts/compare-routes.mjs --json   # machine-readable
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const CONTRACT = join(root, "docs", "api-contracts.md");
const CONTROLLERS = join(root, "backend", "src", "presentation", "controllers");
const FRONT_ENDPOINTS = join(root, "frontend", "lib", "api", "endpoints.ts");

for (const p of [CONTRACT, CONTROLLERS]) {
  if (!existsSync(p)) {
    console.error(`Introuvable : ${p}. Lancer le script depuis la racine du dépôt.`);
    process.exit(2);
  }
}

const norm = (method, path) => {
  const clean = ("/" + path)
    .replace(/\/+/g, "/")
    .replace(/\/$/, "")
    .replace(/:[A-Za-z0-9_]+/g, ":param");
  return `${method.toUpperCase()} ${clean || "/"}`;
};

// 1. Contract
const contract = new Set();
for (const m of readFileSync(CONTRACT, "utf8").matchAll(/^#{2,5}\s+(GET|POST|PUT|PATCH|DELETE)\s+`?\/api(\/[^\s`]*)?/gm)) {
  contract.add(norm(m[1], m[2] ?? "/"));
}

// 2. Backend (handles several @Controller blocks in one file, in source order)
const backend = new Map(); // route -> file
for (const file of readdirSync(CONTROLLERS).filter((f) => f.endsWith(".ts") && !f.endsWith(".spec.ts"))) {
  const src = readFileSync(join(CONTROLLERS, file), "utf8");
  let prefix = "";
  for (const m of src.matchAll(/@Controller\(\s*(?:['"`]([^'"`]*)['"`])?\s*\)|@(Get|Post|Put|Patch|Delete)\(\s*(?:['"`]([^'"`]*)['"`])?\s*\)/g)) {
    if (m[0].startsWith("@Controller")) {
      prefix = m[1] ?? "";
    } else {
      backend.set(norm(m[2], `${prefix}/${m[3] ?? ""}`), file);
    }
  }
}

// 3. Frontend catalogue (optional)
const frontend = new Set();
if (existsSync(FRONT_ENDPOINTS)) {
  for (const m of readFileSync(FRONT_ENDPOINTS, "utf8").matchAll(/endpoint\(\s*["'`](GET|POST|PUT|PATCH|DELETE)["'`]\s*,\s*["'`]([^"'`]+)["'`]/g)) {
    frontend.add(norm(m[1], m[2]));
  }
}

const sort = (a) => [...a].sort((x, y) => x.split(" ")[1].localeCompare(y.split(" ")[1]) || x.localeCompare(y));
const result = {
  counts: { contract: contract.size, backend: backend.size, frontend: frontend.size },
  missingInBackend: sort([...contract].filter((r) => !backend.has(r))),
  notInContract: sort([...backend.keys()].filter((r) => !contract.has(r))).map((r) => `${r}  (${backend.get(r)})`),
  frontendNotInContract: sort([...frontend].filter((r) => !contract.has(r))),
  frontendNotImplemented: sort([...frontend].filter((r) => !backend.has(r))),
};
const gaps =
  result.missingInBackend.length +
  result.notInContract.length +
  result.frontendNotInContract.length +
  result.frontendNotImplemented.length;

if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ ...result, gaps }, null, 2));
} else {
  const section = (title, list) => {
    console.log(`\n${title} (${list.length})`);
    for (const r of list) console.log(`  - ${r}`);
  };
  console.log(`Routes : contrat=${result.counts.contract}  backend=${result.counts.backend}  frontend=${result.counts.frontend}`);
  section("Dans le contrat mais pas implémentées dans le backend", result.missingInBackend);
  section("Implémentées dans le backend mais absentes du contrat", result.notInContract);
  section("Utilisées par le frontend mais absentes du contrat", result.frontendNotInContract);
  section("Utilisées par le frontend mais pas implémentées dans le backend", result.frontendNotImplemented);
  console.log(gaps === 0 ? "\nAucun écart." : `\n${gaps} écart(s) au total.`);
}
process.exit(process.argv.includes("--strict") && gaps > 0 ? 1 : 0);
