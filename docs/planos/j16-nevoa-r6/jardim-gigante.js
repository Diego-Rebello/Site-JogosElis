// jardim-gigante.js — o Jardim Gigante definitivo, em números (PURO).
//
// Referência R6 do “Além da névoa”. O jogo copia este arquivo para Games/ilhas-dos-dragoes/ (Etapa N3A).
//
// INVARIANTES:
// - Centro (1695, -395), raio 175, semente 9241.
// - O farol fica exatamente no centro (1695, -395), dando rumo de 135,00° até a Ilha do Dragão-Névoa (2110, 20).
// - Colmeia em (1670, -395); 9 flores da dança em rumos separados por exatamente 40,0° a partir da colmeia.
// - Todos os caules de FLORES_DO_JARDIM ficam a >= 10,5 m entre si (o dragão adulto tem 8 m de envergadura).

import { FUNDO_DO_MAR, limitar, passoSuave, ruidoFractal } from '../../../Games/ilhas-dos-dragoes/mundo.js';

export const JARDIM_GIGANTE = Object.freeze({
  id: 'jardim',
  nome: 'Jardim Gigante',
  bioma: 'jardim',
  forma: 'nova',
  x: 1695,
  z: -395,
  raio: 175,
  altura: 34,
  semente: 9241,
});

/** `nome` concorda com “flor”; `masc`, com “pólen” e “botão”. */
export const CORES_FLORES = Object.freeze({
  amarelo: Object.freeze({ id: 'amarelo', nome: 'amarela', masc: 'amarelo', hex: 0xf6c945, css: '#f6c945' }),
  rosa: Object.freeze({ id: 'rosa', nome: 'rosa', masc: 'rosa', hex: 0xf26b9a, css: '#f26b9a' }),
  roxo: Object.freeze({ id: 'roxo', nome: 'roxa', masc: 'roxo', hex: 0x9b6be8, css: '#9b6be8' }),
  coral: Object.freeze({ id: 'coral', nome: 'coral', masc: 'coral', hex: 0xf4844b, css: '#f4844b' }),
});

export const ORDEM_CORES_FLORES = Object.freeze(['amarelo', 'rosa', 'roxo', 'coral']);

export const LUGARES_JARDIM = Object.freeze({
  farol: Object.freeze({ x: 1695, z: -395, raio: 12, altura: 6.2 }),
  colmeia: Object.freeze({ x: 1670, z: -395, raio: 9, altura: 6.0 }),
  posto: Object.freeze({ x: 1640, z: -355, raio: 10, altura: 6.0 }),
  florDaNoite: Object.freeze({ x: 1742, z: -445, raio: 10, altura: 6.4 }),
  moita: Object.freeze({ x: 1683, z: -389, raio: 6, altura: 6.1 }),
  fujao: Object.freeze({ x: 1690, z: -386, raio: 6, altura: 6.1 }),
  rabo: Object.freeze({ x: 1728, z: -362, raio: 24, altura: 6.0 }),
  florPresente: Object.freeze({ x: 1745, z: -351, raio: 5, altura: 6.0 }),
});

const COLMEIA = LUGARES_JARDIM.colmeia;
const pontoNoRumo = (origem, rumoGraus, dist) => {
  const rad = (rumoGraus * Math.PI) / 180;
  return {
    x: Number((origem.x + Math.sin(rad) * dist).toFixed(1)),
    z: Number((origem.z - Math.cos(rad) * dist).toFixed(1)),
  };
};

/**
 * As 9 flores da dança das abelhas (N3B / W10):
 * 3 boas (com néctar) e 6 parecidas (sem néctar), separadas por exatamente 40° a partir da colmeia.
 */
export const FLORES_DANCA = Object.freeze([
  Object.freeze({ id: 'flor-1', boa: true, ordem: 1, rumo: 290, distancia: 40, tempoSeg: 1.0, cor: 'amarelo', altura: 6.4, ...pontoNoRumo(COLMEIA, 290, 40) }),
  Object.freeze({ id: 'flor-2', boa: true, ordem: 2, rumo: 170, distancia: 80, tempoSeg: 2.0, cor: 'rosa', altura: 6.8, ...pontoNoRumo(COLMEIA, 170, 80) }),
  Object.freeze({ id: 'flor-3', boa: true, ordem: 3, rumo: 50, distancia: 120, tempoSeg: 3.0, cor: 'roxo', altura: 7.2, ...pontoNoRumo(COLMEIA, 50, 120) }),
  Object.freeze({ id: 'danca-falsa-1', boa: false, rumo: 10, distancia: 40, tempoSeg: 1.0, cor: 'amarelo', altura: 6.0, ...pontoNoRumo(COLMEIA, 10, 40) }),
  Object.freeze({ id: 'danca-falsa-2', boa: false, rumo: 250, distancia: 40, tempoSeg: 1.0, cor: 'amarelo', altura: 6.0, ...pontoNoRumo(COLMEIA, 250, 40) }),
  Object.freeze({ id: 'danca-falsa-3', boa: false, rumo: 210, distancia: 80, tempoSeg: 2.0, cor: 'rosa', altura: 6.4, ...pontoNoRumo(COLMEIA, 210, 80) }),
  Object.freeze({ id: 'danca-falsa-4', boa: false, rumo: 330, distancia: 80, tempoSeg: 2.0, cor: 'rosa', altura: 6.4, ...pontoNoRumo(COLMEIA, 330, 80) }),
  Object.freeze({ id: 'danca-falsa-5', boa: false, rumo: 90, distancia: 120, tempoSeg: 3.0, cor: 'roxo', altura: 6.6, ...pontoNoRumo(COLMEIA, 90, 120) }),
  Object.freeze({ id: 'danca-falsa-6', boa: false, rumo: 130, distancia: 120, tempoSeg: 3.0, cor: 'roxo', altura: 6.6, ...pontoNoRumo(COLMEIA, 130, 120) }),
]);

/**
 * 8 flores abertas doadoras de pólen (2 por cor), usadas na etapa `polen` (N3C).
 * Todas >= 10,5 m de qualquer outra flor.
 */
export const FLORES_DOADORAS = Object.freeze([
  Object.freeze({ id: 'doadora-amarelo-1', cor: 'amarelo', x: 1656, z: -418, altura: 5.8 }),
  Object.freeze({ id: 'doadora-amarelo-2', cor: 'amarelo', x: 1606, z: -362, altura: 5.6 }),
  Object.freeze({ id: 'doadora-rosa-1', cor: 'rosa', x: 1672, z: -348, altura: 6.2 }),
  Object.freeze({ id: 'doadora-rosa-2', cor: 'rosa', x: 1612, z: -410, altura: 5.9 }),
  Object.freeze({ id: 'doadora-roxo-1', cor: 'roxo', x: 1716, z: -454, altura: 6.4 }),
  Object.freeze({ id: 'doadora-roxo-2', cor: 'roxo', x: 1658, z: -482, altura: 6.1 }),
  Object.freeze({ id: 'doadora-coral-1', cor: 'coral', x: 1732, z: -395, altura: 6.0 }),
  Object.freeze({ id: 'doadora-coral-2', cor: 'coral', x: 1692, z: -292, altura: 6.3 }),
]);

/**
 * 12 botões de missão (N3C):
 * - 8 comuns (`espinhos: false`): 2 de cada cor (amarelo, rosa, roxo, coral).
 * - 4 altos com espinhos (`espinhos: true`): 1 de cada cor, todos a 14–20 m do posto do dragão-nuvem
 *   `(1640, -355)` e >= 11 m entre si (no Desafio só abrem com Rajada em dupla).
 */
export const BOTOES_JARDIM = Object.freeze([
  // 8 comuns
  Object.freeze({ id: 'botao-1', cor: 'amarelo', espinhos: false, x: 1648, z: -444, altura: 5.0 }),
  Object.freeze({ id: 'botao-2', cor: 'amarelo', espinhos: false, x: 1608, z: -436, altura: 5.4 }),
  Object.freeze({ id: 'botao-3', cor: 'rosa', espinhos: false, x: 1658, z: -318, altura: 5.2 }),
  Object.freeze({ id: 'botao-4', cor: 'rosa', espinhos: false, x: 1702, z: -326, altura: 5.5 }),
  Object.freeze({ id: 'botao-5', cor: 'roxo', espinhos: false, x: 1698, z: -468, altura: 5.8 }),
  Object.freeze({ id: 'botao-6', cor: 'roxo', espinhos: false, x: 1720, z: -492, altura: 5.6 }),
  Object.freeze({ id: 'botao-7', cor: 'amarelo', espinhos: false, x: 1756, z: -414, altura: 5.3 }),
  Object.freeze({ id: 'botao-8', cor: 'rosa', espinhos: false, x: 1712, z: -288, altura: 5.7 }),
  // 4 altos com espinhos (a 14–20 m de posto (1640, -355), >= 11 m entre si)
  Object.freeze({ id: 'botao-9', cor: 'amarelo', espinhos: true, x: 1622, z: -355, altura: 7.4 }),
  Object.freeze({ id: 'botao-10', cor: 'rosa', espinhos: true, x: 1640, z: -337, altura: 7.8 }),
  Object.freeze({ id: 'botao-11', cor: 'roxo', espinhos: true, x: 1658, z: -361, altura: 7.6 }),
  Object.freeze({ id: 'botao-12', cor: 'coral', espinhos: true, x: 1626, z: -370, altura: 8.0 }),
]);

/** Curva de 40 m de flores amassadas (o desenho do rabo do Dragão-Névoa, visto de cima — N3E). */
export const CURVA_DO_RABO = Object.freeze([
  Object.freeze([1710, -372]),
  Object.freeze([1716, -366]),
  Object.freeze([1722, -361]),
  Object.freeze([1729, -358]),
  Object.freeze([1736, -355]),
  Object.freeze([1742, -352]),
  Object.freeze([1745, -351]),
]);

/** Posição de frutos gigantes que aparecem quando o jardim abre (N3D). */
export const FRUTOS_JARDIM = Object.freeze([
  Object.freeze({ id: 'fruto-1', cor: 'amarelo', x: 1638, z: -424, escala: 1.0 }),
  Object.freeze({ id: 'fruto-2', cor: 'rosa', x: 1682, z: -326, escala: 1.15 }),
  Object.freeze({ id: 'fruto-3', cor: 'coral', x: 1744, z: -392, escala: 1.05 }),
  Object.freeze({ id: 'fruto-4', cor: 'roxo', x: 1712, z: -468, escala: 1.1 }),
  Object.freeze({ id: 'fruto-5', cor: 'amarelo', x: 1613, z: -390, escala: 0.95 }),
]);

const C = JARDIM_GIGANTE;

/** Platôs suaves para os lugares principais do Jardim Gigante. */
const PLATOS = Object.freeze([
  [LUGARES_JARDIM.farol.x, LUGARES_JARDIM.farol.z, 14, 26, LUGARES_JARDIM.farol.altura],
  [LUGARES_JARDIM.colmeia.x, LUGARES_JARDIM.colmeia.z, 12, 22, LUGARES_JARDIM.colmeia.altura],
  [LUGARES_JARDIM.posto.x, LUGARES_JARDIM.posto.z, 14, 26, LUGARES_JARDIM.posto.altura],
  [LUGARES_JARDIM.florDaNoite.x, LUGARES_JARDIM.florDaNoite.z, 12, 22, LUGARES_JARDIM.florDaNoite.altura],
  [LUGARES_JARDIM.rabo.x, LUGARES_JARDIM.rabo.z, 24, 38, LUGARES_JARDIM.rabo.altura],
  [1790, -395, 10, 22, 6.6],
]);

/** Altura do chão do Jardim Gigante em (x, z); −Infinity longe dele. */
export function alturaDoJardimGigante(x, z) {
  const dx = x - C.x;
  const dz = z - C.z;
  const d = Math.hypot(dx, dz) / C.raio;
  if (d > 1.15) return -Infinity;
  const n = ruidoFractal(x / 72, z / 72, { semente: C.semente });
  const nFino = ruidoFractal(x / 22, z / 22, { oitavas: 3, semente: C.semente + 13 });
  const dI = d * (1 + n * 0.08);
  const costa = 1 - passoSuave(0.76, 1.0, dI);

  // Vale plano e acolhedor com colinas baixinhas nas bordas
  let h = 6.2 + n * 2.2 + nFino * 0.7;
  const anelColina = Math.exp(-(((dI - 0.68) / 0.14) ** 2)) * (0.65 + 0.35 * Math.sin(Math.atan2(dz, dx) * 3 + 0.8));
  h += 9.5 * anelColina;
  // Suaviza o centro para as flores e a colmeia
  h += (6.0 - h) * (1 - passoSuave(0.32, 0.58, d));

  h = h * costa + (FUNDO_DO_MAR * 0.52) * (1 - costa);

  for (const [px, pz, rInterno, rExterno, alt] of PLATOS) {
    const dp = Math.hypot(x - px, z - pz);
    if (dp < rExterno) {
      const w = 1 - passoSuave(rInterno, rExterno, dp);
      h += (alt - h) * w;
    }
  }
  return h;
}

export const COR_JARDIM = Object.freeze({
  fundo: 0x6ec7bd,
  areia: 0xf2e4be,
  areiaEscura: 0xdfcb9a,
  grama: 0x6ebf56,
  gramaClara: 0x8fd669,
  gramaEscura: 0x4b9946,
  musgo: 0x3b8444,
  pedra: 0xcfc4ac,
});

/** Cor de um triângulo do chão do Jardim Gigante. */
export function corDoJardimGigante(x, y, z, s, n) {
  const K = COR_JARDIM;
  if (y < -0.6) return K.fundo;
  if (y < 2.2 + n * 0.6) return n > 0.35 ? K.areiaEscura : K.areia;
  if (s > 0.75) return K.pedra;
  if (n > 0.28) return K.gramaClara;
  if (n > -0.15) return K.grama;
  return n > -0.45 ? K.gramaEscura : K.musgo;
}

/** Distância mínima ao segmento do rabo (mantém o desenho limpo de caules em cima dele). */
export function distanciaAoRabo(x, z) {
  let melhor = Infinity;
  for (let i = 0; i < CURVA_DO_RABO.length - 1; i += 1) {
    const [ax, az] = CURVA_DO_RABO[i];
    const [bx, bz] = CURVA_DO_RABO[i + 1];
    const vx = bx - ax;
    const vz = bz - az;
    const lenSq = vx * vx + vz * vz || 1;
    const t = limitar(((x - ax) * vx + (z - az) * vz) / lenSq, 0, 1);
    melhor = Math.min(melhor, Math.hypot(x - (ax + vx * t), z - (az + vz * t)));
  }
  return melhor;
}

/** Gera a lista determinística de todas as flores gigantes da ilha, com todos os caules a >= 10,5 m. */
function gerarFloresDoJardim() {
  const fixas = [
    ...FLORES_DANCA.map(f => ({
      id: f.id, papel: 'danca', boa: f.boa, cor: f.cor, x: f.x, z: f.z, altura: f.altura,
      abertaInicial: true, espinhos: false,
    })),
    ...FLORES_DOADORAS.map(f => ({
      id: f.id, papel: 'doadora', cor: f.cor, x: f.x, z: f.z, altura: f.altura,
      abertaInicial: true, espinhos: false,
    })),
    ...BOTOES_JARDIM.map(b => ({
      id: b.id, papel: 'botao', cor: b.cor, x: b.x, z: b.z, altura: b.altura,
      abertaInicial: false, espinhos: b.espinhos,
    })),
  ];

  const ocupados = [...fixas];
  const livres = [
    [LUGARES_JARDIM.farol.x, LUGARES_JARDIM.farol.z, 15],
    [LUGARES_JARDIM.colmeia.x, LUGARES_JARDIM.colmeia.z, 14],
    [LUGARES_JARDIM.posto.x, LUGARES_JARDIM.posto.z, 12],
    [LUGARES_JARDIM.florDaNoite.x, LUGARES_JARDIM.florDaNoite.z, 16],
    [LUGARES_JARDIM.moita.x, LUGARES_JARDIM.moita.z, 10],
    [LUGARES_JARDIM.fujao.x, LUGARES_JARDIM.fujao.z, 10],
  ];

  // Sorteio determinístico em anel ao redor do jardim para flores decorativas de fundo
  let seed = 92413;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  let nFundo = 0;
  for (let i = 0; i < 1800 && nFundo < 46; i += 1) {
    const ang = rand() * Math.PI * 2;
    const r = 36 + Math.sqrt(rand()) * (C.raio * 0.72 - 36);
    const x = Number((C.x + Math.cos(ang) * r).toFixed(1));
    const z = Number((C.z + Math.sin(ang) * r).toFixed(1));
    const y = alturaDoJardimGigante(x, z);
    if (y < 3.4 || y > 10.5) continue;
    const s = Math.hypot(alturaDoJardimGigante(x + 1, z) - alturaDoJardimGigante(x - 1, z), alturaDoJardimGigante(x, z + 1) - alturaDoJardimGigante(x, z - 1)) / 2;
    if (s > 0.35) continue;
    if (livres.some(([lx, lz, lr]) => Math.hypot(x - lx, z - lz) < lr)) continue;
    if (distanciaAoRabo(x, z) < 12) continue;
    if (ocupados.some(o => Math.hypot(x - o.x, z - o.z) < 11.2)) continue;
    const cor = ORDEM_CORES_FLORES[Math.floor(rand() * ORDEM_CORES_FLORES.length)];
    const altura = Number((4.4 + rand() * 3.2).toFixed(2));
    const flor = {
      id: `fundo-${nFundo}`,
      papel: 'fundo',
      cor,
      x,
      z,
      altura,
      abertaInicial: false,
      espinhos: false,
      giro: Number((rand() * Math.PI * 2).toFixed(2)),
    };
    ocupados.push(flor);
    nFundo += 1;
  }
  return Object.freeze(ocupados.map(f => Object.freeze(f)));
}

export const FLORES_DO_JARDIM = gerarFloresDoJardim();

/** A ilha pronta para mundo.js → definirIlhasExtras([..., jardimGigante()]). */
export function jardimGigante() {
  return Object.freeze({
    ...JARDIM_GIGANTE,
    altura: alturaDoJardimGigante,
    cor: corDoJardimGigante,
  });
}
