// Fundo de gibi: raios girando e retícula, desenhados na própria cena (sem camada gigante no navegador) e sempre com borda lisa.
import { THREE } from './base.js';
const srgb = (c) => {
  const k = new THREE.Color(c).convertLinearToSRGB();
  return new THREE.Vector3(k.r, k.g, k.b);
};
export function fundoHQ(p, { cor = '#ffc21a', raio = '#ffffff', forca = 0.22, centro = [0.5, 0.42], n = 24, vel = 0.07 } = {}) {
  const u = {
    cor: { value: srgb(cor) },
    raio: { value: srgb(raio) },
    f: { value: forca },
    c: { value: new THREE.Vector2(...centro) },
    t: { value: 0 },
    asp: { value: 1 },
    esc: { value: 1 },
    n: { value: n },
  };
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: u,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,1.,1.); }',
      fragmentShader: `uniform vec3 cor,raio; uniform float f,t,asp,esc,n; uniform vec2 c; varying vec2 u;
      void main(){ vec2 q=(u-c)*vec2(asp,1.); float r=length(q), a=(atan(q.y,q.x)+t)*n/6.28318, s=abs(fract(a)-.5)-.25, l=n/6.28318/max(r,.001)*fwidth(u.y)*1.1; float k=smoothstep(-l,l,s)*smoothstep(0.,.05,r); vec3 o=mix(cor,raio,k*f);
        vec2 g=gl_FragCoord.xy/esc/16.; float d=length(fract(g)-.5), z=clamp((u.x*.45+u.y*.9)-.62,0.,1.)*.62, e=fwidth(g.x); o=mix(o,vec3(.08,.05,.11),smoothstep(e,-e,d-z)*.13); gl_FragColor=vec4(o,1.); }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = -100;
  p.cena.add(m);
  const alvo = u.cor.value.clone(),
    alvoR = u.raio.value.clone();
  return {
    u,
    malha: m,
    pintar: (x, r) => {
      alvo.copy(srgb(x));
      if (r) alvoR.copy(srgb(r));
    },
    passo: () => {
      u.t.value = p.t * vel;
      u.asp.value = p.cam.aspect;
      u.esc.value = p.dpr;
      const k = 1 - Math.exp(-6 * Math.max(p.dt, 0.001));
      u.cor.value.lerp(alvo, k);
      u.raio.value.lerp(alvoR, k);
    },
  };
}
