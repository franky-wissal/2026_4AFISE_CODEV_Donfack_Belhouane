# HOTEL EMPIRE – Rapport Final de Projet

**Auteurs:** Donfack (Développeur 1 – Backend), Belhouane (Développeur 2 – Frontend)  
**Date:** Décembre 2026  
**Cours:** 4AFISE – Codev 2026  
**Statut:** En cours de rédaction (M7)

---

## 1. Introduction

HOTEL EMPIRE est un serious game de gestion hôtelière en 2D top-down développé par deux étudiants dans le cadre d'un projet de codev. L'application suit une Clean Architecture avec un backend NestJS, un frontend Next.js + React + Phaser 3, et une base de données PostgreSQL partagée via Prisma.

## 2. Stack Technique

| Couche | Technologie |
|--------|-------------|
| Frontend | Next.js 14, React 18, Phaser 3, Tailwind CSS |
| Backend | NestJS 10, TypeScript |
| Base de données | PostgreSQL 15 |
| ORM | Prisma |
| Infrastructure | Docker, Docker Compose |
| Tests | Jest, Supertest, Vitest, React Testing Library, Playwright |
| API | REST JSON sous `/api`, WebSocket (Socket.io) |

## 3. Architecture

Le projet respecte une Clean Architecture avec séparation stricte des couches :

```
Presentation (NestJS controllers, React, Phaser)
    ↓
Application (Use cases)
    ↓
Domain (Entités, value objects, interfaces de repositories)
    ↴
Infrastructure (Prisma repositories, mappers)
```

## 4. Modèle de Domaine

12 entités partagées : Hotel, RoomType, Room, Reservation, Guest, Employee, EmployeeTask, Service, Complaint, FinancialTransaction, HotelDay, GameSession (+ GameState).

## 5. Jalons (M0–M7)

Voir le dossier `milestones/` pour le détail de chaque jalon.

## 6. Collaboration IA

Le projet utilise des skills et des agents IA documentés dans `.assistant/skills/` et `.assistant/agents/` (emplacement unique, voir `.assistant/README.md`). Le processus suit 8 étapes : identification, consultation, proposition, revue humaine, implémentation, test, documentation.

---

*Ce rapport sera complété et converti en PDF pour la livraison finale (M7).*