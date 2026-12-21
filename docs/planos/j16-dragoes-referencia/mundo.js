// mundo.js — o arquipélago em números (PURO: não importa three, não toca no DOM).
//
// Referência do plano docs/planos/PLANO-J16-ILHAS-DOS-DRAGOES.md. O jogo copia este arquivo
// para Games/ilhas-dos-dragoes/mundo.js (Etapa A2) e acrescenta o que faltar, com teste.
//
// Convenções (iguais em todo o jogo):
//   1 unidade = 1 metro.  Norte = −z, Sul = +z, Leste = +x, Oeste = −x.  y = altura.
//   O nível do mar é y = 0.  O fundo do mar fica perto de y = −14.
//   A mesma função alturaDoTerreno(x, z) serve para desenhar o chão e para o dragão não
//   atravessá-lo: nunca existem duas versões do relevo.

import { centroDoQuadradoDasFolhas, folhaDe, quadradoDasFolhas } from './folhas.js';

export const LIMITE_DO_MUNDO = 780;      // raio a partir do centro da folha; além disso o vento devolve
export const ALTURA_MAXIMA_DE_VOO = 260;
export const FUNDO_DO_MAR = -14;

// ---------------------------------------------------------------------------------------------
// Ruído determinístico (sem Math.random): a mesma semente dá sempre o mesmo mundo.
// ---------------------------------------------------------------------------------------------

function hash2(ix, iz, semente) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(semente, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

const suave = t => t * t * t * (t * (t * 6 - 15) + 10);

/** Ruído de valor 2D em [−1, 1], contínuo. */
export function ruido(x, z, semente = 1) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = suave(x - ix);
  const fz = suave(z - iz);
  const a = hash2(ix, iz, semente);
  const b = hash2(ix + 1, iz, semente);
  const c = hash2(ix, iz + 1, semente);
  const d = hash2(ix + 1, iz + 1, semente);
  return ((a + (b - a) * fx) * (1 - fz) + (c + (d - c) * fx) * fz) * 2 - 1;
}

/** Soma de oitavas (fbm) em aproximadamente [−1, 1]. */
export function ruidoFractal(x, z, { oitavas = 4, semente = 1 } = {}) {
  let soma = 0;
  let amplitude = 0.5;
  let frequencia = 1;
  let total = 0;
  for (let i = 0; i < oitavas; i += 1) {
    soma += ruido(x * frequencia, z * frequencia, semente + i * 31) * amplitude;
    total += amplitude;
    amplitude *= 0.5;
    frequencia *= 2.03;
  }
  return soma / total;
}

/** Sorteio determinístico (mulberry32). Use sementes espalhadas (ex.: 1013, 7919), não 1, 2, 3. */
export function criarSorteio(semente) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const limitar = (v, min, max) => Math.min(max, Math.max(min, v));
export const passoSuave = (a, b, v) => {
  const t = limitar((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// ---------------------------------------------------------------------------------------------
// As ilhas
// ---------------------------------------------------------------------------------------------

/**
 * Cada ilha tem centro (x, z), raio, altura do ponto mais alto e uma "forma" que diz como o
 * relevo sobe. O bioma decide cores, plantas e bichos.
 */
export const ILHAS = Object.freeze([
  { id: 'ninho', nome: 'Ilha do Ninho', bioma: 'campo', forma: 'colina', x: 0, z: 250, raio: 165, altura: 30, semente: 1013 },
  { id: 'floresta', nome: 'Floresta dos Cogumelos', bioma: 'floresta', forma: 'colina', x: -395, z: 85, raio: 178, altura: 44, semente: 7919 },
  { id: 'vulcao', nome: 'Monte Brasa', bioma: 'vulcao', forma: 'vulcao', x: 25, z: -335, raio: 178, altura: 128, semente: 3571 },
  { id: 'gelo', nome: 'Picos Gelados', bioma: 'gelo', forma: 'picos', x: 425, z: -255, raio: 188, altura: 150, semente: 5153 },
  { id: 'lagoa', nome: 'Lagoa de Cristal', bioma: 'recife', forma: 'atol', x: 435, z: 235, raio: 158, altura: 13, semente: 2741 },
  { id: 'canion', nome: 'Cânion Cantante', bioma: 'canion', forma: 'mesas', x: -405, z: -335, raio: 182, altura: 66, semente: 6481 },
]);

/** Ilhas do Céu: pedras flutuantes sobre o mar do meio. Não entram em alturaDoTerreno(). */
export const ILHAS_DO_CEU = Object.freeze([
  { id: 'ceu-1', x: -95, z: -95, y: 122, raio: 34 },
  { id: 'ceu-2', x: -10, z: -45, y: 142, raio: 20 },
  { id: 'ceu-3', x: -165, z: -30, y: 104, raio: 17 },
  { id: 'ceu-4', x: -45, z: -165, y: 160, raio: 25 },
  { id: 'ceu-5', x: -150, z: -150, y: 140, raio: 14 },
]);

/**
 * Altura da grama de uma Ilha do Céu em (x, z), ou −Infinity fora dela. O topo é um morrinho baixo
 * (12% do raio no meio), o mesmo que `ilhaFlutuante()` desenha em pecas.js.
 */
export function topoDaIlhaDoCeu(ic, x, z) {
  const d = Math.hypot(x - ic.x, z - ic.z) / ic.raio;
  if (d > 0.98) return -Infinity;
  return ic.y + 0.1 + ic.raio * 0.12 * Math.sqrt(Math.max(0, 1 - (d / 0.99) ** 2));
}

/** Corrente de ar que sobe do mar até a primeira Ilha do Céu. */
export const CORRENTE_DE_AR = Object.freeze({ x: -55, z: -70, altura: 135 });

/** Altura que uma ilha sozinha daria em (x, z); −Infinity fora do alcance dela. */
export function alturaDaIlha(ilha, x, z) {
  const dx = x - ilha.x;
  const dz = z - ilha.z;
  const d = Math.hypot(dx, dz) / ilha.raio;
  if (d > 1.15) return -Infinity;
  const n = ruidoFractal(x / 70, z / 70, { semente: ilha.semente });
  const nFino = ruidoFractal(x / 22, z / 22, { oitavas: 3, semente: ilha.semente + 7 });
  // A costa é irregular: o ruído empurra a borda para dentro e para fora.
  const dIrregular = d * (1 + n * 0.16);
  const costa = 1 - passoSuave(0.62, 1.0, dIrregular); // 1 no miolo, 0 depois da praia
  const H = ilha.altura;
  let h;
  switch (ilha.forma) {
    case 'vulcao': {
      const cone = Math.pow(limitar(1 - dIrregular, 0, 1), 1.35);
      h = H * cone + nFino * 3;
      const cratera = 1 - passoSuave(0.0, 0.13, d);
      h -= cratera * H * 0.32;
      break;
    }
    case 'picos': {
      const crista = 1 - Math.abs(ruidoFractal(x / 95, z / 95, { oitavas: 3, semente: ilha.semente + 3 }));
      const corpo = Math.pow(limitar(1 - dIrregular, 0, 1), 1.1);
      h = H * corpo * (0.35 + 0.75 * Math.pow(crista, 3)) + nFino * 4;
      break;
    }
    case 'atol': {
      const anel = Math.exp(-Math.pow((dIrregular - 0.74) / 0.13, 2));
      const ilhota = Math.exp(-Math.pow(Math.hypot(dx + 30, dz - 20) / 22, 2));
      h = H * anel + H * 0.8 * ilhota + nFino * 1.5 - 4.5 * (1 - passoSuave(0.45, 0.62, d));
      break;
    }
    case 'mesas': {
      const base = Math.pow(limitar(1 - dIrregular * 0.95, 0, 1), 0.7);
      let bruto = H * base * (0.55 + 0.6 * (n * 0.5 + 0.5));
      const degrau = 13;
      const piso = Math.floor(bruto / degrau) * degrau;
      const t = passoSuave(0.78, 1.0, (bruto - piso) / degrau);
      bruto = piso + t * degrau;
      // Os cânions: faixas estreitas onde o ruído passa perto de zero.
      const vale = 1 - passoSuave(0.03, 0.11, Math.abs(ruidoFractal(x / 120, z / 120, { oitavas: 2, semente: ilha.semente + 11 })));
      h = bruto * (1 - vale * 0.85) + nFino;
      break;
    }
    default: { // colina
      const corpo = Math.pow(limitar(1 - dIrregular * dIrregular, 0, 1), 1.4);
      h = H * corpo * (0.6 + 0.55 * (n * 0.5 + 0.5)) + nFino * 2.2;
    }
  }
  // Mistura com o fundo do mar perto da borda (praia suave).
  return h * costa + (FUNDO_DO_MAR * 0.55) * (1 - costa);
}

// ---------------------------------------------------------------------------------------------
// Ilhas extras: as que só existem depois de um acontecimento do jogo (a Ilha Misteriosa, do
// docs/planos/PLANO-J16-EXPANSAO.md). Sem definirIlhasExtras(), a lista fica vazia e o mundo é
// exatamente o de sempre. O jogo só chama definirIlhasExtras() ANTES de montar a cena (ao abrir o
// jogo ou ao acordar), nunca no meio do voo: o chão, a água, o capim e os obstáculos são
// calculados uma vez só.
// Cada ilha extra é como as de ILHAS, mais altura(x, z) (metros ou −Infinity fora dela) e
// cor(x, y, z, s, n) (hex sRGB, como corDoChao).
// ---------------------------------------------------------------------------------------------

let extras = Object.freeze([]);
let todas = ILHAS;

export function definirIlhasExtras(lista = []) {
  extras = Object.freeze([...lista]);
  todas = extras.length ? Object.freeze([...ILHAS, ...extras]) : ILHAS;
  alturaDoCentro.clear();
}

export function ilhasExtras() {
  return extras;
}

/** As 6 ilhas de sempre e as extras que estiverem ligadas. */
export function todasAsIlhas() {
  return todas;
}

/**
 * As ilhas de uma folha do mapa. Na folha 2 a Ilha Misteriosa continua em `todasAsIlhas()` (a página A–H do
 * mapa precisa dela): quem monta cena ou lista por folha usa esta função.
 */
export function ilhasDaFolha(folha) {
  return todas.filter(ilha => folhaDe(ilha.x) === folha);
}

/** O relevo "cru", antes de aplainar os lugares. */
export function alturaBruta(x, z) {
  let h = FUNDO_DO_MAR + ruido(x / 60, z / 60, 99) * 1.5;
  for (const ilha of ILHAS) {
    const hi = alturaDaIlha(ilha, x, z);
    if (hi > h) h = hi;
  }
  for (const ilha of extras) {
    const hi = ilha.altura(x, z);
    if (hi > h) h = hi;
  }
  for (const ilha of extras) {
    if (ilha.escavar) h = ilha.escavar(x, z, h);
  }
  return h;
}

const alturaDoCentro = new Map();

/**
 * A altura do chão em (x, z). Mar aberto ≈ FUNDO_DO_MAR.
 * Cada lugar com `plano` ganha um platô: chão reto até `plano` metros do centro, emendando
 * suave até o dobro disso. Sem isso, mirante e ninho ficam tortos em encosta.
 */
export function alturaDoTerreno(x, z) {
  let h = alturaBruta(x, z);
  for (const l of LUGARES) {
    if (!l.plano) continue;
    const d = Math.hypot(x - l.x, z - l.z);
    if (d > l.plano * 2) continue;
    let alvo = alturaDoCentro.get(l.id);
    if (alvo === undefined) {
      alvo = Math.max(alturaBruta(l.x, l.z), l.minimo ?? 3);
      alturaDoCentro.set(l.id, alvo);
    }
    const peso = 1 - passoSuave(l.plano, l.plano * 2, d);
    h += (alvo - h) * peso;
  }
  return h;
}

/** Inclinação aproximada (0 = plano, 1 = 45°). */
export function inclinacao(x, z, passo = 1.5) {
  const hx = alturaDoTerreno(x + passo, z) - alturaDoTerreno(x - passo, z);
  const hz = alturaDoTerreno(x, z + passo) - alturaDoTerreno(x, z - passo);
  return Math.hypot(hx, hz) / (2 * passo);
}

/** A ilha mais próxima de (x, z) e a distância normalizada (0 no centro, 1 na borda). */
export function ilhaMaisProxima(x, z) {
  let melhor = null;
  let melhorD = Infinity;
  for (const ilha of todasAsIlhas()) {
    const d = Math.hypot(x - ilha.x, z - ilha.z) / ilha.raio;
    if (d < melhorD) {
      melhorD = d;
      melhor = ilha;
    }
  }
  return { ilha: melhor, d: melhorD };
}

// ---------------------------------------------------------------------------------------------
// Mapa em grade (folha 1: A–H × 1–8; folha 2: I–P × 1–8, em folhas.js): é o que a Coruja usa nas pistas
// ---------------------------------------------------------------------------------------------

/** A grade da folha 1, que é também a da névoa de papel do mapa (mapa.js). */
export const GRADE = Object.freeze({ colunas: 'ABCDEFGH', linhas: 8, tamanho: 200, origem: -800 });

/** "C5" para um ponto do mundo. Coluna cresce para o leste (+x); linha cresce para o sul (+z). */
export function quadradoDe(x, z) {
  return quadradoDasFolhas(x, z);
}

/** Centro do quadrado "C5" (ou "K5", na folha 2) no mundo; null se o nome não existe. */
export function centroDoQuadrado(nome) {
  return centroDoQuadradoDasFolhas(nome);
}

/** Rumo de bússola a partir do ângulo de direção (0 = norte, cresce no sentido horário). */
export const RUMOS = Object.freeze(['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO']);
export function rumoDe(anguloGraus) {
  const a = ((anguloGraus % 360) + 360) % 360;
  return RUMOS[Math.round(a / 45) % 8];
}

// ---------------------------------------------------------------------------------------------
// Cores do chão (por bioma, altura e inclinação). Hex sRGB.
// ---------------------------------------------------------------------------------------------

export const COR_CHAO = Object.freeze({
  areiaMolhada: 0x7fd8cf, areia: 0xf2dfa4, areiaBranca: 0xfff3d1,
  grama: 0x86cc5c, gramaClara: 0xa6dc6a, gramaEscura: 0x5fae4c,
  floresta: 0x4f9e4b, florestaEscura: 0x3b8541, musgo: 0x79b85a,
  rocha: 0x9b958c, rochaClara: 0xb9b2a6, rochaEscura: 0x6c635e,
  basalto: 0x564a48, basaltoEscuro: 0x3f3634, cinza: 0x8b807c,
  neve: 0xf5f9ff, gelo: 0xc4e6ff, rochaFria: 0x7f8c9c,
  canion1: 0xdb7a4c, canion2: 0xeaa267, canion3: 0xbf5a3d, canion4: 0xf2c48d,
});

/** Cor de um triângulo do chão (centro x, z, altura y, inclinação s, ruído n em [−1, 1]). */
export function corDoChao(x, y, z, s, n) {
  const { ilha, d } = ilhaMaisProxima(x, z);
  if (ilha.cor && d < 1.2) return ilha.cor(x, y, z, s, n);
  const C = COR_CHAO;
  if (y < -0.6) return C.areiaMolhada;
  const bioma = d < 1.2 ? ilha.bioma : 'mar';
  if (y < 2.2 + n * 0.8) return bioma === 'recife' ? C.areiaBranca : C.areia;
  switch (bioma) {
    case 'vulcao':
      if (y > ilha.altura * 0.55) return n > 0.2 ? C.cinza : C.basaltoEscuro;
      if (s > 0.75) return C.basaltoEscuro;
      if (y < 14) return n > 0 ? C.gramaEscura : C.musgo;
      return n > 0.1 ? C.basalto : C.rochaEscura;
    case 'gelo':
      if (s > 0.95) return C.rochaFria;
      if (y > 24 + n * 8) return n > 0.35 ? C.gelo : C.neve;
      return n > 0 ? C.rochaFria : C.neve;
    case 'canion': {
      if (s > 1.1) return n > 0 ? C.canion3 : C.canion1;
      const faixa = Math.floor((y + n * 2) / 4.5) % 4;
      return [C.canion1, C.canion2, C.canion4, C.canion2][faixa < 0 ? 0 : faixa];
    }
    case 'floresta':
      if (s > 0.9) return C.rocha;
      return n > 0.15 ? C.florestaEscura : (n > -0.35 ? C.floresta : C.musgo);
    case 'recife':
      return n > 0 ? C.gramaClara : C.grama;
    default: // campo
      if (s > 0.95) return n > 0 ? C.rocha : C.rochaClara;
      if (y > 24) return C.gramaEscura;
      return n > 0.25 ? C.gramaClara : (n > -0.3 ? C.grama : C.gramaEscura);
  }
}

// ---------------------------------------------------------------------------------------------
// Lugares fixos (pontos de interesse). O jogo lê daqui; a cena só desenha.
// y é calculado na hora com alturaDoTerreno, para nunca ficar enterrado nem flutuando.
// ---------------------------------------------------------------------------------------------

export const LUGARES = Object.freeze([
  { id: 'ninho', tipo: 'ninho', ilha: 'ninho', x: -18, z: 262, plano: 9, nome: 'O Ninho' },
  { id: 'campo-de-pouso', tipo: 'campo', ilha: 'ninho', x: -48, z: 238, plano: 14, nome: 'Campo de Pouso' },
  { id: 'relogio-de-sol', tipo: 'relogio', ilha: 'ninho', x: 34, z: 236, plano: 9, nome: 'Relógio de Sol' },
  { id: 'casa-da-coruja', tipo: 'coruja', ilha: 'ninho', x: 30, z: 286, plano: 9, nome: 'Casa da Coruja' },
  { id: 'mirante-ninho', tipo: 'mirante', ilha: 'ninho', x: -60, z: 200, plano: 7, nome: 'Mirante do Ninho' },
  { id: 'mirante-floresta', tipo: 'mirante', ilha: 'floresta', x: -360, z: 40, plano: 7, nome: 'Mirante da Floresta' },
  { id: 'mirante-vulcao', tipo: 'mirante', ilha: 'vulcao', x: 95, z: -290, plano: 7, nome: 'Mirante do Monte Brasa' },
  { id: 'mirante-gelo', tipo: 'mirante', ilha: 'gelo', x: 360, z: -190, plano: 7, nome: 'Mirante dos Picos' },
  { id: 'mirante-lagoa', tipo: 'mirante', ilha: 'lagoa', x: 548, z: 250, plano: 7, minimo: 4, nome: 'Mirante da Lagoa' },
  { id: 'mirante-canion', tipo: 'mirante', ilha: 'canion', x: -330, z: -280, plano: 7, nome: 'Mirante do Cânion' },
  { id: 'braseiros', tipo: 'braseiros', ilha: 'vulcao', x: -40, z: -280, plano: 13, nome: 'Círculo dos Braseiros' },
  { id: 'cristais-cantantes', tipo: 'cristais', ilha: 'canion', x: -430, z: -300, plano: 12, nome: 'Cristais Cantantes' },
  { id: 'circulo-de-cogumelos', tipo: 'circulo-cogumelos', ilha: 'floresta', x: -355, z: 145, plano: 11, nome: 'Círculo de Cogumelos' },
  { id: 'arvore-oca', tipo: 'arvore-oca', ilha: 'floresta', x: -435, z: 45, plano: 9, nome: 'Árvore Oca' },
  { id: 'cratera', tipo: 'cratera', ilha: 'vulcao', x: 25, z: -335, nome: 'Cratera de Lava' },
  { id: 'geleira', tipo: 'geleira', ilha: 'gelo', x: 465, z: -300, plano: 11, nome: 'Geleira' },
  { id: 'lago-congelado', tipo: 'lago-congelado', ilha: 'gelo', x: 420, z: -220, plano: 13, nome: 'Lago Congelado' },
  { id: 'gruta-fria', tipo: 'gruta-fria', ilha: 'gelo', x: 425, z: -175, plano: 9, nome: 'Gruta Fria' },
  // O recife fica dentro da água rasa da lagoa (uns 3 m de fundo): coral não vive no seco.
  { id: 'recife', tipo: 'recife', ilha: 'lagoa', x: 376, z: 282, submerso: true, nome: 'Recife de Coral' },
  { id: 'ilhota', tipo: 'ilhota', ilha: 'lagoa', x: 405, z: 255, plano: 9, nome: 'Ilhota da Lagoa' },
]);

/**
 * Fitas que descem a encosta seguindo o relevo: a geleira (um rio de gelo) e o riacho do Monte
 * Brasa, onde ficam a salamandra e o musgo. Pontos de cima para baixo; `larguras` é a meia
 * largura em cada ponto.
 */
export const RIOS = Object.freeze({
  geleira: Object.freeze({
    pontos: [[447, -262], [456, -272], [464, -285], [466, -300], [480, -303], [492, -301], [503, -295]],
    larguras: [3.2, 4.5, 6, 7.5, 7, 6.5, 5],
  }),
  riacho: Object.freeze({
    pontos: [[70, -257], [79, -241], [86, -235], [92, -229], [99, -223], [107, -220], [115, -216], [120, -211]],
    larguras: [0.7, 0.9, 1.1, 1.3, 1.4, 1.6, 2, 2.6],
  }),
});

/** Posição com y no chão (ou 0 se estiver no mar; lugar `submerso` fica no fundo). */
export function noChao(lugar) {
  const h = alturaDoTerreno(lugar.x, lugar.z);
  return { ...lugar, y: lugar.submerso ? h : Math.max(0, h) };
}
