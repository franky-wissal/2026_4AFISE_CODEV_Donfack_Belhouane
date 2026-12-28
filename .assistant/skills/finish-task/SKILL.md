---
name: finish-task
description: Termine une tâche (issue) : vérifie la branche, met à jour depuis develop, lance les vérifications, pousse, ouvre la PR vers develop (Closes #n), attend la CI, fusionne après validation, vérifie la fusion puis supprime la branche. À utiliser quand on dit « j'ai fini la tâche », « ouvre la PR », « fusionne ma branche », « on passe à la suite », ou /finish-task.
---

# finish-task

Fait le lien entre `create-milestone` (qui démarre une tâche) et `close-milestone` (qui clôt le milestone). Une tâche suit toujours ce chemin : **branche de tâche → PR → `develop` → suppression de la branche**.

## Règles absolues

- Ne jamais travailler ni committer sur `develop` ou `main`. Ne jamais pousser sur `main`.
- Ne jamais réécrire l'historique (`rebase` d'une branche déjà poussée, `push --force`, `reset --hard`).
- Ne fusionner qu'avec une CI au vert **et** l'accord de l'utilisateur.
- Ne supprimer la branche qu'après avoir vérifié que la fusion dans `develop` est réussie.
- Commits et PR au nom de l'utilisateur uniquement, sans ligne `Co-Authored-By`. L'usage d'un assistant IA est noté dans `docs/ai-collaboration.md`.
- Ne pas fermer l'issue ici : c'est `close-milestone` qui ferme les issues, après vérification.

## Étape 0 : contexte

```bash
REPO=$(gh repo view --json nameWithOwner --jq .nameWithOwner)
BRANCH=$(git branch --show-current)
git status --short
```

- Si `BRANCH` vaut `develop` ou `main` : **s'arrêter**. Le travail doit être sur une branche de tâche. Proposer de créer la branche avec `create-milestone` (étape 8), puis d'y déplacer les modifications non commitées.
- Retrouver le numéro de l'issue `N` : dans le nom de la branche (`feature/be-12-…` → 12) ou avec `gh issue develop --list`. S'il est introuvable, le demander.
- Lire l'issue (`gh issue view N --repo "$REPO"`) : ses critères d'acceptation guident la vérification.

## Étape 1 : commits

S'il reste des modifications non commitées, les montrer (`git status`, `git diff --stat`) et demander quoi inclure. Ajouter les fichiers **un par un** ou par dossier, jamais `git add -A` à l'aveugle. Vérifier que rien de sensible n'est inclus (`.env`, jetons, `node_modules`, builds). Messages au format du projet : `feat(fe): …`, `fix(api): …`, `docs: …`, `chore: …`.

## Étape 2 : à jour avec develop

```bash
git fetch origin develop
git merge --no-edit origin/develop     # fusion, pas de rebase : l'historique poussé ne change pas
```

En cas de conflit : s'arrêter, lister les fichiers en conflit et demander comment les résoudre. Ne jamais choisir une version à l'aveugle.

## Étape 3 : vérifications

Appliquer le skill `run-checks` à la partie touchée. Si la tâche touche l'API, appliquer aussi `api-contract-check`. Vérifier un par un les critères d'acceptation de l'issue. Si quelque chose échoue, s'arrêter et rapporter.

## Étape 4 : pousser et ouvrir la PR

```bash
git push -u origin "$BRANCH"
gh pr create --repo "$REPO" --base develop --head "$BRANCH" \
  --title "<type(portée): résumé>" --milestone "<milestone de l'issue>" \
  --body "$(cat pr.md)"
```

Corps de la PR : contexte, changements, vérifications réalisées (résultats réels de l'étape 3), et la ligne `Closes #N`.

## Étape 5 : CI et fusion

```bash
gh pr checks <pr> --repo "$REPO" --watch
gh pr view <pr> --repo "$REPO" --json mergeable,mergeStateStatus
```

- Un check en échec : lire le journal (`gh run view <id> --log-failed`), rapporter, corriger sur la même branche, puis revenir à l'étape 3.
- Tout au vert et `MERGEABLE` : montrer le résumé et **demander l'accord** de l'utilisateur. Si le binôme doit relire, s'arrêter ici.
- Après accord :
  ```bash
  gh pr merge <pr> --repo "$REPO" --merge      # sans --delete-branch : on vérifie d'abord
  ```

## Étape 6 : vérifier la fusion, puis supprimer la branche

```bash
git fetch origin develop
git rev-list --count origin/develop.."$BRANCH"   # doit valoir 0
gh pr view <pr> --repo "$REPO" --json state --jq .state   # MERGED
```

Seulement si les deux conditions sont vraies :

```bash
git switch develop && git merge --ff-only origin/develop
git push origin --delete "$BRANCH"
git branch -d "$BRANCH"
```

## Rapport final

PR (numéro, lien, commit de fusion), résultats des vérifications, branche supprimée. Rappeler que l'issue reste ouverte jusqu'à `close-milestone`, et qu'une place est maintenant libre pour démarrer une nouvelle tâche (au plus 2 issues en cours).
