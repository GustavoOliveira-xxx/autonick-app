#!/bin/bash
# Cópia do banco (pg_dump comprimido) em ./backups, mantendo as 14 mais recentes. Agende no cron para todo dia.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p backups
arquivo="backups/autonick-$(date +%Y%m%d-%H%M%S).sql.gz"
docker compose exec -T banco pg_dumpall -U postgres | gzip > "$arquivo"
chmod 600 "$arquivo"
ls -1t backups/autonick-*.sql.gz | tail -n +15 | xargs -r rm --
echo "[autonick] backup em $arquivo"
