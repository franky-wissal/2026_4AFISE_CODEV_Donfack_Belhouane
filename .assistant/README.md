# Skills et agents IA du projet

Ce dossier est l'**emplacement unique** des skills et des agents IA du projet.
Les assistants IA utilis?s par les deux bin?mes le chargent automatiquement ? l'ouverture du d?p?t.

## Skills (`skills/<nom>/SKILL.md`)

Un skill est une proc?dure r?utilisable. Il est d?clench? par son nom (`/<nom>`) ou automatiquement, selon sa description.

| Skill | Quand l'utiliser |
|---|---|
| [`repo-sync`](skills/repo-sync/SKILL.md) | Au d?but de chaque session : v?rifier et mettre ? jour la copie locale (voir `AGENTS.md`) |
| [`create-milestone`](skills/create-milestone/SKILL.md) | Au moment o? l'on commence r?ellement un milestone, ou la t?che suivante d'un milestone |
| [`finish-task`](skills/finish-task/SKILL.md) | Quand une t?che (issue) est finie : v?rifications, PR vers `develop`, CI, fusion, suppression de la branche |
| [`close-milestone`](skills/close-milestone/SKILL.md) | Quand le travail d'un milestone est termin? |
| [`project-status`](skills/project-status/SKILL.md) | ?tat des lieux en lecture seule : milestones, issues en cours, PR, branches, CI, r?gles non respect?es |
| [`run-checks`](skills/run-checks/SKILL.md) | Lancer en local les m?mes v?rifications que la CI avant une PR |
| [`api-contract-check`](skills/api-contract-check/SKILL.md) | Comparer le contrat d'API, les routes du backend et les appels du frontend |
| [`nestjs-backend`](skills/nestjs-backend/SKILL.md) | Pour cr?er ou modifier du code dans `backend/` |
| [`nextjs-phaser-frontend`](skills/nextjs-phaser-frontend/SKILL.md) | Pour cr?er ou modifier du code dans `frontend/` |
| [`prisma-schema`](skills/prisma-schema/SKILL.md) | Avant toute modification du sch?ma Prisma ou des migrations |
| [`ai-collaboration`](skills/ai-collaboration/SKILL.md) | Processus humain-IA et r?gles d'or |
| [`github-cli-bootstrap`](skills/github-cli-bootstrap/SKILL.md) | Installer et connecter `gh` sur Windows sans droits administrateur |

## Agents (`agents/<nom>.md`)

Un agent est un assistant sp?cialis?, avec un r?le et des limites. Il travaille sous la supervision des d?veloppeurs.

| Agent | R?le |
|---|---|
| [`backend-developer`](agents/backend-developer.md) | Code NestJS backend (Clean Architecture) |
| [`frontend-developer`](agents/frontend-developer.md) | Code Next.js + React frontend |
| [`phaser-developer`](agents/phaser-developer.md) | Rendu 2D top-down avec Phaser 3 |
| [`simulation-engineer`](agents/simulation-engineer.md) | Moteur de simulation (ticks, ?v?nements, cycle jour/nuit) |
| [`game-designer`](agents/game-designer.md) | R?gles de jeu, scoring, ?conomie, progression |
| [`game-balancer`](agents/game-balancer.md) | ?quilibrage ?conomique et de difficult? |
| [`reviewer`](agents/reviewer.md) | Relecture avant fusion dans `develop` |
| [`orchestrator`](agents/orchestrator.md) | Coordination des bin?mes, branches et fusions |

## Cycle d'une t?che

`project-status` (o? en est-on ?) -> `create-milestone` (d?marrer le milestone ou la t?che suivante) -> travail sur la branche de t?che -> `run-checks` -> `finish-task` (PR, CI, fusion dans `develop`) -> `close-milestone` (quand toutes les t?ches du milestone sont faites).

## R?gles de gestion GitHub (appliqu?es par les skills milestone)

- Au plus **2 milestones ouverts** (un par bin?me). `create-milestone` refuse d'en cr?er un troisi?me.
- Au plus **2 issues en cours** (une par bin?me). Une issue est en cours quand sa branche de t?che existe. `create-milestone` refuse de d?marrer une 3e t?che.
- Un milestone et ses issues sont cr??s **au d?marrage** du travail, jamais ? l'avance. Pas d'issue fictive.
- Une branche par issue (`feature/be-<n>-...`, `feature/fe-<n>-...`, `fix/<n>-...`), cr??e depuis `develop`, puis fusionn?e dans `develop` par PR (`Closes #n`). Elle est supprim?e apr?s une fusion v?rifi?e.
- Pas de travail direct sur `develop`, pas de push sur `main`, pas de r??criture d'historique.
- Une issue n'est ferm?e qu'avec une preuve (PR fusionn?e, crit?res remplis, tests au vert). Un milestone n'est ferm? que si **toutes** ses issues sont ferm?es.

## R?gles d'utilisation

- Toute sortie d'un skill ou d'un agent est relue par un humain avant commit.
- Aucun secret (token, mot de passe) dans un skill ou un agent.
- Pour ajouter un skill : cr?er `skills/<nom>/SKILL.md` avec un en-t?te `name` (minuscules et tirets, identique au nom du dossier) et `description` (ce que fait le skill et quand l'utiliser). Ne pas cr?er de skills ailleurs.
