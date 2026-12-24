import * as THREE from 'three';
import { montarDragao } from '/Games/ilhas-dos-dragoes/cena/dragao-pele.js';
const q = new URLSearchParams(location.search);
const W = innerWidth, H = innerHeight, DIV = +(q.get('div') ?? 2), PASSOS = +(q.get('passos') ?? 72), VISTA = q.get('vista') ?? 'voo';
const r = new THREE.WebGLRenderer({ antialias: false }); r.setPixelRatio(1); r.setSize(W, H); document.body.append(r.domElement);
r.toneMapping = THREE.ACESFilmicToneMapping;
const sol = new THREE.Vector3(.62, .2, -.78).normalize();

// ---- a grade de nuvem: o que a "areia" foi para a escavadeira. R = densidade, G = luz do sol que chega.
const NX = 160, NY = 40, NZ = 160, T = new THREE.Vector3(2880, 720, 2880), O = new THREE.Vector3(-1440, 90, -1440);
const cel = T.x / NX;
const dens = new Float32Array(NX * NY * NZ), dados = new Uint8Array(NX * NY * NZ * 2);
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const s = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, sat = v => Math.min(1, Math.max(0, v));
const ruido = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), a = s(x - X), b = s(y - Y), c = s(z - Z); let v = []; for (let i = 0; i < 8; i++) v.push(h3(X + (i & 1), Y + (i >> 1 & 1), Z + (i >> 2))); return mix(mix(mix(v[0], v[1], a), mix(v[2], v[3], a), b), mix(mix(v[4], v[5], a), mix(v[6], v[7], a), b), c); };
let t0 = performance.now();
// torres: cada nuvem é um punhado de bolas, como cumulus de verdade; um corredor fica livre no meio (o cânion).
const bolas = [];
for (let n = 0; n < 60; n++) {
  const x = (h3(n, 1, 7) - .5) * 2500, z = (h3(n, 2, 7) - .5) * 2500, corredor = Math.sin(z / 420) * 130 + 40;
  if (Math.abs(x - corredor) < 210) continue;
  const alto = 200 + h3(n, 3, 7) * 430, larg = 100 + h3(n, 4, 7) * 120;
  for (let i = 0; i < 26; i++) { const f = i / 26, a = h3(n, i, 11) * 6.28, d = larg * 1.3 * (1 - f * .75) * h3(n, i, 12); bolas.push([x + Math.cos(a) * d, 150 + f * alto, z + Math.sin(a) * d, larg * (.75 - f * .32) * (.7 + h3(n, i, 13) * .5)]); }
}
const por = (x, y, z, R, forca) => { // junta (forca > 0) ou fura (forca < 0)
  const i0 = Math.max(0, Math.floor((x - R - O.x) / cel)), i1 = Math.min(NX - 1, Math.ceil((x + R - O.x) / cel)), j0 = Math.max(0, Math.floor((y - R - O.y) / cel)), j1 = Math.min(NY - 1, Math.ceil((y + R - O.y) / cel)), k0 = Math.max(0, Math.floor((z - R - O.z) / cel)), k1 = Math.min(NZ - 1, Math.ceil((z + R - O.z) / cel));
  for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const d = Math.hypot(O.x + (i + .5) * cel - x, O.y + (j + .5) * cel - y, O.z + (k + .5) * cel - z) / R; if (d >= 1) continue;
    const id = i + NX * (j + NY * k); dens[id] = forca > 0 ? Math.max(dens[id], sat((1 - d) * 2.1) * forca) : dens[id] * s(sat(d * 1.9 - .9)); }
};
for (const b of bolas) por(...b, 1);
if (q.has('furo')) { t0 = performance.now(); for (let i = 0; i <= 60; i++) { const f = i / 60; por(-250 - 330 * f + 70 * Math.sin(f * 5), 330 + 40 * Math.sin(f * 4), 350 - 900 * f, 62, -1); } console.log('furar túnel de 900 m (ms)', (performance.now() - t0).toFixed(1)); }
function acender() { // luz do sol por camada, de cima para baixo na direção do sol
  const t = performance.now(), luz = new Float32Array(dens.length).fill(1), passo = 1.6;
  for (let k = 0; k < NZ; k++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    let x = i, y = j, z = k, soma = 0; for (let n = 0; n < 14; n++) { x += sol.x * passo; y += sol.y * passo; z += sol.z * passo; const a = x | 0, b = y | 0, c = z | 0; if (a < 0 || b < 0 || c < 0 || a >= NX || b >= NY || c >= NZ) break; soma += dens[a + NX * (b + NY * c)]; }
    luz[i + NX * (j + NY * k)] = Math.exp(-soma * .34); }
  for (let n = 0; n < dens.length; n++) { dados[n * 2] = dens[n] * 255; dados[n * 2 + 1] = luz[n] * 255; }
  console.log('acender a grade toda (ms)', (performance.now() - t).toFixed(0));
}
acender();
const t3 = (d, x, y, z, f, rep) => { const t = new THREE.Data3DTexture(d, x, y, z); t.format = f; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
const grade = t3(dados, NX, NY, NZ, THREE.RGFormat, false);
// ruído de couve-flor (Worley, 3 oitavas), 64³
const N = 64, wd = new Uint8Array(N ** 3);
const worley = (x, y, z, f) => { x *= f; y *= f; z *= f; const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let m = 9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const i = X + a, j = Y + b, k = Z + c, u = ((i % f) + f) % f, v = ((j % f) + f) % f, w = ((k % f) + f) % f; m = Math.min(m, (i + h3(u, v, w + f * 99) - x) ** 2 + (j + h3(u + 57, v, w + f * 99) - y) ** 2 + (k + h3(u, v + 57, w + f * 99) - z) ** 2); } return 1 - Math.min(1, Math.sqrt(m)); };
for (let k = 0, n = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) wd[n++] = 255 * (worley(i / N, j / N, k / N, 4) * .6 + worley(i / N, j / N, k / N, 8) * .27 + worley(i / N, j / N, k / N, 16) * .13);
const couve = t3(wd, N, N, N, THREE.RedFormat, true);

// ---- mundo sólido
const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(52, W / H, 1, 9000);
cena.add(new THREE.HemisphereLight(0x9fb6d8, 0x6a5a50, 1.6)); const l = new THREE.DirectionalLight(0xffc48a, 4.2); l.position.copy(sol); cena.add(l);
const g = new THREE.PlaneGeometry(1500, 1500, 260, 260).rotateX(-Math.PI / 2), p = g.attributes.position, cores = [];
for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); let h = 0, a = 1; for (let o = 0, f = .006; o < 6; o++, f *= 2.05, a *= .5) h += a * (1 - Math.abs(ruido(x * f + 9, o, z * f + 3) * 2 - 1)); const ilha = Math.max(1 - Math.hypot(x - 120, z) / 330, .75 - Math.hypot(x + 330, (z + 260)) / 260, .6 - Math.hypot(x - 420, z + 330) / 250); h = h * 130 * sat(ilha * 1.5) - 34; p.setY(i, h); }
g.computeVertexNormals();
for (let i = 0; i < p.count; i++) { const ny = g.attributes.normal.getY(i), v = ruido(p.getX(i) * .05, 3, p.getZ(i) * .05); const c = new THREE.Color(0x4b443c).lerp(new THREE.Color(0x55682c), sat((ny - .68) * 5) * (.6 + v * .4)); cores.push(c.r, c.g, c.b); }
g.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3));
const terra = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); terra.position.set(330, 0, -620); cena.add(terra);
const d = montarDragao({ especie: 'elis', idade: 1, cores: { corpo: 0x2b3a5e, asas: 0xb4562c, barriga: 0x8a7a68, chifres: 0x5a4a3a } }); const dragao = d.grupo ?? d.objeto ?? d; 
if (dragao.isObject3D) { dragao.scale.multiplyScalar(4.4); cena.add(dragao); }
const vistas = { voo: [[60, 330, 700], [60, 335, 0]], tunel: [[-255, 335, 480], [-330, 320, 100]], fora: [[330, 420, 620], [-420, 330, -100]], baixo: [[120, 120, 420], [330, 150, -620]] };
const [olho, mira] = vistas[VISTA]; cam.position.set(...olho); cam.lookAt(...mira); cam.updateMatrixWorld();
if (dragao.isObject3D) { dragao.position.copy(cam.position).add(new THREE.Vector3(-7, -6, -44).applyQuaternion(cam.quaternion)); dragao.rotation.y = Math.PI + .35; }

const alvo = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) });
const nuv = new THREE.WebGLRenderTarget(Math.ceil(W / DIV), Math.ceil(H / DIV), { type: THREE.HalfFloatType, depthBuffer: false });
const u = { uCor: { value: alvo.texture }, uZ: { value: alvo.depthTexture }, uNuv: { value: nuv.texture }, uG: { value: grade }, uC: { value: couve }, uO: { value: O }, uT: { value: T }, uSol: { value: sol }, uOlho: { value: cam.position }, uInv: { value: new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert() }, uPx: { value: new THREE.Vector2(DIV / W, DIV / H) }, uQ: { value: 0 } };
const COMUM = `precision highp float; precision highp sampler3D; varying vec2 vUv; uniform sampler2D uCor,uZ,uNuv; uniform sampler3D uG,uC; uniform vec3 uO,uT,uSol,uOlho; uniform mat4 uInv; uniform vec2 uPx; uniform float uQ;
vec3 mundo(vec2 v,float z){vec4 a=uInv*vec4(v*2.-1.,z*2.-1.,1.);return a.xyz/a.w;}
vec3 ceu(vec3 d){float h=max(d.y,0.);float s=max(dot(d,uSol),0.);vec3 c=mix(vec3(1.0,.62,.34),vec3(.16,.31,.55),smoothstep(-.02,.42,h));c=mix(c,vec3(.42,.42,.5),(1.-s)*.45*exp(-h*4.));c+=vec3(1.,.55,.2)*pow(s,6.)*.5+vec3(1.,.75,.42)*pow(s,60.)*1.5+vec3(9.,6.,3.)*pow(s,2600.);return c;}
vec2 dens(vec3 p){vec3 q=(p-uO)/uT;vec2 g=texture(uG,q).rg;if(g.r<.02)return vec2(0.,g.g);float n=texture(uC,p/260.).r*.68+texture(uC,p/74.+.3).r*.32;float d=clamp((g.r-(1.-n)*.95)/.32,0.,1.);d*=smoothstep(0.,.1,q.y);return vec2(d,g.g);}`;
const mat = f => new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: COMUM + f, depthTest: false, depthWrite: false });
const mNuv = mat(`float hg(float c,float g){return (1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.0796;}
void main(){vec3 fim=mundo(vUv,texture(uZ,vUv).r);vec3 d=fim-uOlho;float L=length(d);d/=L;if(texture(uZ,vUv).r>.99999)L=1e5;if(d.y<0.)L=min(L,-uOlho.y/d.y);
 vec3 a=(uO-uOlho)/d,b=(uO+uT-uOlho)/d,mi=min(a,b),ma=max(a,b);float t0=max(max(mi.x,mi.y),max(mi.z,0.)),t1=min(min(ma.x,ma.y),min(ma.z,L));
 if(t1<=t0){gl_FragColor=vec4(0.,0.,0.,1.);return;}
 float ang=dot(d,uSol),fase=mix(hg(ang,.72),hg(ang,-.18),.55)*12.566;float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 float T=1.,t=t0,dm=0.,pm=0.;vec3 S=vec3(0.);float base=max(9.,(t1-t0)/${PASSOS}.*.55);t+=base*jit;
 for(int i=0;i<${PASSOS};i++){if(t>t1||T<.02)break;vec3 p=uOlho+d*t;float passo=base*(1.+t/900.);vec2 g=texture(uG,(p-uO)/uT).rg;if(g.r<.02){t+=passo*1.7;continue;}
  vec2 e=dens(p);if(e.x>.01){float som=dens(p+uSol*16.).x*16.+dens(p+uSol*44.).x*30.;float sl=exp(-som*.028)*e.y;sl=max(sl,.28*exp(-som*.007)*sqrt(e.y));float h=clamp((p.y-uO.y)/500.,0.,1.);
   vec3 amb=mix(vec3(.23,.21,.25),vec3(.42,.5,.66),h)*(.55+.45*(1.-e.x));vec3 c=vec3(1.,.66,.38)*2.7*sl*(.45+fase*.6)+amb*.75;float k=exp(-e.x*passo*.034);S+=T*c*(1.-k);dm+=T*(1.-k)*t;pm+=T*(1.-k);T*=k;}t+=passo;}
 float ar=1.-exp(-(pm>0.?dm/pm:0.)/2600.);S=mix(S,ceu(normalize(vec3(d.x,.04,d.z)))*(1.-T),ar);gl_FragColor=vec4(S,T);}`);
const mFim = mat(`float nn(vec2 p){return texture(uC,vec3(p,.37)).r;}
void main(){float z=texture(uZ,vUv).r;vec3 f=mundo(vUv,z),d=f-uOlho;float L=length(d);d/=L;vec3 c;if(z>.99999)L=1e5;float m=d.y<0.?-uOlho.y/d.y:1e6;
 if(m<L){vec3 p=uOlho+d*m;float s=1./(1.+m/500.);vec3 n=normalize(vec3((nn(p.xz/90.)-nn(p.xz/90.+.02))*3.*s+(nn(p.xz/23.)-nn(p.xz/23.+.03))*1.6*s,1.,(nn(p.zx/80.)-nn(p.zx/80.+.02))*3.*s+(nn(p.zx/21.)-nn(p.zx/21.+.03))*1.6*s));vec3 r=reflect(d,n);r.y=abs(r.y);float fr=.03+.97*pow(1.-max(dot(-d,n),0.),5.);
  float som=1.;for(int i=0;i<5;i++){vec3 q=p+uSol*(500.+float(i)*320.);som*=1.-.45*texture(uG,(q-uO)/uT).r;}
  c=mix(vec3(.012,.055,.075)*(0.6+som),ceu(r)*.85*mix(.55,1.,som),fr)+vec3(1.,.6,.3)*pow(max(dot(r,uSol),0.),140.)*2.5*som;c=mix(c,ceu(normalize(vec3(d.x,.02,d.z))),1.-exp(-m/3200.));}
 else if(z>.99999)c=ceu(d);else c=mix(texture(uCor,vUv).rgb,ceu(normalize(vec3(d.x,.03,d.z))),1.-exp(-L/3000.));
 vec4 n=vec4(0.);float w=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){float k=(i==0?2.:1.)*(j==0?2.:1.);n+=texture(uNuv,vUv+vec2(i,j)*uPx*.8)*k;w+=k;}n/=w;
 c=c*n.a+n.rgb;vec2 v=vUv-.5;c*=1.-dot(v,v)*.5;gl_FragColor=vec4(c*.82,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`); mFim.toneMapped = true;
const tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))); tri.frustumCulled = false; const c2 = new THREE.Scene(); c2.add(tri); const oc = new THREE.OrthographicCamera();
const px = new Uint8Array(4), gl = r.getContext();
const quadro = () => { r.setRenderTarget(alvo); r.render(cena, cam); tri.material = mNuv; r.setRenderTarget(nuv); r.render(c2, oc); tri.material = mFim; r.setRenderTarget(null); r.render(c2, oc); };
quadro();
window.medir = () => { const v = []; for (let i = 0; i < 50; i++) { const t = performance.now(); quadro(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); v.push(performance.now() - t); } return v.sort((a, b) => a - b)[25].toFixed(1); };
window.enviar = () => { const v = []; for (let i = 0; i < 20; i++) { grade.needsUpdate = true; const t = performance.now(); quadro(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); v.push(performance.now() - t); } return v.sort((a, b) => a - b)[10].toFixed(1); };
quadro(); window.pronto = true;
