# M3 – Frontend and 2D Environment

> **Document historique** : plan d'origine du jalon, statut et cases non mis à jour. État au 28/12/2026 : [`roadmap.md`](../../roadmap.md), §2.

**Version:** 1.1  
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
- [x] Carte de l'hôtel : cutaway 3 étages avec 24 chambres, ascenseur animé, lobby,
      réception, coin salon, restaurant et circulation des personnages
- [x] Client API typé consommant shared/dtos.ts et docs/api-contracts.md
- [x] Client WebSocket pour la communication temps réel
- [ ] Compléter les composants React (formulaires, modales, notifications)
- [x] Pages de prévisualisation branchées sur le jeu de données de démonstration
      (`frontend/lib/demo/hotel.ts`) : `/`, `/chambres`, `/plan`, `/reservations`,
      `/personnel`, `/finances`
- [ ] Remplacer les données de démonstration par les appels réels à l'API
- [x] Tests unitaires des helpers d'affichage frontend (Vitest)
- [ ] Tests unitaires frontend complets (>80% couverture)
- [ ] Tests scènes Phaser (rendu)

## Critères d'acceptation
- [ ] Phaser rend un hôtel 2D top-down avec toutes les zones
      *(fait : chambres, lobby, réception, restaurant ; restent housekeeping et
      maintenance comme zones dédiées)*
- [ ] Les tableaux de bord React affichent les données de l'API
      *(fait en mode démonstration ; API non branchée, PostgreSQL absent de la
      machine de développement)*
- [x] Le frontend consomme les contrats API sans redéfinir les types
- [x] Aucune logique métier dans le frontend (délègue à l'API / au domaine backend)
- [ ] La suite de tests frontend passe (>80% couverture)

## Tests
- frontend/tests/components/ – tests composants React
- frontend/tests/phaser/ – helpers d'affichage du HUD 2D
- frontend/tests/lib/ – tests client API

## Statut
**In Progress** – prévisualisation jouable complète sur données de démonstration,
branchement API et couverture de tests restant à faire.

## Preuves de validation
- PR mergée dans develop puis main
- Captures d'écran de la carte Phaser et des tableaux de bord React
- Rapport de couverture de tests
