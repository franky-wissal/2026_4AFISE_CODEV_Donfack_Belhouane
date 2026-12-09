# Skill – Connexion et push vers GitHub (Hotel Empire)

## Description
Ce skill documente la procédure complète pour connecter un dépôt local à GitHub, effectuer un commit, pousser les modifications, et créer les milestones du projet HOTEL EMPIRE.

## Quand utiliser ce skill
- Lors de la première mise en ligne du projet sur GitHub
- Après avoir créé ou modifié des fichiers locaux (schéma Prisma, milestones, etc.)
- Pour pousser une branche feature vers le dépôt distant
- Pour créer les milestones M0–M7 sur l'interface GitHub

---

## Prérequis

### 1. Git installé
Vérifier que Git est disponible :

```powershell
git --version
```

Si Git n'est pas dans le PATH, utiliser le chemin complet sur Windows :

```powershell
"C:\Program Files\Git\bin\git.exe" --version
```

### 2. Accès au dépôt GitHub
- Dépôt : `https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane`
- Authentification requise (nom d'utilisateur + Personal Access Token ou mot de passe)

---

## Procédure étape par étape

### Étape 1 – Se placer dans le dossier du projet

```powershell
cd "H:\Home\Documents\2026_4AFISE_CODEV_Donfack_Belhouane"
```

Ou selon le chemin réel du projet.

### Étape 2 – Vérifier l'état du dépôt Git

```powershell
git status
git remote -v
git branch -a
```

Si le dépôt n'est pas encore initialisé :

```powershell
git init
```

### Étape 3 – Créer un .gitignore (si absent)

Créer un fichier `.gitignore` à la racine pour exclure les fichiers sensibles et inutiles :

```text
# Environment variables (never commit secrets)
.env
.env.local

# Dependencies
node_modules/
.pnp
.pnp.js

# Build outputs
/dist
/.next
/out
/build

# IDE
.vscode/
.idea/
*.swp
*.swo
*~

# OS
.DS_Store
Thumbs.db

# Logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Test coverage
coverage/
.nyc_output/

# Misc
*.tsbuildinfo
*.local
```

> **Important** : ne jamais commiter le fichier `.env` contenant les secrets (DATABASE_URL, JWT_SECRET, etc.).

### Étape 4 – Configurer Git (première fois seulement)

```powershell
git config --global user.name "Votre Nom"
git config --global user.email "votre.email@example.com"
```

### Étape 5 – Lier le dépôt distant

```powershell
git remote add origin https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane.git
```

Si le remote existe déjà, le supprimer puis recréer :

```powershell
git remote remove origin
git remote add origin https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane.git
```

### Étape 6 – Ajouter les fichiers et committer

```powershell
git add .
git commit -m "feat: description des modifications"
```

Exemple réel utilisé dans ce projet :

```powershell
git commit -m "feat: add Prisma schema, migrations, .gitignore, components folder, and update milestones M1-M7"
```

### Étape 7 – Pousser sur GitHub

```powershell
git push -u origin <nom-de-la-branche>
```

Exemple :

```powershell
git push -u origin feature/hotel-operations
```

> **Note** : Git peut demander une authentification (utilisateur GitHub + Personal Access Token). Le mot de passe du compte GitHub ne fonctionne pas directement pour `git push` ; il faut un Personal Access Token (PAT) généré dans les paramètres GitHub > Developer settings > Personal access tokens.

### Étape 8 – Vérifier le push

```powershell
git status
git log --oneline -5
```

Aller sur `https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane` pour confirmer que les fichiers apparaissent.

---

## Création des milestones sur GitHub

Les milestones ne peuvent pas être créées via la ligne de commande Git. Il faut les créer manuellement sur l'interface web :

1. Aller sur : `https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane/milestones`
2. Cliquer sur **New milestone**
3. Remplir le titre et la description pour chaque milestone

### Liste des milestones à créer

| Milestone | Statut | Description |
|-----------|--------|-------------|
| M0 – Repository Audit and Requirements | Completed | Documents fondateurs (architecture, domain-model, api-contracts, git-workflow, etc.) |
| M1 – Common Architecture and Domain Model | Completed | Package `shared/`, schéma Prisma, structure des dossiers |
| M2 – Backend and Hotel Operations | Completed | Backend NestJS complet (domain, application, infrastructure, presentation) |
| M3 – Frontend and 2D Environment | In Progress | Next.js, React, Phaser 3, client API, WebSocket |
| M4 – Simulation and Integration | Planned | Boucle de tick, GameState, événements aléatoires, WebSocket Gateway |
| M5 – Gamification and Scoring | Planned | Système de scoring, objectifs quotidiens, équilibrage économique |
| M6 – Testing and Quality Assurance | Planned | Tests unitaires, intégration, E2E Playwright, CI/CD GitHub Actions |
| M7 – Docker, Report and Final Delivery | Planned | docker-compose.yml, rapport final, tag v1.0.0, merge main |

Le contenu détaillé de chaque milestone se trouve dans les fichiers locaux :
`milestones/M0/README.md` à `milestones/M7/README.md`

---

## Dépannage courant

### Problème : `git` n'est pas reconnu
**Solution :** Utiliser le chemin complet :
```powershell
"C:\Program Files\Git\bin\git.exe" <commande>
```

Ou ajouter `C:\Program Files\Git\bin` au PATH système.

### Problème : Authentification rejetée lors du push
**Solution :** Créer un Personal Access Token sur GitHub :
1. Se connecter sur github.com
2. Settings > Developer settings > Personal access tokens > Fine-grained tokens
3. Générer un token avec accès au dépôt
4. Utiliser ce token comme mot de passe lors du `git push`

### Problème : Branche déjà existante sur le distant
**Solution :**
```powershell
git pull origin <branche> --rebase
git push origin <branche>
```

### Problème : Fichiers trop volumineux
Si le push échoue à cause de fichiers trop gros, les ajouter à `.gitignore` et refaire :
```powershell
git rm --cached <fichier>
git add .
git commit -m "fix: remove large files from tracking"
git push origin <branche>
```

---

## Fichiers créés lors de cette procédure (exemple réel)

- `backend/prisma/schema.prisma` – Schéma Prisma complet (13 modèles)
- `backend/prisma/migrations/001_init/migration.sql` – Migration initiale
- `frontend/components/.gitkeep` – Dossier components
- `.gitignore` – Exclusions Git
- `milestones/M1/README.md` à `M7/README.md` – Documentation des milestones mise à jour
- `.env` – Variables d'environnement (NON commité)

---

## Commandes récapitulatives (copier-coller rapide)

```powershell
cd "H:\Home\Documents\2026_4AFISE_CODEV_Donfack_Belhouane"
git add .
git commit -m "feat: votre message de commit"
git push -u origin feature/hotel-operations
```
