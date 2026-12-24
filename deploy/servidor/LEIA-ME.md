# AutoniCK num servidor sempre ligado

O Render gratuito desliga o serviço depois de 15 minutos sem acesso e demora até 1 minuto para acordar. Esta pasta põe o AutoniCK
numa máquina virtual própria, onde nada hiberna: **PostgreSQL 18 + API Java/PWA + Caddy (HTTPS automático)**, tudo em Docker,
com reinício automático, backup e atualização por um comando.

```
internet ──443/80──► Caddy (HTTPS Let's Encrypt) ──► API Java + PWA (8081) ──► PostgreSQL 18 (só na rede interna)
```

## Onde rodar (sem hibernar)

Pesquisado em dezembro de 2026, para pessoa física no Brasil e orçamento R$ 0:

| Opção | Situação |
|---|---|
| **Google Cloud e2-micro** (escolhida) | Grátis para sempre e sempre ligada. 1 GB de RAM, regiões só nos EUA, 30 GB de disco padrão e 1 GB por mês de saída de dados grátis. O pacote tem um modo econômico para ela: testado com limites de memória, a pilha toda usou cerca de 280 MB. |
| Oracle Cloud Always Free | Máquina bem maior (2 núcleos, 12 GB), mas o cadastro no Brasil passou a aceitar só empresa, com CNPJ. Se um dia houver CNPJ, o pacote também funciona lá (o `preparar.sh` se ajusta sozinho). |
| Render gratuito, Koyeb, Cloud Run | Hibernam sem acesso. Não resolvem. |

## 1. Conta no Google Cloud

1. Entre em https://console.cloud.google.com com a sua conta Google e aceite os termos.
2. Clique em **Ativar avaliação gratuita** (ou "Try for free"). Pede cartão para verificar a identidade; a avaliação dá US$ 300
   por 90 dias. Se aparecer tipo de conta, escolha **Individual / Pessoa física**. Se pedir CNPJ, pare e me avise.
3. **Ative a conta completa logo em seguida** (faixa no topo do console, "Ativar conta completa"). Sem isso, a máquina é desligada
   quando a avaliação acabar. A máquina e2-micro continua grátis; os créditos que sobrarem continuam valendo.
4. **Alerta de gastos (obrigatório para dormir tranquilo):** menu **Faturamento > Orçamentos e alertas > Criar orçamento**,
   valor **R$ 5**, alertas em 50%, 90% e 100%. Se algo começar a cobrar, chega e-mail antes.

## 2. Criar a máquina

Menu **Compute Engine > Instâncias de VM** (na primeira vez clique em **Ativar** a API e espere um minuto) **> Criar instância**:

- **Nome:** `autonick`.
- **Região:** **us-east1 (Carolina do Sul)**, a mais próxima do Brasil entre as gratuitas. Zona: qualquer uma.
- **Configuração da máquina:** série **E2**, tipo **e2-micro** (o painel pode mostrar um preço estimado; o nível gratuito desconta).
- **SO e armazenamento > Alterar:**
  - Sistema operacional **Ubuntu**, versão **Ubuntu 24.04 LTS** (x86/64, não a "Minimal" nem a Arm).
  - Tipo de disco: **Disco permanente padrão** (Standard persistent disk). O padrão da tela costuma ser "equilibrado", que é cobrado.
  - Tamanho: **30 GB**.
- **Proteção de dados / Backups:** escolha **Sem backups** (os snapshots automáticos são cobrados; o `backup.sh` cuida do banco).
- **Rede:** marque **Permitir tráfego HTTP** e **Permitir tráfego HTTPS**.
- **Observabilidade:** desmarque a instalação do Ops Agent (consome memória).
- **Criar.** Quando aparecer o círculo verde, copie o **IP externo**.

## 3. Entrar na máquina e instalar o Docker

Na lista de instâncias, clique em **SSH** ao lado da `autonick`. Abre um terminal no navegador, sem precisar de chave. Cole:

```bash
curl -fsSL https://get.docker.com | sudo sh && sudo apt-get install -y git && sudo usermod -aG docker $USER && newgrp docker
```

### Domínio

O HTTPS precisa de um nome. Sem domínio próprio, use o IP com `sslip.io`: para o IP `34.75.10.20`, o domínio é
`34-75-10-20.sslip.io`. Também servem um nome do DuckDNS (https://www.duckdns.org) ou um domínio próprio com registro `A` para o IP.
Se a máquina for parada e ligada de novo pelo painel, o IP pode mudar; aí rode `nano .env`, troque o `DOMINIO` e rode `./atualizar.sh --sem-git`.

## 4. Instalar o AutoniCK

Ainda no terminal SSH:

```bash
git clone -b claude/clever-albattani-hxpp8k https://github.com/GustavoOliveira-xxx/autonick-app.git && cd autonick-app/deploy/servidor
```
```bash
./preparar.sh
```

(O `-b` usa a branch onde este pacote está. Quando ele estiver na `main`, troque com `git -C ~/autonick-app switch main`.)

O `preparar.sh` pergunta o domínio, cria o `.env` com uma senha aleatória do banco (só no servidor), sobe o PostgreSQL, aplica todas as
migrations, gera as credenciais da API em `segredos/api.env` e liga API e Caddy. Numa e2-micro ele também cria 2 GB de swap e liga o modo econômico. A primeira compilação leva de 10 a 20 minutos nessa máquina pequena; é normal. No fim:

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

## Custos a vigiar (Google)

- Saída de dados acima de 1 GB por mês é cobrada (centavos por GB). A primeira visita baixa poucos MB, então uma demonstração com
  pouco acesso fica dentro. O alerta de R$ 5 avisa antes de qualquer susto.
- Disco "equilibrado" ou SSD, snapshots, uma segunda VM ou outra região fora das três gratuitas são cobrados.

## O que muda em relação ao Render

- **Banco:** passa a ser um PostgreSQL 18 na própria máquina, com os mesmos esquemas e migrations. A demonstração pública cria um
  cenário fictício por visitante, então não há dados a migrar do Neon. O Neon e o Render atuais continuam como estão até você
  decidir desligá-los.
- **Arquivos enviados** (logos, imagens, anexos) ficam num volume persistente, e não mais em `/tmp`.
- **X-Forwarded-For:** a API só confia no cabeçalho vindo da rede interna do Caddy (`172.30.0.0/24`).
- Quando o novo endereço estiver no ar, troque o link `autonick.onrender.com` no `README.md` da raiz.
