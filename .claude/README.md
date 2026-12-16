# Skills et agents IA du projet

Ce dossier est l'**emplacement unique** des skills et des agents IA du projet.
Les assistants IA utilisés par les deux binômes le chargent automatiquement à l'ouverture du dépôt. Il n'existe plus d'autre dossier de skills (`skills/` et `.opencode/skills/` ont été regroupés ici).

## Skills (`skills/<nom>/SKILL.md`)

Un skill est une procédure réutilisable. Il est déclenché par son nom (`/<nom>`) ou automatiquement, selon sa description.

| Skill | Quand l'utiliser |
|---|---|
| [`repo-sync`](skills/repo-sync/SKILL.md) | Au début de chaque session : vérifier et mettre à jour la copie locale (voir `AGENTS.md`) |
| [`create-milestone`](skills/create-milestone/SKILL.md) | Au moment où l'on **commence réellement** un milestone, ou la tâche suivante d'un milestone |
| [`finish-task`](skills/finish-task/SKILL.md) | Quand une tâche (issue) est finie : vérifications, PR vers `develop`, CI, fusion, suppression de la branche |
| [`close-milestone`](skills/close-milestone/SKILL.md) | Quand le travail d'un milestone est **terminé** |
| [`project-status`](skills/project-status/SKILL.md) | État des lieux en lecture seule : milestones, issues en cours, PR, branches, CI, règles non respectées |
| [`run-checks`](skills/run-checks/SKILL.md) | Lancer en local les mêmes vérifications que la CI avant une PR |
| [`api-contract-check`](skills/api-contract-check/SKILL.md) | Comparer le contrat d'API, les routes du backend et les appels du frontend |
| [`nestjs-backend`](skills/nestjs-backend/SKILL.md) | Pour créer ou modifier du code dans `backend/` |
| [`nextjs-phaser-frontend`](skills/nextjs-phaser-frontend/SKILL.md) | Pour créer ou modifier du code dans `frontend/` |
| [`prisma-schema`](skills/prisma-schema/SKILL.md) | Avant toute modification du schéma Prisma ou des migrations |
| [`ai-collaboration`](skills/ai-collaboration/SKILL.md) | Processus humain-IA en 8 étapes et règles d'or |
| [`github-cli-bootstrap`](skills/github-cli-bootstrap/SKILL.md) | Installer et connecter `gh` sur Windows sans droits administrateur |

## Agents (`agents/<nom>.md`)

Un agent est un assistant spécialisé, avec un rôle et des limites. Il travaille sous la supervision des développeurs.

| Agent | Rôle |
|---|---|
| [`backend-developer`](agents/backend-developer.md) | Code NestJS backend (Clean Architecture) |
| [`frontend-developer`](agents/frontend-developer.md) | Code Next.js + React frontend |
| [`phaser-developer`](agents/phaser-developer.md) | Rendu 2D top-down avec Phaser 3 |
| [`simulation-engineer`](agents/simulation-engineer.md) | Moteur de simulation (ticks, événements, cycle jour/nuit) |
| [`game-designer`](agents/game-designer.md) | Règles de jeu, scoring, économie, progression |
| [`game-balancer`](agents/game-balancer.md) | Équilibrage économique et de difficulté |
| [`reviewer`](agents/reviewer.md) | Relecture avant fusion dans `develop` |
| [`orchestrator`](agents/orchestrator.md) | Coordination des binômes, branches et fusions |

## Cycle d'une tâche

`project-status` (où en est-on ?) → `create-milestone` (démarrer le milestone ou la tâche suivante) → travail sur la branche de tâche → `run-checks` → `finish-task` (PR, CI, fusion dans `develop`) → `close-milestone` (quand toutes les tâches du milestone sont faites).

## Règles de gestion GitHub (appliquées par les skills milestone)

- Au plus **2 milestones ouverts** (un par binôme). `create-milestone` refuse d'en créer un troisième.
- Au plus **2 issues en cours** (une par binôme). Une issue est en cours quand sa branche de tâche existe. `create-milestone` refuse de démarrer une 3ᵉ tâche.
- Un milestone et ses issues sont créés **au démarrage** du travail, jamais à l'avance. Pas d'issue fictive.
- Une branche par issue (`feature/be-<n>-…`, `feature/fe-<n>-…`, `fix/<n>-…`), créée depuis `develop`, puis fusionnée dans `develop` par PR (`Closes #n`). Elle est supprimée après une fusion vérifiée.
- Pas de travail direct sur `develop`, pas de push sur `main`, pas de réécriture d'historique.
- Une issue n'est fermée qu'avec une preuve (PR fusionnée, critères remplis, tests au vert). Un milestone n'est fermé que si **toutes** ses issues sont fermées.

## Règles d'utilisation

- Toute sortie d'un skill ou d'un agent est relue par un humain avant commit.
- Aucun secret (token, mot de passe) dans un skill ou un agent.
- Pour ajouter un skill : créer `skills/<nom>/SKILL.md` avec un en-tête `name` (minuscules et tirets, identique au nom du dossier) et `description` (ce que fait le skill et quand l'utiliser). Ne pas créer de skills ailleurs.
