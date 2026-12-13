// AutoniCK · coreografia da página (GSAP, ScrollTrigger, SplitText) e ponte com o palco 3D.
// Rolagem sempre nativa do navegador: nada aqui prende ou suaviza a roda do mouse.
const { gsap, ScrollTrigger, SplitText, DrawSVGPlugin, ScrambleTextPlugin, CustomEase } = window;
gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin, ScrambleTextPlugin, CustomEase);
CustomEase.create('forja', 'M0,0 C0.16,0.9 0.24,1.04 1,1');

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const raiz = document.documentElement;
const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const toque = !window.matchMedia('(hover: hover) and (pointer: fine)').matches;
ScrollTrigger.config({ ignoreMobileResize: true });
const celular = () => window.innerWidth < 900;

/* ---------- dados ilustrativos ---------- */
const POLIGONO_SP = [
  [-53.1, -22.5], [-52.45, -21.7], [-51.9, -21.1], [-51.4, -20.6], [-51.05, -20.2], [-50.4, -19.95], [-49.6, -19.85], [-48.9, -19.98],
  [-48.2, -20.05], [-47.6, -20.1], [-47.25, -20.2], [-46.95, -20.75], [-46.65, -21.2], [-46.55, -21.7], [-46.45, -22.2], [-46.1, -22.6],
  [-45.75, -22.75], [-45.2, -22.62], [-44.75, -22.45], [-44.2, -22.6], [-44.55, -23.0], [-44.75, -23.35], [-45.1, -23.5], [-45.45, -23.75],
  [-46.0, -23.85], [-46.35, -24.0], [-46.8, -24.2], [-47.3, -24.55], [-47.9, -25.0], [-48.05, -25.25], [-48.4, -25.15], [-48.6, -24.75],
  [-49.0, -24.65], [-49.3, -24.3], [-49.6, -23.95], [-49.9, -23.3], [-50.4, -22.95], [-51.0, -22.75], [-51.6, -22.65], [-52.2, -22.55], [-52.8, -22.58],
];
const CIDADES = [
  { cidade: 'Campinas', bairro: 'Cambuí', cat: 'Serviços elétricos', lon: -47.06, lat: -22.9 },
  { cidade: 'São Paulo', bairro: 'Pinheiros', cat: 'Mercados', lon: -46.69, lat: -23.56 },
  { cidade: 'Ribeirão Preto', bairro: 'Jardim Sumaré', cat: 'Oficinas', lon: -47.81, lat: -21.18 },
  { cidade: 'Santos', bairro: 'Gonzaga', cat: 'Restaurantes', lon: -46.33, lat: -23.97 },
  { cidade: 'Bauru', bairro: 'Centro', cat: 'Assistência técnica', lon: -49.06, lat: -22.31 },
  { cidade: 'Sorocaba', bairro: 'Campolim', cat: 'Beleza', lon: -47.46, lat: -23.5 },
  { cidade: 'Presidente Prudente', bairro: 'Centro', cat: 'Construção', lon: -51.39, lat: -22.12 },
];
const PASSOS = [
  {
    lado: 'cliente',
    cliente: { estado: 'Enviado', titulo: 'Pedido enviado', texto: 'Troca de tomadas e da fiação da cozinha, com uma empresa de exemplo do Cambuí, em Campinas.', linha: [['Enviado em', '12/12, 09:14'], ['Situação', 'Aguardando a empresa']], acoes: [['Conversar no pedido', 'sec']] },
    business: { estado: 'Novo', titulo: 'Novo pedido de orçamento', texto: 'Um cliente pediu orçamento para trocar tomadas e a fiação da cozinha.', linha: [['Recebido', '12/12, 09:14'], ['Painel', 'Precisa de ação']], acoes: [['Montar orçamento', ''], ['Recusar', 'sec']] },
    narra: { cliente: 'Você encontra a empresa na vitrine, descreve o serviço e envia o pedido de orçamento.', business: 'O pedido chega no painel marcado como novo, na lista do que precisa de ação.' },
  },
  {
    lado: 'business',
    cliente: { estado: 'Orçamento recebido', titulo: 'Seu orçamento chegou', texto: 'A empresa respondeu com a versão 2 do orçamento, com validade definida.', linha: [['Serviço', 'R$ 380,00'], ['Materiais', 'R$ 100,00'], ['Total', 'R$ 480,00', 'total']], acoes: [['Aceitar', ''], ['Recusar', 'sec']] },
    business: { estado: 'Versão 2', titulo: 'Orçamento por regras', texto: 'As regras da empresa calculam a estimativa. Você confere, ajusta e envia.', linha: [['Mão de obra', 'R$ 300,00'], ['Material', 'R$ 100,00'], ['Deslocamento', 'R$ 80,00'], ['Total', 'R$ 480,00', 'total']], acoes: [['Enviar ao cliente', '']] },
    narra: { business: 'A empresa monta o orçamento à mão ou pelas regras que definiu, com versões e validade.', cliente: 'O cliente recebe o orçamento com os valores separados e decide se aceita.' },
  },
  {
    lado: 'cliente',
    cliente: { estado: 'Aceito', titulo: 'Você aceitou', texto: 'O aceite ficou registrado na versão 2 do orçamento.', linha: [['Aceito em', '12/12, 15:02'], ['Próximo passo', 'Agenda da empresa']], acoes: [['Conversar no pedido', 'sec']] },
    business: { estado: 'Aceito', titulo: 'Orçamento aceito', texto: 'Com o aceite, o serviço vira a ordem de serviço nº 37, pronta para a agenda da equipe.', linha: [['OS', 'nº 37'], ['Agenda', 'Terça, 14:00']], acoes: [['Abrir OS', ''], ['Reservar material', 'sec']] },
    narra: { cliente: 'Você aceita o orçamento. O aceite fica registrado com a versão que você aprovou.', business: 'O aceite chega na hora e o serviço vira ordem de serviço, pronta para a agenda.' },
  },
  {
    lado: 'business',
    cliente: { estado: 'Em execução', titulo: 'Serviço em andamento', texto: 'A equipe iniciou o serviço. Você vê cada atualização que a empresa publica.', linha: [['Situação', 'Em execução'], ['Atualização', 'Fiação nova passada']], acoes: [['Conversar no pedido', 'sec']] },
    business: { estado: 'Em execução', titulo: 'OS nº 37', texto: 'Iniciar, pausar, retomar e informar conclusão. Notas internas ficam só com a equipe.', linha: [['Material', '2 disjuntores reservados'], ['Equipe', 'Responsável de exemplo']], acoes: [['Pausar', 'sec'], ['Informar conclusão', '']] },
    narra: { business: 'A equipe executa a OS: inicia, pausa, retoma, baixa o material do estoque e informa a conclusão.', cliente: 'Do outro lado, o cliente vê a situação mudar, sem precisar perguntar.' },
  },
  {
    lado: 'cliente',
    cliente: { estado: 'Concluída', titulo: 'Serviço concluído', texto: 'Confira o trabalho. Se estiver tudo certo, confirme. Se não, peça revisão.', linha: [['Situação', 'Concluída'], ['Depois', 'Avaliar a empresa']], acoes: [['Confirmar recebimento', ''], ['Pedir revisão', 'sec']] },
    business: { estado: 'Concluída', titulo: 'Aguardando o cliente', texto: 'A OS foi concluída e a conta a receber já está no financeiro.', linha: [['Situação', 'Concluída'], ['A receber', 'R$ 480,00', 'total']], acoes: [['Publicar atualização', 'sec'], ['Encerrar OS', '']] },
    narra: { cliente: 'Você confirma o recebimento ou pede revisão. Depois, avalia a empresa.', business: 'A empresa vê a confirmação, encerra a OS e recebe a avaliação.' },
  },
];
const AVISOS = [
  { ic: 'P', cls: '', t: 'Novo pedido de orçamento', s: 'Instalação de ventilador de teto' },
  { ic: 'M', cls: 'az', t: 'Mensagem nova no pedido nº 0142', s: 'Conversa com o cliente' },
  { ic: 'A', cls: 'ou', t: 'Orçamento aceito', s: 'Versão 2, troca de fiação' },
  { ic: 'OS', cls: 'az', t: 'OS nº 37 concluída pela equipe', s: 'Aguardando confirmação do cliente' },
  { ic: '★', cls: 'ou', t: 'Nova avaliação recebida', s: 'Pedido nº 0139' },
  { ic: 'P', cls: '', t: 'Novo pedido de produto', s: 'Reserva feita no estoque após o aceite' },
];
const FUNDOS = { heroi: '#07040d', lados_business: '#16050a', lados_cliente: '#040f1f', sino: '#0d0817', erp: '#07040d', mapa: '#040b17', pedido: '#0b0614', ck: '#07040d', final: '#14050a' };

/* ---------- estado compartilhado com o palco 3D ---------- */
const E = {
  intro: reduzido ? 1 : 0, lado: 1, passo: 0, pulso: 0, explodir: false, reduzido,
  mouse: { x: 0, y: 0, px: -9999, py: -9999 }, mapaFoco: 0, mapaRevela: reduzido ? 1 : 0,
  poligonoSP: POLIGONO_SP, cidades: CIDADES,
  els: {
    heroi: $('#heroi'), heroiLogo: $('.heroi__reserva'), heroiTitulo: $('.heroi__titulo'), lados: $('#lados'), cartao: $('#cartao3d'),
    final: $('#final'), finalTitulo: $('.final__titulo'), sinoPalco: $('#sino-palco'), mapaPalco: $('#mapa-palco'),
  },
};

/* ---------- rolagem nativa ---------- */
const irParaY = (y) => window.scrollTo({ top: y, behavior: reduzido ? 'auto' : 'smooth' });
function irPara(alvo) { irParaY(alvo.getBoundingClientRect().top + scrollY); }
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const id = a.getAttribute('href'); const alvo = id.length > 1 && $(id);
  if (!alvo) return;
  e.preventDefault(); irPara(alvo);
  if (id === '#conteudo') alvo.focus({ preventScroll: true });
}));

/* ---------- abertura ---------- */
// Nome acessível no título inteiro (o aria-label que o SplitText poria em cada linha não vale num span comum).
function dividirTitulo(seletor) {
  const titulo = $(seletor);
  titulo.setAttribute('aria-label', $$('.linha', titulo).map((l) => l.textContent.trim()).join(' '));
  $$('.linha', titulo).forEach((l) => l.setAttribute('aria-hidden', 'true'));
  return new SplitText(`${seletor} .linha`, { type: 'chars,words', charsClass: 'ch', wordsClass: 'pal', aria: 'none' });
}
const tituloHeroi = dividirTitulo('.heroi__titulo');
const tituloFinal = dividirTitulo('.final__titulo');
function entradaHeroi() {
  const tl = gsap.timeline();
  tl.to(E, { intro: 1, duration: 2.2, ease: 'power2.inOut' }, 0)
    .from(tituloHeroi.chars, { yPercent: 120, rotate: 12, opacity: 0, duration: 0.9, ease: 'forja', stagger: 0.025 }, 0.1)
    .from('.selo', { y: 20, opacity: 0, duration: 0.6 }, 0.2)
    .from('.heroi__lead', { y: 30, opacity: 0, duration: 0.8 }, 0.55)
    .from('.heroi__acoes .btn', { y: 30, opacity: 0, duration: 0.7, stagger: 0.08, clearProps: 'transform,opacity' }, 0.7)
    .from('.heroi__fatos li', { y: 16, opacity: 0, duration: 0.6, stagger: 0.08 }, 0.9)
    .from('.topo', { yPercent: -100, opacity: 0, duration: 0.8 }, 0.3)
    .from('.rolar', { opacity: 0, duration: 0.8 }, 1.3);
  return tl;
}
let tlIntro = null;
const EVENTOS_FIM = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
function finalizarIntro() {
  if (!tlIntro) return;
  const tl = tlIntro; tlIntro = null; tl.progress(1).kill();
  EVENTOS_FIM.forEach((ev) => window.removeEventListener(ev, finalizarIntro));
  gsap.to(['#intro', '#intro-pular'], { autoAlpha: 0, duration: 0.25, onComplete: () => raiz.classList.add('sem-intro') });
  entradaHeroi();
}
let jaViu = false;
try { jaViu = sessionStorage.getItem('autonick-abertura') === '1'; sessionStorage.setItem('autonick-abertura', '1'); } catch { /* sem sessionStorage: mostra a abertura */ }
if (reduzido) {
  raiz.classList.add('sem-intro');
} else if (jaViu || scrollY > 10) {
  raiz.classList.add('sem-intro');
  entradaHeroi();
} else {
  // abertura de ~1,2 s; qualquer roda, toque, clique ou tecla termina na hora (a rolagem nunca fica presa)
  const letras = $$('.intro__nome span');
  tlIntro = gsap.timeline({ onComplete: finalizarIntro });
  tlIntro.to('.intro__brasa', { scale: 1, opacity: 1, duration: 0.7, ease: 'power2.out' }, 0)
    .to(letras, { opacity: 1, duration: 0.01, stagger: 0.05 }, 0.05)
    .from(letras, { scale: 2.2, y: -24, duration: 0.3, ease: 'back.out(2)', stagger: 0.05 }, 0.05)
    .to('.intro__linha', { scaleX: 1, duration: 0.5, ease: 'power3.inOut' }, 0.2)
    .to('.intro__sub', { opacity: 1, duration: 0.4 }, 0.3)
    .to('.intro__sol', { scale: Math.hypot(innerWidth, innerHeight) / 10, duration: 0.45, ease: 'expo.in' }, 0.7)
    .to('.intro__nome, .intro__sub, .intro__linha', { opacity: 0, duration: 0.15 }, 1.0);
  $('#intro-pular').addEventListener('click', finalizarIntro);
  EVENTOS_FIM.forEach((ev) => window.addEventListener(ev, finalizarIntro, { passive: true }));
}

/* ---------- cursor e botões magnéticos ---------- */
if (!toque && !reduzido) {
  raiz.classList.add('tem-cursor');
  const cur = $('.cursor'), ponto = $('.cursor__ponto'), anel = $('.cursor__anel');
  const ax = gsap.quickTo(anel, 'x', { duration: 0.45, ease: 'power3' }), ay = gsap.quickTo(anel, 'y', { duration: 0.45, ease: 'power3' });
  window.addEventListener('pointermove', (e) => { gsap.set(ponto, { x: e.clientX, y: e.clientY }); ax(e.clientX); ay(e.clientY); }, { passive: true });
  $$('a, button, [data-tilt]').forEach((el) => {
    el.addEventListener('pointerenter', () => cur.classList.add('sobre-alvo'));
    el.addEventListener('pointerleave', () => cur.classList.remove('sobre-alvo'));
  });
  $$('.btn--mag').forEach((b) => {
    let r = null;
    b.addEventListener('pointerenter', () => { r = b.getBoundingClientRect(); }, { passive: true });
    b.addEventListener('pointermove', (e) => {
      if (!r) return;
      gsap.to(b, { '--tx': `${(e.clientX - r.left - r.width / 2) * 0.3}px`, '--ty': `${(e.clientY - r.top - r.height / 2) * 0.4}px`, duration: 0.4, ease: 'power3', overwrite: true });
    }, { passive: true });
    b.addEventListener('pointerleave', () => { r = null; gsap.to(b, { '--tx': '0px', '--ty': '0px', duration: 0.9, ease: 'elastic.out(1,0.35)', overwrite: true }); }, { passive: true });
  });
}
window.addEventListener('pointermove', (e) => {
  E.mouse.x = (e.clientX / innerWidth) * 2 - 1; E.mouse.y = -((e.clientY / innerHeight) * 2 - 1);
  E.mouse.px = e.clientX; E.mouse.py = e.clientY;
}, { passive: true });

/* ---------- service worker (só arquivos estáticos; registrado depois da abertura, sem disputar a rede) ---------- */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => setTimeout(() => {
    navigator.serviceWorker.register('/service-worker.js', { scope: '/' }).catch(() => {});
  }, 3000));
}

/* ---------- topo ---------- */
ScrollTrigger.create({ start: 40, end: 'max', refreshPriority: -1, onToggle: (s) => $('#topo').classList.toggle('rolou', s.isActive) });
const navLinks = $$('.topo__nav a');
navLinks.forEach((a) => {
  const sec = $(a.getAttribute('href'));
  ScrollTrigger.create({ trigger: sec, start: 'top 50%', end: 'bottom 50%', refreshPriority: -1, onToggle: (s) => a.classList.toggle('ativo', s.isActive) });
});

/* ---------- cor de fundo por seção ---------- */
// duas camadas fixas que se cruzam por opacidade (o fundo nunca repinta a página inteira durante a transição)
const camadasFundo = $$('.fundos i'); let fundoAtual = '', camadaAtiva = 0;
gsap.set(camadasFundo[0], { backgroundColor: FUNDOS.heroi, opacity: 1 });
function fundo(c) {
  if (c === fundoAtual) return; fundoAtual = c;
  const sai = camadasFundo[camadaAtiva]; camadaAtiva ^= 1; const entra = camadasFundo[camadaAtiva];
  gsap.set(entra, { backgroundColor: c, zIndex: 1 }); gsap.set(sai, { zIndex: 0 });
  gsap.fromTo(entra, { opacity: 0 }, { opacity: 1, duration: reduzido ? 0 : 0.8, ease: 'power1.out', overwrite: true });
}
['heroi', 'sino', 'erp', 'mapa', 'pedido', 'ck', 'final'].forEach((id) => {
  ScrollTrigger.create({ trigger: `#${id}`, start: 'top 55%', end: 'bottom 55%', refreshPriority: -1, onToggle: (s) => s.isActive && fundo(FUNDOS[id]) });
});

/* ---------- faixa ---------- */
const trilho = $('.faixa__trilho');
trilho.innerHTML += trilho.innerHTML;
if (!reduzido) {
  const loop = gsap.to(trilho, { xPercent: -50, duration: 38, ease: 'none', repeat: -1 });
  const inclinar = gsap.quickTo(trilho, 'skewX', { duration: 0.3, ease: 'power2' });
  ScrollTrigger.create({
    trigger: '.faixa', start: 'top bottom', end: 'bottom top', refreshPriority: -1,
    onUpdate: (s) => { const v = s.getVelocity() / 400; gsap.to(loop, { timeScale: 1 + Math.min(6, Math.abs(v)), duration: 0.3, overwrite: true }); inclinar(gsap.utils.clamp(-12, 12, -v * 2)); },
  });
}

/* ---------- dois lados ---------- */
const secLados = $('#lados'), chave = $('#chave'), giro = $('.cartao3d__giro');
const faces = { cliente: $('.face--cliente'), business: $('.face--business') };
const narraQuem = $('#narra-quem'), narraTxt = $('#narra-txt');
let passoAtual = -1, ladoAtual = 'cliente';
function preencherFace(face, d) {
  face.querySelector('[data-campo="estado"]').textContent = d.estado;
  face.querySelector('[data-campo="titulo"]').textContent = d.titulo;
  face.querySelector('[data-campo="texto"]').textContent = d.texto;
  face.querySelector('[data-campo="linha"]').innerHTML = d.linha.map(([a, b, c]) => `<div class="item ${c || ''}"><span>${a}</span><b>${b}</b></div>`).join('');
  face.querySelector('[data-campo="acoes"]').innerHTML = d.acoes.map(([t, c]) => `<span class="${c}">${t}</span>`).join('');
}
function narrar() {
  const p = PASSOS[passoAtual];
  narraQuem.textContent = ladoAtual === 'cliente' ? 'Visto pelo Cliente' : 'Visto pela empresa (Business)';
  narraTxt.textContent = p.narra[ladoAtual];
  if (!reduzido) gsap.fromTo([narraQuem, narraTxt], { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.06, overwrite: true });
}
function definirLado(lado, manual = false) {
  if (lado === ladoAtual && !manual) return;
  ladoAtual = lado;
  secLados.dataset.lado = lado;
  chave.setAttribute('aria-checked', String(lado === 'cliente'));
  chave.setAttribute('aria-label', lado === 'cliente' ? 'Ver o pedido como Business' : 'Ver o pedido como Cliente');
  faces.cliente.setAttribute('aria-hidden', String(lado !== 'cliente'));
  faces.business.setAttribute('aria-hidden', String(lado !== 'business'));
  E.lado = lado === 'cliente' ? 1 : 0;
  const ang = lado === 'cliente' ? 0 : 180;
  if (reduzido) gsap.set(giro, { rotateY: ang });
  else {
    gsap.timeline({ overwrite: true })
      .to(giro, { rotateY: ang, duration: 1.15, ease: 'back.out(1.3)' }, 0)
      .to(giro, { scale: 0.9, z: -80, duration: 0.35, ease: 'power2.in' }, 0)
      .to(giro, { scale: 1, z: 0, duration: 0.7, ease: 'elastic.out(1,0.5)' }, 0.35);
    gsap.fromTo(E, { pulso: 0.9 }, { pulso: 0, duration: 1.2, ease: 'power2.out' });
  }
  const ativo = ScrollTrigger.isInViewport(secLados, 0.3);
  if (ativo) fundo(FUNDOS[`lados_${lado}`]);
  narrar();
}
function definirPasso(i) {
  if (i === passoAtual) return;
  passoAtual = i; E.passo = i;
  $$('.passo').forEach((li, k) => { li.classList.toggle('atual', k === i); li.classList.toggle('feito', k < i); li.querySelector('button').setAttribute('aria-current', k === i ? 'step' : 'false'); });
  preencherFace(faces.cliente, PASSOS[i].cliente);
  preencherFace(faces.business, PASSOS[i].business);
  if (!reduzido) gsap.fromTo('.face [data-campo]', { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.45, stagger: 0.03, overwrite: true });
  definirLado(PASSOS[i].lado, true);
}
definirPasso(0);
chave.addEventListener('click', () => definirLado(ladoAtual === 'cliente' ? 'business' : 'cliente', true));
let stLados = null;
const ladosFixado = !reduzido && !celular();
let autoLados = null, pausaLados = 0;
function avancarLados() {
  autoLados = gsap.delayedCall(3.2, () => {
    if (Date.now() > pausaLados) definirPasso((passoAtual + 1) % 5);
    avancarLados();
  });
}
if (ladosFixado) {
  stLados = ScrollTrigger.create({
    trigger: secLados, start: 'top top', end: () => `+=${innerHeight * 3.6}`, pin: true, anticipatePin: 1,
    onUpdate: (s) => definirPasso(Math.min(4, Math.floor(s.progress * 5 * 0.999))),
    onToggle: (s) => s.isActive && fundo(FUNDOS[`lados_${ladoAtual}`]),
  });
} else {
  ScrollTrigger.create({ trigger: secLados, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => s.isActive && fundo(FUNDOS[`lados_${ladoAtual}`]) });
  if (!reduzido) ScrollTrigger.create({ trigger: secLados, start: 'top 70%', end: 'bottom 30%', onToggle: (s) => { autoLados?.kill(); autoLados = null; if (s.isActive) avancarLados(); } });
}
$$('.passo button').forEach((b, i) => b.addEventListener('click', () => {
  if (stLados) {
    const alvo = stLados.start + (stLados.end - stLados.start) * ((i + 0.5) / 5);
    irParaY(alvo);
  } else { pausaLados = Date.now() + 9000; definirPasso(i); }
}));
chave.addEventListener('click', () => { pausaLados = Date.now() + 9000; });
if (!reduzido) {
  gsap.from('.lados__cabeca > *, .chave', { scrollTrigger: { trigger: secLados, start: 'top 75%' }, y: 40, opacity: 0, duration: 0.8, stagger: 0.08, ease: 'forja' });
}

/* ---------- quem tocou ---------- */
const feed = $('#feed'); let idxAviso = 0, tocando = false;
function novoAviso(animar = true) {
  const a = AVISOS[idxAviso++ % AVISOS.length];
  const li = document.createElement('li');
  li.innerHTML = `<i class="${a.cls}">${a.ic}</i><span>${a.t}<small>${a.s}</small></span>`;
  feed.prepend(li);
  while (feed.children.length > 4) feed.lastElementChild.remove();
  if (animar && !reduzido) {
    gsap.from(li, { y: -24, opacity: 0, scale: 0.94, duration: 0.6, ease: 'back.out(1.7)' });
    gsap.from([...feed.children].slice(1), { y: -20, duration: 0.5, ease: 'power3.out' });
  }
}
novoAviso(false); novoAviso(false);
const ondas = $$('.sino__ondas path');
function efeitosHQ() {
  novoAviso(true);
  if (reduzido) return;
  const tl = gsap.timeline();
  tl.fromTo(ondas, { opacity: 1, scale: 0.6, transformOrigin: '50% 50%' }, { opacity: 0, scale: 1.25, duration: 0.9, stagger: 0.08, ease: 'power2.out' }, 0)
    .fromTo(ondas, { opacity: 1, scale: 0.6 }, { opacity: 0, scale: 1.25, duration: 0.9, stagger: 0.08, ease: 'power2.out' }, 0.45)
    .fromTo('.balao--blem', { opacity: 0, scale: 0.2, rotate: -25 }, { opacity: 1, scale: 1, rotate: 8, duration: 0.45, ease: 'back.out(3)' }, 0)
    .fromTo('.balao--quem', { opacity: 0, scale: 0.3, y: 20 }, { opacity: 1, scale: 1, y: 0, duration: 0.5, ease: 'back.out(2.4)' }, 0.25)
    .fromTo('.balao--novo', { opacity: 0, x: -30, rotate: -8 }, { opacity: 1, x: 0, rotate: -3, duration: 0.5, ease: 'back.out(2)' }, 0.5)
    .to('.balao', { opacity: 0, scale: 0.85, duration: 0.4, stagger: 0.06 }, 2.6);
  gsap.fromTo('#sino-palco', { x: -6 }, { x: 0, duration: 0.5, ease: 'elastic.out(1.2,0.25)', clearProps: 'x' });
  gsap.fromTo('.sino__raios', { '--brilho': 1 }, { '--brilho': 0, duration: 1 });
}
E.aoImpacto = efeitosHQ;
E.aoSinoPronto = () => { raiz.classList.add('sino-3d'); };
function tocar() {
  if (tocando) return;
  tocando = true; setTimeout(() => { tocando = false; }, 1800);
  if (E.tocarSino && E.tocarSino()) return;
  if (!reduzido) gsap.fromTo('.sino__poster', { rotate: -14, transformOrigin: '50% 8%' }, { rotate: 0, duration: 1.4, ease: 'elastic.out(1.4,0.2)' });
  setTimeout(efeitosHQ, reduzido ? 0 : 120);
}
$('#tocar').addEventListener('click', tocar);
if (!reduzido) {
  let timer = null;
  ScrollTrigger.create({
    trigger: '#sino', start: 'top 55%', end: 'bottom 35%',
    onToggle: (s) => { timer?.kill(); timer = null; if (s.isActive) { const laco = (t) => { timer = gsap.delayedCall(t, () => { tocar(); laco(6.5); }); }; laco(0.6); } },
  });
  ScrollTrigger.create({ trigger: '#sino', start: 'top bottom', end: 'bottom top', toggleClass: 'ativo' });
  gsap.from('.sino__titulo', { scrollTrigger: { trigger: '#sino', start: 'top 70%' }, scale: 0.6, rotate: -8, opacity: 0, duration: 0.9, ease: 'back.out(2)' });
}

/* ---------- ERP: cartões com inclinação e luz ---------- */
$$('[data-tilt]').forEach((el) => {
  const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3' }), ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' });
  if (toque) return;
  let r = null;
  el.addEventListener('pointerenter', () => { r = el.getBoundingClientRect(); }, { passive: true });
  el.addEventListener('pointermove', (e) => {
    if (!r) return;
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--px', `${x * 100}%`); el.style.setProperty('--py', `${y * 100}%`);
    if (!reduzido) { rx((0.5 - y) * 9); ry((x - 0.5) * 11); }
  }, { passive: true });
  el.addEventListener('pointerleave', () => { r = null; if (!reduzido) { rx(0); ry(0); } }, { passive: true });
});
const saldos = { fisico: 24, reservado: 6 };
const nFis = $('[data-saldo="fisico"]'), nRes = $('[data-saldo="reservado"]'), nDisp = $('[data-saldo="disponivel"]');
const contador = { f: reduzido ? 24 : 0, r: reduzido ? 6 : 0 };
function pintarSaldos() {
  const f = Math.round(contador.f), r = Math.round(contador.r);
  nFis.textContent = f; nRes.textContent = r; nDisp.textContent = Math.max(0, f - r);
  $('.barra-saldo__res').style.width = `${f ? (r / f) * 100 : 0}%`;
  $('.barra-saldo__disp').style.width = `${f ? ((f - r) / f) * 100 : 0}%`;
}
pintarSaldos();
function animarSaldos(dur = 1.2) { gsap.to(contador, { f: saldos.fisico, r: saldos.reservado, duration: dur, ease: 'power2.out', onUpdate: pintarSaldos }); }
const blocoEstoque = $('.bloco--estoque');
let reservaTimer = 0;
const reservar = () => {
  if (Date.now() - reservaTimer < 900) return; reservaTimer = Date.now();
  saldos.reservado = saldos.reservado >= 16 ? 4 : saldos.reservado + 3;
  animarSaldos(0.8);
  if (!reduzido) gsap.fromTo('.saldo--res', { scale: 1.08 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1,0.4)' });
};
blocoEstoque.addEventListener('pointerenter', reservar);
blocoEstoque.addEventListener('click', reservar);
if (!reduzido) {
  ScrollTrigger.create({ trigger: blocoEstoque, start: 'top 80%', once: true, onEnter: () => animarSaldos(1.6) });
  gsap.from('.bloco', { scrollTrigger: { trigger: '.bento', start: 'top 82%' }, y: 80, opacity: 0, rotationX: -14, duration: 1, stagger: 0.07, ease: 'forja' });
  ScrollTrigger.create({ trigger: '.bloco--fin', start: 'top 85%', once: true, onEnter: () => $('.barras').classList.add('on') });
  ScrollTrigger.create({ trigger: '.bloco--agenda', start: 'top 85%', once: true, onEnter: () => $('.agenda').classList.add('on') });
  gsap.from('.erp__cabeca > *', { scrollTrigger: { trigger: '.erp__cabeca', start: 'top 80%' }, y: 40, opacity: 0, duration: 0.8, stagger: 0.08 });
  const estados = $$('.os-estados span'); let ie = 0;
  const passoOS = () => { estados.forEach((e, k) => e.classList.toggle('on', k === ie)); ie = (ie + 1) % estados.length; estados.t = gsap.delayedCall(1.1, passoOS); };
  ScrollTrigger.create({ trigger: '.bloco--os', start: 'top bottom', end: 'bottom top', onToggle: (s) => { estados.t?.kill(); if (s.isActive) passoOS(); } });
  $('.bloco--equipe').addEventListener('pointerenter', () => $$('.perms i').forEach((i) => i.classList.toggle('on')));
} else { $$('.os-estados span')[1].classList.add('on'); $('.barras').classList.add('on'); $('.agenda').classList.add('on'); }

/* ---------- mapa de SP ---------- */
(function caminhoReserva() {
  const xs = (lon) => ((lon + 53.3) / 9.3) * 100, ys = (lat) => ((-lat - 19.7) / 5.8) * 70;
  $('#mapa-path').setAttribute('d', `M${POLIGONO_SP.map(([a, b]) => `${xs(a).toFixed(2)} ${ys(b).toFixed(2)}`).join(' L')} Z`);
})();
const campos = { cidade: $('#busca-cidade'), bairro: $('#busca-bairro'), cat: $('#busca-cat') };
if (!reduzido) {
  gsap.to(E, { mapaRevela: 1, ease: 'none', scrollTrigger: { trigger: '#mapa', start: 'top 85%', end: 'center 55%', scrub: 0.6 } });
  gsap.from('.mapa__texto > *', { scrollTrigger: { trigger: '#mapa', start: 'top 70%' }, x: -40, opacity: 0, duration: 0.8, stagger: 0.08 });
  let iBusca = 0, tBusca = null;
  const proximaBusca = () => {
    iBusca = (iBusca + 1) % CIDADES.length; const c = CIDADES[iBusca];
    E.mapaFoco = iBusca;
    gsap.to(campos.cidade, { duration: 0.8, scrambleText: { text: c.cidade, chars: 'ABCDEFGHIJKLMNOPRSTUV', speed: 0.6 } });
    gsap.to(campos.bairro, { duration: 0.8, delay: 0.15, scrambleText: { text: c.bairro, chars: 'abcdefghijlmnoprstuv', speed: 0.6 } });
    gsap.to(campos.cat, { duration: 0.8, delay: 0.3, scrambleText: { text: c.cat, chars: 'abcdefghijlmnoprstuv', speed: 0.6 } });
  };
  const lacoBusca = () => { tBusca = gsap.delayedCall(3.2, () => { proximaBusca(); lacoBusca(); }); };
  ScrollTrigger.create({ trigger: '#mapa', start: 'top 60%', end: 'bottom 30%', onToggle: (s) => { tBusca?.kill(); tBusca = null; if (s.isActive) lacoBusca(); } });
}

/* ---------- linha do pedido ---------- */
const trilha = $('.trilha'), svgT = $('.trilha__svg'), fogo = $('#trilha-fogo'), base = $('.trilha__base');
const faisca = document.createElement('span'); faisca.className = 'faisca'; faisca.setAttribute('aria-hidden', 'true'); trilha.appendChild(faisca);
const marcos = $$('.marco');
let fracMarcos = [], compTrilha = 1;
function desenharTrilha() {
  const r = trilha.getBoundingClientRect();
  const pts = marcos.map((m) => { const n = m.querySelector('.marco__n').getBoundingClientRect(); return [n.left - r.left + n.width / 2, n.top - r.top + n.height / 2]; });
  const x0 = celular() ? pts[0][0] : r.width / 2;
  let d = `M${x0} 0`; let prev = [x0, 0];
  pts.forEach((p) => { const dy = (p[1] - prev[1]) / 2; d += ` C${prev[0]} ${prev[1] + dy}, ${p[0]} ${p[1] - dy}, ${p[0]} ${p[1]}`; prev = p; });
  d += ` C${prev[0]} ${prev[1] + 60}, ${x0} ${r.height - 40}, ${x0} ${r.height}`;
  svgT.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
  svgT.setAttribute('preserveAspectRatio', 'none');
  fogo.setAttribute('d', d); base.setAttribute('d', d);
  const len = compTrilha = fogo.getTotalLength();
  fracMarcos = pts.map((p) => { let lo = 0, hi = len; for (let k = 0; k < 18; k++) { const mid = (lo + hi) / 2; if (fogo.getPointAtLength(mid).y < p[1]) lo = mid; else hi = mid; } return lo / len; });
}
desenharTrilha();
let progTrilha = reduzido ? 1 : 0;
function pintarTrilha() {
  gsap.set(fogo, { drawSVG: `0% ${progTrilha * 100}%` });
  const p = fogo.getPointAtLength(progTrilha * compTrilha);
  gsap.set(faisca, { x: p.x, y: p.y, opacity: progTrilha > 0.005 && progTrilha < 0.995 ? 1 : 0 });
  marcos.forEach((m, i) => m.classList.toggle('aceso', progTrilha >= fracMarcos[i] - 0.01));
}
pintarTrilha();
if (!reduzido) {
  ScrollTrigger.create({ trigger: trilha, start: 'top 65%', end: 'bottom 65%', scrub: 0.5, onUpdate: (s) => { progTrilha = s.progress; pintarTrilha(); } });
  gsap.from('.pedido__cabeca > *', { scrollTrigger: { trigger: '.pedido__cabeca', start: 'top 80%' }, y: 40, opacity: 0, duration: 0.8, stagger: 0.1 });
  gsap.from('.ck__item', { scrollTrigger: { trigger: '.ck__grade', start: 'top 85%' }, y: 60, opacity: 0, rotate: () => gsap.utils.random(-4, 4), duration: 0.9, stagger: 0.08, ease: 'back.out(1.5)' });
}

/* ---------- chamada final: explosão solar ---------- */
function explodir() {
  E.explodir = true;
  if (!reduzido) gsap.fromTo('.final__flash', { opacity: 0.9, scale: 0.1 }, { opacity: 0, scale: 1, duration: 1.5, ease: 'expo.out' });
}
if (!reduzido) {
  gsap.set(tituloFinal.chars, { yPercent: 120, opacity: 0 });
  ScrollTrigger.create({
    trigger: '#final', start: 'top 45%', once: false,
    onEnter: () => {
      explodir();
      gsap.to(tituloFinal.chars, { yPercent: 0, opacity: 1, rotate: 0, duration: 0.9, stagger: 0.03, ease: 'back.out(2)', overwrite: true });
    },
  });
  gsap.from('.final__caixa > p, .final__acoes .btn', { scrollTrigger: { trigger: '#final', start: 'top 40%' }, y: 40, opacity: 0, duration: 0.8, stagger: 0.08, delay: 0.4, clearProps: 'transform,opacity' });
  let ultimaExp = 0;
  $$('.js-explode').forEach((b) => b.addEventListener('pointerenter', () => { if (Date.now() - ultimaExp > 2600) { ultimaExp = Date.now(); explodir(); } }));
}

/* ---------- herói: parallax do texto ---------- */
if (!reduzido) {
  gsap.to('.heroi__texto', { yPercent: -18, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: '#heroi', start: 'top top', end: 'bottom top', scrub: true } });
}

/* ---------- palco 3D ---------- */
async function iniciar3D() {
  try {
    const { criarCena, webglDisponivel } = await import('./cena.js');
    if (!webglDisponivel()) { console.info('WebGL indisponível: a página segue com as imagens de reserva.'); return; }
    await criarCena({ canvas: $('#palco3d'), E, celular: celular() });
    raiz.classList.add('com-3d', 'mapa-3d');
  } catch (erro) {
    console.info('Palco 3D indisponível: a página segue com as imagens de reserva.', erro?.message || erro);
  }
}
iniciar3D();

let tRes = null;
window.addEventListener('resize', () => { tRes?.kill(); tRes = gsap.delayedCall(0.2, () => { desenharTrilha(); pintarTrilha(); }); });
document.fonts?.ready.then(() => { ScrollTrigger.refresh(); desenharTrilha(); pintarTrilha(); });
window.addEventListener('load', () => { ScrollTrigger.refresh(); desenharTrilha(); pintarTrilha(); });
