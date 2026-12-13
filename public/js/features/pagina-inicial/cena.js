// AutoniCK · palco 3D único da página (um WebGLRenderer, canvas fixo, várias "vistas" recortadas por tesoura).
// Vistas: forja (logo em relevo + sol de plasma + capa + brasas + raios), sino GLB ("Quem tocou?") e mapa de SP em partículas.
import * as THREE from '../../../vendor/three-r187/three.module.js';
import { GLTFLoader } from '../../../vendor/three-r187/addons/loaders/GLTFLoader.js';
import { Line2 } from '../../../vendor/three-r187/addons/lines/Line2.js';
import { LineMaterial } from '../../../vendor/three-r187/addons/lines/LineMaterial.js';
import { LineGeometry } from '../../../vendor/three-r187/addons/lines/LineGeometry.js';
import { mergeGeometries } from '../../../vendor/three-r187/addons/utils/BufferGeometryUtils.js';
import { perfil, criarGovernador, quandoVisivel } from './desempenho.js';

const RUIDO = /* glsl */`
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;vec4 j=p-49.*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p){float f=0.,a=.5;for(int i=0;i<4;i++){f+=a*snoise(p);p*=2.03;a*=.5;}return f;}
`;
const PALETA = /* glsl */`
vec3 rampa(float t,float pal){
  vec3 a0=vec3(.30,.02,.03),a1=vec3(.86,.16,.05),a2=vec3(1.,.64,.16),a3=vec3(1.,.95,.76);
  vec3 b0=vec3(.02,.05,.22),b1=vec3(.10,.36,.86),b2=vec3(.42,.85,1.),b3=vec3(.90,.97,1.);
  vec3 c0=mix(a0,b0,pal),c1=mix(a1,b1,pal),c2=mix(a2,b2,pal),c3=mix(a3,b3,pal);
  t=clamp(t,0.,1.);
  return t<.34?mix(c0,c1,t/.34):t<.68?mix(c1,c2,(t-.34)/.34):mix(c2,c3,(t-.68)/.32);
}
`;

export function webglDisponivel() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); }
  catch { return false; }
}

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const suave = (t) => t * t * (3 - 2 * t);

export async function criarCena({ canvas, E, celular: celularLayout }) {
  const P = perfil();
  const celular = P.celular || celularLayout;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !celular || P.dprInicial <= 1, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(P.dprInicial);
  renderer.shadowMap.enabled = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;

  const carregador = new THREE.TextureLoader();
  const carregarTex = (url) => new Promise((ok, erro) => carregador.load(url, ok, undefined, erro));
  const [texLogo, texRelevo] = await Promise.all([carregarTex('/assets/pagina-inicial/autonick.webp'), carregarTex('/assets/pagina-inicial/logo-relevo.webp')]);
  texLogo.colorSpace = THREE.NoColorSpace; texLogo.anisotropy = 4;
  texRelevo.colorSpace = THREE.NoColorSpace;

  const W = () => window.innerWidth, H = () => window.innerHeight;
  const camZ = 12, fov = 35, tanMeio = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const camera = new THREE.PerspectiveCamera(fov, W() / H(), 0.1, 100);
  camera.position.set(0, 0, camZ);
  const cena = new THREE.Scene();

  // tela (px) -> mundo, num plano de profundidade z
  const alturaEm = (z) => 2 * (camZ - z) * tanMeio;
  function telaMundo(px, py, z, alvo) {
    const h = alturaEm(z), w = h * (W() / H());
    return alvo.set((px / W() - 0.5) * w, -(py / H() - 0.5) * h, z);
  }
  const pxMundo = (px, z) => (px / H()) * alturaEm(z);

  /* ---------------- LOGO EM RELEVO ---------------- */
  const ASP_LOGO = 757 / 720;
  const segs = celular ? [84, 88] : [170, 178];
  const uLogo = {
    uMap: { value: texLogo }, uDepth: { value: texRelevo }, uDepthAmt: { value: 0.4 }, uTime: { value: 0 },
    uReveal: { value: 0 }, uOpacity: { value: 1 }, uSweep: { value: -1 }, uSol: { value: new THREE.Vector3() }, uPal: { value: 0 },
  };
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, segs[0], segs[1]), new THREE.ShaderMaterial({
    uniforms: uLogo, transparent: true, depthWrite: false,
    vertexShader: /* glsl */`
      uniform sampler2D uDepth;uniform float uDepthAmt,uReveal;varying vec2 vUv;varying vec3 vPos;
      void main(){vUv=uv;float d=texture2D(uDepth,uv).r;vec3 p=position;p.z+=d*uDepthAmt*smoothstep(0.,1.,uReveal);
        vec4 w=modelMatrix*vec4(p,1.);vPos=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: /* glsl */`
      ${RUIDO}
      uniform sampler2D uMap;uniform float uReveal,uOpacity,uSweep,uTime,uPal;uniform vec3 uSol;varying vec2 vUv;varying vec3 vPos;
      void main(){
        vec4 c=texture2D(uMap,vUv);if(c.a<.03)discard;
        vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
        vec3 L=normalize(uSol-vPos);float dif=max(dot(n,L),0.);
        vec3 col=c.rgb*(.86+.26*dif);
        float ds=distance(vPos.xy,uSol.xy);
        col+=mix(vec3(1.,.55,.18),vec3(.35,.75,1.),uPal)*.22*exp(-ds*1.1)*dif;
        float s=vUv.x*.8+vUv.y*.6;float banda=exp(-pow((s-uSweep)*16.,2.));
        col+=vec3(1.,.9,.62)*banda*.32*c.a;
        float a=c.a*uOpacity;
        if(uReveal<1.){
          float nz=.5+.5*(snoise(vec3(vUv*4.,1.7))*.7+snoise(vec3(vUv*11.,4.1))*.3);
          float borda=uReveal*1.3-.15;
          if(nz>borda)discard;
          float brilho=smoothstep(borda-.09,borda,nz);
          col=mix(col,vec3(1.,.62,.16)*1.8,brilho);
        }
        gl_FragColor=vec4(col,a);
      }`,
  }));
  logo.renderOrder = 1;
  const logoGrupo = new THREE.Group(); logoGrupo.add(logo); cena.add(logoGrupo);
  // onde a mão do herói segura o orbe, em coordenadas do plano unitário
  const orbeLocal = new THREE.Vector3(0.799 - 0.5, 0.828 - 0.5, 0.42);

  /* ---------------- SOL ---------------- */
  const uSol = { uTime: { value: 0 }, uPal: { value: 0 }, uPulso: { value: 0 }, uBarato: { value: 0 } };
  const solGrupo = new THREE.Group(); cena.add(solGrupo);
  const esfera = new THREE.Mesh(new THREE.SphereGeometry(1, celular ? 48 : 72, celular ? 36 : 54), new THREE.ShaderMaterial({
    uniforms: uSol,
    vertexShader: /* glsl */`varying vec3 vN,vObj,vVista;void main(){vObj=position;vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vVista=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: /* glsl */`
      ${RUIDO}${PALETA}
      uniform float uTime,uPal,uPulso,uBarato;varying vec3 vN,vObj,vVista;
      void main(){
        float t=uTime*.22;vec3 p=vObj*2.1;
        float n1=fbm(p+vec3(0.,t,t*.6));
        float n2=n1;float cel;
        if(uBarato<.5){n2=fbm(p*1.9-vec3(t*1.2,0.,t*.4)+n1*1.3);cel=1.-abs(snoise(p*3.4+vec3(n2*1.6,t*1.6,0.)));}
        else cel=1.-abs(snoise(p*3.4+vec3(n1,t*1.6,0.)));
        float v=.32+.5*n2+.42*cel*cel*cel;
        vec3 col=rampa(v,uPal);
        float fr=pow(1.-max(dot(normalize(vN),vVista),0.),2.4);
        col+=rampa(.97,uPal)*fr*1.25;
        col*=1.+uPulso*.8;
        gl_FragColor=vec4(col,1.);
      }`,
  }));
  esfera.renderOrder = 4; solGrupo.add(esfera);

  const quadro = new THREE.PlaneGeometry(1, 1);
  const uCorona = { uTime: uSol.uTime, uPal: uSol.uPal, uInt: { value: 1 } };
  const corona = new THREE.Mesh(quadro, new THREE.ShaderMaterial({
    uniforms: uCorona, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, premultipliedAlpha: true,
    vertexShader: /* glsl */`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: /* glsl */`
      ${RUIDO}${PALETA}
      uniform float uTime,uPal,uInt;varying vec2 vUv;
      void main(){
        vec2 q=vUv-.5;float r=length(q)*2.;float a=atan(q.y,q.x);
        float n=snoise(vec3(cos(a)*2.2,sin(a)*2.2,r*2.6-uTime*.55));
        float n2=snoise(vec3(cos(a)*5.,sin(a)*5.,r*4.-uTime*.9));
        float d=max(r-.4,0.);
        float brilho=exp(-d*7.)*1.1;
        float fios=pow(max(n*.6+n2*.4+.25,0.),2.2)*exp(-d*3.2)*1.6;
        float g=(brilho+fios)*smoothstep(1.,.62,r)*smoothstep(.3,.4,r);
        vec3 col=rampa(.62+.3*exp(-d*4.),uPal)*g*uInt;
        gl_FragColor=vec4(col,0.);
      }`,
  }));
  corona.scale.setScalar(5); corona.renderOrder = 3; solGrupo.add(corona);

  const uHalo = { uPal: uSol.uPal, uInt: { value: 0.55 } };
  const halo = new THREE.Mesh(quadro, new THREE.ShaderMaterial({
    uniforms: uHalo, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, premultipliedAlpha: true,
    vertexShader: /* glsl */`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: /* glsl */`uniform float uPal,uInt;varying vec2 vUv;void main(){float r=length(vUv-.5)*2.;float g=exp(-r*4.2)*(1.-smoothstep(.8,1.,r));
      vec3 c=mix(vec3(1.,.42,.12),vec3(.25,.6,1.),uPal);gl_FragColor=vec4(c*g*uInt,0.);}`,
  }));
  halo.scale.setScalar(16); halo.renderOrder = 0; solGrupo.add(halo);

  /* raios elétricos em arco */
  const arcos = [];
  const matArcoNucleo = new LineMaterial({ color: 0xe6fbff, linewidth: 1.6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, premultipliedAlpha: true });
  const matArcoBrilho = new LineMaterial({ color: 0x6fd8ff, linewidth: 6, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, premultipliedAlpha: true });
  const N_ARCOS = celular ? 3 : 5, PTS = 18;
  let arcosLigados = true, haloLigado = true, capaParada = false;
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), tmpC = new THREE.Vector3();
  const dirAleatoria = (v) => v.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize();
  const tmpD = new THREE.Vector3(), alvoArco = new THREE.Vector3();
  for (let i = 0; i < N_ARCOS; i++) {
    const gN = new LineGeometry();
    gN.setPositions(new Float32Array(PTS * 3));
    const nucleo = new Line2(gN, matArcoNucleo.clone()), brilho = new Line2(gN, matArcoBrilho.clone());
    nucleo.renderOrder = 6; brilho.renderOrder = 5; nucleo.frustumCulled = brilho.frustumCulled = false;
    solGrupo.add(brilho, nucleo);
    arcos.push({ nucleo, brilho, prox: 0, vida: 0, dur: 0.1, alvo: null });
  }
  function refazerArco(a, alvoLocal) {
    dirAleatoria(tmpA);
    if (alvoLocal) tmpB.copy(alvoLocal);
    else { tmpB.copy(tmpA).add(dirAleatoria(tmpC).multiplyScalar(0.9)).normalize().multiplyScalar(1.7 + Math.random() * 1.6); }
    if (alvoLocal) tmpA.copy(alvoLocal).normalize();
    tmpA.multiplyScalar(0.97);
    const bojo = tmpC.copy(tmpA).add(tmpB).normalize().multiplyScalar(0.35 + Math.random() * 0.4);
    // escreve direto no buffer de segmentos já existente (início e fim de cada segmento)
    const dados = a.nucleo.geometry.attributes.instanceStart.data, arr = dados.array;
    let px = 0, py = 0, pz = 0;
    for (let k = 0; k < PTS; k++) {
      const t = k / (PTS - 1), s = Math.sin(Math.PI * t), j = 0.2 * s;
      const x = lerp(tmpA.x, tmpB.x, t) + bojo.x * s + (Math.random() - 0.5) * j;
      const y = lerp(tmpA.y, tmpB.y, t) + bojo.y * s + (Math.random() - 0.5) * j;
      const z = lerp(tmpA.z, tmpB.z, t) + bojo.z * s + (Math.random() - 0.5) * j;
      if (k > 0) { const o = (k - 1) * 6; arr[o] = px; arr[o + 1] = py; arr[o + 2] = pz; arr[o + 3] = x; arr[o + 4] = y; arr[o + 5] = z; }
      px = x; py = y; pz = z;
    }
    dados.needsUpdate = true;
  }

  /* anéis do pedido (aparecem no "Dois lados") */
  const aneis = new THREE.Group(); solGrupo.add(aneis);
  const uAnel = { uPal: uSol.uPal, uOp: { value: 0 }, uTime: uSol.uTime };
  const matAnel = new THREE.ShaderMaterial({
    uniforms: uAnel, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, premultipliedAlpha: true,
    vertexShader: /* glsl */`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: /* glsl */`uniform float uPal,uOp,uTime;varying vec2 vUv;void main(){
      float f=.55+.45*sin(vUv.x*6.2831*3.-uTime*2.);vec3 c=mix(vec3(1.,.72,.25),vec3(.45,.86,1.),uPal);gl_FragColor=vec4(c*f*uOp,0.);}`,
  });
  const anel1 = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.012, 8, 220), matAnel);
  const anel2 = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.008, 8, 220), matAnel);
  anel1.rotation.x = 1.25; anel2.rotation.x = 1.05; anel2.rotation.y = 0.35;
  aneis.add(anel1, anel2);
  const contas = [];
  const geoConta = new THREE.SphereGeometry(0.09, 16, 12);
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(geoConta, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, premultipliedAlpha: true }));
    const ang = (i / 5) * Math.PI * 2 + 0.3;
    m.position.set(Math.cos(ang) * 1.9, Math.sin(ang) * 1.9, 0);
    anel1.add(m); contas.push(m);
  }

  /* ---------------- CAPA ---------------- */
  const uCapa = { uTime: { value: 0 }, uOp: { value: 0 }, uZ: { value: 1 }, uSol: uLogo.uSol };
  const capa = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, celular ? 50 : 90, celular ? 36 : 60), new THREE.ShaderMaterial({
    uniforms: uCapa, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      ${RUIDO}
      uniform float uTime,uZ;varying vec2 vUv;varying vec3 vPos;
      void main(){vUv=uv;vec3 p=position;float pend=1.-uv.y;
        p.x*=mix(.7,1.,pend);
        float w=sin(p.x*6.+uTime*1.5+p.y*2.5)*.05+sin(p.x*13.-uTime*2.2+p.y)*.02+snoise(vec3(p.x*2.2,p.y*1.6,uTime*.25))*.05;
        p.z+=w*(.3+pend*1.4)*2.4;
        p.x+=sin(uTime*.8+p.y*3.)*.02*pend;
        p.y+=snoise(vec3(p.x*3.,uTime*.3,1.))*.012*pend;
        vec4 wp=modelMatrix*vec4(p,1.);vPos=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}`,
    fragmentShader: /* glsl */`
      uniform float uTime,uOp;uniform vec3 uSol;varying vec2 vUv;varying vec3 vPos;
      void main(){
        vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));if(n.z<0.)n=-n;
        vec3 L=normalize(vec3(.85,.45,.55));float d=max(dot(n,L),0.);
        float luz=pow(d,1.6);
        vec3 c3=vec3(.353,.027,.043),c2=vec3(.549,.051,.075),c1=vec3(.765,.086,.118);
        vec3 col=mix(c3,c2,smoothstep(.2,.6,luz));col=mix(col,c1,smoothstep(.6,.95,luz));
        col+=vec3(.9,.3,.1)*pow(1.-abs(n.z),3.)*.18;
        float bainha=vUv.y-(.05+.018*sin(vUv.x*22.+uTime*1.4));
        float a=smoothstep(0.,.012,bainha)*smoothstep(0.,.08,vUv.x)*smoothstep(1.,.86,vUv.x)*smoothstep(1.,.93,vUv.y);
        float ouro=smoothstep(.035,.012,bainha);
        col=mix(col,vec3(.96,.77,.26)*(.7+.5*luz),ouro);
        float gola=smoothstep(.955,.975,vUv.y)*smoothstep(1.,.985,vUv.y);col=mix(col,vec3(.96,.77,.26),gola*.8);
        col*=mix(.55,1.,smoothstep(0.,.45,vUv.x));
        gl_FragColor=vec4(col,a*uOp*.92);
      }`,
  }));
  capa.renderOrder = -1;
  cena.add(capa);

  /* ---------------- BRASAS ---------------- */
  const N_BRASAS = Math.round(700 * P.particulas);
  const gBrasa = new THREE.BufferGeometry();
  const aPos = new Float32Array(N_BRASAS * 3), aSem = new Float32Array(N_BRASAS * 4);
  for (let i = 0; i < N_BRASAS; i++) {
    aPos.set([Math.random() * 2 - 1, Math.random(), Math.random() * 2 - 1], i * 3);
    aSem.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
  }
  gBrasa.setAttribute('position', new THREE.BufferAttribute(aPos, 3));
  gBrasa.setAttribute('aSem', new THREE.BufferAttribute(aSem, 4));
  const uBrasa = { uTime: { value: 0 }, uCaixa: { value: new THREE.Vector3(8, 9, 3) }, uMouse: { value: new THREE.Vector2(99, 99) }, uPal: uSol.uPal, uOp: { value: 1 }, uPx: { value: renderer.getPixelRatio() } };
  const brasas = new THREE.Points(gBrasa, new THREE.ShaderMaterial({
    uniforms: uBrasa, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, premultipliedAlpha: true,
    vertexShader: /* glsl */`
      attribute vec4 aSem;uniform float uTime,uPx;uniform vec3 uCaixa;uniform vec2 uMouse;varying float vA;varying float vQ;
      void main(){
        float v=.35+aSem.x*.75;float y=fract(position.y+uTime*v*.07);
        vec3 p=vec3(position.x*uCaixa.x,(y-.5)*uCaixa.y,position.z*uCaixa.z);
        p.x+=sin(uTime*(.5+aSem.y)+aSem.z*6.28)*.35+sin(y*9.+aSem.w*6.28)*.22;
        p.z+=cos(uTime*.4+aSem.w*6.28)*.25;
        vec2 dm=p.xy-uMouse;float dd=length(dm);p.xy+=normalize(dm+1e-4)*exp(-dd*1.4)*1.1;
        vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
        vA=sin(y*3.14159)*(.55+.45*sin(uTime*(2.+aSem.x*7.)+aSem.y*30.));vQ=aSem.z;
        gl_PointSize=uPx*(2.+aSem.z*aSem.z*7.)*(10./-mv.z);
      }`,
    fragmentShader: /* glsl */`
      uniform float uPal,uOp;varying float vA;varying float vQ;
      void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d);
        vec3 quente=mix(vec3(1.,.38,.08),vec3(1.,.86,.45),a*a);vec3 frio=mix(vec3(.25,.6,1.),vec3(.85,.97,1.),a*a);
        vec3 c=mix(quente,frio,uPal*(.4+.6*vQ));gl_FragColor=vec4(c*a*vA*uOp,0.);}`,
  }));
  brasas.frustumCulled = false; brasas.renderOrder = 7;
  cena.add(brasas);

  /* ---------------- EXPLOSÃO SOLAR (chamada final) ---------------- */
  const N_EXP = Math.round(1100 * Math.max(0.45, P.particulas));
  const gExp = new THREE.BufferGeometry();
  const eDir = new Float32Array(N_EXP * 3), eSem = new Float32Array(N_EXP * 2);
  for (let i = 0; i < N_EXP; i++) { dirAleatoria(tmpA); eDir.set([tmpA.x, tmpA.y, tmpA.z * 0.4], i * 3); eSem.set([Math.random(), Math.random()], i * 2); }
  gExp.setAttribute('position', new THREE.BufferAttribute(eDir, 3));
  gExp.setAttribute('aSem', new THREE.BufferAttribute(eSem, 2));
  const uExp = { uT: { value: 99 }, uPx: uBrasa.uPx, uEsc: { value: 1 } };
  const explosao = new THREE.Points(gExp, new THREE.ShaderMaterial({
    uniforms: uExp, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, premultipliedAlpha: true,
    vertexShader: /* glsl */`
      attribute vec2 aSem;uniform float uT,uPx,uEsc;varying float vA;
      void main(){float v=.5+aSem.x*1.4;float r=(1.-exp(-uT*2.6*v))*3.4*v*uEsc+uEsc*.9;
        vec3 p=position*r;p.y-=uT*uT*.05*uEsc;
        vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
        vA=exp(-uT*(.9+aSem.y))*step(0.,uT);gl_PointSize=uPx*(2.+aSem.y*6.)*(10./-mv.z)*(1.+exp(-uT*3.)*2.);}`,
    fragmentShader: /* glsl */`varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d);
      gl_FragColor=vec4(mix(vec3(1.,.4,.1),vec3(1.,.92,.6),a)*a*vA,0.);}`,
  }));
  explosao.frustumCulled = false; explosao.renderOrder = 8; explosao.visible = false; cena.add(explosao);
  const uOnda = { uT: uExp.uT };
  const onda = new THREE.Mesh(quadro, new THREE.ShaderMaterial({
    uniforms: uOnda, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, premultipliedAlpha: true,
    vertexShader: /* glsl */`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: /* glsl */`uniform float uT;varying vec2 vUv;void main(){float r=length(vUv-.5)*2.;float raio=1.-exp(-uT*2.2);
      float anel=exp(-pow((r-raio)/.035,2.))*exp(-uT*1.4);float anel2=exp(-pow((r-raio*.72)/.02,2.))*exp(-uT*2.)*.6;
      gl_FragColor=vec4(vec3(1.,.8,.45)*(anel+anel2),0.);}`,
  }));
  onda.renderOrder = 9; onda.visible = false; cena.add(onda);

  /* ---------------- SINO (GLB) ---------------- */
  const sino = { cena: new THREE.Scene(), camera: new THREE.PerspectiveCamera(28, 1, 0.1, 100), pronto: false, carregando: false, mixer: null, acao: null, fx: null, impacto: false, embrulho: new THREE.Group(), toque: -10 };
  sino.cena.add(sino.embrulho);
  async function carregarSino() {
    if (sino.carregando) return; sino.carregando = true;
    try {
      const loader = new GLTFLoader(); // o GLB do sino não usa compressão meshopt (e a CSP do app não aceita WebAssembly)
      const gltf = await loader.loadAsync('/assets/sino/autonick-sino-hq.glb');
      const raiz = gltf.scene;
      const pivo = raiz.getObjectByName('ANIM_BELL_PIVOT');
      const caixa = new THREE.Box3().setFromObject(pivo);
      const centro = caixa.getCenter(new THREE.Vector3()), tam = caixa.getSize(new THREE.Vector3());
      raiz.position.sub(centro);
      sino.embrulho.add(raiz);
      sino.altura = tam.y; sino.largura = tam.x;
      sino.fx = raiz.getObjectByName('FX_HIT');
      const clip = gltf.animations.find((c) => c.name === 'HQ_Toque_de_Assinatura') || gltf.animations[0];
      fundirSino(raiz, clip);
      sino.mixer = new THREE.AnimationMixer(raiz);
      if (clip) { sino.acao = sino.mixer.clipAction(clip); sino.acao.setLoop(THREE.LoopOnce, 1); sino.acao.clampWhenFinished = false; }
      sino.camera.aspect = 1; renderer.compile(sino.cena, sino.camera);
      sino.pronto = true;
      E.aoSinoPronto?.();
      ligar();
    } catch (erro) { console.info('Sino 3D indisponível, o pôster continua no lugar.', erro?.message || erro); }
  }
  function fundirSino(raiz, clip) {
    const animados = new Set((clip?.tracks || []).map((t) => t.name.split('.')[0]));
    raiz.updateMatrixWorld(true);
    const grupos = new Map();
    raiz.traverse((o) => {
      if (!o.isMesh) return;
      let a = o.parent; while (a && a !== raiz && !animados.has(a.name)) a = a.parent;
      a = a || raiz; if (!grupos.has(a)) grupos.set(a, []); grupos.get(a).push(o);
    });
    const inv = new THREE.Matrix4(), rel = new THREE.Matrix4();
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
    for (const [anc, malhas] of grupos) {
      inv.copy(anc.matrixWorld).invert();
      const todasIndexadas = malhas.every((mm) => mm.geometry.index);
      const geos = malhas.map((mm) => {
        let g = mm.geometry.clone();
        if (!todasIndexadas && g.index) g = g.toNonIndexed();
        for (const nome of Object.keys(g.attributes)) if (nome !== 'position') g.deleteAttribute(nome);
        g.applyMatrix4(rel.multiplyMatrices(inv, mm.matrixWorld));
        const n = g.attributes.position.count, cor = new Float32Array(n * 3), c = mm.material.color || new THREE.Color(1, 1, 1);
        for (let i = 0; i < n; i++) { cor[i * 3] = c.r; cor[i * 3 + 1] = c.g; cor[i * 3 + 2] = c.b; }
        g.setAttribute('color', new THREE.BufferAttribute(cor, 3));
        return g;
      });
      const fundida = mergeGeometries(geos, false);
      if (!fundida) continue;
      for (const mm of malhas) { mm.parent.remove(mm); mm.geometry.dispose(); mm.material.dispose?.(); }
      geos.forEach((g) => g.dispose());
      const malha = new THREE.Mesh(fundida, mat); malha.frustumCulled = false;
      anc.add(malha);
    }
  }
  E.tocarSino = () => {
    if (!sino.pronto || !sino.acao) return false;
    sino.acao.reset(); sino.acao.timeScale = 1.15; sino.acao.play(); sino.impacto = false; sino.toque = relogio;
    return true;
  };

  /* ---------------- MAPA DE SP ---------------- */
  const mapa = { cena: new THREE.Scene(), camera: new THREE.PerspectiveCamera(32, 1.45, 0.1, 100) };
  const poli = E.poligonoSP, cLon = -48.65, cLat = -22.55;
  const dentro = (x, y) => { let d = false; for (let i = 0, j = poli.length - 1; i < poli.length; j = i++) { const [xi, yi] = poli[i], [xj, yj] = poli[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d; } return d; };
  const passo = celular ? 0.15 : 0.1, pontosMapa = [];
  for (let lon = -53.2; lon < -44.1; lon += passo) for (let lat = -25.4; lat < -19.7; lat += passo * 0.92) {
    const jx = lon + (Math.random() - 0.5) * passo * 0.5, jy = lat + (Math.random() - 0.5) * passo * 0.5;
    if (dentro(jx, jy)) pontosMapa.push(jx - cLon, jy - cLat, Math.random());
  }
  for (let i = pontosMapa.length / 3 - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    for (let c = 0; c < 3; c++) { const t = pontosMapa[i * 3 + c]; pontosMapa[i * 3 + c] = pontosMapa[j * 3 + c]; pontosMapa[j * 3 + c] = t; }
  }
  const gMapa = new THREE.BufferGeometry();
  const nM = pontosMapa.length / 3, mPos = new Float32Array(nM * 3), mSem = new Float32Array(nM);
  for (let i = 0; i < nM; i++) { mPos[i * 3] = pontosMapa[i * 3]; mPos[i * 3 + 1] = pontosMapa[i * 3 + 1]; mPos[i * 3 + 2] = 0; mSem[i] = pontosMapa[i * 3 + 2]; }
  gMapa.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
  gMapa.setAttribute('aSem', new THREE.BufferAttribute(mSem, 1));
  const cidades = E.cidades.map((c) => new THREE.Vector2(c.lon - cLon, c.lat - cLat));
  const uMapa = { uTime: { value: 0 }, uRev: { value: 0 }, uFoco: { value: cidades[0].clone() }, uFocoT: { value: 0 }, uCid: { value: cidades }, uPx: uBrasa.uPx };
  const pontos = new THREE.Points(gMapa, new THREE.ShaderMaterial({
    uniforms: uMapa, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, premultipliedAlpha: true,
    vertexShader: /* glsl */`
      attribute float aSem;uniform float uTime,uRev,uFocoT,uPx;uniform vec2 uFoco;uniform vec2 uCid[${cidades.length}];varying vec3 vC;varying float vA;
      void main(){vec3 p=position;float onda=0.;
        for(int i=0;i<${cidades.length};i++){float d=distance(p.xy,uCid[i]);float fase=fract(uTime*.16+float(i)*.137);float r=fase*5.;onda+=exp(-pow((d-r)*3.2,2.))*(1.-fase);}
        float df=distance(p.xy,uFoco);float foco=exp(-df*df*7.)*(.6+.4*sin(uTime*5.));
        float anelF=exp(-pow((df-uFocoT*2.2)*5.,2.))*exp(-uFocoT*1.5);
        p.z+=onda*.18+foco*.45+anelF*.25;
        float lim=uRev*13.-6.5;float rev=1.-smoothstep(lim-.6,lim+.6,p.x*.9+p.y*.3+(aSem-.5)*.8);
        vA=rev*(.35+onda*.9+foco*1.4+anelF);
        vC=mix(vec3(.32,.55,.9),vec3(.45,.88,1.),clamp(onda,0.,1.));vC=mix(vC,vec3(1.,.8,.3),clamp(foco+anelF,0.,1.));
        vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=uPx*(2.2+aSem*1.4+foco*5.+onda*2.)*(9./-mv.z);}`,
    fragmentShader: /* glsl */`varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.05,d);gl_FragColor=vec4(vC*a*vA,0.);}`,
  }));
  pontos.frustumCulled = false; mapa.cena.add(pontos);
  const contorno = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(poli.map(([x, y]) => new THREE.Vector3(x - cLon, y - cLat, 0))), new THREE.LineBasicMaterial({ color: 0x6fd8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, premultipliedAlpha: true, depthWrite: false }));
  mapa.cena.add(contorno);
  const feixe = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.05, 1, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd77e, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, premultipliedAlpha: true, depthWrite: false }));
  feixe.rotation.x = Math.PI / 2; mapa.cena.add(feixe);
  const mapaGrupo = new THREE.Group(); mapa.cena.add(mapaGrupo); mapaGrupo.add(pontos, contorno, feixe);

  /* ---------------- LAÇO ---------------- */
  let relogio = 0, ultimo = performance.now(), ultimaChave = '';
  const m = { x: 0, y: 0 }; let ladoS = E.lado, ultimoArco = 0;
  const vTmp = new THREE.Vector3(), vTmp2 = new THREE.Vector3(), vSol = new THREE.Vector3();
  const naTela = (r) => r.bottom > 0 && r.top < H() && r.width > 0;
  let ultimaExp = -99, mapaFocoIdx = -1, mapaFocoT = 0, sinoPedido = false;

  function redimensionar() {
    renderer.setSize(W(), H(), false);
    camera.aspect = W() / H(); camera.updateProjectionMatrix();
    for (const a of arcos) { a.nucleo.material.resolution.set(W(), H()); a.brilho.material.resolution.set(W(), H()); }
    uBrasa.uPx.value = renderer.getPixelRatio();
  }
  redimensionar();
  window.addEventListener('resize', redimensionar);

  function vistaForja(dt) {
    const rH = E.els.heroiLogo.getBoundingClientRect(), rTit = E.els.heroiTitulo.getBoundingClientRect();
    const rL = E.els.lados.getBoundingClientRect(), rC = E.els.cartao.getBoundingClientRect(), rF = E.els.final.getBoundingClientRect(), rFT = E.els.finalTitulo.getBoundingClientRect();
    const h = H();
    const pesoHeroi = clamp(E.els.heroi.getBoundingClientRect().bottom / (h * 0.9));
    const entraLados = suave(clamp(1 - rL.top / h));
    const saiLados = clamp((rL.bottom - h * 0.15) / (h * 0.55));
    const pesoLados = entraLados * saiLados;
    const pesoFinal = suave(clamp(1 - (rF.top - h * 0.1) / (h * 0.8)));
    const forja = Math.max(pesoHeroi, pesoLados, pesoFinal);
    if (forja < 0.01) return false;
    const intro = E.intro;

    // logo: acompanha o retângulo do herói (CSS decide o layout)
    const cxL = rH.left + rH.width / 2, cyL = rH.top + rH.height / 2;
    telaMundo(cxL, cyL, 0, logoGrupo.position);
    const hL = pxMundo(rH.height, 0);
    logo.scale.set(hL / ASP_LOGO, hL, 1);
    uLogo.uDepthAmt.value = hL * 0.07;
    logoGrupo.rotation.y = m.x * 0.22; logoGrupo.rotation.x = -m.y * 0.14;
    logoGrupo.position.y += Math.sin(relogio * 0.8) * 0.04;
    uLogo.uReveal.value = intro;
    uLogo.uOpacity.value = clamp(1 - entraLados * 1.4) * clamp(pesoHeroi * 1.6);
    logo.visible = uLogo.uOpacity.value > 0.01;
    uLogo.uSweep.value = ((relogio * 0.22) % 1.6) - 0.2;
    uLogo.uTime.value = relogio;

    // sol: da mão do herói ao centro do cartão; depois ao título final
    logoGrupo.updateMatrixWorld(true);
    vTmp.copy(orbeLocal); vTmp.z = orbeLocal.z / 1; logo.localToWorld(vTmp);
    const rHeroi = hL * 0.07;
    const pCartao = telaMundo(rC.left + rC.width / 2, rC.top + rC.height / 2, -1.2, vTmp2);
    const rLados = pxMundo(Math.min(rC.height, rC.width * 1.2), -1.2) * (celular ? 0.4 : 0.3);
    vSol.copy(vTmp).lerp(pCartao, entraLados);
    let raio = lerp(rHeroi, rLados, entraLados);
    if (pesoFinal > 0) {
      const pFinal = telaMundo(rFT.left + rFT.width / 2, rFT.top + rFT.height * 0.42, -2, vTmp2);
      vSol.lerp(pFinal, clamp(pesoFinal * 1.2 - (pesoLados > 0.5 ? 1 : 0)));
      raio = lerp(raio, pxMundo(Math.min(W(), h) * 0.13, -2), pesoFinal);
    }
    solGrupo.position.copy(vSol);
    const acende = suave(clamp(intro * 1.4 - 0.2));
    const tExp = relogio - ultimaExp;
    const pulsoExp = tExp < 3 ? Math.exp(-tExp * 2.5) : 0;
    solGrupo.scale.setScalar(Math.max(0.0001, raio * acende * (1 + Math.sin(relogio * 2.1) * 0.015 + pulsoExp * 0.35)));
    solGrupo.visible = acende > 0.001;
    corona.quaternion.copy(camera.quaternion); halo.quaternion.copy(camera.quaternion);
    // o lado (Business/Cliente) gira a cena 180 graus e troca a paleta
    ladoS = E.reduzido ? E.lado : ladoS + (E.lado - ladoS) * Math.min(1, dt * 3.2);
    const pal = ladoS * pesoLados * entraLados;
    uSol.uPal.value = pal; uLogo.uPal.value = pal;
    uSol.uTime.value = relogio; uSol.uPulso.value = pulsoExp + E.pulso;
    uCorona.uInt.value = lerp(1, 1.25, pesoFinal);
    uHalo.uInt.value = lerp(0.55, 0.9, pesoFinal) * (1 + pulsoExp * 1.5);
    const giro = ladoS * Math.PI;
    esfera.rotation.y = giro + relogio * 0.05;
    aneis.rotation.y = giro + m.x * 0.3; aneis.rotation.x = -m.y * 0.2 + Math.sin(giro) * 0.5;
    aneis.rotation.z = Math.sin(giro) * 0.35;
    anel1.rotation.z = relogio * 0.15; anel2.rotation.z = -relogio * 0.1;
    uAnel.uOp.value = pesoLados * entraLados;
    aneis.visible = uAnel.uOp.value > 0.01;
    contas.forEach((c, i) => {
      const on = i <= E.passo; const atual = i === E.passo;
      if (pal > 0.5) c.material.color.setRGB(0.45, 0.86, 1); else c.material.color.setRGB(1, 0.78, 0.3);
      c.material.opacity = uAnel.uOp.value * (on ? 1 : 0.25);
      c.scale.setScalar(atual ? 1.6 + Math.sin(relogio * 6) * 0.2 : 1);
    });
    camera.position.x = Math.sin(giro) * 1.4 * pesoLados; camera.position.z = camZ; camera.rotation.z = Math.sin(giro) * 0.04 * pesoLados;
    camera.lookAt(camera.position.x * 0.5, 0, 0);

    // raios elétricos
    if (arcosLigados && relogio - ultimoArco > (E.reduzido ? 999 : 0.06)) {
      ultimoArco = relogio;
      const a = arcos[(Math.random() * arcos.length) | 0];
      let alvo = null;
      if (pesoLados > 0.5 && Math.random() < 0.5) { contas[E.passo].getWorldPosition(alvoArco); solGrupo.worldToLocal(alvoArco); alvo = alvoArco; }
      refazerArco(a, alvo); a.vida = 0; a.dur = 0.08 + Math.random() * 0.16;
    }
    for (const a of arcos) {
      a.vida += dt;
      const f = clamp(1 - a.vida / a.dur) * acende;
      const tremor = 0.6 + Math.random() * 0.4;
      a.nucleo.material.opacity = f * tremor; a.brilho.material.opacity = f * 0.45 * tremor;
      const c = pal > 0.5 ? 0xbff0ff : 0x6fd8ff; a.brilho.material.color.setHex(c);
      a.nucleo.visible = a.brilho.visible = arcosLigados && f > 0.01;
    }

    // capa atrás do título do herói
    const cxT = rTit.left + rTit.width * 0.45, cyT = rTit.top + rTit.height * 0.36;
    telaMundo(cxT, cyT, -2.5, capa.position);
    const wC = pxMundo(rTit.width * (celular ? 1.35 : 1.5), -2.5), hC = pxMundo(rTit.height * 1.55, -2.5);
    capa.scale.set(wC, hC, wC * 0.5);
    capa.rotation.z = -0.04; capa.rotation.y = m.x * 0.08;
    uCapa.uOp.value = clamp(pesoHeroi * 1.3) * suave(clamp(intro * 1.6 - 0.4)) * (1 - entraLados);
    capa.visible = uCapa.uOp.value > 0.01;
    if (!capaParada) uCapa.uTime.value = relogio;
    halo.visible = haloLigado;

    // brasas pelo palco inteiro
    const hV = alturaEm(0); uBrasa.uCaixa.value.set(hV * (W() / h) * 0.62, hV * 1.15, 3);
    uBrasa.uTime.value = relogio; uBrasa.uOp.value = forja * clamp(intro * 2);
    telaMundo(E.mouse.px, E.mouse.py, 0, vTmp); uBrasa.uMouse.value.set(vTmp.x, vTmp.y);

    // explosão
    if (E.explodir) { E.explodir = false; ultimaExp = relogio; }
    uExp.uT.value = tExp; uExp.uEsc.value = solGrupo.scale.x;
    explosao.visible = onda.visible = tExp < 4 && pesoFinal > 0.2;
    explosao.position.copy(vSol); onda.position.copy(vSol);
    onda.scale.setScalar(solGrupo.scale.x * 14); onda.quaternion.copy(camera.quaternion);

    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, W(), h);
    renderer.render(cena, camera);
    return true;
  }

  function vistaRecorte(el, desenhar) {
    const r = el.getBoundingClientRect();
    if (!naTela(r)) return false;
    const h = H();
    const x = r.left, y = h - r.bottom;
    renderer.setScissorTest(true);
    renderer.setScissor(x, y, r.width, r.height);
    renderer.setViewport(x, y, r.width, r.height);
    renderer.clearDepth();
    desenhar(r);
    return true;
  }

  function vistaSino(dt) {
    const r = E.els.sinoPalco.getBoundingClientRect();
    if (!sino.pronto) return false;
    return vistaRecorte(E.els.sinoPalco, (rr) => {
      const cam = sino.camera; cam.aspect = rr.width / rr.height;
      const dist = (sino.altura * 0.5 * 1.95) / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) / Math.min(1, cam.aspect);
      cam.position.set(sino.largura * 0.18, sino.altura * 0.04, dist); cam.lookAt(sino.largura * 0.18, -sino.altura * 0.02, 0); cam.updateProjectionMatrix();
      if (!E.reduzido) sino.mixer.update(dt);
      const tt = relogio - sino.toque;
      const tremor = tt < 2.6 && tt > 1.2 ? Math.exp(-(tt - 1.25) * 3) * Math.sin(tt * 48) * 0.05 : 0;
      sino.embrulho.rotation.y = Math.sin(relogio * 0.6) * 0.22 + m.x * 0.35;
      sino.embrulho.rotation.x = m.y * 0.12;
      sino.embrulho.rotation.z = Math.sin(relogio * 1.1) * 0.03 + tremor;
      sino.embrulho.position.y = Math.sin(relogio * 1.4) * 0.05;
      if (sino.fx) {
        const s = sino.fx.scale.x;
        if (!sino.impacto && s > 0.3) { sino.impacto = true; E.aoImpacto?.(); }
      }
      renderer.render(sino.cena, cam);
    });
  }

  function vistaMapa(dt) {
    return vistaRecorte(E.els.mapaPalco, (rr) => {
      const cam = mapa.camera; cam.aspect = rr.width / rr.height;
      const larg = 9.6, alt = 6.2;
      const dist = Math.max(alt / 2 / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), larg / 2 / (Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect)) * 1.0;
      const inc = 0.62;
      cam.position.set(m.x * 0.8, -Math.sin(inc) * dist - 0.4, Math.cos(inc) * dist); cam.up.set(0, 0, 1); cam.lookAt(0, -0.3, 0); cam.updateProjectionMatrix();
      mapaGrupo.rotation.z = m.x * 0.05 + Math.sin(relogio * 0.2) * 0.03;
      const rev = E.mapaRevela;
      uMapa.uRev.value = rev; uMapa.uTime.value = relogio;
      contorno.material.opacity = 0.55 * clamp(rev * 1.2 - 0.2);
      if (E.mapaFoco !== mapaFocoIdx) { mapaFocoIdx = E.mapaFoco; mapaFocoT = 0; uMapa.uFoco.value.copy(cidades[mapaFocoIdx]); }
      mapaFocoT += dt; uMapa.uFocoT.value = mapaFocoT;
      const fc = cidades[mapaFocoIdx];
      const hF = 0.3 + 1.1 * (1 - Math.exp(-mapaFocoT * 3));
      feixe.scale.set(1, hF, 1); feixe.position.set(fc.x, fc.y, hF / 2); feixe.material.opacity = 0.85 * clamp(rev * 2 - 1);
      renderer.render(mapa.cena, cam);
    });
  }

  function quadroLaco() {
    const agora = performance.now();
    let dt = Math.min(0.05, (agora - ultimo) / 1000); ultimo = agora;
    if (E.reduzido) dt = 0;
    relogio += dt;
    m.x += (E.mouse.x - m.x) * 0.06; m.y += (E.mouse.y - m.y) * 0.06;
    // movimento reduzido: só redesenha quando algo muda (rolagem, tamanho, lado, passo, sino carregado)
    if (E.reduzido) {
      const chave = [scrollY, W(), H(), E.lado, E.passo, E.mapaFoco, sino.pronto, E.intro].join('|');
      if (chave === ultimaChave) return;
      ultimaChave = chave;
    }
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, W(), H());
    renderer.clear(true, true, true);
    let desenhou = false;
    if (vis.forja) desenhou = vistaForja(dt) || desenhou;
    if (vis.sino) desenhou = vistaSino(dt) || desenhou;
    if (vis.mapa) desenhou = vistaMapa(dt) || desenhou;
    if (desenhou) gov.quadro(agora); else gov.pausar();
  }

  // governador: primeiro baixa a resolução; depois corta efeitos por nível
  //   1 = metade das partículas (brasas, explosão, mapa)
  //   2 = sem raios elétricos e sem o halo grande do sol
  //   3 = plasma do sol simplificado e capa parada
  const gov = criarGovernador(renderer, {
    niveis: 3,
    aoMudarDpr: (v) => { uBrasa.uPx.value = v; },
    aoMudarNivel: (n) => {
      const f = n >= 1 ? 0.5 : 1;
      gBrasa.setDrawRange(0, Math.floor(N_BRASAS * f)); gExp.setDrawRange(0, Math.floor(N_EXP * f)); gMapa.setDrawRange(0, Math.floor(nM * f));
      arcosLigados = n < 2; haloLigado = n < 2;
      uSol.uBarato.value = n >= 3 ? 1 : 0; capaParada = n >= 3;
    },
  });

  // só roda o laço quando alguma vista está na tela e a aba está visível
  const vis = { forja: false, sino: false, mapa: false };
  let rodando = false;
  function ligar() {
    const algum = vis.forja || vis.mapa || (vis.sino && sino.pronto);
    if (algum && !rodando) { rodando = true; ultimo = performance.now(); ultimaChave = ''; gsap.ticker.add(quadroLaco, false, true); }
    else if (!algum && rodando) {
      rodando = false; gsap.ticker.remove(quadroLaco); gov.pausar();
      renderer.setScissorTest(false); renderer.setViewport(0, 0, W(), H()); renderer.clear(true, true, true);
    }
  }
  const gsap = window.gsap;
  const forjaEls = [E.els.heroi, E.els.lados, E.els.final], forjaVis = [false, false, false];
  forjaEls.forEach((el, i) => quandoVisivel(el, (v) => { forjaVis[i] = v; vis.forja = forjaVis.some(Boolean); ligar(); }, '80px'));
  quandoVisivel(E.els.sinoPalco, (v) => { vis.sino = v; ligar(); }, '40px');
  quandoVisivel(E.els.mapaPalco, (v) => { vis.mapa = v; ligar(); }, '40px');
  // o sino (GLB embutido) só é lido quando a seção se aproxima
  new IntersectionObserver((ents, obs) => { if (ents.some((e) => e.isIntersecting)) { obs.disconnect(); carregarSino(); } }, { rootMargin: '150% 0px' }).observe(E.els.sinoPalco);

  // movimento reduzido: um tempo fixo e bonito, sem animação contínua
  if (E.reduzido) relogio = 3.7;
  // compila os programas e desenha um quadro antes de mostrar o herói
  renderer.compile(cena, camera);
  mapa.camera.aspect = 1.45; renderer.compile(mapa.cena, mapa.camera);
  vis.forja = true; quadroLaco(); vis.forja = forjaVis.some(Boolean) || scrollY < innerHeight;
  ligar();
  return { renderer };
}
