# Skills Claude Code du projet

Les milestones, issues et branches se gèrent **directement sur GitHub**. Il n'y a plus de fichier de suivi dans `docs/`.
Ces deux skills appliquent les règles imposées par le professeur. Claude Code les charge automatiquement depuis `.claude/skills/` quand on ouvre le dépôt.

| Skill | Quand l'utiliser | Invocation |
|---|---|---|
| [`create-milestone`](create-milestone/SKILL.md) | Au moment où l'on **commence réellement** un milestone | `/create-milestone` ou « on commence le milestone M4 » |
| [`close-milestone`](close-milestone/SKILL.md) | Quand le travail d'un milestone est **terminé** | `/close-milestone` ou « on a fini M4, on clôture » |

## Règles appliquées

- Au plus **2 milestones ouverts** (un par binôme). `create-milestone` refuse d'en créer un troisième.
- Un milestone et ses issues sont créés **au démarrage** du travail, jamais à l'avance. Pas d'issue fictive.
- Chaque milestone a un titre, une description, des objectifs et une échéance si elle est connue.
- Une branche par issue (`feature/…` ou `fix/…`) créée depuis `develop`, puis fusionnée dans `develop` par PR (`Closes #n`). Elle est supprimée après une fusion vérifiée.
- Pas de travail direct sur `develop`, pas de push sur `main`, pas de réécriture d'historique.
- Une issue n'est fermée qu'avec une preuve (PR fusionnée, critères remplis, tests au vert). Un milestone n'est fermé que si toutes ses issues sont fermées.

## Prérequis

- `gh` connecté au compte GitHub de la personne qui travaille (`gh auth status`).
- `git` configuré avec son identité. Pas de ligne `Co-Authored-By` dans les commits.
