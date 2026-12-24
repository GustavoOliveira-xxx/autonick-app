#!/bin/bash
# Primeira instalação no servidor: cria o .env (domínio e senha do banco), sobe o banco, instala o esquema e liga tudo.
set -euo pipefail
cd "$(dirname "$0")"
if [ ! -f .env ]; then
  read -rp "Domínio público (ex.: autonick.seudominio.com.br ou 129-151-10-20.sslip.io): " dominio
  [ -n "$dominio" ] || { echo "Domínio obrigatório."; exit 1; }
  umask 077
  printf 'DOMINIO=%s\nPOSTGRES_PASSWORD=%s\n' "$dominio" "$(openssl rand -hex 24)" > .env
  # Máquinas grandes (Oracle Always Free, 12 GB): a API ocupa 3 GB de memória de verdade. A Oracle pode desligar instâncias
  # gratuitas que passam 7 dias com CPU, rede e memória abaixo de 20%; com a memória acima disso a regra não se cumpre.
  memoria_gb=$(awk '/MemTotal/ {print int($2/1048576)}' /proc/meminfo)
  if [ "$memoria_gb" -ge 8 ]; then
    echo 'JAVA_OPCOES_API=-Xms3g -Xmx4g -XX:+AlwaysPreTouch -XX:+UseSerialGC -Xss512k' >> .env
    echo "[autonick] máquina com ${memoria_gb} GB: API com 3 GB reservados."
  fi
  echo "[autonick] .env criado (só este servidor tem a senha)."
fi
mkdir -p segredos backups && chmod 700 segredos backups
./atualizar.sh --primeira-vez
