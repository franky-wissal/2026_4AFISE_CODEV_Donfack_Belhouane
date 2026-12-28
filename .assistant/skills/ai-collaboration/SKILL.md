---
name: ai-collaboration
description: Processus de collaboration humain-IA du projet : 8 étapes, règles d'or, revue humaine obligatoire avant tout commit. À utiliser avant de générer du code ou une recommandation avec une IA, ou quand on demande comment l'IA doit être utilisée dans le projet.
---

# Skill : AI Collaboration – HOTEL EMPIRE

**Objectif :** Définir le processus de collaboration entre les développeurs humains et l'IA.

## Processus en 8 étapes

1. **Identifier le besoin** – Quelle fonctionnalité ou correction est nécessaire ?
2. **Consulter la documentation** – Lire `docs/architecture.md`, `docs/domain-model.md`, `docs/api-contracts.md`
3. **Consulter les skills** – Vérifier si un skill existant couvre le besoin
4. **Proposer la solution** – L'IA génère le code ou la recommandation
5. **Revue humaine** – Les deux développeurs relisent et valident le contenu généré
6. **Implémenter** – Intégrer le code sur la branche feature appropriée
7. **Tester** – Lancer les tests unitaires, d'intégration et E2E
8. **Documenter** – Mettre à jour les docs et les skills si nécessaire

## Règles d'or
- L'IA ne prend pas de décision sans validation humaine
- Aucun secret (token, mot de passe) ne doit être généré ou stocké par l'IA
- Les types partagés viennent de `shared/` (pas de redéfinition locale)
- Une PR est requise pour toute modification des contrats partagés (`shared/`, `backend/prisma/schema.prisma`, `docs/api-contracts.md`)

## Agents IA utilisés
- **Backend Developer Agent** – générer le code NestJS (domain, application, infrastructure, presentation)
- **Frontend Developer Agent** – générer le code Next.js + Phaser 3
- **Reviewer Agent** – relire le code généré et signaler les incohérences
- **Orchestrator Agent** – coordonner les deux développeurs et fusionner sur `develop`