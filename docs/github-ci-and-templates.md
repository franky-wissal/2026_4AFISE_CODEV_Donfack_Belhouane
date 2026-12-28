# Configuration GitHub – HOTEL EMPIRE

Le dossier [`.github/`](../.github) contient l'intégration continue et les modèles de contribution du dépôt.
*(Ce document était initialement `.github/README.md`, déplacé dans `docs/` afin de laisser GitHub afficher le [`README.md`](../README.md) racine sur la page d'accueil du dépôt.)*

## Contenu

| Chemin | Description |
|--------|-------------|
| `.github/workflows/ci.yml` | À chaque push sur `develop`, `main` ou `feature/*`, et à chaque PR vers `develop` ou `main` : typecheck et tests backend (avec PostgreSQL), tests et build frontend, puis build des images Docker |
| `.github/workflows/docker.yml` | À chaque push sur `main` et à chaque PR vers `main` : construit les images Docker pour vérifier les Dockerfiles. Elles ne sont **publiées** nulle part (aucun registre configuré) |
| `.github/pull_request_template.md` | Modèle de Pull Request |
| `.github/issue_templates/bug_report.md` | Modèle de rapport de bug |
| `.github/issue_templates/feature_request.md` | Modèle de demande de fonctionnalité |

## Règles

- Une PR ne se fusionne qu'avec une CI au vert.
- Les PR de tâche visent `develop`, contiennent `Closes #<numéro>` et sont rattachées au milestone de l'issue.
- `develop` → `main` uniquement par PR, quand un jalon est validé par les deux membres du binôme.
- Pas de push direct ni de push forcé sur `main` ou `develop`.
- Milestones et issues se gèrent sur GitHub, avec les skills `create-milestone`, `finish-task` et `close-milestone` (voir [`.assistant/README.md`](../.assistant/README.md)).

Détails : [`docs/git-workflow.md`](git-workflow.md).
