// cena.js — referência da Parte 2 (“A vida chega”) do PLANO-J16-EXPANSAO.md, montada com os módulos do jogo.
// Vistas: viveiro, recife, recife-cima, piscina, cadeia, tubo, casinha, casinha-blocos, tartaruga,
// tartaruguinhas, geral. ?parado congela (captura); ?tela=... põe uma tela do HUD por cima (telas.js).

import * as THREE from 'three';
import { alturaDoTerreno, definirIlhasExtras, quadradoDe } from '../../../Games/ilhas-dos-dragoes/mundo.js';
import { criarAgua } from '../../../Games/ilhas-dos-dragoes/cena/agua.js';
import { animarBicho, criarBicho } from '../../../Games/ilhas-dos-dragoes/cena/bichos.js';
import { criarCeu } from '../../../Games/ilhas-dos-dragoes/cena/ceu.js';
import { aplicarPose, definirBrilhoLua } from '../../../Games/ilhas-dos-dragoes/cena/dragao.js';
import { montarDragao } from '../../../Games/ilhas-dos-dragoes/cena/dragao-pele.js';
import { criarEspalhamento } from '../../../Games/ilhas-dos-dragoes/cena/espalhar.js';
import { criarIlhaNovaCena } from '../../../Games/ilhas-dos-dragoes/cena/ilha-nova.js';
import { criarLugares } from '../../../Games/ilhas-dos-dragoes/cena/lugares.js';
import { bercario, ovoDaEspecie } from '../../../Games/ilhas-dos-dragoes/cena/pecas-ilha.js';
import { alga, rocha, samambaia } from '../../../Games/ilhas-dos-dragoes/cena/pecas.js';
import { criarRelva } from '../../../Games/ilhas-dos-dragoes/cena/relva.js';
import { criarTerreno } from '../../../Games/ilhas-dos-dragoes/cena/terreno.js';
import { ILHA_MISTERIOSA, LADOS, PRAIA_DO_BERCARIO, serveParaOBercario } from '../../../Games/ilhas-dos-dragoes/ilha-misteriosa.js';
import {
  CAPINZAL, CAPIM_SECO, CASINHA, NINHO_TARTARUGA, PISCINA, TUBO, VIVEIRO, ilhaDaParte2, pedraBoa, pedrasDoRecife,
  pontoNoLado, profundidade,
} from './ilha-parte2.js';
import {
  blocoDeGelo, caminhoDeLuz, capimSeco, casinhaDeGelo, colunaDeBolhas, fardoDePalha, mudaDeCoral,
  ninhoDeTartaruga, nuvemDeGafanhotos, pedraDoRecife, piscinaNatural, rastroDeTartaruga, viveiroDeCorais,
  bocaDoTubo,
} from './pecas-parte2.js';
import { montarTela } from './telas.js';

const url = new URLSearchParams(location.search);
const parado = url.has('parado');
const vista = url.get('vista') || 'piscina';
const C = ILHA_MISTERIOSA;
const GRAU = Math.PI / 180;
const chao = (x, z) => Math.max(0, alturaDoTerreno(x, z));
const fundo = (x, z) => alturaDoTerreno(x, z); // pode ser negativo (no mar)
const giroPara = (x, z, ax, az) => Math.atan2(ax - x, az - z);
const relevoEm = (cx, cz, f = chao) => (dx, dz) => f(cx + dx, cz + dz) - f(cx, cz);

// Marcas acesas em cada vista (a ordem dos capítulos 4 a 7 é livre; a captura mostra cada um sozinho).
const MARCAS = {
  viveiro: [], recife: [], 'recife-cima': [], piscina: ['recife'], cadeia: ['recife'], tubo: ['recife'],
  casinha: ['recife', 'cadeia'], 'casinha-blocos': ['recife', 'cadeia'], tartaruga: ['recife', 'cadeia', 'casinha'],
  tartaruguinhas: ['recife', 'cadeia', 'casinha'], geral: ['recife', 'cadeia', 'casinha', 'tartarugas'],
};
const marcas = url.has('marcas') ? url.get('marcas').split(',').filter(Boolean) : (MARCAS[vista] ?? ['recife']);
definirIlhasExtras([ilhaDaParte2(marcas)]); // ANTES do chão, da água e do capim (como o jogo faz)

/** O berçário das capturas (mesma regra da R1): o ponto que serve no Aventura às 15h mais perto do meio da praia. */
function lugarDoBercario() {
  for (let r = 0; r < 22; r += 0.5) {
    for (let a = 0; a < 360; a += 10) {
      const x = PRAIA_DO_BERCARIO.x + Math.cos(a * GRAU) * r;
      const z = PRAIA_DO_BERCARIO.z + Math.sin(a * GRAU) * r;
      if (serveParaOBercario(x, z, 15, 'aventura')) return { x, z };
    }
  }
  return PRAIA_DO_BERCARIO;
}
const B = lugarDoBercario();
const PEDRAS = pedrasDoRecife();
const BOAS = PEDRAS.map((p, i) => i).filter(i => pedraBoa(PEDRAS[i].prof, 'aventura'));
const meio = { x: C.x, z: C.z };
/** Ponto a `dist` m de P na direção do ângulo `graus` (a partir do centro da ilha). */
const fora = (P, graus, dist) => ({ x: P.x + Math.cos(graus * GRAU) * dist, z: P.z + Math.sin(graus * GRAU) * dist });

/**
 * Câmera de jogo: atrás de E (a Elis), um pouco de lado, olhando para `alvo`.
 * `dist` e `alt` em m; `lado` > 0 põe a câmera à direita dela.
 */
function atras(E, alvo, { dist = 9, alt = 4.2, lado = 2.5, miraAlt = 1.2, yAlvo = null } = {}) {
  const n = Math.hypot(alvo.x - E.x, alvo.z - E.z) || 1;
  const f = { x: (alvo.x - E.x) / n, z: (alvo.z - E.z) / n };
  const cam = { x: E.x - f.x * dist - f.z * lado, z: E.z - f.z * dist + f.x * lado };
  return {
    cam: { ...cam, y: Math.max(chao(cam.x, cam.z), E.y ?? chao(E.x, E.z)) + alt },
    mira: { x: alvo.x, y: (yAlvo ?? chao(alvo.x, alvo.z)) + miraAlt, z: alvo.z },
  };
}

function montarVistas() {
  const V = {};
  {
    // O berçário de corais na Lagoa: de cima, pela água rasa; o dragão-d'água boiando ao lado.
    const y0 = fundo(VIVEIRO.x, VIVEIRO.z);
    V.viveiro = {
      foco: { ...VIVEIRO, y: 0 },
      cam: { x: VIVEIRO.x - 7.5, y: 5.2, z: VIVEIRO.z + 7.5 }, mira: { x: VIVEIRO.x + 0.5, y: y0 + 0.6, z: VIVEIRO.z - 0.5 },
      d: [
        { especie: 'agua', idade: 1, x: VIVEIRO.x + 3.5, y: -0.9, z: VIVEIRO.z - 2.5, alvo: VIVEIRO, pose: 'parado' },
        { especie: 'elis', idade: 1, x: VIVEIRO.x - 4.5, y: -0.9, z: VIVEIRO.z - 2, alvo: VIVEIRO, pose: 'parado' },
      ],
      fov: 52,
    };
  }
  {
    // Embaixo d'água, no recife: ela prende uma muda numa pedra; as bolhas marcam as pedras que faltam.
    const [p1, p3, p5] = [PEDRAS[BOAS[0]], PEDRAS[BOAS[1]], PEDRAS[BOAS[2]]];
    const dentro = { x: C.x - p1.x, z: C.z - p1.z };
    const n = Math.hypot(dentro.x, dentro.z);
    const u = { x: dentro.x / n, z: dentro.z / n }; // da pedra para a ilha
    const lado = { x: -u.z, z: u.x }; // ao longo do recife, de p1 para p3
    const sinal = Math.sign((p3.x - p1.x) * lado.x + (p3.z - p1.z) * lado.z) || 1;
    const cam = { x: p1.x + u.x * 3.5 - lado.x * sinal * 5.5, z: p1.z + u.z * 3.5 - lado.z * sinal * 5.5 };
    const mira = { x: p1.x + lado.x * sinal * 3, z: p1.z + lado.z * sinal * 3 };
    // ela já prendeu a muda da pedra da frente e leva a próxima para a pedra das bolhas, mais adiante
    const E = { x: p1.x + u.x * 0.5 + lado.x * sinal * 4.5, z: p1.z + u.z * 0.5 + lado.z * sinal * 4.5 };
    V.recife = {
      foco: { ...p1, y: fundo(p1.x, p1.z) },
      cam: { ...cam, y: -1.6 }, mira: { ...mira, y: fundo(mira.x, mira.z) + 0.6 },
      submerso: true, presa: [BOAS[0]], algas: [p1, p3, p5],
      d: [{ especie: 'elis', idade: 1, ...E, y: fundo(E.x, E.z) + 1.8, alvo: p3, pose: 'carregando', carrega: 'coral' }],
      fov: 62,
    };
  }
  {
    // De cima: o lado da piscina com as bolhas em cada pedra (é assim que ela acha as pedras voando).
    const P = fora(PISCINA, LADOS.piscina + 6, 36);
    V['recife-cima'] = {
      foco: { ...PISCINA, y: 0 },
      cam: { ...P, y: 21 }, mira: { x: PISCINA.x, y: -3, z: PISCINA.z },
      d: [{ especie: 'elis', idade: 1, ...fora(PISCINA, LADOS.piscina - 14, 26), y: 11, alvo: PISCINA, pose: 'planando' }],
      fov: 55,
    };
  }
  {
    // A piscina natural no dia seguinte: peixes, corais, o ovo da água chocando numa pedra lá dentro.
    const E = fora(PISCINA, LADOS.piscina + 180, PISCINA.raio + 8);
    const ovoEm = fora(PISCINA, LADOS.piscina + 150, 2.2);
    V.piscina = {
      foco: { ...PISCINA, y: 0 },
      ...atras(E, PISCINA, { dist: 5.5, alt: 3, lado: 3.5, miraAlt: -0.4, yAlvo: 0 }),
      ovo: ovoEm,
      d: [
        { especie: 'elis', idade: 1, ...E, alvo: PISCINA, pose: 'parado' },
        { especie: 'agua', idade: 1, ...fora(PISCINA, LADOS.piscina - 40, 2.5), y: -0.85, alvo: E, pose: 'parado' },
        { especie: 'agua', idade: 0, x: ovoEm.x, y: 0.25, z: ovoEm.z, alvo: E, pose: 'parado', aoLadoDoOvo: true },
      ],
      fov: 55,
    };
  }
  {
    // O capinzal com os gafanhotos, o calango numa pedra e o gavião rodando por cima; o cristal ao lado.
    const K = CAPINZAL;
    const E = fora(K, LADOS.bercario + 34, 6.5);
    V.cadeia = {
      foco: { ...K, y: chao(K.x, K.z) },
      ...atras(E, K, { dist: 8, alt: 3.6, lado: -2.5, miraAlt: 2.2 }),
      gafanhotos: { x: K.x, z: K.z },
      calango: fora(K, LADOS.bercario - 60, 3.5),
      gaviao: { x: K.x, y: chao(K.x, K.z) + 9, z: K.z, ...fora(K, LADOS.bercario + 150, 3) },
      d: [
        { especie: 'elis', idade: 1, ...E, alvo: K, pose: 'parado' },
        { especie: 'cristal', idade: 1, ...fora(K, LADOS.bercario - 20, 5.5), alvo: E, pose: 'parado' },
      ],
      fov: 55,
    };
  }
  {
    // A boca do tubo de lava, com o ovo do cristal lá dentro, e o lombo do tubo subindo a encosta.
    const T = TUBO;
    const E = fora(T, LADOS.tubo, 8);
    V.tubo = {
      foco: { ...T, y: T.y },
      ...atras(E, T, { dist: 9, alt: 4.5, lado: 4, miraAlt: 2, yAlvo: T.y }),
      d: [
        { especie: 'elis', idade: 1, ...E, alvo: T, pose: 'parado' },
        { especie: 'cristal', idade: 1, ...fora(T, LADOS.tubo + 38, 6.5), alvo: E, pose: 'parado' },
      ],
      fov: 55,
    };
  }
  {
    // A casinha de gelo pronta na encosta da sombra, com os fardos que sobraram.
    const K = CASINHA;
    const E = fora(K, LADOS.sombra + 40, 6);
    const base = {
      foco: { ...K, y: chao(K.x, K.z) },
      ...atras(fora(K, LADOS.sombra, 6), K, { dist: 6, alt: 3, lado: -3.5, miraAlt: 1.3 }),
      d: [
        { especie: 'elis', idade: 1, ...E, alvo: K, pose: 'parado' },
        { especie: 'gelo', idade: 1, ...fora(K, LADOS.sombra - 55, 4.6), alvo: E, pose: 'parado' },
      ],
      fov: 52,
    };
    V.casinha = { ...base, casinha: { palha: true } };
    V['casinha-blocos'] = { ...base, casinha: { palha: false }, d: [...base.d.slice(0, 1), { ...base.d[1], pose: 'carregando', carrega: 'gelo' }] };
  }
  {
    // Fim da tarde: a tartaruga botando no ninho, o rastro dela desde a água. A câmera olha da terra para o mar.
    const N = NINHO_TARTARUGA;
    const doMar = fora(N, N.rumoDoMar, 13);
    const E = fora(N, N.rumoDoMar + 180 - 35, 6.5);
    V.tartaruga = {
      foco: { ...N, y: chao(N.x, N.z) },
      ...atras(fora(N, N.rumoDoMar + 180, 7), N, { dist: 5, alt: 3.6, lado: 2, miraAlt: -0.6 }),
      hora: 'tarde',
      tartaruga: { ...N, alvo: { x: 2 * N.x - doMar.x, z: 2 * N.z - doMar.z } },
      rastro: doMar,
      d: [
        { especie: 'elis', idade: 1, ...E, alvo: N, pose: 'parado' },
        { especie: 'lua', idade: 1, ...fora(N, N.rumoDoMar + 180 + 50, 6), alvo: N, pose: 'parado' },
      ],
      fov: 55,
    };
  }
  {
    // Noite de Lua cheia: as tartaruguinhas descem a praia seguindo o caminho de luz que ela faz,
    // voando baixo por cima do mar com a Luz da lua. O dragão-lua e o filhote dele ficam na areia.
    const N = NINHO_TARTARUGA;
    const ang = N.rumoDoMar * GRAU;
    const mar = fora(N, N.rumoDoMar, 34);
    const camP = fora(N, N.rumoDoMar + 160, 4);
    V.tartaruguinhas = {
      foco: { ...N, y: chao(N.x, N.z) },
      cam: { ...camP, y: chao(camP.x, camP.z) + 1.9 }, mira: { x: mar.x, y: 2.2, z: mar.z },
      hora: 'noite', luaCheia: 19.6,
      ninhoFechado: true,
      filhotes: Array.from({ length: 10 }, (_, i) => {
        const t = 0.1 + (i / 10) * 0.85;
        const lado = (((i * 5) % 7) - 3) * 0.45;
        return { x: N.x + Math.cos(ang) * t * 9 - Math.sin(ang) * lado, z: N.z + Math.sin(ang) * t * 9 + Math.cos(ang) * lado };
      }),
      luz: { de: fora(N, N.rumoDoMar, 7), para: mar },
      d: [
        { especie: 'elis', idade: 1, ...fora(N, N.rumoDoMar, 15), y: 2.6, alvo: fora(N, N.rumoDoMar, 60), pose: 'planando', brilho: 1, luz: 0xcfe0ff },
        { especie: 'lua', idade: 1, ...fora(N, N.rumoDoMar - 70, 4), alvo: mar, pose: 'parado', brilho: 0.6 },
        { especie: 'lua', idade: 0, ...fora(N, N.rumoDoMar - 45, 2.6), alvo: mar, pose: 'parado', brilho: 0.6 },
      ],
      fov: 58,
    };
  }
  V.geral = {
    foco: { x: C.x, y: 0, z: C.z },
    cam: { x: C.x + 150, y: 190, z: C.z - 210 }, mira: { x: C.x - 5, y: 0, z: C.z + 10 },
    d: [],
    fov: 45,
  };
  return V;
}

const TODAS = montarVistas();
const V = TODAS[vista] ?? TODAS.piscina;
const hora = url.get('hora') || V.hora || 'dia';
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('mundo'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const cena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(V.fov, 1, 0.3, 4000);
const ceu = criarCeu(cena, { hora });
if (V.luaCheia) ceu.atualizarTempo(V.luaCheia, 9); // dia 9: Lua cheia (faseDaLua = 2); 19,6 h: a Lua baixa, sobre o mar
const foco = new THREE.Vector3(V.foco.x, V.foco.y ?? chao(V.foco.x, V.foco.z), V.foco.z);

const espalhar = criarEspalhamento(cena);
const lugares = criarLugares(cena);
criarTerreno(cena, foco, vista === 'geral' ? { detalheFixo: 4 } : {});
const agua = criarAgua(cena, { foco, imediato: true, hora });
const relva = criarRelva(cena);
criarIlhaNovaCena(cena); // fumarolas, lago e riacho da fase 3 (o que o jogo já monta)
if (V.submerso) ceu.definirSubmerso(true);

const pecas = new THREE.Group();
cena.add(pecas);
const sombrear = o => o.traverse((m) => { if (m.isMesh) { m.castShadow = m.castShadow ?? true; m.receiveShadow = true; } });
const por = (o, x, y, z, giro = 0) => { o.position.set(x, y, z); o.rotation.y = giro; pecas.add(o); return o; };

// ---- O berçário com os 4 ovos que esperam a Parte 2 (os 3 da Parte 1 já chocaram) ----
const ovosNoBercario = ['gelo', 'agua', 'cristal', 'lua'].filter(e => !(vista === 'piscina' && e === 'agua') && !(vista === 'tubo' && e === 'cristal')
  && !(vista.startsWith('casinha') && e === 'gelo'));
{
  const y0 = chao(B.x, B.z);
  const doMar = fora(B, LADOS.bercario, 30);
  por(bercario({ ovos: ovosNoBercario, giro: Math.atan2(doMar.x - B.x, doMar.z - B.z), relevo: relevoEm(B.x, B.z) }), B.x, y0, B.z);
}

// ---- Cap. 4 ----
{
  const y0 = fundo(VIVEIRO.x, VIVEIRO.z);
  por(viveiroDeCorais({ fundo: -y0, mudas: marcas.includes('recife') ? 4 : 12 }), VIVEIRO.x, y0, VIVEIRO.z, VIVEIRO.giro);
}
PEDRAS.forEach((p, i) => {
  const y0 = fundo(p.x, p.z);
  // com a marca `recife`, as 5 primeiras boas têm muda (as do Aventura); na vista `recife`, só a que ela prendeu
  const presa = (marcas.includes('recife') && BOAS.slice(0, 5).includes(i)) || (V.presa ?? []).includes(i);
  por(pedraDoRecife({ comMuda: presa, i }), p.x, y0, p.z, i * 1.3).scale.setScalar(1.5);
  if (!marcas.includes('recife') && !presa) por(colunaDeBolhas(-y0, i), p.x, y0, p.z);
});
for (const [i, p] of (V.algas ?? []).entries()) {
  for (let k = 0; k < 3; k += 1) {
    const q = { x: p.x + Math.cos(k * 2.1 + i) * 2.6, z: p.z + Math.sin(k * 2.1 + i) * 2.6 };
    por(alga(), q.x, fundo(q.x, q.z), q.z, k).scale.setScalar(0.8);
  }
}
if (marcas.includes('recife')) {
  por(piscinaNatural({ raio: PISCINA.raio, y0: fundo(PISCINA.x, PISCINA.z), relevo: relevoEm(PISCINA.x, PISCINA.z, fundo) }), PISCINA.x, fundo(PISCINA.x, PISCINA.z), PISCINA.z);
  for (let i = 0; i < 6; i += 1) {
    const a = i * 1.1;
    const p = criarBicho('peixe-palhaco');
    p.raiz.scale.setScalar(0.9);
    por(p.raiz, PISCINA.x + Math.cos(a) * (1 + (i % 3)), -0.45, PISCINA.z + Math.sin(a) * (1 + (i % 3)), a + Math.PI / 2);
  }
}
if (V.ovo) {
  const r = rocha(0x5a504c);
  r.scale.set(0.9, 0.45, 0.8);
  por(r, V.ovo.x, fundo(V.ovo.x, V.ovo.z), V.ovo.z);
  const o = ovoDaEspecie('agua', 0.95);
  o.rotation.z = 0.5;
  por(o, V.ovo.x - 0.1, 0.1, V.ovo.z);
}

// ---- Cap. 5 ----
{
  const K = CAPINZAL;
  if (V.gafanhotos) {
    const g = por(nuvemDeGafanhotos(8, 1.8), V.gafanhotos.x, chao(V.gafanhotos.x, V.gafanhotos.z) + 0.1, V.gafanhotos.z);
    g.scale.setScalar(1.6);
  }
  if (V.calango) {
    const pedra = rocha(0x6f6863);
    pedra.scale.set(1.3, 0.7, 1.1);
    por(pedra, V.calango.x, chao(V.calango.x, V.calango.z) - 0.1, V.calango.z);
    const c = criarBicho('calango');
    c.raiz.scale.setScalar(1.3);
    por(c.raiz, V.calango.x, chao(V.calango.x, V.calango.z) + 0.55, V.calango.z, giroPara(V.calango.x, V.calango.z, K.x, K.z));
  }
  if (V.gaviao) {
    const g = criarBicho('gaviao');
    g.raiz.scale.setScalar(1.6);
    por(g.raiz, V.gaviao.x, V.gaviao.y, V.gaviao.z, 2.2);
    V.bichosAnimados = [['gaviao', g]];
  }
}
{
  const T = TUBO;
  const y0 = T.y;
  // a boca olha para fora da ilha (+z do grupo → o rumo do lado `tubo`)
  por(bocaDoTubo({ largura: T.largura, comprimento: T.comprimento }), T.x, T.y, T.z, T.giro);
  if (vista === 'tubo') {
    const dentro = fora(T, LADOS.tubo + 180, 3.2);
    const o = ovoDaEspecie('cristal', 1.0);
    por(o, dentro.x, y0 - 0.1, dentro.z);
    const luz = new THREE.PointLight(0xd6b8ff, 18, 9, 1.6);
    por(luz, dentro.x, y0 + 0.9, dentro.z);
  }
}

// ---- Cap. 6 ----
{
  const K = CASINHA;
  const y0 = chao(K.x, K.z);
  const giro = Math.atan2(Math.cos(LADOS.sombra * GRAU), Math.sin(LADOS.sombra * GRAU)); // porta para fora (sul)
  if (V.casinha || marcas.includes('casinha')) {
    const palha = V.casinha ? V.casinha.palha : true;
    por(casinhaDeGelo({ raio: K.raio, blocos: 4, palha, giro, relevo: relevoEm(K.x, K.z) }), K.x, y0, K.z);
    // samambaias em volta: elas gostam da sombra e da umidade do lado sul
    [[LADOS.sombra + 150, 4.2], [LADOS.sombra + 200, 3.6], [LADOS.sombra - 140, 4.5], [LADOS.sombra + 175, 6.5]].forEach(([a, d], i) => {
      const p = fora(K, a, d);
      por(samambaia(), p.x, chao(p.x, p.z) - 0.05, p.z, i * 1.9).scale.setScalar(1.1);
    });
  }
  if (V.casinha) {
    [[LADOS.sombra + 100, 3.4, 0.4], [LADOS.sombra + 115, 3.6, 1.6]].forEach(([a, d, g]) => {
      const p = fora(K, a, d);
      if (V.casinha.palha) por(fardoDePalha(), p.x, chao(p.x, p.z), p.z, g);
    });
    if (!V.casinha.palha) {
      const p = fora(K, LADOS.sombra - 60, 3.2);
      por(blocoDeGelo(), p.x, chao(p.x, p.z), p.z, 0.3);
    }
  }
  // o capim seco (a palha) no alto do lado do sol
  for (let i = 0; i < 14; i += 1) {
    const a = i * 2.4;
    const r = CAPIM_SECO.raio * Math.sqrt((i + 0.5) / 14);
    const x = CAPIM_SECO.x + Math.cos(a) * r;
    const z = CAPIM_SECO.z + Math.sin(a) * r;
    por(capimSeco(), x, chao(x, z) - 0.05, z, a).scale.setScalar(1.6);
  }
}

// ---- Cap. 7 ----
{
  const N = NINHO_TARTARUGA;
  const y0 = chao(N.x, N.z);
  if (V.tartaruga || V.ninhoFechado || marcas.includes('tartarugas')) {
    por(ninhoDeTartaruga({ aberto: Boolean(V.tartaruga), relevo: relevoEm(N.x, N.z) }), N.x, y0, N.z);
  }
  if (V.rastro) {
    const giro = Math.atan2(N.x - V.rastro.x, N.z - V.rastro.z); // o −z do rastro aponta para o mar
    por(rastroDeTartaruga(Math.hypot(V.rastro.x - N.x, V.rastro.z - N.z), relevoEm(N.x, N.z), giro), N.x, y0, N.z);
  }
  if (V.tartaruga) {
    const t = criarBicho('tartaruga-marinha');
    const tras = fora(N, N.rumoDoMar + 180, 0.5);
    t.raiz.scale.setScalar(1.5);
    por(t.raiz, tras.x, chao(tras.x, tras.z) + 0.05, tras.z, giroPara(N.x, N.z, V.tartaruga.alvo.x, V.tartaruga.alvo.z));
  }
  if (V.filhotes) {
    V.filhotes.forEach((f, i) => {
      const t = criarBicho('tartaruga-marinha');
      t.raiz.scale.setScalar(0.34);
      por(t.raiz, f.x, chao(f.x, f.z) + 0.02, f.z, Math.atan2(Math.cos(N.rumoDoMar * GRAU), Math.sin(N.rumoDoMar * GRAU)) + Math.sin(i * 1.7) * 0.35);
    });
  }
  if (V.luz) {
    const L = caminhoDeLuz(Math.hypot(V.luz.para.x - V.luz.de.x, V.luz.para.z - V.luz.de.z), 7);
    por(L, V.luz.de.x, 0, V.luz.de.z, Math.atan2(V.luz.de.x - V.luz.para.x, V.luz.de.z - V.luz.para.z));
  }
}
sombrear(pecas);

// ---- Os dragões ----
const dragoes = V.d.map((d) => {
  const dragao = montarDragao({ especie: d.especie, idade: d.idade });
  dragao.raiz.position.set(d.x, d.y ?? chao(d.x, d.z), d.z);
  dragao.raiz.rotation.y = d.alvo ? giroPara(d.x, d.z, d.alvo.x, d.alvo.z) : (d.giro ?? 0);
  if (d.brilho) definirBrilhoLua(dragao, d.brilho);
  if (d.luz) {
    // a Luz da lua: ela clareia a areia e o mar em volta (é o que as tartaruguinhas seguem)
    const l = new THREE.PointLight(d.luz, 60, 30, 1.4);
    l.position.set(0, 1, 0);
    dragao.raiz.add(l);
  }
  if (d.carrega) {
    const o = d.carrega === 'coral' ? mudaDeCoral(1) : blocoDeGelo();
    o.scale.setScalar(d.carrega === 'coral' ? 2 : 1);
    o.position.set(0, d.carrega === 'coral' ? 0.9 : 0.75, 1.15);
    dragao.raiz.add(o);
  }
  cena.add(dragao.raiz);
  return { dragao, ...d };
});

camera.position.set(V.cam.x, V.cam.y, V.cam.z);
if (!V.submerso) camera.position.y = Math.max(camera.position.y, alturaDoTerreno(camera.position.x, camera.position.z) + 1.5);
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
  const [d0] = V.d;
  montarTela(url.get('tela'), {
    nivel: url.get('nivel') || 'aventura',
    profundidade: d0 ? Math.round(profundidade(d0.x, d0.z) * 10) / 10 : 0,
    temperatura: Number(url.get('temperatura') ?? 4),
    quadrado: d0 ? quadradoDe(d0.x, d0.z) : 'C7',
  });
}

window.__cena = { renderer, cena, camera, dragoes, bercario: B, pedras: PEDRAS, PISCINA, TUBO, CASINHA, NINHO_TARTARUGA, pontoNoLado };
let quadros = 0;
renderer.setAnimationLoop((ms) => {
  const t = parado ? 0.97 : ms / 1000;
  for (const { dragao, pose } of dragoes) aplicarPose(dragao, pose, t, { inclinacao: pose === 'planando' ? 0.12 : 0, noAr: pose === 'planando' || pose === 'voando' });
  for (const [id, b] of V.bichosAnimados ?? []) animarBicho(id, b, t);
  espalhar.atualizar(camera.position, { mostrarTudo: vista === 'geral' });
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
