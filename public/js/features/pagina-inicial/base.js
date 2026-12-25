// Base da cena da página inicial: contas de animação, palco WebGL, trilho de rolagem, ponteiro e texturas.
import * as THREE from '../../../vendor/three/three.module.min.js';
export { THREE };

export const ARTES = '/assets/pagina-inicial';
export const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const suave = (a, b, x) => {
  const t = lim((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const amort = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-k * dt));
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const sorte =
  (s = 1) =>
  () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

// Palco WebGL. Ajusta a resolução sozinho se a placa de vídeo não acompanhar.
export function palco(canvas, { fov = 35, dpr = 1.75, piso = 0.75 } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  const cena = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(fov, 1, 0.1, 600);
  const p = {
    r,
    cena,
    cam,
    w: 1,
    h: 1,
    t: 0,
    dt: 0,
    dpr: Math.min(devicePixelRatio || 1, dpr),
    passos: [],
    largo: true,
    dorme: false,
  };
  p.medir = () => {
    p.w = Math.max(1, canvas.clientWidth);
    p.h = Math.max(1, canvas.clientHeight);
    r.setPixelRatio(p.dpr);
    r.setSize(p.w, p.h, false);
    cam.aspect = p.w / p.h;
    cam.updateProjectionMatrix();
    p.largo = p.w > 820 && p.w > p.h;
  };
  new ResizeObserver(() => p.medir()).observe(canvas);
  p.rodar = () => {
    p.medir();
    let ant = performance.now(),
      soma = 0,
      n = 0,
      primeiro = true;
    const q = (agora) => {
      requestAnimationFrame(q);
      if (document.hidden || (p.dorme && !primeiro)) {
        ant = agora;
        return;
      } // fora da tela a cena descansa
      const ms = agora - ant;
      ant = agora;
      p.dt = Math.min(0.05, ms / 1000);
      p.t += calmo ? 0 : p.dt;
      if (ms < 250) {
        soma += ms;
        n++;
      }
      if (n >= 45) {
        const m = soma / n;
        soma = n = 0;
        if (m > 26 && p.dpr > piso * 1.05) {
          p.dpr = Math.max(piso, p.dpr * 0.8);
          p.medir();
        }
      }
      for (const f of p.passos) f(p);
      r.render(cena, cam);
      if (primeiro) {
        primeiro = false;
        canvas.classList.add('ok');
      }
    };
    requestAnimationFrame(q);
  };
  return p;
}

// Trilho: transforma a rolagem nativa num número contínuo (0 = primeira seção no centro, 1 = segunda...).
export function trilho(sel, k = 5) {
  const els = [...document.querySelectorAll(sel)],
    o = { els, n: els.length, v: 0, alvo: 0, vel: 0, i: 0 };
  let c = [];
  const medir = () => {
    c = els.map((e) => {
      const b = e.getBoundingClientRect();
      return b.top + scrollY + b.height / 2;
    });
    ler();
  };
  const ler = () => {
    const m = scrollY + innerHeight / 2;
    let f = 0;
    if (m <= c[0]) f = 0;
    else if (m >= c[c.length - 1]) f = c.length - 1;
    else
      for (let i = 0; i < c.length - 1; i++)
        if (m >= c[i] && m < c[i + 1]) {
          f = i + (m - c[i]) / (c[i + 1] - c[i]);
          break;
        }
    o.alvo = f;
  };
  new ResizeObserver(medir).observe(document.body);
  addEventListener('resize', medir);
  addEventListener('scroll', ler, { passive: true });
  medir();
  o.v = o.alvo;
  o.passo = (dt) => {
    const a = o.v;
    o.v = calmo ? o.alvo : amort(o.v, o.alvo, k, dt);
    o.vel = dt ? (o.v - a) / dt : 0;
    const i = Math.round(o.v);
    if (i !== o.i) {
      o.i = i;
      o.aoMudar?.(i);
    }
    return o.v;
  };
  return o;
}

export function ponteiro() {
  const p = { x: 0, y: 0, sx: 0, sy: 0, px: -1e4, py: -1e4, ativo: false };
  const l = (e) => {
    p.x = (e.clientX / innerWidth) * 2 - 1;
    p.y = 1 - (e.clientY / innerHeight) * 2;
    p.px = e.clientX;
    p.py = e.clientY;
    p.ativo = true;
  };
  addEventListener('pointermove', l, { passive: true });
  addEventListener('pointerdown', l, { passive: true });
  p.passo = (dt) => {
    p.sx = amort(p.sx, calmo ? 0 : p.x, 4, dt);
    p.sy = amort(p.sy, calmo ? 0 : p.y, 4, dt);
  };
  return p;
}

const carr = new THREE.TextureLoader();
export const imagem = (u, cor = true) =>
  carr.loadAsync(u).then((t) => {
    if (cor) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  });

export function tela(w, h, f, cor = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  f(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (cor) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export const fontes = (...f) =>
  Promise.race([Promise.all(f.map((x) => document.fonts.load(x, 'ÉçãAa0'))), new Promise((r) => setTimeout(r, 2500))]);
