#!/bin/bash
# Primeira instalação no servidor: cria o .env (domínio e senha do banco), sobe o banco, instala o esquema e liga tudo.
set -euo pipefail
cd "$(dirname "$0")"
if [ ! -f .env ]; then
  read -rp "Domínio público (ex.: autonick.seudominio.com.br ou 129-151-10-20.sslip.io): " dominio
  [ -n "$dominio" ] || { echo "Domínio obrigatório."; exit 1; }
  umask 077
  printf 'DOMINIO=%s\nPOSTGRES_PASSWORD=%s\n' "$dominio" "$(openssl rand -hex 24)" > .env
  memoria_mb=$(awk '/MemTotal/ {print int($2/1024)}' /proc/meminfo)
  if [ "$memoria_mb" -lt 2000 ]; then
    # Máquinas pequenas (Google Cloud e2-micro, 1 GB): API e banco enxutos.
    echo 'JAVA_OPCOES_API=-Xmx256m -XX:MaxMetaspaceSize=160m -XX:ReservedCodeCacheSize=48m -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -Xss512k' >> .env
    printf 'PG_SHARED_BUFFERS=48MB\nPG_MAX_CONEXOES=30\n' >> .env
    echo "[autonick] máquina com ${memoria_mb} MB: API e banco em modo econômico."
  elif [ "$memoria_mb" -ge 8000 ]; then
    # Máquinas grandes (Oracle Always Free, 12 GB): a API ocupa 3 GB de verdade. A Oracle pode desligar instâncias gratuitas
    # que passam 7 dias com CPU, rede e memória abaixo de 20%; com a memória acima disso a regra não se cumpre.
    echo 'JAVA_OPCOES_API=-Xms3g -Xmx4g -XX:+AlwaysPreTouch -XX:+UseSerialGC -Xss512k' >> .env
    echo "[autonick] máquina com ${memoria_mb} MB: API com 3 GB reservados."
  fi
  echo "[autonick] .env criado (só este servidor tem a senha)."
fi
mkdir -p segredos backups && chmod 700 segredos backups
# Com menos de 2 GB de RAM, a compilação precisa de memória extra em disco (swap de 2 GB, criada uma vez).
if [ "$(awk '/MemTotal/ {print int($2/1024)}' /proc/meminfo)" -lt 2000 ] && [ "$(awk '/SwapTotal/ {print $2}' /proc/meminfo)" -eq 0 ]; then
  echo "[autonick] criando swap de 2 GB..."
  sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile >/dev/null && sudo swapon /swapfile
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
fi
./atualizar.sh --primeira-vez
