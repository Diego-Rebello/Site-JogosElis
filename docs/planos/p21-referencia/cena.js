// cena.js — monta o vale e as vistas da referência P21. Só referência: o jogo tem a sua cena (Etapa 0B).
import * as THREE from 'three';
import * as P from '../../../Games/ilhas-dos-dragoes/cena/pecas.js';
import { criarSorteio, ruido } from '../../../Games/ilhas-dos-dragoes/mundo.js';
import * as V from './vale.js';
import { criarDino, posar, DINOS } from './dinos.js';
import { geoCicadea, geoSamambaiacu, geoTufo, materialDePlanta } from './plantas.js';

const url = new URLSearchParams(location.search);
export const vista = url.get('vista') || 'jogo';
const canvas = document.getElementById('mundo');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const cena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 700);
const CEU = { alto: 0x3f8fe0, baixo: 0xcfeeff };
cena.background = new THREE.Color(CEU.baixo);
cena.fog = new THREE.Fog(CEU.baixo, 95, 330);

const domo = new THREE.Mesh(new THREE.SphereGeometry(500, 24, 14), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { a: { value: new THREE.Color(CEU.alto) }, b: { value: new THREE.Color(CEU.baixo) } },
  vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 a; uniform vec3 b; varying float h; void main(){ gl_FragColor = vec4(mix(b, a, smoothstep(0.02, 0.55, h)), 1.0); \n#include <colorspace_fragment>\n }',
}));
domo.renderOrder = -1;
cena.add(domo);
cena.add(new THREE.HemisphereLight(0xdff2ff, 0x7a9a55, 1.5));
const sol = new THREE.DirectionalLight(0xfff0cf, 3.0);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.05;
cena.add(sol, sol.target);
function apontarSol(x, z, meio = 30) {
  sol.target.position.set(x, V.alturaDoChao(x, z), z);
  sol.position.set(x - 34, 62, z + 26);
  Object.assign(sol.shadow.camera, { left: -meio, right: meio, top: meio, bottom: -meio, near: 5, far: 170 });
  sol.shadow.camera.updateProjectionMatrix();
}

// ---- chão: 4 setores
const matChao = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
for (const [sx, sz] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) {
  const N = 72; const T = V.MEIO_LADO; const passo = T / N;
  const [pos, cor, tri] = [[], [], []];
  const c = new THREE.Color(); const um = new THREE.Color();
  for (let i = 0; i <= N; i += 1) for (let j = 0; j <= N; j += 1) {
    const x = sx * T + j * passo; const z = sz * T + i * passo; const y = V.alturaDoChao(x, z);
    pos.push(x, y, z);
    // média de 5 pontos: a divisa entre duas cores fica macia, sem quadradinhos
    c.setRGB(0, 0, 0);
    for (const [ox, oz] of [[0, 0], [1.6, 0.5], [-0.5, 1.6], [-1.6, -0.5], [0.5, -1.6]]) { const h = V.alturaDoChao(x + ox, z + oz); c.add(um.set(V.corDoChao(x + ox, h, z + oz, V.inclinacao(x + ox, z + oz), ruido((x + ox) / 15, (z + oz) / 15, 5)))); }
    c.multiplyScalar(0.2 * (0.97 + 0.05 * ruido(x / 3, z / 3, 9)));
    cor.push(c.r, c.g, c.b);
    if (i && j) { const v = i * (N + 1) + j; const w = v - N - 1; tri.push(w - 1, v - 1, w, w, v - 1, v); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
  g.setIndex(tri); g.computeVertexNormals();
  const m = new THREE.Mesh(g, matChao); m.receiveShadow = true; cena.add(m);
}
const lago = V.REGIAO_POR_ID.lago;
const agua = new THREE.Mesh(new THREE.CircleGeometry(34, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x46b9d6, roughness: 0.12, transparent: true, opacity: 0.82 }));
agua.position.set(lago.x + 2, V.NIVEL_DA_AGUA, lago.z); cena.add(agua);

// ---- plantas e pedras
const itens = V.espalhar();
const noChao = (o, y = 0) => new THREE.Matrix4().compose(new THREE.Vector3(o.x, V.alturaDoChao(o.x, o.z) + y, o.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, o.giro ?? 0, 0)), new THREE.Vector3(1, 1, 1).multiplyScalar(o.escala ?? 1));
function plantar(geo, mat, lista, sombra = true) {
  const m = new THREE.InstancedMesh(geo, mat, lista.length);
  lista.forEach((o, i) => m.setMatrixAt(i, noChao(o, -0.06)));
  m.castShadow = sombra; m.receiveShadow = true; m.computeBoundingSphere(); cena.add(m);
}
const de = tipo => itens.filter(i => i.tipo === tipo);
const matPlanta = materialDePlanta();
plantar(geoSamambaiacu(), matPlanta, de('samambaiacu'));
plantar(geoCicadea(), matPlanta, de('cicadea'));
cena.add(P.instanciar(P.araucaria(), de('araucaria').map(o => noChao(o, -0.3))));
cena.add(P.instanciar(P.rocha(0xa89c8e), de('pedra').map(o => noChao(o))));
{ const s = criarSorteio(7919); const t = [];
  while (t.length < 5200) { const x = (s() - 0.5) * 210; const z = (s() - 0.5) * 210; const y = V.alturaDoChao(x, z); const giro = s() * 6.28; const escala = 0.8 + s() * 0.8;
    const r = V.regiaoDe(x, z); if (Math.hypot(x, z) > V.RAIO_DO_VALE || y < 1.1 || V.trilhaPerto(x, z) < 2.4 || (r.regiao.id === 'ossos' && r.d < 1.1) || Math.hypot(x, z + 72) < 33) continue; t.push({ x, z, giro, escala }); }
  plantar(geoTufo(), matPlanta, t, false); }
for (let i = 0; i < 9; i += 1) { const n = P.nuvem(i); const a = i * 0.72; n.position.set(Math.sin(a) * 190, 74 + (i % 3) * 12, -Math.cos(a) * 190); n.scale.setScalar(1.3); cena.add(n); }
// fumacinha em bolas do vulcão: o farol do vale
const fumaca = new THREE.Group();
for (let i = 0; i < 5; i += 1) { const b = new THREE.Mesh(new THREE.SphereGeometry(1.6 + i * 0.75, 12, 9), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.15 })); b.position.set(i * 1.4, i * 3.4, 0); fumaca.add(b); }
fumaca.position.set(0, 27, -72); cena.add(fumaca);
const lava = new THREE.Mesh(new THREE.CircleGeometry(5.4, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff7a2a })); lava.position.set(0, V.alturaDoChao(0, -72) + 1.4, -72); cena.add(lava);
// ninho
const ninho = P.juntar(P.ninho({ comOvo: false })); ninho.position.set(V.NINHO.x, 2.35, V.NINHO.z); cena.add(ninho);

export function colocar(obj, x, z, giro = 0, y = 0) { obj.position.set(x, V.alturaDoChao(x, z) + y, z); obj.rotation.y = giro; cena.add(obj); return obj; }

// ---- estrelas
const estrelas = [];
function porEstrelas(filtro = () => true) {
  for (const e of V.ESTRELAS.filter(filtro)) {
    const s = P.estrelaDoCeu(); s.scale.setScalar(0.52);
    s.position.set(e.x, V.alturaDaEstrela(e), e.z); s.rotation.y = 0.35; cena.add(s); estrelas.push({ ...e, obj: s });
  }
}

// ---- esqueleto gigante (marco do Deserto dos Ossos e quebra-cabeça da missão 9)
function esqueleto() {
  const g = new THREE.Group(); const m = P.mat(0xfff3dc, { roughness: 0.7 });
  const osso = (a, b, r) => { const [A, B] = [new THREE.Vector3(...a), new THREE.Vector3(...b)]; const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, A.distanceTo(B), 4, 8), m); o.position.copy(A).lerp(B, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); o.castShadow = true; g.add(o); };
  const esp = t => [0, 3.4 + Math.sin(t * Math.PI) * 1.4 - (t < 0.3 ? (0.3 - t) * 8 : 0) + (t > 0.8 ? (t - 0.8) * 9 : 0), -7 + t * 13];
  for (let i = 0; i < 15; i += 1) { const t = i / 14; const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34 + Math.sin(t * Math.PI) * 0.16, 0), m); b.position.set(...esp(t)); b.castShadow = true; g.add(b); }
  for (let i = 0; i < 6; i += 1) { const t = 0.36 + i * 0.075; const [, y, z] = esp(t); const R = 1.7 - Math.abs(i - 2.5) * 0.22;
    for (const l of [1, -1]) { const c = new THREE.CatmullRomCurve3([[0, y, z], [l * R, y - 0.7, z], [l * R * 1.02, y - 2, z + 0.1], [l * R * 0.45, y - 3, z + 0.25]].map(p => new THREE.Vector3(...p))); const o = new THREE.Mesh(new THREE.TubeGeometry(c, 14, 0.14, 7), m); o.castShadow = true; g.add(o); } }
  for (const l of [1, -1]) { osso([l * 0.9, 3.9, -1.6], [l * 1.25, 2, -1.1], 0.24); osso([l * 1.25, 2, -1.1], [l * 1.15, 0.2, -1.5], 0.19); osso([l * 0.9, 4, 3], [l * 1.2, 2, 3.4], 0.2); osso([l * 1.2, 2, 3.4], [l * 1.1, 0.2, 3.1], 0.16); }
  const cr = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), m); cr.scale.set(0.95, 0.85, 1.1); cr.position.set(0, 6, 6.9); cr.castShadow = true; g.add(cr);
  const fo = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.1, 5, 10), m); fo.rotation.x = Math.PI / 2 + 0.12; fo.position.set(0, 5.6, 8); fo.castShadow = true; g.add(fo);
  const esc = P.mat(0x5b4636); for (const l of [1, -1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 10), esc); o.position.set(l * 0.62, 6.2, 7.55); g.add(o); }
  return P.juntar(g);
}
colocar(esqueleto(), 54, 74, -2.3);

// ---- pegadas douradas: a parte sem voz da ajuda
export function pegadas(pontos) {
  const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  const f = new THREE.Shape(); f.moveTo(0, -0.34); f.quadraticCurveTo(0.24, -0.3, 0.2, 0); f.lineTo(0.42, 0.34); f.lineTo(0.16, 0.2); f.lineTo(0, 0.56); f.lineTo(-0.16, 0.2); f.lineTo(-0.42, 0.34); f.lineTo(-0.2, 0); f.quadraticCurveTo(-0.24, -0.3, 0, -0.34);
  const geo = new THREE.ShapeGeometry(f, 8).rotateX(-Math.PI / 2);
  const curva = new THREE.CatmullRomCurve3(pontos.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const n = Math.floor(curva.getLength() / 1.9);
  for (let i = 1; i <= n; i += 1) { const p = curva.getPointAt(i / n); const t = curva.getTangentAt(i / n); const l = i % 2 ? 0.5 : -0.5; const x = p.x + t.z * l; const z = p.z - t.x * l; const o = new THREE.Mesh(geo, m); o.position.set(x, V.alturaDoChao(x, z) + 0.14, z); o.rotation.y = Math.atan2(-t.x, -t.z); o.scale.setScalar(1.75); g.add(o); }
  cena.add(g); return g;
}
export function facho(x, z) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.5, 30, 20, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying float h; void main(){ h = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: 'varying float h; void main(){ gl_FragColor = vec4(1.0,0.86,0.35,(1.0-h)*0.26); }' }));
  colocar(m, x, z, 0, 15); return m;
}

function olhar(de, para, fov = 52) { camera.fov = fov; camera.position.set(...de); camera.lookAt(...para); }
/** Câmera de trás do jogo: `rumo` em graus (0 = norte), distância e altura por espécie. */
export const CAMERA_DE_TRAS = Object.freeze({ rex: { dist: 8.6, alt: 4.3, mira: 1.9 }, tri: { dist: 8.2, alt: 4.2, mira: 1.6 }, braq: { dist: 13.5, alt: 7.4, mira: 3.6 }, ptero: { dist: 8.4, alt: 3.6, mira: 1.4 } });
function atras(especie, x, z, rumo, yExtra = 0) {
  const c = CAMERA_DE_TRAS[especie]; const r = (rumo * Math.PI) / 180; const [fx, fz] = [Math.sin(r), -Math.cos(r)]; const y = V.alturaDoChao(x, z) + yExtra;
  const cx = x - fx * c.dist; const cz = z - fz * c.dist;
  olhar([cx, Math.max(y + c.alt, V.alturaDoChao(cx, cz) + 1.4), cz], [x + fx * 4.5, y + c.mira, z + fz * 4.5]); apontarSol(x, z);
}
const giroDoRumo = rumo => Math.PI - (rumo * Math.PI) / 180;
function dino(especie, x, z, rumo, pose = {}, opcoes = {}, y = 0) { const d = criarDino(especie, opcoes); posar(d, { t: 0.6, ...pose }); colocar(d.raiz, x, z, giroDoRumo(rumo), y); return d; }
function ovoNoChao(x, z, pinta = 0x4a92dd, y = 0) { const o = P.juntar(P.ovo(0xfff3dc, pinta, 0.8)); return colocar(o, x, z, 0.4, y); }

export const alvos = {}; // pontos 3D onde o HTML prende balões
const VISTAS = {
  jogo() { porEstrelas(e => e.como !== 'voo'); dino('rex', 1.5, 33, -4, { modo: 'andar', passo: 0.9 }); dino('tri', 6, 3, 200, {}); alvos.mae = [6, V.alturaDoChao(6, 3) + 3.6, 3]; ovoNoChao(-0.5, 6.4, 0x4a92dd, 0.55); ovoNoChao(22, 18); ovoNoChao(14, -14); atras('rex', 1.5, 33, -4); },
  dinos() { [['ptero', -4.4], ['rex', -1.4], ['tri', 1.7], ['braq', 5.6]].forEach(([e, x], i) => dino(e, x, 26 + (e === 'braq' ? -1.2 : 0), 168 + i * 9, { modo: e === 'rex' ? 'rugir' : 'parado', forca: 0.7 }));
    olhar([0.6, 5.0, 38.5], [0.6, 4.6, 25], 44); apontarSol(0, 26, 14); },
  filhotes() { const cores = [['tri', null, null], ['tri', 0xffb347, 0xd97b1f], ['rex', 0x6cc9c0, 0x2f8f8a], ['braq', null, null], ['rex', null, null]]; cores.forEach(([e, c, k], i) => dino(e, -2.6 + i * 1.35, 27, 165 + i * 8, { modo: 'andar', passo: i }, { bebe: true, cor: c, escuro: k }));
    olhar([0, 4.3, 32.6], [0, 2.9, 27], 40); apontarSol(0, 27, 9); },
  costas() { dino('rex', 0, 28, 0, { modo: 'andar', passo: 1.1, giro: 0.6 }); atras('rex', 0, 28, 0); camera.position.lerp(new THREE.Vector3(0, 4, 28), 0.35); },
  vale() { porEstrelas(); olhar([0, 150, 150], [0, -14, 6], 50); cena.fog.near = 400; cena.fog.far = 700; apontarSol(0, 0, 130); },
  ovos() { porEstrelas(e => e.regiao === 'clareira'); dino('rex', 5.2, 10.8, -18, { modo: 'parado' }); dino('tri', 7.2, 2.6, 215, {}); ovoNoChao(-0.9, 5.4, 0x4a92dd, 0.5); ovoNoChao(0.8, 6.6, 0x4a92dd, 0.5); const o = P.juntar(P.ovo(0xfff3dc, 0x4a92dd, 0.7)); colocar(o, 5.3, 10.9, 0.3, 3.0); alvos.mae = [7.2, V.alturaDoChao(7, 3) + 3.5, 2.6]; atras('rex', 5.2, 10.8, -18); },
  ajuda() { porEstrelas(e => e.como !== 'voo'); dino('rex', 4, 24, 55, { modo: 'parado' }); ovoNoChao(22, 18); pegadas([[5.5, 25], [10, 25.4], [16, 22.6], [21, 18.6]]); facho(22, 18); atras('rex', 4, 24, 84); },
  rugido() { porEstrelas(e => e.regiao === 'samambaias'); dino('rex', -74, -12.6, -30, { modo: 'rugir' }); atras('rex', -74, -12.6, -30); },
  lago() { porEstrelas(e => e.regiao === 'lago'); dino('braq', 58, 4, 62, { modo: 'andar', passo: 1 }); atras('braq', 58, 4, 62); },
  ossos() { porEstrelas(e => e.regiao === 'ossos'); dino('tri', 40.5, 60, 128, { modo: 'andar', passo: 0.8 }); atras('tri', 40.5, 60, 128); },
  pedras() { porEstrelas(e => e.regiao === 'pedras'); dino('tri', -36, 55, 218, { modo: 'cabecada' }); atras('tri', -36, 55, 218); },
  voo() { porEstrelas(e => e.regiao === 'vulcao'); dino('ptero', -21, -44, 26, { modo: 'voar', t: 0.62 }, {}, 16); atras('ptero', -21, -44, 26, 16); },
  escolha() { [['rex', -4.8], ['tri', -1.6], ['braq', 2.0], ['ptero', 5.4]].forEach(([e, x]) => { const d = dino(e, x, 27, 172, {}); if (e === 'braq') d.raiz.scale.setScalar(0.62); }); olhar([0.3, 4.6, 38], [0.3, 3.3, 26], 42); apontarSol(0, 27, 12); },
};
VISTAS[vista in VISTAS ? vista : 'jogo']();
estrelas.forEach(({ obj }) => { obj.rotation.y = Math.atan2(camera.position.x - obj.position.x, camera.position.z - obj.position.z) + 0.35; });

/** Retrato do dino para os botões (o mesmo truque de cena/retratos.js dos dragões). */
export function retrato(especie, lado = 160) {
  const c = new THREE.Scene(); c.add(new THREE.HemisphereLight(0xffffff, 0x9ab88a, 1.25)); const l = new THREE.DirectionalLight(0xfff4dd, 1.9); l.position.set(-2, 4, 5); c.add(l);
  const d = criarDino(especie); posar(d, { t: 0.4 }); c.add(d.raiz); d.raiz.rotation.y = 0.55; d.raiz.updateMatrixWorld(true);
  const p = d.ossos.cabeca.getWorldPosition(new THREE.Vector3()); const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
  const k = { rex: [4.6, 0.12], tri: [5.6, 0.1], braq: [3.8, 0.05], ptero: [4.4, 0.1] }[especie];
  p.x += 0.32; p.y += k[1]; p.z += 0.4; cam.position.set(p.x, p.y + 0.4, p.z + k[0]); cam.lookAt(p);
  const alvo = new THREE.WebGLRenderTarget(lado, lado, { samples: 4 });
  const fundo = renderer.getClearAlpha(); renderer.setClearAlpha(0); renderer.setRenderTarget(alvo); renderer.clear(); renderer.render(c, cam);
  const px = new Uint8Array(lado * lado * 4); renderer.readRenderTargetPixels(alvo, 0, 0, lado, lado, px); renderer.setRenderTarget(null); renderer.setClearAlpha(fundo); alvo.dispose();
  const cv = document.createElement('canvas'); cv.width = lado; cv.height = lado; const x2 = cv.getContext('2d'); const im = x2.createImageData(lado, lado);
  const srgb = v => { const u = v / 255; return Math.round(255 * (u <= 0.0031308 ? u * 12.92 : 1.055 * u ** (1 / 2.4) - 0.055)); };
  for (let y = 0; y < lado; y += 1) for (let x = 0; x < lado; x += 1) { const a = ((lado - 1 - y) * lado + x) * 4; const b = (y * lado + x) * 4; for (let i = 0; i < 3; i += 1) im.data[b + i] = srgb(px[a + i]); im.data[b + 3] = px[a + 3]; }
  x2.putImageData(im, 0, 0); return cv.toDataURL('image/png');
}
export function naTela([x, y, z]) { const v = new THREE.Vector3(x, y, z).project(camera); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight }; }
export function desenhar() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); renderer.render(cena, camera); window.__cena = { renderer, triDino: Object.fromEntries(Object.keys(DINOS).map(e => [e, criarDino(e).triangulos])) }; }
