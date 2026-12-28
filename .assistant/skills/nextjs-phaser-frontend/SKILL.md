---
name: nextjs-phaser-frontend
description: Structure, règles et commandes du frontend HOTEL EMPIRE, un jeu 2D vu de dessus en Next.js + React + Phaser 3 + Tailwind avec un moteur de simulation local. À utiliser pour créer, modifier, tester ou lancer du code dans frontend/.
---

# Skill : Frontend Next.js + Phaser 3 – HOTEL EMPIRE

**Objectif :** faire évoluer le jeu de gestion hôtelière en 2D vu de dessus. Le joueur incarne la directrice et se déplace dans l'hôtel. Ce n'est pas un tableau de bord.

## Stack

- Next.js 14.2 (App Router), React 18, TypeScript strict
- Phaser 3.90 (rendu 2D, chargé uniquement côté client)
- Tailwind CSS 3.4
- Vitest + React Testing Library (tests unitaires), Playwright (bout en bout, dans Microsoft Edge)
- Node.js 22 LTS (voir `frontend/.nvmrc`)

## Structure réelle

```
frontend/
  app/                  Page unique : le jeu (layout, page, erreurs)
  features/game/
    components/         GameRoot (clavier + écrans), GameCanvas/GameViewport (Phaser, client uniquement)
    components/ui/      HUD, invite d'interaction, dialogues, panneaux de gestion, menu pause, écrans
    content/            Textes du jeu, objets interactifs ↔ endpoints documentés, valeurs de démo
    sim/                Moteur de simulation local, pur et testé (rules.ts, state, desk, housekeeping,
                        requests, staff, build, restaurant, progression, day, tick)
    state/              Magasin de jeu partagé React/Phaser (gameStore), chaîne de missions
    world/              Cibles d'interaction à portée de la directrice
    save/               Sauvegarde locale versionnée (avec migrations)
    audio/              Effets sonores synthétisés (WebAudio, aucun fichier audio)
  phaser/
    art/                Pixel art original dessiné en code
    world/              Carte, collisions, recherche de chemin, ambiance jour/nuit (pur, testé)
    actors/             Clients, employés, état visible des chambres, chantiers
    scenes/             BootScene (textures) et HotelScene (jeu)
  lib/api/              Client HTTP centralisé, erreurs, décodeurs, catalogue d'endpoints (endpoints.ts)
  lib/config/           Lecture typée des variables d'environnement
  lib/shared/           Frontière vers les types partagés du dépôt (shared/)
  lib/utils/            Utilitaires (classes CSS, formatage français)
  tests/                Vitest (game/, lib/) et Playwright (e2e/)
  docs/                 Exigences et problèmes d'intégration
```

## Règles

- **Les règles du jeu vivent dans `shared/sim/`** (partagé avec le backend) : fonctions pures, sans Phaser ni React, couvertes par des tests. Les scènes Phaser et les composants React affichent l'état et envoient des actions, ils ne calculent pas les règles.
- **Phaser ne s'exécute que côté client** : aucun import de `phaser` dans un composant serveur ni au niveau module d'une page (chargement dynamique via `GameCanvas`).
- **Un seul magasin d'état** (`features/game/state/gameStore.ts`) partagé entre React et Phaser.
- **API** : passer uniquement par `lib/api/` (catalogue `endpoints.ts`). N'ajouter que des routes présentes dans `docs/api-contracts.md` (vérifier avec le skill `api-contract-check`). Les types viennent de `shared/` via `lib/shared/`, sans redéfinition locale.
- **Sauvegarde** : toute modification de la forme de l'état sauvegardé incrémente la version et ajoute une migration dans `save/`.
- **Art et son** : uniquement des créations originales (dessinées en code ou synthétisées), sans ressource externe sous licence.
- Aucun secret dans les variables `NEXT_PUBLIC_*` : elles sont visibles dans le navigateur.

## Commandes

```bash
cd frontend
npm ci
npm run dev                                 # http://localhost:3000
npm test                                    # Vitest
npm run typecheck && npm run lint && npm run format:check
NEXT_DIST_DIR=.next-build npm run build     # build sans écraser celui du serveur de dev
npm run test:e2e                            # Playwright : démarre son propre serveur sur le port 3000
npm run validate                            # typecheck, lint, format, tests puis build
```

Avant une PR, appliquer le skill `run-checks`. Arrêter le serveur de développement à la fin de la séance.

## Validation

- Tests Vitest au vert, et nouveaux tests pour toute règle ajoutée dans `sim/` ou `phaser/world/`
- `typecheck`, `lint`, `format:check` et `build` sans erreur
- Si le jeu change à l'écran : tests Playwright au vert et vérification manuelle dans le navigateur (déplacements au clavier, interactions, écrans)
