package br.com.ckgroup.autonick.osapi.web;

import br.com.ckgroup.autonick.osapi.config.AutenticacaoProperties;
import br.com.ckgroup.autonick.osapi.config.PwaProperties;
import br.com.ckgroup.autonick.osapi.plataforma.PoliticaDados;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Pattern;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Configuração pública da PWA quando ela é entregue pela API: backend Java na mesma origem. Só caminhos relativos e
 * indicadores; nunca segredos.
 */
@RestController
@ConditionalOnProperty(name = "autonick.pwa.pasta")
public class ConfigPublicaController {

    private static final Pattern COMMIT = Pattern.compile("[0-9a-f]{40}");

    private final Map<String, Object> config;
    private final Path versao;
    private final ObjectMapper json;

    public ConfigPublicaController(PwaProperties pwa, AutenticacaoProperties auth, PoliticaDados dados, ObjectMapper json) {
        this.config = config(pwa, auth, dados);
        this.versao = pwa.auditoria() ? Path.of(pwa.versaoArquivo()) : null;
        this.json = json;
    }

    static Map<String, Object> config(PwaProperties pwa, AutenticacaoProperties auth, PoliticaDados dados) {
        Map<String, Object> c = new LinkedHashMap<>();
        c.put("ambiente", pwa.backend());
        c.put("backend", pwa.backend());
        c.put("apiJava", "/api");
        c.put("neonAuthUrl", "/api/auth");
        c.put("neonDataApiUrl", "/api/dados");
        c.put("demonstracao", Map.of("ativa", auth.demo(), "publica", dados.demonstracaoPublica()));
        return c;
    }

    @GetMapping("/js/config/public-config.js")
    ResponseEntity<String> configuracao() throws IOException {
        Map<String, Object> c = new LinkedHashMap<>(config);
        String commit = commitEmAuditoria();
        if (commit != null) c.put("auditoria", commit);
        String corpo = "export const CONFIG_PUBLICA = Object.freeze(" + json.writeValueAsString(c) + ");\n";
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .contentType(MediaType.parseMediaType("text/javascript; charset=utf-8")).body(corpo);
    }

    /** Lido a cada pedido: no modo auditoria as páginas mudam sem reiniciar a API. */
    private String commitEmAuditoria() {
        if (versao == null) return null;
        try {
            String v = Files.readString(versao).trim();
            return COMMIT.matcher(v).matches() ? v : null;
        } catch (IOException semArquivo) {
            return null;
        }
    }
}
