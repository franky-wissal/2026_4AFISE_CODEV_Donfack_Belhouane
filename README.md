# HOTEL EMPIRE — Smart Hospitality Manager

[![CI](https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane/actions/workflows/ci.yml?query=branch%3Amain)
[![Docker](https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane/actions/workflows/docker.yml/badge.svg?branch=main)](https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane/actions/workflows/docker.yml?query=branch%3Amain)
[![Release](https://img.shields.io/github/v/release/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane)](https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane/releases)

Jeu sérieux de gestion hôtelière en **2D vue de dessus**, réalisé en binôme dans **un seul dépôt, une seule architecture Clean Architecture et une seule base de données**.

Vous incarnez la directrice d'un hôtel : accueil et installation des clients, ménage et inspection des chambres, demandes et réclamations, planning du personnel, travaux et extensions, service du soir au restaurant. L'objectif est de faire grandir l'établissement en équilibrant argent, réputation et satisfaction.

## État du projet

| Composant | État |
|---|---|
| **Backend** (`backend/`) | API REST NestJS + Prisma/PostgreSQL sous `/api`, organisée en Clean Architecture et alignée sur [`docs/api-contracts.md`](docs/api-contracts.md) : comptes, parties en ligne, gestion de l'hôtel, temps réel (Socket.IO). Documentation Swagger sur `/api/docs`. Tests Jest au vert en CI. |
| **Frontend** (`frontend/`) | Jeu 2D (Next.js 14, React 18, Phaser 3, Tailwind) jouable **en ligne** avec un compte, ou en **mode démo local** sans backend. |
| **Intégration frontend ↔ backend** | Réalisée : chaque action d'une partie en ligne est rejouée par le backend avec le même moteur de règles (`shared/sim/`), puis enregistrée dans PostgreSQL. Voir [`docs/architecture.md`](docs/architecture.md) §6.1. |
| **CI / Docker** | GitHub Actions : typecheck, tests backend et frontend, build des images Docker. Configuration `docker-compose.yml` prête à l'emploi (build depuis la racine). |
| **Suivi** | Jalons et issues sur les [Milestones GitHub](https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane/milestones). Le dossier `milestones/` est un historique. |

## Démarrage rapide

### Prérequis

- **Node.js 22 LTS** recommandé (`frontend/.nvmrc`, `nvm use`) ; la CI tourne sur Node 20
- **Docker Desktop** (PostgreSQL 15 et stack complète)
- **Git** et, pour le suivi GitHub, **GitHub CLI** (`gh`)

### Option A — Stack complète avec Docker Compose

```bash
git clone https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane.git
cd 2026_4AFISE_CODEV_Donfack_Belhouane
cp .env.example .env
docker compose up --build
```

Les images sont construites depuis la **racine du dépôt** (contexte nécessaire pour partager `shared/`). Au démarrage, le backend applique les migrations Prisma (`npx prisma migrate deploy`) avant de lancer l'API.

| Service | URL |
|---|---|
| Jeu (frontend) | http://localhost:3000 |
| API REST (backend) | http://localhost:3001/api |
| Swagger | http://localhost:3001/api/docs |
| pgAdmin *(optionnel)* | http://localhost:5050 (`docker compose --profile tools up -d pgadmin`) |

### Option B — Développement local (sans conteneurs applicatifs)

```bash
cp .env.example backend/.env        # le backend lit backend/.env
docker compose up -d db             # PostgreSQL 15 sur le port 5432

cd backend
npm ci
npx prisma migrate deploy
npm run start:dev                   # http://localhost:3001/api
```

Dans un second terminal :

```bash
cd frontend
npm ci
npm run dev                         # http://localhost:3000
```

## Jouer

`ZQSD` / `WASD` / flèches : se déplacer · `E` : interagir / continuer · `T` : accélérer le temps · `Échap` : pause / fermer.

Au comptoir : accueillir les clients, remettre les clés, accompagner puis répondre à leurs demandes. Dans les chambres : ménage puis inspection. Au bureau : **planning du personnel** pour recruter, **ordinateur** pour commander travaux (nouvelles chambres, restaurant, étage, décoration) et fournitures. Le soir : cuisinez au fourneau, prenez le plat au passe et servez en salle. Toutes les règles et valeurs sont dans le **carnet des règles** (menu pause ou tableau d'affichage du hall) et dans `shared/sim/rules.ts`.

**Partie en ligne** : sur l'écran titre, « Se connecter pour jouer en ligne » (le backend doit être démarré). La partie est enregistrée par le serveur et se reprend sur un autre appareil. **Mode démo** : sans compte, la partie est sauvegardée dans le navigateur seulement ; elle n'est pas transférée vers un compte.

## Structure du dépôt

| Chemin | Contenu |
|---|---|
| `backend/` | API NestJS en Clean Architecture (`domain`, `application`, `infrastructure`, `presentation`), Prisma, tests Jest. Voir [`backend/README.md`](backend/README.md) |
| `frontend/` | Le jeu : Next.js 14, React 18, Phaser 3, Tailwind, client API/WebSocket, tests Vitest et Playwright. Voir [`frontend/README.md`](frontend/README.md) |
| `shared/` | Types, enums, DTO, schémas de validation et **moteur de règles du jeu** (`shared/sim/`) communs au frontend et au backend |
| `docs/` | Architecture, modèle de domaine, contrat d'API, workflow Git, stratégie de test, responsabilités, collaboration IA |
| `.assistant/` | Skills et agents IA du projet. Voir [`.assistant/README.md`](.assistant/README.md) |
| `.github/` | CI (tests backend/frontend, build Docker), modèles de PR et d'issues |
| `rapport/` | Rapport final de rendu. Voir [`rapport/README.md`](rapport/README.md) |
| `tests/` | Ébauches de tests E2E multi-services (non branchées, voir `tests/README.md`) |
| `milestones/` | Descriptions historiques des jalons M0–M7 |
| `docker-compose.yml`, `.env.example` | Services Docker et modèle de variables d'environnement (aucun secret committé) |
| `LICENSE.md` | Mention scolaire et crédits |

## Comment on travaille

| Branche | Rôle |
|---|---|
| `main` | Version stable et protégée (PR obligatoire, force-push et suppression interdits). Reçoit `develop` par PR de release. |
| `develop` | Branche d'intégration. Aucun travail direct dessus. |
| `feature/be-<n>-<tâche>`, `feature/fe-<n>-<tâche>`, `fix/<n>-<tâche>` | Une branche par issue, créée depuis `develop`, fusionnée par PR puis supprimée |

Règles de gestion :
- au plus **2 milestones ouverts** et **2 issues en cours** en même temps (une par membre du binôme) ;
- un milestone et ses issues sont créés **au démarrage** du travail, jamais à l'avance ;
- une issue n'est fermée que lorsque son travail est fusionné et vérifié, un milestone seulement quand toutes ses issues sont fermées.

Les skills de `.assistant/skills/` appliquent ces règles : `project-status` → `create-milestone` → `run-checks` → `finish-task` → `close-milestone`. Détails : [`docs/git-workflow.md`](docs/git-workflow.md).

## Vérifications (identiques à la CI)

```bash
cd backend  && npx tsc --noEmit && npm test
cd frontend && npm test -- --run && npm run build
```

Le détail, avec lint, format et Docker, est dans le skill [`run-checks`](.assistant/skills/run-checks/SKILL.md).

## Documentation

| Sujet | Fichier |
|---|---|
| Architecture | [`docs/architecture.md`](docs/architecture.md) |
| Modèle de domaine | [`docs/domain-model.md`](docs/domain-model.md) |
| Contrat d'API | [`docs/api-contracts.md`](docs/api-contracts.md) |
| Workflow Git | [`docs/git-workflow.md`](docs/git-workflow.md) |
| Stratégie de test | [`docs/testing-strategy.md`](docs/testing-strategy.md) |
| Répartition de l'équipe | [`docs/team-responsibilities.md`](docs/team-responsibilities.md) |
| Traçabilité de la collaboration IA | [`docs/ai-collaboration.md`](docs/ai-collaboration.md) |
| Décisions d'architecture | [`docs/decisions/`](docs/decisions/README.md) |
| Intégration frontend (points en attente) | [`frontend/docs/integration-issues.md`](frontend/docs/integration-issues.md) |

## Règles d'architecture

- Un seul dépôt et une seule base de données : jamais de second dépôt ni de base indépendante.
- La logique métier vit dans `shared/sim` (règles du jeu), `backend/src/domain` et `backend/src/application`, jamais dans React ou Phaser.
- Prisma est le seul ORM et `backend/prisma/schema.prisma` est la source de vérité de la base.
- Les types communs viennent de `shared/` : jamais de redéfinition locale.
- Le contrat d'API ([`docs/api-contracts.md`](docs/api-contracts.md)) ne change qu'avec l'accord des deux membres.
- Aucun secret dans le dépôt : `.env` n'est jamais committé.

## Collaboration IA

L'usage des assistants IA est documenté de manière factuelle et traçable (PR, commits, CI) dans [`docs/ai-collaboration.md`](docs/ai-collaboration.md). Les skills et agents utilisés par le projet sont centralisés dans `.assistant/`.

## Licence et crédits

Projet académique diffusé sous **mention scolaire** : voir [`LICENSE.md`](LICENSE.md).

- Graphismes : pixel art original dessiné par code dans `frontend/phaser/art/` (aucune ressource tierce).
- Polices : _Pixelify Sans_ et _Press Start 2P_ (SIL Open Font License 1.1), chargées via `next/font/google`.

## Équipe

- Développeur 1 (backend) : **Donfack**
- Développeur 2 (frontend) : **Belhouane**
