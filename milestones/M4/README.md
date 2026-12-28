# M4 – Simulation and Integration

> **Document historique** : plan d'origine du jalon, statut et cases non mis à jour. État au 28/12/2026 : [`roadmap.md`](../../roadmap.md), §2.

**Version:** 1.0  
**Status:** Planned

## Objectifs
- Implémenter la boucle de tick du backend (avancement du temps, cycle jour/nuit)
- Gérer le GameState (jour actuel, pause, vitesse, dernier tick)
- Générer des événements aléatoires (fuite de canalisation, panne d'ascenseur, coupure de courant, etc.)
- Synchroniser l'état du jeu via WebSocket (canaux game:tick, game:event, game:action, game:state)
- Intégrer frontend et backend pour le rendu temps réel de l'hôtel 2D

## Tâches (Partagé)
- [ ] Implémenter le moteur de simulation backend (ticks périodiques)
- [ ] Implémenter le repository et le use case GameState
- [ ] Implémenter le use case TriggerRandomEvent
- [ ] Configurer le WebSocket Gateway NestJS (Socket.io)
- [ ] Connecter le client WebSocket frontend au backend
- [ ] Synchroniser l'état des chambres et des employés entre backend et frontend
- [ ] Tests d'intégration frontend + backend

## Critères d'acceptation
- [ ] La boucle de tick fonctionne et avance le temps simulé
- [ ] Les événements aléatoires se déclenchent et impactent l'hôtel
- [ ] Le WebSocket pousse les mises à jour de state au frontend
- [ ] Le frontend affiche les données temps réel du backend
- [ ] Aucun business logic dans le frontend

## Tests
- Tests d'intégration simulation (ticks, événements)
- Tests WebSocket (connexion, déconnexion, reconciliation d'état)

## Statut
**Planned** – à démarrer après M3

## Preuves de validation
- Code du moteur de simulation
- Captures d'écran du frontend connecté au backend
- Tests d'intégration passés