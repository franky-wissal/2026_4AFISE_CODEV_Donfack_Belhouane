# Frontend – HOTEL EMPIRE

Frontend 2D top-down pour le jeu de gestion hôtelière. Construit avec **Next.js (App Router)**, **React**, **Phaser 3** et **Tailwind CSS**.

## Stack

| Couche | Technologie |
|--------|-------------|
| Framework | Next.js (App Router) |
| UI | React + Tailwind CSS |
| Rendu 2D | Phaser 3 |
| Langage | TypeScript |
| Tests | Vitest + React Testing Library |
| E2E | Playwright |

## Structure

```
frontend/
  app/                 Next.js App Router
    layout.tsx         Layout racine
    page.tsx           Page d'accueil
    api/               API routes (proxy vers backend si nécessaire)
  components/          Composants React réutilisables
    dashboard/         Tableaux de bord (occupancy, revenue, satisfaction, réputation)
    forms/             Formulaires (créer chambre, réservation, employé, …)
    modals/            Modales (confirmation, notifications, …)
    layout/            Navbar, sidebar, footer
  phaser/              Scènes et objets Phaser 3
    scenes/
      BootScene.ts     Chargement des assets
      MenuScene.ts     Écran d'accueil, sélection d'hôtel
      HotelMapScene.ts Rendu 2D top-down (réception, chambres, restaurant, housekeeping, maintenance, staff)
      DashboardScene.ts Tableau de bord Phaser
    objects/           Objets de jeu (Room, Guest, Employee, …)
    assets/            Images, sons, sprites (à ajouter)
  lib/                 Client API typé, utilitaires
    api.ts             Client REST vers /api
    websocket.ts       Client WebSocket (NestJS Gateway)
    shared.ts          Re-export des types depuis ../shared/
  shared/              Re-export des types partagés
    index.ts           Re-export de ../shared/*
  tests/               Tests unitaires
    components/        Tests React
    phaser/            Tests scènes Phaser
    lib/               Tests client API
  package.json
  next.config.js
  tailwind.config.ts
  tsconfig.json
```

## Règles

- **Aucune logique métier dans le frontend** — toute la logique déléguée à l'API backend
- **Importer les types depuis `shared/`** — ne jamais redefinir localement
- **Communication REST** sous `/api` + **WebSocket** pour la boucle de jeu temps réel
- **Phaser est une vue** — pas une couche métier

## Commandes

```powershell
cd frontend
npm install
npm run dev          # http://localhost:3000
npm run test         # Vitest
npm run test:e2e     # Playwright
npm run build        # Build de production
npm run start        # Serveur de production
```

## Variables d'environnement

Copier `.env.example` → `.env.local` :

```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```