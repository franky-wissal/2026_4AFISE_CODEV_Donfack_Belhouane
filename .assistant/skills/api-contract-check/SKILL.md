---
name: api-contract-check
description: Compare le contrat d'API (docs/api-contracts.md), les routes réellement exposées par le backend NestJS et les endpoints appelés par le frontend, puis liste les écarts. À utiliser avant de modifier un contrôleur, le contrat ou le client API, avant de fermer une issue liée à l'API, ou quand on demande « le backend respecte-t-il le contrat ? », « quelles routes manquent ? ».
---

# api-contract-check

Le contrat `docs/api-contracts.md` est la référence commune aux deux binômes. Ce skill vérifie, sans rien lancer ni modifier, que :
- chaque route du contrat est implémentée dans `backend/src/presentation/controllers/` ;
- le backend n'expose pas de route absente du contrat ;
- le frontend (`frontend/lib/api/endpoints.ts`) n'appelle que des routes du contrat qui sont implémentées.

## Étape 1 : comparer les routes

Depuis la racine du dépôt :

```bash
node .assistant/skills/api-contract-check/scripts/compare-routes.mjs           # rapport lisible
node .assistant/skills/api-contract-check/scripts/compare-routes.mjs --json    # pour un traitement
node .assistant/skills/api-contract-check/scripts/compare-routes.mjs --strict  # code de sortie 1 s'il y a un écart
```

Le script lit :
- les titres `#### MÉTHODE /api/...` du contrat ;
- les décorateurs `@Controller('…')` et `@Get/@Post/@Patch/@Put/@Delete('…')` des contrôleurs (préfixe global `/api`) ;
- les appels `endpoint("MÉTHODE", "/…")` du catalogue frontend.

Les paramètres sont normalisés (`:id`, `:employeeId` → `:param`) : seule la forme de la route compte.

## Étape 2 : vérifier au-delà des chemins

Le script ne compare que les méthodes et les chemins. Pour chaque route modifiée ou concernée par la tâche, contrôler aussi à la main :
1. **Corps et réponse** : les champs du contrat correspondent aux DTO du contrôleur et aux types de `shared/dtos.ts`. Aucun type ne doit être redéfini localement.
2. **Filtres** (`?hotelId=…`, `status`, dates) décrits dans le contrat et réellement lus par le contrôleur.
3. **Codes HTTP et format d'erreur** (section 2 du contrat) : renvoyés par le filtre d'exceptions.
4. **Règles métier** citées par le contrat (transitions de statut, suppression bloquée…) : appliquées dans `domain/` ou `application/`, jamais dans le contrôleur.

## Étape 3 : rapport

Présenter les écarts en trois groupes : **manquant dans le backend**, **absent du contrat**, **appelé par le frontend sans être prêt**. Pour chaque écart, proposer **une** correction :
- route à implémenter (backend) ;
- route à documenter dans le contrat. Toute modification du contrat demande **l'accord des deux binômes** ;
- appel frontend à retirer ou à différer.

Ne rien corriger sans accord. Si une correction est validée, elle devient une issue du milestone en cours (voir `create-milestone`), avec sa propre branche.

## Règles

- Le contrat ne change jamais en silence : toute évolution passe par une PR relue par les deux binômes.
- Ne pas inventer de route dans le frontend : il n'appelle que des routes présentes dans le contrat.
- Rapporter les résultats réels du script, jamais une estimation.
