package br.com.ckgroup.autonick.demo;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.concurrent.TimeUnit;

/**
 * Modo auditoria: com {@code AUTONICK_SEGUIR_BRANCH} definida, confere a cada {@code AUTONICK_SEGUIR_INTERVALO} segundos (60)
 * se a branch no GitHub tem um commit diferente do que está rodando. Se tiver, grava {@value #MARCA} na pasta da
 * demonstração e encerra normalmente (API e PostgreSQL param pelo gancho de encerramento). O AutoniCK-auditoria.cmd vê a
 * marca, baixa a versão nova e abre de novo. Falhas de rede só adiam a conferência.
 */
final class AtualizacaoAutomatica {

    static final String MARCA = "reiniciar-para-atualizar";

    private AtualizacaoAutomatica() {
    }

    static void iniciarSeConfigurada(Path raiz, Path base) {
        String branch = System.getenv("AUTONICK_SEGUIR_BRANCH");
        if (branch == null || branch.isBlank()) return;
        if (!branch.matches("[A-Za-z0-9._/-]+")) {
            System.err.println("[auditoria] nome de branch inválido em AUTONICK_SEGUIR_BRANCH.");
            return;
        }
        long intervalo = Long.parseLong(valor("AUTONICK_SEGUIR_INTERVALO", "60"));
        String atual = git(raiz, "rev-parse", "HEAD");
        if (atual == null) {
            System.err.println("[auditoria] esta pasta não é um repositório Git; atualização automática desligada.");
            return;
        }
        System.out.println("[auditoria] atualização automática ligada: confere a branch " + branch + " a cada " + intervalo + " s.");
        Thread t = new Thread(() -> {
            while (true) {
                try {
                    TimeUnit.SECONDS.sleep(intervalo);
                } catch (InterruptedException erro) {
                    return;
                }
                String remoto = git(raiz, "ls-remote", "origin", "refs/heads/" + branch);
                if (remoto == null || remoto.isBlank()) continue;
                String sha = remoto.split("\\s+")[0];
                if (sha.length() == 40 && !sha.equals(atual)) {
                    System.out.println();
                    System.out.println("[auditoria] versão nova no GitHub (" + sha.substring(0, 7) + "). Reiniciando para atualizar...");
                    try {
                        Files.writeString(base.resolve(MARCA), sha + "\n");
                    } catch (IOException erro) {
                        System.err.println("[auditoria] não foi possível gravar a marca de atualização: " + erro.getMessage());
                        continue;
                    }
                    System.exit(0);
                }
            }
        }, "atualizacao-automatica");
        t.setDaemon(true);
        t.start();
    }

    private static String git(Path raiz, String... argumentos) {
        String[] comando = new String[argumentos.length + 3];
        comando[0] = "git";
        comando[1] = "-C";
        comando[2] = raiz.toString();
        System.arraycopy(argumentos, 0, comando, 3, argumentos.length);
        try {
            Process p = new ProcessBuilder(comando).redirectErrorStream(true).start();
            p.getOutputStream().close();
            if (!p.waitFor(60, TimeUnit.SECONDS)) {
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
