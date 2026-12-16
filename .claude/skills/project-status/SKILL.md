---
name: project-status
description: Fait l'état des lieux GitHub du projet en lecture seule : milestones ouverts, issues en cours ou planifiées, PR ouvertes, branches non fusionnées ou à supprimer, CI de develop, et toute règle non respectée. À utiliser en début de séance, avant de répartir le travail entre binômes, ou quand on demande « où en est le projet ? », « qu'est-ce qui reste à faire ? », « qui travaille sur quoi ? ».
---

# project-status

Donne une vue claire de l'état du dépôt, **sans rien modifier**. Chaque problème détecté est accompagné de l'action recommandée, sans l'exécuter.

## Étape 0 : contexte

```bash
REPO=$(gh repo view --json nameWithOwner --jq .nameWithOwner)
git fetch origin --prune
```

## Étape 1 : milestones

```bash
gh api "repos/$REPO/milestones?state=open&per_page=100" \
  --jq '.[] | [.number, .title, .open_issues, .closed_issues, (.due_on // "-")] | @tsv'
```

Signaler :
- plus de 2 milestones ouverts (règle : au plus 2) ;
- un milestone ouvert sans aucune issue ;
- une échéance dépassée ;
- un milestone dont toutes les issues sont fermées, mais qui est encore ouvert : proposer `close-milestone`.

## Étape 2 : issues

```bash
gh issue list --repo "$REPO" --state open --limit 500 \
  --json number,title,milestone,assignees \
  --jq '.[] | [.number, (.milestone.title // "SANS MILESTONE"), (.assignees | map(.login) | join(",")), .title] | @tsv'
```

Classer chaque issue ouverte :
- **en cours** : sa branche de tâche existe (même script que `create-milestone`, étape 8) ;
- **planifiée** : pas encore de branche.

Signaler :
- plus de 2 issues en cours (règle : au plus 2) ;
- une issue sans milestone ;
- des issues en double (titres ou sujets très proches).

## Étape 3 : PR et branches

```bash
gh pr list --repo "$REPO" --state open --json number,title,headRefName,baseRefName,isDraft,mergeStateStatus \
  --jq '.[] | [.number, .headRefName, .baseRefName, .mergeStateStatus, .title] | @tsv'
for b in $(git ls-remote --heads origin | sed 's#.*refs/heads/##' | grep -v -E '^(main|develop)$'); do
  echo -e "$b\tavance=$(git rev-list --count origin/develop..origin/$b)\tretard=$(git rev-list --count origin/$b..origin/develop)\tdernier=$(git log -1 --format=%cs origin/$b)"
done
echo "main en avance sur develop : $(git rev-list --count origin/develop..origin/main)"
```

Signaler :
- une branche avec `avance=0` : elle est entièrement fusionnée, on peut proposer de la supprimer (après accord) ;
- une branche sans issue liée ni PR ;
- une branche inactive depuis plus de 7 jours ;
- une PR ouverte vers `main` sans validation de milestone ;
- `main` en avance sur `develop`.

## Étape 4 : CI

```bash
gh api "repos/$REPO/commits/$(git rev-parse origin/develop)/check-runs" \
  --jq '.check_runs[] | [.name, .status, .conclusion] | @tsv'
```

Si la CI de `develop` est en échec, c'est la priorité : le signaler en premier.

## Rapport

1. **En une phrase** : l'état général.
2. **Tableaux** : milestones (progression), issues en cours (qui, branche), issues planifiées, PR ouvertes, branches.
3. **Règles non respectées**, avec l'action recommandée pour chacune.
4. **Prochaines actions** proposées par binôme (au plus 3).

Ne rien fermer, créer ni supprimer : renvoyer vers `create-milestone`, `finish-task` ou `close-milestone`.
