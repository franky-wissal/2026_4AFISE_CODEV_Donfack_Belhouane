# HOTEL EMPIRE — Frontend

Interface de **HOTEL EMPIRE — Smart Hospitality Manager**, jeu sérieux de gestion hôtelière en 2D vue de dessus.

Stack : **Next.js 14.2 (App Router) · React 18 · TypeScript (strict) · Tailwind CSS 3.4 · Phaser 3**.

> État : **fondation M1**. Aucune donnée réelle n'est affichée : les écrans de gestion et la connexion à l'API arrivent au jalon M3. Suivi : [`docs/milestones/PROGRESS.md`](docs/milestones/PROGRESS.md).

## Prérequis

- Node.js **22 LTS** (voir `.nvmrc`; Next.js 14.2 exige ≥ 18.17). Sur le poste de développement, Node 22.24.0 portable est installé dans `%LOCALAPPDATA%\Programs\nodejs22` : ajoutez ce dossier au `PATH` de votre terminal (PowerShell : `$env:Path = "$env:LOCALAPPDATA\Programs\nodejs22;$env:Path"`).
- npm 10+

## Démarrage

```bash
npm ci                      # installe les versions exactes du package-lock.json
cp .env.example .env.local  # facultatif : valeurs par défaut utilisables
npm run dev                 # http://localhost:3000
```

## Scripts

| Commande                          | Rôle                                            |
| --------------------------------- | ----------------------------------------------- |
| `npm run dev`                     | Serveur de développement                        |
| `npm run build` / `npm start`     | Build et serveur de production                  |
| `npm run typecheck`               | Vérification TypeScript (`tsc --noEmit`)        |
| `npm run lint`                    | ESLint (`next lint`, tous les dossiers sources) |
| `npm run format` / `format:check` | Prettier (+ tri des classes Tailwind)           |
| `npm test` / `test:coverage`      | Vitest + React Testing Library                  |
| `npm run validate`                | Typecheck, lint, format, tests puis build       |

## Variables d'environnement

| Variable                     | Défaut                      | Rôle                                                            |
| ---------------------------- | --------------------------- | --------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`        | `http://localhost:3001/api` | URL de l'API REST du backend (identique à `docker-compose.yml`) |
| `NEXT_PUBLIC_API_TIMEOUT_MS` | `10000`                     | Délai maximal d'une requête                                     |
| `NEXT_PUBLIC_API_MOCKING`    | `disabled`                  | Réservé à MSW (M3), non utilisé en M1                           |

Les variables `NEXT_PUBLIC_*` sont visibles dans le navigateur : n'y placez jamais de secret ni de jeton.

## Structure

```
app/                  Page unique : le jeu (layout, page, erreurs)
features/game/        Le jeu côté React
  components/         GameRoot (clavier + écrans), GameCanvas/GameViewport (Phaser, client uniquement)
  components/ui/      HUD, invite d'interaction, dialogues, panneaux de gestion, menu pause, écrans
  content/            Textes du jeu, objets interactifs ↔ endpoints documentés, valeurs de démo
  state/              Magasin de jeu partagé React/Phaser, mission « Premier jour »
phaser/               Moteur 2D (chargé uniquement côté client)
  art/                Pixel art original dessiné en code (palette, décor, meubles, personnages, effets)
  world/              Carte de l'hôtel, collisions, PNJ, ambiance jour/nuit (pur, testé)
  scenes/             BootScene (textures) et HotelScene (jeu)
lib/api/              Client HTTP centralisé, erreurs, décodeurs, jeton, catalogue d'endpoints
lib/config/           Lecture typée des variables d'environnement
lib/shared/           Frontière vers les types partagés du dépôt (vide tant que INT-01 est ouvert)
lib/utils/            Utilitaires (classes CSS, formatage français)
tests/                Tests (game/, lib/)
docs/                 Exigences, problèmes d'intégration, jalons
```

## Jouer

`ZQSD` / `WASD` / flèches : se déplacer · `E` : interagir / continuer · `Échap` : pause / fermer.
Les valeurs affichées (fonds, réputation, niveau) sont des **valeurs de démonstration** signalées « DÉMO » ; aucune donnée réelle d'hôtel n'est inventée.

## Crédits

- Graphismes : pixel art original, dessiné par code dans `phaser/art/` (aucune ressource tierce).
- Polices : _Pixelify Sans_ et _Press Start 2P_ (SIL Open Font License 1.1), via `next/font/google`.

## Règles d'architecture

- **Aucune logique métier** dans le frontend : les règles sont appliquées par le backend.
- **Types partagés** : uniquement via `@/lib/shared` ; jamais redéfinis localement.
- **API** : uniquement via `lib/api` ; seuls les endpoints de `docs/api-contracts.md` existent dans `lib/api/endpoints.ts` ; le format de réponse est choisi explicitement à chaque appel.
- **Phaser** : chargé dynamiquement côté client (`features/game/components/GameViewport.tsx`, `ssr: false`), jamais pendant le rendu serveur.
- **Interface en français**, identifiants de code en anglais (cohérence avec `shared/`).

Dépendances d'intégration en attente : [`docs/integration-issues.md`](docs/integration-issues.md).
