# M2 – Backend and Hotel Operations

> **Document historique** : plan d'origine du jalon, statut et cases non mis à jour. État au 28/12/2026 : [`roadmap.md`](../../roadmap.md), §2.

**Version:** 1.1  
**Status:** In Progress — reopened 2026-12-10

> Le jalon a été fermé puis rouvert le 2026-12-10 : quatre critères annoncés
> comme terminés ne l'étaient pas. Ils sont tracés par des issues GitHub
> (#7 à #10) et le suivi se fait sur le milestone `M2` du dépôt.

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
- [ ] Tests unitaires backend (>80 % de couverture) — 22 suites / 59 tests passent, mais aucun seuil n'est imposé par `backend/jest.config.js` : voir #8
- [x] Migrations Prisma appliquées — `001_init/migration.sql` ne contenait que des commentaires jusqu'au 2026-12-10 ; le script réel (13 tables, 18 clés étrangères) a été généré ce jour-là

## Critères d'acceptation
- [ ] Tous les endpoints API de `docs/api-contracts.md` implémentés — le document est encore au statut *Draft* et n'a jamais été comparé aux contrôleurs : voir #10
- [x] Les transitions d'état des chambres appliquées par le domain
- [x] Le cycle de vie des réservations appliqué par le domain
- [x] Les transactions financières utilisent des centimes entiers
- [ ] La suite de tests backend passe (>80 % de couverture sur domain/application) — la suite passe, le seuil de couverture reste à ajouter : voir #7 et #8
- [x] L'API retourne le format d'erreur standard

## Tests
- backend/tests/domain/ – règles métier des entités
- backend/tests/application/ – tests des use cases
- backend/tests/integration/ – tests d'API contre la base de test — **dossier inexistant**, voir #7

## Statut
**In Progress** — le code est écrit et la suite unitaire passe (22 suites / 59 tests),
mais le backend ne compilait pas avant le 2026-12-10 : 106 erreurs TypeScript, un
schéma Prisma invalide et une migration vide. Aucun run de CI n'allait jusqu'aux
tests, donc aucune de ces affirmations n'avait jamais été vérifiée.

## Preuves de validation
- PR #14 (branche `chore/agent-repo-sync`) : `tsc --noEmit` à 0 erreur, `jest` 22 suites / 59 tests, CI verte
- backend/prisma/schema.prisma (schéma Prisma valide : `prisma validate` et `prisma generate` passent)
- backend/prisma/migrations/001_init/migration.sql (13 tables, 18 clés étrangères)
- Rapport de couverture de tests — **pas encore produit** (voir #8)

## Points reportés
- `AuthGuard` : les 18 décorateurs `@UseGuards(AuthGuard)` ont été retirés le 2026-12-10 parce qu'aucun guard, aucune `JwtStrategy` et aucun module passport n'existent. L'authentification est à implémenter (M4).
