# HOTEL EMPIRE — Co-développement humain–IA

**Version :** 2.0  
**Statut :** Documenté (basé sur l’historique réel du dépôt)  
**Dernière mise à jour :** 2026-12-28

> Ce document décrit la démarche réelle de co-développement humain–IA du projet.
> Il ne contient **aucun résultat inventé** : les entrées ci-dessous renvoient à des commits, PR, issues et résultats CI observables dans le dépôt GitHub.

---

## 1. Outil et cadre

- Outils utilisés, deux assistants IA en ligne de commande, pour l’analyse, le code, la documentation et les vérifications :
  - **OpenCode** : backend, CI et documentation initiale (usage déclaré par Donfack). Les six documents de `docs/` créés le 02/12 portaient comme auteur un rôle d’agent OpenCode, remplacé le 28/12 par « Équipe HOTEL EMPIRE » ;
  - **Claude Code** : frontend et jeu (Belhouane, décision du 07/12 dans `frontend/docs/integration-issues.md`, INT-14), puis intégration du 28/12.
- Le sujet recommande OpenCode et n’accepte pas de trace d’un autre harnais. L’usage de Claude Code est donc un **écart à la consigne**, déclaré ici.
- Règles de pilotage humain (voir `AGENTS.md`) :
  - l’humain définit le besoin et valide les décisions ;
  - aucune action git destructive sans accord explicite ;
  - aucun secret / fichier `.env` committé ;
  - la logique métier reste dans `backend/src/domain` et `backend/src/application` (jamais dans React/Phaser) ;
  - les contrats partagés (`shared/`, `docs/api-contracts.md`) ne changent qu’avec accord des deux membres.
- Encadrement intégré au dépôt : `AGENTS.md` + skills/agents projet dans `.assistant/` (procédures réutilisables : synchronisation, vérifications, contrôle du contrat API, workflow PR/milestone).

## 2. Processus visé (humain → IA → humain)

Pour chaque tâche :

1. **Besoin** formulé par un membre de l’équipe (issue / consigne / bug).
2. **Proposition ou implémentation assistée** par l’IA (analyse, patch, commandes de vérification).
3. **Revue humaine** : lecture du diff, ajustements, décision de merge.
4. **Vérifications** : tests/build locaux et CI GitHub.
5. **Intégration** : PR vers `develop` (puis vers `main` lors des releases), merge après validation.

Les PR mergées et la CI GitHub constituent la trace principale.

## 3. Traçabilité réelle (extraite de l’historique Git/GitHub)

| Date | Auteur (commit/PR) | Tâche réelle | Aide IA (usage déclaré) | Preuve | Validation |
|---|---|---|---|---|---|
| 2026-12-10 | Donfack / PR #14 | Mise au vert build/tests, migration initiale Prisma, CI typecheck + build | Assistance OpenCode pour corrections ciblées et vérifications | PR #14 mergée ; commits `9e27ff3`, `e4b633d`, `ddba763` | PR mergée + CI |
| 2026-12-10 | Donfack / PR #15, #17, #18 | Correction statut M2, build Docker depuis la racine (monorepo), scène de jeu animée | Assistance OpenCode (analyse, patch, doc) | PR #15, #17, #18 mergées | PRs mergées |
| 2026-12-14 | wiiissalbel-bot / PR #19, #21 | Jeu 2D Hotel Empire jouable (M3.1 puis gameplay M3.2–M3.10) | Claude Code : génération et itération de code (outil confirmé par INT-14 dans ces mêmes commits) | PR #19, #21 ; commits `567271f`, `fb0cc83`, `c917c6f` | PRs mergées |
| 2026-12-16 | Donfack / PR #23 | Alignement backend sur le contrat API | Assistance OpenCode (comparaison contrat/routes, corrections) | PR #23 ; commit `cfab140` | PR mergée |
| 2026-12-16 | wiiissalbel-bot / PR #24–#27 | Workflow milestones GitHub, consolidation skills/agents, corrections skills, READMEs | Claude Code : rédaction des docs et skills (commit `cb6e5be`, « Skills Claude Code du projet ») | PR #24, #25, #26, #27 | PRs mergées |
| 2026-12-19 | wiiissalbel-bot | M3 : données API, notifications WebSocket, seuil couverture 80 %, tests scènes | Assistance IA (implémentation + tests) ; outil à confirmer par Belhouane | commit `bf525c9` sur `develop` | CI `develop` verte (backend, frontend, docker = success) |
| 2026-12-27 | équipe / branche de nettoyage | Nettoyage dépôt (nommage skills, docker-compose, doc co-dev, cohérence docs) | Assistance OpenCode (analyse du dépôt, patches, vérifications) | branche `chore/repo-cleanup` / PR associée | revue humaine + CI |
| 2026-12-28 | wiiissalbel-bot | Intégration frontend ↔ backend (comptes, parties en ligne, projection en base, Socket.IO), corrections du backend, tests et rapport | Claude Code : analyse, code, tests et documentation, à la demande de Belhouane | commits du 2026-12-28 sur `develop` | tests locaux + CI ; relecture par les deux membres **à faire** (contrat d'API, `shared/`, schéma Prisma) |

> Remarque : les comptes GitHub (`Ateups` / `wiiissalbel-bot`) correspondent aux comptes utilisés par les deux membres du binôme. Les fusions ont été faites avec ces comptes ; aucune revue croisée n’est enregistrée sur GitHub (voir §5).

## 4. Éléments du dépôt qui encadrent le co-développement IA

- `AGENTS.md` : règles de session, synchronisation, interdictions (secrets, git destructif), règles d’architecture.
- `.assistant/README.md` : index des skills et agents projet.
- `.assistant/skills/run-checks/` : rejoue localement les vérifications CI (backend build/tests, frontend tests+build).
- `.assistant/skills/api-contract-check/` : compare `docs/api-contracts.md`, routes backend et appels frontend.
- `.assistant/skills/finish-task/` : branche → PR (`Closes #n`) → CI → merge → nettoyage.
- `.assistant/skills/project-status/` / `repo-sync/` : état du dépôt et synchronisation sûre.
- `.github/workflows/ci.yml` et `.github/workflows/docker.yml` : garde-fous automatisés (preuves objectives).
- `docs/architecture.md` §2 : choix techniques et justifications. Les 4 ADR prévus dans `docs/decisions/` ne sont **pas rédigés**.

## 5. Règles de sécurité / qualité appliquées

- Aucune réécriture d’historique ni action destructive sans accord explicite.
- Aucun secret committé (`.env` ignoré).
- Règle : toute sortie IA est relue avant commit/merge. Aucune PR ne porte de revue GitHub de l’autre membre ; cette relecture n’est donc pas prouvée par le dépôt.
- Les résultats de tests/CI mentionnés doivent correspondre à des exécutions réelles (CI GitHub / commandes locales).
- Les contrats partagés et le modèle de domaine ne sont modifiés qu’avec validation humaine.

## 6. Limites (état honnête)

- L’intégration frontend ↔ backend a été poussée directement sur `develop`, puis livrée sur `main` par la PR #39 (28/12). Cette PR et les PR documentaires suivantes (à partir de la #40) ont été fusionnées avec Claude Code à la demande de Belhouane, sans revue du second membre.
- Les usages IA non capturés dans des commits/PR ne sont pas inventés ici ; seules les traces vérifiables sont listées.
- Le dossier `.claude/` (skills et agents, 16/12 → 27/12) a été renommé `.assistant/` par la PR #29. Cette PR a aussi remplacé « Claude Code » par « OpenCode » dans plusieurs documents. Les mentions d’origine ont été rétablies le 28/12 d’après l’historique Git, qui n’a pas été modifié.
- La vidéo de démonstration n’est pas encore référencée dans le rapport.
