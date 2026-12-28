# M6 – Testing and Quality Assurance

> **Document historique** : plan d'origine du jalon, statut et cases non mis à jour. État au 28/12/2026 : [`roadmap.md`](../../roadmap.md), §2.

**Version:** 1.0  
**Status:** Planned

## Objectifs
- Compléter les tests unitaires backend (Jest + Supertest, >80% couverture sur domain/application)
- Compléter les tests frontend (Vitest + React Testing Library, >80% couverture)
- Compléter les tests Phaser (scènes et logique de simulation)
- Exécuter les tests E2E (Playwright) sur des flux complets
- Intégrer la CI/CD (GitHub Actions)

## Tâches (Partagé)
- [ ] Compléter backend/tests/domain/ – tests des entités et règles métier
- [ ] Compléter backend/tests/application/ – tests des use cases
- [ ] Compléter backend/tests/integration/ – tests d'API contre base de test
- [ ] Compléter frontend/tests/components/ – tests React
- [ ] Compléter frontend/tests/phaser/ – tests scènes Phaser
- [ ] Compléter tests/e2e/ – flux complets frontend + backend
- [ ] Configurer GitHub Actions CI (backend + frontend + Docker)
- [ ] Atteindre >80% de couverture de tests

## Critères d'acceptation
- [ ] >80% couverture sur backend domain/application
- [ ] >80% couverture sur frontend components
- [ ] Tous les tests E2E passent
- [ ] La CI passe sur chaque push sur develop et main
- [ ] Rapport de couverture généré

## Tests
- backend/tests/ – unitaires et d'intégration
- frontend/tests/ – unitaires React et Phaser
- tests/e2e/ – E2E Playwright

## Statut
**Planned** – à démarrer après M5

## Preuves de validation
- Rapports de couverture de tests
- Logs CI GitHub Actions
- Captures d'écran des tests E2E passés