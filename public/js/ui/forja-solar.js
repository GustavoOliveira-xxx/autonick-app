/**
 * Forja Solar (versão 2): micro-interações do novo visual, sem regra de negócio.
 *
 * 1. Números que rolam: cada dígito gira até o valor final. O texto do elemento já é o valor final desde o primeiro
 *    instante (leitores de tela e testes leem o número certo); a fita de dígitos é só desenho em CSS (::after com texto
 *    alternativo vazio). Depois de girar, o elemento volta a ser texto puro.
 * 2. Carimbo nas decisões: um aviso de sucesso que confirma uma decisão (pedido aceito, orçamento enviado, OS iniciada,
 *    recebimento registrado...) ganha um selo carimbado. O aviso de sucesso só existe depois da resposta do servidor
 *    (RNF-034), então o carimbo nunca aparece antes da confirmação. O selo é decorativo: o texto vem de um atributo
 *    lido pelo CSS, fica fora do nome acessível e fora do texto do aviso.
 * 3. Luz que corre no metal: com mouse, o cartão sob o ponteiro recebe a posição da luz (só variáveis CSS pelo CSSOM,
 *    permitido pela CSP). No toque e com movimento reduzido, nada.
 * 4. Campo confirmado: ao sair de um campo obrigatório preenchido e válido, ele mostra um sinal de conferido.
 *    É só visual: a validação de verdade continua no formulário e no servidor.
 * 5. Efeitos pausados fora da tela: animações contínuas (andamento da OS, capa da vitrine) param quando saem da tela.
 *
 * Com movimento reduzido ou com as animações decorativas desligadas pela CK, nada gira, carimba ou acende.
 * Este módulo não toca o DOM ao ser importado (os testes de unidade importam estados.js no Node).
 */

const reduzido = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const desligadas = () => typeof document !== 'undefined' && document.documentElement.dataset.animacoes === 'desligadas';
const calmo = () => reduzido() || desligadas();

// ---- 1. Números que rolam ----

/** Mostra `texto` em `elemento` com os dígitos rolando de 0 até o valor. O texto final fica certo desde já. */
export function rolarNumero(elemento, texto) {
  if (!elemento) return;
  texto = String(texto);
  elemento.textContent = texto;
  if (calmo() || !/\d/.test(texto)) return;
  const digitos = [];
  const pedacos = [];
  for (const c of texto) {
    if (/\d/.test(c)) {
      const d = document.createElement('span');
      d.className = 'rolo';
      d.textContent = c;
      digitos.push([d, c]);
      pedacos.push(d);
    } else pedacos.push(c);
  }
  elemento.replaceChildren(...pedacos);
  const n = digitos.length;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    digitos.forEach(([d, c], i) => {
      d.style.setProperty('--atraso', `${((n - 1 - i) * 0.04).toFixed(2)}s`);
      d.style.setProperty('--v', c);
    });
  }));
  setTimeout(() => { if (elemento.isConnected && elemento.textContent === texto) elemento.textContent = texto; }, 1400 + n * 40);
}

// ---- 2. Carimbo nas decisões ----

const ACOES_OS = { iniciar: ['Iniciada', 'brasa'], pausar: ['Pausada', 'aco'], retomar: ['Retomada', 'brasa'], 'informar conclusão': ['Concluída', 'ok'],
  'reabrir para revisão': ['Reaberta', 'brasa'], encerrar: ['Encerrada', 'ok'] };
const CARIMBOS = [
  [/^Pedido aceito/, 'Aceito', 'ok'],
  [/^Pedido recusado/, 'Recusado', 'erro'],
  [/^Pedido concluído/, 'Concluído', 'ok'],
  [/^Pedido cancelado/, 'Cancelado', 'aco'],
  [/^Pedido enviado/, 'Enviado', 'ouro'],
  [/^Versão \d+ aprovada e enviada/, 'Enviado', 'ouro'],
  [/^Aceite registrado/, 'Aceito', 'ok'],
  [/^Recusa registrada/, 'Recusado', 'erro'],
  [/^Orçamento aceito/, 'Aceito', 'ok'],
  [/^Orçamento recusado/, 'Recusado', 'erro'],
  [/^Recebimento de .+ registrado/, 'Recebido', 'ok'],
  [/^Pagamento de .+ registrado/, 'Pago', 'ok'],
  [/^Recebimento confirmado/, 'Confirmado', 'ok'],
  [/^Entrega registrada/, 'Entregue', 'ok'],
  [/^Movimentação aprovada/, 'Aprovado', 'ok'],
  [/^Movimentação rejeitada/, 'Rejeitado', 'erro'],
  [/^Ordem de serviço cancelada/, 'Cancelada', 'aco'],
  [/^Venda cancelada/, 'Cancelada', 'aco'],
];

/** Rótulo e tom do carimbo para o título de um aviso de sucesso, ou null quando não é uma decisão. */
export function carimboDaDecisao(titulo) {
  if (typeof titulo !== 'string') return null;
  const acao = /^Ação registrada: (.+)\.$/.exec(titulo);
  if (acao) return ACOES_OS[acao[1]] ? { rotulo: ACOES_OS[acao[1]][0], tom: ACOES_OS[acao[1]][1] } : null;
  for (const [re, rotulo, tom] of CARIMBOS) if (re.test(titulo)) return { rotulo, tom };
  return null;
}

/** Selo decorativo para pôr dentro de um aviso de sucesso (ou null). Sem texto no DOM: o CSS lê data-carimbo. */
export function carimbo(titulo) {
  const c = carimboDaDecisao(titulo);
  if (!c || typeof document === 'undefined') return null;
  const s = document.createElement('span');
  s.className = `carimbo carimbo--${c.tom}${calmo() ? ' carimbo--parado' : ''}`;
  s.setAttribute('aria-hidden', 'true');
  s.dataset.carimbo = c.rotulo;
  return s;
}

// ---- 3 a 5. Luz, campo confirmado e pausa fora da tela ----

const ALVOS_LUZ = '.cartao, .ficha, .escudo, .cartao-acao';
let iniciado = false;
let observador = null;

/** Para as animações contínuas de `elemento` quando ele sai da tela (classe forja-pausada). */
export function pausarForaDaTela(elemento) {
  if (!elemento || typeof IntersectionObserver !== 'function') return elemento;
  observador ??= new IntersectionObserver((entradas) => {
    for (const e of entradas) e.target.classList.toggle('forja-pausada', !e.isIntersecting);
  }, { rootMargin: '80px' });
  observador.observe(elemento);
  return elemento;
}

function campoConfirmado(evento) {
  const entrada = evento.target;
  if (!(entrada instanceof HTMLInputElement || entrada instanceof HTMLSelectElement || entrada instanceof HTMLTextAreaElement)) return;
  const campo = entrada.closest('.campo');
  if (!campo) return;
  const tipo = entrada.type;
  if (tipo === 'checkbox' || tipo === 'radio' || tipo === 'hidden' || tipo === 'file') return;
  const ok = entrada.required && entrada.value.trim() !== '' && entrada.checkValidity() && entrada.getAttribute('aria-invalid') !== 'true';
  campo.classList.toggle('campo--ok', ok);
}

/** Liga as micro-interações da casca (chamado uma vez por iniciarLayout). */
export function iniciarForjaSolar() {
  if (iniciado || typeof document === 'undefined') return;
  iniciado = true;
  document.addEventListener('focusout', campoConfirmado, true);
  // Um campo marcado com erro perde o sinal de conferido na hora.
  document.addEventListener('input', (e) => {
    const campo = e.target?.closest?.('.campo--ok');
    if (campo && e.target.getAttribute?.('aria-invalid') === 'true') campo.classList.remove('campo--ok');
  }, true);
  const comMouse = typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!comMouse || reduzido()) return;
  let alvo = null;
  let x = 0;
  let y = 0;
  let pendente = false;
  document.addEventListener('pointermove', (e) => {
    const c = e.target?.closest?.(ALVOS_LUZ);
    if (!c || desligadas()) return;
    alvo = c; x = e.clientX; y = e.clientY;
    if (pendente) return;
    pendente = true;
    requestAnimationFrame(() => {
      pendente = false;
      if (!alvo) return;
      const r = alvo.getBoundingClientRect();
      alvo.style.setProperty('--mx', `${Math.round(x - r.left)}px`);
      alvo.style.setProperty('--my', `${Math.round(y - r.top)}px`);
    });
  }, { passive: true });
}
