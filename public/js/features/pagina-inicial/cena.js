// Gibi a lápis: um caderno 3D em que o lápis desenha cada página, os desenhos se levantam e ganham cor conforme a rolagem.
import { THREE, V, ARTES, palco, trilho, ponteiro, fontes, lim, mix, suave, sorte, tela, imagem, calmo } from './base.js';
import { fundoHQ } from './fundo.js';
import {
  K,
  HQ,
  hora,
  tintaHQ,
  papelToon,
  raios,
  pontos,
  letreiro,
  luz,
  gente,
  cofre,
  quadrinho,
  chapa,
  contorno,
  mola,
  confete,
} from './desenho.js';
import { celular, notebook, carregar } from './aparelhos.js';
import { criarBong } from './bong.js';

export async function iniciarGibi() {
  const cv = document.getElementById('cena'),
    p = palco(cv, { fov: 28, piso: 1, dpr: 2 }),
    { cena, cam } = p,
    rampa = papelToon(),
    rnd = sorte(3),
    fd = fundoHQ(p);
  luz(p, { x: -4, y: 11, z: 6, area: 6.5 });
  await fontes('400 40px Bangers', '700 40px Caveat');
  const A = await carregar('pc-dashboard', 'cel-dashboard', 'cel-index', 'cel-agenda', 'cel-financeiro'),
    PW = 3.3,
    PH = 4.5,
    N = 9,
    img = (await imagem(`${ARTES}/heroi.webp`)).image,
    LAP = '#28336b';
  // [fundo da tela, raios do fundo, cor A, cor B]
  const E = [
    ['#35b6e6', '#8bdcf7'],
    ['#ffc21a', '#ffe07a', '#e0202b', '#8fd8f2'],
    ['#ff8a1f', '#ffb366', '#35b6e6', '#ffe27a'],
    ['#35b6e6', '#8bdcf7', '#ff8a1f', '#ffe27a'],
    ['#e0202b', '#f4606a', '#ffc21a', '#9ab6d8'],
    ['#8a5be0', '#b79bff', '#3fbf77', '#ffd0dd'],
    ['#3fbf77', '#8fe3ae', '#8a5be0', '#ffe27a'],
    ['#ff7fa8', '#ffc6d8', '#35b6e6', '#bfe8a8'],
    ['#ffc21a', '#ffe07a', '#e0202b', '#8fd8f2'],
  ];

  /* ---------- cada página existe duas vezes: a lápis e impressa ---------- */
  const W = 768,
    H = 1048,
    m = 34,
    QD = {
      e: [
        [m, m, W - 2 * m, 470],
        [m, 526, 330, 488],
        [386, 526, W - 386 - m, 488],
      ],
      d: [
        [m, m, W - 2 * m, 640],
        [m, 696, 430, 318],
        [486, 696, W - 486 - m, 318],
      ],
    };
  const treme = (c, x0, y0, x1, y1, f = 3) => {
    for (let k = 0; k < 2; k++) {
      c.beginPath();
      const n = 9;
      for (let i = 0; i <= n; i++) c.lineTo(mix(x0, x1, i / n) + (rnd() - 0.5) * f, mix(y0, y1, i / n) + (rnd() - 0.5) * f);
      c.stroke();
    }
  };
  const caixaL = (c, [x, y, w, h]) => {
    const s = 12;
    treme(c, x - s, y, x + w + s, y);
    treme(c, x + w, y - s, x + w, y + h + s);
    treme(c, x + w + s, y + h, x - s, y + h);
    treme(c, x, y + h + s, x, y - s);
  };
  const contornoL = (c, t, x, y, tam, rot, max) => {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.font = `400 ${tam}px Bangers`;
    c.textAlign = 'center';
    c.lineJoin = 'round';
    const e = Math.min(1, max / c.measureText(t).width);
    c.scale(e, e);
    c.lineWidth = 7;
    c.strokeText(t, 0, 0);
    c.lineWidth = 3.5;
    c.strokeText(t, 2.5, -2);
    c.restore();
  };
  const lapisPag = (lado) =>
    tela(W, H, (c) => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, W, H);
      c.strokeStyle = LAP;
      c.lineWidth = 5;
      const Q = QD[lado];
      Q.forEach((q) => caixaL(c, q));
      c.lineWidth = 2.6;
      c.globalAlpha = 0.55;
      const [x, y, w, h] = Q[0];
      c.save();
      c.beginPath();
      c.rect(x, y, w, h);
      c.clip();
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * 6.283,
          ox = lado === 'e' ? x + w / 2 : x,
          oy = lado === 'e' ? y + h * 0.6 : y + h;
        treme(c, ox + Math.cos(a) * 90, oy + Math.sin(a) * 90, ox + Math.cos(a) * 900, oy + Math.sin(a) * 900);
      }
      c.restore();
      c.globalAlpha = 1;
    });
  const quadro = (c, [x, y, w, h], cor, fn) => {
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.fillStyle = cor;
    c.fillRect(x, y, w, h);
    c.translate(x, y);
    fn(c, w, h);
    c.restore();
    c.strokeStyle = K;
    c.lineWidth = 9;
    c.strokeRect(x, y, w, h);
  };
  const corPag = (i, lado, a, b) =>
    tela(W, H, (c, w, h) => {
      c.fillStyle = '#fffaf0';
      c.fillRect(0, 0, w, h);
      const Q = QD[lado];
      if (lado === 'e') {
        quadro(c, Q[0], a, (q, l, k) => {
          raios(q, l, k, '#ffffff55', l / 2, k * 0.6);
          pontos(q, l, k, K + '30');
        });
        quadro(c, Q[1], b, (q, l, k) => pontos(q, l, k, '#ffffff77', 1));
        quadro(c, Q[2], '#fff', (q, l, k) => pontos(q, l, k, a));
      } else {
        quadro(c, Q[0], b, (q, l, k) => {
          raios(q, l, k, '#ffffff50', 0, k);
          pontos(q, l, k, K + '1c', 1);
        });
        quadro(c, Q[1], a, (q, l, k) => pontos(q, l, k, '#ffffff66'));
        quadro(c, Q[2], '#fff', (q, l, k) => pontos(q, l, k, b, 1));
      }
      c.fillStyle = '#fff3b0';
      const x = lado === 'e' ? m : w - m - 74;
      c.fillRect(x, h - 82, 74, 48);
      c.lineWidth = 6;
      c.strokeStyle = K;
      c.strokeRect(x, h - 82, 74, 48);
      c.fillStyle = K;
      c.font = '400 38px Bangers';
      c.textAlign = 'center';
      c.fillText(String(i * 2 + (lado === 'e' ? 0 : 1)), x + 37, h - 45);
    });
  // capa: versão impressa e a mesma arte passada a lápis (bordas da própria figura)
  const capaCor = tela(1536, 2094, (c, w, h) => {
    c.scale(1.5, 1.5);
    w /= 1.5;
    h /= 1.5;
    c.imageSmoothingQuality = 'high';
    c.fillStyle = '#e0202b';
    c.fillRect(0, 0, w, h);
    raios(c, w, h, '#ffc21a', w / 2, h * 0.6, 20);
    pontos(c, w, h, K + '3c');
    c.drawImage(img, 40, 400, 944, 922);
    letreiro(c, 'AUTONICK', w / 2, 262, 290, '#ffc21a', -0.03, 900);
    c.fillStyle = '#fff';
    c.fillRect(40, 306, 560, 72);
    c.lineWidth = 8;
    c.strokeStyle = K;
    c.strokeRect(40, 306, 560, 72);
    c.fillStyle = K;
    c.font = '400 47px Bangers';
    c.textAlign = 'center';
    c.fillText('SUA GESTÃO FORA DO PAPEL', 320, 359);
    c.lineWidth = 22;
    c.strokeRect(11, 11, w - 22, h - 22);
  });
  const bordas = (im, l) => {
    const h = Math.round((l * im.height) / im.width),
      a = document.createElement('canvas');
    a.width = l;
    a.height = h;
    const g = a.getContext('2d', { willReadFrequently: true });
    g.drawImage(im, 0, 0, l, h);
    const d = g.getImageData(0, 0, l, h),
      s = d.data,
      L = new Float32Array(l * h);
    for (let i = 0; i < L.length; i++)
      L[i] = ((s[i * 4] * 0.5 + s[i * 4 + 1] * 0.4 + s[i * 4 + 2] * 0.1) * s[i * 4 + 3]) / 255 + (255 - s[i * 4 + 3]);
    const o = g.createImageData(l, h),
      q = o.data;
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < l - 1; x++) {
        const i = y * l + x,
          gx = L[i + 1] - L[i - 1] + (L[i + 1 + l] - L[i - 1 + l] + L[i + 1 - l] - L[i - 1 - l]) * 0.5,
          gy = L[i + l] - L[i - l] + (L[i + l + 1] - L[i - l + 1] + L[i + l - 1] - L[i - l - 1]) * 0.5;
        q[i * 4] = 40;
        q[i * 4 + 1] = 51;
        q[i * 4 + 2] = 107;
        q[i * 4 + 3] = Math.max(0, Math.min(235, (Math.hypot(gx, gy) - 50) * 1.15));
      }
    g.putImageData(o, 0, 0);
    return a;
  };
  const capaLap = tela(1024, 1396, (c, w, h) => {
    c.fillStyle = '#fff';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = LAP;
    c.lineWidth = 2;
    c.globalAlpha = 0.45;
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * 6.283;
      treme(
        c,
        w / 2 + Math.cos(a) * 300,
        h * 0.6 + Math.sin(a) * 300,
        w / 2 + Math.cos(a) * 1100,
        h * 0.6 + Math.sin(a) * 1100,
        5,
      );
    }
    c.globalAlpha = 1;
    c.fillStyle = '#fff';
    c.beginPath();
    c.ellipse(w / 2, 870, 400, 420, 0, 0, 7);
    c.fill();
    c.drawImage(bordas(img, 800), 40, 400, 944, 922);
    c.lineWidth = 4;
    caixaL(c, [28, 28, w - 56, h - 56]);
    c.fillStyle = '#fff';
    c.fillRect(60, 60, w - 120, 320);
    c.strokeStyle = LAP;
    contornoL(c, 'AUTONICK', w / 2, 262, 290, -0.03, 900);
    caixaL(c, [40, 306, 560, 72]);
    c.fillStyle = LAP;
    c.font = '700 54px Caveat';
    c.textAlign = 'center';
    c.fillText('Sua gestão fora do papel', 320, 358);
  });
  const U = [...Array(N)].map(() => ({ kT: { value: 0 }, kC: { value: 0 } }));
  const matP = (cor, lap, lado, s, side) => {
    const mt = new THREE.MeshToonMaterial({ map: cor, side, gradientMap: rampa }),
      meia = lado === 'c' ? 'vMapUv.x' : lado === 'e' ? '(vMapUv.x*.5)' : '(.5+vMapUv.x*.5)';
    mt.customProgramCacheKey = () => 'pag' + lado;
    mt.onBeforeCompile = (q) => {
      Object.assign(q.uniforms, U[s], { lap: { value: lap } });
      q.fragmentShader = q.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D lap; uniform float kT,kC;')
        .replace(
          '#include <map_fragment>',
          `
      vec4 im=texture2D(map,vMapUv); vec3 ln=texture2D(lap,vMapUv).rgb; float s=${meia}; vec2 gd=vMapUv*vec2(24.,33.); vec2 fw=fwidth(gd); vec2 li=1.-smoothstep(vec2(0.),fw*1.4+.03,abs(fract(gd-.5)-.5)); vec3 pp=mix(vec3(1.,.975,.9),vec3(.52,.76,.9),max(li.x,li.y)*.85);
      float t1=smoothstep(kT*1.12,kT*1.12-.03,s+.03*sin(vMapUv.y*31.)); pp*=mix(vec3(1.),ln,t1); float jag=.13*abs(fract(vMapUv.y*7.+s*2.)-.5)+.035*abs(fract(vMapUv.y*31.)-.5); float t2=step(s+jag,kC*1.14); diffuseColor.rgb*=mix(pp,im.rgb,t2);`,
        );
    };
    return mt;
  };

  /* ---------- livro ---------- */
  const livro = new THREE.Group();
  cena.add(livro);
  const NF = N - 1,
    folhas = [],
    SEG = 26,
    espelha = (t) => {
      t.wrapS = THREE.RepeatWrapping;
      t.repeat.x = -1;
      t.offset.x = 1;
      return t;
    };
  const lapE = {},
    par = (i, lado) => [corPag(i, lado, E[i][2], E[i][3]), (lapE[lado] ??= lapisPag(lado))];
  for (let i = 0; i < NF; i++) {
    const g = new THREE.PlaneGeometry(PW, PH, SEG, 1),
      [f, fl] = i ? par(i, 'd') : [capaCor, capaLap],
      [v, vl] = par(i + 1, 'e');
    espelha(v);
    const a = new THREE.Mesh(g, matP(f, fl, i ? 'd' : 'c', i, THREE.FrontSide)),
      b = new THREE.Mesh(g, matP(v, vl, 'e', i + 1, THREE.BackSide));
    a.receiveShadow = b.receiveShadow = a.castShadow = true;
    a.frustumCulled = b.frustumCulled = false;
    livro.add(a, b);
    folhas.push({ g, p: -1 });
  }
  const ultima = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), matP(...par(N - 1, 'd'), 'd', N - 1, THREE.FrontSide));
  ultima.rotation.x = -Math.PI / 2;
  ultima.position.set(PW / 2, 0.012, 0);
  ultima.receiveShadow = true;
  livro.add(ultima);
  const caixaP = (x, w, y, h, cor) => {
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, PH + 0.12),
      new THREE.MeshToonMaterial({ color: cor, gradientMap: rampa }),
    );
    b.position.set(x, y, 0);
    b.receiveShadow = b.castShadow = true;
    livro.add(b);
    contorno(b, 0.03);
    return b;
  };
  caixaP(PW / 2, PW, -0.14, 0.28, '#fffdf5');
  caixaP(PW / 2 + 0.04, PW + 0.1, -0.32, 0.09, '#e0202b');
  const mE = caixaP(-PW / 2, PW, -0.14, 0.28, '#fffdf5'),
    cE = caixaP(-PW / 2 - 0.04, PW + 0.1, -0.32, 0.09, '#e0202b');
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.28 }));
  chao.position.y = -0.38;
  chao.receiveShadow = true;
  cena.add(chao);
  const curvar = (f, i, q) => {
    if (Math.abs(q - f.p) < 1e-4) return;
    f.p = q;
    const a = f.g.attributes.position,
      d = PW / SEG,
      cur = Math.sin(q * Math.PI) * (i ? 1.25 : 0.12);
    let x = 0,
      y = mix((NF - i) * 0.012, i * 0.012 + 0.014, q) + 0.012;
    for (let s = 0; s <= SEG; s++) {
      const an = q * Math.PI - cur * (s / SEG - 0.25) * (1 - q * 0.6);
      for (let l = 0; l < 2; l++) a.setXYZ(l * (SEG + 1) + s, x, y, ((l ? 1 : -1) * PH) / 2);
      x += Math.cos(an) * d;
      y += Math.sin(an) * d;
    }
    a.needsUpdate = true;
    f.g.computeVertexNormals();
  };

  /* ---------- peças: desenho deitado, recorte em pé, volume, cor ---------- */
  const tintaSobe = () => {
    const mt = tintaHQ(),
      ob = mt.onBeforeCompile,
      c = { value: 99 };
    mt.customProgramCacheKey = () => 'sobe';
    mt.onBeforeCompile = (s) => {
      ob(s);
      s.uniforms.corte = c;
      s.vertexShader = s.vertexShader
        .replace('varying vec3 vNw;', 'varying vec3 vNw; varying float vY;')
        .replace('vT=mt;', 'vT=mt; vY=(mw*vec4(transformed,1.)).y;');
      s.fragmentShader = s.fragmentShader
        .replace('varying vec3 vNw;', 'varying vec3 vNw; varying float vY; uniform float corte;')
        .replace(
          '{ float l=dot',
          '{ float ls=vY-corte+.05*sin(gl_FragCoord.x*.045); outgoingLight=mix(outgoingLight,vec3(.93,.92,.86),step(0.,ls)); outgoingLight=mix(outgoingLight,vec3(1.,.55,.02),step(0.,ls)*step(ls,.045)); float l=dot',
        );
    };
    return { m: mt, c };
  };
  const liso = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    estudio = new THREE.Scene(),
    co = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60),
    LADO = 512,
    fundoZ = new THREE.DepthTexture(512, 512);
  estudio.add(new THREE.AmbientLight('#fff', 3));
  const foto = (o, L) => {
    const alvo = new THREE.WebGLRenderTarget(LADO, LADO, {
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
        depthTexture: fundoZ,
      }),
      troca = [];
    o.traverse((x) => {
      if (!x.isMesh) return;
      troca.push([x, x.material, x.visible]);
      if (x.userData.semTraco && x.material.side === THREE.BackSide) x.visible = false;
      else if (x.material.vertexColors) x.material = liso;
    });
    const pai = o.parent;
    estudio.add(o);
    Object.assign(co, { left: -L / 2, right: L / 2, bottom: -L * 0.06, top: L * 0.94 });
    co.position.set(0, 2.2, 12);
    co.lookAt(0, 0, 0);
    co.updateProjectionMatrix();
    const a0 = p.r.getClearAlpha(),
      c0 = p.r.getClearColor(new THREE.Color()),
      sm = p.r.shadowMap.enabled;
    p.r.shadowMap.enabled = false;
    p.r.setClearColor(0, 0);
    p.r.setRenderTarget(alvo);
    p.r.clear();
    p.r.render(estudio, co);
    p.r.setRenderTarget(null);
    p.r.setClearColor(c0, a0);
    p.r.shadowMap.enabled = sm;
    troca.forEach(([x, mt, vis]) => {
      x.material = mt;
      x.visible = vis;
    });
    if (pai) pai.add(o);
    else estudio.remove(o);
    return alvo.texture;
  };
  const lapisM = (map) =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { map: { value: map }, k: { value: 0 }, op: { value: 1 }, pe: { value: 0 } },
      vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform sampler2D map; uniform float k,op,pe; varying vec2 u; vec4 q(float x,float y){ vec4 c=texture2D(map,u+vec2(x,y)/230.); return vec4(sqrt(max(c.rgb,0.))*c.a,c.a); } float r(vec2 v){ return fract(sin(dot(floor(v),vec2(12.99,78.23)))*43758.5); }
    void main(){ vec4 a=q(-1.,0.),b=q(1.,0.),c=q(0.,-1.),d=q(0.,1.),m=q(0.,0.); vec4 e=abs(a-b)+abs(c-d); float g=max(max(e.r,e.g),max(e.b,e.a)); float tr=smoothstep(.06,.2,g)*(.84+.16*r(u*260.)); float lu=dot(m.rgb,vec3(.4,.45,.15)); float ra=smoothstep(.42,.3,abs(fract((u.x+u.y)*38.)-.5)*1.6)*step(.9,m.a)*smoothstep(.75,.35,lu)*.38; tr=max(tr,ra);
      float f=u.x*.8+u.y*.2+.03*sin(u.y*40.), on=smoothstep(k*1.1,k*1.1-.05,f); float cheio=smoothstep(.5,.9,m.a)*pe; vec3 cor=mix(vec3(.97,.96,.9),vec3(.018,.03,.13),tr); float al=max(tr*on,cheio)*op; if(al<.01) discard; gl_FragColor=vec4(cor,al);
      #include <colorspace_fragment>
    }`,
    });
  const cenas = [...Array(N)].map(() => {
      const g = new THREE.Group();
      livro.add(g);
      return { g, pecas: [], T: 0, fim: 1 };
    }),
    cx = new THREE.Box3(),
    tm = V(),
    ct = V();
  const por = (s, o, x, z, alt, ry = 0, op = {}) => {
    const c = tintaSobe(),
      dentro = new THREE.Group(),
      vol = new THREE.Group();
    dentro.add(o);
    cx.setFromObject(o).getSize(tm);
    cx.getCenter(ct);
    const e = alt / tm.y;
    o.position.set(o.position.x - ct.x, o.position.y - cx.min.y, o.position.z - ct.z);
    dentro.scale.setScalar(e);
    dentro.rotation.y = ry;
    vol.add(dentro);
    vol.updateMatrixWorld(true);
    o.traverse((q) => {
      if (q.isMesh) {
        if (q.material === HQ) q.material = c.m;
        q.castShadow = !q.userData.semTraco;
      }
    });
    const larg = tm.x * e,
      L = Math.max(larg * 1.12, alt * 1.14) + 0.06,
      map = foto(vol, L);
    return montar(s, { o, vol, c: c.c, x, z, y: op.y || 0, alt, larg, L, map, op });
  };
  const montar = (s, q) => {
    const { x, z, y, alt, L } = q,
      gr = new THREE.Group(),
      geo = new THREE.PlaneGeometry(L, L);
    geo.translate(0, L * 0.44, 0);
    const pl = new THREE.Mesh(geo, lapisM(q.map)),
      eixo = new THREE.Group(),
      dob = new THREE.Group();
    eixo.add(pl);
    dob.add(q.vol, eixo);
    gr.add(dob);
    gr.position.set(x, 0.085, z);
    cenas[s].g.add(gr);
    const f = Math.min(0.9, 4.1 / L),
      base = lim(z + alt * f * 0.5, -2.15 + alt * f, 2.1);
    pl.renderOrder = 2;
    Object.assign(q, {
      gr,
      eixo,
      dob,
      pl,
      f,
      base,
      mo: mola(150, 13),
      pr: mola(190, 13),
      i: cenas[s].pecas.length,
      pinta: 0,
      v: 0,
      giro: 0,
      gv: 0,
    });
    cenas[s].pecas.push(q);
    return q;
  };
  const nota = async (n, pal) => quadrinho(n, pal || {}, 0.03),
    HQs = (n) => Promise.all(n.map((x) => nota(x))),
    pilha = async (n) => {
      const g = new THREE.Group(),
        a = await HQs(Array(n).fill('moeda'));
      a.forEach((q, i) => {
        const b = new THREE.Box3().setFromObject(q).getSize(V()),
          deitada = b.y > b.z * 1.5;
        if (deitada) q.rotation.x = -Math.PI / 2;
        const esp = Math.min(b.y, b.z);
        q.position.set(Math.sin(i * 2.3) * 0.05, i * esp, Math.cos(i * 1.7) * 0.05);
        g.add(q);
      });
      return g;
    };
  const [padaria, padaria2, reg, sac, sac2, cx1, cx2, cx3, cx4, cx5, ofi, eng, mar, pra, pra2, cal, casa, arv, van, tV, tR] =
    await HQs([
      'padaria',
      'padaria',
      'registradora',
      'sacola',
      'sacola',
      'caixa',
      'caixa',
      'caixa',
      'caixa',
      'caixa',
      'oficina',
      'engrenagem',
      'martelo',
      'prancheta',
      'prancheta',
      'calendario',
      'casa',
      'arvore',
      'van',
      't_vendeu',
      't_rendeu',
    ]);
  const [g2, g3, g4, g5, g7, g8] = await Promise.all([
      gente('b', '#35b6e6', 0),
      gente('b', '#8a5be0', 3),
      gente('c', '#ff8a1f', 2),
      gente('a', '#e0202b', 1),
      gente('a', '#3fbf77', 1),
      gente('b', '#e0202b', 0),
    ]),
    cof = await cofre(),
    [m1, m2, m3] = await Promise.all([pilha(6), pilha(4), pilha(3)]),
    apps = [],
    ap = (o) => (apps.push(o), o);
  const n1 = ap(notebook(A['pc-dashboard'], 4));
  por(1, n1, -0.75, -1.05, 2.95, 0.1);
  por(1, ap(celular(A['cel-dashboard'], 2.7)), 2.2, 0.6, 2.6, -0.22);
  por(1, pra2, -2.45, 1.45, 1.05, 0.3);
  por(2, padaria, -1.45, -0.75, 2.75, 0.2);
  const rR = por(2, reg, 1.55, 0.05, 1.6, -0.28);
  por(2, sac, -2.55, 1.4, 1, 0.3);
  const pV = por(2, g2, -0.35, 1.35, 1.35, 0.1);
  por(2, tV, 1.75, -1.35, 0.75, -0.08, { y: 2.15 });
  por(3, cx1, -2, -0.7, 1.55, 0.15);
  const topo = por(3, cx3, -2.05, -0.7, 1.1, -0.1, { y: 1.42 });
  por(3, cx2, 0.1, -0.75, 1.6, -0.12);
  por(3, cx4, 2.1, -0.55, 1.35, 0.2);
  const pE = por(3, g3, 1.05, 1.15, 1.5, -0.15);
  por(3, pra, -1.2, 1.4, 1.2, 0.2);
  por(4, ofi, -1.3, -0.75, 2.6, 0.18);
  const eN = por(4, eng, 1.55, -0.9, 2.1, -0.1);
  const mA = por(4, mar, 2.55, 1.25, 1.15, -0.3),
    pS = por(4, g4, 0.75, 1.2, 1.5, -0.1);
  const cA = por(5, cal, -1.25, -0.5, 2.5, 0.15);
  por(5, ap(celular(A['cel-agenda'], 2.7)), 2.05, -0.45, 2.7, -0.2);
  const pA = por(5, g5, 0.5, 1.05, 1.55, -0.1);
  const cF = por(6, cof, -1.4, -0.6, 2.3, 0.18);
  por(6, ap(celular(A['cel-financeiro'], 2.7)), 2.25, -0.35, 2.6, -0.22);
  por(6, m1, 0.3, 0.95, 0.85);
  por(6, m2, 1.15, 1.45, 0.6);
  por(6, m3, -0.45, 1.6, 0.45);
  por(6, tR, 0.5, -1.4, 0.7, 0, { y: 2.1 });
  por(7, casa, -1.75, -0.85, 2.35, 0.2);
  por(7, arv, 0.15, -1.2, 2.1);
  const vN = por(7, van, -0.1, 1.15, 1.25, 0.1);
  por(7, ap(celular(A['cel-index'], 2.7)), 2.2, -0.2, 2.75, -0.22);
  const pC = por(7, g7, -2.6, 1.3, 1.35, 0.15);
  por(8, padaria2, -1.35, -0.9, 2.85, 0.15);
  por(8, ap(celular(A['cel-dashboard'], 2.7)), 1.95, -0.15, 2.9, -0.22);
  const pF = por(8, g8, -2.7, 1.3, 1.4, 0.15);
  por(8, cx5, 0.3, 1.35, 0.95, -0.15);
  por(8, sac2, 2.75, 1.65, 0.85, -0.25);
  const T0 = 0.08,
    DU = 0.28,
    PAS = 0.26;
  const contar = (c, s) => {
    c.nt = T0 + Math.max(0, c.pecas.length - 1) * PAS + DU;
    c.fim = s ? c.nt + 0.65 : 2.05;
  };
  cenas.forEach(contar);
  // o Bong só aparece na última página: chega depois, sem atrasar a abertura
  let bong = null,
    bO = null;
  criarBong()
    .then((b) => {
      bO = por(8, b, -1.15, 1.5, 0.95, 0.1);
      bong = b;
      contar(cenas[8], 8);
    })
    .catch(() => {});

  /* ---------- lápis ---------- */
  const LP = new THREE.Group(),
    pz = (a, b, h, y, c, s = 6) => {
      const q = chapa(new THREE.CylinderGeometry(a, b, h, s), c, 0.022);
      q.position.y = y;
      LP.add(q);
    };
  pz(0.17, 0.17, 2.6, 2.05, '#ffc21a');
  pz(0.17, 0.055, 0.6, 0.46, '#f0c79a', 12);
  pz(0.055, 0.005, 0.18, 0.08, '#2a2f4e', 10);
  pz(0.18, 0.18, 0.22, 3.45, '#cfd6e2', 14);
  pz(0.165, 0.165, 0.34, 3.72, '#ff7fa8', 14);
  LP.scale.setScalar(0.62);
  LP.traverse((q) => (q.castShadow = !!q.isMesh && !q.userData.semTraco));
  livro.add(LP);
  LP.position.set(2, 2, 2);
  const cf = confete(livro, 100, undefined, 0.14),
    tr = trilho('[data-s]', 7),
    pt = ponteiro(),
    fundo = document.getElementById('fundo'),
    pintar = (i) => {
      fundo.style.backgroundColor = E[i][0];
      fd.pintar(E[i][0], E[i][1]);
    };
  tr.aoMudar = pintar;
  pintar(tr.i);
  // clique numa peça: ela pula. Clique na página: o lápis desenha tudo de novo.
  const rc = new THREE.Raycaster(),
    alvoM = new THREE.Vector2(),
    acha = (x, y) => {
      const v = tr.i,
        c = cenas[v];
      rc.setFromCamera(alvoM.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), cam);
      let q = null;
      if (v && c.T >= c.fim) {
        let d = 1e9;
        c.pecas.forEach((z) => {
          cx.setFromObject(z.vol);
          const h = rc.ray.intersectBox(cx, tm);
          if (h && h.distanceTo(cam.position) < d) {
            d = h.distanceTo(cam.position);
            q = z;
          }
        });
      }
      if (q) return q;
      return rc.intersectObjects([
        ultima,
        mE,
        ...livro.children.filter((o) => o.geometry?.type === 'PlaneGeometry' && o.material.side === THREE.FrontSide),
      ]).length
        ? 'pagina'
        : null;
    };
  addEventListener('click', (e) => {
    if (p.dorme || e.target.closest('a,button,p,h1,h2,.sal,.mini,.s,header,footer')) return;
    const q = acha(e.clientX, e.clientY);
    if (!q) return;
    const c = cenas[tr.i];
    if (q === 'pagina') {
      if (c.T >= c.fim && !calmo) c.volta = true;
    } else {
      q.giro += Math.PI * 2;
      q.v = 4.2;
      cf.solta(q.gr.position.clone().setY(q.alt * 0.6), 26, 4.5);
    }
  });
  let parado = 0;
  addEventListener(
    'scroll',
    () => {
      parado = 0;
    },
    { passive: true },
  );
  hora.dir.value.set(-0.5, 0.75, 0.6);
  const look = V(),
    lt = V(),
    acenos = [pV, pE, pS, pA, pC, pF];
  let ty = 0,
    bruta = 0,
    antes = tr.alvo,
    sent = 1;
  p.passos.push(({ t, dt }) => {
    bruta += (Math.abs(tr.alvo - antes) / Math.max(dt, 0.004) - bruta) * (1 - Math.exp(-18 * dt));
    parado += dt;
    if (parado > 0.16) tr.alvo = Math.round(tr.alvo);
    fd.passo();
    sent = Math.sign(tr.alvo - antes) || sent;
    antes = tr.alvo;
    const v = tr.passo(dt),
      n = N - 1,
      largo = p.largo,
      ab = suave(0, 1, v),
      s = Math.round(v),
      perto = Math.abs(v - s) < 0.27;
    pt.passo(dt);
    folhas.forEach((f, i) => curvar(f, i, suave(0.3, 0.7, v - i)));
    mE.visible = cE.visible = v > 0.5;
    livro.position.x = (-PW / 2) * (1 - ab);
    livro.rotation.y = pt.sx * 0.14 + (1 - ab) * -0.12 + Math.sin(t * 0.5) * 0.012;
    livro.position.y = Math.sin(t * 0.9) * 0.03 * (1 - ab);
    let tip = null,
      calca = 0;
    cenas.forEach((c, i) => {
      const aqui = i === s && Math.abs(v - i) < 0.46,
        dir = Math.sign(tr.alvo - v),
        passou = aqui && Math.abs(tr.vel) > 0.35 && (tr.alvo - i) * dir > 0.06,
        ritmo = 1 + Math.min(4, Math.abs(tr.vel) * 1.6) + (passou ? 9 : 0),
        dq = Math.min(0.09, dt * (aqui ? ritmo : 1)),
        pronta = c.T >= c.fim;
      const longe =
        Math.abs(tr.alvo - i) > 0.55 || (bruta > 1 && parado < 0.16 && (tr.alvo - i) * sent > 0.05 && (tr.alvo - i) * sent < 0.6);
      if (calmo) c.T = c.fim;
      else if (longe && !pronta && Math.abs(v - i) < 0.62) {
        c.T = c.fim;
        c.volta = false;
        c.corrido = true;
        c.pecas.forEach((q) => {
          q.mo.x = 1;
          q.mo.v = 0;
          q.pinta = q.on = 1;
        });
      } else if (c.corrido && Math.abs(v - i) > 1.02 && Math.abs(tr.alvo - i) > 1.02) {
        c.T = 0;
        c.corrido = false;
        c.pecas.forEach((q) => {
          q.mo.x = q.mo.v = q.pinta = q.on = 0;
        });
      } else if (c.volta) {
        c.T -= dt * 7;
        if (c.T <= 0) {
          c.T = 0;
          c.volta = false;
        }
      } else if (aqui) c.T = Math.min(c.fim, c.T + dt * ritmo);
      const T = c.T,
        anda = aqui && !pronta && !c.volta;
      if (!i) {
        U[0].kT.value = lim((T - 0.1) / 1.1);
        U[0].kC.value = lim((T - 1.25) / 0.75);
        if (anda && T > 0.1) {
          const a = U[0].kC.value > 0 ? U[0].kC.value : U[0].kT.value;
          tip = [a * PW, 0.06, Math.sin(a * (U[0].kC.value > 0 ? 26 : 34)) * PH * 0.44];
        }
      } else {
        U[i].kT.value = lim((T - T0 * 0.5) / (c.nt * 0.8));
        const kC = (U[i].kC.value = lim((T - c.nt) / 0.6));
        if (anda && kC > 0 && kC < 1) tip = [mix(-PW, PW, kC), 0.1, Math.sin(kC * 24) * PH * 0.42];
      }
      c.g.visible = Math.abs(v - i) < 0.5 && i > 0;
      if (!c.g.visible) {
        c.pecas.forEach((q) => {
          q.pr.x = q.pr.v = 0;
          if (!c.T) {
            q.mo.x = q.mo.v = q.pinta = 0;
          }
        });
        return;
      }
      c.pecas.forEach((q, j) => {
        const ini = T0 + j * PAS,
          k = lim((T - ini) / DU),
          de = T > ini + DU + 0.02,
          m1 = q.mo.passo(de ? 1 : 0, dq),
          pr = Math.max(0, q.pr.passo(Math.abs(v - i) < 0.39 - (j % 7) * 0.006 ? 1 : 0, dt)),
          sobe = lim(m1 * 1.7),
          cheia = lim((m1 - 0.45) / 0.55);
        q.pl.material.uniforms.k.value = k;
        q.pl.material.uniforms.pe.value = lim(sobe * 3);
        q.pl.material.uniforms.op.value = 1 - lim(cheia * 2.4);
        q.eixo.visible = cheia < 0.5 && k > 0;
        q.eixo.rotation.x = (-Math.PI / 2) * (1 - sobe);
        const f = mix(q.f, 1, sobe);
        q.eixo.scale.setScalar(f);
        q.eixo.position.set(0, q.y * sobe + (1 - sobe) * 0.02, (1 - sobe) * (q.base - q.z));
        if (anda && k > 0 && k < 1)
          tip = [q.x + (k - 0.5) * q.larg * q.f, 0.1, q.base - q.alt * q.f * (0.5 + Math.sin(k * 15) * 0.42)];
        const z = Math.max(0.02, cheia);
        q.vol.visible = cheia > 0.04;
        q.v -= 13 * dt;
        q.pulo = Math.max(0, (q.pulo || 0) + q.v * dt);
        if (!q.pulo) q.v = Math.max(0, q.v);
        q.gv += (q.giro - q.gv) * (1 - Math.exp(-5 * dt));
        q.vol.position.y = q.y + q.pulo;
        q.vol.scale.set(mix(0.96, 1, z), Math.max(0.02, 1 + q.mo.v * 0.012), z);
        q.vol.rotation.y = q.gv;
        q.pinta += ((de && m1 > 0.8 ? 1 : 0) - q.pinta) * (1 - Math.exp(-7 * dq));
        q.c.value = calmo ? 99 : q.pinta > 0.985 ? 99 : -0.1 + q.pinta * (q.y + q.alt + 0.5) * 1.12;
        if (de && !q.on && m1 > 0.55) {
          q.on = 1;
          cf.solta(q.gr.position.clone().setY(0.5 + q.y), 12, 3.4);
        }
        if (!de) q.on = 0;
        q.dob.visible = pr > 0.01;
        q.dob.rotation.x = -(1 - Math.min(1.12, pr)) * 1.5;
        q.dob.scale.set(mix(0.75, 1, lim(pr)), Math.max(0.01, pr), mix(0.75, 1, lim(pr)));
      });
    });
    // vida própria
    const viva = (i) => cenas[i].g.visible;
    acenos.forEach((q, i) => {
      q.o.b.rotation.z = 2.1 + Math.sin(t * 5 + i) * 0.4;
    });
    if (viva(2)) rR.vol.scale.y *= 1 + Math.max(0, Math.sin(t * 5)) * 0.045;
    if (viva(3)) topo.vol.position.y += Math.max(0, Math.sin(t * 2.4)) * 0.14;
    if (viva(4)) {
      eN.vol.rotation.z = 0;
      mA.vol.rotation.z = Math.max(-0.1, Math.sin(t * 5)) * 0.4;
    } else mA.vol.rotation.z = 0;
    if (viva(5)) cA.vol.rotation.z = Math.sin(t * 2) * 0.035;
    if (viva(6)) cF.o.porta.rotation.y = -0.7 - Math.sin(t * 1.2) * 0.55;
    if (viva(7)) vN.vol.position.x = Math.sin(t * 0.8) * 0.45 * vN.pinta;
    if (bong && viva(8)) {
      bong.passo(dt);
      if (t - ty > 4.5 && bO.pinta > 0.9) {
        ty = t;
        bong.toque(0.8);
      }
    }
    apps.forEach((x) => x.passo(t, dt));
    // o lápis segue o traço; pronto o desenho, descansa ao lado do livro
    const ld = s % 2 ? -1 : 1;
    if (tip) lt.set(...tip);
    else if (s) lt.set(ld * 2.75, 0.8 + Math.sin(t * 1.5) * 0.1, 2.3);
    else lt.set(PW + 0.2, 0.7 + Math.sin(t * 1.5) * 0.1, 1.5);
    if (!perto) lt.y += 1.6;
    LP.position.lerp(lt, 1 - Math.exp(-(tip ? 36 : 7) * dt));
    LP.rotation.set(tip ? 0.4 : 0.3, 0, tip ? -0.6 + Math.sin(t * 24) * 0.06 : -0.5 * ld + Math.sin(t * 1.2) * 0.08);
    cf.passo(dt);
    const el = mix(1.12, 0.6, ab),
      D = (largo ? 17 * Math.max(1, 1.6 / cam.aspect) : mix(30, 31.5, ab)) + Math.sin(lim(v - Math.floor(v)) * Math.PI) * 0.9;
    cam.position.set(pt.sx * 0.5, Math.sin(el) * D, Math.cos(el) * D);
    look.set(0, mix(0, 1.05, ab), 0);
    cam.lookAt(look);
    const i = Math.min(n - 1, Math.floor(v)),
      e = suave(0.25, 0.75, v - i),
      lado = (q) => (q % 2 ? 1 : -1);
    cam.setViewOffset(
      p.w,
      p.h,
      largo ? mix(lado(i), lado(i + 1), e) * 0.222 * p.w : 0,
      largo ? -0.02 * p.h : mix(-0.27, -0.24, ab) * p.h,
      p.w,
      p.h,
    );
    cam.updateMatrixWorld();
  });
  p.rodar();
  new IntersectionObserver(([e]) => {
    p.dorme = !e.isIntersecting;
  }).observe(document.getElementById('gibi'));
}
