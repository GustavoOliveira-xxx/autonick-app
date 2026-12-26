# Regras do repositório AutoniCK

## Commits
- Autor: `Gustavo Oliveira dos Santos <293885551+GustavoOliveira-xxx@users.noreply.github.com>`.
- Mensagens em minúsculas, terminando com `[skip ci]`, sem `Co-Authored-By` nem outras linhas de atribuição.
- Sem push forçado. Não alterar a `main` sem pedido explícito (é a versão publicada).

## Branch `auditoria` (computador de auditoria)
O dono do projeto audita num PC com Windows pelo `AutoniCK-auditoria.cmd`, que segue a branch `auditoria` e se atualiza sozinho
quando ela muda (confere a cada minuto): só páginas, sem reiniciar; Java ou banco, reiniciando. O navegador recarrega sozinho. Por isso, **toda alteração concluída e validada também vai para `auditoria`**:

```bash
git fetch origin auditoria && git merge --no-edit FETCH_HEAD   # na branch da sessão, se ela não contiver auditoria
git push origin HEAD:auditoria                                  # sempre avanço simples, nunca forçado
```

- Mudou CSS, JS ou outro arquivo estático da PWA: aumente `VERSAO` em `public/service-worker.js`, senão o navegador de
  auditoria continua com a cópia antiga em cache.
- Não envie para `auditoria` trabalho que não compila ou que quebra a abertura do AutoniCK local: o PC reinicia com ele.
