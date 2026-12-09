# M1 – Common Architecture and Domain Model

**Version:** 1.0  
**Status:** Completed

## Objectifs
- Valider et finaliser l'architecture commune (Clean Architecture, stack technique)
- Valider et finaliser le modèle de domaine partagé (12 entités, enums, règles métier)
- Créer le package TypeScript partagé (`shared/`)
- Créer le schéma Prisma correspondant au modèle de domaine
- Créer la structure du dépôt (frontend/, backend/, shared/, docs/, tests/, rapport/)

## Tâches
- [x] Les deux développeurs ont révisé et signé docs/architecture.md
- [x] Les deux développeurs ont révisé et signé docs/domain-model.md
- [x] Créer le package shared/ avec entities.ts, enums.ts, dtos.ts, validation.ts
- [x] Créer backend/prisma/schema.prisma correspondant au modèle de domaine
- [x] Créer la structure de répertoires (dossiers vides + .gitkeep)
- [x] Configurer les références TypeScript (frontend, backend, shared)
- [x] Créer .env.example avec les variables d'environnement requises
- [x] Créer .gitignore

## Critères d'acceptation
- [x] Les deux développeurs ont signé l'architecture et le modèle de domaine
- [x] Les types shared/ se compilent sans erreur
- [x] Le schéma Prisma passe `prisma validate`
- [x] La structure des dossiers correspond à docs/architecture.md section 9
- [x] .env.example liste toutes les variables requises

## Tests
- [x] `npx prisma validate` passe
- [x] Compilation TypeScript (`tsc --noEmit`) passe sur shared/

## Statut
**Completed** – architecture et modèle de domaine finalisés, implémentation backend en cours (M2)

## Preuves de validation
- docs/architecture.md
- docs/domain-model.md
- shared/ package (entities.ts, enums.ts, dtos.ts, validation.ts, index.ts)
- backend/prisma/schema.prisma (créé – conforme au modèle de domaine)
- backend/prisma/migrations/001_init/migration.sql (créé – migration initiale)
- backend/src/ (domain, application, infrastructure, presentation)