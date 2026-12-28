# HOTEL EMPIRE — Backend

API REST de **HOTEL EMPIRE**, en **NestJS 10 + Prisma 5 + PostgreSQL 15**, organisée en Clean Architecture. Toutes les routes sont sous `/api`. Leur contrat est [`docs/api-contracts.md`](../docs/api-contracts.md).

## Démarrage

Depuis la racine du dépôt, démarrer la base puis l'API :

```bash
cp .env.example backend/.env           # une seule fois ; le backend lit backend/.env
docker compose up -d db                # PostgreSQL sur le port 5432

cd backend
npm ci
npx prisma migrate deploy              # applique les migrations de prisma/migrations
npm run start:dev                      # http://localhost:3001/api
```

- Documentation Swagger : http://localhost:3001/api/docs
- Arrêter la base à la fin : `docker compose stop db`

## Variables d'environnement (`backend/.env`)

| Variable | Exemple | Rôle |
|---|---|---|
| `DATABASE_URL` | `postgresql://hoteluser:hotelpass@localhost:5432/hotel_empire?schema=public` | Connexion PostgreSQL utilisée par Prisma |
| `BACKEND_PORT` | `3001` | Port HTTP de l'API (3001 par défaut) |
| `JWT_SECRET` | *(valeur locale)* | Secret des jetons. Ne jamais commiter de vraie valeur. Absent ou égal à la valeur d'exemple : secret aléatoire à chaque démarrage |

## Scripts

| Commande | Rôle |
|---|---|
| `npm run start:dev` | API avec rechargement automatique |
| `npm run build` / `npm run start:prod` | Build puis lancement de la version compilée |
| `npm test` | Tests Jest (fichiers `*.spec.ts`, rangés dans `tests/`) |
| `npm run test:integration` | API réelle sur PostgreSQL (`DATABASE_URL` requis, migrations appliquées ; ignorés sinon) |
| `npm run test:cov` | Tests avec couverture |
| `npx tsc --noEmit` | Vérification TypeScript (comme la CI) |
| `npx prisma migrate dev --name <nom>` | Créer une migration après modification du schéma |
| `npx prisma studio` | Explorer la base dans le navigateur |

## Structure

```
src/
  domain/           Entités, value objects (Money, Coordinates), interfaces des repositories.
                    Aucune dépendance à NestJS, Prisma, React ou Phaser.
  application/      Use cases par sujet : hotel, room, reservation, guest, employee,
                    service, complaint, finance, game, auth, game-save, construction
    ports/          Interfaces des services techniques (jetons, mots de passe, événements)
  infrastructure/   Implémentations Prisma des repositories, mappers Prisma ↔ domaine,
                    gateway Socket.IO, JWT et bcrypt
  presentation/     Contrôleurs REST, filtre d'exceptions (format d'erreur du contrat), middleware d'authentification
  main.ts           Préfixe /api, validation, CORS, Swagger
prisma/
  schema.prisma     Schéma unique de la base (source de vérité)
  migrations/       Migrations versionnées
tests/
  domain/           Tests des entités
  application/      Tests des use cases
  integration/      API complète sur une vraie base PostgreSQL
```

Les dépendances vont toujours vers l'intérieur : `presentation → application → domain`. `infrastructure` implémente les interfaces du domaine.

## Parties en ligne

`POST /game-saves/:id/commands` rejoue les actions du joueur avec le moteur `shared/sim/` (`play-commands.use-case.ts`), compare l'empreinte de l'état, puis écrit l'état et les tables de l'hôtel (`hotel-projection.ts`) dans une seule transaction. L'hôtel d'une partie est en lecture seule pour les autres routes (403).

## Règles

- Les règles métier vivent dans `domain/` et `application/`, jamais dans un contrôleur.
- Les types partagés avec le frontend viennent de `shared/` (racine du dépôt) : pas de redéfinition locale.
- Ajouter ou modifier une route ⇒ mettre à jour `docs/api-contracts.md` avec l'accord des deux binômes. Le skill `api-contract-check` compare le contrat et les contrôleurs.
- Modifier `prisma/schema.prisma` ⇒ créer une migration. Ce fichier est la seule source de vérité du schéma de la base.
- Les montants sont en centimes entiers.

## Vérifications avant une PR

```bash
npx prisma validate && npx tsc --noEmit && npm test
```

La CI rejoue ces étapes avec une vraie base PostgreSQL et applique les migrations. Le skill `run-checks` détaille la procédure locale.
