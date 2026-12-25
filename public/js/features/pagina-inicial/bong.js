// O sino guerreiro do AutoniCK: rosto, brasão, badalo e cores do modelo do app, sobre um corpo de sino limpo (sem dobras, boca reta, argola).
import { THREE, V, ARTES, amort } from './base.js';
import { contorno } from './desenho.js';

const ALTURA = 2.34;
const luzHQ = {
  dir: { value: V(-0.5, 0.75, 0.6) },
  tom: { value: new THREE.Color('#ffffff') },
  som: { value: new THREE.Color('#b4582a') },
  forca: { value: 1 },
};

function tinta(u) {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, luzHQ, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vNw,vPw;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvNw=normalize(mat3(modelMatrix)*normal); vPw=(modelMatrix*vec4(position,1.)).xyz;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vNw,vPw; uniform vec3 dir,tom,som; uniform float forca,brilho;',
      )
      .replace(
        '#include <opaque_fragment>',
        `{ vec3 n=normalize(vNw)*(gl_FrontFacing?1.:-1.); float l=dot(n,normalize(dir)); float lu=dot(diffuseColor.rgb,vec3(.3,.6,.1)); float ouro=step(.12,lu);
        outgoingLight*=mix(vec3(1.),vec3(.80,.50,.30),step(l,.06)*ouro); outgoingLight*=mix(vec3(1.),vec3(1.,1.18,1.7),step(.86,l)*ouro);
        vec2 g=mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/6.5; float d=length(fract(g)-.5); float k=smoothstep(.12,-.55,l); float ponto=smoothstep(.06,-.06,d-k*.62)*step(.01,k);
        outgoingLight=mix(outgoingLight,outgoingLight*som*1.5,ponto*ouro*forca*.75);
        float f=pow(1.-abs(dot(n,normalize(cameraPosition-vPw))),3.); outgoingLight+=vec3(1.,.93,.62)*step(.42,f)*smoothstep(.1,.5,l)*ouro*.35;
        outgoingLight*=tom; outgoingLight+=diffuseColor.rgb*brilho*step(diffuseColor.r,diffuseColor.g*.86)*step(.3,diffuseColor.g); }
      #include <opaque_fragment>`,
      );
  };
  return m;
}

export async function criarBong({ traco = 0.032 } = {}) {
  const d = await (await fetch(`${ARTES}/modelos/bong.json`)).json(),
    b64 = (s) => Uint8Array.from(atob(s), (x) => x.charCodeAt(0)).buffer,
    cor = new THREE.Color(),
    lotes = {};
  for (const k in d) {
    const q = d[k],
      P = new Uint16Array(b64(q.p)),
      c = new Uint8Array(b64(q.c)),
      F = new Float32Array(P.length),
      C = new Float32Array(P.length),
      g = new THREE.BufferGeometry();
    for (let i = 0; i < P.length; i++) {
      F[i] = P[i] * q.e + q.lo[i % 3];
      C[i] = (c[i] / 255) ** 2.2;
    }
    g.setAttribute('position', new THREE.BufferAttribute(F, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b64(q.n)), 3, true));
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(b64(q.i)), 1));
    lotes[k] = g;
  }
  const u = { brilho: { value: 0.25 } },
    mat = tinta(u),
    g = new THREE.Group(),
    eixo = new THREE.Group(),
    corpo = new THREE.Group(),
    M = {};
  for (const k in lotes)
    if (k !== 'casca') {
      const m = new THREE.Mesh(lotes[k], mat);
      m.castShadow = k === 'corpo' || k === 'badalo';
      M[k] = m;
      const p = new THREE.Group();
      m.geometry.computeBoundingBox();
      m.geometry.boundingBox.getCenter(p.position);
      if (k === 'badalo') p.position.set(0, m.geometry.boundingBox.max.y, 0);
      m.position.copy(p.position).negate();
      p.add(m);
      p.userData.y = p.position.y;
      M[k] = p;
      corpo.add(p);
    }
  const cas = new THREE.Mesh(lotes.casca, new THREE.MeshBasicMaterial({ visible: false }));
  contorno(cas, traco);
  corpo.add(cas);
  contorno(M.badalo, traco * 0.8);
  eixo.position.y = ALTURA;
  corpo.position.y = -ALTURA;
  eixo.add(corpo);
  g.add(eixo);
  let a = 0,
    f = 0,
    es = 0,
    cara = 'brava',
    susto = 0,
    pisca = 0,
    pr = 3,
    ol = 1;
  Object.assign(g, {
    eixo,
    corpo,
    partes: M,
    acordado: 1,
    material: mat,
    cara: (n) => {
      cara = n;
    },
    toque: (x = 1) => {
      a = Math.min(1.5, a * 0.4 + x);
      f = 0;
      susto = 0.6;
    },
  });
  g.passo = (dt) => {
    a *= Math.exp(-0.75 * dt);
    f += dt * 5.2;
    susto -= dt;
    pr -= dt;
    pisca -= dt;
    if (pr < 0) {
      pr = 2.4 + Math.random() * 3;
      pisca = 0.15;
    }
    es = amort(es, a, 9, dt);
    eixo.rotation.z = Math.sin(f) * es * 0.4;
    M.badalo.rotation.z = Math.sin(f - 1.1) * es * 0.55;
    const s = 1 + Math.sin(f * 4.3) * Math.exp(-f * 0.8) * 0.05 * Math.min(1, a * 2);
    corpo.scale.set(s, 2 - s, s);
    ol = amort(ol, susto > 0 && g.acordado > 0.5 ? 1.25 : pisca > 0 ? 0.06 : g.acordado, 18, dt);
    M.olhos.scale.set(1, Math.max(0.05, ol), 1);
    M.sobr.position.y = M.sobr.userData.y + (susto > 0 ? 0.05 : g.acordado < 0.5 ? -0.045 : 0);
    u.brilho.value = ol * (0.3 + es * 0.7);
    const bo = susto > 0 && g.acordado > 0.5 ? 'o' : cara;
    for (const n of ['brava', 'feliz', 'o']) if (M[n]) M[n].visible = n === bo;
  };
  return g;
}
