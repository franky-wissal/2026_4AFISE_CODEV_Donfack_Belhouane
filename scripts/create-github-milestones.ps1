# ==============================================================================
# Script de création / synchronisation des milestones GitHub - HOTEL EMPIRE
# ------------------------------------------------------------------------------
# Dépôt : franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane
# Objectif : Créer les milestones M0 à M7 sur GitHub SANS créer de doublons.
# Prérequis : GitHub CLI (`gh`) installé et authentifié (`gh auth login`)
#
# Utilisation :
#   pwsh scripts/create-github-milestones.ps1
#   ou (PowerShell 5.1) : powershell -ExecutionPolicy Bypass -File scripts/create-github-milestones.ps1
# ==============================================================================

# --- Configuration du dépôt ---------------------------------------------------
$OWNER = "franky-wissal"
$REPO  = "2026_4AFISE_CODEV_Donfack_Belhouane"
$API_BASE = "repos/$OWNER/$REPO"

Write-Host "==============================================" -ForegroundColor Cyan
Write-Host "  HOTEL EMPIRE - Création des milestones GitHub" -ForegroundColor Cyan
Write-Host "  Dépôt : $OWNER/$REPO" -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host ""

# --- Vérification que `gh` est installé et authentifié ------------------------
$ghPath = Get-Command gh -ErrorAction SilentlyContinue
if (-not $ghPath) {
    Write-Host "ERREUR : `gh` CLI n'est pas installé." -ForegroundColor Red
    Write-Host "Installez-le depuis https://cli.github.com/ puis exécutez `gh auth login`." -ForegroundColor Yellow
    exit 1
}

$authStatus = gh auth status 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERREUR : `gh` n'est pas authentifié." -ForegroundColor Red
    Write-Host "Exécutez : gh auth login" -ForegroundColor Yellow
    exit 1
}

Write-Host "✅ gh CLI disponible et authentifié" -ForegroundColor Green
Write-Host ""

# --- Fonction : vérifier si une milestone existe déjà -------------------------
function Test-MilestoneExists {
    param([string]$Title)
    $result = gh api "$API_BASE/milestones" --jq ".[].title" 2>$null
    if ($result -contains $Title) {
        return $true
    }
    return $false
}

# --- Fonction : créer une milestone -------------------------------------------
function New-Milestone {
    param([string]$Title, [string]$State, [string]$Description)
    Write-Host "Création de la milestone : $Title ..." -ForegroundColor Yellow
    $output = gh api "$API_BASE/milestones" `
        -f title="$Title" `
        -f state="$State" `
        -f description="$Description" 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   ✅ Créée : $Title" -ForegroundColor Green
    } else {
        Write-Host "   ❌ Échec : $Title" -ForegroundColor Red
        Write-Host $output -ForegroundColor Red
    }
}

# --- Fonction : afficher l'état d'une milestone existante ---------------------
function Show-MilestoneStatus {
    param([string]$Title)
    Write-Host "   ⏭️  Déjà existante : $Title (ignorée pour éviter les doublons)" -ForegroundColor Gray
}

# --- Définition des milestones -----------------------------------------------
# Chaque entrée : Titre | État | Description (multiligne)
$milestones = @()

$milestones += [PSCustomObject]@{
    Title   = "M0 – Repository Audit and Requirements"
    State   = "closed"
    Description = @"
## Objectifs
- Audit de l'état du dépôt existant
- Confirmer le principe : un seul dépôt partagé, une seule base de données
- Créer les documents fondateurs (architecture, modèle de domaine, contrats API, workflow Git, responsabilités, stratégie de tests, collaboration IA)
- Définir la roadmap M1–M7

## Tâches
- [x] Audit du dépôt : confirmer l'état initial (aucun code existant)
- [x] Créer docs/architecture.md – Clean Architecture, stack technique, découpage en couches
- [x] Créer docs/domain-model.md – 12 entités partagées, enums, règles métier
- [x] Créer docs/api-contracts.md – 15 groupes d'endpoints, format d'erreur, validation
- [x] Créer docs/git-workflow.md – modèle de branches, convention de commits, règles PR
- [x] Créer docs/team-responsibilities.md – Répartition Dev 1 / Dev 2 / partagé
- [x] Créer docs/testing-strategy.md – tests unitaires, d'intégration, E2E, couverture
- [x] Créer docs/ai-collaboration.md – processus 8 étapes, configuration des agents IA
- [x] Créer les dossiers milestones/M0 à M7
- [x] Préparer le document de passation pour les deux développeurs

## Critères d'acceptation
- [x] Tous les 7 documents requis existent sous docs/
- [ ] Le modèle de domaine définit ≥ 12 entités avec attributs, relations, identifiants
- [ ] Les contrats API définissent endpoints, méthodes, requêtes/réponses, format d'erreur, validation
- [ ] Le workflow Git définit branches, règles, convention de commits
- [ ] Les responsabilités de l'équipe sont clairement réparties entre Dev 1 et Dev 2
- [ ] La stratégie de tests couvre les tests unitaires, d'intégration et E2E
- [ ] Le processus de collaboration IA est documenté (8 étapes)

## Statut
Completed – documents fondateurs créés, validation humaine en attente par les deux développeurs

## Preuves de validation
- docs/architecture.md
- docs/domain-model.md
- docs/api-contracts.md
- docs/git-workflow.md
- docs/team-responsibilities.md
- docs/testing-strategy.md
- docs/ai-collaboration.md
"@
}

$milestones += [PSCustomObject]@{
    Title   = "M1 – Common Architecture and Domain Model"
    State   = "closed"
    Description = @"
## Objectifs
- Valider et finaliser l'architecture commune (Clean Architecture, stack technique)
- Valider et finaliser le modèle de domaine partagé (12 entités, enums, règles métier)
- Créer le package TypeScript partagé (shared/)
- Créer le schéma Prisma correspondant au modèle de domaine
- Créer la structure du dépôt (frontend/, backend/, shared/, docs/, tests/, rapport/)

## Tâches (Partagé)
- [x] Les deux développeurs ont révisé et signé docs/architecture.md
- [x] Les deux développeurs ont révisé et signé docs/domain-model.md
- [x] Créer le package shared/ avec entities.ts, enums.ts, dtos.ts, validation.ts
- [x] Créer backend/prisma/schema.prisma correspondant au modèle de domaine
- [x] Créer backend/prisma/migrations/001_init/migration.sql
- [x] Créer la structure de répertoires (dossiers vides + .gitkeep)
- [x] Configurer les références TypeScript (frontend, backend, shared)
- [x] Créer .env.example avec les variables d'environnement requises
- [x] Créer .gitignore

## Critères d'acceptation
- [x] Les deux développeurs ont signé l'architecture et le modèle de domaine
- [x] Les types shared/ se compilent sans erreur
- [x] Le schéma Prisma passe `prisma validate`
- [x] La structure des dossiers correspond à docs/architecture.md section 9
- [x] .env.example liste toutes les variables requises

## Tests
- [x] `npx prisma validate` passe
- [x] Compilation TypeScript (`tsc --noEmit`) passe sur shared/

## Statut
Completed – architecture et modèle de domaine finalisés, implémentation backend en cours (M2)

## Preuves de validation
- docs/architecture.md
- docs/domain-model.md
- shared/ package (entities.ts, enums.ts, dtos.ts, validation.ts, index.ts)
- backend/prisma/schema.prisma
- backend/prisma/migrations/001_init/migration.sql
- backend/src/ (domain, application, infrastructure, presentation)
"@
}

$milestones += [PSCustomObject]@{
    Title   = "M2 – Backend and Hotel Operations"
    State   = "closed"
    Description = @"
## Objectifs
- Implémenter le backend domain layer (entités, value objects, règles métier, interfaces de repositories)
- Implémenter le backend application layer (use cases pour réservations, check-in/check-out, employés, finances)
- Implémenter le backend infrastructure layer (repositories Prisma, PostgreSQL)
- Implémenter le backend presentation layer (contrôleurs NestJS selon les contrats API)
- Implémenter les opérations hôtelières : chambres, réservations, employés, tâches, services, plaintes, transactions financières

## Tâches (Développeur 1 lead, Développeur 2 révise les contrats partagés)
- [x] backend/src/domain/ entités et value objects
- [x] backend/src/domain/ interfaces de repositories
- [x] backend/src/application/ use cases (book, cancel, check-in, check-out, assign task, complete task, record transaction, daily close)
- [x] backend/src/infrastructure/ repositories Prisma + mappers
- [x] backend/src/presentation/ contrôleurs NestJS (tous les endpoints /api)
- [x] Tests unitaires backend (domain + use cases, >80% couverture)
- [x] Migrations Prisma appliquées

## Critères d'acceptation
- [x] Tous les endpoints API de docs/api-contracts.md implémentés
- [x] Les transitions d'état des chambres appliquées par le domain
- [x] Le cycle de vie des réservations appliqué par le domain
- [x] Les transactions financières utilisent des centimes entiers
- [x] La suite de tests backend passe (>80% couverture sur domain/application)
- [x] L'API retourne le format d'erreur standard

## Tests
- backend/tests/domain/ – règles métier des entités
- backend/tests/application/ – tests des use cases
- backend/tests/integration/ – tests d'API contre la base de test

## Statut
Completed – backend NestJS implémenté et poussé sur `main`

## Preuves de validation
- PR mergée dans develop puis main
- backend/prisma/schema.prisma (schéma Prisma créé, conforme au modèle de domaine)
- backend/prisma/migrations/001_init/migration.sql (migration initiale créée)
- Rapport de couverture de tests
- Vérification manuelle des endpoints API
"@
}

$milestones += [PSCustomObject]@{
    Title   = "M3 – Frontend and 2D Environment"
    State   = "open"
    Description = @"
## Objectifs
- Créer le frontend Next.js + React + Tailwind CSS
- Intégrer Phaser 3 pour l'environnement 2D top-down
- Rendre les zones de l'hôtel : réception, chambres, restaurant, housekeeping, maintenance, staff
- Implémenter les tableaux de bord React (occupation, revenus, satisfaction, réputation)
- Connecter le frontend à l'API backend via un client typé

## Tâches (Développeur 2 lead, Développeur 1 révise les contrats partagés)
- [x] frontend/ Next.js App Router configuré
- [x] Tailwind CSS configuré
- [x] Phaser 3 intégré (scènes Boot, Menu, HotelMap, Dashboard)
- [x] Carte de l'hôtel : chambres, lobby, restaurant, housekeeping, maintenance, staff
- [x] Client API typé consommant shared/dtos.ts et docs/api-contracts.md
- [x] Client WebSocket pour la communication temps réel
- [ ] Compléter les composants React (dashboards, formulaires, modales, notifications)
- [ ] Tests unitaires frontend (Vitest + React Testing Library, >80% couverture)
- [ ] Tests scènes Phaser

## Critères d'acceptation
- [ ] Phaser rend un hôtel 2D top-down avec toutes les zones
- [ ] Les tableaux de bord React affichent les données de l'API
- [ ] Le frontend consomme les contrats API sans redéfinir les types
- [ ] Aucune logique métier dans le frontend (délégue à l'API)
- [ ] La suite de tests frontend passe (>80% couverture)

## Tests
- frontend/tests/components/ – tests composants React
- frontend/tests/phaser/ – tests scènes Phaser
- frontend/tests/lib/ – tests client API

## Statut
In Progress – structure créée, composants React à compléter

## Preuves de validation
- PR mergée dans develop puis main
- Captures d'écran de la carte Phaser et des tableaux de bord React
- Rapport de couverture de tests
"@
}

$milestones += [PSCustomObject]@{
    Title   = "M4 – Simulation and Integration"
    State   = "open"
    Description = @"
## Objectifs
- Implémenter la boucle de tick du backend (avancement du temps, cycle jour/nuit)
- Gérer le GameState (jour actuel, pause, vitesse, dernier tick)
- Générer des événements aléatoires (fuite de canalisation, panne d'ascenseur, coupure de courant, etc.)
- Synchroniser l'état du jeu via WebSocket (canaux game:tick, game:event, game:action, game:state)
- Intégrer frontend et backend pour le rendu temps réel de l'hôtel 2D

## Tâches (Partagé)
- [ ] Implémenter le moteur de simulation backend (ticks périodiques)
- [ ] Implémenter le repository et le use case GameState
- [ ] Implémenter le use case TriggerRandomEvent
- [ ] Configurer le WebSocket Gateway NestJS (Socket.io)
- [ ] Connecter le client WebSocket frontend au backend
- [ ] Synchroniser l'état des chambres et des employés entre backend et frontend
- [ ] Tests d'intégration frontend + backend

## Critères d'acceptation
- [ ] La boucle de tick fonctionne et avance le temps simulé
- [ ] Les événements aléatoires se déclenchent et impactent l'hôtel
- [ ] Le WebSocket pousse les mises à jour de state au frontend
- [ ] Le frontend affiche les données temps réel du backend
- [ ] Aucune logique métier dans le frontend

## Tests
- Tests d'intégration simulation (ticks, événements)
- Tests WebSocket (connexion, déconnexion, réconciliation d'état)

## Statut
Planned – à démarrer après M3

## Preuves de validation
- Code du moteur de simulation
- Captures d'écran du frontend connecté au backend
- Tests d'intégration passés
"@
}

$milestones += [PSCustomObject]@{
    Title   = "M5 – Gamification and Scoring"
    State   = "open"
    Description = @"
## Objectifs
- Implémenter le système de scoring (score, niveau, réputation, satisfaction, rentabilité)
- Définir les objectifs quotidiens et le système de progression
- Équilibrer les paramètres économiques (prix, coûts, salaires, événements aléatoires)
- Afficher le scoring dans le frontend (tableau de bord)

## Tâches (Partagé avec Game Designer et Game Balancer)
- [ ] Implémenter le use case Scoring (calcul de score, niveau, réputation)
- [ ] Définir les objectifs quotidiens et leur suivi
- [ ] Équilibrer les paramètres économiques du jeu
- [ ] Intégrer le scoring dans le frontend (affichage des métriques)
- [ ] Tester différents scénarios de jeu (débutant, intermédiaire, expert)

## Critères d'acceptation
- [ ] Le score se calcule correctement selon les actions du joueur
- [ ] Le niveau progresse selon le score accumulé
- [ ] La réputation impacte le gameplay
- [ ] Le tableau de bord affiche toutes les métriques de scoring
- [ ] L'équilibrage permet une expérience juste et intéressante

## Tests
- Tests du use case Scoring
- Tests de scénarios de jeu (équilibrage)

## Statut
Planned – à démarrer après M4

## Preuves de validation
- Code du système de scoring
- Tableau d'équilibrage des paramètres
- Captures d'écran du tableau de bord scoring
"@
}

$milestones += [PSCustomObject]@{
    Title   = "M6 – Testing and Quality Assurance"
    State   = "open"
    Description = @"
## Objectifs
- Compléter les tests unitaires backend (Jest + Supertest, >80% couverture sur domain/application)
- Compléter les tests frontend (Vitest + React Testing Library, >80% couverture)
- Compléter les tests Phaser (scènes et logique de simulation)
- Exécuter les tests E2E (Playwright) sur des flux complets
- Intégrer la CI/CD (GitHub Actions)

## Tâches (Partagé)
- [ ] Compléter backend/tests/domain/ – tests des entités et règles métier
- [ ] Compléter backend/tests/application/ – tests des use cases
- [ ] Compléter backend/tests/integration/ – tests d'API contre base de test
- [ ] Compléter frontend/tests/components/ – tests React
- [ ] Compléter frontend/tests/phaser/ – tests scènes Phaser
- [ ] Compléter tests/e2e/ – flux complets frontend + backend
- [ ] Configurer GitHub Actions CI (backend + frontend + Docker)
- [ ] Atteindre >80% de couverture de tests

## Critères d'acceptation
- [ ] >80% couverture sur backend domain/application
- [ ] >80% couverture sur frontend components
- [ ] Tous les tests E2E passent
- [ ] La CI passe sur chaque push sur develop et main
- [ ] Rapport de couverture généré

## Tests
- backend/tests/ – unitaires et d'intégration
- frontend/tests/ – unitaires React et Phaser
- tests/e2e/ – E2E Playwright

## Statut
Planned – à démarrer après M5

## Preuves de validation
- Rapports de couverture de tests
- Logs CI GitHub Actions
- Captures d'écran des tests E2E passés
"@
}

$milestones += [PSCustomObject]@{
    Title   = "M7 – Docker, Report and Final Delivery"
    State   = "open"
    Description = @"
## Objectifs
- Configurer Docker + Docker Compose pour la pile complète (db, backend, frontend)
- Variables d'environnement via .env (non commitées)
- Rapport final du projet dans rapport/
- Livraison finale : branche main stable, tous les jalons complétés
- Validation des jalons par les deux développeurs

## Tâches (Partagé)
- [x] docker-compose.yml : db (PostgreSQL), backend (NestJS), frontend (Next.js)
- [x] .env.example avec toutes les variables requises
- [x] Dockerfiles pour backend et frontend
- [x] README.md : installation, exécution, tests
- [ ] Compléter rapport/ final report
- [ ] Merger develop → main (avec tag)
- [ ] Les deux développeurs signent M7

## Critères d'acceptation
- [ ] `docker compose up` démarre la pile complète avec succès
- [ ] Tous les services communiquent via les variables d'environnement
- [ ] README.md permet à un nouveau développeur de cloner et lancer l'app
- [ ] rapport/ rapport final livré
- [ ] Branche main stable avec tag (ex: v1.0.0)
- [ ] Les deux développeurs signent

## Tests
- La suite de tests complète tourne dans Docker
- Test de fumée `docker compose up`

## Statut
Planned – à démarrer après M6

## Preuves de validation
- docker-compose.yml
- README.md
- rapport/ rapport final
- Tag main (ex: v1.0.0)
- Signature des deux développeurs
"@
}

# --- Création / synchronisation ------------------------------------------------
Write-Host "Traitement de $($milestones.Count) milestones..." -ForegroundColor Cyan
Write-Host ""

foreach ($m in $milestones) {
    if (Test-MilestoneExists -Title $m.Title) {
        Show-MilestoneStatus -Title $m.Title
    } else {
        New-Milestone -Title $m.Title -State $m.State -Description $m.Description
    }
}

Write-Host ""
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host "  Traitement terminé." -ForegroundColor Cyan
Write-Host "  Vérifiez sur : https://github.com/$OWNER/$REPO/milestones" -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan
