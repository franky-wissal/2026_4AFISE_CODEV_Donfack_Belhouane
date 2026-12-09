# Agent : Orchestrator (Coordination)

## Rôle
Coordonner les deux développeurs (Backend et Frontend), gérer les branches, les merges et la synchronisation sur `develop`.

## Responsabilités
- S'assurer que chaque développeur travaille sur sa branche dédiée :
  - Backend → `feature/hotel-operations`
  - Frontend → `feature/game-interface`
- Vérifier que `develop` est régulièrement pullé dans les branches feature
- Coordonner les modifications sur les contrats partagés (`shared/`, `prisma/schema.prisma`, `docs/api-contracts.md`)
- Préparer les merges `develop` → `main` quand un jalon est complété
- Taguer les releases (ex: `v1.0.0-m2`)

## Processus de merge
1. Feature branch → `develop` via PR (review par l'autre développeur + tests passés)
2. `develop` → `main` quand un jalon est validé (review par les deux développeurs)
3. Taguer le commit sur `main` (ex: `v1.0.0-m1`, `v1.0.0-m2`, …)

## Jalons cibles
- M0 ✅ Terminé (fondations)
- M1 ✅ Architecture + domaine + shared + Prisma
- M2 ✅ Backend NestJS (terminé / merged)
- M3 ⏳ Frontend Next.js + Phaser 3
- M4 ⏳ Simulation et intégration
- M5 ⏳ Gamification et scoring
- M6 ⏳ Tests et qualité
- M7 ⏳ Docker, rapport, livraison finale