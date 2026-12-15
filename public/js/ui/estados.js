/**
 * Estados de tela obrigatórios (UX-001 §8, RF-188, RF-189, RNF-022).
 * Mensagens em linguagem simples (UX-001 §7).
 */
import { el, limpar } from './dom.js';
import { carimbo } from './forja-solar.js';

// Forja Solar: desenhos decorativos dos estados (aria-hidden; o texto continua sendo a informação).
const NS = 'http://www.w3.org/2000/svg';
function svg(classe, viewBox, partes) {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('class', classe);
  s.setAttribute('viewBox', viewBox);
  s.setAttribute('aria-hidden', 'true');
  s.setAttribute('focusable', 'false');
  for (const [tag, attrs] of partes) {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    s.append(n);
  }
  return s;
}
/** Martelo batendo no lingote, com faíscas: o carregando da Forja Solar. */
function desenhoMartelo() {
  return svg('estado-desenho estado-desenho--martelo', '0 0 220 104', [
    ['ellipse', { cx: 110, cy: 98, rx: 68, ry: 5, class: 'ed-sombra' }],
    ['path', { class: 'ed-ferro', d: 'M77 44H151V54H141Q133 56 130 63L129 75 141 85V95H83V85L95 75 94 63Q91 56 83 54Q61 54 41 48Q58 44 77 44Z' }],
    ['ellipse', { class: 'ed-brasa', cx: 117, cy: 38, rx: 30, ry: 10 }],
    ['rect', { class: 'ed-lingote', x: 97, y: 31, width: 40, height: 8, rx: 2 }],
    ['path', { class: 'ed-martelo', d: 'M130 16h58a3 3 0 0 1 0 6h-58zM108 10h20a3 3 0 0 1 3 3v15a3 3 0 0 1-3 3h-20a3 3 0 0 1-3-3V13a3 3 0 0 1 3-3z' }],
    ['path', { class: 'ed-faiscas', d: 'M118 31l-24-13M118 31l-30 1M118 31l24-15M118 31l30-2M118 31l-10-21M118 31l12-21' }],
  ]);
}
/** Lingote trincado com o sinal de alerta: o erro da Forja Solar. */
function desenhoLingote() {
  return svg('estado-desenho estado-desenho--lingote', '0 0 220 140', [
    ['ellipse', { cx: 110, cy: 122, rx: 76, ry: 7, class: 'ed-sombra' }],
    ['path', { class: 'ed-lingote-corpo', d: 'M58 66H162L184 112H36Z' }],
    ['path', { class: 'ed-lingote-topo', d: 'M58 66H162L152 52H68Z' }],
    ['path', { class: 'ed-trinca-brilho', d: 'M108 52l6 12-12 14 16 14-10 20' }],
    ['path', { class: 'ed-trinca', d: 'M108 52l6 12-12 14 16 14-10 20' }],
    ['circle', { class: 'ed-alerta', cx: 176, cy: 36, r: 17 }],
    ['path', { class: 'ed-alerta-sinal', d: 'M176 28V39M176 44.5v.2' }],
  ]);
}

export function mostrarCarregando(container, rotulo = 'Carregando informações') {
  limpar(container);
  container.setAttribute('aria-busy', 'true');
  container.append(
    el('div', { class: 'esqueleto', role: 'status' },
      el('span', { class: 'visualmente-oculto' }, `${rotulo}…`),
      desenhoMartelo(),
      el('div', { class: 'esqueleto__linha', 'aria-hidden': 'true' }),
      el('div', { class: 'esqueleto__linha', 'aria-hidden': 'true' }),
      el('div', { class: 'esqueleto__linha', 'aria-hidden': 'true' }),
    ),
  );
}

export function concluirCarregamento(container) {
  container.removeAttribute('aria-busy');
  limpar(container);
}

export function aviso(tipo, titulo, ...conteudo) {
  const icones = { info: 'i', sucesso: '✓', alerta: '!', erro: '✕' };
  const prefixos = { info: 'Informação', sucesso: 'Sucesso', alerta: 'Atenção', erro: 'Erro' };
  return el('div', { class: `aviso aviso--${tipo}` },
    tipo === 'sucesso' ? carimbo(titulo) : null,
    el('span', { class: 'aviso__icone', 'aria-hidden': 'true' }, icones[tipo]),
    el('div', { class: 'aviso__corpo' },
      el('p', {}, el('strong', {}, `${prefixos[tipo]}: `), titulo),
      ...conteudo,
    ),
  );
}

export function mostrarVazio(container, { titulo, texto, acao } = {}) {
  concluirCarregamento(container);
  container.append(
    el('div', { class: 'estado-vazio', role: 'status' },
      el('h2', {}, titulo),
      texto ? el('p', {}, texto) : null,
      acao ?? null,
    ),
  );
}

export function mostrarErro(container, { mensagem, aoTentarNovamente } = {}) {
  concluirCarregamento(container);
  const botao = aoTentarNovamente
    ? el('button', { type: 'button', class: 'botao botao--secundario', onclick: aoTentarNovamente }, 'Tentar novamente')
    : null;
  container.append(
    el('div', { role: 'alert', class: 'estado-erro' },
      desenhoLingote(),
      aviso('erro', mensagem ?? 'Não conseguimos carregar as informações agora.',
        el('p', {}, 'Verifique sua conexão. Nenhuma informação foi alterada.'),
        botao),
    ),
  );
}

export function mostrarNegado(container, mensagem = 'Seu perfil não permite esta ação nesta empresa.') {
  concluirCarregamento(container);
  container.append(
    el('div', { role: 'alert' },
      aviso('alerta', mensagem,
        el('p', {}, 'Se você precisa deste acesso, fale com quem administra a empresa.'),
        el('a', { href: '/business/empresas.html' }, 'Voltar para minhas empresas')),
    ),
  );
}

/** Direciona o erro do repositório para o estado de tela adequado. */
export function tratarErro(container, erro, aoTentarNovamente) {
  if (erro?.codigo === 'FORBIDDEN_ACTION' || erro?.codigo === 'TENANT_FORBIDDEN') {
    mostrarNegado(container, erro.message);
  } else if (erro?.codigo === 'NOT_FOUND') {
    concluirCarregamento(container);
    container.append(el('div', { role: 'alert' }, aviso('info', erro.message)));
  } else {
    mostrarErro(container, { mensagem: erro?.message, aoTentarNovamente });
  }
}
