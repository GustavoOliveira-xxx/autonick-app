// Página inicial: abas das telas do aplicativo, service worker e entrada da cena 3D.
const abas = [...document.querySelectorAll('.abas button')];
const pilhas = [...document.querySelectorAll('.pilha')];
const legenda = document.getElementById('legenda');
abas.forEach((aba, i) => {
  aba.addEventListener('click', () => {
    abas.forEach((outra, j) => outra.setAttribute('aria-pressed', String(i === j)));
    pilhas.forEach((pilha) => [...pilha.children].forEach((img, j) => img.classList.toggle('on', i === j)));
    legenda.textContent = aba.dataset.legenda;
  });
});

// Só arquivos estáticos; registrado depois da abertura, sem disputar a rede com a cena.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () =>
    setTimeout(() => {
      navigator.serviceWorker.register('/service-worker.js', { scope: '/' }).catch(() => {});
    }, 3000),
  );
}

// Sem WebGL, ou se a cena falhar, a página continua completa com a arte parada.
function temWebgl() {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    return false;
  }
}
const semCena = () => document.documentElement.classList.add('sem3d');
if (temWebgl()) import('./cena.js').then(({ iniciarGibi }) => iniciarGibi()).catch(semCena);
else semCena();

// Modo auditoria: recarrega sozinha quando chega versão nova (fora dele, não faz nada).
import('../../ui/auditoria.js').then((m) => m.seguirAuditoria()).catch(() => {});
