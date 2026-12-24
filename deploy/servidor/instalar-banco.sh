#!/bin/bash
# Roda dentro do contêiner "instalador", na mesma rede do banco (por isso 127.0.0.1). Escreve /segredos/api.env, que a API lê.
# O segredo das sessões é mantido entre atualizações (ninguém é deslogado a cada atualização); a senha do papel da API é renovada.
set -euo pipefail
destino=/segredos/api.env
anterior=""
[ -f "$destino" ] && anterior=$(grep '^AUTONICK_DEMO_SEGREDO=' "$destino" || true)
export AUTONICK_PUBLICO_ADMIN_URL="jdbc:postgresql://127.0.0.1:5432/postgres"
export AUTONICK_PUBLICO_ADMIN_USUARIO=postgres
export AUTONICK_PUBLICO_ADMIN_SENHA="$POSTGRES_PASSWORD"
for i in $(seq 1 30); do (echo > /dev/tcp/127.0.0.1/5432) 2>/dev/null && break; echo "[autonick] aguardando o banco..."; sleep 2; done
java -Dautonick.raiz=/autonick -Duser.home=/tmp/instalador -cp "/src/target/classes:/src/target/dependency/*" \
  br.com.ckgroup.autonick.demo.InstalarBancoPublico "$@"
gerado=/tmp/instalador/.autonick/demonstracao-publica-api.env
sed -e 's#jdbc:postgresql://127.0.0.1:5432/#jdbc:postgresql://banco:5432/#' "$gerado" > "$destino.novo"
[ -n "$anterior" ] && sed -i "s#^AUTONICK_DEMO_SEGREDO=.*#${anterior}#" "$destino.novo"
chmod 600 "$destino.novo"
mv "$destino.novo" "$destino"
rm -f "$gerado"
echo "[autonick] credenciais da API atualizadas (sem mostrar valores)."
