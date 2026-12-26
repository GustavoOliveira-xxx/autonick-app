/**
 * Modo auditoria (AutoniCK-auditoria.cmd): a página se recarrega sozinha quando a versão no computador muda.
 * Só age quando a API local informa o commit em uso (`auditoria` na configuração pública); fora disso não faz nada.
 * Com um campo em preenchimento ou uma janela aberta, avisa em vez de recarregar, para não perder o que foi digitado.
 */
import { CONFIG_PUBLICA } from '../config/public-config.js';

const CONFIGURACAO = '/js/config/public-config.js';
const INTERVALO_MS = 5000;

export function seguirAuditoria() {
  const emUso = CONFIG_PUBLICA.auditoria;
  if (!emUso) return;
  let digitou = false;
  let avisou = false;
  document.addEventListener('input', () => { digitou = true; }, true);

  const ocupada = () => Boolean(document.querySelector('dialog[open]'))
    || (digitou && [...document.querySelectorAll('input, textarea')].some((c) => c.offsetParent && c.value !== c.defaultValue));

  async function conferir() {
    if (document.hidden) return;
    let nova;
    try {
      const resposta = await fetch(CONFIGURACAO, { cache: 'no-store' });
      nova = /"auditoria":"([0-9a-f]{40})"/.exec(await resposta.text())?.[1];
    } catch {
      return; // o AutoniCK está reiniciando; a próxima conferência resolve
    }
    if (!nova || nova === emUso) return;
    if (!ocupada()) {
      await recarregar();
    } else if (!avisou) {
      avisou = true;
      const { notificar } = await import('./notificacoes.js');
      notificar('Chegou uma versão nova para auditar. Atualize quando terminar o que está fazendo.', {
        acao: { rotulo: 'Atualizar agora', aoClicar: recarregar },
      });
    }
  }

  setInterval(conferir, INTERVALO_MS);
  document.addEventListener('visibilitychange', conferir);
}

/** Descarta o service worker e as cópias estáticas da versão anterior, para nada antigo aparecer depois de recarregar. */
async function recarregar() {
  try {
    const registros = await navigator.serviceWorker?.getRegistrations() ?? [];
    await Promise.all(registros.map((r) => r.unregister()));
    if ('caches' in window) await Promise.all((await caches.keys()).map((nome) => caches.delete(nome)));
  } catch {
    // Sem acesso ao cache, recarregar ainda traz a página nova.
  }
  location.reload();
}
