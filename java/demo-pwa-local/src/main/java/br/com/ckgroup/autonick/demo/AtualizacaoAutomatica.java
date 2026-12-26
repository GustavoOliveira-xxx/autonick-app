package br.com.ckgroup.autonick.demo;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Modo auditoria: com {@code AUTONICK_SEGUIR_BRANCH} definida, confere a cada {@code AUTONICK_SEGUIR_INTERVALO} segundos (60)
 * se a branch no GitHub tem um commit diferente do que está rodando.
 *
 * <ul>
 *   <li>Só mudaram páginas, documentos ou testes: avança a pasta do código ali mesmo, sem parar a API.</li>
 *   <li>Mudou Java, banco ou outra coisa: grava {@value #MARCA} na pasta da demonstração e encerra normalmente (API e
 *       PostgreSQL param pelo gancho de encerramento). O AutoniCK-auditoria.cmd vê a marca, baixa e abre de novo.</li>
 * </ul>
 *
 * O commit em uso fica em {@value #VERSAO}; a API o informa às páginas, que se recarregam quando ele muda
 * ({@code public/js/ui/auditoria.js}). Falhas de rede só adiam a conferência.
 */
final class AtualizacaoAutomatica {

    static final String MARCA = "reiniciar-para-atualizar";
    static final String VERSAO = "versao-auditoria.txt";
    private static final Pattern COMMIT = Pattern.compile("(?m)^([0-9a-f]{40})\\b");
    private static final List<String> SEM_REINICIO = List.of("public/", "docs/", "tests/", "referencias/", "design-lab/", "README.md", "CLAUDE.md");

    private final Path raiz;
    private final Path base;
    private final String branch;
    private String atual;

    private AtualizacaoAutomatica(Path raiz, Path base, String branch, String atual) {
        this.raiz = raiz;
        this.base = base;
        this.branch = branch;
        this.atual = atual;
    }

    /** Prepara o modo auditoria e registra o commit em uso; nulo quando ele está desligado ou não é possível. */
    static AtualizacaoAutomatica preparar(Path raiz, Path base) {
        String branch = System.getenv("AUTONICK_SEGUIR_BRANCH");
        if (branch == null || branch.isBlank()) return null;
        if (!branch.matches("[A-Za-z0-9._/-]+")) {
            System.err.println("[auditoria] nome de branch inválido em AUTONICK_SEGUIR_BRANCH.");
            return null;
        }
        String atual = commit(git(raiz, "rev-parse", "HEAD"));
        if (atual == null) {
            System.err.println("[auditoria] esta pasta não é um repositório Git; atualização automática desligada.");
            return null;
        }
        AtualizacaoAutomatica a = new AtualizacaoAutomatica(raiz, base, branch, atual);
        return a.registrarVersao() ? a : null;
    }

    Path arquivoVersao() {
        return base.resolve(VERSAO);
    }

    void iniciar() {
        long intervalo = Long.parseLong(valor("AUTONICK_SEGUIR_INTERVALO", "60"));
        System.out.println("[auditoria] atualização automática ligada: confere a branch " + branch + " a cada " + intervalo + " s.");
        Thread t = new Thread(() -> {
            boolean semResposta = false;
            while (true) {
                try {
                    TimeUnit.SECONDS.sleep(intervalo);
                } catch (InterruptedException erro) {
                    return;
                }
                String novo = commit(git(raiz, "ls-remote", "origin", "refs/heads/" + branch));
                if (novo == null) {
                    if (!semResposta) System.out.println("[auditoria] sem resposta do GitHub; continuo tentando a cada " + intervalo + " s.");
                    semResposta = true;
                    continue;
                }
                if (semResposta) System.out.println("[auditoria] GitHub respondeu de novo.");
                semResposta = false;
                if (novo.equals(atual)) continue;
                System.out.println();
                if (aplicarSemReiniciar()) {
                    System.out.println("[auditoria] páginas atualizadas para " + atual.substring(0, 7) + "; o navegador recarrega sozinho.");
                    continue;
                }
                System.out.println("[auditoria] versão nova no GitHub (" + novo.substring(0, 7) + "). Reiniciando para atualizar...");
                try {
                    Files.writeString(base.resolve(MARCA), novo + "\n");
                } catch (IOException erro) {
                    System.err.println("[auditoria] não foi possível gravar a marca de atualização: " + erro.getMessage());
                    continue;
                }
                System.exit(0);
            }
        }, "atualizacao-automatica");
        t.setDaemon(true);
        t.start();
    }

    /** Verdadeiro se a versão nova só mexe no que a API lê do disco a cada pedido e já está na pasta do código. */
    private boolean aplicarSemReiniciar() {
        if (git(raiz, "fetch", "-q", "origin", branch) == null) return false;
        String novo = commit(git(raiz, "rev-parse", "FETCH_HEAD"));
        String mudancas = novo == null ? null : git(raiz, "diff", "--name-only", "--no-renames", atual, novo);
        if (mudancas == null || !mudancas.lines().allMatch(m -> SEM_REINICIO.stream().anyMatch(m::startsWith))) return false;
        // Só avanço simples: nunca descarta alterações que existam na pasta.
        if (git(raiz, "merge", "-q", "--ff-only", novo) == null) return false;
        atual = novo;
        return registrarVersao();
    }

    private boolean registrarVersao() {
        try {
            Files.writeString(arquivoVersao(), atual);
            return true;
        } catch (IOException erro) {
            System.err.println("[auditoria] não foi possível registrar a versão em uso: " + erro.getMessage());
            return false;
        }
    }

    private static String commit(String saida) {
        if (saida == null) return null;
        Matcher m = COMMIT.matcher(saida);
        return m.find() ? m.group(1) : null;
    }

    /** Saída do comando, ou nulo se ele falhar. Avisos do Git (saída de erro) não se misturam com o resultado. */
    private static String git(Path raiz, String... argumentos) {
        String[] comando = new String[argumentos.length + 3];
        comando[0] = "git";
        comando[1] = "-C";
        comando[2] = raiz.toString();
        System.arraycopy(argumentos, 0, comando, 3, argumentos.length);
        try {
            Process p = new ProcessBuilder(comando).redirectError(ProcessBuilder.Redirect.DISCARD).start();
            p.getOutputStream().close();
            if (!p.waitFor(120, TimeUnit.SECONDS)) {
                p.destroyForcibly();
                return null;
            }
            String saida = new String(p.getInputStream().readAllBytes(), StandardCharsets.UTF_8).trim();
            return p.exitValue() == 0 ? saida : null;
        } catch (IOException erro) {
            return null;
        } catch (InterruptedException erro) {
            Thread.currentThread().interrupt();
            return null;
        }
    }

    private static String valor(String nome, String padrao) {
        String v = System.getenv(nome);
        return v == null || v.isBlank() ? padrao : v;
    }
}
