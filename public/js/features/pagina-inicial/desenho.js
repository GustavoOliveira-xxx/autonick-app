// Traço de gibi: tinta com retícula, contorno de nanquim, modelos 3D, impressão em canvas e efeitos comuns.
import { THREE, V, ARTES, lim, sorte, calmo } from './base.js';
import { RoundedBoxGeometry } from '../../../vendor/three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from '../../../vendor/three/addons/utils/BufferGeometryUtils.js';

/* ---------- impressão em canvas ---------- */
export const K = '#140d1c'; // nanquim
export const pontos = (c, w, h, cor, dir, s = 20) => {
  c.fillStyle = cor;
  for (let y = 0; y < h; y += s)
    for (let x = (((y / s) % 2) * s) / 2; x < w; x += s) {
      const r = s * 0.475 * lim(dir ? x / w : 1 - y / h);
      if (r > 0.8) {
        c.beginPath();
        c.arc(x, y, r, 0, 7);
        c.fill();
      }
    }
};
export const raios = (c, w, h, cor, x, y, n = 18) => {
  c.fillStyle = cor;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832,
      b = a + 3.1416 / n;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(a) * 2400, y + Math.sin(a) * 2400);
    c.lineTo(x + Math.cos(b) * 2400, y + Math.sin(b) * 2400);
    c.fill();
  }
};
export const letreiro = (c, t, x, y, tam, cor, rot = 0, max = 640) => {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.font = `400 ${tam}px Bangers`;
  c.textAlign = 'center';
  c.lineJoin = 'round';
  const e = Math.min(1, max / c.measureText(t).width);
  c.scale(e, e);
  c.lineWidth = tam * 0.2;
  c.strokeStyle = K;
  c.strokeText(t, tam * 0.03, tam * 0.045);
  c.strokeText(t, 0, 0);
  c.fillStyle = cor;
  c.fillText(t, 0, 0);
  c.restore();
};

/* ---------- modelos e contorno ---------- */
// cor, aspereza, metal, luz própria
const TINTAS = {
  ouro: ['#ffb21f', 0.42, 0.1],
  ouroC: ['#ffd257', 0.4, 0.1],
  ouroE: ['#d97d0c', 0.48, 0.1],
  tinta: ['#241726', 0.7],
  olho: ['#8dfc45', 0.35, 0, 1],
  lingua: ['#e8574a', 0.5],
  verde: ['#45b04c', 0.7],
  verdeE: ['#1d5b3c', 0.7],
  folha: ['#6fc93f', 0.6],
  capa: ['#e0222b', 0.62],
  capaE: ['#9d1220', 0.66],
  pele: ['#6f93dc', 0.6],
  peleE: ['#4f6fc0', 0.64],
  branco: ['#fff6e6', 0.72],
  preto: ['#1d1624', 0.6],
  sol: ['#ff8a1c', 0.4, 0, 1],
  madeira: ['#a4663a', 0.8],
  madeiraE: ['#74432a', 0.82],
  papelao: ['#dba061', 0.82],
  papelaoE: ['#b67a3f', 0.84],
  azul: ['#3d84ee', 0.62],
  azulE: ['#25509f', 0.66],
  ceu: ['#8fdcf5', 0.5],
  aco: ['#b4c2d6', 0.4, 0.15],
  acoE: ['#7c8aa3', 0.45, 0.15],
  roxo: ['#7a5bd6', 0.62],
  rosa: ['#ff8fa8', 0.62],
  creme: ['#ffe9c2', 0.74],
  laranja: ['#ff8436', 0.6],
  vidro: ['#ffdf8a', 0.4, 0, 1],
  corpo: ['#c98a5e', 0.62],
  cabelo: ['#3a2117', 0.7],
  roupa: ['#3d84ee', 0.68],
  calca: ['#40357e', 0.72],
  parede: ['#ffe9c2', 0.76],
  toldoA: ['#e0222b', 0.64],
  toldoB: ['#fff6e6', 0.7],
  porta: ['#a4663a', 0.78],
  telha: ['#c74a35', 0.74],
  chao: ['#8f86a3', 0.84],
  grama: ['#7ec850', 0.82],
  terra: ['#c98d55', 0.86],
};
const lidos = new Map(),
  b64 = (s) => {
    const x = atob(s),
      a = new Uint8Array(x.length);
    for (let i = 0; i < a.length; i++) a[i] = x.charCodeAt(i);
    return a.buffer;
  };
const mod = (n) => {
  if (!lidos.has(n))
    lidos.set(
      n,
      fetch(`${ARTES}/modelos/${n}.json`)
        .then((r) => r.json())
        .then((d) => {
          const q = new Int16Array(b64(d.p)),
            p = new Float32Array(q.length);
          for (let i = 0; i < q.length; i++) p[i] = (q[i] + 32500) * d.e + d.lo[i % 3];
          return {
            ...d,
            pos: new THREE.BufferAttribute(p, 3),
            nor: new THREE.BufferAttribute(new Int8Array(b64(d.v)), 3, true),
            ao: new Uint8Array(b64(d.a)),
            idx: new THREE.BufferAttribute(new (d.l ? Uint32Array : Uint16Array)(b64(d.i)), 1),
            rgb: d.c && new Uint8Array(b64(d.c)),
            peso: d.w && new Uint8Array(b64(d.w)),
          };
        }),
    );
  return lidos.get(n);
};
const cor = new THREE.Color(),
  geos = new Map();
async function geo(nome, pal = {}) {
  const ch = nome + JSON.stringify(pal);
  if (geos.has(ch)) return geos.get(ch);
  const d = await mod(nome),
    g = new THREE.BufferGeometry(),
    C = new Float32Array(d.n * 3),
    M = new Float32Array(d.n * 4);
  let i = 0;
  for (const [c, n] of d.r) {
    const t = TINTAS[pal[c]] || (pal[c] ? [pal[c], TINTAS[c]?.[1] ?? 0.65, TINTAS[c]?.[2]] : TINTAS[c]) || [c, 0.65];
    cor.set(t[0]);
    for (let k = 0; k < n; k++, i++) {
      if (d.rgb) cor.setRGB(d.rgb[i * 3] / 255, d.rgb[i * 3 + 1] / 255, d.rgb[i * 3 + 2] / 255, THREE.SRGBColorSpace);
      C[i * 3] = cor.r;
      C[i * 3 + 1] = cor.g;
      C[i * 3 + 2] = cor.b;
      M[i * 4] = d.ao[i] / 255;
      M[i * 4 + 1] = t[1] ?? 0.65;
      M[i * 4 + 2] = t[2] || 0;
      M[i * 4 + 3] = d.peso ? d.peso[i] / 255 : t[3] || 0;
    }
  }
  g.setAttribute('position', d.pos);
  g.setAttribute('normal', d.nor);
  g.setIndex(d.idx);
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setAttribute('mt', new THREE.BufferAttribute(M, 4));
  geos.set(ch, g);
  return g;
}
// geometria comum (caixa, esfera...) com a cor gravada em cada ponto
function vestir(g, c, { rug = 0.7, luz = 0, ao = null } = {}) {
  const n = g.attributes.position.count,
    C = new Float32Array(n * 3),
    M = new Float32Array(n * 4);
  cor.set(TINTAS[c]?.[0] || c);
  for (let i = 0; i < n; i++) {
    cor.toArray(C, i * 3);
    M[i * 4] = ao ? ao(g.attributes.position, i) : 1;
    M[i * 4 + 1] = rug;
    M[i * 4 + 3] = luz;
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setAttribute('mt', new THREE.BufferAttribute(M, 4));
  return g;
}
// Contorno de nanquim: casca invertida com normais unificadas, para não abrir nas quinas.
const cascas = new WeakMap();
export function contorno(obj, esp = 0.03, cor = '#140d1c') {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { e: { value: esp }, c: { value: new THREE.Color(cor) } },
    vertexShader:
      'uniform float e; void main(){ vec3 s=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz)); vec4 p=modelViewMatrix*vec4(position+normal*e/max(s,.001),1.); gl_Position=projectionMatrix*p; }',
    fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n }',
  });
  const lista = [];
  obj.traverse((o) => {
    if (o.isMesh && !o.userData.semTraco && !o.isInstancedMesh) lista.push(o);
  });
  for (const o of lista) {
    let g = cascas.get(o.geometry);
    if (!g) {
      g = new THREE.BufferGeometry();
      g.setAttribute('position', o.geometry.attributes.position.clone());
      if (o.geometry.index) g.setIndex(o.geometry.index.clone());
      g = mergeVertices(g, 1e-3);
      g.computeVertexNormals();
      cascas.set(o.geometry, g);
    }
    const k = new THREE.Mesh(g, mat);
    k.userData.semTraco = true;
    k.raycast = () => {};
    o.add(k);
  }
  return obj;
}

export const caixa = (w, h, d, r = 0.05, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

/* ---------- tinta ---------- */
// material de tons chapados do livro
export function papelToon() {
  const rampa = new THREE.DataTexture(new Uint8Array([120, 200, 255]), 3, 1, THREE.RedFormat);
  rampa.minFilter = rampa.magFilter = THREE.NearestFilter;
  rampa.needsUpdate = true;
  return rampa;
}
export const hora = {
  dir: { value: new THREE.Vector3(-0.5, 0.75, 0.6) },
  tom: { value: new THREE.Color('#fff') },
  som: { value: new THREE.Color('#8a6bd0') },
  noite: { value: 0 },
};
export const tintaHQ = (op = {}) => {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, ...op }),
    u = { luz: { value: 1 }, vivo: { value: 1 } };
  m.userData.u = u;
  m.customProgramCacheKey = () => 'hq';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, hora, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 mt; varying vec4 vT; varying vec3 vNw;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      mat4 mw=modelMatrix;
      #ifdef USE_INSTANCING
        mw=mw*instanceMatrix;
      #endif
      vT=mt; vNw=normalize(mat3(mw)*normal);`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec4 vT; varying vec3 vNw; uniform vec3 dir,tom,som; uniform float noite,luz;',
      )
      .replace(
        '#include <opaque_fragment>',
        `{ float l=dot(normalize(vNw),normalize(dir)); vec2 g=mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/7.; float d=length(fract(g)-.5); float k=smoothstep(.34,-.3,l+(vT.x-1.)*.5);
        float p=smoothstep(.06,-.06,d-k*.68)*step(.01,k); float cheio=step(l+(vT.x-1.)*.5,-.22); vec3 o=outgoingLight; o=mix(o,o*som,max(p*.8,cheio)*.72); o*=1.+.16*step(.86,l); o=mix(o,o*vec3(.25,.18,.35),step(vT.x,.42)*.8);
        o*=tom; o=mix(o,outgoingLight*1.25,vT.w*luz*(.25+.75*noite)); outgoingLight=o; }
      #include <opaque_fragment>`,
      );
  };
  return m;
};
export const HQ = tintaHQ();
export async function quadrinho(nome, pal, traco = 0.035, mat = HQ) {
  const m = new THREE.Mesh(await geo(nome, pal), mat);
  if (traco) contorno(m, traco);
  return m;
}
export const chapa = (g, cor, traco = 0, mat = HQ, op) => {
  const m = new THREE.Mesh(vestir(g, cor, op), mat);
  if (traco) contorno(m, traco);
  return m;
};

/* ---------- luz, gente e movimento ---------- */
export function luz(p, { x = -5, y = 12, z = 9, area = 8, sombra = 0.28 } = {}) {
  const L = new THREE.DirectionalLight('#fff', 2.1);
  L.position.set(x, y, z);
  L.castShadow = true;
  L.shadow.mapSize.set(2048, 2048);
  Object.assign(L.shadow.camera, { left: -area, right: area, top: area, bottom: -area, near: 1, far: 40 });
  L.shadow.bias = -0.0006;
  L.shadow.normalBias = 0.03;
  p.cena.add(new THREE.AmbientLight('#fff', 1.5), L, L.target);
  hora.dir.value.set(x, y, z).normalize();
  return L;
}
const PELE = ['#8a5434', '#c98a5e', '#f0bf96', '#5f3a26'];
export async function gente(t, roupa, k = 0) {
  const pal = { corpo: PELE[k % 4], roupa },
    g = new THREE.Group(),
    [c, a, b] = await Promise.all([
      quadrinho('pessoa_' + t, pal, 0.028),
      quadrinho('braco', pal, 0.028),
      quadrinho('braco', pal, 0.028),
    ]);
  a.position.set(-0.13, 0.49, 0);
  b.position.set(0.13, 0.49, 0);
  a.rotation.z = -0.35;
  b.rotation.z = 0.35;
  b.scale.x = -1;
  g.add(c, a, b);
  return Object.assign(g, { a, b });
}
export async function cofre() {
  const g = await quadrinho('cofre', {}, 0.035),
    d = new THREE.Group();
  d.position.set(-0.55, 0.72, 0.52);
  d.add(await quadrinho('cofre_porta', {}, 0.035));
  g.add(d);
  g.porta = d;
  return g;
}
// mola simples: x segue o alvo com um pouco de balanço
export const mola = (r = 120, a = 11) => ({
  x: 0,
  v: 0,
  passo(al, dt) {
    if (calmo) {
      this.x = al;
      return al;
    }
    for (let i = 0; i < 2; i++) {
      this.v += (((al - this.x) * r - this.v * a) * dt) / 2;
      this.x += (this.v * dt) / 2;
    }
    return this.x;
  },
});
export function confete(pai, n = 90, cores = ['#e0202b', '#ffc21a', '#35b6e6', '#fff', '#3fbf77'], tam = 0.16) {
  const rnd = sorte(7),
    m = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(tam, tam * 0.62),
      new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }),
      n,
    ),
    cs = [...Array(n)].map(
      (_, i) => (m.setColorAt(i, new THREE.Color(cores[i % cores.length])), { p: V(), v: V(), r: V(rnd() * 6, rnd() * 6), t: 0 }),
    ),
    o = new THREE.Object3D();
  m.frustumCulled = false;
  m.visible = false;
  pai.add(m);
  let k = 0;
  return {
    solta(c, q = n, f = 5) {
      if (calmo) return;
      for (let i = 0; i < q; i++) {
        const z = cs[k++ % n];
        z.p.copy(c);
        z.v.set((rnd() - 0.5) * f * 1.5, f * (0.6 + rnd() * 0.9), (rnd() - 0.5) * f);
        z.t = 1.6 + rnd() * 0.8;
      }
    },
    passo(dt) {
      let vivo = false;
      cs.forEach((z, i) => {
        if (z.t > 0) {
          vivo = true;
          z.t -= dt;
          z.v.y -= 9 * dt;
          z.v.multiplyScalar(1 - dt * 1.2);
          z.p.addScaledVector(z.v, dt);
          z.r.x += dt * 7;
          z.r.y += dt * 5;
          o.scale.setScalar(Math.min(1, z.t * 2));
        } else o.scale.setScalar(0);
        o.position.copy(z.p);
        o.rotation.set(z.r.x, z.r.y, 0);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      });
      m.visible = vivo;
      m.instanceMatrix.needsUpdate = true;
    },
  };
}
