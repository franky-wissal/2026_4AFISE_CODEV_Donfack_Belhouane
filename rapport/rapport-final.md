# HOTEL EMPIRE — Rapport final (CODEV 4AFISE)

> **Vidéo de démonstration (90–120 s, audio des 2 membres) :** [À RENSEIGNER — URI de la vidéo]

- **Projet :** HOTEL EMPIRE — Smart Hospitality Manager (serious game 2D de gestion hôtelière)
- **Équipe :** Donfack (Développeur 1 — Backend) · Belhouane (Développeur 2 — Frontend / Jeu)
- **Dépôt :** https://github.com/franky-wissal/2026_4AFISE_CODEV_Donfack_Belhouane (dépôt unique, branche de référence `main`, release `v1.0-rendu`)
- **Stack :** Next.js 14 / React 18 / Phaser 3 / Tailwind CSS · NestJS 10 / Prisma 5 / PostgreSQL 15 · Docker Compose · GitHub Actions (CI)
- **État livré (honnête) :** le jeu est **jouable en mode démo local** (moteur de simulation côté frontend, sauvegarde navigateur). Le backend REST (Clean Architecture, contrat `docs/api-contracts.md`) est implémenté et testé ; l'intégration complète (authentification, gateway WebSocket backend, formulaires d'écriture reliés à l'API) est documentée comme périmètre M4 restant.

---

## 1. Règles du jeu

### But
Le joueur incarne la **directrice d'un hôtel** vu de dessus. L'objectif est de faire grandir l'établissement en maintenant l'équilibre entre **trésorerie**, **satisfaction des clients** et **réputation** (étoiles), sans tomber en faillite.

### Boucle de jeu (une journée)
- **07:00** : début de journée. Les clients ayant réservé arrivent dans la fenêtre d'accueil (08:30–19:30, premier client tutoriel à 07:40 le jour 1). Les départs passent au comptoir le matin (07:30–10:30).
- **Accueil / séjour** : le joueur accueille le client, vérifie une chambre propre correspondant au besoin, remet la clé, accompagne le client, puis répond aux demandes pendant le séjour (serviettes, oreiller, eau, information, réparation, plainte, changement de chambre, repas quand le restaurant est ouvert).
- **Ménage / inspection** : après le départ, la chambre est remise en état (lit, serviettes, sanitaires, surfaces, produits, poubelles, réparation si besoin) puis inspectée avant d'être remise en vente.
- **Gestion** : depuis le bureau, le joueur recrute/planifie le personnel, achète des fournitures, lance des travaux (nouvelles chambres, extension couloir, restaurant, étage, équipements/décoration) et suit les finances.
- **23:00** : fin de journée. Bilan quotidien (revenus, charges par chambre, salaires, réputation) puis sauvegarde.

### Règles économiques et de simulation (valeurs de `frontend/features/game/sim/rules.ts`)
- **Départ :** 1 500 € en caisse, 2 étoiles, réputation 40/100, 8 kits de linge, 10 consommables.
- **Chambres / tarifs nuit :** Standard 90 € (capacité de base), Supérieure 140 €, Suite 240 €. Les travaux de chambre coûtent 1 200 € (Standard) / 2 500 € (Suite) et ajoutent +10 €/jour de charges ; une chambre construite est disponible le lendemain.
- **Coûts :** 10 €/jour de charges par chambre construite ; lavage linge 4 € (2 € avec buanderie équipée) ; lot linge 4 kits/40 € ; lot produits 10 unités/30 € ; compensation client non logé 90 €.
- **Personnel (recrutement + salaire/jour, selon rôle/niveau) :** réceptionniste (250 €/1 000 €), femme de chambre (200 €/850 €), groom (150 €/700 €, niv. 2), serveur/cuisinier (200 €/800 €, 300 €/1 100 €, niv. 3 + restaurant), agent d'entretien (200 €/850 €, niv. 4). Fatigue en service, repos au coin staff (fatigue divisée par 2), indemnité licenciement = 1 jour de salaire.
- **Satisfaction client (0–100, départ 70) :** baisse en attente (-1 périodique au comptoir/salon, -15 si patience épuisée), bonus chambre parfaite +10, préférence respectée +5, accompagnement +5, demande traitée à temps +8 / en retard -5 / expirée -15, plainte excusée +5 / geste commercial +15 / ignorée -20, changement de chambre +12, repas servi +6. Pourboire 5 % si satisfaction ≥ 85 ; remise demandée si < 40.
- **Réputation / étoiles :** moyenne glissante sur 3 jours pondérée (satisfaction 50 %, propreté 30 %, service 20 %), variation max ±0,5 étoile/jour. La demande augmente avec les étoiles (`2 + 1,5 × (étoiles-1)`, +1 le week-end, ~70 % de réservations).
- **Progression / défaite :** niveaux atteints au score 0 / 1 500 / 4 000 / 8 000 / 14 000. **Faillite** si le solde reste négatif 2 jours consécutifs (écran de game over). Sauvegarde locale automatique.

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
- **Pause** : reprendre, consulter le carnet des règles, recommencer une partie.

L'interface est en **français** (textes/hud/panneaux) ; le code et les identifiants techniques restent en anglais pour cohérence avec les contrats partagés.

## 3. Modélisation du domaine (entités et processus)

### Entités principales (modèle partagé, `docs/domain-model.md` / `shared/`)
Le domaine compte **12 entités** persistées côté backend (Prisma/PostgreSQL) : **Hotel**, **RoomType**, **Room**, **Reservation**, **Guest**, **Employee**, **EmployeeTask**, **Service**, **Complaint**, **FinancialTransaction**, **HotelDay**, **GameSession** (plus l'état de jeu associé). 
- *Hotel* porte le contexte global (nom, étoiles, réputation, budget). *RoomType* définit capacité/prix de base ; *Room* l'instance physique (numéro, étage, statut, propreté).
- *Reservation* relie *Guest* et *Room* sur une période (statut métier : en attente → confirmée → enregistrée → terminée / annulée / no-show).
- *Employee* et *EmployeeTask* modélisent le personnel et le travail assigné (réception, ménage, maintenance, restaurant).
- *Service* / *Complaint* tracent les prestations et réclamations ; *FinancialTransaction* journalise les flux financiers (montants en centimes entiers) ; *HotelDay* agrège la clôture journalière ; *GameSession* l'état de partie.

### Processus métier modélisés
1. **Réservation → check-in → séjour → check-out** : création/confirmation de réservation, contrôle d'une chambre disponible et propre, enregistrement du client, facturation (nuit, extras, remise/pourboire selon satisfaction), libération de la chambre.
2. **Cycle ménage** : chambre sale après départ → tâches (linge, sanitaires, surfaces, produits, poubelles) → inspection → chambre prête (`AVAILABLE`).
3. **Traitement des demandes/réclamations** : demande client avec délai de patience → prise en charge (directrice ou employé) → effet sur satisfaction/score/réputation ; escalade si ignorée.
4. **Gestion RH** : recrutement (niveau/prérequis), affectation par rôle/poste, fatigue/repos, paie journalière.
5. **Économie & construction** : achat fournitures/équipements, travaux différés (livrés le lendemain), charges fixes, clôture de journée (`HotelDay` / transactions).
6. **Boucle de simulation** : avancement du temps, génération d'arrivées selon étoiles/jour, mise à jour satisfaction/réputation, condition de faillite.

Côté implémentation, ces règles résident dans `backend/src/domain` et `backend/src/application` (use cases) exposés via contrôleurs REST ; le frontend consomme l'API par un client typé (`frontend/lib/api`) et porte le moteur de simulation local (`frontend/features/game/sim/`) derrière un port `GameEngine` pour la bascule M4.

## 4. Système de score

Le score récompense la qualité de service et pénalise les échecs (valeurs `rules.ts`) :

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

- **Outil** : OpenCode (assistant IA en CLI) utilisé pour l'analyse, la proposition de patches/docs et l'exécution de vérifications, sous pilotage humain.
- **Règles humaines** (cf. `AGENTS.md`) : besoin formulé par un membre de l'équipe, revue du diff avant commit, aucune action git destructive sans accord, aucun secret committé, logique métier maintenue en `domain/application`, contrats partagés modifiés uniquement avec accord des deux membres.
- **Processus** : besoin → proposition/implémentation assistée → revue humaine → vérifications (tests/build locaux + CI GitHub) → PR vers `develop`/`main` → merge après validation. Les PR mergées et la CI constituent la preuve.
- **Traçabilité réelle (exemples vérifiables)** : PR #14 (mise au vert build/tests/migration/CI), #15/#17/#18 (Docker monorepo, scène de jeu), #19/#21 (jeu jouable M3.1→M3.10), #23 (alignement backend/contrat API), #24–#27 (workflow milestones/skills/READMEs), commit `bf525c9` (données API + WebSocket + couverture 80 % + tests scènes, CI develop verte), PR #29–#34 (nettoyage, README final, licence, release). Détail factuel dans `docs/ai-collaboration.md`.
- **Encadrement dans le dépôt** : `AGENTS.md`, `.assistant/skills/` (repo-sync, run-checks, api-contract-check, finish-task, etc.), workflows `.github/workflows/ci.yml` et `docker.yml`.
- **Limites assumées** : l'IA a assisté mais les décisions/validations sont humaines ; l'intégration M4 n'est pas finalisée ; seules les traces vérifiables (commits/PR/CI) sont citées.

---

*Rapport rédigé en Markdown (source : `rapport/rapport-final.md`). Pour le rendu PDF (2–3 pages), exporter ce fichier en PDF (ex. « Imprimer > Enregistrer en PDF » depuis un aperçu Markdown, ou `pandoc rapport/rapport-final.md -o rapport/rapport-final.pdf`).*