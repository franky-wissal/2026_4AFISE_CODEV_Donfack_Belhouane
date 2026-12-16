---
name: nextjs-phaser-frontend
description: Structure, règles et commandes du frontend Next.js + React + Phaser 3 + Tailwind. À utiliser pour créer, modifier ou lancer du code dans frontend/.
---

# Skill : Frontend Next.js + Phaser 3 – HOTEL EMPIRE

**Objectif :** Générer le frontend 2D top-down du jeu de gestion hôtelière.

## Stack
- Next.js (App Router)
- React
- Phaser 3 (rendu 2D canvas)
- Tailwind CSS (styling)
- TypeScript
- Vitest + React Testing Library (tests)
- Playwright (E2E)

## Structure générée

```
frontend/
  app/                 Next.js App Router (pages, layouts, API routes)
  components/          Composants React réutilisables
  phaser/              Scènes Phaser 3, objets de jeu, entités de simulation
  lib/                 Client API typé, utilitaires, re-export des types shared/
  shared/              Re-export des types depuis ../shared/
  tests/               Tests unitaires Vitest, tests Phaser
  package.json
  next.config.js
  tailwind.config.ts
  tsconfig.json
```

## Règles
- Aucun business logic dans le frontend (déléguer à l'API backend)
- Importer les types depuis `shared/` (ne jamais redefinir)
- Communication REST sous `/api` + WebSocket pour la boucle de jeu temps réel
- Phaser est une vue, pas une couche métier

## Commandes
```powershell
cd frontend
npm install
npm run dev
# http://localhost:3000
```

## Scènes Phaser prévues
- BootScene (chargement des assets)
- MenuScene (écran d'accueil, sélection d'hôtel)
- HotelMapScene (rendu 2D top-down : réception, chambres, restaurant, housekeeping, maintenance, staff)
- DashboardScene (tableaux de bord React superposés : occupancy, revenue, satisfaction, réputation)