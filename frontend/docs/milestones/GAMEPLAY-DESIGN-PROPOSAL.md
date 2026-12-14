# HOTEL EMPIRE — Conception du gameplay (audit + plan)

**Version :** 3 — 2026-12-12 (v2 : vision « directrice seule » ; v3 : validation et plan de tests). Intègre les précisions de Developer 2 : la propriétaire-directrice fait tout elle-même au début, recrute ensuite, et agrandit l'hôtel. L'identité visuelle de M3.1 est conservée.
**Statut :** ✅ **CONCEPTION VALIDÉE PAR LA JOUEUSE (Developer 2) le 2026-12-12** — décisions enregistrées au §0bis. Document de conception uniquement : aucun fichier de code n'a été modifié. **Le développement de M3.2 n'est pas commencé** et attend une autorisation explicite.
**Remplace :** la suite M3.2 → M3.4 de [GAME-PIVOT-PROPOSAL.md](GAME-PIVOT-PROPOSAL.md).
**Point de départ :** M3.1 (tranche jouable hall + bureau), implémentée et vérifiée le 2026-12-12, en attente de validation.

Légende : **[VÉRIFIÉ]** observé dans le code ou les documents · **[DÉCISION]** à prendre par Developer 2 · **[RECOMMANDATION]** · **[HYPOTHÈSE]** · **[EN ATTENTE]** dépend du coéquipier backend

---

## 0. Principes directeurs (fixés par Developer 2)

1. **Le joueur est la propriétaire et directrice.** Au début, elle est **seule** : aucun employé, personne derrière le comptoir.
2. **Elle fait tout elle-même** :
   - accueillir les clients ;
   - consulter les réservations ;
   - faire le check-in ;
   - choisir une chambre libre et propre ;
   - accompagner les clients ;
   - répondre aux demandes ;
   - nettoyer les chambres, les toilettes et les espaces communs ;
   - faire le check-out ;
   - encaisser.
3. **Les clients arrivent automatiquement**, même si la joueuse est occupée ailleurs. Ils attendent au comptoir, avec une bulle ou une icône, et leur patience diminue.
4. **Petit hôtel, petit capital.** Les recettes permettent de **recruter** (frais d'embauche et salaires) et d'**agrandir** (coût réel, effet visible et accessible dans le monde 2D).
5. **Déléguer est un choix stratégique** : la joueuse peut toujours faire une tâche elle-même ou la laisser à son personnel.
6. **Évolution, pas remplacement** : le style, le HUD, les dialogues, les menus, les effets et les commandes de M3.1 sont conservés et enrichis (§9).

## 0bis. Décisions — ✅ VALIDÉES PAR LA JOUEUSE (2026-12-12)

| # | Décision | Statut | Conditions attachées |
|---|---|---|---|
| D-G1 | **Option A : moteur de jeu local** (§2), découpé en services par domaine remplaçables un à un par le backend (§10, §12) | ✅ VALIDÉE PAR LA JOUEUSE | Séparation nette règles / état / interface ; backend jamais modifié ; contrats partagés respectés ; adaptations futures documentées (§12.3) |
| D-G2 | **Écart à FR-ARC-01** limité au mode démo, pendant M3 | ✅ VALIDÉE PAR LA JOUEUSE (conséquence de D-G1) | Bandeau « Mode démo » ; règles isolées dans `rules.ts` ; revue en M4. **[RECOMMANDATION]** en informer le coéquipier |
| D-G3 | **Début de partie** : directrice seule, sans employé ; 4 chambres ; 1 500 € ; 2 étoiles (§3) | ✅ VALIDÉE PAR LA JOUEUSE | — |
| D-G4 | **Modifications visibles V1 à V9** (§9.3) | ✅ VALIDÉES PAR LA JOUEUSE | **Pas de refonte graphique** : l'identité visuelle de M3.1 est intégralement conservée (§9.1) ; les changements enrichissent sans remplacer |
| D-G5 | **Valeurs économiques** (§6–§8) | ✅ VALIDÉES PAR LA JOUEUSE **comme valeurs initiales provisoires** | À tester et équilibrer pendant les milestones ; **jamais considérées comme équilibrées** sans parties simulées et tests de jeu (§6.0) |
| D-G6 | **Découpage M3.2 → M3.10 + M4** (§11), corrigé après vérification de cohérence (§11.1) | ✅ VALIDÉ PAR LA JOUEUSE | Arrêt et validation à la fin de chaque sous-milestone |
| D-G7 | **Playwright** comme dépendance de développement pour les tests de bout en bout (§13) | ✅ VALIDÉE PAR LA JOUEUSE | Installation **en M3.2 seulement**, pas avant |
| D-G8 | **Conservation de l'existant** : Next.js 14, React 18, TypeScript, Phaser 3, Tailwind, architecture actuelle, scènes et monde réutilisés | ✅ VALIDÉE PAR LA JOUEUSE | Aucune suppression de fichier ou de composant visuel sans justification et accord explicite |

---

## 1. Audit de l'existant (M3.1)

### 1.1 Ce qui est réellement réalisé [VÉRIFIÉ]

| Domaine | Réalisé | Fichiers |
|---|---|---|
| Moteur | Phaser 3 chargé côté client uniquement (`ssr: false`), physique Arcade, caméra qui suit, zoom adapté à l'écran | `phaser/createGame.ts`, `features/game/components/GameViewport.tsx` |
| Monde | Hall (réception, salon, ascenseurs, porte du restaurant, entrée) + bureau ; 38×31 tuiles ; collisions murs + meubles | `phaser/world/hotelMap.ts` |
| Art | Pixel art original dessiné en code : sols, murs, 34 meubles, 5 personnages animés (marche/repos, 4 directions), lumières, ombres, poussière | `phaser/art/*` |
| Joueur | Déplacement ZQSD/WASD/flèches, collisions, pas, mise en évidence des objets, invite « E » | `phaser/scenes/HotelScene.ts` |
| Interactions | 9 objets interactifs (Clara, registre, tableau d'affichage, planning, ordinateur, livre d'or, ascenseur, restaurant, entrée) | `features/game/content/interactables.ts` |
| Interface | Écran titre, chargement, HUD, dialogues avec portrait, 4 styles de panneaux, menu pause, notifications | `features/game/components/ui/*` |
| Ambiance | Horloge, cycle jour/nuit, lumières, rayons de soleil | `phaser/world/ambience.ts` |
| Architecture | Magasin unique partagé React ↔ Phaser ; routage clavier central | `features/game/state/gameStore.ts` |
| Qualité | 89 tests, 98,4 % de lignes couvertes, build OK, test de jeu automatisé de la mission complète | `tests/game/*`, `tests/lib/*` |

### 1.2 Ce qui est encore simulé, décoratif ou contraire à la nouvelle vision [VÉRIFIÉ]

| Élément | Réalité actuelle | Écart avec la vision |
|---|---|---|
| Clara, réceptionniste derrière le comptoir | Présente dès le début ; la mission commence par « Parlez à Clara » | **Contraire** : pas d'employé au début |
| Groom | PNJ décoratif qui circule dès le début | **Contraire** : pas d'employé au début |
| 2 clients | Boucles fixes, sans réservation, besoin ni satisfaction | À remplacer par de vrais clients simulés (mêmes sprites) |
| Argent 25 000 €, 3 étoiles, niveau 1 | Constantes de démo | Doivent évoluer ; capital de départ limité |
| Panneaux (registre, planning, ordinateur) | Texte statique « bientôt disponible » | Doivent devenir des outils d'action |
| Mission « Premier jour » | Tutoriel « aller voir X » | À réécrire autour du premier client |
| Horloge | Cosmétique, 1 min de jeu = 0,5 s | Trop rapide pour jouer seule |
| Chambres, toilettes, local à linge | Inexistants | Nécessaires dès le début |
| Comptoir | La zone derrière le comptoir est **fermée** (deux cloisons) : seule Clara y est placée | La directrice doit pouvoir passer derrière |
| Textes | « directeur », « Bonjour, directeur ! » | Directrice et propriétaire |
| Sauvegarde | Aucune | Indispensable pour un jeu de gestion |
| Couche API (`lib/api/*`) | Prête, non utilisée | Utilisée en M4 |

### 1.3 Inventaire visuel à réutiliser (inspecté le 2026-12-12) [VÉRIFIÉ]

| Catégorie | Éléments existants | Réutilisation prévue |
|---|---|---|
| Styles CSS (`app/globals.css`) | `gui-frame`, `gui-frame-thin`, `gui-paper`, `gui-cork`, `gui-terminal`, `gui-ledger`, `gui-key`, `gui-button`, `gui-tag`, `gui-title-text`, `gui-scrim`, `gui-vignette`, `pixelated` ; animations `gui-pop`, `gui-rise`, `gui-blink`, `gui-float`, `gui-fade` | **Tous** les nouveaux menus (recrutement, achat, agrandissement, facture, bilan, carnet de règles) les reprennent ; aucun nouveau style de fenêtre |
| Composants React | `Hud` (plaque hôtel, horloge, suivi de mission, aide commandes), `InteractionPrompt`, `DialogueBox` (portrait + machine à écrire), `GamePanel` (variantes registre / papier / liège / terminal), `PauseMenu` (vues + interrupteurs), `Toasts`, `TitleScreen`, `LoadingScreen`, `KeyCap`, `PixelIcon` | Étendus, pas remplacés (§9) |
| Meubles (34) | Dont `key-rack` (tableau des clés), `bell` (sonnette), `ledger-book`, `counter-monitor`, `staff-board`, `office-computer`, `notice-board`, `guestbook-lectern`, `elevator`, `restaurant-door`, `luggage-cart` | Le tableau des clés devient l'**attribution des chambres** ; la sonnette, l'**appel des clients** ; le chariot à bagages, l'équipement du groom |
| Personnages | `manager`, `receptionist` (Clara), `bellhop`, `guest-a`, `guest-b` ; générateur de planches 3×3 | Clara et le groom deviennent des **recrues** ; le générateur crée les nouveaux rôles dans la même palette |
| Effets | `light`, `glow`, `shaft-up/down`, `shadow`, `dust`, `pixel`, `key-e`, `quest-marker`, `sparkle` | `quest-marker` → icônes de demande ; `dust` → chantiers ; `sparkle` → chambre prête |
| Textes existants | L'ascenseur annonce déjà que « les étages sont en préparation » et le restaurant est « fermé pour travaux » | Cohérent avec l'agrandissement : ces portes s'ouvriront quand la joueuse les aura financées |

### 1.4 Points techniques à reprendre avant de grossir [RECOMMANDATION]

- **Découper `HotelScene.ts`** (694 lignes) en systèmes : joueur, PNJ, interactions, gestes, lumière, bulles.
- **Construire `hotelMap.ts`** (721 lignes) **par zones**, avec des modèles de chambre réutilisables et des emplacements d'agrandissement. Le rendu du hall doit rester **identique** (vérifié par comparaison de captures).
- **Calcul de chemin A\*** pour les PNJ, à partir de la recherche `reachableFrom` existante.
- **Ralentir le temps** (§6.1).

### 1.5 Capture d'écran de référence

L'image citée dans le premier brief n'a pas été jointe. La proposition suppose qu'il s'agit du rendu actuel de M3.1 (HUD en haut, missions à droite, commandes en bas, dialogues avec portraits).

---

## 2. Décision structurante : où vivent les règles du jeu ? — ✅ Option A VALIDÉE PAR LA JOUEUSE

**Conflit [VÉRIFIÉ] :** la règle officielle FR-ARC-01 dit qu'il n'y a « pas de logique métier dans le frontend » (cycle de vie, finances, score). Or :

- le backend M2 n'est pas livré ;
- le contrat v1.0 ne couvre ni la satisfaction par client, ni les points, ni les recrutements avec salaires, ni les agrandissements ;
- le temps réel (INT-02) n'est pas spécifié.

| Option | Principe | Avantage | Inconvénient |
|---|---|---|---|
| **A — Moteur de démo local, remplaçable** *(recommandée)* | Règles dans un module TypeScript pur `features/game/sim/`, derrière une interface `GameEngine` ; le jeu est affiché en « Mode démo — règles provisoires » ; en M4, l'adaptateur `ApiEngine` délègue au backend ce que le contrat couvre | Jeu complet jouable maintenant ; règles isolées, testées et transmissibles au coéquipier comme **spécification** | Écart documenté à FR-ARC-01 pendant M3, à accepter |
| B — Tout via le backend | Le frontend affiche seulement | Conforme | Aucun gameplay avant la fin de M2 et l'extension du contrat |
| C — Présentation seulement | Gestes et animations sans conséquence chiffrée | Conforme | Ce n'est pas un jeu de gestion |

Séparation avec l'option A :

- **Règles métier** (statuts de réservation et de chambre, paiements, transactions, clôture, score officiel) : l'**autorité est le backend** dès que l'endpoint existe ; le moteur local les reproduit en mode démo, avec les énumérations de `shared/enums.ts`.
- **Règles de jeu pur** (déplacements, gestes, patience à l'écran, bulles, animations) : présentation, côté frontend (FR-ARC-02).

---

## 3. Le début de partie

### 3.1 État initial

| Élément | Valeur proposée |
|---|---|
| Personnage | La propriétaire-directrice (nouvelle apparence dans le style actuel ; textes au féminin) |
| Personnel | **Aucun.** Comptoir vide, groom absent |
| Chambres | **4 chambres Standard** (101 à 104), chacune avec salle de bain, propres et libres |
| Autres zones ouvertes | Hall (inchangé), bureau (inchangé), **toilettes publiques**, **local à linge** |
| Zones fermées, visibles | Restaurant (porte existante « fermé pour travaux »), ascenseurs (« étages en préparation »), suite du couloir des chambres (cloison de chantier) |
| Capital | **1 500 €** (montant de démo) |
| Réputation | 2 étoiles, « hôtel inconnu » |
| Heure | Jour 1, 07:00 |

### 3.2 Déroulé du jour 1 (tutoriel jouable, sans réceptionniste)

La mission « Premier jour », dans le suivi de mission actuel, est réécrite. Elle n'est plus guidée par Clara, mais par les objectifs et par le **carnet de la propriétaire** (le tableau d'affichage existant).

1. **07:00 — Prise de poste.** La directrice entre dans son hôtel vide. Objectif : « Lisez le carnet de la propriétaire » (tableau d'affichage). Il explique en quelques lignes les règles et les états des chambres.
2. **Objectif : « Passez derrière le comptoir »** (par un passage au bout du comptoir, §9.3). Le registre affiche **2 arrivées prévues aujourd'hui**.
3. **Objectif : « Vérifiez vos chambres »** (bureau → ordinateur ou tableau des clés) : les 4 chambres sont **Disponibles et propres**.
4. **14:10 — Premier client.** M. Morel entre seul, va au comptoir et sonne la cloche (son + notification « Un client attend à la réception »). Une icône de cloche apparaît au-dessus de lui avec une jauge de patience.
5. **Accueil → registre → check-in → tableau des clés** (§5.3) → **accompagnement** jusqu'à la chambre 102.
6. **16:30 — Deuxième arrivée**, pendant que la joueuse est ailleurs : le client attend.
7. **19:00 — Première demande** : « Pourriez-vous m'apporter des serviettes ? » Une icône au-dessus de la porte de la chambre 102 et une entrée dans la liste des demandes du HUD. La joueuse va au local à linge, prend des serviettes et les livre.
8. **23:00 — Bilan du jour** : recettes, dépenses, score, satisfaction, et ce qui a rapporté ou coûté des points.
9. **Jour 2, matin — Premiers départs, premier ménage** : check-out, encaissement, la chambre passe à l'état Sale, puis nettoyage complet.
10. **Fin du tutoriel** : le carnet mentionne le recrutement et les travaux, puis la partie devient libre.

### 3.3 Pourquoi 4 chambres au départ

Le choix repose sur le **temps de travail d'une seule personne** dans une journée de jeu d'environ 16 minutes réelles (07:00–23:00, à 1 minute de jeu = 1 seconde, §6.1). Durées de jeu estimées, à confirmer par les tests de jeu :

| Tâche (directrice seule) | Durée estimée |
|---|---|
| Accueil + vérification + check-in + clé | ≈ 25 s |
| Accompagnement aller-retour | ≈ 20 s |
| Check-out + encaissement | ≈ 15 s |
| Ménage complet d'une chambre (avec trajets au local à linge) | ≈ 50–60 s |
| Une demande (trajet + livraison) | ≈ 30 s |
| Toilettes publiques et déchets du hall | ≈ 40 s par jour |

| Chambres | Charge de travail par jour (hôtel plein, environ 1 départ et 1 arrivée par chambre et par jour) | Recette brute (hôtel plein) | Verdict |
|---|---|---|---|
| 3 | ≈ 8 min sur 16 | 270 € | Trop calme ; premier investissement trop lent |
| **4** | **≈ 9–10 min sur 16** | **360 €** | **Occupée sans être débordée ; premier investissement en 3 à 5 jours** |
| 6 | ≈ 14–15 min sur 16 | 540 € | Débordée dès le premier jour ; recrutement obligatoire, pas stratégique |

Avec 4 chambres, la journée est chargée (pics vers 11:00 et 14:00). La joueuse ressent d'elle-même le besoin de **déléguer** ou d'**agrandir** quand la réputation fait monter la demande. C'est le moteur de la stratégie.

---

## 4. Les chambres

### 4.1 États (correspondance exacte avec `shared/enums.ts` `RoomStatus` [VÉRIFIÉ])

| État affiché | `RoomStatus` | Quand | Visible dans le monde | Visible dans l'interface |
|---|---|---|---|---|
| **Disponible et propre** | `VACANT` | Après une inspection réussie | Plaque de porte verte ✓ ; clé sur le tableau des clés | Étiquette verte « Prête » |
| **Réservée** (arrivée prévue) | `RESERVED` | Une réservation du jour est affectée à la chambre | Plaque violette 📅 ; clé avec étiquette nominative | Étiquette violette + nom du client |
| **Occupée** | `OCCUPIED` | Après le check-in | Plaque bleue ; lumière allumée ; client visible dans la chambre | Étiquette bleue + nom |
| **Sale** | `DIRTY` | Après le check-out | Plaque brune ✗ ; lit défait, déchets, serviettes au sol, salle de bain sale | Étiquette brune « À nettoyer » |
| **En cours de nettoyage** | `CLEANING` | Dès la première action de ménage | Plaque jaune avec un balai ; chariot devant la porte s'il est acheté | Étiquette jaune + progression (ex. 3/7) |
| *(plus tard)* En panne | `MAINTENANCE` | Événement aléatoire (fuite, ampoule) | Icône de clé à molette | Étiquette grise |
| *(plus tard)* En travaux | `OUT_OF_ORDER` | Amélioration de la chambre en cours | Échafaudage, poussière | « Travaux » |

Chaque état a **une couleur et une icône**, pour ne pas dépendre de la seule couleur (FR-2D-05).

**Règles de passage :**
- On ne peut attribuer qu'une chambre **Disponible et propre**, ou **Réservée** au nom du client.
- Une chambre Sale ne peut **jamais** être attribuée : le tableau des clés la grise, avec la mention « Chambre sale ».
- Une chambre passe Disponible **uniquement** après que tous les éléments de ménage sont faits (§4.3).

### 4.2 Les réservations et l'état « Réservée »

- Chaque matin, le registre affiche les **arrivées du jour**. La joueuse peut **pré-affecter** une chambre (passage en Réservée), ce qui donne un bonus si la préférence du client est respectée.
- Les réservations non affectées **comptent quand même** dans la capacité : l'hôtel n'accepte pas plus de réservations que de chambres. C'est ce qui permet de refuser correctement un client sans réservation.

### 4.3 Le ménage, physiquement dans la chambre

Chaque chambre est une pièce **accessible** (porte, lit, salle de bain). Les éléments à traiter sont visibles et apparaissent au départ du client :

| Élément | Geste | Besoin |
|---|---|---|
| Déchets (1 à 4, à des endroits variables) | E sur chaque déchet | — |
| Draps sales | E sur le lit → la directrice porte un sac de linge sale | Déposer le sac au local à linge |
| Faire le lit | Maintenir E (≈ 3 s) | Avoir pris un **kit de linge propre** au local à linge |
| Serviettes | E sur le porte-serviettes | Kit de linge |
| Lavabo, toilettes, douche | Maintenir E (≈ 2 s chacun) | — |
| Produits d'accueil | E sur le lavabo | Stock de produits |
| **Inspection** | E sur la porte en sortant | Affiche ✓ ou la liste des oublis |

- Sans chariot, la directrice ne porte **qu'une chose à la fois** (sac sale *ou* kit propre) : les trajets comptent.
- Le **chariot de ménage** (achat) permet de tout porter et se gare devant la porte.
- **Toilettes publiques et espaces communs :** les toilettes publiques se salissent avec la fréquentation (niveau de saleté visible en 3 paliers). Les clients laissent parfois un déchet dans le hall ou le salon. Ces saletés font baisser la satisfaction des clients qui passent à proximité.

---

## 5. Les clients : arrivées, attente, demandes

### 5.1 Arrivées automatiques

- Les clients sont générés par la simulation, **indépendamment de la position de la joueuse**. La demande quotidienne dépend :
  - du nombre d'étoiles et de la réputation ;
  - du jour (le week-end est plus chargé) ;
  - de la **capacité** (pour les réservations).
- **Deux sortes de clients :**
  - **avec réservation** (≈ 70 %) : prévus dans le registre, jamais plus que la capacité ;
  - **sans réservation** (≈ 30 %) : ils arrivent même si l'hôtel est plein, et c'est la joueuse qui gère la situation.
- **Horaires :** départs de 07:00 à 11:00 ; arrivées réparties de 14:00 à 21:00, avec un peu d'aléa. Un aléatoire à graine rend chaque journée reproductible dans les tests.
- **Profils** (même générateur de personnages, tenues variées dans la palette actuelle) :
  - *voyageur d'affaires* : pressé, généreux en pourboires ;
  - *touriste* : patient, curieux, fait plus de demandes ;
  - *couple* : 2 personnages, préférence « calme » ;
  - plus tard : *famille*, *critique incognito* (événement).
- **Préférences :** chambre calme (loin du hall), proche de l'entrée, côté jardin ou côté rue, lit double. Les respecter donne un bonus.

### 5.2 L'attente au comptoir

- Les clients se placent sur des **emplacements de file** devant le comptoir (3 places ; les suivants attendent dans le salon).
- Le client qui arrive **sonne la cloche** : son, notification « Un client attend à la réception », et icône 🛎 au-dessus de lui.
- **Jauge de patience** au-dessus du client et dans la liste des demandes du HUD : vert, puis jaune, puis rouge.
  - Patience en minutes de jeu : affaires 40, couple 50, touriste 60.
  - La satisfaction commence à baisser à mi-patience.
- **Si la patience est épuisée :**
  - client sans réservation : il **repart**, avec une pénalité de score et de réputation ;
  - client avec réservation : il **reste mais se plaint**, ce qui crée une réclamation et le laisse avec une satisfaction basse.
- Si la directrice est hors de vue, une **flèche au bord de l'écran** (style des invites actuelles) indique la réception.

### 5.3 La prise en charge

1. La directrice passe derrière le comptoir et appuie sur **E** : dialogue d'accueil avec le portrait du client.
2. Le **registre** s'ouvre sur la fiche du client : nom, nuits, type de chambre, préférences. Parfois, une **incohérence** est à corriger (nombre de nuits, nom mal orthographié) : cela rapporte des points.
3. **Le tableau des clés** (meuble existant) s'ouvre en menu contextuel. Les chambres sont affichées avec leur état et leur étiquette, et seules les chambres Disponibles ou Réservées au nom du client sont sélectionnables.
4. **Aucune chambre disponible ?** La joueuse choisit dans un dialogue à choix :
   - **« Votre chambre est en cours de préparation, installez-vous au salon »** : seulement si une chambre est Sale ou En cours de nettoyage. Le client attend au salon et sa patience continue de baisser lentement.
   - **« Je suis désolée, nous sommes complets »** : refus poli d'un client sans réservation. Pas de pénalité de satisfaction, mais une recette perdue et une légère baisse de réputation si cela arrive souvent.
   - **Client avec réservation sans chambre** (surbooking ou chambre non prête) : la joueuse peut **dédommager** (remise de 20 % ou nuit offerte, ce qui coûte de l'argent mais préserve la réputation) ou **annuler la réservation** (forte pénalité).
5. **Check-in** : la chambre passe Occupée, la clé quitte le tableau.
6. **Accompagner** : le client suit la directrice. S'il est distancé, il s'arrête et une bulle « ? » apparaît. Arrivée à la porte, E remet la clé.
   - La joueuse peut aussi **simplement indiquer le chemin** : elle gagne du temps, mais renonce au bonus de satisfaction de l'accompagnement. C'est un choix tactique.

### 5.4 Les demandes pendant le séjour

| Demande | Où elle apparaît | Action |
|---|---|---|
| Serviettes, oreiller, papier toilette | Icône au-dessus de la porte de la chambre | Prendre au local à linge, livrer (E) |
| Information (horaires, quartier) | Bulle au-dessus du client dans le hall ou le salon | Dialogue à choix (bonne réponse = bonus) |
| Problème (lavabo bouché, ampoule) | Icône de clé à molette sur la porte | Geste maintenu dans la salle de bain |
| Bruit, réclamation | Le client vient au comptoir, icône ❗ | Dialogue à choix : s'excuser / geste commercial / agir |
| *(après le restaurant)* Repas, boisson | Icône 🍽 sur la porte | Cuisine → plateau → livraison |

**Affichage cohérent avec le HUD existant :**
- une **bulle ou icône** au-dessus du client ou de la porte (même famille graphique que le marqueur de quête actuel) ;
- une **notification** (composant `Toasts` existant) ;
- une liste **« Demandes en attente »** sous le suivi de mission, dans un panneau `gui-frame` identique : icône, chambre ou client, jauge de patience, et qui s'en occupe (la directrice ou le portrait de l'employé).

Chaque demande a une **patience** de 45 à 90 minutes de jeu. Servie à temps, elle donne un bonus ; servie en retard, une petite pénalité ; jamais servie, une pénalité et une réclamation possible.

### 5.5 Départ et paiement

- Le client revient au comptoir avant 11:00 et sonne.
- La **facture** s'ouvre dans le style registre : nuits, services consommés, remises, total.
- La joueuse **encaisse** (E) : animation de pièces, et l'argent du HUD augmente avec un « +X € » flottant.
- **Pourboire** si la satisfaction est de 85 ou plus. Sous 40, le client **demande une remise** (dialogue à choix).
- La chambre passe **Sale** et la clé revient sur le tableau.

---

## 6. Économie, satisfaction, score (valeurs de démo, toutes réunies dans `rules.ts`)

### 6.0 Statut des valeurs — ⚠️ VALEURS INITIALES PROVISOIRES

Tous les montants, durées, points et seuils des §3, §5, §6, §7 et §8 sont des **valeurs de départ validées pour commencer**, **pas des valeurs équilibrées** (D-G5). Règles de travail :

- Elles vivent **uniquement** dans `features/game/sim/rules.ts`, jamais en dur ailleurs, pour pouvoir être ajustées en un seul endroit.
- Chaque sous-milestone qui en utilise de nouvelles les vérifie par des **parties simulées** (graine fixe) et des **tests de jeu**. Les écarts constatés sont consignés dans `PROGRESS.md`, avec l'ancienne valeur, la nouvelle et la raison.
- L'équilibrage d'ensemble est l'objet de **M3.9**. Avant cela, aucune valeur n'est déclarée « équilibrée ».
- Elles restent des **règles de démonstration** (bandeau « Mode démo ») tant que le backend ne fournit pas les règles officielles (M4).

### 6.1 Temps

- **1 minute de jeu = 1 s réelle** pendant le service (actuellement 0,5 s). Une journée 07:00–23:00 dure environ 16 minutes.
- Le temps s'arrête pendant la pause et les menus de gestion (recrutement, achats, plan). Il **continue** pendant les dialogues courts avec les clients, pour que l'attente des autres reste réelle.
- À 23:00 : bilan du jour, sauvegarde automatique, puis la nuit passe.

### 6.2 Argent (centimes entiers, FR-API-04)

| Recettes | Montant démo |
|---|---|
| Nuit Standard / Supérieure / Suite | 90 € / 140 € / 240 € |
| Repas en chambre / boisson (après le restaurant) | 18 € / 6 € |
| Pourboire (satisfaction ≥ 85) | 5 % de la facture |

| Dépenses | Montant démo | Quand |
|---|---|---|
| Charges par chambre construite (énergie, eau, taxes) | 10 € / jour | Bilan du jour |
| Linge (lavage d'un kit) | 4 € | À chaque kit utilisé |
| Produits d'accueil | 3 € | Par chambre préparée |
| Réapprovisionnement | Selon l'achat (§8.3) | Immédiat |
| Frais d'embauche | §7 | À l'embauche |
| Salaires | §7 | Bilan du jour |
| Constructions et améliorations | §8 | À la commande |

**Ordres de grandeur (4 chambres, taux d'occupation 75 %) :** 270 € de recettes − 21 € de linge et produits − 40 € de charges ≈ **210 € de bénéfice par jour** en jouant seule.

**Faillite :** si la trésorerie est négative au bilan **2 jours de suite**, c'est la fin de partie, avec possibilité de recommencer ou de charger une sauvegarde.

### 6.3 Satisfaction (par client, 0–100, départ 70)

| Événement | Effet |
|---|---|
| Attente au comptoir au-delà de la mi-patience | −1 par tranche de 2 min |
| Chambre parfaitement prête / préférence respectée | +10 / +5 |
| Élément de ménage oublié | −5 par élément |
| Accompagné jusqu'à la chambre / chemin seulement indiqué | +5 / 0 |
| Demande servie à temps / en retard / jamais | +8 / −5 / −15 |
| Réclamation résolue / ignorée | +10 / −20 |
| Toilettes publiques sales, déchet dans le hall | −2 par passage à proximité |
| Attente au salon (« chambre en préparation ») | −1 par tranche de 5 min |
| Remise ou dédommagement accordé | +10 |

- Sous 25, le client **part plus tôt**, paie seulement les nuits passées et laisse une réclamation.
- La **satisfaction de l'hôtel** est la moyenne des clients présents et des 10 derniers départs.

### 6.4 Score du joueur (points)

| Action | Points |
|---|---|
| Check-in / en moins de la mi-patience | +50 / +25 |
| Incohérence de réservation corrigée | +30 |
| Chambre nettoyée / inspection parfaite du premier coup | +40 / +20 |
| Demande servie / à temps | +30 / +15 |
| Réclamation résolue | +40 |
| Check-out encaissé | +60, +1 par point de satisfaction au-dessus de 70 |
| Refus poli (hôtel plein) | 0 |
| Objectif du jour atteint | +100 à +300 |
| **Pénalités** | |
| Client parti sans être servi | −100 |
| Client arrivé alors que sa chambre réservée n'est pas prête | −40 |
| Réservation annulée par la directrice | −120 |
| Demande expirée / réclamation non traitée à 23:00 | −30 / −50 |

**Une tâche faite par un employé rapporte la moitié des points.** C'est un vrai arbitrage : déléguer libère du temps, mais rapporte moins de score.

### 6.5 Note de l'hôtel, réputation, étoiles

- **Note (0–100)** = 50 % satisfaction + 30 % propreté + 20 % service :
  - propreté = chambres prêtes à temps et espaces communs propres ;
  - service = demandes servies à temps.
- **Étoiles** = note ÷ 20, arrondie à la demi-étoile, entre 1 et 5. Elles évoluent **lentement** : moyenne glissante sur 3 jours.
- **Effets des étoiles :**
  - **nombre d'arrivées** par jour (≈ 2 + 1,5 × étoiles, plafonné par la capacité pour les réservations) ;
  - **part de clients exigeants** (plus de pourboires, moins de patience) ;
  - plus tard, le **prix accepté** des chambres améliorées.
- **Boucle stratégique :** bonne satisfaction → étoiles → plus de demande → besoin de plus de chambres et de personnel → investissements → plus de recettes.

### 6.6 Niveaux, objectifs, récompenses

| Niveau | Score cumulé | Déblocage (donne **accès** à l'achat, qui reste payant) |
|---|---|---|
| 1 | 0 | Recrutement : réceptionniste, femme de chambre ; achats de base |
| 2 | 1 500 | Extension du couloir des chambres ; chariot de ménage ; groom |
| 3 | 4 000 | Restaurant + cuisine ; serveur, cuisinier ; chambres Supérieures |
| 4 | 8 000 | Salon de détente ; agent d'entretien ; buanderie équipée |
| 5 | 14 000 | Premier étage (via les ascenseurs existants) ; suites |

- **3 objectifs du jour** adaptés au niveau (ex. « Aucun client parti sans être servi », « Toutes les chambres prêtes à 15:00 », « Satisfaction moyenne ≥ 80 »), avec des points et une petite prime en euros.
- **Chaîne de missions** dans le suivi de mission actuel : « Premier jour », « Première recrue », « Complet ! », « Ouverture du restaurant »…

### 6.7 Transparence des règles

- Chaque gain ou perte s'affiche au-dessus du personnage avec sa **raison** (« +40 Chambre 102 prête »).
- Le **carnet de la propriétaire** (tableau d'affichage, et une page dans le menu pause) affiche les règles en vigueur, générées à partir de `rules.ts`.
- Le **bilan du jour** détaille chaque recette, dépense, bonus et pénalité, en reprenant le style registre.

---

## 7. Recrutement et délégation

### 7.1 Où et comment

- Le **tableau du personnel** au bureau (meuble et panneau « liège » existants) devient le **bureau de recrutement**.
- On y voit 2 ou 3 **candidatures**, renouvelées chaque matin, présentées comme des fiches épinglées : portrait, nom, rôle, rapidité, amabilité, salaire demandé.
- **Embaucher** déduit les frais d'embauche ; l'employé **arrive le lendemain matin** par l'entrée.
- **Licencier** coûte une indemnité d'un jour de salaire.

### 7.2 Rôles (montants de démo)

| Rôle | Déblocage | Frais d'embauche | Salaire / jour | Fait à la place de la joueuse | Apparence |
|---|---|---|---|---|---|
| **Réceptionniste** | Niveau 1, si l'argent le permet | 250 € | 100 € | Accueil, registre, check-in, attribution d'une chambre propre, check-out, encaissement ; accompagne si aucun groom | **Clara** (sprite et portrait existants), première candidate |
| **Femme de chambre** | Niveau 1 | 200 € | 85 € | Ménage des chambres et salles de bain, linge | Nouveau sprite, même style |
| **Groom** | Niveau 2 | 150 € | 70 € | Accompagne les clients, livre les petites demandes | **Groom** existant |
| **Serveur** | Niveau 3 + restaurant construit | 200 € | 80 € | Livre les commandes, sert au restaurant | Nouveau sprite |
| **Cuisinier** | Niveau 3 + cuisine construite | 300 € | 110 € | Prépare les repas | Nouveau sprite |
| **Agent d'entretien** | Niveau 4 | 200 € | 85 € | Toilettes publiques, espaces communs, petites pannes | Nouveau sprite |

**Exemple d'arbitrage :** avec environ 210 € de bénéfice par jour, une réceptionniste à 100 € par jour divise presque le bénéfice par deux. En échange, elle libère environ 1 minute par client (accueil, accompagnement, départ), soit 3 à 4 minutes par jour avec 4 chambres, et bien plus quand l'hôtel grandit. Recruter trop tôt mène à la faillite ; trop tard, à des clients perdus.

### 7.3 Délégation

- Toutes les tâches (check-in, ménage, demande, accompagnement…) forment une **file de tâches** commune, visible dans la liste des demandes du HUD avec le portrait de la personne qui s'en charge.
- Un employé prend les tâches de son rôle **pendant ses horaires** (service du matin 07:00–15:00 ou du soir 14:00–23:00, choisis à l'embauche). Un seul employé ne couvre donc pas toute la journée.
- **La joueuse peut toujours faire une tâche elle-même** : E sur la tâche la lui attribue, et l'employé passe à la suivante.
- **Priorités** par employé (interrupteurs dans le style du menu des paramètres) : par exemple, une réceptionniste qui accompagne ou non les clients.
- **Fatigue** (prévue par M4 officiel) : un employé ralentit en fin de service ; une salle de repos (achat) la réduit.
- Les employés **ne trichent pas** avec les règles : une réceptionniste n'attribue jamais une chambre sale ; s'il n'y en a pas, elle propose l'attente au salon ou refuse poliment.

---

## 8. Agrandissement de l'hôtel

### 8.1 Principe

- L'hôtel est agrandi sur des **emplacements prévus** à l'avance. Ce n'est pas de la construction libre : chaque zone est dessinée avec soin dans le style actuel, ce qui garantit la qualité visuelle et des chemins cohérents.
- Les emplacements non construits sont **visibles** dans le monde : cloison de chantier avec un panneau « Bientôt », porte du restaurant fermée, ascenseurs « en préparation ».
- **Commande :** depuis l'**ordinateur du bureau** (panneau « terminal » existant), un onglet « Plan de l'hôtel » montre un plan pixel de l'hôtel avec les emplacements, leur coût, leur durée et leurs conditions.
- **Chantier visible :** échafaudage, effet de poussière existant, panneau « Travaux ». Les travaux se terminent **pendant la nuit**, ce qui évite de modifier les collisions sous les pieds de la joueuse.
- **Le lendemain**, la zone est **dans la carte** : tuiles, meubles et collisions ajoutés, accessible à pied. Les nouvelles chambres apparaissent sur le tableau des clés et dans le registre.

### 8.2 Plan de l'hôtel proposé (rez-de-chaussée)

```
                 ┌──────────── BUREAU (existant) ───────┐
 ┌─ AILE OUEST ──┤                                       │
 │ Ch.101 Ch.102 │            HALL (existant)            ├── RESTAURANT  ── CUISINE
 │ ── couloir ───┼── passage ─  réception / salon        │   (porte existante)
 │ Ch.103 Ch.104 │                                       │
 │ [chantier]    │   WC publics · local à linge          │
 │ Ch.105–108    │                                       │
 └───────────────┴──────────── ENTRÉE (existante) ───────┘
 Étage 1 (ascenseurs existants) : 6 chambres + suites, à débloquer
```

Le hall et le bureau restent **à l'identique**. L'aile des chambres s'ajoute **à l'ouest**, par un passage ouvert dans le mur ouest du hall (§9.3). La carte s'étend donc vers l'ouest et l'est ; la caméra s'adapte automatiquement.

### 8.3 Catalogue (montants de démo)

| Achat | Coût | Condition | Effet réel |
|---|---|---|---|
| Nouvelle chambre Standard (dans un emplacement libre) | 1 200 € | Emplacement disponible | +1 chambre, visible et accessible ; +10 €/jour de charges |
| Extension du couloir (4 emplacements) | 2 500 € | Niveau 2 | Prolonge l'aile ouest |
| Amélioration Standard → Supérieure | 900 € par chambre | Niveau 3 | Nouveau mobilier visible ; nuit à 140 € ; chambre indisponible 1 jour |
| Restaurant + cuisine | 5 000 € | Niveau 3 | Ouvre la porte existante ; repas, boissons ; serveur et cuisinier |
| Salon de détente | 1 800 € | Niveau 4 | Attente au salon moins pénalisante ; bonus de satisfaction |
| Buanderie équipée | 900 € | Niveau 4 | Linge 2 € au lieu de 4 € ; stock plus grand |
| Premier étage (via les ascenseurs) | 8 000 € | Niveau 5 | 6 emplacements de chambres et suites |
| Chariot de ménage | 350 € | Niveau 2 | Tout porter d'un coup |
| Distributeur de boissons (hall) | 600 € | — | Petite recette passive, satisfaction |
| Décoration (plantes, tableaux, lampes) | 50–300 € | — | Petit bonus de satisfaction dans la zone ; visible |
| Réapprovisionnement linge / produits | 40 € / 30 € par lot | — | Stocks (s'ils sont vides, le ménage est impossible) |

**Repères de progression visés** (vérifiés par des parties simulées, §10) :
- jours 1–3 : seule, 4 chambres ;
- jours 3–5 : première embauche **ou** cinquième chambre ;
- jours 8–12 : restaurant à portée d'une joueuse efficace ;
- une joueuse qui ne fait rien fait faillite en environ 5 jours.

---

## 9. Conservation de l'identité visuelle de M3.1

### 9.1 Conservé tel quel

Style pixel art, palette, textures, vue top-down, caméra qui suit, zoom, lumières, rayons de soleil, ombres, poussière, plantes animées, horloge murale, écran titre, écran de chargement, HUD (plaque hôtel, horloge, suivi de mission, aide commandes), dialogues avec portrait et machine à écrire, 4 styles de panneaux, menu pause avec ses vues et paramètres, notifications, invite « E », commandes ZQSD / WASD / flèches / E / Échap, hall et bureau avec tous leurs meubles.

### 9.2 Enrichi (même composants, mêmes styles)

| Élément existant | Enrichissement |
|---|---|
| Plaque hôtel du HUD | « Directrice · Niv. 1 », **score** et barre de progression du niveau, **satisfaction** (petite jauge à côté des étoiles) ; l'argent devient réel |
| Suivi de mission | Mission en cours + **objectifs du jour** + **demandes en attente** (même cadre) |
| Notifications | Nouveaux types : client en attente, demande, chantier terminé, salaire versé |
| Panneau registre | Fiches de réservation, factures, bilan du jour |
| Panneau liège | Candidatures, planning et priorités du personnel |
| Panneau terminal | Finances, plan de l'hôtel, achats |
| Panneau papier | Carnet de la propriétaire (règles) |
| Marqueur de quête | Icônes de demande et jauges de patience |
| Menu pause | Page « Règles du jeu », « Sauvegarder / Charger » |
| Générateur de personnages | Directrice, nouveaux rôles, profils de clients |

### 9.3 Modifications visibles — ✅ V1 à V9 VALIDÉES PAR LA JOUEUSE (sans refonte graphique)

| # | Modification | Justification |
|---|---|---|
| V1 | **Clara n'est plus derrière le comptoir au début** ; elle revient comme première candidate au poste de réceptionniste (sprite, portrait et dialogues conservés) | Exigence : aucun employé au début |
| V2 | **Le groom n'est plus présent au début** ; il revient comme recrue au niveau 2 | Même raison |
| V3 | Les 2 clients décoratifs sont remplacés par de **vrais clients simulés** (mêmes sprites, plus d'autres) | Les clients doivent avoir des réservations et des besoins |
| V4 | Un **passage au bout du comptoir** (la cloison gauche est raccourcie pour faire un battant) | La zone derrière le comptoir est aujourd'hui fermée [VÉRIFIÉ] ; la directrice doit y accéder |
| V5 | Un **passage dans le mur ouest du hall** vers l'aile des chambres, avec déplacement éventuel d'une plante ou d'un meuble du salon | Les chambres doivent être accessibles à pied |
| V6 | Le personnage joué devient **la directrice** (nouvelle apparence dans le même style) et les textes passent au féminin | Exigence |
| V7 | La mission « Premier jour » est **réécrite** (même composant) | Elle commençait par « Parlez à Clara » |
| V8 | Le temps passe **2 fois moins vite** (1 min de jeu = 1 s) | Jouable seule |
| V9 | L'étiquette « DÉMO » de l'argent devient un bandeau discret « Mode démo — règles provisoires », tant que le backend n'est pas branché | Les valeurs ne sont plus des constantes, mais restent des règles de démonstration |

**Rien d'autre n'est supprimé, remplacé ou simplifié.** Pendant le découpage technique, le hall et le bureau sont comparés par captures avant/après.

---

## 10. Architecture de gameplay

```
React (HUD, dialogues, panneaux)        Phaser (monde, PNJ, gestes, chantiers)
            │   lit l'état / envoie des intentions   │
            └───────────────┬────────────────────────┘
                    GameStore (UI + instantané de simulation)
                            │ dispatch(action) / tick(minutes)
                    GameEngine (interface)
              ┌─────────────┴─────────────┐
      LocalDemoEngine (M3)          ApiEngine (M4)
      features/game/sim/            lib/api/* + temps réel (INT-02)
```

| Module | Rôle |
|---|---|
| `features/game/sim/state.ts` | Clients, réservations, chambres (état + éléments de ménage), tâches, employés, stocks, constructions, finances, score, horloge |
| `features/game/sim/rules.ts` | **Toutes** les valeurs chiffrées (§6–§8), lues aussi par le carnet de règles |
| `features/game/sim/engine.ts` | `tick(minutes)` / `dispatch(action)` → nouvel état + événements ; déterministe (aléatoire à graine) |
| `features/game/sim/arrivals.ts` | Demande quotidienne, réservations, clients sans réservation |
| `features/game/sim/guests.ts` | Machine à états du client : arrive → file → check-in → suit → séjour (demandes, promenades) → check-out → part |
| `features/game/sim/tasks.ts` | File de tâches commune, attribution directrice / employés, horaires, fatigue |
| `features/game/sim/construction.ts` | Catalogue, conditions, chantiers, ouverture des zones |
| `features/game/sim/save.ts` | Sauvegarde versionnée (`localStorage`), puis `game-session` en M4 |
| `phaser/world/zones/*` | Une zone par fichier (hall, bureau, aile ouest, restaurant…), avec **modèle de chambre** et emplacements |
| `phaser/world/pathfinding.ts` | A* sur la grille de collision |
| `phaser/systems/*` | Joueur, PNJ (animés depuis l'état de simulation), interactions, gestes maintenus, objets portés, bulles, chantiers, lumière |

**Principe :** la simulation **décide**, Phaser **montre**. Le moteur est testable sans navigateur ; des **parties simulées** (un joueur automatique sur 10 jours, avec une graine fixe) vérifient l'équilibre économique.

### 10.1 Séparation en trois couches (exigée par D-G1)

| Couche | Contenu | Interdits |
|---|---|---|
| **Règles** (`features/game/sim/rules.ts` + fonctions pures par domaine) | Valeurs et calculs : prix, points, patience, transitions d'état autorisées | Aucun accès à Phaser, React, au réseau ou au stockage |
| **État du jeu** (`features/game/sim/` : état, moteur, services, sauvegarde) | Qui est où, quelle chambre est dans quel état, file de tâches, finances, horloge | Aucun accès à Phaser ni à React |
| **Interface** (React `features/game/components/` + Phaser `phaser/`) | Affichage, animations, gestes, sons ; envoie des **intentions** (« attribuer la chambre 102 ») | Ne calcule aucun montant, aucun point, aucune transition d'état |

### 10.2 Services par domaine, remplaçables un à un

Pour que le backend reprenne la main **progressivement** (D-G1), le moteur est composé de services derrière des interfaces, alignées sur les groupes du contrat :

| Service | Implémentation locale (M3) | Implémentation backend (M4+) |
|---|---|---|
| `ReservationService` | Génère et stocke les réservations | `/reservations`, `/guests` |
| `StayService` | Check-in, check-out | `/check-in`, `/check-out` |
| `RoomService` | États, construction des chambres | `/rooms` |
| `StaffService` | Embauche, salaires, tâches | `/employees`, `/tasks` |
| `ServiceRequestService` | Demandes, réclamations | `/services`, `/complaints` |
| `FinanceService` | Transactions, bilan | `/finance/*`, `/hotel-day` |
| `ScoringService` | Score, niveau, étoiles | `/scoring` |
| `SessionService` | Sauvegarde locale | `/game-session` |
| *(local seulement tant que le contrat ne les couvre pas)* | Satisfaction par client, stocks, constructions de zones, objectifs | INT-16 à INT-24 |

Le choix se fait **par service** (configuration), pas en bloc : par exemple, les réservations peuvent passer au backend pendant que la satisfaction reste locale.

---

## 11. Découpage en sous-milestones — ✅ VALIDÉ PAR LA JOUEUSE

Chaque sous-milestone se termine par :
- tests du moteur (scénarios déterministes) ;
- tests des composants ;
- **tests Playwright** des parcours de la sous-milestone (§13), réellement exécutés ;
- captures vérifiées visuellement ;
- typecheck, lint, format et build ;
- mise à jour de `PROGRESS.md` et de `M3.md` (fait, reste à faire, résultats réels, valeurs économiques ajustées) ;
- **arrêt pour validation**. Aucune sous-milestone n'est déclarée terminée sans ces vérifications.

| # | Contenu | Critères d'acceptation (vérifiés) | Lien officiel |
|---|---|---|---|
| **M3.2 — Fondations, hôtel vide** | Détail au §11.2 | Détail au §11.3 | M3 (zones) |
| **M3.3 — Boucle client solo** | Arrivées automatiques (réservations + sans réservation), file au comptoir, cloche, patience ; registre, check-in, tableau des clés (chambres propres seulement) ; cas « aucune chambre » (attendre / refuser / dédommager) ; accompagnement ; check-out, facture, encaissement ; **ménage simplifié** (un geste maintenu par chambre) ; **une demande scriptée** du tutoriel (serviettes, stock illimité) ; charges et bilan du jour ; **faillite** ; fin de la mission « Premier jour » (V7) ; les 2 clients décoratifs deviennent de vrais clients (V3) | Le tutoriel des jours 1 et 2 est joué au clavier de bout en bout (Playwright) ; un scénario moteur vérifie chaque montant et chaque point ; une chambre sale n'est jamais attribuable | M4 (en démo) |
| **M3.4 — Entretien** | Le ménage simplifié est remplacé par les éléments détaillés : gestes maintenus, objets portés, local à linge et **stocks**, inspection ; états Sale → En cours de nettoyage → Disponible ; pré-affectation des réservations (Réservée) ; WC publics et déchets des espaces communs | Une chambre ne redevient Disponible qu'après tous les éléments ; les stocks et coûts sont exacts | M3 (housekeeping) |
| **M3.5 — Demandes et hôtel vivant** | Système général de demandes (icônes, notifications, liste HUD, patience), réclamations avec dialogues à choix, promenades des clients, profils et préférences, demande liée aux étoiles, flèche hors écran, événements aléatoires | 3 journées simulées : aucun client bloqué, aucune double attribution, capacité respectée | M4 (simulation clients) |
| **M3.6 — Recrutement et délégation** | Candidatures au tableau du personnel, embauche et licenciement, salaires au bilan, horaires, file de tâches partagée, reprise d'une tâche par la joueuse, priorités, fatigue ; Clara et le groom comme recrues | Une tâche déléguée est exécutée visiblement ; les salaires sont débités ; une employée n'attribue jamais une chambre sale | M4 (simulation employés) |
| **M3.7 — Agrandissement et achats** | Plan de l'hôtel (terminal), chantiers visibles, nouvelles chambres et extension du couloir ajoutées à la carte, améliorations de chambre, chariot, décoration, réapprovisionnement | Une chambre achetée apparaît le lendemain, accessible, sur le tableau des clés ; les coûts et charges sont exacts | M3 (zones) |
| **M3.8 — Restaurant et services** | Restaurant + cuisine derrière la porte existante (système de construction de M3.7), commandes, plateaux, serveur et cuisinier, distributeur | Commande → préparation → livraison → facturation vérifiées | M3 (restaurant) |
| **M3.9 — Progression et équilibrage** | Objectifs du jour, chaîne de missions, carnet de règles complet, salon de détente et étage 1 (via le système de M3.7), **équilibrage global des valeurs provisoires** | Parties simulées sur 10 jours : repères du §8.3 atteints ; une joueuse inactive fait faillite ; tableau des valeurs finales consigné | M5 (gamification) |
| **M3.10 — Finitions** | Sons (originaux ou libres, crédités), animations, accessibilité, performances (FPS) | FPS mesuré ; contrôle d'accessibilité | M6 |
| **M4 — Intégration backend** | Bascule **service par service** (§10.2) vers `/api` quand le contrat et le backend le permettent ; temps réel (INT-02) | Tests E2E officiels check-in → séjour → check-out → clôture → score (FR-QA-03), en Playwright | M4 |

### 11.1 Vérification de cohérence (2026-12-12) — corrections apportées au découpage v2

| # | Incohérence trouvée dans la v2 | Correction |
|---|---|---|
| C1 | M3.3 fait passer les chambres en Sale au check-out, mais le ménage n'arrivait qu'en M3.4 : impossible de jouer le jour 2 du tutoriel ni plusieurs jours | **Ménage simplifié** (un geste maintenu) en M3.3, remplacé par le ménage détaillé en M3.4 |
| C2 | Le tutoriel (§3.2) contient une demande de serviettes le soir du jour 1, mais les demandes n'arrivaient qu'en M3.5 | **Une demande scriptée** en M3.3 (stock illimité) ; système général en M3.5, stocks en M3.4 |
| C3 | Le recrutement (M3.6) et les agrandissements (M3.7) sont conditionnés au niveau, mais les niveaux n'arrivaient qu'en M3.9 | **Score et niveau calculés dès M3.2** (HUD) ; M3.9 ajoute objectifs, missions et équilibrage |
| C4 | Les charges quotidiennes peuvent rendre la trésorerie négative dès M3.3, mais la faillite n'arrivait qu'en M3.9 | **Faillite en M3.3**, avec le bilan du jour |
| C5 | V3 (vrais clients) n'avait pas d'étape | V3 en **M3.3** ; les 2 clients décoratifs restent inchangés en M3.2 |
| C6 | Le salon, l'étage 1 et le restaurant ont besoin du système de construction | Ils viennent **après M3.7** (M3.8, M3.9) et le réutilisent |
| C7 | « Remplacer progressivement par le backend » n'était possible qu'en bloc (moteur entier) | **Services par domaine** (§10.2), basculables un à un en M4 |
| C8 | Playwright n'était pas planifié | Installé en **M3.2**, scénarios par sous-milestone (§13) |

**Dépendances de M4 (inchangées, toutes [EN ATTENTE]) :** backend M2 livré ; INT-01 (types partagés importables) ; INT-02 (temps réel) ; INT-03 (enveloppe des réponses) ; INT-05 (authentification, `playerId`) ; INT-12 (intégration du frontend dans le dépôt) ; INT-16 à INT-24 pour les règles non couvertes. Tant qu'elles ne sont pas levées, les services concernés restent locaux, sans bloquer M3.

### 11.2 Périmètre exact de M3.2 — « Fondations, hôtel vide »

**Inclus :**

| # | Élément | Détail |
|---|---|---|
| 1 | **Captures de référence** | Avant toute modification : captures Playwright du hall, du bureau, du HUD, d'un dialogue, d'un panneau et du menu pause de M3.1, conservées comme références |
| 2 | **Découpage technique sans changement visuel** | `HotelScene.ts` découpé en systèmes (joueur, PNJ, interactions, lumière, bulles) ; `hotelMap.ts` découpé en zones (hall, bureau) ; comportement identique |
| 3 | **Directrice (V6)** | Nouvelle apparence du personnage joué, dans la palette et le style actuels ; tous les textes existants au féminin (« Directrice · Niv. 1 », « Bonjour, directrice »…) |
| 4 | **Comptoir vide (V1, V2)** | Clara et le groom retirés **du début de partie seulement** : leurs sprites, portraits et dialogues sont **conservés dans le code** pour M3.6. Le décor du comptoir est conservé |
| 5 | **Passage derrière le comptoir (V4)** | Cloison gauche raccourcie en battant ; la directrice peut se placer derrière le comptoir |
| 6 | **Aile ouest (V5)** | Passage dans le mur ouest du hall ; couloir ; **chambres 101 à 104** (lit, chevet, armoire, porte avec plaque) avec **salle de bain** (lavabo, WC, douche) ; **WC publics** ; **local à linge** ; cloison de chantier « Bientôt » au bout du couloir (visuelle seulement). Nouveaux meubles dessinés avec les outils et la palette existants |
| 7 | **États de chambre visibles** | Les 5 états (§4.1) sur les plaques de porte (couleur + icône) et sur le tableau des clés ; interaction E sur le tableau des clés : liste des chambres avec leur état (panneau registre existant, lecture seule) |
| 8 | **Moteur local, fondations** | `features/game/sim/` : `rules.ts` (valeurs provisoires), état, moteur `tick`/`dispatch`, services par domaine (interfaces + versions locales, §10.2) ; transitions d'état de chambre autorisées ; argent en centimes ; score → niveau ; étoiles initiales |
| 9 | **Temps (V8)** | 1 minute de jeu = 1 s ; partie qui commence au jour 1, 07:00 |
| 10 | **HUD enrichi (V9)** | Argent réel du moteur (1 500 €), 2 étoiles, niveau + score + barre de progression, jauge de satisfaction (« — » sans client), bandeau « Mode démo » ; mêmes composants et styles |
| 11 | **Sauvegarde** | Sauvegarde versionnée (`localStorage`) : automatique, et manuelle depuis le menu pause ; « Continuer » sur l'écran titre ; une sauvegarde d'une version incompatible est refusée proprement |
| 12 | **Ouverture de « Premier jour » (V7, première partie)** | Objectifs jusqu'à l'arrivée du premier client : lire le carnet de la propriétaire, passer derrière le comptoir, visiter les chambres et le local à linge, consulter l'ordinateur. La suite (client) arrive en M3.3 |
| 13 | **Playwright (D-G7)** | `@playwright/test` en dépendance de développement (version figée) ; navigateur **Edge déjà installé** (`channel: "msedge"`), donc aucun téléchargement de navigateur ; `playwright.config.ts`, dossier `tests/e2e/`, script `npm run test:e2e` ; reprise du test de jeu temporaire actuel |
| 14 | **Documentation** | `PROGRESS.md`, `M3.md`, `README.md` (structure, commandes de test), crédits |

**Exclus de M3.2** (prévus plus tard) : arrivée de clients, check-in, check-out, paiements, ménage, demandes, personnel, constructions, restaurant. Les 2 clients décoratifs restent inchangés jusqu'à M3.3.

### 11.3 Critères pour déclarer M3.2 terminée

M3.2 n'est déclarée terminée que si **tous** les points suivants sont vérifiés par des exécutions réelles, consignées dans `PROGRESS.md`, **et** validés par la joueuse :

| # | Critère | Vérification |
|---|---|---|
| A1 | Typecheck, lint, format, build de production sans erreur | Commandes exécutées |
| A2 | Tous les tests Vitest passent ; couverture ≥ 80 % (objectif officiel), sans baisse injustifiée par rapport à M3.1 (98,4 %) | `vitest --coverage` |
| A3 | **Identité visuelle conservée** : hall, bureau, HUD, dialogues, panneaux et menu pause identiques aux captures de référence, à l'exception des seuls changements V1–V9 | Comparaison de captures Playwright + examen visuel |
| A4 | Carte : chambres 101–104, leurs salles de bain, WC publics, local à linge, arrière du comptoir et bureau atteignables depuis l'entrée ; aucune route de PNJ ne traverse un mur ou un meuble | Tests de carte (Vitest) |
| A5 | Moteur : état initial = 1 500 €, 2 étoiles, 4 chambres Disponibles, aucun employé, jour 1 07:00 ; seules les transitions d'état autorisées sont acceptées ; score → niveau correct ; aucune valeur chiffrée hors de `rules.ts` | Tests Vitest du moteur + recherche dans le code |
| A6 | Sauvegarde : sauvegarder → recharger la page → « Continuer » restaure le même état ; une version incompatible est refusée sans plantage | Vitest + Playwright |
| A7 | **Parcours Playwright au clavier dans Edge** : titre → nouvelle partie ; HUD « Directrice · Niv. 1 », 1 500 €, 2 étoiles, « Mode démo » ; personne derrière le comptoir ; marcher derrière le comptoir, dans chaque chambre et sa salle de bain, aux WC publics, au local à linge et au bureau ; objectifs de l'ouverture de « Premier jour » accomplis ; pause → sauvegarde → rechargement → reprise | `npm run test:e2e` |
| A8 | États de chambre : un changement d'état (via le point d'accès de test) met à jour la plaque de porte et le tableau des clés | Playwright |
| A9 | Aucune erreur dans la console du navigateur pendant les parcours | Playwright |
| A10 | Le jeu tourne sur http://localhost:3000 dans un navigateur visible, et les captures ont été examinées | Examen réel, signalé comme tel |
| A11 | Aucun fichier du backend modifié, aucun commit ni push ; aucun fichier ni composant visuel supprimé sans accord | Contrôle des fichiers modifiés |
| A12 | Documentation à jour (fait, reste à faire, résultats réels, valeurs ajustées) | `PROGRESS.md`, `M3.md`, `README.md` |

## 12. Intégration avec le backend NestJS (sans le modifier)

### 12.1 Principe

Le backend reste **intouché**. `ApiEngine` implémente la même interface `GameEngine` en appelant uniquement les endpoints de `lib/api/endpoints.ts` (contrat v1.0). Le choix se fait **par service** (§10.2), par configuration ; tous les services sont locaux par défaut tant que M2 n'est pas livré. Les adaptations nécessaires (formats de réponse, champs manquants) sont documentées dans `docs/integration-issues.md` au moment de l'intégration, sans jamais modifier le backend.

### 12.2 Correspondance action de jeu → contrat [VÉRIFIÉ : endpoints du contrat v1.0]

| Action de jeu | Endpoint(s) |
|---|---|
| Arrivées du jour, fiche client | `GET /reservations` (filtres), `GET /guests/:id` |
| Client sans réservation accepté | `POST /guests`, `POST /reservations` |
| Refus / annulation d'une réservation | rien (refus d'un client sans réservation) / `PATCH /reservations/:id` `{status:"CANCELLED"}` |
| Check-in + attribution | `GET /rooms?status=VACANT`, `POST /check-in` (contenu exact du DTO à vérifier — **[HYPOTHÈSE]** il porte la chambre) |
| États de chambre (Réservée, Sale, En cours de nettoyage, Disponible) | `PATCH /rooms/:id` |
| **Construire une chambre** | `POST /rooms` |
| **Embaucher** / modifier un employé | `POST /employees` / `PATCH /employees/:id` |
| Tâches (ménage, service, check-in) | `POST /employees/:id/tasks`, `PATCH /tasks/:id` (`TaskType` : `CLEAN_ROOM`, `DELIVER_ROOM_SERVICE`, `CHECK_IN_GUEST`, `CHECK_OUT_GUEST`…) |
| Demande de service | `POST /services`, `GET /services` |
| Réclamation | `POST /complaints`, `PATCH /complaints/:id` |
| Check-out, paiement, salaires, achats | `POST /check-out`, `POST /finance/transactions` |
| Fin de journée | `POST /finance/daily-close`, `GET /hotel-day` |
| Score, niveau, satisfaction globale | `GET /scoring` (`ScoringResult`) |
| Partie, sauvegarde | `GET/POST/PATCH /game-session` |
| Événements aléatoires | `POST /random-events` |
| Clients autonomes en direct | Socket.io `game:tick` / `game:event` (**[EN ATTENTE] INT-02**) |

### 12.3 Manques du contrat, à transmettre au coéquipier (aucun endpoint inventé)

| Proposition | Besoin |
|---|---|
| INT-16 | Satisfaction **par client** et ses modificateurs |
| INT-17 | Points de score par action (historique) ; aujourd'hui seulement un total |
| INT-18 | Liste des objectifs du jour ; aujourd'hui seulement un compteur |
| INT-19 | Zones construites, améliorations et achats (aucune ressource du contrat ne les représente) |
| INT-20 | Stocks (linge, produits, nourriture) |
| INT-21 | **La directrice comme acteur d'une tâche** : le contrat attribue les tâches à un employé, alors qu'au début il n'y en a aucun |
| INT-22 | Prix par type de chambre (lié à INT-04 : pas d'endpoint RoomType) |
| INT-23 | Frais d'embauche, salaires, horaires et licenciement : à représenter (transactions ? champs d'employé ?) |
| INT-24 | Clients sans réservation et refus (faut-il les enregistrer ?) |

La table `rules.ts`, testée et documentée, sert de **spécification** proposée au coéquipier, qui décide de l'adopter ou non côté backend.

---

## 13. Tests de bout en bout avec Playwright — ✅ VALIDÉ PAR LA JOUEUSE (installation en M3.2)

### 13.1 Mise en place prévue (en M3.2, pas avant)

| Élément | Choix | Raison |
|---|---|---|
| Paquet | `@playwright/test`, dépendance de développement, version figée | Outil E2E officiel du projet (FR-STK-09) |
| Navigateur | **Microsoft Edge déjà installé** (`channel: "msedge"`) | Aucun téléchargement de navigateur ; c'est le navigateur déjà utilisé pour les tests de jeu actuels |
| Serveur | Le serveur de développement sur le port 3000 (réutilisé s'il tourne, démarré sinon) | Un second `next dev` ou un `next build` en parallèle partageraient le dossier `.next` et se perturberaient ; le port 3001 est réservé au backend |
| Emplacement | `tests/e2e/` dans le frontend | Déplacé à la racine du dépôt (`tests/e2e/`, FR-STK-09) lors de l'intégration (INT-12) |
| Point d'accès de test | `window.__hotelEmpire` (existe déjà, absent en production), étendu avec : graine aléatoire, avance rapide du temps, lecture de l'état | Rendre les arrivées et les journées **déterministes** et rapides à tester. Les **déplacements et interactions se font toujours au vrai clavier** |
| Captures | `toHaveScreenshot` sur le hall, le bureau, le HUD, les menus | Garantir la conservation de l'identité visuelle (D-G4) |
| Commande | `npm run test:e2e` | Exécutée à chaque fin de sous-milestone ; résultats réels consignés |

**Limite connue :** en mode sans fenêtre, le rendu logiciel tourne à environ 27 images/s (constaté en M3.1). Les vérifications de vitesse de déplacement restent donc tolérantes ; les vérifications de règles passent par le moteur et l'avance rapide du temps.

### 13.2 Scénarios prévus

| Sous-milestone | Scénarios Playwright |
|---|---|
| **M3.2** | Écran titre → nouvelle partie ; HUD initial (Directrice, 1 500 €, 2 étoiles, Mode démo) ; comptoir vide ; accès derrière le comptoir ; visite des 4 chambres, salles de bain, WC, local à linge, bureau ; objectifs d'ouverture ; états de chambre affichés ; sauvegarde → rechargement → reprise ; captures de non-régression ; console sans erreur |
| **M3.3** | Arrivée automatique d'un client à 14:10 (graine fixe) **pendant que la joueuse est ailleurs** ; cloche + notification + icône ; file d'attente ; registre → check-in → tableau des clés ; **chambre sale refusée** ; accompagnement jusqu'à la chambre ; hôtel complet → refus poli / attente au salon / dédommagement ; patience épuisée → départ ; check-out → facture → encaissement (**argent augmenté du montant exact**) ; bilan du jour ; faillite après 2 bilans négatifs |
| **M3.4** | Ménage complet d'une chambre (déchets, draps, lit, serviettes, salle de bain, inspection) ; inspection ratée avec la liste des oublis ; stock de linge vide → ménage impossible ; WC publics nettoyés ; chambre pré-affectée (Réservée) |
| **M3.5** | Demande pendant le séjour visible (bulle, notification, liste HUD) ; servie à temps vs en retard (satisfaction et points) ; réclamation avec dialogue à choix ; client qui part plus tôt sous 25 de satisfaction |
| **M3.6** | Embauche de Clara (frais débités) ; arrivée le lendemain ; check-in fait par Clara ; la joueuse reprend une tâche ; salaire au bilan ; licenciement |
| **M3.7** | Achat d'une chambre → chantier visible → le lendemain, chambre accessible et sur le tableau des clés ; argent diminué du coût exact ; amélioration d'une chambre |
| **M3.8** | Commande de repas → cuisine → plateau → livraison → facturation |
| **M3.9** | Passage de niveau et déblocage ; objectifs du jour ; mission suivante (l'équilibrage sur 10 jours est vérifié par des parties simulées du moteur, plus rapides qu'en navigateur) |
| **M4** | Parcours officiel **check-in → séjour → check-out → clôture → score** contre le vrai backend (FR-QA-03), service par service |

---

## 14. Décisions — ✅ toutes VALIDÉES PAR LA JOUEUSE le 2026-12-12

Les 6 questions posées en v2 ont reçu une réponse ; elles sont enregistrées au §0bis (D-G1 à D-G8).

**Prochaine étape :** M3.2 (§11.2) peut être **préparée**. Son développement ne commence **qu'après une autorisation explicite** de la joueuse.
