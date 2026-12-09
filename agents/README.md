# Agents IA – HOTEL EMPIRE

Ce dossier définit les **agents IA** du projet : leur rôle, leurs responsabilités, leurs limites et leurs prompts système. Chaque agent est un assistant spécialisé qui travaille sous la supervision des développeurs humains.

## Liste des agents

| Agent | Fichier | Rôle |
|-------|---------|------|
| Backend Developer | `backend-developer.md` | Génère le code NestJS backend (Clean Architecture) |
| Frontend Developer | `frontend-developer.md` | Génère le code Next.js + Phaser 3 frontend |
| Reviewer | `reviewer.md` | Relit le code généré et signale les incohérences |
| Orchestrator | `orchestrator.md` | Coordine les deux développeurs et fusionne sur `develop` |
| Game Designer | `game-designer.md` | Définit les règles de jeu, scoring, économie, progression |
| Phaser Developer | `phaser-developer.md` | Développe le rendu 2D top-down avec Phaser 3 |
| Simulation Engineer | `simulation-engineer.md` | Développe le moteur de simulation (ticks, événements, cycle jour/nuit) |
| Game Balancer | `game-balancer.md` | Équilibre les paramètres économiques et de difficulté |

## Règles d'utilisation

- Chaque agent travaille sur une branche dédiée (`feature/be-hotel-operations` ou `feature/fe-game-interface`)
- Aucun agent ne modifie directement `main`
- Les contrats partagés (`shared/`, `prisma/schema.prisma`, `docs/api-contracts.md`) nécessitent l'accord des deux développeurs avant toute modification par un agent
- Toute sortie d'agent doit être revue par un humain avant commit