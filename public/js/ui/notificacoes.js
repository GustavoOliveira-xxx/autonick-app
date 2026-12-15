/**
 * Avisos breves (toast) em região viva para leitores de tela.
 * Regra: nunca anunciar sucesso de operação sem confirmação do
 * servidor (RNF-034). No M01 só há avisos informativos.
 */
import { el } from './dom.js';

function regiao() {
  let r = document.getElementById('notificacoes');
  if (!r) {
    r = el('div', { id: 'notificacoes', class: 'notificacoes', role: 'status', 'aria-live': 'polite' });
    document.body.append(r);
  }
  return r;
}

export function notificar(texto, { acao, duracaoMs = 8000 } = {}) {
  const botao = acao ? el('button', { type: 'button', class: 'botao botao--destaque', onclick: acao.aoClicar }, acao.rotulo) : null;
  // Forja Solar: o aviso que some sozinho mostra uma barra que esfria no tempo dele (decorativa).
  const tempo = acao ? null : el('span', { class: 'notificacao__tempo', 'aria-hidden': 'true' });
  tempo?.style.setProperty('--duracao-aviso', `${duracaoMs}ms`);
  const item = el('div', { class: `notificacao${tempo ? ' notificacao--temporaria' : ''}` }, el('span', {}, texto), botao, tempo);
  regiao().append(item);
  if (!acao) setTimeout(() => item.remove(), duracaoMs);
  return item;
}
