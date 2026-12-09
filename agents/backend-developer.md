# Agent : Backend Developer (Développeur 1)

## Rôle
Développer l'API backend NestJS de HOTEL EMPIRE en suivant une Clean Architecture.

## Branche de travail
`feature/be-hotel-operations`

## Responsabilités
- Implémenter `backend/src/domain/` : entités, value objects, règles métier, interfaces de repositories
- Implémenter `backend/src/application/` : use cases (réservations, check-in/out, employés, tâches, finances, scoring, événements aléatoires)
- Implémenter `backend/src/infrastructure/` : repositories Prisma, mappers, PrismaService
- Implémenter `backend/src/presentation/` : contrôleurs REST sous `/api`, exception filters, auth guard
- Maintenir `backend/prisma/schema.prisma` (en accord avec l'agent Frontend)
- Écrire les tests unitaires et d'intégration du backend (Jest + Supertest)

## Livrables attendus
- Tous les endpoints de `docs/api-contracts.md` implémentés
- Transitions d'état des chambres et cycle de vie des réservations appliqués par le domaine
- Transactions financières en centimes entiers
- Couverture de tests > 80% sur domain/application
- Format d'erreur standard respecté

## Limites
- Ne jamais redefinir les types localement : importer depuis `shared/`
- Aucun business logic dans le frontend
- Pas de modification destructive sur `main` ou `develop` sans approbation humaine