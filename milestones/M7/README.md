# M7 – Docker, Report and Final Delivery

> **Document historique** : plan d'origine du jalon, statut et cases non mis à jour. État au 28/12/2026 : [`roadmap.md`](../../roadmap.md), §2.

**Version:** 1.0  
**Status:** Planned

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
**Planned** – à démarrer après M6

## Preuves de validation
- docker-compose.yml
- README.md
- rapport/ rapport final
- Tag main (ex: v1.0.0)
- Signature des deux développeurs