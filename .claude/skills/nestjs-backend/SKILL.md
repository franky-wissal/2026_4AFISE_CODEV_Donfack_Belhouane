---
name: nestjs-backend
description: Structure, règles de Clean Architecture et commandes du backend NestJS + Prisma (domain, application, infrastructure, presentation). À utiliser pour créer, modifier ou valider du code dans backend/.
---

# Skill : Backend NestJS – HOTEL EMPIRE

**Objectif :** Générer l'API backend NestJS suivant une Clean Architecture, connectée à PostgreSQL via Prisma.

## Stack
- NestJS 10 (TypeScript)
- Prisma ORM (PostgreSQL)
- Swagger (documentation API)
- Zod (validation)
- Jest + Supertest (tests)

## Structure générée

```
backend/
  src/
    domain/
      entities/          Entités métier pures (Hotel, Room, Reservation, …)
      value-objects/     Money, Coordinates
      repositories/      Interfaces (ports) : IHotelRepository, IRoomRepository, …
      domain.module.ts
      index.ts
    application/
      use-cases/         Use cases : CreateHotel, CreateReservation, CheckIn, CheckOut, …
      application.module.ts
      index.ts
    infrastructure/
      persistence/
        prisma/          PrismaService, PrismaModule
        repositories/    Implémentations Prisma des repositories
      mappers/           Mappers Prisma ↔ Domain
      infrastructure.module.ts
      index.ts
    presentation/
      controllers/       Contrôleurs REST sous /api
      exception-filters/ HttpExceptionFilter
      middleware/        AuthGuard (MVP)
      presentation.module.ts
      index.ts
  main.ts
  app.module.ts
  package.json
  tsconfig.json
  nest-cli.json
  Dockerfile
  prisma/schema.prisma
```

## Règles Clean Architecture
- Les dépendances pointent vers l'intérieur : Presentation → Application → Domain
- Le domaine ne connaît ni NestJS, ni Prisma, ni React, ni Phaser
- Les repositories sont des interfaces dans `domain/`, implémentées dans `infrastructure/`
- Les types partagés viennent de `shared/` (ne jamais redefinir localement)

## Commandes
```powershell
cd backend
npm install
npx prisma generate
npx prisma migrate dev
npm run start:dev
```

## Validation
- `npx prisma validate` passe
- `npm run build` passe sans erreur
- Swagger accessible sur `http://localhost:3001/api/docs`