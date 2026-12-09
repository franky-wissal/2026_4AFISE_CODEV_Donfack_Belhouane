# M3 – Frontend and 2D Environment

**Version:** 1.0  
**Status:** In Progress

## Objectifs
- Créer le frontend Next.js + React + Tailwind CSS
- Intégrer Phaser 3 pour l'environnement 2D top-down
- Rendre les zones de l'hôtel : réception, chambres, restaurant, housekeeping, maintenance, staff
- Implémenter les tableaux de bord React (occupation, revenus, satisfaction, réputation)
- Connecter le frontend à l'API backend via un client typé

## Tâches (Développeur 2 lead, Développeur 1 révise les contrats partagés)
- [x] frontend/ Next.js App Router configuré
- [x] Tailwind CSS configuré
- [x] Phaser 3 intégré (scènes Boot, Menu, HotelMap, Dashboard)
- [x] Carte de l'hôtel : chambres, lobby, restaurant, housekeeping, maintenance, staff
- [x] Client API typé consommant shared/dtos.ts et docs/api-contracts.md
- [x] Client WebSocket pour la communication temps réel
- [ ] Compléter les composants React (dashboards, formulaires, modales, notifications)
- [ ] Tests unitaires frontend (Vitest + React Testing Library, >80% couverture)
- [ ] Tests scènes Phaser

## Critères d'acceptation
- [ ] Phaser rend un hôtel 2D top-down avec toutes les zones
- [ ] Les tableaux de bord React affichent les données de l'API
- [ ] Le frontend consomme les contrats API sans redéfinir les types
- [ ] Aucune logique métier dans le frontend (délégue à l'API)
- [ ] La suite de tests frontend passe (>80% couverture)

## Tests
- frontend/tests/components/ – tests composants React
- frontend/tests/phaser/ – tests scènes Phaser
- frontend/tests/lib/ – tests client API

## Statut
**In Progress** – structure créée, composants React à compléter

## Preuves de validation
- PR mergée dans develop puis main
- Captures d'écran de la carte Phaser et des tableaux de bord React
- Rapport de couverture de tests