#!/bin/bash
# Primeira instalação no servidor: cria o .env (domínio e senha do banco), sobe o banco, instala o esquema e liga tudo.
set -euo pipefail
cd "$(dirname "$0")"
if [ ! -f .env ]; then
  read -rp "Domínio público (ex.: autonick.seudominio.com.br ou 129-151-10-20.sslip.io): " dominio
  [ -n "$dominio" ] || { echo "Domínio obrigatório."; exit 1; }
  umask 077
  printf 'DOMINIO=%s\nPOSTGRES_PASSWORD=%s\n' "$dominio" "$(openssl rand -hex 24)" > .env
  echo "[autonick] .env criado (só este servidor tem a senha)."
fi
mkdir -p segredos backups && chmod 700 segredos backups
./atualizar.sh --primeira-vez
