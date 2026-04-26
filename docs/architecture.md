# Architecture cible

## Vue d'ensemble

- **Backend**: FastAPI (modulaire par domaines: auth, projets, RH, finance, dashboard)
- **Web**: React + TypeScript (dashboard, workflows managers)
- **Mobile**: React Native + Expo (suivi terrain et consultation KPI)
- **DB**: PostgreSQL (donn?es transactionnelles)
- **S?curit?**: JWT + RBAC
- **D?ploiement**: Docker + CI/CD GitHub Actions

## Domaines m?tiers agricoles

- Gestion des projets IT supportant irrigation, serres, tra?abilit?, supply chain.
- Pilotage multi-sites (r?gions agricoles marocaines).
- Consolidation financi?re en MAD.

## Modules backend

- `auth`: login et ?mission de jetons
- `projects`: CRUD projets et statuts
- `hr`: affectations et charge RH
- `finance`: co?ts/ventes/b?n?fices
- `dashboard`: indicateurs globaux

## ?volution recommand?e

1. Ajouter migration de sch?ma (Alembic).
2. Impl?menter permissions fines par r?le.
3. Ajouter audit log et tra?abilit? des actions.
4. Brancher BI (Metabase/PowerBI) pour reporting avanc?.
