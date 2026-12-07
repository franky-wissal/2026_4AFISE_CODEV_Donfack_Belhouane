# HOTEL EMPIRE — Frontend

Interface de **HOTEL EMPIRE — Smart Hospitality Manager**, jeu sérieux de gestion hôtelière en 2D vue de dessus.

Stack : **Next.js 14.2 (App Router) · React 18 · TypeScript (strict) · Tailwind CSS 3.4 · Phaser 3**.

> État : **fondation M1**. Aucune donnée réelle n'est affichée : les écrans de gestion et la connexion à l'API arrivent au jalon M3. Suivi : [`docs/milestones/PROGRESS.md`](docs/milestones/PROGRESS.md).

## Prérequis

- Node.js **22 LTS** (voir `.nvmrc`; Next.js 14.2 exige ≥ 18.17)
- npm 10+

## Démarrage

```bash
npm ci                      # installe les versions exactes du package-lock.json
cp .env.example .env.local  # facultatif : valeurs par défaut utilisables
npm run dev                 # http://localhost:3000
```

## Scripts

| Commande | Rôle |
|----------|------|
| `npm run dev` | Serveur de développement |
| `npm run build` / `npm start` | Build et serveur de production |
| `npm run typecheck` | Vérification TypeScript (`tsc --noEmit`) |
| `npm run lint` | ESLint (`next lint`, tous les dossiers sources) |
| `npm run format` / `format:check` | Prettier (+ tri des classes Tailwind) |
| `npm test` / `test:coverage` | Vitest + React Testing Library |
| `npm run validate` | Typecheck, lint, format, tests puis build |

## Variables d'environnement

| Variable | Défaut | Rôle |
|----------|--------|------|
| `NEXT_PUBLIC_API_URL` | `http://localhost:3001/api` | URL de l'API REST du backend (identique à `docker-compose.yml`) |
| `NEXT_PUBLIC_API_TIMEOUT_MS` | `10000` | Délai maximal d'une requête |
| `NEXT_PUBLIC_API_MOCKING` | `disabled` | Réservé à MSW (M3), non utilisé en M1 |

Les variables `NEXT_PUBLIC_*` sont visibles dans le navigateur : n'y placez jamais de secret ni de jeton.

## Structure

```
app/                  Routes App Router (layout, tableau de bord, plan, modules, erreurs)
components/layout/    Coque de l'application : AppShell, Sidebar, Header, PageHeader
components/ui/        Composants réutilisables : Button, Card, Badge, Notice, Spinner, ErrorState
features/             Composants par fonctionnalité (dashboard, modules, game)
config/               Navigation et correspondance modules ↔ endpoints documentés
hooks/                Hooks React réutilisables
lib/api/              Client HTTP centralisé, erreurs, décodeurs, jeton, catalogue d'endpoints
lib/config/           Lecture typée des variables d'environnement
lib/shared/           Frontière vers les types partagés du dépôt (vide tant que INT-01 est ouvert)
lib/utils/            Utilitaires (classes CSS, formatage français)
phaser/               Moteur 2D (chargé uniquement côté client)
types/                Types propres au frontend (pas de types métier)
public/assets/        Ressources statiques
tests/                Tests (components/, lib/)
docs/                 Exigences, problèmes d'intégration, jalons
```

## Règles d'architecture

- **Aucune logique métier** dans le frontend : les règles sont appliquées par le backend.
- **Types partagés** : uniquement via `@/lib/shared` ; jamais redéfinis localement.
- **API** : uniquement via `lib/api` ; seuls les endpoints de `docs/api-contracts.md` existent dans `lib/api/endpoints.ts` ; le format de réponse est choisi explicitement à chaque appel.
- **Phaser** : chargé dynamiquement côté client (`features/game/components/GamePreview.tsx`), jamais pendant le rendu serveur.
- **Interface en français**, identifiants de code en anglais (cohérence avec `shared/`).

Dépendances d'intégration en attente : [`docs/integration-issues.md`](docs/integration-issues.md).
