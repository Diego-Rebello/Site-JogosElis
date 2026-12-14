// cena.js — referência da Ilha Misteriosa (PLANO-J16-EXPANSAO.md), montada com os módulos do jogo.
// Vistas: prologo, nasce, chegada, bercario, ovos, choca, filhotes, voo-junto, santuario, chuva, terra, coco, verde, geral.
// ?parado congela (captura); ?hora=tarde|noite; ?tela=... põe uma tela do HUD por cima (telas.js).

import * as THREE from 'three';
import { alturaDoTerreno, definirIlhasExtras, inclinacao } from '../../../Games/ilhas-dos-dragoes/mundo.js';
import { criarAgua } from '../../../Games/ilhas-dos-dragoes/cena/agua.js';
import { criarCeu } from '../../../Games/ilhas-dos-dragoes/cena/ceu.js';
import { aplicarPose, criarDragao, juntarDragao } from '../../../Games/ilhas-dos-dragoes/cena/dragao.js';
import { criarEspalhamento } from '../../../Games/ilhas-dos-dragoes/cena/espalhar.js';
import { criarLugares } from '../../../Games/ilhas-dos-dragoes/cena/lugares.js';
import {
  arbustoComFlores, arvoreRedonda, denteDeLeao, palmeira, samambaia,
} from '../../../Games/ilhas-dos-dragoes/cena/pecas.js';
import { criarRelva } from '../../../Games/ilhas-dos-dragoes/cena/relva.js';
import { criarRiacho } from '../../../Games/ilhas-dos-dragoes/cena/rios.js';
import { criarTerreno } from '../../../Games/ilhas-dos-dragoes/cena/terreno.js';
import { acabarDragao, vestirDragao } from '../j16-visual-referencia/dragao-pele.js';
import {
  CHEGADA, CRATERA, FUMAROLAS, ILHA_MISTERIOSA, LADOS, LAGO_DA_CRATERA, PRAIA_DO_BERCARIO,
  RIACHO_DA_ILHA, ilhaMisteriosa, plantasDaIlha, serveParaOBercario, temperaturaDaAreia,
} from './ilha-misteriosa.js';
import { POLEIROS_SANTUARIO } from '../../../Games/ilhas-dos-dragoes/amigos.js';
import {
  ORDEM_DOS_OVOS, bercario, circuloDePedras, coco, colunaDeVapor, correnteza, fruta, fumarola, lagoDaCratera,
  marFervendo, monteDeFolhas, muda, nuvemDeChuva, sementesNoVento, terraNova,
} from './pecas-ilha.js';
import { montarTela } from './telas.js';

const url = new URLSearchParams(location.search);
const parado = url.has('parado');
const vista = url.get('vista') || 'nasce';
const hora = url.get('hora') || 'dia';
const C = ILHA_MISTERIOSA;
const GRAU = Math.PI / 180;
const noLado = (graus, d) => ({ x: C.x + Math.cos(graus * GRAU) * d * C.raio, z: C.z + Math.sin(graus * GRAU) * d * C.raio });
const chao = (x, z) => Math.max(0, alturaDoTerreno(x, z));
/** Giro (rotation.y) para o dragão olhar de (x, z) para (ax, az): o focinho do dragão aponta para +z. */
const giroPara = (x, z, ax, az) => Math.atan2(ax - x, az - z);

/** O lugar do berçário nas capturas: o ponto que serve no Aventura às 15h mais perto do meio da praia. */
function lugarDoBercario() {
  let melhor = null;
  for (let r = 0; r < 22 && !melhor; r += 0.5) {
    for (let a = 0; a < 360; a += 10) {
      const x = PRAIA_DO_BERCARIO.x + Math.cos(a * GRAU) * r;
      const z = PRAIA_DO_BERCARIO.z + Math.sin(a * GRAU) * r;
      if (serveParaOBercario(x, z, 15, 'aventura')) { melhor = { x, z }; break; }
    }
  }
  return melhor;
}

// Fase da ilha em cada vista (0 = ainda é mar; 1 = pedra; 2 = chuva; 3 = verde).
const FASE = { prologo: 0, nasce: 1, chegada: 1, bercario: 1, ovos: 1, choca: 1, filhotes: 3, 'voo-junto': 1, santuario: 1, chuva: 2, terra: 2, coco: 2, verde: 3, geral: 3 };
const fase = Number(url.get('fase') ?? FASE[vista] ?? 1);
const ilha = ilhaMisteriosa(fase);
if (ilha) definirIlhasExtras([ilha]); // ANTES de montar o chão, a água e o capim (como o jogo fará)

const B = lugarDoBercario() ?? PRAIA_DO_BERCARIO;
const doMar = noLado(LADOS.bercario, 1.3);
const meio = { x: C.x, z: C.z };
/**
 * Os círculos de terra do cap. 3 (mesma regra que o jogo usa, ver PLANO-J16-EXPANSAO 1F): no lado do
 * berçário (±40°), entre d = 0,55 e 0,9, chão entre 2 e 20 m, o mais plano possível, a 18 m ou mais das
 * fumarolas, a 12 m ou mais do berçário e do riacho e a 10 m ou mais um do outro.
 */
function circulosDeTerra(n = 3) {
  const cands = [];
  const longeDoRiacho = p => RIACHO_DA_ILHA.pontos.every(([x, z]) => Math.hypot(p.x - x, p.z - z) >= 12);
  for (let a = -40; a <= 40; a += 3) {
    for (let d = 0.55; d <= 0.9; d += 0.025) {
      const p = noLado(LADOS.bercario + a, d);
      const h = alturaDoTerreno(p.x, p.z);
      if (h < 2 || h > 20) continue;
      if (FUMAROLAS.some(f => Math.hypot(p.x - f.x, p.z - f.z) < 18)) continue;
      if (Math.hypot(p.x - B.x, p.z - B.z) < 12 || !longeDoRiacho(p)) continue;
      cands.push({ ...p, s: inclinacao(p.x, p.z) });
    }
  }
  cands.sort((a, b) => a.s - b.s);
  const escolhidos = [];
  for (const c of cands) {
    if (escolhidos.every(e => Math.hypot(e.x - c.x, e.z - c.z) >= 10)) escolhidos.push(c);
    if (escolhidos.length === n) break;
  }
  return escolhidos;
}
const CIRCULOS = circulosDeTerra(3);
const TERRA_A = CIRCULOS[0];

/**
 * Cada vista: foco, câmera (posição e mira, em coordenadas do mundo) e quem aparece.
 * d: dragões { especie, idade (0 a 1), x, z, y?, giro, pose }.
 */
function montarVistas() {
  const fum = FUMAROLAS[1];
  const ovosPerto = { x: B.x + 0.6, z: B.z + 0.6 };
  const dirMar = Math.atan2(doMar.x - B.x, doMar.z - B.z);
  // u: do berçário para o mar; p: de lado (perpendicular a u, no chão)
  const u = { x: Math.sin(dirMar), z: Math.cos(dirMar) };
  const p = { x: Math.cos(dirMar), z: -Math.sin(dirMar) };
  const filhos = ORDEM_DOS_OVOS.map((especie, i) => {
    const lado = (i - 3) * 1.9;
    const frente = 3.5 + (i % 2) * 0.9;
    return { especie, idade: 0, x: B.x + u.x * frente + p.x * lado, z: B.z + u.z * frente + p.z * lado, pose: 'parado' };
  });
  return {
    prologo: {
      foco: { x: C.x + 55, y: 24, z: C.z - 50 },
      cam: { x: C.x + 100, y: 30, z: C.z - 80 }, mira: { x: C.x, y: 16, z: C.z },
      d: [{ especie: 'elis', idade: 1, x: C.x + 62, y: 22, z: C.z - 38, alvo: meio, pose: 'planando' }],
      fov: 55,
    },
    nasce: {
      foco: { ...noLado(LADOS.bercario, 1.75), y: 42 },
      cam: { ...noLado(LADOS.bercario, 2.0), y: 50 }, mira: { x: C.x, y: 22, z: C.z },
      d: [{ especie: 'elis', idade: 1, ...noLado(LADOS.bercario - 5, 1.7), y: 44, alvo: meio, pose: 'planando' }],
      fov: 55,
    },
    chegada: (() => {
      // Câmera de jogo: atrás do dragão, um pouco de lado, olhando para onde ele olha (as fumarolas).
      const y0 = chao(CHEGADA.x, CHEGADA.z);
      const dx = fum.x - CHEGADA.x;
      const dz = fum.z - CHEGADA.z;
      const n = Math.hypot(dx, dz);
      const f = { x: dx / n, z: dz / n };
      return {
        foco: { ...CHEGADA, y: y0 },
        cam: { x: CHEGADA.x - f.x * 10 + f.z * 2.5, y: y0 + 4.6, z: CHEGADA.z - f.z * 10 - f.x * 2.5 },
        mira: { x: CHEGADA.x + f.x * 9, y: y0 + 3, z: CHEGADA.z + f.z * 9 },
        d: [{ especie: 'elis', idade: 1, ...CHEGADA, alvo: fum, pose: 'parado' }],
        fov: 52,
      };
    })(),
    bercario: {
      foco: { ...B, y: chao(B.x, B.z) },
      cam: { x: B.x + (doMar.x - B.x) * 0.16, y: chao(B.x, B.z) + 7, z: B.z + (doMar.z - B.z) * 0.16 }, mira: { x: B.x, y: chao(B.x, B.z) + 2.5, z: B.z },
      bercario: { ovos: ORDEM_DOS_OVOS },
      d: [
        { especie: 'elis', idade: 1, x: B.x + 4.5, z: B.z + 3.5, alvo: B, pose: 'parado' },
        ...ORDEM_DOS_OVOS.map((especie, i) => {
          const a = dirMar + Math.PI + (i - 3) * 0.32;
          return { especie, idade: 1, x: B.x + Math.sin(a) * 8.5, z: B.z + Math.cos(a) * 8.5, alvo: B, pose: 'parado' };
        }),
      ],
      fov: 50,
    },
    ovos: {
      foco: { ...B, y: chao(B.x, B.z) },
      cam: { x: ovosPerto.x + Math.sin(dirMar) * 5.5, y: chao(B.x, B.z) + 3.2, z: ovosPerto.z + Math.cos(dirMar) * 5.5 }, mira: { x: B.x, y: chao(B.x, B.z) + 0.4, z: B.z },
      bercario: { ovos: ORDEM_DOS_OVOS.filter(e => e !== 'brasa'), pronto: ['nuvem', 'folha'] },
      d: [],
      fov: 46,
    },
    choca: (() => {
      // O filhote do brasa acabou de sair do ovo; ele fica no terço direito da tela (o painel do nome é à esquerda).
      const f = { x: B.x + u.x * 4.2, z: B.z + u.z * 4.2 };
      const cam = { x: B.x + u.x * 9.5 + p.x * 1.2, z: B.z + u.z * 9.5 + p.z * 1.2 };
      return {
        foco: { ...B, y: chao(B.x, B.z) },
        cam: { ...cam, y: chao(B.x, B.z) + 2.4 }, mira: { x: f.x - p.x * 2.4, y: chao(f.x, f.z) + 0.5, z: f.z - p.z * 2.4 },
        bercario: { ovos: ORDEM_DOS_OVOS.filter(e => e !== 'brasa') },
        d: [{ especie: 'brasa', idade: 0, ...f, alvo: cam, pose: 'parado' }],
        fov: 46,
      };
    })(),
    santuario: (() => {
      // E no dragão-brasa, no poleiro dele no Santuário do Ninho: o balão “Brincar / Voar comigo”.
      const pol = POLEIROS_SANTUARIO.brasa;
      const a = pol.angulo * GRAU;
      const elis = { x: -18 + Math.cos(a) * 19, z: 262 + Math.sin(a) * 19 };
      const atras = { x: -Math.cos(a), z: -Math.sin(a) };
      return {
        foco: { ...elis, y: chao(elis.x, elis.z) },
        cam: { x: elis.x + atras.x * 6 + atras.z * 4.5, y: chao(elis.x, elis.z) + 3.4, z: elis.z + atras.z * 6 - atras.x * 4.5 },
        mira: { x: pol.x, y: chao(pol.x, pol.z) + 1.6, z: pol.z },
        d: [
          { especie: 'elis', idade: 1, ...elis, alvo: pol, pose: 'parado' },
          { especie: 'brasa', idade: 1, x: pol.x, z: pol.z, alvo: elis, pose: 'parado' },
        ],
        fov: 50,
      };
    })(),
    filhotes: {
      foco: { ...B, y: chao(B.x, B.z) },
      cam: { x: B.x + Math.sin(dirMar) * 11, y: chao(B.x, B.z) + 3.4, z: B.z + Math.cos(dirMar) * 11 }, mira: { x: B.x + Math.sin(dirMar) * 3.5, y: chao(B.x, B.z) + 0.9, z: B.z + Math.cos(dirMar) * 3.5 },
      bercario: { ovos: [] },
      d: filhos.map(f => ({ ...f, alvo: doMar })),
      fov: 46,
    },
    'voo-junto': (() => {
      // Câmera de perseguição: ela voa para o meio da ilha; o amigo vai ao lado, um pouco atrás e acima.
      const E = { ...noLado(LADOS.bercario + 32, 1.75), y: 26 };
      const n = Math.hypot(meio.x - E.x, meio.z - E.z);
      const f = { x: (meio.x - E.x) / n, z: (meio.z - E.z) / n };
      const lado = { x: f.z, z: -f.x };
      const A = { x: E.x - f.x * 4 + lado.x * 6, y: E.y + 1.5, z: E.z - f.z * 4 + lado.z * 6 };
      return {
        foco: E,
        cam: { x: E.x - f.x * 13 + lado.x * 2, y: E.y + 5, z: E.z - f.z * 13 + lado.z * 2 },
        mira: { x: E.x + f.x * 30, y: E.y - 4, z: E.z + f.z * 30 },
        d: [
          { especie: 'elis', idade: 1, ...E, alvo: meio, pose: 'voando' },
          { especie: 'brasa', idade: 1, ...A, alvo: meio, pose: 'planando' },
        ],
        fov: 55,
      };
    })(),
    chuva: {
      foco: { ...noLado(LADOS.riacho, 0.5), y: 60 },
      cam: { ...noLado(LADOS.riacho - 10, 1.55), y: 66 }, mira: { x: C.x, y: 50, z: C.z },
      d: [{ especie: 'nuvem', idade: 1, ...noLado(LADOS.riacho - 34, 0.95), y: 78, alvo: meio, pose: 'planando' }],
      fov: 55,
    },
    terra: (() => {
      // Cap. 3: o 1.º círculo com a terra nova da manhã seguinte (minhocas, as 3 mudas e a fruta que o
      // tucano segue) e, atrás, o 2.º círculo ainda com o monte de folhas da véspera.
      const T = TERRA_A;
      const U = CIRCULOS[1];
      const n = Math.hypot(U.x - T.x, U.z - T.z);
      const f = { x: (U.x - T.x) / n, z: (U.z - T.z) / n };
      const lado = { x: f.z, z: -f.x };
      return {
        foco: { ...T, y: chao(T.x, T.z) },
        cam: { x: T.x - f.x * 8 + lado.x * 3, y: chao(T.x, T.z) + 4.4, z: T.z - f.z * 8 + lado.z * 3 },
        mira: { x: T.x + f.x * 4, y: chao(T.x, T.z) + 0.4, z: T.z + f.z * 4 },
        d: [
          { especie: 'elis', idade: 1, x: T.x - f.x * 3 - lado.x * 5, z: T.z - f.z * 3 - lado.z * 5, alvo: T, pose: 'parado' },
          { especie: 'folha', idade: 1, x: T.x + f.x * 2 + lado.x * 5.5, z: T.z + f.z * 2 + lado.z * 5.5, alvo: T, pose: 'parado' },
        ],
        fov: 50,
      };
    })(),
    coco: (() => {
      // Cap. 3: o coco boiando na correnteza de espuma que leva até a praia do berçário.
      const P = noLado(LADOS.bercario, 0.97);
      const L = noLado(LADOS.bercario, 1.3);
      const n = Math.hypot(P.x - L.x, P.z - L.z);
      const f = { x: (P.x - L.x) / n, z: (P.z - L.z) / n };
      const lado = { x: f.z, z: -f.x };
      return {
        foco: { ...L, y: 0 },
        cam: { x: L.x - f.x * 6 + lado.x * 6, y: 5.5, z: L.z - f.z * 6 + lado.z * 6 },
        mira: { x: L.x + f.x * 16, y: 0, z: L.z + f.z * 16 },
        d: [{ especie: 'elis', idade: 1, x: L.x + f.x * 6 + lado.x * 13, y: 6, z: L.z + f.z * 6 + lado.z * 13, alvo: P, pose: 'planando' }],
        fov: 52,
      };
    })(),
    verde: {
      foco: { ...noLado(LADOS.bercario + 8, 0.82), y: 14 },
      cam: { ...noLado(LADOS.bercario + 14, 1.35), y: 46 }, mira: { x: C.x, y: 14, z: C.z },
      d: [{ especie: 'elis', idade: 1, ...noLado(LADOS.bercario + 8, 0.95), y: 18, alvo: meio, pose: 'planando' }],
      fov: 55,
    },
    geral: {
      foco: { x: C.x, y: 0, z: C.z },
      cam: { x: -120, y: 560, z: 900 }, mira: { x: -170, y: 0, z: 300 },
      d: [],
      fov: 45,
    },
  };
}

const V = montarVistas()[vista] ?? montarVistas().nasce;
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('mundo'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const cena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(V.fov, 1, 0.5, 4000);
const ceu = criarCeu(cena, { hora });
const foco = new THREE.Vector3(V.foco.x, V.foco.y ?? chao(V.foco.x, V.foco.z), V.foco.z);

const espalhar = criarEspalhamento(cena);
const lugares = criarLugares(cena);
criarTerreno(cena, foco, vista === 'geral' ? { detalheFixo: 4 } : {});
const agua = criarAgua(cena, { foco, imediato: true });
const relva = criarRelva(cena);

// ---- A ilha (peças por fase) ----
if (fase === 0) {
  const m = marFervendo(26);
  m.position.set(C.x, 0, C.z);
  cena.add(m);
}
if (fase >= 1) {
  for (const [i, f] of FUMAROLAS.entries()) {
    const y0 = chao(f.x, f.z);
    const p = fumarola(i + 1, (dx, dz) => chao(f.x + dx, f.z + dz) - y0);
    p.position.set(f.x, y0, f.z);
    cena.add(p);
  }
}
if (fase === 1) {
  const fumaca = colunaDeVapor({ altura: 55, largura: 16, n: 8, opacidade: 0.5, semente: 11 });
  fumaca.position.set(CRATERA.x, CRATERA.fundo + 2, CRATERA.z);
  cena.add(fumaca);
}
if (vista === 'chuva') {
  // O momento da chuva (cap. 2): as 3 nuvens que ela empurrou, juntas e cinzentas em cima do cone.
  [[-6, 4, 0], [10, -3, 1], [2, -14, 2]].forEach(([dx, dz, i]) => {
    const n = nuvemDeChuva(i, { altura: 34, largura: 22 });
    n.position.set(C.x + dx, 84, C.z + dz);
    cena.add(n);
  });
}
if (fase >= 2) {
  const lago = lagoDaCratera(LAGO_DA_CRATERA.raio);
  lago.position.set(LAGO_DA_CRATERA.x, LAGO_DA_CRATERA.nivel, LAGO_DA_CRATERA.z);
  cena.add(lago);
  cena.add(criarRiacho(RIACHO_DA_ILHA, alturaDoTerreno));
}
if (fase >= 3) {
  const fabrica = {
    palmeira, denteLeao: denteDeLeao, samambaia,
    arbusto: (i) => arbustoComFlores([0xff6fa8, 0xffd84d, 0x9b7bff][i % 3]),
    arvore: (i) => arvoreRedonda([0x5cb85a, 0x78c95b, 0x3f9a4a][i % 3]),
  };
  plantasDaIlha(fase).forEach((p, i) => {
    const o = fabrica[p.tipo](i);
    o.position.set(p.x, alturaDoTerreno(p.x, p.z) - 0.1, p.z);
    o.rotation.y = i * 1.7;
    o.scale.multiplyScalar(p.tipo === 'arvore' ? 0.8 : 1);
    o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    cena.add(o);
  });
}
if (vista === 'terra') {
  const T = TERRA_A;
  const y0 = chao(T.x, T.z);
  const rel = (cx, cz) => (dx, dz) => chao(cx + dx, cz + dz) - chao(cx, cz);
  const tn = terraNova(2.8, rel(T.x, T.z));
  tn.position.set(T.x, y0, T.z);
  cena.add(tn);
  const ci = circuloDePedras(2.9, rel(T.x, T.z));
  ci.position.set(T.x, y0, T.z);
  cena.add(ci);
  [['coqueiro', -1.1, 0.6], ['arvore', 0.4, -1.2], ['samambaia', 1.2, 0.9]].forEach(([tipo, dx, dz]) => {
    const m = muda(tipo);
    m.position.set(T.x + dx, chao(T.x + dx, T.z + dz) + 0.02, T.z + dz);
    cena.add(m);
  });
  const fr = fruta();
  fr.position.set(T.x - 0.3, chao(T.x - 0.3, T.z + 1.6) + 0.04, T.z + 1.6);
  cena.add(fr);
  // o 2º círculo, ainda com o monte de folhas da véspera
  const U = CIRCULOS[1];
  const c2 = circuloDePedras(2.9, rel(U.x, U.z));
  c2.position.set(U.x, chao(U.x, U.z), U.z);
  cena.add(c2);
  const mf = monteDeFolhas(1.3);
  mf.position.set(U.x, chao(U.x, U.z) - 0.05, U.z);
  cena.add(mf);
  const sv = sementesNoVento();
  sv.position.set(T.x + 1, y0 + 5, T.z - 2);
  cena.add(sv);
}
if (vista === 'coco') {
  const P = noLado(LADOS.bercario, 0.97);
  const L = noLado(LADOS.bercario, 1.28);
  const cz = correnteza(Math.hypot(L.x - P.x, L.z - P.z));
  cz.position.set(L.x, 0, L.z);
  cz.rotation.y = Math.atan2(L.x - P.x, L.z - P.z); // o −z do grupo aponta para a praia
  cena.add(cz);
  const c = coco({ boiando: true });
  const M = noLado(LADOS.bercario, 1.2);
  c.position.set(M.x, -0.1, M.z);
  cena.add(c);
}
if (V.bercario) {
  const y0 = chao(B.x, B.z);
  const b = bercario({ ...V.bercario, giro: Math.atan2(doMar.x - B.x, doMar.z - B.z), relevo: (dx, dz) => chao(B.x + dx, B.z + dz) - y0 });
  b.position.set(B.x, y0, B.z);
  b.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  cena.add(b);
}

// ---- Os dragões (pele nova do PLANO-J16-VISUAL) ----
const dragoes = V.d.map((d) => {
  const base = criarDragao({ especie: d.especie, idade: d.idade });
  const dragao = acabarDragao(juntarDragao(vestirDragao(base)));
  dragao.raiz.position.set(d.x, d.y ?? chao(d.x, d.z), d.z);
  dragao.raiz.rotation.y = d.alvo ? giroPara(d.x, d.z, d.alvo.x, d.alvo.z) : (d.giro ?? 0);
  cena.add(dragao.raiz);
  return { dragao, ...d };
});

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
  // O termômetro lê a areia debaixo do 1.º dragão às 15h (?temperatura=NN força um valor, só para capturar o Passeio).
  const [d0] = V.d;
  const leitura = d0 ? temperaturaDaAreia(d0.x, d0.z, 15) : 22;
  montarTela(url.get('tela'), {
    nivel: url.get('nivel') || 'desafio',
    temperatura: Number(url.get('temperatura') ?? leitura),
    noChao: !url.has('noAr'),
    especie: url.get('especie') || 'brasa',
  });
}

window.__cena = { renderer, cena, camera, dragoes, bercario: B, circulos: CIRCULOS };
let quadros = 0;
renderer.setAnimationLoop((ms) => {
  const t = parado ? 0.97 : ms / 1000;
  for (const { dragao, pose } of dragoes) aplicarPose(dragao, pose, t, { inclinacao: pose === 'planando' ? 0.12 : 0, noAr: pose !== 'parado' });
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
