---
name: close-milestone
description: Termine un milestone GitHub. Vérifie chaque issue (travail fait, critères cochés, PR fusionnée dans develop, tests au vert), ferme uniquement les issues vérifiées, puis ferme le milestone seulement si toutes ses issues sont fermées. Sinon, explique ce qui manque. Contrôle aussi la limite de 2 issues en cours. À utiliser quand on dit « on a fini le milestone… », « fermer le milestone », « clôturer M… », « vérifier si le milestone est terminé », ou /close-milestone.
---

# close-milestone

Clôture un milestone en respectant les règles du projet :
- une issue n'est fermée que lorsque son travail est **réellement terminé et vérifié** ;
- un milestone n'est fermé que lorsque **toutes** ses issues sont terminées et fermées, sans exception ;
- **jamais plus de 2 issues en cours** en même temps dans le dépôt (une par binôme). Une issue est « en cours » quand elle est ouverte et que sa branche de tâche existe (voir `create-milestone`) ;
- les branches de tâche doivent être **fusionnées dans `develop`** avant d'être supprimées.

Toutes les commandes utilisent `gh` et `git`. Sous Git Bash (Windows), préfixer `git show <ref>:<chemin>` par `MSYS_NO_PATHCONV=1`.

## Règles absolues

- Ne jamais fermer une issue sans preuve : PR fusionnée dans `develop` **et** critères d'acceptation remplis **et** tests au vert.
- Ne jamais fermer le milestone s'il reste une issue ouverte ou non vérifiée. **Toutes** les issues du milestone doivent être fermées : pas d'exception pour une issue « mineure » ou « à reporter ».
- Ne jamais retirer une issue du milestone, ni la déplacer vers un autre milestone, pour pouvoir le fermer.
- Ne jamais supprimer d'issue ni de milestone. Ne jamais réécrire l'historique Git.
- Ne supprimer une branche qu'après avoir vérifié que sa fusion dans `develop` est réussie, et après confirmation.
- En cas de doute sur une issue, la laisser ouverte et l'expliquer.

## Étape 0 : contexte et choix du milestone

```bash
gh auth status
REPO=$(gh repo view --json nameWithOwner --jq .nameWithOwner)
git fetch origin --prune
gh api "repos/$REPO/milestones?state=open&per_page=100" \
  --jq '.[] | [.number, .title, .open_issues, .closed_issues] | @tsv'
```

Si l'utilisateur n'a pas désigné le milestone sans ambiguïté, lui demander lequel (`MS_NUMBER`).

## Étape 1 : inventaire des issues

```bash
gh api "repos/$REPO/issues?milestone=$MS_NUMBER&state=all&per_page=100" \
  --jq '.[] | [.number, .state, (if .pull_request then "PR" else "issue" end), .title] | @tsv'
```

Séparer les **issues** des **PR**, qui apparaissent aussi dans cette liste. Si le milestone n'a **aucune issue**, le signaler : la règle impose des issues. Demander à l'utilisateur s'il faut quand même fermer le milestone en s'appuyant sur les PR fusionnées.

## Étape 2 : vérifier chaque issue (ouverte ou déjà fermée)

Pour chaque issue `N` :

1. **Contenu** : `gh issue view N --repo "$REPO" --json title,body,state,comments`. Toutes les cases `- [ ]` des sections « À faire » et « Critères d'acceptation » doivent être réellement remplies. Contrôler dans le code, ne pas se fier à la case seule.
2. **PR liée** :
   ```bash
   # PR qui ferment l'issue (« Closes #N ») et PR qui la mentionnent
   gh issue view N --repo "$REPO" --json closedByPullRequestsReferences \
     --jq '.closedByPullRequestsReferences[].number'
   gh api "repos/$REPO/issues/N/timeline?per_page=100" \
     --jq '.[] | select(.event=="cross-referenced" and .source.issue.pull_request) | .source.issue.number'
   # pour chaque PR candidate P :
   gh pr view P --repo "$REPO" --json number,title,state,baseRefName,headRefName,mergedAt,mergeCommit,files
   ```
   Il faut au moins une PR `MERGED` avec `baseRefName == develop` **qui fait réellement le travail** : lire son titre et ses fichiers. Une PR qui ne fait que mentionner l'issue (doc, rapport d'état) n'est pas une preuve. Si aucune PR n'est trouvée, demander à l'utilisateur laquelle correspond.
3. **Fusion dans `develop`** :
   ```bash
   git merge-base --is-ancestor <mergeCommit.oid> origin/develop && echo "dans develop"
   # si la branche de tâche existe encore :
   git rev-list --count origin/develop..origin/<headRefName>   # doit valoir 0
   ```
4. Une issue déjà **fermée** mais sans PR fusionnée ni preuve doit être signalée comme anomalie, sans la rouvrir automatiquement.

## Étape 3 : tests

Vérifier que les tests passent sur l'état actuel de `develop` :

```bash
# CI du dernier commit de develop
SHA=$(git rev-parse origin/develop)
gh api "repos/$REPO/commits/$SHA/check-runs" --jq '.check_runs[] | [.name, .status, .conclusion] | @tsv'
```

- Tous les checks doivent être `completed` / `success`.
- Si la CI est absente, en échec ou ne couvre pas la partie modifiée, lancer les tests localement sur une copie de travail de `origin/develop` (par ex. `git worktree add`, sans toucher la branche de l'utilisateur) :
  - backend : `cd backend && npm ci && npm run build && npm test` ;
  - frontend : `cd frontend && npm ci && npm run typecheck && npm test`.
- Rapporter les résultats **réels** (nombre de suites et de tests, erreurs). Ne jamais les inventer.

## Étape 4 : verdict et confirmation

Présenter un tableau : issue, PR, fusionnée dans develop (oui/non), critères (oui/non), tests (oui/non), verdict (**à fermer** ou **incomplète : ce qui manque**).

Demander confirmation avant toute écriture sur GitHub.

## Étape 5 : fermer les issues vérifiées

Uniquement celles dont le verdict est « à fermer » :

```bash
gh issue close N --repo "$REPO" --reason completed \
  --comment "Vérifié : PR #<pr> fusionnée dans develop (<sha>), critères remplis, CI develop au vert."
```

Les issues incomplètes restent ouvertes.

## Étape 6 : fermer le milestone, si et seulement si…

```bash
gh api "repos/$REPO/milestones/$MS_NUMBER" --jq '[.title, .open_issues, .closed_issues] | @tsv'
# état de chaque issue (hors PR) : toutes doivent être "closed"
gh api "repos/$REPO/issues?milestone=$MS_NUMBER&state=all&per_page=100" \
  --jq '[.[] | select(.pull_request | not)] | "total=\(length) fermées=\([.[] | select(.state=="closed")] | length)"'
```

Le milestone ne se ferme que si les **trois** conditions sont vraies :
1. `open_issues == 0` ;
2. `fermées == total`, avec `total` égal au nombre d'issues inventoriées à l'étape 1 : **toutes** les issues du milestone sont fermées ;
3. chaque issue fermée a été vérifiée à l'étape 2 (aucune anomalie restante).

- Si les trois conditions sont vraies, fermer le milestone :
  ```bash
  gh api -X PATCH "repos/$REPO/milestones/$MS_NUMBER" -f state=closed
  ```
- Sinon, **ne pas fermer**. Lister chaque issue restante et ce qui manque (PR non fusionnée, critère non rempli, test en échec…).

## Étape 7 : branches de tâche

Pour chaque branche de tâche du milestone dont la fusion dans `develop` est vérifiée (étape 2.3) et qui existe encore :

```bash
git ls-remote --heads origin <branche>
git rev-list --count origin/develop..origin/<branche>   # 0 obligatoire
```

Proposer de la supprimer (`git push origin --delete <branche>`), après confirmation. Ne jamais toucher à `develop`, `main` ni à une branche qui contient des commits non fusionnés.

## Étape 8 : limite des 2 issues en cours

Recompter les issues en cours dans tout le dépôt, avec le même script que `create-milestone` (étape 8) :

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

- Plus de 2 : le signaler comme **anomalie** (règle non respectée) en listant les issues et leurs branches. Ne rien supprimer : c'est aux binômes de décider laquelle terminer d'abord.
- 2 au plus : indiquer combien de places sont libres pour démarrer une nouvelle tâche avec `create-milestone`.

## Rapport final

Milestone (fermé ou non, avec la raison), issues fermées avec leur preuve, issues restantes avec ce qui manque, résultats des tests, branches supprimées ou conservées. Rappeler le nombre de milestones encore ouverts (au plus 2) et le nombre d'issues en cours (au plus 2).
