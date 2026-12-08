# Tests – HOTEL EMPIRE

Ce dossier contient les **tests E2E (end-to-end)** et les **fixtures partagées** du projet.

## Structure

```
tests/
  e2e/               Tests Playwright (flux complets frontend + backend)
    reservations.e2e.ts
    check-in-out.e2e.ts
    employees.e2e.ts
    finance.e2e.ts
    game-session.e2e.ts
  fixtures/          Données de test partagées
    guests.json
    rooms.json
    reservations.json
    employees.json
  README.md
```

## Stack
- Playwright (E2E)
- Node.js 20+

## Commandes

```powershell
# Depuis la racine du projet
cd tests
npm install
npx playwright install
npx playwright test
```

## Règles
- Les tests E2E valident les flux complets (ex: créer une réservation → check-in → check-out → daily close)
- Les fixtures sont partagées entre frontend et backend
- Aucun secret ne doit figurer dans les fixtures