# HOTEL EMPIRE – Smart Hospitality Manager

Jeu sérieux de gestion hôtelière en 2D vu de dessus, réalisé par deux binômes dans **un seul dépôt, une seule architecture (Clean Architecture) et une seule base de données**.

## État du projet

| Partie | État |
|---|---|
| **Backend** (`backend/`) | API REST NestJS + Prisma alignée sur le contrat `docs/api-contracts.md`. Tests Jest au vert en CI. |
| **Frontend** (`frontend/`) | Jeu jouable dans le navigateur, avec un moteur de simulation **local** (sauvegarde dans le navigateur). Il n'est pas encore relié au backend : cette liaison est prévue au jalon M4. |
| **Suivi** | Milestones et issues GitHub du dépôt (onglet *Milestones*). Ce README ne duplique pas le suivi. |

## Démarrage rapide

### Prérequis

- **Node.js 22 LTS** (le frontend l'exige via `frontend/.nvmrc` ; le backend fonctionne dès Node 20)
- **Docker Desktop**, pour la base PostgreSQL
- **Git** et, pour gérer milestones et PR, **GitHub CLI** (`gh`)

### 1. Cloner et configurer

```bash
git clone https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane.git
cd 2026_4AFISE_CODEV_Donfack_Belhouane
git switch develop                     # branche de travail
cp .env.example backend/.env           # le backend lit backend/.env
```

### 2. Base de données

```bash
docker compose up -d db                # PostgreSQL 15 sur le port 5432
```

### 3. Backend : http://localhost:3001/api

```bash
cd backend
npm ci
npx prisma migrate deploy              # applique les migrations
npm run start:dev
```

La documentation Swagger de l'API est sur http://localhost:3001/api/docs.

### 4. Frontend (le jeu) : http://localhost:3000

```bash
cd frontend
npm ci
npm run dev
```

Commandes du jeu : `ZQSD` / `WASD` / flèches pour se déplacer, `E` pour interagir, `T` pour accélérer le temps, `Échap` pour la pause. Le frontend fonctionne seul : la base et le backend ne sont pas nécessaires pour jouer.

> **Docker Compose complet** : `docker compose up` (tous les services) n'est pas utilisable en l'état. `docker-compose.yml` construit les images depuis `./backend` et `./frontend`, alors que les Dockerfiles attendent la racine du dépôt (dossier `shared/`). La CI construit les images correctement depuis la racine. En attendant la correction, utilisez la procédure ci-dessus.

## Structure du dépôt

| Chemin | Contenu |
|---|---|
| `backend/` | API NestJS en Clean Architecture (`domain`, `application`, `infrastructure`, `presentation`), Prisma, tests Jest. Voir [`backend/README.md`](backend/README.md) |
| `frontend/` | Le jeu : Next.js 14, React 18, Phaser 3, Tailwind, tests Vitest et Playwright. Voir [`frontend/README.md`](frontend/README.md) |
| `shared/` | Types, enums, DTO et schémas de validation partagés : la seule source des types communs |
| `docs/` | Architecture, modèle de domaine, contrat d'API, workflow Git, stratégie de test, responsabilités |
| `.claude/` | Skills et agents IA du projet (emplacement unique). Voir [`.claude/README.md`](.claude/README.md) |
| `.github/` | CI (tests backend et frontend, build Docker), modèles de PR et d'issues |
| `rapport/` | Rapport final (M7) |
| `tests/` | Ébauches de tests de bout en bout multi-services (non branchées, voir `tests/README.md`) |
| `milestones/` | Anciennes descriptions des jalons M0–M7. **Historique uniquement** : le suivi se fait sur GitHub |
| `prisma/`, `src/` | Copies anciennes à la racine : le code et le schéma utilisés sont dans `backend/` (voir l'issue #9) |
| `docker-compose.yml`, `.env.example` | Services Docker (db, backend, frontend, pgAdmin) et modèle de variables d'environnement |

## Comment on travaille

| Branche | Rôle |
|---|---|
| `main` | Version stable. Reçoit `develop` par PR quand un jalon est validé. Aucun push direct. |
| `develop` | Intégration. Aucun travail direct dessus. |
| `feature/be-<n>-<tâche>`, `feature/fe-<n>-<tâche>`, `fix/<n>-<tâche>` | Une branche par issue, créée depuis `develop`, fusionnée par PR puis supprimée |

Règles de gestion (imposées pour le projet) :
- au plus **2 milestones ouverts** et au plus **2 issues en cours** en même temps (une par binôme) ;
- un milestone et ses issues sont créés **au démarrage** du travail, jamais à l'avance ;
- une issue est fermée seulement quand son travail est fusionné et vérifié, et un milestone seulement quand **toutes** ses issues sont fermées.

Les skills de `.claude/skills/` appliquent ces règles : `project-status` → `create-milestone` → `run-checks` → `finish-task` → `close-milestone`. Détails : [`docs/git-workflow.md`](docs/git-workflow.md).

## Vérifications (identiques à la CI)

```bash
cd backend  && npx tsc --noEmit && npm test
cd frontend && npm test && npm run build
```

Le détail, avec lint, format et Docker, est dans le skill [`run-checks`](.claude/skills/run-checks/SKILL.md).

## Documentation

| Sujet | Fichier |
|---|---|
| Architecture | [`docs/architecture.md`](docs/architecture.md) |
| Modèle de domaine | [`docs/domain-model.md`](docs/domain-model.md) |
| Contrat d'API | [`docs/api-contracts.md`](docs/api-contracts.md) |
| Workflow Git | [`docs/git-workflow.md`](docs/git-workflow.md) |
| Stratégie de test | [`docs/testing-strategy.md`](docs/testing-strategy.md) |
| Répartition de l'équipe | [`docs/team-responsibilities.md`](docs/team-responsibilities.md) |
| Collaboration IA | [`docs/ai-collaboration.md`](docs/ai-collaboration.md) |
| Décisions d'architecture | [`docs/decisions/`](docs/decisions/README.md) |

## Règles d'architecture

- Un seul dépôt et une seule base de données : jamais de second dépôt ni de base indépendante.
- La logique métier vit dans `backend/src/domain` et `backend/src/application`, jamais dans React ou Phaser.
- Les types communs viennent de `shared/` : jamais de redéfinition locale.
- Le contrat d'API (`docs/api-contracts.md`) ne change qu'avec l'accord des deux binômes.
- Aucun secret dans le dépôt : `.env` n'est jamais commité.

## Équipe

- Binôme 1 (backend) : Donfack
- Binôme 2 (frontend) : Belhouane
