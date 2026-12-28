# HOTEL EMPIRE — Frontend

Interface de **HOTEL EMPIRE — Smart Hospitality Manager**, jeu sérieux de gestion hôtelière en 2D vue de dessus.

Stack : **Next.js 14.2 (App Router) · React 18 · TypeScript (strict) · Tailwind CSS 3.4 · Phaser 3**.

> État : **jeu jouable en ligne** avec un compte (partie rejouée et enregistrée par le backend) ou en **mode démo local**, sans backend ni base. Suivi : milestones et issues du dépôt GitHub.

## Prérequis

- Node.js **22 LTS** (voir `.nvmrc` : `nvm use` le sélectionne ; Next.js 14.2 exige au minimum 18.17). Vérifier avec `node --version`.
- npm 10+

## Démarrage

```bash
npm ci                      # installe les versions exactes du package-lock.json
cp .env.example .env.local  # facultatif : valeurs par défaut utilisables
npm run dev                 # http://localhost:3000
```

## Scripts

| Commande                          | Rôle                                             |
| --------------------------------- | ------------------------------------------------ |
| `npm run dev`                     | Serveur de développement                         |
| `npm run build` / `npm start`     | Build et serveur de production                   |
| `npm run typecheck`               | Vérification TypeScript (`tsc --noEmit`)         |
| `npm run lint`                    | ESLint (`next lint`, tous les dossiers sources)  |
| `npm run format` / `format:check` | Prettier (+ tri des classes Tailwind)            |
| `npm test` / `test:coverage`      | Vitest + React Testing Library                   |
| `npm run test:e2e`                | Playwright dans Microsoft Edge (joue au clavier) |
| `npm run validate`                | Typecheck, lint, format, tests puis build        |

Le build de production peut être écrit dans un autre dossier pour ne pas écraser celui d'un serveur de développement en cours : `NEXT_DIST_DIR=.next-build npm run build` (PowerShell : `$env:NEXT_DIST_DIR=".next-build"; npm run build`). Playwright démarre lui-même un serveur de développement sur le port 3000 s'il n'y en a pas.

## Variables d'environnement

| Variable                     | Défaut                      | Rôle                                                            |
| ---------------------------- | --------------------------- | --------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`        | `http://localhost:3001/api` | URL de l'API REST du backend (identique à `docker-compose.yml`) |
| `NEXT_PUBLIC_WS_URL`         | origine de l'API            | Serveur Socket.IO                                               |
| `NEXT_PUBLIC_API_TIMEOUT_MS` | `10000`                     | Délai maximal d'une requête                                     |
| `NEXT_PUBLIC_API_MOCKING`    | `disabled`                  | Réservé à une future simulation de l'API (non utilisé)          |

Les variables `NEXT_PUBLIC_*` sont visibles dans le navigateur : n'y placez jamais de secret ni de jeton.

## Structure

```
app/                  Page unique : le jeu (layout, page, erreurs)
features/game/        Le jeu côté React
  components/         GameRoot (clavier + écrans), GameCanvas/GameViewport (Phaser, client uniquement)
  components/ui/      HUD, invite d'interaction, dialogues, panneaux de gestion, menu pause, écrans
  content/            Textes du jeu, objets interactifs ↔ endpoints documentés, valeurs de démo
  sim/                Réexporte le moteur de règles partagé avec le backend (shared/sim/)
  net/                Partie en ligne : compte, file de commandes, envoi, reprise
  state/              Magasin de jeu partagé React/Phaser, chaîne de missions
  world/              Cibles d'interaction (ce que la directrice peut utiliser à portée)
  save/               Sauvegarde locale versionnée (migration v1 → v2)
  audio/              Effets sonores synthétisés (WebAudio, aucun fichier audio)
phaser/               Moteur 2D (chargé uniquement côté client)
  art/                Pixel art original dessiné en code (palette, décor, meubles, personnages, effets)
  world/              Carte de l'hôtel, aile ouest, extensions (restaurant, étage, chantiers),
                      collisions, recherche de chemin, ambiance jour/nuit (pur, testé)
  actors/             Clients, employés, état visible des chambres, chantiers et achats
  scenes/             BootScene (textures) et HotelScene (jeu)
lib/api/              Client HTTP centralisé, erreurs, décodeurs, jeton, catalogue d'endpoints
lib/config/           Lecture typée des variables d'environnement
lib/shared/           Frontière vers les types partagés du dépôt (types)
lib/utils/            Utilitaires (classes CSS, formatage français)
tests/                Tests Vitest (game/, lib/) et Playwright (e2e/)
docs/                 Exigences, problèmes d'intégration
```

## Jouer

`ZQSD` / `WASD` / flèches : se déplacer · `E` : interagir / continuer · `T` : accélérer le temps · `Échap` : pause / fermer.

Vous êtes la directrice : accueillez les clients au comptoir, remettez les clés, accompagnez-les, répondez à leurs demandes, faites le ménage puis inspectez les chambres. Au bureau, le **planning du personnel** sert à recruter et l'**ordinateur** à commander des travaux (nouvelles chambres, restaurant, premier étage, décoration) et des fournitures. Le soir, le restaurant sert le dîner : cuisinez au fourneau, prenez le plat au passe et servez la table. Toutes les règles sont dans le **carnet des règles** (menu pause ou tableau d'affichage du hall).

Sans compte, la partie est **locale** (bannière « Mode démo »). Avec un compte (écran titre), elle est **en ligne** : la bannière indique si les dernières actions sont enregistrées.

Le scénario Playwright `online.spec.ts` joue une partie en ligne ; il est ignoré si le backend ne tourne pas sur le port 3001.

## Crédits

- Graphismes : pixel art original, dessiné par code dans `phaser/art/` (aucune ressource tierce).
- Polices : _Pixelify Sans_ et _Press Start 2P_ (SIL Open Font License 1.1), via `next/font/google`.

## Règles d'architecture

- **Règles du jeu** : toutes les valeurs (prix, durées, points) sont dans `shared/sim/rules.ts`. Le moteur est rejoué par le backend : il doit rester déterministe (pas de `Math.random`, ni d'horloge, ni d'API du navigateur).
- **Types partagés** : uniquement via `@/lib/shared` ; jamais redéfinis localement.
- **API** : uniquement via `lib/api` ; seuls les endpoints de `docs/api-contracts.md` existent dans `lib/api/endpoints.ts` ; le format de réponse est choisi explicitement à chaque appel.
- **Phaser** : chargé dynamiquement côté client (`features/game/components/GameViewport.tsx`, `ssr: false`), jamais pendant le rendu serveur.
- **Interface en français**, identifiants de code en anglais (cohérence avec `shared/`).

Dépendances d'intégration en attente : [`docs/integration-issues.md`](docs/integration-issues.md).

## Contribuer

1. Une branche par issue, créée depuis `develop` : `feature/fe-<numéro>-<tâche>` (skill `create-milestone`).
2. Avant la PR : `npm run validate`, plus `npm run test:e2e` si le jeu change à l'écran (skill `run-checks`).
3. PR vers `develop` avec `Closes #<numéro>`, puis suppression de la branche après la fusion (skill `finish-task`).

Les règles complètes sont dans le [README du dépôt](../README.md#comment-on-travaille).
