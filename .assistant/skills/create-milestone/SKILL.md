---
name: create-milestone
description: Démarre un nouveau milestone GitHub au moment où le travail commence réellement, ou la tâche suivante d'un milestone. Vérifie la limite de 2 milestones ouverts, la limite de 2 issues en cours et l'absence de doublon, crée le milestone et ses issues (petites tâches) liées, puis la branche de la tâche depuis develop. À utiliser quand on dit « on commence le milestone… », « nouveau milestone », « créer les issues de… », « démarrer une nouvelle tâche », « passer à l'issue suivante », ou /create-milestone.
---

# create-milestone

Démarre un milestone sur le dépôt GitHub du projet en respectant les règles imposées :
- un milestone n'est créé **que lorsque le travail commence réellement** ;
- **jamais plus de 2 milestones ouverts** en même temps (un par binôme) ;
- les issues sont créées **au début** du milestone (pas toutes à l'avance pour les milestones futurs) ;
- **jamais plus de 2 issues en cours** en même temps dans le dépôt (une par binôme) ;
- une branche dédiée par issue, créée depuis `develop`. On ne travaille jamais sur `develop` ni sur `main`.

**Issue « en cours »** : une issue ouverte dont la branche de tâche existe, c'est-à-dire liée à l'issue sur GitHub (`gh issue develop`) ou nommée `feature/be-<numéro>-…`, `feature/fe-<numéro>-…` ou `fix/<numéro>-…`. Une issue ouverte sans branche est seulement **planifiée** : elle ne compte pas. Quand la branche est fusionnée puis supprimée, l'issue n'est plus en cours.

Toutes les commandes utilisent `gh` et `git`. Sous Git Bash (Windows), préfixer les appels `git show <ref>:<chemin>` par `MSYS_NO_PATHCONV=1`.

## Règles absolues

- Ne **jamais** créer de milestone ni d'issue fictif, de démonstration ou « au cas où ». Chaque issue correspond à une tâche réelle que l'utilisateur a validée.
- Ne rien créer sur GitHub avant d'avoir **toutes** les informations et la **confirmation explicite** de l'utilisateur sur le plan (étape 4).
- Ne jamais supprimer ni modifier un milestone ou une issue existant.
- Ne jamais démarrer une 3ᵉ issue en cours (étape 8). Il faut d'abord terminer et fusionner une des deux tâches en cours.
- Commits : identité de l'utilisateur uniquement, sans ligne `Co-Authored-By`. L'usage d'un assistant IA est noté dans `docs/ai-collaboration.md`.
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
7. **Nom court** de la première tâche, en minuscules et avec des tirets. La branche sera `feature/be-<numéro>-<nom-court>` (backend), `feature/fe-<numéro>-<nom-court>` (frontend) ou `fix/<numéro>-<nom-court>`. Le numéro de l'issue sera connu après sa création.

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
`feature/be-<n>-<nom>` (ou `fe-`, ou `fix/<n>-<nom>`) depuis `develop`, créée seulement quand la tâche démarre, puis fusionnée dans `develop` via PR (`Closes #<n>`).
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

## Étape 8 : limite des 2 issues en cours, puis branche de la tâche

Cette étape sert aussi seule, pour **démarrer la tâche suivante** d'un milestone déjà ouvert : dans ce cas, faire l'étape 0, puis directement cette étape.

1. Compter les issues en cours dans tout le dépôt :

   ```bash
   HEADS=$(git ls-remote --heads origin | sed 's#.*refs/heads/##')
   EN_COURS=""
   for n in $(gh issue list --repo "$REPO" --state open --limit 500 --json number --jq '.[].number'); do
     if [ -n "$(gh issue develop --list "$n" --repo "$REPO" 2>/dev/null)" ] \
        || printf '%s\n' "$HEADS" | grep -qE "^(feature|fix)/((be|fe)-)?$n-"; then
       EN_COURS="$EN_COURS #$n"
     fi
   done
   echo "Issues en cours :$EN_COURS ($(echo $EN_COURS | wc -w))"
   ```

2. **2 issues en cours ou plus : REFUSER** de démarrer la tâche. Lister les issues en cours avec leur branche, et indiquer qu'il faut d'abord en terminer une (PR fusionnée dans `develop`, branche supprimée). Ne pas créer la branche.
3. Moins de 2 : créer la branche, liée à l'issue, depuis `develop` :

   ```bash
   git status --porcelain              # doit être vide ; sinon s'arrêter et demander
   gh issue develop <n> --repo "$REPO" --base develop \
     --name feature/<be|fe>-<n>-<nom-court> --checkout
   git branch --show-current           # vérifier qu'on est sur la nouvelle branche
   gh issue develop --list <n> --repo "$REPO"   # vérifier le lien branche ↔ issue
   ```

Créer **une seule** branche, celle de la tâche qui démarre. Les branches des autres tâches seront créées quand leur travail commencera, en refaisant cette étape.

## Rapport final

Afficher : le numéro et le lien du milestone, la liste des issues (numéro, titre, lien), la branche créée et son commit de base (`git rev-parse --short HEAD`), et le nombre d'issues en cours (au plus 2). Rappeler :
- à la fin de chaque tâche : `/finish-task` (PR vers `develop` avec `Closes #<n>`, CI, fusion) ;
- suppression de la branche après une fusion vérifiée ;
- `/close-milestone` à la fin du milestone.
