// Celular e notebook com as telas reais do aplicativo.
import { THREE, ARTES, imagem } from './base.js';
import { K, caixa, chapa } from './desenho.js';

export const carregar = async (...nomes) =>
  Object.fromEntries(await Promise.all(nomes.map(async (n) => [n, await imagem(`${ARTES}/telas/${n}.webp`)])));

// Vidro: a tela com cantos arredondados e um reflexo que passeia.
const vidro = (map, r, asp) =>
  new THREE.ShaderMaterial({
    uniforms: { a: { value: map }, r: { value: r }, asp: { value: asp }, br: { value: 0 } },
    transparent: true,
    vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D a; uniform float r,asp,br; varying vec2 u;
  void main(){ vec2 q=abs((u-.5)*vec2(1.,asp))-vec2(.5,.5*asp)+r; if(length(max(q,0.))>r) discard; vec3 o=texture2D(a,u).rgb;
  o+=smoothstep(.05,.0,abs(fract(u.x*.6+u.y*.35+br)-.5)-.03)*.10; gl_FragColor=vec4(o,1.);
  #include <colorspace_fragment>
  }`,
  });
export function celular(map, h = 4.2, cor = '#e0202b') {
  const w = h * 0.479,
    g = new THREE.Group(),
    c = chapa(caixa(w + 0.2, h + 0.2, 0.3, 0.14), K),
    f = chapa(caixa(w + 0.28, h + 0.28, 0.2, 0.1), cor, 0.05);
  f.position.z = -0.05;
  c.position.z = 0.02;
  const m = vidro(map, 0.055, h / w),
    v = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  v.position.z = 0.178;
  g.add(f, c, v);
  for (const [y, a] of [
    [0.9, 0.5],
    [0.2, 0.34],
  ]) {
    const b = chapa(caixa(0.08, a, 0.1, 0.03), K);
    b.position.set(w / 2 + 0.17, y, -0.05);
    g.add(b);
  }
  g.passo = (t) => {
    m.uniforms.br.value = t * 0.09;
  };
  return g;
}
export function notebook(map, w = 5.4, cor = '#35b6e6') {
  const h = w * 0.625,
    g = new THREE.Group(),
    tp = new THREE.Group(),
    base = chapa(caixa(w + 0.5, 0.2, w * 0.62, 0.08), cor, 0.05);
  base.position.set(0, 0.1, w * 0.31);
  g.add(base);
  const tc = chapa(caixa(w * 0.86, 0.03, w * 0.26, 0.01), K);
  tc.position.set(0, 0.21, w * 0.22);
  g.add(tc);
  for (let i = 0; i < 4; i++) {
    const l = chapa(caixa(w * 0.82, 0.02, 0.03, 0.005), '#fffaf0');
    l.position.set(0, 0.225, w * (0.115 + i * 0.062));
    g.add(l);
  }
  const pd = chapa(caixa(w * 0.26, 0.03, w * 0.13, 0.01), '#fffaf0');
  pd.position.set(0, 0.21, w * 0.46);
  g.add(pd);
  const c = chapa(caixa(w + 0.36, h + 0.36, 0.16, 0.07), K),
    f = chapa(caixa(w + 0.5, h + 0.5, 0.12, 0.06), cor, 0.05);
  c.position.set(0, h / 2 + 0.24, 0.04);
  f.position.set(0, h / 2 + 0.24, -0.02);
  const m = vidro(map, 0.012, h / w),
    v = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  v.position.set(0, h / 2 + 0.24, 0.13);
  tp.add(f, c, v);
  tp.position.set(0, 0.12, 0);
  tp.rotation.x = -0.16;
  g.add(tp);
  g.passo = (t) => {
    m.uniforms.br.value = t * 0.09;
  };
  return g;
}
