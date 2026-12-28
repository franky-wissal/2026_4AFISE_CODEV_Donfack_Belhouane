# HOTEL EMPIRE — Smart Hospitality Manager

[![CI](https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane/actions/workflows/ci.yml?query=branch%3Amain)
[![Docker](https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane/actions/workflows/docker.yml/badge.svg?branch=main)](https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane/actions/workflows/docker.yml?query=branch%3Amain)
[![Release](https://img.shields.io/github/v/release/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane)](https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane/releases)

**Serious game de gestion hôtelière en 2D vue de dessus** (pixel art), développé en binôme pour le module **CODEV (4AFISE)**.
Stack : **Next.js 14 · React 18 · Phaser 3 · Tailwind CSS** côté client, **NestJS 10 · Prisma 5 · PostgreSQL 15** côté serveur, types et règles partagés dans `shared/`.

- 📄 **Rapport final (PDF, 3 pages)** : [`rapport/rapport-final.pdf`](rapport/rapport-final.pdf) — règles du jeu, contrôles, modélisation du domaine, système de score et co-développement IA.
- 🎥 **Vidéo de démonstration** : [https://drive.google.com/file/d/1ToTGQNDDNgyBhqrlxiPFCyD2oH4BvIGB/view](https://drive.google.com/file/d/1ToTGQNDDNgyBhqrlxiPFCyD2oH4BvIGB/view)
- 📘 **Documentation technique** : [architecture](docs/architecture.md) · [modèle de domaine](docs/domain-model.md) · [contrat d'API](docs/api-contracts.md)

---

## 1. Présentation du jeu

Vous incarnez la **directrice d'un hôtel** en vue de dessus. Votre objectif : faire grandir l'établissement en équilibrant **trésorerie**, **satisfaction des clients** et **réputation** (étoiles), sans jamais sombrer dans la faillite.

Deux façons de jouer sont proposées sur l'écran titre :

- **Partie en ligne (avec compte)** : créez un compte ou connectez-vous. Chaque action est envoyée au backend, **rejouée et validée par le serveur** (le navigateur ne décide ni du score ni de l'argent), puis enregistrée dans **PostgreSQL**. La partie se reprend sur un autre appareil et se synchronise en temps réel via **Socket.IO**.
- **Mode démo local (sans compte)** : jouable **sans backend**, directement dans le navigateur avec le même moteur de règles. La sauvegarde reste dans le navigateur.

### Une journée dans l'hôtel (07:00 → 23:00)

| Moment | Activités de la directrice |
|---|---|
| **Matin (07:00–10:30)** | Départs et encaissements au comptoir, remise en état des chambres libérées. |
| **Journée (08:30–19:30)** | Accueil des arrivées (fenêtre d'affluence), vérification d'une chambre propre adaptée, remise de la clé, accompagnement des clients. |
| **Séjour & services** | Réponse aux demandes en chambre (serviettes, oreiller, eau, réparation, repas…), gestion des plaintes, ménage par gestes chronométrés puis inspection avant remise en vente. |
| **Gestion (au bureau)** | Recrutement et affectation du personnel, repos/fatigue, commandes de fournitures, travaux (chambres Standard/Supérieure/Suite, restaurant, 1er étage, décoration), suivi des finances au **terminal de gestion**. |
| **Soir (restaurant)** | Une fois le restaurant construit (niveau 3) : cuisinez au fourneau, prenez les plats au passe et servez les tables. |
| **23:00** | Clôture de la journée : bilan (revenus, charges, salaires, réputation), progression puis sauvegarde. |

### Progression, score et défaite

- **Score et niveaux** : les actions réussies rapportent des points (check-in, ménage, inspection parfaite, demandes traitées à temps, plaintes résolues…) ; les échecs en retirent (client non servi, réservation annulée…). Une tâche déléguée à un employé rapporte **50 %** des points. Paliers de niveaux : **0 / 1 500 / 4 000 / 8 000 / 14 000**.
- **Étoiles (évaluation)** : note quotidienne calculée sur la satisfaction (50 %), la propreté (30 %) et le service (20 %), lissée sur 3 jours (variation maximale de ±0,5 étoile/jour). Plus l'hôtel est bien noté, plus la demande de réservations augmente.
- **Faillite** : la partie est perdue si la trésorerie reste **négative 2 jours consécutifs**.
- Les valeurs complètes sont dans `shared/sim/rules.ts` et dans le **carnet des règles** en jeu (menu pause ou tableau d'affichage du hall).

---

## 2. Aperçu du jeu

### Écrans et interfaces

| Écran titre | Début de partie au rez-de-chaussée |
|---|---|
| ![Écran titre](docs/images/readme-title.png) | ![Le jeu en cours](docs/images/readme-gameplay.png) |
| **Terminal de gestion** (travaux, achats, finances…) | **Planning du personnel** (recrutement, affectation…) |
| ![Terminal de gestion](docs/images/readme-terminal.png) | ![Planning du personnel](docs/images/readme-staff.png) |

### Zones de l'hôtel (une fois les extensions construites)

| Rez-de-chaussée (réception, salon, chambres, personnel) | Restaurant et cuisine | 1er étage (chambres et suites) |
|---|---|---|
| ![Rez-de-chaussée](docs/images/map-ground.png) | ![Restaurant](docs/images/map-restaurant.png) | ![1er étage](docs/images/map-floor1.png) |

---

## 3. Démarrage rapide

### Prérequis

- **Avec Docker (recommandé pour le jeu en ligne complet)** : Docker Desktop (ou Docker Engine + Compose v2).
- **Sans Docker (pour tester le jeu immédiatement en mode démo)** : Node.js 20+ (Node 22 LTS recommandé) et npm.

### Option A — Stack complète avec Docker Compose (jeu en ligne + base de données)

```bash
git clone https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane.git
cd 2026_4AFISE_CODEV_Donfack_Belhouane
cp .env.example .env
docker compose up --build
```

*(Sous Windows PowerShell, `cp .env.example .env` fonctionne aussi.)*

Les migrations Prisma (`prisma migrate deploy`) s'appliquent automatiquement au démarrage du backend.

| Service | Adresse |
|---|---|
| **Jeu (frontend)** | http://localhost:3000 |
| **API REST (backend)** | http://localhost:3001/api |
| **Documentation Swagger** | http://localhost:3001/api/docs |
| pgAdmin *(optionnel)* | http://localhost:5050 — lancer avec `docker compose --profile tools up -d pgadmin` |

### Option B — Tester le jeu tout de suite, sans backend (mode démo)

```bash
cd frontend
npm ci
npm run dev
```

Ouvrez http://localhost:3000 puis lancez une partie en **mode démo** : le jeu fonctionne immédiatement en local, sans base de données ni serveur. Pour jouer **en ligne** ensuite, démarrez le backend et cliquez sur « Se connecter pour jouer en ligne ».

### Option C — Développement local (backend et frontend hors conteneurs applicatifs)

Prérequis : Docker pour PostgreSQL (ou une instance PostgreSQL 15 locale).

```bash
# 1. Base PostgreSQL 15
docker compose up -d db

# 2. Backend (terminal 1)
cp .env.example backend/.env
cd backend
npm ci
npx prisma migrate deploy
npm run start:dev

# 3. Frontend (terminal 2, depuis la racine du dépôt)
cd frontend
npm ci
npm run dev
```

- Backend : http://localhost:3001/api · Swagger : http://localhost:3001/api/docs · Frontend : http://localhost:3000
- Détails complémentaires : [`backend/README.md`](backend/README.md) et [`frontend/README.md`](frontend/README.md).

---

## 4. Contrôles et interactions

| Touche / entrée | Action |
|---|---|
| `ZQSD` / `WASD` / flèches | Déplacer la directrice dans l'hôtel |
| `E` | Interagir avec l'élément à portée / valider / continuer un dialogue |
| `T` | Changer la vitesse du temps (×1, ×2, ×4) |
| `Échap` | Mettre en pause / fermer un panneau ou un dialogue |
| Souris (clic) | Naviguer dans les panneaux (onglets, boutons, choix de listes) |

**Points d'interaction principaux :**
- **Réception** : comptoir (accueil, clés, encaissements), registre (réservations), porte-clés.
- **Chambres** : escorte du client, tâches de ménage chronométrées (lit, sanitaires, surfaces, poubelles…), inspection, demandes en chambre.
- **Bureau de la directrice** : **ordinateur / terminal de gestion** (onglets Finances, Travaux et achats, Chambres, Fournitures, Serveur) et **planning du personnel**.
- **Hall / salon** : livre d'or (avis des clients), tableau d'affichage (carnet des règles), propreté des communs.
- **Restaurant** *(après construction)* : fourneau, passe, tables.

---

## 5. Architecture et stack technique

Le projet suit une **Clean Architecture** stricte et un principe clé : **une seule source de règles de simulation** (`shared/sim/`), partagée entre le client et le serveur.

```text
Navigateur (Next.js + React + Phaser 3)
  │  • Exécute le moteur local shared/sim/ pour une 2D fluide (60 fps)
  │  • Met chaque action du joueur dans une file
  │  • Envoie le lot d'actions toutes les 2 s (POST /api/game-saves/:id/commands)
  ▼
Backend NestJS (Clean Architecture : domain → application → infrastructure → presentation)
  │  • Rejoue les actions sur SON état avec le même moteur shared/sim/
  │  • Vérifie l'empreinte de l'état (409 + resynchronisation en cas d'écart)
  │  • N'accepte ni montant, ni score, ni état calculé par le navigateur
  ▼
PostgreSQL 15 (Prisma)  ◄──  Socket.IO : notification temps réel des autres appareils du joueur
```

En cas de **coupure réseau**, la partie continue localement ; les actions en attente sont renvoyées au retour du serveur et chaque lot n'est appliqué qu'une seule fois. Les mots de passe sont hachés (bcrypt) et les routes d'écriture protégées par jetons **JWT**.

| Couche | Technologies | Emplacement |
|---|---|---|
| **Frontend / Jeu 2D** | Next.js 14 (App Router), React 18, Phaser 3, Tailwind CSS, Vitest, Playwright | `frontend/` |
| **Backend API** | NestJS 10, Prisma 5, PostgreSQL 15, Socket.IO, JWT, Swagger, Jest | `backend/` |
| **Code partagé** | Types, enums, DTO, validation (`zod`) et moteur de règles déterministe `shared/sim/` | `shared/` |
| **Déploiement / CI** | Docker, Docker Compose, GitHub Actions | `docker-compose.yml`, `.github/workflows/` |

### Structure du dépôt

| Dossier / fichier | Rôle |
|---|---|
| `backend/` | API REST et WebSocket NestJS, domaine et cas d'usage, repositories Prisma, tests Jest ([README](backend/README.md)) |
| `frontend/` | Jeu 2D Phaser, interface React, client API/WebSocket, tests Vitest et Playwright ([README](frontend/README.md)) |
| `shared/` | Types communs et **moteur de simulation du jeu** (`shared/sim/`) utilisé par le client et le serveur |
| `docs/` | Documentation d'architecture, domaine, API, workflow, tests, IA et captures d'écran |
| `rapport/` | **Rapport final de rendu** (PDF + source Markdown) — [`rapport/README.md`](rapport/README.md) |
| `.assistant/` | Skills et agents IA du projet (utilisés avec OpenCode) — [`.assistant/README.md`](.assistant/README.md) |
| `.github/` | Workflows CI, templates de PR et d'issues — voir [détail](docs/github-ci-and-templates.md) |
| `milestones/` | Historique documentaire des jalons M0–M7 (le suivi à jour est sur les [Milestones GitHub](https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane/milestones)) |
| `tests/` | Ébauches de tests E2E multi-services — voir [`tests/README.md`](tests/README.md) |
| `docker-compose.yml`, `.env.example` | Services Docker et variables d'environnement (aucun secret committé) |
| `LICENSE.md` | Mention scolaire et crédits |

---

## 6. Tests et intégration continue

La CI GitHub Actions (badges en haut de page) vérifie automatiquement sur chaque PR vers `main` et `develop` :

- **Backend** : `tsc --noEmit`, génération du client Prisma, application des migrations sur PostgreSQL de service, exécution de la suite **Jest**.
- **Frontend** : exécution de la suite **Vitest**, build de production Next.js (`npm run build`, typecheck inclus).
- **Docker** : build des images Docker backend et frontend (`ci.yml` et `docker.yml`).

Pour rejouer les vérifications principales en local :

```bash
cd backend  && npx tsc --noEmit && npm test
cd frontend && npm test -- --run && npm run build
```

Stratégie détaillée : [`docs/testing-strategy.md`](docs/testing-strategy.md) · Résultats mesurés et limites : [`rapport/rapport-final.md`](rapport/rapport-final.md) §6.

---

## 7. Documentation

| Sujet | Document |
|---|---|
| **Rapport final (à rendre)** | [`rapport/rapport-final.pdf`](rapport/rapport-final.pdf) |
| Architecture générale et Clean Architecture | [`docs/architecture.md`](docs/architecture.md) |
| Modèle de domaine (entités et règles métier) | [`docs/domain-model.md`](docs/domain-model.md) |
| Contrat d'API REST | [`docs/api-contracts.md`](docs/api-contracts.md) |
| Workflow Git et gestion des branches / PR | [`docs/git-workflow.md`](docs/git-workflow.md) |
| Stratégie de test | [`docs/testing-strategy.md`](docs/testing-strategy.md) |
| Répartition des responsabilités | [`docs/team-responsibilities.md`](docs/team-responsibilities.md) |
| Co-développement humain–IA (traçabilité) | [`docs/ai-collaboration.md`](docs/ai-collaboration.md) |
| Configuration GitHub, CI et templates | [`docs/github-ci-and-templates.md`](docs/github-ci-and-templates.md) |
| Suivi des points d'intégration frontend | [`frontend/docs/integration-issues.md`](frontend/docs/integration-issues.md) |

## 8. Organisation du travail et collaboration IA

- **Branches** : `main` est protégée (PR obligatoire, CI verte, force-push interdit) ; `develop` est la branche d'intégration ; chaque tâche part d'une branche `feature/...` ou `fix/...` et passe par une PR. Détails dans [`docs/git-workflow.md`](docs/git-workflow.md) et [`AGENTS.md`](AGENTS.md).
- **Co-développement IA** : assisté par **OpenCode**, sous pilotage et revue humains. Les procédures réutilisables (*skills*) et les rôles (*agents*) du projet sont centralisés dans `.assistant/` et documentés dans [`docs/ai-collaboration.md`](docs/ai-collaboration.md).

---

## 9. Équipe, licence et crédits

- **Donfack** — Développeur 1 : backend (NestJS, Prisma/PostgreSQL, API, CI)
- **Belhouane** — Développeur 2 : frontend et jeu (Next.js, Phaser 3, simulation, interface)

Projet académique publié sous **mention scolaire** — voir [`LICENSE.md`](LICENSE.md).

**Crédits :** pixel art original généré par code dans `frontend/phaser/art/` (aucune ressource graphique tierce) ; polices _Pixelify Sans_ et _Press Start 2P_ (SIL Open Font License 1.1, via `next/font/google`).
