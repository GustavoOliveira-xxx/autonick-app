# AutoniCK num servidor sempre ligado

O Render gratuito desliga o serviço depois de 15 minutos sem acesso e demora até 1 minuto para acordar. Esta pasta põe o AutoniCK
numa máquina virtual própria, onde nada hiberna: **PostgreSQL 18 + API Java/PWA + Caddy (HTTPS automático)**, tudo em Docker,
com reinício automático, backup e atualização por um comando.

```
internet ──443/80──► Caddy (HTTPS Let's Encrypt) ──► API Java + PWA (8081) ──► PostgreSQL 18 (só na rede interna)
```

## Onde rodar (sem hibernar)

| Opção | Custo | Observações |
|---|---|---|
| **Oracle Cloud Always Free** (recomendado) | R$ 0 | VM ARM Ampere com até 4 núcleos e 24 GB de RAM, sempre ligada. Pede cartão só para verificar a identidade (não cobra no plano Always Free). Às vezes a região está sem capacidade para ARM: tente de novo mais tarde ou outra zona. |
| VPS pago (Hetzner, Contabo, Magalu Cloud, Locaweb etc.) | cerca de US$ 4 a 6 por mês | Mesmo passo a passo. Escolha pelo menos 2 GB de RAM. |
| Render pago (Starter) | US$ 7 por mês | Não hiberna e não precisa desta pasta; o banco continua no Neon. |
| Render gratuito + robô que acessa a cada 10 minutos | R$ 0 | Evita a hibernação, mas é um contorno frágil e o Render pode reiniciar a instância; não recomendado para uma versão "forte". |

Este guia segue a Oracle Cloud, mas qualquer servidor Ubuntu com Docker funciona igual.

## 1. Criar a máquina (Oracle Cloud)

1. Crie a conta em https://www.oracle.com/cloud/free/ (região mais próxima: **Brazil East (São Paulo)** ou **Vinhedo**).
2. **Compute > Instances > Create instance**:
   - Imagem: **Ubuntu 24.04** (Canonical).
   - Shape: **Ampere (VM.Standard.A1.Flex)**, 2 OCPU e 12 GB (dentro do gratuito).
   - Baixe a chave SSH que a tela oferece (ou cole a sua).
3. Anote o **IP público** da instância.
4. Abra as portas 80 e 443: na instância, **Subnet > Default Security List > Add Ingress Rules**, origem `0.0.0.0/0`, TCP, portas
   `80` e `443`.

## 2. Preparar o servidor (uma vez)

Conecte por SSH (`ssh ubuntu@IP_PUBLICO`) e rode:

```bash
sudo apt-get update && sudo apt-get install -y docker.io docker-compose-v2 git
```
```bash
sudo usermod -aG docker ubuntu && newgrp docker
```

As imagens Ubuntu da Oracle bloqueiam as portas também no firewall interno. Libere 80 e 443:

```bash
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT && sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT && sudo netfilter-persistent save
```

## 3. Domínio

O HTTPS precisa de um nome. Três caminhos gratuitos:

- **Sem domínio:** use o IP com `sslip.io`. Para o IP `129.151.10.20`, o domínio é `129-151-10-20.sslip.io`.
- **DuckDNS** (https://www.duckdns.org): um nome como `autonick.duckdns.org` apontando para o IP.
- **Domínio próprio:** crie um registro `A` apontando para o IP.

## 4. Instalar o AutoniCK

```bash
git clone https://github.com/GustavoOliveira-xxx/autonick.git && cd autonick/deploy/servidor
```
```bash
./preparar.sh
```

O `preparar.sh` pergunta o domínio, cria o `.env` com uma senha aleatória do banco (só no servidor), sobe o PostgreSQL, aplica todas as
migrations, gera as credenciais da API em `segredos/api.env` e liga API e Caddy. A primeira compilação leva alguns minutos. No fim:

```
https://SEU_DOMINIO/            página inicial
https://SEU_DOMINIO/api/saude   {"api":"ok","banco":"ok"}
```

## 5. Atualizar para uma versão nova

Depois de enviar a nova versão para o GitHub (branch que o servidor usa, normalmente `main`):

```bash
cd ~/autonick/deploy/servidor && ./atualizar.sh
```

Ele faz, em ordem: `git pull`, **backup do banco**, compilação, migrations novas (idempotente: só aplica as que faltam) e troca da
API. O segredo das sessões é mantido, então ninguém é deslogado pela atualização. Para outra branch: `git -C ~/autonick switch NOME`
antes.

## 6. Backups

- `./backup.sh` grava `backups/autonick-AAAAMMDD-HHMMSS.sql.gz` e mantém as 14 mais recentes. O `atualizar.sh` já chama antes de mexer no banco.
- Backup diário automático às 4h:

```bash
(crontab -l 2>/dev/null; echo "0 4 * * * $HOME/autonick/deploy/servidor/backup.sh >> $HOME/autonick-backup.log 2>&1") | crontab -
```

- Para guardar fora da máquina, copie a pasta `backups` de tempos em tempos (por exemplo com `scp` para o seu computador).
- Restaurar um backup (apaga o banco atual):

```bash
gunzip -c backups/ARQUIVO.sql.gz | docker compose exec -T banco psql -U postgres
```

## 7. Operação

| O quê | Comando |
|---|---|
| Ver se está tudo de pé | `docker compose ps` |
| Logs da API | `docker compose logs -f api` |
| Reiniciar a API | `docker compose restart api` |
| Parar tudo (dados ficam) | `docker compose down` |

Os contêineres têm `restart: unless-stopped`: voltam sozinhos se o processo cair ou a máquina reiniciar. O banco não fica exposto na
internet (só na rede interna do Docker); apenas o Caddy abre 80 e 443.

## O que muda em relação ao Render

- **Banco:** passa a ser um PostgreSQL 18 na própria máquina, com os mesmos esquemas e migrations. A demonstração pública cria um
  cenário fictício por visitante, então não há dados a migrar do Neon. O Neon e o Render atuais continuam como estão até você
  decidir desligá-los.
- **Arquivos enviados** (logos, imagens, anexos) ficam num volume persistente, e não mais em `/tmp`.
- **X-Forwarded-For:** a API só confia no cabeçalho vindo da rede interna do Caddy (`172.30.0.0/24`).
- Quando o novo endereço estiver no ar, troque o link `autonick.onrender.com` no `README.md` da raiz.
