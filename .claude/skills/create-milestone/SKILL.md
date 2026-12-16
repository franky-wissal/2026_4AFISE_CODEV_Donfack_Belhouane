---
name: create-milestone
description: Démarre un nouveau milestone GitHub au moment où le travail commence réellement. Vérifie la limite de 2 milestones ouverts et l'absence de doublon, crée le milestone, ses issues (petites tâches) liées, puis la branche de la première tâche depuis develop. À utiliser quand on dit « on commence le milestone… », « nouveau milestone », « créer les issues de… », « démarrer une nouvelle tâche », ou /create-milestone.
---

# create-milestone

Démarre un milestone sur le dépôt GitHub du projet en respectant les règles imposées :
- un milestone n'est créé **que lorsque le travail commence réellement** ;
- **jamais plus de 2 milestones ouverts** en même temps (un par binôme) ;
- les issues sont créées **au début** du milestone (pas toutes à l'avance pour les milestones futurs) ;
- une branche dédiée par issue, créée depuis `develop`. On ne travaille jamais sur `develop` ni sur `main`.

Toutes les commandes utilisent `gh` et `git`. Sous Git Bash (Windows), préfixer les appels `git show <ref>:<chemin>` par `MSYS_NO_PATHCONV=1`.

## Règles absolues

- Ne **jamais** créer de milestone ni d'issue fictif, de démonstration ou « au cas où ». Chaque issue correspond à une tâche réelle que l'utilisateur a validée.
- Ne rien créer sur GitHub avant d'avoir **toutes** les informations et la **confirmation explicite** de l'utilisateur sur le plan (étape 4).
- Ne jamais supprimer ni modifier un milestone ou une issue existant.
- Commits : identité de l'utilisateur uniquement, **sans** ligne `Co-Authored-By` ni mention de Claude.
- Si une vérification échoue, s'arrêter et expliquer. Ne pas contourner.

## Étape 0 : contexte

```bash
gh auth status                                   # compte GitHub actif
REPO=$(gh repo view --json nameWithOwner --jq .nameWithOwner)
git fetch origin --prune
```

Si le compte actif n'est pas celui de l'utilisateur, ou si le dossier courant n'est pas le dépôt du projet, s'arrêter et le signaler.

## Étape 1 : limite des 2 milestones ouverts

```bash
gh api "repos/$REPO/milestones?state=open&per_page=100" \
  --jq '.[] | [.number, .title, .open_issues, .closed_issues, (.due_on // "-")] | @tsv'
```

- **2 milestones ouverts ou plus : REFUSER** de créer le milestone. Lister les milestones ouverts avec leur progression et proposer de terminer l'un d'eux d'abord avec `/close-milestone`.
- Moins de 2 : continuer.

## Étape 2 : doublons

```bash
gh api "repos/$REPO/milestones?state=all&per_page=100" \
  --jq '.[] | [.number, .state, .title] | @tsv'
```

Comparer le titre et l'objectif proposés avec **tous** les milestones (ouverts et fermés) : même numéro (ex. « M4 »), même sujet ou titre très proche.
- Si un milestone **ouvert** couvre déjà ce travail, ne pas en créer un nouveau. Proposer d'y ajouter des issues.
- Si un milestone **fermé** correspond, le signaler et demander s'il faut le **rouvrir** (avec confirmation) plutôt que d'en créer un doublon.

## Étape 3 : informations nécessaires

Demander tout ce qui manque (avec AskUserQuestion si disponible). Ne rien inventer :

1. **Titre** clair, au format du projet (ex. `M4 - Simulation and Integration`).
2. **Description** : contexte et périmètre.
3. **Objectifs** : liste vérifiable.
4. **Date d'échéance** (`AAAA-MM-JJ`) si elle est connue. Sinon, aucune date.
5. **Liste des tâches**. Pour chacune : un titre précis et des critères d'acceptation (« fini quand… »). Chaque tâche doit être petite (une branche, une PR).
6. **Binôme / assigné** de chaque tâche (optionnel).
7. **Nom de la branche** de la première tâche : `feature/<nom-court>` ou `fix/<nom-court>`, en minuscules et avec des tirets.

Vérifier que le travail **commence maintenant**. Sinon, ne pas créer le milestone.

## Étape 4 : plan et confirmation

Afficher le plan complet : titre, description, objectifs, échéance, issues (titre, critères, assigné) et nom de branche. Demander la confirmation explicite. Sans confirmation, ne rien créer.

Juste avant la création, **refaire l'étape 1**, car l'autre binôme a pu ouvrir un milestone entre-temps.

## Étape 5 : créer le milestone

Corps de la description (Markdown) :

```markdown
## Contexte
<description>

## Objectifs
- [ ] <objectif 1>
- [ ] <objectif 2>

## Définition de terminé
- Toutes les issues du milestone sont fermées après vérification
- Branches fusionnées dans `develop`, tests au vert
```

```bash
# écrire la description dans un fichier temporaire (desc.md) pour éviter les problèmes d'échappement
gh api -X POST "repos/$REPO/milestones" \
  -f title="<titre>" -f description="$(cat desc.md)" \
  -f due_on="<AAAA-MM-JJ>T23:59:59Z"          # omettre due_on si pas de date
```

Noter le `number` renvoyé (`MS_NUMBER`).

## Étape 6 : créer les issues

Pour chaque tâche validée :

```bash
gh issue create --repo "$REPO" \
  --title "<Mx: titre précis>" \
  --milestone "<titre exact du milestone>" \
  --body "$(cat issue.md)"                      # + --assignee <login> si fourni
```

Corps type :

```markdown
## Contexte
<pourquoi cette tâche>

## À faire
- [ ] <étape>

## Critères d'acceptation
- [ ] <vérifiable>

## Branche
`feature/<nom>` depuis `develop`, fusionnée dans `develop` via PR (`Closes #<n>`).
```

## Étape 7 : vérifier

```bash
gh api "repos/$REPO/milestones/$MS_NUMBER" --jq '[.title, .state, .open_issues] | @tsv'
gh issue list --repo "$REPO" --milestone "<titre>" --state all --json number,title,milestone \
  --jq '.[] | [.number, .title, .milestone.title] | @tsv'
```

- Le nombre d'issues doit être égal au nombre de tâches validées, et chacune doit porter le bon milestone.
- Si une issue manque ou a un mauvais milestone, corriger **cette** issue (`gh issue edit <n> --milestone "<titre>"`) puis revérifier. Ne pas créer de doublon.
- Vérifier qu'il y a toujours au plus 2 milestones ouverts.

## Étape 8 : branche de la première tâche

```bash
git status --porcelain              # doit être vide ; sinon s'arrêter et demander
git fetch origin develop
git switch -c feature/<nom> origin/develop
git push -u origin feature/<nom>
```

Créer **une seule** branche, celle de la première tâche. Les branches des autres tâches seront créées quand leur travail commencera.

## Rapport final

Afficher : le numéro et le lien du milestone, la liste des issues (numéro, titre, lien), la branche créée et son commit de base (`git rev-parse --short HEAD`). Rappeler :
- PR vers `develop` avec `Closes #<n>` ;
- suppression de la branche après une fusion vérifiée ;
- `/close-milestone` à la fin du milestone.
