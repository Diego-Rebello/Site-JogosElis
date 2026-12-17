// cena.js — referência da Parte 3 (“Os filhotes voam”), montada com os módulos do jogo.
// Vistas: licao-1, licao-2, licao-3, cochilo, voo-v, chegada, festa, santuario.
// ?parado congela (captura) · ?nivel=passeio|aventura|desafio (círculo e anéis) · ?tela=... (telas.js)

import * as THREE from 'three';
import { alturaDoTerreno, definirIlhasExtras, quadradoDe } from '../../../Games/ilhas-dos-dragoes/mundo.js';
import { criarAgua } from '../../../Games/ilhas-dos-dragoes/cena/agua.js';
import { criarCeu } from '../../../Games/ilhas-dos-dragoes/cena/ceu.js';
import { aplicarPose } from '../../../Games/ilhas-dos-dragoes/cena/dragao.js';
import { montarDragao } from '../../../Games/ilhas-dos-dragoes/cena/dragao-pele.js';
import { criarEspalhamento } from '../../../Games/ilhas-dos-dragoes/cena/espalhar.js';
import { criarIlhaNovaCena } from '../../../Games/ilhas-dos-dragoes/cena/ilha-nova.js';
import { criarLugares } from '../../../Games/ilhas-dos-dragoes/cena/lugares.js';
import { anelDeVento } from '../../../Games/ilhas-dos-dragoes/cena/pecas.js';
import { criarRelva } from '../../../Games/ilhas-dos-dragoes/cena/relva.js';
import { criarTerreno } from '../../../Games/ilhas-dos-dragoes/cena/terreno.js';
import { POLEIROS_SANTUARIO } from '../../../Games/ilhas-dos-dragoes/amigos.js';
import { ILHA_MISTERIOSA, LADOS } from '../../../Games/ilhas-dos-dragoes/ilha-misteriosa.js';
import { ilhaDaParte2 } from '../../../Games/ilhas-dos-dragoes/ilha-parte2.js';
import {
  ESPACO_NA_FILA, ORDEM_DOS_FILHOTES, PALMEIRA_DO_COCHILO, PRIMEIRO_PODER, RAIO_DO_CIRCULO,
  SANTUARIO, aneisDaLicao, escolherCirculoDePouso, lugarNoSantuario, posicaoNoV,
} from './ilha-parte3.js';
import { circuloDePouso, estouroDeFogos, poleiro, primeiroPoder, zzz } from './pecas-parte3.js';
import { montarTela } from './telas.js';
import { rumoEntre } from '../../../Games/ilhas-dos-dragoes/pistas.js';

const url = new URLSearchParams(location.search);
const parado = url.has('parado');
const vista = url.get('vista') || 'licao-1';
const nivel = url.get('nivel') || 'desafio';
const C = ILHA_MISTERIOSA;
const GRAU = Math.PI / 180;
// A ilha como a Elis vai ter: as 4 marcas da Parte 2 acesas (a Parte 3 só abre depois delas)
definirIlhasExtras([ilhaDaParte2(['recife', 'cadeia', 'casinha', 'tartarugas'])]);
const chao = (x, z) => Math.max(0, alturaDoTerreno(x, z));
const giroPara = (x, z, ax, az) => Math.atan2(ax - x, az - z);
const relevoEm = (cx, cz) => (dx, dz) => chao(cx + dx, cz + dz) - chao(cx, cz);
// As cores do dragão-coral da Elis (jogo salvo de 2026-12-16)
const CORES_ELIS = { corpo: 0x2b8fb9, barriga: 0x3fb7b0, asa: 0x3fb7b0 };

// O círculo como o jogo vai escolher (sem mudas: a R3 mostra a ilha sem os coqueiros da Elis)
const CIRCULO = escolherCirculoDePouso([], nivel);
const CP = { ...CIRCULO, y: chao(CIRCULO.x, CIRCULO.z) };
const paraFora = { x: Math.cos((LADOS.bercario + 10) * GRAU), z: Math.sin((LADOS.bercario + 10) * GRAU) };

/** Um ponto a `s` metros do começo de uma linha de pontos `{x, y, z}` (e a direção ali). */
function naLinha(pts, s) {
  let resto = Math.max(0, s);
  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i];
    const b = pts[i + 1];
    const comp = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    if (resto <= comp || i === pts.length - 2) {
      const u = Math.min(1, resto / comp);
      return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u, alvo: b };
    }
    resto -= comp;
  }
  return { ...pts[pts.length - 1], alvo: pts[pts.length - 1] };
}
const comprimentoAte = (pts, k) => {
  let s = 0;
  for (let i = 0; i < k; i += 1) s += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y, pts[i + 1].z - pts[i].z);
  return s;
};

/** Ela em `s` na linha, e os filhotes atrás dela pelo rastro (fila), 3,6 m um do outro. */
function fila(pts, s, { quantos = 7, pular = [], pose = 'voando' } = {}) {
  const lista = [];
  const E = naLinha(pts, s);
  lista.push({ especie: 'elis', idade: 1, ...E, alvo: E.alvo, pose });
  let k = 1;
  for (const esp of ORDEM_DOS_FILHOTES.slice(0, quantos)) {
    if (pular.includes(esp)) continue;
    const p = naLinha(pts, s - ESPACO_NA_FILA * 1.25 * k);
    lista.push({ especie: esp, idade: 0, ...p, alvo: p.alvo, pose: k % 3 === 1 ? 'planando' : 'voando' });
    k += 1;
  }
  return lista;
}

function montarVistas() {
  const V = {};
  const aneis1 = aneisDaLicao(1, nivel, chao, CIRCULO);
  const aneis2 = aneisDaLicao(2, nivel, chao, CIRCULO);
  const aneis3 = aneisDaLicao(3, nivel, chao, CIRCULO);
  {
    // Lição 1: ela já pousou no círculo; 3 filhotes pousaram atrás dela e 4 ainda descem do anel.
    const A = aneis1[0];
    const desce = [{ ...A }, { x: CP.x + paraFora.x * 8, y: CP.y + 2.5, z: CP.z + paraFora.z * 8 }, { ...CP, y: CP.y + 0.6 }];
    const noAr = ORDEM_DOS_FILHOTES.slice(3).map((esp, i) => {
      const p = naLinha(desce, 6 + i * 5.5);
      return { especie: esp, idade: 0, ...p, alvo: CP, pose: i < 2 ? 'planando' : 'voando' };
    });
    const r = RAIO_DO_CIRCULO[nivel] ?? 5;
    const pousados = ORDEM_DOS_FILHOTES.slice(0, 3).map((esp, i) => {
      const a = (LADOS.bercario + 10 + 140 + i * 40) * GRAU;
      const d = Math.min(r - 0.8, 2.6);
      const x = CP.x + Math.cos(a) * d;
      const z = CP.z + Math.sin(a) * d;
      return { especie: esp, idade: 0, x, z, alvo: { x: A.x, z: A.z }, pose: 'feliz' };
    });
    const dentro = { x: CP.x - paraFora.x * 15, z: CP.z - paraFora.z * 15 };
    V['licao-1'] = {
      foco: CP,
      // De lado, do alto da praia: o anel, a fila descendo e o círculo com a bandeirinha no mesmo quadro.
      cam: { x: CP.x - 12.3, y: CP.y + 15, z: CP.z - 29.9 },
      mira: { x: CP.x + 15.7, y: CP.y + 2, z: CP.z - 7.9 },
      aneis: aneis1, circulo: true,
      d: [
        { especie: 'elis', idade: 1, x: CP.x + paraFora.x * 0.4, z: CP.z + paraFora.z * 0.4, alvo: { x: A.x, z: A.z }, pose: 'parado' },
        ...pousados, ...noAr,
      ],
      fov: 55,
    };
  }
  {
    // Lição 2: ela sai do anel baixo (o 2.º) para o alto (o 3.º); a fila vem atrás, pelo mesmo caminho.
    const pts = [{ ...CP, y: CP.y + 3 }, ...aneis2];
    const s = comprimentoAte(pts, 2) + 7;
    const d = fila(pts, s);
    const meio = naLinha(pts, s - 12);
    const nf = Math.hypot(meio.x - C.x, meio.z - C.z);
    const fora = { x: (meio.x - C.x) / nf, z: (meio.z - C.z) / nf };
    const E = d[0];
    V['licao-2'] = {
      foco: E,
      // De lado, de fora da ilha: ela, a fila atrás dela e o anel alto (aceso) no mesmo quadro.
      cam: { x: meio.x + fora.x * 42, y: meio.y + 7, z: meio.z + fora.z * 42 },
      mira: { x: meio.x, y: meio.y + 3, z: meio.z },
      aneis: aneis2, proximo: 2, circulo: true,
      d,
      fov: 58,
    };
  }
  {
    // Lição 3, vista de cima: a volta na ilha pelos anéis; o filhote da lua ficou cochilando na palmeira.
    const pts = [{ ...CP, y: CP.y + 4 }, ...aneis3, { ...CP, y: CP.y + 4 }];
    const s = comprimentoAte(pts, 3) + 10;
    const d = fila(pts, s, { pular: ['lua'] });
    V['licao-3'] = {
      foco: { x: C.x, y: 0, z: C.z },
      cam: { x: C.x + 175, y: 205, z: C.z - 145 }, mira: { x: C.x - 10, y: 0, z: C.z + 15 },
      aneis: aneis3, proximo: 3, circulo: true, palmeira: true, luaNaPalmeira: true,
      d,
      fov: 50, escalaDragoes: 3.2,
    };
  }
  {
    // Cochilo: ela volta até a palmeira; o filhote da lua dorme lá em cima; os outros esperam no anel.
    const P = { ...PALMEIRA_DO_COCHILO, y: chao(PALMEIRA_DO_COCHILO.x, PALMEIRA_DO_COCHILO.z) };
    const praFora = { x: P.x - C.x, z: P.z - C.z };
    const n = Math.hypot(praFora.x, praFora.z);
    const u = { x: praFora.x / n, z: praFora.z / n };
    const lado = { x: -u.z, z: u.x };
    const E = { x: P.x + u.x * 9 - lado.x * 7, y: P.y + 6.5, z: P.z + u.z * 9 - lado.z * 7 };
    const ultimo = aneis3[3];
    const esperando = ORDEM_DOS_FILHOTES.filter(e => e !== 'lua').map((esp, i) => ({
      especie: esp, idade: 0, x: ultimo.x + Math.cos(i * 1.05) * 6, y: ultimo.y - 1 + (i % 2), z: ultimo.z + Math.sin(i * 1.05) * 6, alvo: P, pose: 'planando',
    }));
    V.cochilo = {
      foco: P,
      cam: { x: P.x + u.x * 11 + lado.x * 6, y: P.y + 7, z: P.z + u.z * 11 + lado.z * 6 },
      mira: { x: P.x + u.x * 3 - lado.x * 4, y: P.y + 5, z: P.z + u.z * 3 - lado.z * 4 },
      aneis: [ultimo], palmeira: true, luaNaPalmeira: true,
      d: [{ especie: 'elis', idade: 1, ...E, alvo: P, pose: 'voando' }, ...esperando],
      fov: 55,
    };
  }
  {
    // O grande voo: o V sobre o mar, a caminho do Santuário (a nordeste, a ~375 m); o Ninho na frente.
    const de = CP;
    const para = SANTUARIO;
    const u = 0.42;
    const E = { x: de.x + (para.x - de.x) * u, y: 34, z: de.z + (para.z - de.z) * u };
    const giro = giroPara(E.x, E.z, para.x, para.z);
    const f = { x: Math.sin(giro), z: Math.cos(giro) };
    const d = [{ especie: 'elis', idade: 1, ...E, giro, pose: 'voando' }];
    ORDEM_DOS_FILHOTES.forEach((esp, i) => {
      d.push({ especie: esp, idade: 0, ...posicaoNoV(E, giro, i), giro, pose: i % 2 ? 'planando' : 'voando' });
    });
    V['voo-v'] = {
      foco: E,
      cam: { x: E.x - f.x * 29 + f.z * 6, y: E.y + 9, z: E.z - f.z * 29 - f.x * 6 },
      mira: { x: E.x + f.x * 70, y: E.y - 12, z: E.z + f.z * 70 },
      d,
      fov: 55,
    };
  }
  const yS = chao(SANTUARIO.x, SANTUARIO.z);
  const adultos = (pose, { semLua = false } = {}) => Object.entries(POLEIROS_SANTUARIO)
    .filter(([esp]) => !(semLua && esp === 'lua'))
    .map(([esp, p]) => ({ especie: esp, idade: 1, x: p.x, y: chao(p.x, p.z) + 1.18, z: p.z, alvo: SANTUARIO, pose }));
  {
    // A chegada: 4 filhotes já pousaram ao lado do pai ou da mãe; 3 ainda descem; ela paira no meio.
    const d = adultos('feliz');
    ORDEM_DOS_FILHOTES.forEach((esp, i) => {
      const L = lugarNoSantuario(esp);
      const pai = POLEIROS_SANTUARIO[esp];
      const desce = i >= 4;
      d.push({ especie: esp, idade: 0, ...L, y: chao(L.x, L.z) + (desce ? 3 + (i - 4) * 2.5 : 0), alvo: pai, pose: desce ? 'planando' : 'feliz' });
    });
    d.push({ especie: 'elis', idade: 1, x: SANTUARIO.x + 4, y: yS + 7, z: SANTUARIO.z + 6, alvo: POLEIROS_SANTUARIO.cristal, pose: 'voando' });
    const a = 110 * GRAU;
    V.chegada = {
      foco: { ...SANTUARIO, y: yS },
      cam: { x: SANTUARIO.x + Math.cos(a) * 46, y: yS + 17, z: SANTUARIO.z + Math.sin(a) * 46 },
      mira: { x: SANTUARIO.x, y: yS + 1, z: SANTUARIO.z - 4 },
      poleiros: true, hora: 'tarde',
      d,
      fov: 55,
    };
  }
  {
    // A festa, de noite: a vez do filhote da brasa (a faisquinha); fogos nas cores dos filhotes.
    const d = adultos('feliz');
    ORDEM_DOS_FILHOTES.forEach((esp) => {
      const L = lugarNoSantuario(esp);
      d.push({ especie: esp, idade: 0, ...L, alvo: SANTUARIO, pose: esp === 'brasa' ? 'soprando' : 'feliz', poder: esp === 'brasa' });
    });
    d.push({ especie: 'elis', idade: 1, x: SANTUARIO.x, z: SANTUARIO.z + 3, alvo: lugarNoSantuario('brasa'), pose: 'feliz' });
    V.festa = {
      foco: { ...SANTUARIO, y: yS },
      // De perto do ninho, olhando o poleiro da brasa por cima do capim (enquadrada na captura).
      cam: { x: -11.1, y: 33, z: 271.8 },
      mira: { x: 0, y: 35, z: 278 },
      poleiros: true, hora: 'noite', fogos: true,
      d,
      fov: 62,
    };
  }
  {
    // Depois da festa (F6): os filhotes moram no Santuário. De dia o dragão-lua adulto não está (é o
    // dorminhoco: no jogo, ele só fica no Santuário de noite); o filhote dele cochila ao lado do poleiro.
    const d = adultos('sentado', { semLua: true });
    const B = lugarNoSantuario('brasa');
    ORDEM_DOS_FILHOTES.forEach((esp) => {
      const L = lugarNoSantuario(esp);
      d.push({ especie: esp, idade: 0, ...L, alvo: esp === 'brasa' ? { x: SANTUARIO.x, z: SANTUARIO.z } : SANTUARIO, pose: 'sentado', dorme: esp === 'lua' });
    });
    const E = { x: B.x + (SANTUARIO.x - B.x) * 0.22, z: B.z + (SANTUARIO.z - B.z) * 0.22 };
    d.push({ especie: 'elis', idade: 1, ...E, alvo: B, pose: 'parado' });
    V.santuario = {
      foco: { ...SANTUARIO, y: yS },
      // De fora do círculo, a leste: o poleiro da brasa, o filhote, ela e, ao fundo, o gelo (enquadrada na captura).
      cam: { x: 13.5, y: 34.1, z: 267.6 },
      mira: { x: -4, y: 31.5, z: 272 },
      poleiros: true, hora: 'dia',
      d,
      fov: 52,
    };
  }
  return V;
}

const TODAS = montarVistas();
const V = TODAS[vista] ?? TODAS['licao-1'];
const hora = url.get('hora') || V.hora || 'dia';
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('mundo'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const cena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(V.fov, 1, 0.3, 4000);
const ceu = criarCeu(cena, { hora });
if (V.fogos) ceu.iluminarFesta();
const foco = new THREE.Vector3(V.foco.x, V.foco.y ?? chao(V.foco.x, V.foco.z), V.foco.z);

const espalhar = criarEspalhamento(cena);
const lugares = criarLugares(cena);
criarTerreno(cena, foco, vista === 'licao-3' ? { detalheFixo: 4 } : {});
const agua = criarAgua(cena, { foco, imediato: true, hora });
const relva = criarRelva(cena);
criarIlhaNovaCena(cena);

const pecas = new THREE.Group();
cena.add(pecas);
const por = (o, x, y, z, giro = 0) => { o.position.set(x, y, z); o.rotation.y = giro; pecas.add(o); return o; };

// ---- Escola de voo ----
if (V.circulo) {
  const raio = RAIO_DO_CIRCULO[nivel] ?? 5;
  const ladoDoMar = Math.atan2(paraFora.x, paraFora.z);
  por(circuloDePouso({ raio, relevo: relevoEm(CP.x, CP.z), ladoDoMar }), CP.x, CP.y, CP.z);
}
(V.aneis ?? []).forEach((a, i) => {
  const aceso = V.proximo !== undefined ? i === V.proximo : i === 0;
  const anel = anelDeVento(5.5, aceso);
  por(anel, a.x, a.y, a.z, a.giro);
});
let luaDormindo = null;
if (V.palmeira) {
  // A palmeira já está na ilha (espalhamento: y = chão − 0,1, giro = índice × 1,7, escala 1); aqui só o topo dela.
  const P = PALMEIRA_DO_COCHILO;
  const pal = new THREE.Object3D();
  pal.position.set(P.x, chao(P.x, P.z) - 0.1, P.z);
  pal.rotation.y = P.giro;
  if (V.luaNaPalmeira) {
    pal.updateMatrixWorld(true);
    const topo = new THREE.Vector3(1.2, 5.25, 0).applyMatrix4(pal.matrixWorld);
    luaDormindo = { especie: 'lua', idade: 0, x: topo.x, y: topo.y + 0.1, z: topo.z, alvo: { x: 2 * P.x - C.x, z: 2 * P.z - C.z }, pose: 'sentado', dorme: true }; // de frente para o mar
  }
}

// ---- Santuário ----
if (V.poleiros) {
  for (const p of Object.values(POLEIROS_SANTUARIO)) por(poleiro(), p.x, chao(p.x, p.z) - 0.22, p.z);
}
if (V.fogos) {
  const yS = chao(SANTUARIO.x, SANTUARIO.z);
  const B = POLEIROS_SANTUARIO.brasa;
  const a = B.angulo * GRAU;
  [[0, 'brasa', 7, 19], [0.3, 'brasa', 5, 25], [-0.35, 'brasa', 6, 15], [2.2, 'cristal', 6, 22], [-2.0, 'agua', 6, 21]].forEach(([da, esp, r, alt]) => {
    const x = SANTUARIO.x + Math.cos(a + da) * 52;
    const z = SANTUARIO.z + Math.sin(a + da) * 52;
    por(estouroDeFogos(PRIMEIRO_PODER[esp].cor, r), x, yS + alt, z);
  });
}

// ---- Os dragões ----
const lista = luaDormindo ? [...V.d, luaDormindo] : V.d;
const dragoes = lista.map((d) => {
  const dragao = montarDragao({ especie: d.especie, idade: d.idade, ...(d.especie === 'elis' ? { cores: CORES_ELIS } : {}) });
  dragao.raiz.position.set(d.x, d.y ?? chao(d.x, d.z), d.z);
  dragao.raiz.rotation.y = d.giro ?? (d.alvo ? giroPara(d.x, d.z, d.alvo.x, d.alvo.z) : 0);
  if (V.escalaDragoes) dragao.raiz.scale.setScalar(V.escalaDragoes);
  if (d.poder) {
    const boca = dragao.partes?.boca;
    const poder = primeiroPoder(d.especie, 0.97);
    if (boca) {
      dragao.raiz.updateMatrixWorld(true);
      boca.add(poder);
    } else {
      poder.position.set(0, 0.9, 0.5);
      dragao.raiz.add(poder);
    }
  }
  if (d.dorme) {
    const z = zzz();
    z.position.set(0.3, d.idade === 0 ? 1.5 : 3, 0);
    dragao.raiz.add(z);
  }
  dragao.raiz.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  cena.add(dragao.raiz);
  return { dragao, ...d };
});

// Só para enquadrar: ?cam=x,y,z&mira=x,y,z sobrepõe a câmera da vista (o console mostra as da vista).
const ler3 = (nome) => { const v = url.get(nome)?.split(',').map(Number); return v?.length === 3 ? { x: v[0], y: v[1], z: v[2] } : null; };
V.cam = ler3('cam') ?? V.cam;
V.mira = ler3('mira') ?? V.mira;
console.info('vista', vista, 'cam', V.cam, 'mira', V.mira);
camera.position.set(V.cam.x, V.cam.y, V.cam.z);
camera.position.y = Math.max(camera.position.y, alturaDoTerreno(camera.position.x, camera.position.z) + 1.5);
camera.lookAt(V.mira.x, V.mira.y, V.mira.z);
ceu.focarSombra(foco.x, foco.y, foco.z);
ceu.seguirCamera(camera.position);

function redimensionar() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', redimensionar);
redimensionar();
if (url.get('tela')) {
  const E = V.d.find(d => d.especie === 'elis') ?? V.d[0];
  montarTela(url.get('tela'), {
    nivel,
    licao: Number(url.get('licao') ?? (vista.startsWith('licao-') ? vista.slice(-1) : 1)),
    quadrado: quadradoDe(E.x, E.z),
    // A bússola mostra para onde ela olha; na lição, a pista diz o rumo do anel aceso (rumoEntre, como no jogo).
    rumo: rumoEntre(E, E.alvo ?? (E.giro !== undefined ? { x: E.x + Math.sin(E.giro), z: E.z + Math.cos(E.giro) } : SANTUARIO)),
    rumoDoProximo: V.proximo !== undefined ? rumoEntre(E, V.aneis[V.proximo]) : undefined,
    onde: E.x > -160 ? 'Ilha do Ninho' : 'Ilha Misteriosa',
  });
}

window.__cena = { renderer, cena, camera, dragoes, CP, aneis: V.aneis ?? [] };
let quadros = 0;
renderer.setAnimationLoop((ms) => {
  const t = parado ? 0.97 : ms / 1000;
  for (const { dragao, pose, dorme } of dragoes) {
    aplicarPose(dragao, pose, t, { noAr: pose === 'planando' || pose === 'voando', planando: pose === 'planando', inclinacao: 0 });
    if (dorme) { // cabecinha baixa e olhos fechados (como o piscar do jogo): está cochilando
      dragao.partes.cabeca.rotation.x += 0.35;
      for (const o of dragao.partes.olhos) o.scale.y = 0.12;
    }
  }
  espalhar.atualizar(camera.position, { mostrarTudo: vista === 'licao-3' });
  lugares.atualizar(t, camera.position);
  agua.atualizar(t, foco.x, foco.z);
  relva.atualizar(t, foco, { imediato: parado });
  espalhar.balancar(t);
  renderer.render(cena, camera);
  quadros += 1;
  if (parado && quadros === 4) {
    document.title = 'pronto';
    renderer.setAnimationLoop(null);
  }
});
