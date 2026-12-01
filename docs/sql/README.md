# Week 5 SQL practice

Scripts follow `docs/DATA_MODEL.md`.

## Prerequisites

- Docker Desktop (recommended), **or** a local PostgreSQL 16+ with `psql`

If `docker compose up` cannot reach `docker.io` (common network timeout), pull via a mirror then tag:

```powershell
docker pull docker.m.daocloud.io/library/postgres:16-alpine
docker tag docker.m.daocloud.io/library/postgres:16-alpine postgres:16-alpine
```

## With Docker Compose

From the repo root:

```bash
docker compose up -d
docker compose exec -T db psql -U knowvia -d knowvia -f - < docs/sql/01_schema.sql
docker compose exec -T db psql -U knowvia -d knowvia -f - < docs/sql/02_seed.sql
docker compose exec -T db psql -U knowvia -d knowvia -f - < docs/sql/03_queries.sql
```

On Windows PowerShell, `Get-Content ... | docker compose exec` can corrupt UTF-8 SQL
(Chinese text / later statements may fail). Prefer copy-then-execute:

```powershell
docker compose cp docs/sql/01_schema.sql db:/tmp/01_schema.sql
docker compose exec -T db psql -U knowvia -d knowvia -v ON_ERROR_STOP=1 -f /tmp/01_schema.sql

docker compose cp docs/sql/02_seed.sql db:/tmp/02_seed.sql
docker compose exec -T db psql -U knowvia -d knowvia -v ON_ERROR_STOP=1 -f /tmp/02_seed.sql

docker compose cp docs/sql/03_queries.sql db:/tmp/03_queries.sql
docker compose exec -T db psql -U knowvia -d knowvia -f /tmp/03_queries.sql
```

Connection URL (for later Prisma week):

`postgresql://knowvia:knowvia@localhost:5432/knowvia`

## Reset

```bash
docker compose down -v
```
