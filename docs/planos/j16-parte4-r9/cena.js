// cena.js — referência R9 (“As primeiras casas”), montada com os módulos do jogo.
// ?vista= (VISTAS) · ?tela= (telas.js) · ?nivel= · ?hora=dia|tarde|noite · ?parado congela (captura)
// ?cam=x,y,z&mira=x,y,z enquadra · ?sem=casas mostra o mesmo ponto sem as peças novas (para medir a diferença)

import * as THREE from 'three';
import { alturaDoTerreno, definirIlhasExtras, quadradoDe } from '../../../Games/ilhas-dos-dragoes/mundo.js';
import { criarAgua } from '../../../Games/ilhas-dos-dragoes/cena/agua.js';
import { criarCamera } from '../../../Games/ilhas-dos-dragoes/cena/camera.js';
import { criarCeu } from '../../../Games/ilhas-dos-dragoes/cena/ceu.js';
import { aplicarPose } from '../../../Games/ilhas-dos-dragoes/cena/dragao.js';
import { montarDragao } from '../../../Games/ilhas-dos-dragoes/cena/dragao-pele.js';
import { criarEspalhamento } from '../../../Games/ilhas-dos-dragoes/cena/espalhar.js';
import { criarIlhaNovaCena } from '../../../Games/ilhas-dos-dragoes/cena/ilha-nova.js';
import { criarLugares } from '../../../Games/ilhas-dos-dragoes/cena/lugares.js';
import { primeiroPoder } from '../../../Games/ilhas-dos-dragoes/cena/pecas-parte3.js';
import { criarRelva } from '../../../Games/ilhas-dos-dragoes/cena/relva.js';
import { criarTerreno } from '../../../Games/ilhas-dos-dragoes/cena/terreno.js';
import { ilhaDaParte2 } from '../../../Games/ilhas-dos-dragoes/ilha-parte2.js';
import { CASAS, LAJE, PECAS, pisoEm, pontoDaCasa } from './casas-lugares.js';
import { PLACAS, geloQueResta, placasDoNivel } from './casa-brasa.js';
import { alturaDaColuna, blocosDaPilha, indice, obraVazia, porBloco, quantosBlocos } from './casa-gelo.js';
import * as K from './pecas-casas-a.js';
import { montarTela } from './telas.js';

const url = new URLSearchParams(location.search);
const parado = url.has('parado');
const vista = url.get('vista') || 'brasa-depois';
const nivel = url.get('nivel') || 'desafio';
const semCasas = url.get('sem') === 'casas';
const CORES_ELIS = { corpo: 0x2b8fb9, barriga: 0x3fb7b0, asa: 0x3fb7b0 };
definirIlhasExtras([ilhaDaParte2(['recife', 'cadeia', 'casinha', 'tartarugas'])]);

const giroPara = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
/** Giro do modelo (olha para +z) → direção de bússola do jogo (0 = norte, 90 = leste). */
const direcaoDe = giro => (((Math.PI - giro) * 180) / Math.PI + 360) % 360;
const na = (casa, lx, lz, y = null) => { const p = pontoDaCasa(casa, lx, lz); return { ...p, y: y === null ? pisoEm(p.x, p.z) : CASAS[casa].piso + y }; };
/** Câmera em coordenadas da casa: posição e mira locais, com a altura a partir do piso. */
const daCasa = (casa, [cx, cy, cz], [mx, my, mz]) => ({ cam: na(casa, cx, cz, cy), mira: na(casa, mx, mz, my) });
const d = (especie, idade, p, alvo, pose = 'parado', mais = {}) => ({ especie, idade, ...p, giro: alvo ? giroPara(p, alvo) : (p.giro ?? 0), pose, ...mais });
const voando = (x, y, z, alvo) => d('elis', 1, { x, y, z }, alvo, 'voando');

// a obra de exemplo da construção livre: uma torre com muro e portão, nas três cores
function obraDeExemplo() {
  let o = obraVazia();
  const col = (x, z, cores) => { for (const c of cores) o = porBloco(o, x, z, c); };
  for (const [x, z] of [[1, 1], [6, 1], [1, 5], [6, 5]]) col(x, z, [2, 2, 2, 3]);
  for (const x of [2, 3, 4, 5]) col(x, 1, x % 2 ? [1, 1, 3] : [1, 1]);
  for (const z of [2, 3, 4]) { col(1, z, [1, 1]); col(6, z, [1, 1]); }
  col(2, 5, [1, 1]); col(5, 5, [1, 1]);
  col(3, 3, [3, 3]); col(4, 3, [3]);
  return o;
}
const OBRA = obraDeExemplo();
const daObra = (o) => { const l = []; for (let y = 0; y < 4; y += 1) for (let z = 0; z < 8; z += 1) for (let x = 0; x < 8; x += 1) { const c = o[indice(x, y, z)]; if (c) l.push({ x, y, z, cor: c }); } return l; };
const naLaje = (x, z, y = 0) => ({ x: LAJE.x + x, y: LAJE.topo + y, z: LAJE.z + z });

const B = CASAS.brasa;
const G = CASAS.gelo;
const BANCADA = PECAS.brasa.bancada;
const noVaral = (lx, lz) => { const g = Math.PI * 0.95; const x = 30 + lx * Math.cos(g) + (6.2 + lz) * Math.sin(g); const z = 286 - lx * Math.sin(g) + (6.2 + lz) * Math.cos(g); return { x, z, y: pisoEm(x, z) }; };
const naBancada = { cam: na('brasa', BANCADA.x + 1.9, BANCADA.z + 6.6, 3.9), mira: na('brasa', BANCADA.x + 1.9, BANCADA.z, 1.5) };
const blocosCam = { cam: naLaje(7.6, 9.4, 8), mira: naLaje(1.4, 0.2, 0.9) };

const VISTAS = {
  // ---- o chamado
  desenhos: { d: [d('elis', 1, noVaral(5.4, 6.2), noVaral(0.4, 0)), d('brasa', 0, noVaral(-3.6, 2.4), noVaral(3, 6), 'feliz'), d('gelo', 0, noVaral(-2, 3.2), noVaral(3, 6), 'feliz')], cam: { ...noVaral(-1.6, 12.4), y: pisoEm(30, 286) + 5 }, mira: { ...noVaral(0.5, 0), y: pisoEm(30, 286) + 3.6 } },
  'desenhos-jogo': { jogo: true, d: [d('elis', 1, noVaral(0.6, 7), noVaral(0, 0))] },
  // ---- a casa do brasa
  'brasa-antes': { brasa: 'antes', d: [d('elis', 1, na('brasa', 3.7, 4.2), na('brasa', -0.6, 3)), d('brasa', 0, na('brasa', -1.4, 3.6), na('brasa', 3, 5.4))], ...daCasa('brasa', [-6.4, 5, 13], [0.2, 1.6, 0]) },
  'brasa-depois': { brasa: 'pronta', d: [d('elis', 1, na('brasa', 3.7, 4.2), na('brasa', -0.6, 3), 'feliz'), d('brasa', 0.5, na('brasa', -1.7, 3.9), na('brasa', 3, 6), 'feliz')], ...daCasa('brasa', [-6.4, 5, 13], [0.2, 1.6, 0]) },
  'brasa-jogo': { jogo: true, brasa: 'pronta', d: [d('elis', 1, na('brasa', 1.6, 10.4), na('brasa', -0.4, 0)), d('brasa', 0.5, na('brasa', -1.9, 3.3), na('brasa', 0, 10))] },
  'brasa-longe': { jogo: true, brasa: 'pronta', d: [voando(222, 25, -298, na('brasa', -11, 0))] },
  placas: { brasa: 'antes', bancada: true, d: [d('brasa', 0, na('brasa', -3.6, 3.9), na('brasa', BANCADA.x, BANCADA.z + 1))], ...naBancada },
  'placas-10s': { brasa: 'antes', bancada: 10, d: [d('brasa', 0, na('brasa', -3.6, 3.9), na('brasa', BANCADA.x, BANCADA.z + 1), 'feliz')], ...naBancada },
  'placas-fim': { brasa: 'antes', bancada: 40, d: [d('brasa', 0, na('brasa', -3.6, 3.9), na('brasa', BANCADA.x, BANCADA.z + 2), 'feliz')], ...naBancada },
  pedido: { brasa: 'pronta', apagada: true, marca: na('brasa', 2.75, 0.5, 1.5), d: [d('elis', 1, na('brasa', -2.4, 6.4), na('brasa', 2, 0)), d('brasa', 0, na('brasa', 4.6, 2), na('brasa', 2.9, 0.2), 'soprando', { poder: true })], ...daCasa('brasa', [3.4, 3.9, 11.2], [1.7, 1.6, 0.4]) },
  crescer: { brasa: 'pronta', crescer: true, d: [d('elis', 1, na('brasa', 4.3, 3.2), na('brasa', 0, 4)), d('brasa', 0.5, na('brasa', 0, 3.9), na('brasa', -2, 13), 'feliz'), d('brasa', 1, na('brasa', -6.6, 6.2), na('brasa', 0, 3), 'feliz')], ...daCasa('brasa', [-1.4, 3.8, 14.6], [-0.4, 2, 1]) },
  'lanterna-dia': { brasa: 'pronta', d: [d('brasa', 0.5, na('brasa', -1.1, 4), na('brasa', -4, 12))], ...daCasa('brasa', [-6.6, 3.1, 8.2], [-2.4, 2.1, 0.8]) },
  'lanterna-noite': { hora: 'noite', brasa: 'pronta', d: [d('brasa', 0.5, na('brasa', -1.1, 4), na('brasa', -4, 12), 'sentado')], ...daCasa('brasa', [-6.6, 3.1, 8.2], [-2.4, 2.1, 0.8]) },
  // ---- a casa do gelo
  'gelo-antes': { gelo: 'antes', d: [d('elis', 1, na('gelo', -5, 5.4), na('gelo', 0, 1)), d('gelo', 0, na('gelo', 1.6, 6.2), na('gelo', 0.5, 14))], ...daCasa('gelo', [1, 5.6, 13], [-0.4, 1.4, 0]) },
  'gelo-depois': { gelo: 'pronta', obra: true, d: [d('elis', 1, na('gelo', -5, 5.4), na('gelo', 0, 1), 'feliz'), d('gelo', 0.5, na('gelo', 1.6, 6.4), na('gelo', 0.5, 14), 'feliz')], ...daCasa('gelo', [1, 5.6, 13], [-0.4, 1.4, 0]) },
  'gelo-jogo': { jogo: true, gelo: 'pronta', obra: true, d: [d('elis', 1, na('gelo', -1.4, 9), na('gelo', -0.4, 0)), d('gelo', 0.5, na('gelo', 1.7, 6), na('gelo', 0, 12))] },
  'gelo-longe': { jogo: true, gelo: 'pronta', obra: true, d: [voando(270, 40, -236, na('gelo', -13, 2))] },
  'gelo-noite': { hora: 'noite', gelo: 'pronta', obra: true, d: [d('gelo', 0.5, na('gelo', 1.6, 6.4), na('gelo', 0.5, 14), 'sentado')], ...daCasa('gelo', [1, 5.6, 13], [-0.4, 1.8, 0]) },
  // ---- os blocos: câmera parada, igual à do jogo na construção
  'blocos-vazio': { gelo: 'antes', cursor: [3, 0, 4], d: [d('gelo', 0, naLaje(5.6, -3.4), naLaje(0, 0))], ...blocosCam },
  'blocos-pilha': { gelo: 'antes', pilha: true, d: [d('gelo', 0, naLaje(5.6, -3.4), naLaje(0, 0))], ...blocosCam },
  'blocos-obra': { gelo: 'pronta', obra: true, cursor: [3, 5], d: [d('gelo', 0.5, naLaje(6, -3.2), naLaje(0, 0))], ...blocosCam },
  // ---- as luzes de longe. Em cima da ilha do céu, o chão dela mesma tapa as 6: a câmera sobe a 235 m (LEIA-ME)
  'luzes-longe': { hora: 'noite', brasa: 'pronta', gelo: 'pronta', d: [d('elis', 1, { x: -40, y: 161.2, z: -168 }, { x: 205, z: -318 })], cam: { x: -45, y: 235, z: -60 }, mira: { x: 175, y: 60, z: -262 } },
};
const V = VISTAS[vista] ?? VISTAS['brasa-depois'];
const hora = url.get('hora') || V.hora || 'dia';
const noite = hora === 'noite';
const eu = V.d.find(o => o.especie === 'elis') ?? V.d[0];
const foco = new THREE.Vector3(eu.x, eu.y, eu.z);

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('mundo'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const cena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 0.3, 4000);
const ceu = criarCeu(cena, { hora });
const espalhar = criarEspalhamento(cena);
const lugares = criarLugares(cena);
criarTerreno(cena, foco);
const agua = criarAgua(cena, { foco, imediato: true, hora });
const relva = criarRelva(cena);
criarIlhaNovaCena(cena);

// ------------------------------------------------------------------------------------- as peças da R9
const pecas = new THREE.Group();
const lanternas = [];
const atualizadores = [];
const por = (o, { x, y, z }, giro = 0) => { o.position.set(x, y, z); o.rotation.y = giro; pecas.add(o); return o; };
function lanterna(casa, acesa) {
  const L = PECAS[casa].lanterna;
  lanternas.push({ o: por(K.lanternaDaCasa(CASAS[casa].cor), na(casa, L.x, L.z), CASAS[casa].giro + Math.PI), acesa });
}
if (V.brasa) {
  por(K.casaInteira({ casa: K.casaDoBrasa({ parede: V.brasa === 'pronta' ? 1 : 0 }), lugar: PECAS.brasa, base: { raio: B.raio, fundo: 3.4 } }), { x: B.x, y: B.piso, z: B.z }, B.giro);
  lanterna('brasa', V.brasa === 'pronta' && !V.apagada);
  if (V.bancada) {
    const t = V.bancada === true ? 0 : V.bancada;
    const ids = placasDoNivel(nivel).map(p => p.id);
    por(K.bancadaDasPlacas({ placas: ids, resta: Object.fromEntries(PLACAS.map(p => [p.id, geloQueResta(p.id, t)])) }), na('brasa', BANCADA.x, BANCADA.z), B.giro);
  }
}
if (V.gelo) {
  por(K.casaInteira({ casa: K.casaDoGelo({ fechado: V.gelo === 'pronta' }), lugar: PECAS.gelo, base: { raio: G.raio, fundo: 4, cor: 0x7f98ab, corClara: 0xa9c4d6, corPiso: 0xdcebf4 } }), { x: G.x, y: G.piso, z: G.z }, G.giro);
  lanterna('gelo', V.gelo === 'pronta');
  por(K.lajeDosBlocos(), { x: LAJE.x, y: LAJE.topo, z: LAJE.z });
  const blocos = por(K.blocosDeGelo(), { x: LAJE.x, y: LAJE.topo, z: LAJE.z });
  blocos.userData.definir(V.pilha ? blocosDaPilha(nivel).map(b => ({ ...b, cor: 2 })) : (V.obra ? daObra(OBRA) : []));
  if (V.cursor) {
    const [x, z] = [V.cursor[0], V.cursor.at(-1)];
    const c = por(K.cursorDeBloco(), { x: LAJE.x, y: LAJE.topo, z: LAJE.z });
    c.userData.definir({ x, y: V.obra ? alturaDaColuna(OBRA, x, z) : 0, z });
  }
  if (V.gelo === 'antes' && !V.pilha && !V.cursor) por(K.riscosDeVento(), na('gelo', 2.6, 0.4, 0.6), G.giro + 0.4);
}
if (vista.startsWith('desenhos')) por(K.varalDosDesenhos(), noVaral(0, 0), Math.PI * 0.95);
if (V.marca) { const m = por(K.marcaDoPedido(0.95), V.marca, B.giro + 0.855); atualizadores.push(t => m.userData.atualizar?.(t)); }
if (V.crescer) por(K.brilhoDeCrescer(), na('brasa', 0, 3.1), 0);
if (!semCasas) cena.add(pecas);
pecas.traverse((o) => { if (o.isMesh && o.material.transparent) o.castShadow = false; });

// ------------------------------------------------------------------------------------- dragões e câmera
const dragoes = V.d.map((o) => {
  const dragao = montarDragao({ especie: o.especie, idade: o.idade, ...(o.especie === 'elis' ? { cores: CORES_ELIS } : {}) });
  dragao.raiz.position.set(o.x, o.y, o.z);
  dragao.raiz.rotation.y = o.giro;
  if (o.poder) (dragao.partes?.boca ?? dragao.raiz).add(primeiroPoder(o.especie, 0.97));
  dragao.raiz.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  cena.add(dragao.raiz);
  return { dragao, ...o };
});
const ler3 = (nome) => { const v = url.get(nome)?.split(',').map(Number); return v?.length === 3 ? { x: v[0], y: v[1], z: v[2] } : null; };
if (V.jogo) {
  const noAr = eu.pose === 'voando' || eu.pose === 'planando';
  criarCamera(camera, null).posicionarImediato({
    posicao: { x: eu.x, y: eu.y, z: eu.z, direcao: direcaoDe(eu.giro), modo: noAr ? 'voo' : 'chao', velocidade: 0 }, dragao: { idade: 'adulto' },
  });
} else {
  const cam = ler3('cam') ?? V.cam;
  const mira = ler3('mira') ?? V.mira;
  camera.position.set(cam.x, Math.max(cam.y, alturaDoTerreno(cam.x, cam.z) + 1), cam.z);
  camera.lookAt(mira.x, mira.y, mira.z);
}
ceu.focarSombra(foco.x, foco.y, foco.z);
ceu.seguirCamera(camera.position);
for (const { o, acesa } of lanternas) { o.updateWorldMatrix(true, false); o.userData.atualizar({ acesa, noite, camera: camera.position }); }

function redimensionar() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', redimensionar);
redimensionar();
if (url.get('tela')) {
  montarTela(url.get('tela'), { nivel, blocos: quantosBlocos(OBRA), quadrado: quadradoDe(eu.x, eu.z), direcao: direcaoDe(eu.giro), onde: vista.startsWith('desenhos') ? 'Ilha do Ninho' : (V.gelo ? 'Picos Gelados' : 'Monte Brasa') });
}

window.__cena = { renderer, cena, camera, dragoes };
/** Clareira: o capim não nasce em cima das bases. No jogo, é um disco em `relva.js`, como o dos lugares planos. */
const CLAREIRAS = semCasas ? [] : [...(V.brasa ? [[B.x, B.z, B.raio + 1.6]] : []), ...(V.gelo ? [[G.x, G.z, G.raio + 1]] : [])];
function abrirClareiras() {
  for (const inst of [relva.capim, relva.flores]) {
    const m = inst?.instanceMatrix?.array;
    if (!m) continue;
    for (let i = 0; i < inst.count; i += 1) {
      if (CLAREIRAS.some(([x, z, r]) => Math.hypot(m[i * 16 + 12] - x, m[i * 16 + 14] - z) < r)) m[i * 16 + 13] = -500;
    }
    inst.instanceMatrix.needsUpdate = true;
  }
}
let quadros = 0;
renderer.setAnimationLoop((ms) => {
  const t = parado ? 0.97 : ms / 1000;
  for (const { dragao, pose } of dragoes) aplicarPose(dragao, pose, t, { noAr: pose === 'planando' || pose === 'voando', planando: pose === 'planando', inclinacao: 0 });
  for (const f of atualizadores) f(t);
  espalhar.atualizar(camera.position);
  lugares.atualizar(t, camera.position);
  agua.atualizar(t, foco.x, foco.z);
  relva.atualizar(t, foco, { imediato: parado });
  abrirClareiras();
  espalhar.balancar(t);
  renderer.render(cena, camera);
  quadros += 1;
  if (parado && quadros === 4) { document.title = 'pronto'; renderer.setAnimationLoop(null); }
});
