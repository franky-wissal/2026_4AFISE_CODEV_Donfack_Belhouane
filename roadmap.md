# HOTEL EMPIRE – Roadmap Technique

**Projet :** Smart Hospitality Manager (jeu sérieux 2D de gestion hôtelière)  
**Équipe :** 2 développeurs en binôme (Dev 1 = Backend, Dev 2 = Frontend)  
**Architecture :** Clean Architecture stricte (Domain → Application → Infrastructure/Adapters → Interfaces/UI)  
**Dépôt :** `franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane`  
**Branche de travail :** `feature/hotel-operations` → `develop` → `main`

---

## 1. Vision d'ensemble

HOTEL EMPIRE est une application monolithique logique (un seul repo, une seule base de données PostgreSQL partagée) permettant de gérer un hôtel en simulation 2D top-down.

- **Backend :** NestJS + TypeScript, Clean Architecture, Prisma ORM, REST API sous `/api`, WebSocket (Socket.io) pour le temps réel.
- **Frontend :** Next.js 14 (App Router) + React 18 + Phaser 3 + Tailwind CSS.
- **Partagé :** Dossier `shared/` (types, enums, DTOs, validation Zod) importé par backend et frontend. Aucune redéfinition locale autorisée.
- **Infrastructure :** Docker Compose (db, backend, frontend, pgadmin optionnel).

---

## 2. État actuel des lieux

| Milestone | Titre | Statut | Dernier commit connu |
|-----------|-------|--------|----------------------|
| M0 | Repository Audit and Requirements | ✅ Completed | fondation docs |
| M1 | Common Architecture and Domain Model | ✅ Completed | `shared/`, `schema.prisma`, migrations |
| M2 | Backend and Hotel Operations | ✅ Completed | fermé le 16/12 ; corrections du backend le 28/12 (`a61b65d`) |
| M3 | Frontend and 2D Environment | ✅ Completed | jeu 2D (PR #19, #21), données API (`bf525c9`) |
| M4 | Simulation and Integration | ✅ Livré le 28/12 | `0436b59`, `a61b65d`, `0418f50` : moteur partagé, comptes, parties en ligne, Socket.IO |
| M5 | Gamification and Scoring | ✅ Livré dans le jeu | score, niveaux, étoiles, faillite (`shared/sim/rules.ts`) |
| M6 | Testing and Quality Assurance | ✅ Livré | Jest, Vitest, Playwright ; E2E lancés en local, pas en CI |
| M7 | Docker, Report and Final Delivery | 🔄 Partiel | Docker et rapport livrés ; vidéo et signatures des deux membres manquantes |

> État au 28/12/2026. Sur GitHub, M4 à M7 ont été fermés le 16/12 sans issue rattachée : leur travail se lit dans les commits et PR ci-dessus. Les sections suivantes sont le **plan d'origine** (statuts et cases non mis à jour).

**Remote :** `origin` → `https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane.git`

---

## 3. Règles d'architecture (Clean Architecture)

Toutes les milestones doivent respecter la règle des dépendances (vers l'intérieur) :

```
Interfaces/UI (Frontend + Controllers) → Application (Use Cases) → Domain (Entities + Rules)
Infrastructure/Adapters (Prisma, Repositories) → Domain
```

- **Domain** : entités purs, value objects, règles métier, interfaces de repositories. Aucune dépendance vers NestJS, React, Phaser, Prisma.
- **Application** : use cases orchestrant la logique métier. Dépend uniquement de Domain.
- **Infrastructure/Adapters** : implémentations Prisma des repositories, mappers, connexions externes. Dépend de Domain + Application.
- **Interfaces/UI** : contrôleurs NestJS, composants React, scènes Phaser, client API. Dépendent de Application + Domain (via shared/).

**Règle d'or :** aucune logique métier dans le frontend. Le frontend délègue tout à l'API backend via `shared/dtos.ts`.

---

## 4. Détail des milestones

---

### M0 – Repository Audit and Requirements

**Statut :** ✅ Completed

**Objectif fonctionnel :** Poser les fondations juridiques, organisationnelles et techniques du projet. Convenir d'un seul dépôt, d'une seule base de données, d'une seule architecture.

**Objectif technique :** Créer les 7 documents fondateurs sous `docs/` et définir la roadmap M1–M7.

**Couches Clean Architecture concernées :** Aucune (phase de spécification uniquement).

**Livrables Backend :** N/A  
**Livrables Frontend :** N/A

**Fichiers produits :**
- `docs/architecture.md`
- `docs/domain-model.md`
- `docs/api-contracts.md`
- `docs/git-workflow.md`
- `docs/team-responsibilities.md`
- `docs/testing-strategy.md`
- `docs/ai-collaboration.md`

**Definition of Done :**
- [ ] Les 7 documents existent sous `docs/`
- [ ] Le modèle de domaine définit ≥ 12 entités avec attributs, relations, identifiants UUID
- [ ] Les contrats API définissent endpoints, méthodes, requêtes/réponses, format d'erreur, validation
- [ ] Le workflow Git définit branches, règles, convention de commits
- [ ] Les responsabilités sont clairement réparties entre Dev 1 et Dev 2
- [ ] La stratégie de tests couvre unitaires, intégration, E2E
- [ ] Le processus de collaboration IA est documenté (8 étapes)

**Fichiers à consulter à l'entrée de M0 :** Aucun (point de départ)  
**Fichiers à consulter à la sortie de M0 (pour entrer en M1) :** `docs/architecture.md`, `docs/domain-model.md`, `docs/api-contracts.md`

---

### M1 – Common Architecture and Domain Model

**Statut :** ✅ Completed

**Objectif fonctionnel :** Valider et finaliser l'architecture commune et le modèle de domaine partagé. Créer le socle TypeScript réutilisable par les deux développeurs.

**Objectif technique :** Mettre en place le package `shared/`, le schéma Prisma, la structure des dossiers, et les références TypeScript.

**Couches Clean Architecture concernées :**
- **Domain :** `shared/entities.ts`, `shared/enums.ts`, value objects (`Money`, `Coordinates`), interfaces de repositories (`IHotelRepository`, `IRoomRepository`, etc.)
- **Application :** N/A (mise en place infrastructure)
- **Infrastructure/Adapters :** `backend/prisma/schema.prisma`, `backend/prisma/migrations/001_init/`, `PrismaModule`, `PrismaService`
- **Interfaces/UI :** Structure `frontend/`, `.env.example`, `.gitignore`, `tsconfig.json` (références cross-package)

**Livrables Backend :** `backend/prisma/schema.prisma`, migration initiale, module Prisma  
**Livrables Frontend :** `shared/` package, `.env.example`, structure de dossiers, config TypeScript

**Fichiers produits :**
- `shared/entities.ts`, `shared/enums.ts`, `shared/dtos.ts`, `shared/validation.ts`, `shared/index.ts`
- `backend/prisma/schema.prisma`
- `backend/prisma/migrations/001_init/migration.sql`
- `backend/src/domain/` (entités, value objects, repository interfaces)
- `backend/src/infrastructure/persistence/prisma/`

**Definition of Done :**
- [ ] Les deux développeurs ont signé `docs/architecture.md` et `docs/domain-model.md`
- [ ] Les types `shared/` se compilent sans erreur (`tsc --noEmit`)
- [ ] Le schéma Prisma passe `prisma validate`
- [ ] La structure des dossiers correspond à `docs/architecture.md` section 9
- [ ] `.env.example` liste toutes les variables requises

**Fichiers à consulter à l'entrée de M1 :** `docs/architecture.md`, `docs/domain-model.md`  
**Fichiers à consulter à la sortie de M1 (pour entrer en M2) :** `docs/api-contracts.md`, `shared/dtos.ts`, `backend/src/domain/`

---

### M2 – Backend and Hotel Operations

**Statut :** ✅ Completed

**Objectif fonctionnel :** Implémenter toutes les opérations hôtelières côté backend : gestion des chambres, réservations, check-in/check-out, employés, tâches, services, réclamations, transactions financières.

**Objectif technique :** Réaliser le backend NestJS complet en Clean Architecture : domain (entités + règles métier), application (18 use cases), infrastructure (repositories Prisma + mappers), presentation (15 contrôleurs).

**Couches Clean Architecture concernées :**
- **Domain :** Entités concrètes (Hotel, Room, Reservation, Guest, Employee, EmployeeTask, Service, Complaint, FinancialTransaction, HotelDay, GameSession, GameState, RoomType), value objects, règles métier (transitions d'état des chambres, cycle de vie des réservations), interfaces de repositories.
- **Application :** 18 use cases : `CreateHotel`, `UpdateHotel`, `CreateRoom`, `CreateReservation`, `CancelReservation`, `CheckIn`, `CheckOut`, `CreateEmployee`, `AssignTask`, `CompleteTask`, `CreateService`, `CreateComplaint`, `ResolveComplaint`, `CreateFinancialTransaction`, `DailyClose`, `CreateGameSession`, `UpdateGameSession`, `TriggerRandomEvent`, `Scoring`.
- **Infrastructure/Adapters :** Implémentations Prisma des 13 repositories, mappers (13 fichiers), `PrismaModule`, migrations appliquées.
- **Interfaces/UI :** 15 contrôleurs NestJS (`HotelController`, `RoomController`, `ReservationController`, `CheckInOutController`, `GuestController`, `EmployeeController`, `EmployeeTaskController`, `ServiceController`, `ComplaintController`, `FinanceController`, `DailyCloseController`, `GameSessionController`, `RandomEventController`, `ScoringController`, plus `CheckInOutController`), filtre d'exception global, middleware auth, Swagger.

**Livrables Backend :** Tous les endpoints `/api` implémentés selon `docs/api-contracts.md`  
**Livrables Frontend :** N/A (consomme l'API via `frontend/lib/api.ts`)

**Fichiers produits :**
- `backend/src/domain/entities/*.ts` (13 entités)
- `backend/src/domain/value-objects/*.ts`
- `backend/src/domain/repositories/*.ts` (13 interfaces)
- `backend/src/application/use-cases/*/` (18 use cases)
- `backend/src/infrastructure/persistence/repositories/*.ts` (13 implémentations)
- `backend/src/infrastructure/mappers/*.ts` (13 mappers)
- `backend/src/presentation/controllers/*.ts` (15 contrôleurs)
- `backend/tests/` (unitaires + intégration, >80% couverture)

**Definition of Done :**
- [ ] Tous les endpoints API de `docs/api-contracts.md` implémentés
- [ ] Les transitions d'état des chambres appliquées par le domain layer
- [ ] Le cycle de vie des réservations appliqué par le domain layer
- [ ] Les transactions financières utilisent des centimes entiers (Money)
- [ ] La suite de tests backend passe (>80% couverture sur domain/application)
- [ ] L'API retourne le format d'erreur standard (`ApiError`)

**Fichiers à consulter à l'entrée de M2 :** `docs/api-contracts.md`, `shared/dtos.ts`, `backend/src/domain/`  
**Fichiers à consulter à la sortie de M2 (pour entrer en M3) :** `docs/api-contracts.md`, `shared/dtos.ts`, `frontend/lib/api.ts`

---

### M3 – Frontend and 2D Environment

**Statut :** 🔄 In Progress

**Objectif fonctionnel :** Construire l'interface utilisateur et le rendu 2D top-down de l'hôtel. Permettre à l'utilisateur de naviguer dans les zones (réception, chambres, restaurant, housekeeping, maintenance, staff) et de consulter des tableaux de bord.

**Objectif technique :** Configurer Next.js App Router + Tailwind, intégrer Phaser 3 avec 4 scènes, créer le client API typé et le client WebSocket.

**Couches Clean Architecture concernées :**
- **Domain :** N/A (consomme `shared/` uniquement, pas de logique métier)
- **Application :** N/A (consomme l'API backend)
- **Infrastructure/Adapters :** N/A
- **Interfaces/UI :** Pages Next.js (`app/page.tsx`, `layout.tsx`, etc.), composants React, scènes Phaser (`BootScene`, `MenuScene`, `HotelMapScene`, `DashboardScene`), client API (`frontend/lib/api.ts`), client WebSocket (`frontend/lib/websocket.ts`), styles Tailwind.

**Livrables Backend :** N/A (déjà livrés en M2)  
**Livrables Frontend :** Frontend Next.js + Phaser, client API typé, client WebSocket, carte hôtel 2D, tableaux de bord React

**Fichiers produits :**
- `frontend/app/` (pages, layout, loading, error)
- `frontend/phaser/scenes/BootScene.ts`, `MenuScene.ts`, `HotelMapScene.ts`, `DashboardScene.ts`
- `frontend/phaser/index.ts`
- `frontend/lib/api.ts`, `frontend/lib/websocket.ts`
- `frontend/components/` (à compléter)
- `frontend/shared/index.ts` (re-export des types `shared/`)

**Definition of Done :**
- [ ] Phaser rend un hôtel 2D top-down avec toutes les zones (réception, chambres, restaurant, housekeeping, maintenance, staff)
- [ ] Les tableaux de bord React affichent les données de l'API (occupation, revenus, satisfaction, réputation)
- [ ] Le frontend consomme les contrats API sans redéfinir les types (import depuis `shared/`)
- [ ] Aucune logique métier dans le frontend (tout délégué à l'API)
- [ ] La suite de tests frontend passe (>80% couverture : Vitest + React Testing Library + tests scènes Phaser)

**Fichiers à consulter à l'entrée de M3 :** `docs/api-contracts.md`, `shared/dtos.ts`, `frontend/lib/api.ts`  
**Fichiers à consulter à la sortie de M3 (pour entrer en M4) :** `docs/api-contracts.md`, `frontend/lib/websocket.ts`, `backend/src/application/use-cases/game/`

---

### M4 – Simulation and Integration

**Statut :** ⏳ Planned

**Objectif fonctionnel :** Donner vie à la simulation : boucle de tick (avancement du temps, cycle jour/nuit), génération d'événements aléatoires (fuite, panne, coupure), et synchronisation temps réel entre backend et frontend via WebSocket.

**Objectif technique :** Implémenter le moteur de simulation backend, le repository/use case `GameState`, le use case `TriggerRandomEvent`, le WebSocket Gateway NestJS (Socket.io), et connecter le client WebSocket frontend.

**Couches Clean Architecture concernées :**
- **Domain :** Entité `GameState`, règles métier du tick (pause, vitesse, dernier tick), règles des événements aléatoires.
- **Application :** Use cases `GameState` (lecture/écriture), `TriggerRandomEvent`, moteur de simulation (ticks périodiques).
- **Infrastructure/Adapters :** Repository Prisma `GameStateRepositoryImpl`, WebSocket Gateway (Socket.io), canaux `game:tick`, `game:event`, `game:action`, `game:state`.
- **Interfaces/UI :** Contrôleurs/gateways WebSocket, mise à jour du `GameSessionController`, client WebSocket frontend (`onTick`, `onEvent`, `onState`), rendu Phaser mis à jour en temps réel.

**Livrables Backend :** Boucle de tick, repository GameState, use case TriggerRandomEvent, WebSocket Gateway  
**Livrables Frontend :** Connexion WebSocket frontend, synchronisation état chambres/employés, rendu Phaser temps réel

**Fichiers à produire :**
- `backend/src/application/use-cases/game/`-extension (GameState, TriggerRandomEvent)
- `backend/src/infrastructure/persistence/repositories/game-state.repository.impl.ts`
- `backend/src/presentation/` (WebSocket Gateway, mise à jour GameSessionController)
- `frontend/lib/websocket.ts` (handlers tick/event/state)
- `frontend/phaser/scenes/HotelMapScene.ts` (mise à jour temps réel)

**Definition of Done :**
- [ ] La boucle de tick fonctionne et avance le temps simulé
- [ ] Les événements aléatoires se déclenchent et impactent l'hôtel
- [ ] Le WebSocket pousse les mises à jour de state au frontend
- [ ] Le frontend affiche les données temps réel du backend
- [ ] Aucune logique métier dans le frontend

**Fichiers à consulter à l'entrée de M4 :** `docs/api-contracts.md`, `frontend/lib/websocket.ts`, `backend/src/application/use-cases/game/`  
**Fichiers à consulter à la sortie de M4 (pour entrer en M5) :** `docs/api-contracts.md`, `backend/src/application/use-cases/game/scoring.use-case.ts`

---

### M5 – Gamification and Scoring

**Statut :** ⏳ Planned

**Objectif fonctionnel :** Ajouter la couche "jeu sérieux" : système de scoring (score, niveau, réputation, satisfaction client, rentabilité), objectifs quotidiens, et équilibrage économique.

**Objectif technique :** Implémenter le use case `Scoring`, définir les objectifs quotidiens, équilibrer les paramètres économiques (prix, coûts, salaires, événements), et afficher les métriques dans le tableau de bord frontend.

**Couches Clean Architecture concernées :**
- **Domain :** Règles de calcul du score, impact de la réputation, règles de progression de niveau.
- **Application :** Use case `Scoring`, suivi des objectifs quotidiens.
- **Infrastructure/Adapters :** Persistance du score si nécessaire (via `GameSession` existant).
- **Interfaces/UI :** Tableau de bord scoring dans le frontend, affichage des métriques (score, niveau, réputation, satisfaction, rentabilité, objectifs quotidiens).

**Livrables Backend :** Use case Scoring, logique de calcul, équilibrage économique  
**Livrables Frontend :** Dashboard scoring, affichage des métriques, progression visuelle

**Definition of Done :**
- [ ] Le score se calcule correctement selon les actions du joueur
- [ ] Le niveau progresse selon le score accumulé
- [ ] La réputation impacte le gameplay
- [ ] Le tableau de bord affiche toutes les métriques de scoring
- [ ] L'équilibrage permet une expérience juste et intéressante

**Fichiers à consulter à l'entrée de M5 :** `docs/api-contracts.md`, `backend/src/application/use-cases/game/scoring.use-case.ts`  
**Fichiers à consulter à la sortie de M5 (pour entrer en M6) :** `docs/testing-strategy.md`

---

### M6 – Testing and Quality Assurance

**Statut :** ⏳ Planned

**Objectif fonctionnel :** Assurer la qualité du code et couvrir toutes les fonctionnalités par des tests automatisés.

**Objectif technique :** Compléter les tests backend (Jest + Supertest), frontend (Vitest + React Testing Library), Phaser (scènes), et E2E (Playwright). Intégrer la CI/CD GitHub Actions.

**Couches Clean Architecture concernées :**
- **Domain :** Tests des entités et règles métier (`backend/tests/domain/`)
- **Application :** Tests des use cases (`backend/tests/application/`)
- **Infrastructure/Adapters :** Tests d'API contre base de test (`backend/tests/integration/`)
- **Interfaces/UI :** Tests composants React (`frontend/tests/components/`), tests scènes Phaser (`frontend/tests/phaser/`), tests E2E flux complets (`tests/e2e/`)

**Livrables Backend :** Tests unitaires + intégration, couverture >80%  
**Livrables Frontend :** Tests composants, tests Phaser, couverture >80%, E2E Playwright

**Fichiers à produire :**
- `backend/tests/domain/entities/*.spec.ts`
- `backend/tests/application/use-cases/*/*.spec.ts`
- `backend/tests/integration/`
- `frontend/tests/components/*.test.tsx`
- `frontend/tests/phaser/*.test.ts`
- `tests/e2e/*.e2e.ts`
- `.github/workflows/ci.yml` (CI/CD)

**Definition of Done :**
- [ ] >80% couverture sur backend domain/application
- [ ] >80% couverture sur frontend components
- [ ] Tous les tests E2E passent
- [ ] La CI passe sur chaque push sur `develop` et `main`
- [ ] Rapport de couverture généré

**Fichiers à consulter à l'entrée de M6 :** `docs/testing-strategy.md`  
**Fichiers à consulter à la sortie de M6 (pour entrer en M7) :** `docker-compose.yml`, `README.md`

---

### M7 – Docker, Report and Final Delivery

**Statut :** ⏳ Planned (partiellement préparé)

**Objectif fonctionnel :** Livrer le projet finalisé, fonctionnel dans Docker, avec rapport final et validation mutuelle des deux développeurs.

**Objectif technique :** Valider `docker compose up`, rédiger le rapport final, merger `develop → main` avec tag `v1.0.0`, obtenir les signatures des deux développeurs.

**Couches Clean Architecture concernées :** Toutes (validation end-to-end de la pile complète)

**Livrables Backend :** Backend Dockerisé, migrations appliquées dans le conteneur  
**Livrables Frontend :** Frontend Dockerisé, build Next.js

**Fichiers produits :**
- `docker-compose.yml` (déjà créé)
- `backend/Dockerfile`, `frontend/Dockerfile` (déjà créés)
- `.env.example` (déjà créé)
- `README.md` (déjà créé, installation + exécution + tests)
- `rapport/rapport-final.md` (à compléter)
- Tag Git `v1.0.0` sur `main`

**Definition of Done :**
- [ ] `docker compose up` démarre la pile complète avec succès
- [ ] Tous les services communiquent via les variables d'environnement
- [ ] `README.md` permet à un nouveau développeur de cloner et lancer l'application
- [ ] `rapport/` contient le rapport final livré
- [ ] Branche `main` stable avec tag (ex: `v1.0.0`)
- [ ] Les deux développeurs signent M7

**Fichiers à consulter à l'entrée de M7 :** `docker-compose.yml`, `README.md`  
**Fichiers à consulter à la sortie de M7 :** Aucun (projet livré)

---

## 5. Transitions entre milestones – Directives et prompts

Chaque transition de milestone doit s'appuyer sur des fichiers de spécification précis. Voici la matrice de consultation :

| Transition | Fichiers à consulter | Directives / Prompts |
|------------|---------------------|----------------------|
| **M0 → M1** | `docs/architecture.md`, `docs/domain-model.md`, `docs/api-contracts.md` | Valider l'architecture et le modèle de domaine avec le binôme avant de coder. Signature mutuelle requise. |
| **M1 → M2** | `docs/api-contracts.md`, `shared/dtos.ts`, `backend/src/domain/` | Relire les contrats API avant chaque implémentation de use case. Le backend lead (Dev 1) implémente, Dev 2 révise les contrats partagés. |
| **M2 → M3** | `docs/api-contracts.md`, `shared/dtos.ts`, `frontend/lib/api.ts` | Le frontend lead (Dev 2) consomme l'API existante. Aucune logique métier dans le frontend. Import depuis `shared/` uniquement. |
| **M3 → M4** | `docs/api-contracts.md`, `frontend/lib/websocket.ts`, `backend/src/application/use-cases/game/` | Mettre en place le WebSocket Gateway côté backend, puis connecter le client frontend. Canaux : `game:tick`, `game:event`, `game:action`, `game:state`. |
| **M4 → M5** | `docs/api-contracts.md`, `backend/src/application/use-cases/game/scoring.use-case.ts` | Définir les règles de scoring et d'équilibrage avec le Game Balancer. Implémenter le use case Scoring. |
| **M5 → M6** | `docs/testing-strategy.md` | Lancer la campagne de tests complète. Vérifier la couverture >80% sur domain/application backend et frontend components. |
| **M6 → M7** | `docker-compose.yml`, `README.md` | Valider `docker compose up`, rédiger le rapport final, merger `develop → main`, taguer `v1.0.0`. |

**Prompt-type à exécuter à chaque entrée de milestone :**
> "Je démarre le milestone M[X]. Je relis le fichier `docs/[pertinent].md` et les fichiers `shared/` associés. Je confirme avec mon binôme les responsabilités (lead / réviseur) avant d'écrire du code."

---

## 6. Règles et contraintes du projet

1. **Un seul dépôt.** Jamais de second dépôt GitHub.
2. **Une seule base de données.** Jamais de base de données indépendante.
3. **Shared domain model.** Importer depuis `shared/`, ne jamais redéfinir localement.
4. **Shared API contracts.** Toute modification d'API requiert l'accord des deux développeurs et une PR.
5. **Clean Architecture.** La logique métier reste dans `backend/src/domain` et `backend/src/application`, indépendante de React et Phaser.
6. **Aucune opération Git destructive** sans approbation humaine.
7. **Pas de secrets commités.** `.env` est dans `.gitignore` et ne doit jamais être poussé.

---

## 7. Annexe – Gestion des milestones sur GitHub

Les milestones, issues et branches se gèrent **directement sur GitHub** (onglet *Milestones* du dépôt), et non dans un fichier ou un script.

- Au plus **2 milestones ouverts** et au plus **2 issues en cours** à la fois (une par binôme).
- Un milestone et ses issues sont créés au moment où le travail commence, jamais à l'avance.
- Procédure : skills `create-milestone`, `finish-task` et `close-milestone` dans `.assistant/skills/` (voir `.assistant/README.md`).

---

**Document maintenu par :** Chef de projet technique  
**Dernière mise à jour :** À compléter à chaque changement de statut de milestone
