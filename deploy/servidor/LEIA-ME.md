# AutoniCK num servidor sempre ligado

O Render gratuito desliga o serviço depois de 15 minutos sem acesso e demora até 1 minuto para acordar. Esta pasta põe o AutoniCK
numa máquina virtual própria, onde nada hiberna: **PostgreSQL 18 + API Java/PWA + Caddy (HTTPS automático)**, tudo em Docker,
com reinício automático, backup e atualização por um comando.

```
internet ──443/80──► Caddy (HTTPS Let's Encrypt) ──► API Java + PWA (8081) ──► PostgreSQL 18 (só na rede interna)
```

## Onde rodar (sem hibernar)

Pesquisado em dezembro de 2026:

| Opção | Custo | Observações |
|---|---|---|
| **Oracle Cloud Always Free** (recomendado) | R$ 0 | VM ARM Ampere com **2 núcleos e 12 GB de RAM** (a Oracle reduziu de 4 e 24 GB em 2026), sempre ligada, com região em São Paulo. Pede cartão só para verificar a identidade. Às vezes falta capacidade para ARM na região: tente de novo mais tarde. |
| Google Cloud e2-micro | R$ 0 | Sempre ligada, mas só 1 GB de RAM (apertado para Java + PostgreSQL), apenas em regiões dos EUA e 1 GB de saída de dados grátis por mês. Plano B. |
| VPS pago (Hetzner, Contabo, Magalu Cloud etc.) | cerca de US$ 4 a 6 por mês | Mesmo passo a passo. Pelo menos 2 GB de RAM. |
| Render gratuito, Koyeb, Cloud Run | R$ 0 | Hibernam sem acesso. Não resolvem. |

### Máquina ociosa (Oracle)

A Oracle pode desligar uma instância gratuita que passe 7 dias "ociosa": CPU abaixo de 20% (percentil 95), rede abaixo de 20% e,
nas máquinas ARM, memória abaixo de 20%. Um AutoniCK com pouco acesso ficaria abaixo nos três. Por isso o `preparar.sh`, ao ver
uma máquina com 8 GB ou mais, faz a API reservar 3 GB de memória de verdade (cerca de 25% de 12 GB), o que tira a máquina da regra.
Mesmo assim, se chegar um e-mail da Oracle avisando de instância ociosa, responda ligando-a de novo no painel e me avise.

## 1. Criar a máquina (Oracle Cloud)

1. Crie a conta em https://signup.cloud.oracle.com (plano Free Tier).
   - **Home Region: Brazil East (São Paulo).** Ela não pode ser trocada depois, e as máquinas grátis só existem na região de origem.
   - O cartão é só verificação. Não ative o "Pay As You Go" por enquanto.
2. **Menu > Compute > Instances > Create instance**:
   - Name: `autonick`.
   - Image: **Change image > Ubuntu > Canonical Ubuntu 24.04** (a versão sem "Minimal").
   - Shape: **Change shape > Ampere > VM.Standard.A1.Flex**, **2 OCPUs e 12 GB** de memória. Confira a etiqueta "Always Free-eligible".
   - Networking: deixe criar a rede nova e marque **Assign a public IPv4 address**.
   - SSH keys: **Save private key** (guarde o arquivo `.key`; sem ele não dá para entrar na máquina).
   - Create. Se aparecer "Out of capacity", tente de novo em algumas horas.
3. Quando ficar **Running**, copie o **Public IP address**.
4. Abra as portas 80 e 443: na página da instância, clique na **Subnet > Security > Default Security List > Add Ingress Rules**:
   Source CIDR `0.0.0.0/0`, IP Protocol TCP, Destination Port Range `80,443`.

## 2. Preparar o servidor (uma vez)

No Windows, abra o PowerShell na pasta onde salvou a chave e conecte:

```powershell
ssh -i .\NOME-DA-CHAVE.key ubuntu@IP_PUBLICO
```

Se o Windows reclamar das permissões da chave, rode antes `icacls .\NOME-DA-CHAVE.key /inheritance:r /grant:r "$($env:USERNAME):R"`.

Já dentro do servidor:

```bash
curl -fsSL https://get.docker.com | sudo sh && sudo apt-get install -y git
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
git clone -b claude/clever-albattani-hxpp8k https://github.com/GustavoOliveira-xxx/autonick-app.git && cd autonick-app/deploy/servidor
```
```bash
./preparar.sh
```

(O `-b` usa a branch onde este pacote está. Quando ele estiver na `main`, troque com `git -C ~/autonick-app switch main`.)

O `preparar.sh` pergunta o domínio, cria o `.env` com uma senha aleatória do banco (só no servidor), sobe o PostgreSQL, aplica todas as
migrations, gera as credenciais da API em `segredos/api.env` e liga API e Caddy. A primeira compilação leva alguns minutos. No fim:

```
https://SEU_DOMINIO/            página inicial
https://SEU_DOMINIO/api/saude   {"api":"ok","banco":"ok"}
```

## 5. Atualizar para uma versão nova

Depois de enviar a nova versão para o GitHub (branch que o servidor usa, normalmente `main`):

```bash
cd ~/autonick-app/deploy/servidor && ./atualizar.sh
```

Ele faz, em ordem: `git pull`, **backup do banco**, compilação, migrations novas (idempotente: só aplica as que faltam) e troca da
API. O segredo das sessões é mantido, então ninguém é deslogado pela atualização. Para outra branch: `git -C ~/autonick-app switch NOME`
antes.

## 6. Backups

- `./backup.sh` grava `backups/autonick-AAAAMMDD-HHMMSS.sql.gz` e mantém as 14 mais recentes. O `atualizar.sh` já chama antes de mexer no banco.
- Backup diário automático às 4h:

```bash
(crontab -l 2>/dev/null; echo "0 4 * * * $HOME/autonick-app/deploy/servidor/backup.sh >> $HOME/autonick-backup.log 2>&1") | crontab -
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
