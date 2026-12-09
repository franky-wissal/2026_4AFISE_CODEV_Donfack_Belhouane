# Skill : Prisma Schema – HOTEL EMPIRE

**Objectif :** Définir et maintenir le schéma de base de données PostgreSQL (source unique de vérité).

## Fichier concerné
`backend/prisma/schema.prisma`

## Modèles inclus
- Hotel
- RoomType
- Room
- Reservation
- Guest
- Employee
- EmployeeTask
- Service
- Complaint
- FinancialTransaction
- HotelDay
- GameSession
- GameState

## Règles
- Un seul schéma pour tout le projet (un seul développeur ne peut pas créer un schéma indépendant)
- Les enums Prisma doivent correspondre à `shared/enums.ts`
- Les migrations sont versionnées dans `prisma/migrations/`
- Toute modification du schéma nécessite l'accord des deux développeurs (PR)

## Commandes
```powershell
cd backend
npx prisma validate
npx prisma migrate dev --name <nom_migration>
npx prisma generate
npx prisma studio
```