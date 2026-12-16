# Tests multi-services – HOTEL EMPIRE

Ce dossier est prévu pour les **tests de bout en bout qui traversent frontend + backend** (jalon M4, une fois le jeu relié à l'API), et pour leurs **données de test partagées**.

## État actuel

- `e2e/*.e2e.ts` : **ébauches** (une vérification de titre par fichier). Elles ne sont lancées ni en local ni en CI.
- `fixtures/*.json` : jeux de données d'exemple (clients, chambres, réservations, employés).
- Ce dossier n'a pas encore de `package.json` ni de configuration Playwright.

## Où sont les tests qui tournent vraiment ?

| Partie | Emplacement | Commande |
|---|---|---|
| Backend (Jest) | `backend/tests/` | `cd backend && npm test` |
| Frontend (Vitest) | `frontend/tests/game/`, `frontend/tests/lib/` | `cd frontend && npm test` |
| Jeu de bout en bout (Playwright) | `frontend/tests/e2e/` | `cd frontend && npm run test:e2e` |

## Pour activer ces tests (M4)

1. Ajouter un `package.json` et une configuration Playwright qui démarrent la base, le backend et le frontend.
2. Remplacer chaque ébauche par un vrai parcours (ex. réservation → check-in → check-out → clôture de la journée).
3. Les brancher dans `.github/workflows/ci.yml`.

## Règles

- Aucune donnée personnelle réelle ni aucun secret dans les fixtures.
- Les fixtures respectent les types de `shared/`.
