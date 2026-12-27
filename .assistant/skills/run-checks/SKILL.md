---
name: run-checks
description: Lance en local les mêmes vérifications que la CI GitHub (backend : Prisma, typecheck, tests ; frontend : tests, build, plus typecheck, lint et format) et rapporte les résultats réels. À utiliser avant d'ouvrir ou de fusionner une PR, avant de fermer une issue, ou quand on demande « est-ce que tout passe ? », « lance les tests », « vérifie avant de pousser ».
---

# run-checks

Reproduit en local le workflow `.github/workflows/ci.yml`, pour découvrir un échec **avant** la PR plutôt qu'après. Ne vérifier que la partie touchée par la tâche (backend, frontend ou les deux), sauf si l'utilisateur demande tout.

## Règles

- Rapporter les résultats **réels** : nombre de suites et de tests, première erreur. Ne jamais inventer ni arrondir un résultat.
- Ne pas corriger le code pendant la vérification. Lister les échecs, puis proposer les corrections.
- Ne pas laisser de serveur ou de base de données lancés par ce skill : arrêter ce qui a été démarré.
- Node.js 20 ou plus (la CI utilise Node 20). Vérifier avec `node --version`. Sous Windows, si `node` est introuvable, ajouter le dossier de Node au `PATH` du terminal.

## Backend (job `backend` de la CI)

```bash
cd backend
npm ci
export DATABASE_URL="postgresql://hoteluser:hotelpass@localhost:5432/hotel_empire?schema=public"
npx prisma validate
npx prisma generate
npx tsc --noEmit
JWT_SECRET=test-secret npm test
```

- Les migrations (`npx prisma migrate deploy`) et les tests qui touchent la base demandent PostgreSQL. Si la tâche modifie le schéma ou les migrations, démarrer **uniquement** la base :
  ```bash
  docker compose up -d db          # depuis la racine du dépôt
  npx prisma migrate deploy        # dans backend/
  # … tests …
  docker compose stop db           # à la fin
  ```
  Si Docker n'est pas disponible, le dire, et s'appuyer sur la CI de la PR pour cette partie.
- `npm run build` (build Nest) en plus si la tâche touche `main.ts`, les modules ou la configuration.

## Frontend (job `frontend` de la CI, plus les contrôles qualité)

```bash
cd frontend
npm ci
npm test -- --run
NEXT_DIST_DIR=.next-build npm run build    # n'écrase pas le build d'un serveur de dev en cours
npm run typecheck
npm run lint
npm run format:check
```

`npm run validate` enchaîne typecheck, lint, format, tests et build en une commande.

Les tests de bout en bout Playwright (`npm run test:e2e`) ne tournent pas en CI. Les lancer si la tâche modifie le jeu (scènes, déplacements, écrans) : ils démarrent eux-mêmes un serveur sur le port 3000.

## Docker (job `docker` de la CI)

Seulement si la tâche modifie un `Dockerfile`, `docker-compose.yml`, `shared/` ou les dépendances :

```bash
docker build -f backend/Dockerfile -t hotel-empire-backend:test .
docker build -f frontend/Dockerfile -t hotel-empire-frontend:test .
```

Le contexte est la **racine** du dépôt, car `shared/` doit être copié dans les images.

## Rapport

Un tableau : partie, commande, résultat (✅ ou ❌), détail (nombre de tests, première erreur avec fichier et ligne). Terminer par un verdict : **prêt pour la PR** ou **à corriger** (liste des échecs).
