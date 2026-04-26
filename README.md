# Plateforme de Gestion de Projets SI Agricoles (Maroc)

Cette solution fournit une base solide pour une application :
- Web (React + TypeScript, Vite)
- Mobile (React Native + Expo, référence)
- Backend API REST (NestJS + PostgreSQL ou SQLite en local)

## Cahier des charges

### 1. Contexte et objectifs

Développer une **plateforme de pilotage de projets informatiques** orientée secteur agricole (Maroc), utilisable par la direction, les chefs de projet, les équipes et des intervenants externes. Les objectifs sont : **visibilité du portefeuille**, **planification et suivi des livrables**, **contrôle budget / délais**, **collaboration contrôlée** et **traçabilité** des décisions.

### 2. Périmètre fonctionnel

| Lot | Description | Statut dans la base logicielle |
|-----|-------------|--------------------------------|
| **Authentification & RBAC** | Connexion sécurisée (JWT), rôles (Admin, Manager, Chef de projet, Collaborateur, Externe), garde d’accès sur les routes API | Implémenté |
| **Projets** | Création / mise à jour de projets (nom, description, statut, budgets, dates planifiées et réelles), liste filtrée selon les affectations | Implémenté |
| **Hiérarchie type Jira** | Project → Epic → Story → Task → SubTask ; vue agrégée hiérarchique | Implémenté (`/projects/:id/hierarchy`) |
| **Tâches & planning** | CRUD tâches, priorités, assignation, dates planifiées / réelles, écart planning | Implémenté |
| **Dépendances & chemin critique** | Graphe orienté acyclique (DAG), relations « blocks / blocked by », détection de cycle, chemin critique (CPM) | Implémenté |
| **Affectations projet → personnel** | L’admin affecte des utilisateurs à un projet ; seuls les membres (hors rôles pilotage élargis) accèdent au détail et aux données associées | Implémenté |
| **Workflow dynamique** | États et transitions configurables par projet, contrôle par rôle, champs obligatoires avant transition (ex. fin réelle pour Done) | Implémenté |
| **Automatisation** | Règles événementielles (ex. tâche terminée → notifier managers ; retard planning → alerter l’assigné) | Implémenté (moteur + règles seed) |
| **Pilotage** | Score de santé projet (Healthy / AtRisk / Critical), indicateurs charge, simulation charge, insights | Implémenté |
| **Tags & recherche** | Labels par projet, liaison aux tâches, recherche filtrée / requête simple type SQL | Implémenté (filtres sauvegardés : entité prête, UI évolutive) |
| **Gantt / baseline** | Ligne de base planning, déplacement de tâches avec propagation optionnelle sur les successeurs (DAG) | Implémenté (API + page Gantt) |
| **Audit** | Journal des changements (création, mise à jour, transition workflow) pour conformité et soutenance | Implémenté |
| **Temps & charge** | Feuilles de temps hebdomadaires, agrégations, rappels ; charge utilisateur | Implémenté (module dédié) |
| **Tableaux de bord** | Vue synthétique KPI (filtrée par droits projet) | Implémenté |
| **Notifications** | Messages utilisateur ; utilisées comme sortie des automatisations | Implémenté |
| **Portfolio / vue direction** | Tableau de bord multi-projets : vision portefeuille, priorités, risques, enveloppe budgétaire globale (voir détail ci-dessous) | Partiel (dashboard + budgets agrégés ; synthèse risques cross-projets à renforcer) |

### 2 bis. Gestion multi-projets (portfolio) — vue direction

**En entreprise, la vision portefeuille est un besoin majeur** : la direction et le COMEX ne pilotent pas une seule initiative, mais l’ensemble des projets, les arbitrages budget / délais / ressources et la surface de risque.

**Objectif** : offrir une **vue direction** consolidée sur le portefeuille, sans remplacer le détail opérationnel par projet.

**Dashboard global (portefeuille)** — périmètre cible :

| Axes | Contenu attendu |
|------|------------------|
| **Tous les projets** | Liste ou synthèse des projets **accessibles au rôle** (Admin / Manager / Chef de projet : vision élargie ; autres rôles : projets où l’utilisateur est affecté). Vue cohérente avec `GET /api/v1/projects` et le module **Dashboard** (`GET /api/v1/dashboard/overview`). |
| **Priorités** | Pilotage des priorités au niveau portefeuille : répartition des tâches / jalons critiques, alertes sur les écarts de planning — à croiser avec priorités tâches, chemin critique et **health score** par projet. |
| **Risques** | Agrégation des signaux de risque : retards, dépassement budget, charge excessive, projets en **AtRisk / Critical** (via `GET /api/v1/projects/:id/health`). Évolution prioritaire : **synthèse risques multi-projets** sur le dashboard direction. |
| **Budget total** | Enveloppe globale : **budget planifié** et **budget consommé** sur l’ensemble des projets du périmètre, taux de consommation — déjà exposés dans l’overview dashboard (agrégation côté API). |

**Rôles** : la vue portfolio s’adresse surtout à **Admin**, **Manager** et **Chef de projet** ; les indicateurs agrégés respectent les **règles d’accès projet** (pas de fuite de données hors périmètre).

### 3. Exigences non fonctionnelles

- **Sécurité** : API derrière authentification JWT ; moindre privilège sur les données projet (membres + rôles métier).
- **Déploiement** : backend NestJS ; base PostgreSQL en production ; **SQLite** possible pour développement local sans Docker.
- **Évolutivité** : modèle métier normalisé (workflows, automatisations, audit) pour extensions futures (ex. filtres sauvegardés UI, sprint ↔ tâches, **matrice risques / priorités portfolio** pour la vue direction).
- **Documentation** : README et tableau des endpoints pour intégration et soutenance.

### 4. Contraintes et livrables

- **Stack cible documentée** : monorepo avec `backend/` (NestJS), `web/` (React), dossiers `mobile/`, `data/`, `docs/` selon arborescence du dépôt.
- **Préfixe API** : par défaut `/api/v1` (voir configuration `API_PREFIX`).
- **Livrable attendu** : application web opérationnelle, API documentée par le présent cahier des charges et le README technique (sections ci-dessous).

## Architecture

- `backend/` API REST (NestJS), logique métier, sécurité, accès base de données
- `web/` interface managers et ingénieurs
- `mobile/` application terrain Android/iOS
- `data/` jeux de données d'exemple secteur agricole
- `docs/` documentation technique et déploiement
- `.github/workflows/` CI/CD de base

## Modèle métier avancé (Jira++)

- **Hiérarchie** : `Project` → `Epic` → `Story` → `Task` → `SubTask` (agrégation via `GET /api/v1/projects/:id/hierarchy`).
- **Graphe de dépendances (DAG)** : arêtes explicites `task_dependencies` + champ legacy `dependsOnTaskId` (FS) ; libellés **blocks / blocked by** sur `GET /api/v1/tasks/dependencies/graph?projectId=…` ; création avec détection de **cycle** (`POST /api/v1/tasks/dependencies`).
- **Chemin critique** : analyse CPM sur durées dérivées des dates planifiées (`GET /api/v1/tasks/planning/critical-path?projectId=…`).
- **Affectations projet** : table `project_members` ; seul **Admin** ajoute ou retire des membres (`POST/DELETE /api/v1/projects/:id/members`). **Collaborateur** / **Externe** ne voient et n’accèdent qu’aux projets où ils sont affectés (détail, tâches, feuilles de temps, dashboard filtré). **Admin**, **Manager** et **Chef de projet** conservent une vision élargie sans être obligés d’être membres.

### Plateforme « soutenance » (workflow, automatisation, pilotage)

| Domaine | Tables / notions | Endpoints principaux (`/api/v1/…`) |
|--------|-------------------|-------------------------------------|
| **Workflow dynamique** | `workflow_definitions`, `workflow_states`, `workflow_transitions` ; champ tâche `workflowStateKey` | `GET /tasks/workflow-definition?projectId=` · `POST /tasks/:id/workflow-transition` (rôles, champs obligatoires, validation manager sur certaines transitions) |
| **Automatisation** | `automation_rules` (trigger + conditions JSON + actions JSON) | Règles pré-seedées : Done → notifier managers · retard ≥ 3 j → notifier assigné ; événements **après transition** ou **update** |
| **Project health score** | Score 0–100, bandes Healthy / AtRisk / Critical | `GET /projects/:id/health` · `GET /projects/:id/workload-insights` · `GET /projects/:id/workload-simulate?assigneeId=&extraHours=` |
| **Charge / Gantt** | Baseline `baselinePlanned*` sur les tâches ; décalage avec cascade sur le DAG | `POST /projects/:id/planning/baseline` · `POST /tasks/:id/plan-shift` `{ deltaDays, cascade }` |
| **Tags & recherche** | `tags`, `task_tags` ; recherche structurée | `GET/POST /tasks/tags/definitions` · `POST /tasks/search` · liaison `POST /tasks/:id/tags` |
| **Audit trail** | `audit_log_entries` | `GET /projects/:id/audit-log` · `GET /tasks/:id/audit-log` |

Les **notifications** existantes sont utilisées comme canal de sortie des actions d’automatisation.

## Fonctionnalités couvertes (résumé)

- Authentification JWT, rôles et permissions (RBAC)
- Gestion des projets SI agricoles
- Gestion RH (affectations, suivi des tâches)
- Gestion financière (coûts, budgets projet)
- Tableaux de bord KPI et **périmètre portfolio** (dashboard multi-projets, budgets agrégés — enrichissement synthèse risques direction)

## Lancement rapide (Docker)

```bash
docker compose up --build
```

- API: http://localhost:8000
- Web: http://localhost:5173
- PostgreSQL: localhost:5432

## Comptes de test

Les comptes sont documentés dans `data/sample-users.json`.
