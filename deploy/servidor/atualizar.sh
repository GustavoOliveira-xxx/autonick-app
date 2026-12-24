#!/bin/bash
# Atualiza o AutoniCK no servidor: pega a versão nova do Git, faz backup do banco, aplica as migrations novas e troca a API.
# Uso: ./atualizar.sh                (atualiza a partir da branch atual)
#      ./atualizar.sh --sem-git      (só reconstrói o que já está na pasta)
set -euo pipefail
cd "$(dirname "$0")"
primeira=false; semgit=false
for a in "$@"; do case "$a" in --primeira-vez) primeira=true ;; --sem-git) semgit=true ;; esac; done
[ -f .env ] || { echo "Rode ./preparar.sh primeiro."; exit 1; }
if ! $primeira && ! $semgit; then git -C ../.. pull --ff-only; fi
docker compose up -d banco
if ! $primeira; then ./backup.sh; fi
docker compose --profile instalacao build instalador api
docker compose --profile instalacao run --rm instalador
docker compose up -d --remove-orphans api caddy
echo "[autonick] pronto. Saúde: https://$(grep '^DOMINIO=' .env | cut -d= -f2)/api/saude"
