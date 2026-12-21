// vale.js — o Vale dos Dinos em números (PURO: não importa three, não toca no DOM).
// Copiado da referência P21 (docs/planos/p21-referencia/vale.js), Etapa 0B. Só a cratera do vulcão mudou.
//
// Convenções iguais às dos dragões: 1 unidade = 1 metro; norte = −z, leste = +x, y = altura;
// a mesma alturaDoChao(x, z) desenha o chão e segura os pés do dino. A água do lago fica em y = 0.

import { criarSorteio, limitar, passoSuave, ruido, ruidoFractal } from '../../Games/ilhas-dos-dragoes/mundo.js';

export const RAIO_DO_VALE = 108;      // até aqui se anda; daí para fora a serra empurra de volta
export const MEIO_LADO = 160;         // o terreno desenhado vai de −160 a 160
export const NIVEL_DA_AGUA = 0;
export const LARGADA = Object.freeze({ x: 0, z: 34, rumo: 0 }); // olhando para o norte: ninho e vulcão

export const REGIOES = Object.freeze([
  { id: 'clareira', nome: 'Clareira do Ninho', x: 0, z: 8, raio: 30, capitulo: 1 },
  { id: 'samambaias', nome: 'Floresta das Samambaias', x: -68, z: 0, raio: 30, capitulo: 1 },
  { id: 'pedras', nome: 'Campo das Pedras', x: -46, z: 66, raio: 26, capitulo: 2 },
  { id: 'ossos', nome: 'Deserto dos Ossos', x: 46, z: 66, raio: 27, capitulo: 2 },
  { id: 'lago', nome: 'Lago Azul', x: 68, z: -2, raio: 30, capitulo: 3 },
  { id: 'vulcao', nome: 'Vulcão Dorminhoco', x: 0, z: -70, raio: 40, capitulo: 4 },
]);
export const REGIAO_POR_ID = Object.freeze(Object.fromEntries(REGIOES.map(r => [r.id, r])));

const VULCAO = { x: 0, z: -72, raio: 34, altura: 30 };
/**
 * Cratera, em metros a partir do meio do vulcão: a encosta acaba em `borda`, dali até `beirada` é um anel plano
 * onde o dino passeia, e da beirada para dentro o chão desce `funda` metros. Ninguém a pé passa de `segura`.
 */
export const CRATERA = Object.freeze({ x: VULCAO.x, z: VULCAO.z, borda: 8.8, beirada: 6.6, fundo: 3.4, funda: 5, segura: 6.6 });
const LAGO = { x: 70, z: -2, raio: 21, fundo: -3.4 };
export const NINHO = Object.freeze({ x: 0, z: 6 });

export function alturaDoChao(x, z) {
  const d = Math.hypot(x, z);
  // chão ondulado de leve: nunca íngreme no miolo, para ele não perder o dino atrás de um morro
  let h = 2.2 + ruidoFractal(x / 46, z / 46, { oitavas: 2, semente: 1013 }) * 1.5;
  // vulcão: cone com cratera, base redonda
  const dv = Math.hypot(x - VULCAO.x, z - VULCAO.z) / VULCAO.raio;
  if (dv < 1.2) {
    const cone = limitar(1 - Math.max(dv, CRATERA.borda / VULCAO.raio), 0, 1) ** 1.25 * VULCAO.altura;
    const cratera = 1 - passoSuave(CRATERA.fundo / VULCAO.raio, CRATERA.beirada / VULCAO.raio, dv);
    h += cone - cratera * CRATERA.funda;
  }
  // lago: bacia com praia larga
  const dl = Math.hypot(x - LAGO.x, z - LAGO.z) + ruido(x / 12, z / 12, 77) * 2;
  const bacia = 1 - passoSuave(LAGO.raio * 0.62, LAGO.raio * 1.3, dl);
  h += (LAGO.fundo - h) * bacia;
  // platôs: ninho e largada bem planos
  const dn = Math.hypot(x - NINHO.x, z - NINHO.z);
  h += (2.4 - h) * (1 - passoSuave(9, 22, dn));
  // a serra em volta
  const borda = passoSuave(RAIO_DO_VALE - 2, MEIO_LADO - 8, d);
  if (borda > 0) {
    const crista = 0.62 + 0.38 * (ruidoFractal(x / 34, z / 34, { oitavas: 3, semente: 331 }) * 0.5 + 0.5) * 2;
    h += borda * 40 * crista;
  }
  return h;
}

/** A lava fica dentro da cratera, uns 2,5 m abaixo da borda. */
export const NIVEL_DA_LAVA = alturaDoChao(CRATERA.x, CRATERA.z) + CRATERA.funda / 2;

export function inclinacao(x, z, p = 1) {
  return Math.hypot(alturaDoChao(x + p, z) - alturaDoChao(x - p, z), alturaDoChao(x, z + p) - alturaDoChao(x, z - p)) / (2 * p);
}

export function regiaoDe(x, z) {
  let melhor = null;
  let menor = Infinity;
  for (const r of REGIOES) {
    const d = Math.hypot(x - r.x, z - r.z) / r.raio;
    if (d < menor) { menor = d; melhor = r; }
  }
  return { regiao: melhor, d: menor };
}

export const COR_CHAO = Object.freeze({
  grama: 0x86c653, gramaClara: 0xa5d865, gramaEscura: 0x5fae48, floresta: 0x4d9a45, musgo: 0x74b552,
  terra: 0xc9a06a, areia: 0xf0d79c, ossos: 0xe9c07c, ossosClaro: 0xf4d69b, fundo: 0x4fa7b8,
  rocha: 0x9c8f82, rochaEscura: 0x75695f, basalto: 0x5a4a47, basaltoClaro: 0x7b655c, serra: 0x7fa060,
});

/** Cor do chão (hex sRGB) no ponto, com y, inclinação s e ruído n em [−1, 1]. */
export function corDoChao(x, y, z, s, n) {
  const C = COR_CHAO;
  if (y < -0.5) return C.fundo;
  if (y < 0.75 + n * 0.2) return C.areia;
  const dv = Math.hypot(x - VULCAO.x, z - VULCAO.z) / VULCAO.raio;
  if (dv < 0.92 + n * 0.08) return dv < 0.5 ? (n > 0.1 ? C.basaltoClaro : C.basalto) : (n > 0 ? C.basaltoClaro : C.terra);
  const d = Math.hypot(x, z);
  if (d > RAIO_DO_VALE + 2) return s > 0.95 ? (n > 0 ? C.rocha : C.rochaEscura) : (n > 0 ? C.serra : C.gramaEscura);
  if (trilhaPerto(x, z) < 2.1 + n * 0.5) return C.terra;
  const { regiao, d: dr } = regiaoDe(x, z);
  if (dr < 1.05 + n * 0.08) {
    if (regiao.id === 'ossos') return n > 0.1 ? C.ossosClaro : C.ossos;
    if (regiao.id === 'samambaias') return n > 0.1 ? C.floresta : C.musgo;
  }
  return n > 0.25 ? C.gramaClara : (n > -0.35 ? C.grama : C.gramaEscura);
}

// As trilhas de terra: da clareira até cada região. São o "mapa" de quem não lê.
export const TRILHAS = Object.freeze({
  samambaias: [[-9, 8], [-24, 12], [-40, 6], [-56, 2]],
  pedras: [[-7, 16], [-16, 32], [-30, 46], [-40, 58]],
  ossos: [[7, 16], [16, 32], [28, 46], [40, 58]],
  lago: [[9, 6], [22, 0], [34, 2], [44, -1]],
  vulcao: [[0, -4], [-4, -18], [2, -30], [0, -38]],
});
const SEGMENTOS = Object.values(TRILHAS).flatMap(t => t.slice(1).map((b, i) => [t[i], b]));
export function trilhaPerto(x, z) {
  let menor = Infinity;
  for (const [[ax, az], [bx, bz]] of SEGMENTOS) {
    const dx = bx - ax;
    const dz = bz - az;
    const u = limitar(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
    const d = Math.hypot(ax + dx * u - x, az + dz * u - z);
    if (d < menor) menor = d;
  }
  return menor;
}

// -------------------------------------------------------------------------------------------
// Estrelinhas: 60 no total, 10 por região (ele conta até 10). `como` diz o que pega a estrela.
//   chao = só encostar · rugido = cai da árvore · cabecada = dentro da pedra rachada
//   agua = no meio do lago · pescoco = 5 m acima do chão · voo = no ar
// -------------------------------------------------------------------------------------------
const linha = (regiao, pontos, como = 'chao', altura = 1.3) =>
  pontos.map(([x, z, y]) => ({ regiao, x, z, como, altura: y ?? altura }));
const arco = (cx, cz, r, de, ate, n) => Array.from({ length: n }, (_, i) => {
  const a = de + ((ate - de) * i) / (n - 1);
  return [Math.round((cx + Math.sin(a) * r) * 10) / 10, Math.round((cz - Math.cos(a) * r) * 10) / 10];
});

export const ESTRELAS = Object.freeze([
  ...linha('clareira', [[0, 29], [0, 26], [0, 23]]),
  ...linha('clareira', arco(0, 6, 13, 0.75, Math.PI * 2 - 0.75, 7)),
  ...linha('samambaias', [[-38, 6.6], [-43, 5.2], [-48, 3.9]]),
  ...linha('samambaias', arco(-70, 0, 16, 2.2, 3.9, 4)),
  ...linha('samambaias', [[-60, -14], [-76, -16], [-84, 4]], 'rugido', 5.2),
  ...linha('pedras', [[-31, 47.2], [-34, 50.8], [-37, 54.4]]),
  ...linha('pedras', arco(-48, 68, 13, -0.3, 1.2, 4)),
  ...linha('pedras', [[-58, 60], [-52, 82], [-34, 78]], 'cabecada', 1.3),
  ...linha('ossos', [[29.5, 47.6], [33, 51], [36.5, 54.5]]),
  ...linha('ossos', arco(48, 68, 14, -1.2, 0.3, 4)),
  ...linha('ossos', [[62, 62], [58, 80], [38, 80]], 'cabecada', 1.3),
  ...linha('lago', arco(70, -2, 27, -2.6, -0.6, 5)),
  ...linha('lago', [[66, 4], [74, 2], [72, -9]], 'agua', 1.6),
  ...linha('lago', [[60, -33], [52, 28]], 'pescoco', 5.4),
  ...linha('vulcao', [[-13, -34], [0, -33], [13, -34]]),
  ...linha('vulcao', [[-34, -48], [34, -48]], 'pescoco', 5.4),
  ...linha('vulcao', [[-30, -72, 24], [-14, -88, 34], [14, -88, 38], [30, -72, 34], [0, -50, 28]], 'voo'),
].map((e, i) => Object.freeze({ id: `e${String(i + 1).padStart(2, '0')}`, ...e })));

/** Altura do meio da estrela no mundo (no lago, conta da água). */
export function alturaDaEstrela(e) {
  return Math.max(NIVEL_DA_AGUA, alturaDoChao(e.x, e.z)) * (e.como === 'voo' ? 0 : 1) + e.altura;
}

// -------------------------------------------------------------------------------------------
// Plantas e pedras: sorteio com semente. Copa não bloqueia; só o tronco tem colisão (raio r).
// -------------------------------------------------------------------------------------------
const longeDe = (x, z, lista, dist) => lista.every(p => Math.hypot(p.x - x, p.z - z) >= dist);

export function espalhar() {
  const sorteio = criarSorteio(48611);
  const itens = [];
  const por = (tipo, n, { r, folga, onde, escala: [e0, e1] }) => {
    let tentativas = 0;
    let postos = 0;
    while (postos < n && tentativas < n * 500) {
      tentativas += 1;
      const a = sorteio() * Math.PI * 2;
      const d = Math.sqrt(sorteio()) * (MEIO_LADO - 16);
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      const giro = sorteio() * Math.PI * 2;
      const escala = e0 + (e1 - e0) * sorteio();
      if (!onde(x, z, d)) continue;
      if (trilhaPerto(x, z) < 4.5 + r) continue;
      if (Math.hypot(x - NINHO.x, z - NINHO.z) < 21 && r > 0) continue;
      if (Math.hypot(x - LARGADA.x, z - LARGADA.z) < 11 && r > 0) continue;
      if (r > 0 && !longeDe(x, z, ESTRELAS.filter(e => e.como !== 'voo'), 2.6 + r)) continue;
      if (!PONTOS_LIVRES.every(p => Math.hypot(p.x - x, p.z - z) >= p.livre + r)) continue;
      if (alturaDoChao(x, z) < 0.9) continue;
      if (!itens.every(o => Math.hypot(o.x - x, o.z - z) > folga + (o.r ? o.r + r + 3.2 : 0))) continue;
      itens.push({ tipo, x, z, r, giro, escala });
      postos += 1;
    }
  };
  const em = id => (x, z) => { const { regiao, d } = regiaoDe(x, z); return regiao.id === id && d < 1.15; };
  const serra = (x, z, d) => d > RAIO_DO_VALE + 3 && d < MEIO_LADO - 20;
  const forado = (x, z, d) => d < RAIO_DO_VALE - 2 && !['ossos', 'vulcao'].includes(regiaoDe(x, z).regiao.id);
  por('samambaiacu', 34, { r: 0.45, folga: 5, onde: em('samambaias'), escala: [0.85, 1.25] });
  por('samambaiacu', 20, { r: 0.45, folga: 9, onde: forado, escala: [0.75, 1.1] });
  por('araucaria', 34, { r: 0, folga: 5, onde: serra, escala: [0.9, 1.5] });
  por('cicadea', 40, { r: 0, folga: 4, onde: forado, escala: [0.7, 1.2] });
  por('pedra', 18, { r: 1.1, folga: 4, onde: em('pedras'), escala: [0.9, 1.7] });
  por('pedra', 10, { r: 1.1, folga: 8, onde: (x, z, d) => d < RAIO_DO_VALE - 4 && em('ossos')(x, z), escala: [0.7, 1.1] });
  return itens;
}

/**
 * Onde as missões acontecem (seção 5 do plano). `livre` é o raio, em metros, em que nenhuma planta ou pedra
 * nasce. Tudo aqui é conferido por conferir.mjs: dá para chegar a pé e o chão não é ladeira.
 */
const ponto = (id, x, z, livre = 3) => Object.freeze({ id, x, z, livre });
export const PONTOS_LIVRES = Object.freeze([
  ponto('m1-mae', 6, 3, 7), ponto('m1-ovo-1', -20, 22), ponto('m1-ovo-2', 22, 18), ponto('m1-ovo-3', 14, -14),
  ponto('m2-filhote', -62, -4, 5), ponto('m2-arvore-1', -52, -12), ponto('m2-arvore-2', -72, 7), ponto('m2-arvore-3', -58, 18),
  ponto('m3-mae', -50, 12, 5), ponto('m3-filhote-1', -84, -8), ponto('m3-filhote-2', -66, 22), ponto('m3-filhote-3', -46, -20), ponto('m3-filhote-4', -30, -8),
  ponto('m4-pedra-1', -28, 43, 4), ponto('m4-pedra-2', -41, 60, 4), ponto('m4-pedra-3', -54, 71, 4),
  ponto('m5-mae', -40, 72, 5), ponto('m5-esconde-1', -62, 72), ponto('m5-esconde-2', -46, 86), ponto('m5-esconde-3', -28, 66),
  ponto('m6-amigo', 40, 60, 5), ponto('m6-fim-certo', 64, 46, 4), ponto('m6-fim-2', 26, 70, 4), ponto('m6-fim-3', 40, 88, 4),
  ponto('m7-praia', 44, 7, 7), ponto('m7-filhote-1', 40, 14), ponto('m7-filhote-2', 44, -8), ponto('m7-filhote-3', 48, 20),
  ponto('m8-mae', 40, -34, 5), ponto('m8-pedra-1', 48, -40, 4), ponto('m8-pedra-2', 34, -42, 4), ponto('m8-pedra-3', 50, -28, 4),
  ponto('m9-esqueleto', 54, 74, 9), ponto('m9-osso-1', 34, 56), ponto('m9-osso-2', 66, 60), ponto('m9-osso-3', 44, 86), ponto('m9-osso-4', 30, 74), ponto('m9-osso-5', 50, 54),
  ponto('m10-poleiro', 0, -36, 5), ponto('m11-pedra-1', -40, -56, 3), ponto('m11-pedra-2', 0, -36, 3), ponto('m11-pedra-3', 40, -56, 3),
]);
export const PONTO_POR_ID = Object.freeze(Object.fromEntries(PONTOS_LIVRES.map(p => [p.id, p])));

/** Missão 10: as 5 argolas, na ordem, em volta do vulcão ([x, y, z], raio 4,5 m). */
export const ARGOLAS = Object.freeze([[-22, 16, -46], [-38, 24, -70], [-14, 34, -96], [22, 34, -94], [38, 22, -62]]);

/**
 * Missão 5 (Esconde-esconde): 3 pedras grandes fixas que escondem os filhotes sem tapá-los por completo.
 * Separadas de `espalhar()` para manter a paridade exata com a referência P21.
 */
export const PEDRAS_ESCONDERIJO = Object.freeze(['m5-esconde-1', 'm5-esconde-2', 'm5-esconde-3'].map((id, i) => {
  const p = PONTO_POR_ID[id];
  const mae = PONTO_POR_ID['m5-mae'];
  const dx = mae.x - p.x;
  const dz = mae.z - p.z;
  const mag = Math.hypot(dx, dz) || 1;
  const ux = dx / mag;
  const uz = dz / mag;
  // Filhote posicionado logo atrás da pedra e orientado perpendicular a ela, para o rabinho aparecer sempre.
  const filhoteRumo = (Math.atan2(uz, ux) * 180) / Math.PI;
  return Object.freeze({
    id,
    x: Math.round((p.x + ux * 0.65) * 100) / 100,
    z: Math.round((p.z + uz * 0.65) * 100) / 100,
    raio: 1.35,
    escala: 0.95,
    giro: i * 1.35 + 0.4,
    filhoteX: Math.round((p.x - ux * 1.35) * 100) / 100,
    filhoteZ: Math.round((p.z - uz * 1.35) * 100) / 100,
    filhoteRumo,
  });
}));

/**
 * Missão 8 (Escorregador): 3 pedras altas fixas onde os filhotes sobem e descem pelas costas do Braquiossauro.
 * Separadas de `espalhar()` para manter a paridade exata com a referência P21.
 */
export const PEDRAS_ESCORREGADOR = Object.freeze(['m8-pedra-1', 'm8-pedra-2', 'm8-pedra-3'].map((id, i) => {
  const p = PONTO_POR_ID[id];
  return Object.freeze({
    id,
    x: p.x,
    z: p.z,
    raio: 1.85,
    altura: 4.3,
    giro: i * 1.15 + 0.3,
  });
}));

/** Mais duas pedras altas, sempre no vale: ao repetir a Missão 8, os filhotes podem aparecer nelas. */
export const PEDRAS_ALTAS_EXTRAS = Object.freeze([['m8-pedra-4', 38, -24], ['m8-pedra-5', 42, -50]].map(([id, x, z], i) => (
  Object.freeze({ id, x, z, raio: 1.85, altura: 4.3, giro: 0.9 + i * 1.7 }))));
