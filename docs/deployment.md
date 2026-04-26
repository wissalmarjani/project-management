# D?ploiement

## Pr?-requis

- Docker Desktop
- Node.js 20+
- Python 3.12+

## Environnement local

```bash
docker compose up --build
```

## CI/CD (base)

Pipeline d?fini dans `.github/workflows/ci.yml`:
- v?rifie build backend
- v?rifie build web

## Recommandations production

- Utiliser secrets manager (JWT, credentials DB)
- D?ployer backend derri?re reverse proxy (Nginx)
- Ajouter monitoring (Prometheus/Grafana)
- Segmenter environnements (dev, staging, prod)
