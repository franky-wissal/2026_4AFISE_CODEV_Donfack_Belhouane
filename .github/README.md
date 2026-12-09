# Configuration GitHub – HOTEL EMPIRE

Ce dossier contient la configuration CI/CD et les templates de contribution pour le dépôt GitHub.

## Contenu

| Chemin | Description |
|--------|-------------|
| `.github/workflows/ci.yml` | Pipeline d'intégration continue (tests backend + frontend) |
| `.github/workflows/docker.yml` | Build et push des images Docker |
| `.github/pull_request_template.md` | Template de Pull Request |
| `.github/issue_templates/bug_report.md` | Template de rapport de bug |
| `.github/issue_templates/feature_request.md` | Template de demande de fonctionnalité |

## Règles
- Toute PR vers `develop` doit déclencher les tests CI
- Toute PR vers `main` nécessite l'approbation des deux développeurs
- Pas de push forcé sur `main` ou `develop`