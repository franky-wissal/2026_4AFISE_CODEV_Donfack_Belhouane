# HOTEL EMPIRE — Rapport final (CODEV 4AFISE)

> **Vidéo de démonstration (90–120 s, audio des 2 membres) :** [À RENSEIGNER — URI de la vidéo]

- **Projet :** HOTEL EMPIRE — Smart Hospitality Manager (serious game 2D de gestion hôtelière)
- **Équipe :** Donfack (Développeur 1 — Backend) · Belhouane (Développeur 2 — Frontend / Jeu)
- **Dépôt :** https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane (dépôt unique, version finale : branche `main` ; la release `v1.0-rendu` est antérieure à l'intégration)
- **Stack :** Next.js 14 / React 18 / Phaser 3 / Tailwind CSS · NestJS 10 / Prisma 5 / PostgreSQL 15 · Docker Compose · GitHub Actions (CI)
- **État livré :** le jeu est jouable **en ligne** avec un compte : chaque action est rejouée et enregistrée par le backend, puis stockée dans PostgreSQL. Il reste jouable sans backend, en mode démo local. Le détail de ce qui est terminé, partiel ou non réalisé est au §6.

---

## 1. Règles du jeu

### But
Le joueur incarne la **directrice d'un hôtel** vu de dessus. L'objectif est de faire grandir l'établissement en maintenant l'équilibre entre **trésorerie**, **satisfaction des clients** et **réputation** (étoiles), sans tomber en faillite.

### Boucle de jeu (une journée)
- **07:00** : début de journée. Les clients ayant réservé arrivent dans la fenêtre d'accueil (08:30–19:30, premier client tutoriel à 07:40 le jour 1). Les départs passent au comptoir le matin (07:30–10:30).
- **Accueil / séjour** : le joueur accueille le client, vérifie une chambre propre correspondant au besoin, remet la clé, accompagne le client, puis répond aux demandes pendant le séjour (serviettes, oreiller, eau, information, réparation, plainte, changement de chambre, repas quand le restaurant est ouvert).
- **Ménage / inspection** : après le départ, la chambre est remise en état (lit, serviettes, sanitaires, surfaces, produits, poubelles, réparation si besoin) puis inspectée avant d'être remise en vente.
- **Gestion** : depuis le bureau, le joueur recrute/planifie le personnel, achète des fournitures, lance des travaux (nouvelles chambres, extension couloir, restaurant, étage, équipements/décoration) et suit les finances.
- **23:00** : fin de journée. Bilan quotidien (revenus, charges par chambre, salaires, réputation) puis sauvegarde (sur le serveur en ligne, dans le navigateur en mode démo).

### Règles économiques et de simulation (valeurs de `shared/sim/rules.ts`)
- **Départ :** 1 500 € en caisse, 2 étoiles, réputation 40/100, 8 kits de linge, 10 consommables.
- **Chambres / tarifs nuit :** Standard 90 € (capacité de base), Supérieure 140 €, Suite 240 €. Les travaux de chambre coûtent 1 200 € (Standard) / 2 500 € (Suite) et ajoutent +10 €/jour de charges ; une chambre construite est disponible le lendemain.
- **Coûts :** 10 €/jour de charges par chambre construite ; lavage linge 4 € (2 € avec buanderie équipée) ; lot linge 4 kits/40 € ; lot produits 10 unités/30 € ; compensation client non logé 90 €.
- **Personnel (recrutement + salaire/jour, selon rôle/niveau) :** réceptionniste (250 €/100 €), femme de chambre (200 €/85 €), groom (150 €/70 €, niv. 2), serveur (200 €/80 €) et cuisinier (300 €/110 €, niv. 3 + restaurant), agent d'entretien (200 €/85 €, niv. 4). Fatigue en service, repos au coin staff (fatigue divisée par 2), indemnité licenciement = 1 jour de salaire.
- **Satisfaction client (0–100, départ 70) :** baisse en attente (-1 périodique au comptoir/salon, -15 si patience épuisée), bonus chambre parfaite +10, préférence respectée +5, accompagnement +5, demande traitée à temps +8 / en retard -5 / expirée -15, plainte excusée +5 / geste commercial +15 / ignorée -20, changement de chambre +12, repas servi +6. Pourboire 5 % si satisfaction ≥ 85 ; remise demandée si < 40.
- **Réputation / étoiles :** moyenne glissante sur 3 jours pondérée (satisfaction 50 %, propreté 30 %, service 20 %), variation max ±0,5 étoile/jour. La demande augmente avec les étoiles (`2 + 1,5 × (étoiles-1)`, +1 le week-end, ~70 % de réservations).
- **Progression / défaite :** niveaux atteints au score 0 / 1 500 / 4 000 / 8 000 / 14 000. **Faillite** si le solde reste négatif 2 jours consécutifs (écran de game over). Sauvegarde automatique.

## 2. Contrôles et interactions

| Entrée | Action |
|---|---|
| `ZQSD` / `WASD` / flèches | Déplacer la directrice dans l'hôtel (2D vue de dessus) |
| `E` | Interagir avec l'élément à portée / valider une action / continuer un dialogue |
| `T` | Changer la vitesse du temps (×1, ×2, ×4) |
| `Échap` | Pause / fermer un panneau ou un dialogue |
| Souris / clic | Navigation dans les panneaux d'interface (onglets, boutons, choix) |

**Interactions en jeu (exemples réels) :**
- **Réception (comptoir/registre/porte-clés)** : accueillir un client, attribuer une chambre adaptée et propre, remettre la clé, encaisser au départ, consulter les réservations/arrivées.
- **Chambres** : escorter le client, réaliser les tâches de ménage (gestes chronométrés : lit, serviettes, sanitaires, surfaces, etc.), inspecter, gérer une demande en chambre.
- **Bureau** : **terminal de gestion** (onglets Finances, Travaux et achats, Chambres, Fournitures, Serveur) et **planning du personnel** (recruter, affecter, repos/licenciement).
- **Salon / hall** : livre d'or (avis), tableau d'affichage (carnet des règles), propreté des zones communes.
- **Restaurant (après construction, niv. 3)** : cuisiner au fourneau, prendre le plat au passe, servir la table.
- **Pause** : reprendre, sauvegarder, consulter les commandes et le carnet des règles, régler les options, sauvegarder et quitter.
- **Écran titre** : créer un compte, se connecter, commencer une nouvelle partie ou continuer.

L'interface est en **français** (textes/hud/panneaux) ; le code et les identifiants techniques restent en anglais pour cohérence avec les contrats partagés.

## 3. Modélisation du domaine (entités et processus)

### Entités principales (modèle partagé, `docs/domain-model.md` / `shared/`)
Le domaine compte **14 entités** persistées côté backend (Prisma/PostgreSQL) : **Hotel**, **RoomType**, **Room**, **Reservation**, **Guest**, **Employee**, **EmployeeTask**, **Service**, **Complaint**, **FinancialTransaction**, **HotelDay**, **GameSession**, **Player**, **Construction** (plus l'état de jeu associé, *GameState*). 
- *Hotel* porte le contexte global (nom, étoiles, réputation, budget). *RoomType* définit capacité/prix de base ; *Room* l'instance physique (numéro, étage, statut, propreté).
- *Reservation* relie *Guest* et *Room* sur une période (statut métier : en attente → confirmée → enregistrée → terminée / annulée / no-show).
- *Employee* et *EmployeeTask* modélisent le personnel et le travail assigné (réception, ménage, maintenance, restaurant).
- *Service* / *Complaint* tracent les prestations et réclamations ; *FinancialTransaction* journalise les flux financiers (montants en centimes entiers) ; *HotelDay* agrège la clôture journalière ; *GameSession* la partie d'un joueur (*Player*) ; *Construction* les travaux et achats.

### Processus métier modélisés
1. **Réservation → check-in → séjour → check-out** : création/confirmation de réservation, contrôle d'une chambre disponible et propre, enregistrement du client, facturation (nuit, extras, remise/pourboire selon satisfaction), libération de la chambre.
2. **Cycle ménage** : chambre sale après départ → tâches (linge, sanitaires, surfaces, produits, poubelles) → inspection → chambre prête (`VACANT`).
3. **Traitement des demandes/réclamations** : demande client avec délai de patience → prise en charge (directrice ou employé) → effet sur satisfaction/score/réputation ; escalade si ignorée.
4. **Gestion RH** : recrutement (niveau/prérequis), affectation par rôle/poste, fatigue/repos, paie journalière.
5. **Économie & construction** : achat fournitures/équipements, travaux différés (livrés le lendemain), charges fixes, clôture de journée (`HotelDay` / transactions).
6. **Boucle de simulation** : avancement du temps, génération d'arrivées selon étoiles/jour, mise à jour satisfaction/réputation, condition de faillite.

### Architecture finale et intégration frontend/backend
Le moteur de règles est **unique et partagé** (`shared/sim/`, déterministe). Le navigateur l'exécute pour un jeu 2D fluide et met chaque action dans une file. Toutes les 2 s, il envoie les actions au backend (`POST /api/game-saves/:id/commands`), qui les **rejoue sur son propre état** et compare une empreinte du résultat. Il enregistre ensuite, dans une seule transaction, l'état complet et les tables de l'hôtel (chambres, clients, réservations, personnel, tâches, réclamations, transactions, travaux, journées).

- **Le serveur fait foi** : il n'accepte ni état, ni montant, ni score venant du navigateur. En cas d'écart (409), le jeu recharge la partie du serveur.
- **Coupure réseau** : le jeu continue, les actions partent dès le retour du serveur, et un lot renvoyé n'est appliqué qu'une fois.
- **Comptes** : mots de passe hachés (bcrypt), jetons JWT ; toute écriture exige un jeton.
- **Temps réel** : une gateway Socket.IO prévient les autres appareils du joueur ; le dernier appareil ouvert garde la partie.

## 4. Système de score

Le score récompense la qualité de service et pénalise les échecs (valeurs de `shared/sim/rules.ts`) :

| Action | Points |
|---|---:|
| Check-in réussi | +50 (+25 si rapide) |
| Chambre nettoyée / inspection parfaite | +40 / +20 |
| Demande traitée / traitée à temps | +30 / +15 |
| Plainte résolue | +40 |
| Check-out réussi | +60 (+1 par point de satisfaction au-dessus de 70) |
| Pré-affectation / WC nettoyé / poubelle hall / repas servi | +20 / +10 / +5 / +30 |
| Client non servi / chambre pas prête / réservation annulée | -100 / -40 / -120 |
| Demande expirée / départ manqué | -30 / -50 |

- **Délégation** : une tâche réalisée par un employé rapporte **50 %** des points (le joueur garde l'intérêt d'automatiser sans égaler l'action manuelle).
- **Niveaux** : paliers à **0, 1 500, 4 000, 8 000, 14 000** points (débloque rôles, travaux, extensions).
- **Évaluation (étoiles)** : note quotidienne = satisfaction (50 %) + propreté (30 %) + service (20 %), lissée sur 3 jours, max ±0,5 étoile/jour.
- **Défaite** : faillite après **2 jours consécutifs** de solde négatif.

## 5. Éléments de co-développement IA

- **Outils** (assistants IA en CLI, pour l'analyse, le code, les tests et la documentation) : **OpenCode** côté backend, CI et documentation initiale ; **Claude Code** côté frontend et jeu, puis pour l'intégration du 28/12/2026. L'usage de Claude Code est un écart à la consigne du sujet, déclaré ici.
- **Règles humaines** (cf. `AGENTS.md`) : besoin formulé par un membre de l'équipe, revue du diff avant commit, aucune action git destructive sans accord, aucun secret committé, logique métier maintenue en `domain/application`, contrats partagés modifiés uniquement avec accord des deux membres.
- **Processus visé** : besoin → proposition/implémentation assistée → revue humaine → vérifications (tests/build locaux + CI GitHub) → PR vers `develop`/`main` → merge après validation. Les PR mergées et la CI en sont la trace ; aucune revue croisée n'est enregistrée sur GitHub.
- **Traçabilité réelle (exemples vérifiables)** : PR #14 (mise au vert build/tests/migration/CI), #15/#17/#18 (Docker monorepo, scène de jeu), #19/#21 (jeu jouable M3.1→M3.10), #23 (alignement backend/contrat API), #24–#27 (workflow milestones/skills/READMEs), commit `bf525c9` (données API + WebSocket + couverture 80 % + tests scènes, CI develop verte), PR #29–#34 (nettoyage, README final, licence, release). L'intégration frontend/backend a été poussée directement sur `develop`, puis livrée sur `main` par PR. Détail factuel dans `docs/ai-collaboration.md`.
- **Encadrement dans le dépôt** : `AGENTS.md`, `.assistant/skills/` (repo-sync, run-checks, api-contract-check, finish-task, etc.), workflows `.github/workflows/ci.yml` et `docker.yml`.
- **Limites assumées** : les 4 fiches de décision d'architecture prévues ne sont pas rédigées (justifications dans `docs/architecture.md` §2) ; l'intégration du 28/12/2026 (contrat d'API, `shared/`, schéma Prisma) reste à relire par les deux membres ; seules les traces vérifiables (commits/PR/CI) sont citées.

## 6. État des fonctionnalités et tests

| État | Fonctionnalités |
|---|---|
| **Terminé** | Jeu 2D complet (accueil, séjour, ménage, personnel, travaux, restaurant, étage, score, faillite) ; comptes ; partie en ligne, sauvegarde et reprise sur un autre appareil ; enregistrement en base des chambres, clients, réservations, personnel, finances, travaux et journées ; temps réel ; onglet « Serveur » du terminal ; Docker Compose |
| **Partiel** | API de gestion directe (hôtels sans partie) : utilisable par REST, sans écran dédié ; événements `reservation.created` et `task.assigned` connus du client mais jamais émis ; Suites sans décor propre (même aspect que les Standard) |
| **Non réalisé** | Route des types de chambre ; transfert d'une partie démo vers un compte ; mot de passe oublié ; classement ou multijoueur ; vidéo de démonstration (URI à renseigner) |

**Corrections notables :** le backend ne démarrait pas (alias de compilation et injection de dépendances) alors que ses tests unitaires passaient ; l'authentification acceptait tout ; le score, la satisfaction et l'occupation renvoyés étaient des valeurs fixes ; deux réservations pouvaient se chevaucher ; une réservation ne pouvait pas être confirmée.

**Tests exécutés le 28/12/2026 (poste local, Windows) :**

| Vérification | Résultat |
|---|---|
| Backend (Jest), dont 5 scénarios d'intégration sur PostgreSQL 15 | 64/64 |
| Frontend (Vitest), couverture des lignes 84,9 % (seuil 80 %) | 215/215 |
| Parcours joués dans Microsoft Edge (Playwright), dont 1 avec backend et base réels | 7/7 |
| Typage, lint, build de production, images Docker | sans erreur |
| Pile Docker Compose complète : compte, partie, redémarrage du backend en cours de jeu | reprise automatique |

Le scénario d'intégration principal joue 6 journées avec un robot : l'état du serveur est identique à celui du navigateur et les transactions enregistrées expliquent la trésorerie au centime. Non testé : autres navigateurs, charge avec de nombreux joueurs.

---

*Source : `rapport/rapport-final.md` ; le PDF en est l'export.*