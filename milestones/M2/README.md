# M2 – Backend and Hotel Operations

**Version:** 1.0  
**Status:** Completed

## Objectifs
- Implémenter le backend domain layer (entités, value objects, règles métier, interfaces de repositories)
- Implémenter le backend application layer (use cases pour réservations, check-in/check-out, employés, finances)
- Implémenter le backend infrastructure layer (repositories Prisma, PostgreSQL)
- Implémenter le backend presentation layer (contrôleurs NestJS selon les contrats API)
- Implémenter les opérations hôtelières : chambres, réservations, employés, tâches, services, plaintes, transactions financières

## Tâches (Développeur 1 lead, Développeur 2 révise les contrats partagés)
- [x] backend/src/domain/ entités et value objects
- [x] backend/src/domain/ interfaces de repositories
- [x] backend/src/application/ use cases (book, cancel, check-in, check-out, assign task, complete task, record transaction, daily close)
- [x] backend/src/infrastructure/ repositories Prisma + mappers
- [x] backend/src/presentation/ contrôleurs NestJS (tous les endpoints /api)
- [x] Tests unitaires backend (domain + use cases, >80% couverture)
- [x] Migrations Prisma appliquées

## Critères d'acceptation
- [x] Tous les endpoints API de docs/api-contracts.md implémentés
- [x] Les transitions d'état des chambres appliquées par le domain
- [x] Le cycle de vie des réservations appliqué par le domain
- [x] Les transactions financières utilisent des centimes entiers
- [x] La suite de tests backend passe (>80% couverture sur domain/application)
- [x] L'API retourne le format d'erreur standard

## Tests
- backend/tests/domain/ – règles métier des entités
- backend/tests/application/ – tests des use cases
- backend/tests/integration/ – tests d'API contre la base de test

## Statut
**Completed** – backend NestJS implémenté et poussé sur `main`

## Preuves de validation
- PR mergée dans develop puis main
- backend/prisma/schema.prisma (schéma Prisma créé, conforme au modèle de domaine)
- backend/prisma/migrations/001_init/migration.sql (migration initiale créée)
- Rapport de couverture de tests
- Vérification manuelle des endpoints API