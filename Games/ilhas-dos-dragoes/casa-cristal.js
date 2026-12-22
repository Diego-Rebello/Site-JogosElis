// casa-cristal.js — “O caminho da luz”, o brinquedo da casa do cristal no Cânion Cantante (PURO: sem three, sem DOM).
//
// Os 3 tabuleiros da seção 4.6 têm exatamente 1 solução cada entre todas as combinações possíveis (64, 512 e 4.096),
// usando todos os cristais. Coluna 0 é o oeste; linha 0 é o norte.

import { criarSorteio } from './mundo.js';

/** Os 8 rumos da bússola (sem ângulos em graus nos textos ao jogador — regra do 4.º ano). */
export const RUMOS_CRISTAL = Object.freeze([
  Object.freeze({ id: 'N', nome: 'Norte', seta: '↑', dx: 0, dy: -1 }),
  Object.freeze({ id: 'NE', nome: 'Nordeste', seta: '↗', dx: 1, dy: -1 }),
  Object.freeze({ id: 'L', nome: 'Leste', seta: '→', dx: 1, dy: 0 }),
  Object.freeze({ id: 'SE', nome: 'Sudeste', seta: '↘', dx: 1, dy: 1 }),
  Object.freeze({ id: 'S', nome: 'Sul', seta: '↓', dx: 0, dy: 1 }),
  Object.freeze({ id: 'SO', nome: 'Sudoeste', seta: '↙', dx: -1, dy: 1 }),
  Object.freeze({ id: 'O', nome: 'Oeste', seta: '←', dx: -1, dy: 0 }),
  Object.freeze({ id: 'NO', nome: 'Noroeste', seta: '↖', dx: -1, dy: -1 }),
]);

export const RUMO_CRISTAL_POR_ID = Object.freeze(Object.fromEntries(RUMOS_CRISTAL.map(r => [r.id, r])));
export const IDS_RUMOS_CRISTAL = Object.freeze(RUMOS_CRISTAL.map(r => r.id));

/** Os 3 tabuleiros da seção 4.6 do plano. */
export const TABULEIROS_CRISTAL = Object.freeze({
  passeio: Object.freeze({
    tamanho: 5,
    entradaLin: 2,
    cristais: Object.freeze([Object.freeze([2, 2]), Object.freeze([2, 4])]),
    porta: Object.freeze([4, 4]),
    pedras: Object.freeze([Object.freeze([4, 2]), Object.freeze([3, 3])]),
    solucao: Object.freeze(['S', 'L']),
  }),
  aventura: Object.freeze({
    tamanho: 6,
    entradaLin: 3,
    cristais: Object.freeze([Object.freeze([2, 3]), Object.freeze([2, 4]), Object.freeze([4, 2])]),
    porta: Object.freeze([4, 0]),
    pedras: Object.freeze([Object.freeze([2, 0]), Object.freeze([0, 2]), Object.freeze([0, 0])]),
    solucao: Object.freeze(['S', 'NE', 'N']),
  }),
  desafio: Object.freeze({
    tamanho: 7,
    entradaLin: 3,
    cristais: Object.freeze([Object.freeze([2, 3]), Object.freeze([2, 0]), Object.freeze([5, 3]), Object.freeze([5, 6])]),
    porta: Object.freeze([1, 6]),
    pedras: Object.freeze([
      Object.freeze([1, 5]), Object.freeze([2, 5]), Object.freeze([1, 4]), Object.freeze([3, 3]), Object.freeze([3, 4]),
    ]),
    solucao: Object.freeze(['N', 'SE', 'S', 'O']),
  }),
});

/** O que o raio inicial mostra antes de ela mexer. */
const RUMOS_INICIAIS = Object.freeze({
  passeio: Object.freeze(['L', 'N']),
  aventura: Object.freeze(['L', 'L', 'L']),
  desafio: Object.freeze(['L', 'L', 'L', 'L']),
});

export const PERISCOPIO_ANGULO_MAX = 1.25;

export const FALAS_CRISTAL = Object.freeze({
  problema: 'Minha gruta é linda, mas é escura demais! Quero trazer a luz do Sol lá para dentro.',
  pedido: 'Agora chegue perto do anel laranja e me peça: segurar a luz!',
  depois: 'Segurei! Olha como a gruta inteira brilhou!',
  luz: 'A lanterna espera por nós! Vamos acender juntos?',
  cresceu: 'A luz encheu a minha casa! Toma este cristal bem polido: serve como lente para a casa da lua!',
  pai: 'A luz do Sol entrou certinho lá dentro! Que gruta linda!',
  periscopio: 'Dois espelhos inclinados, um de frente para o outro: dá para olhar por cima do paredão sem sair da gruta!',
});

export const DICAS_CRISTAL = Object.freeze({
  pedra: Object.freeze([
    'A luz parou numa pedra! Mude o rumo do último cristal que ela tocou.',
    'Olhe para a pedra no caminho: tente mandar a luz para um lado livre.',
    'Qual rumo desvia dessa pedra e aponta para outro cristal?',
  ]),
  borda: Object.freeze([
    'A luz saiu do quadro! Vire o último cristal para dentro.',
    'O raio escapou pela beirada. Experimente outro rumo da bússola!',
    'Olhe para onde o próximo cristal ou a porta estão.',
  ]),
  volta: Object.freeze([
    'A luz ficou indo e voltando entre os mesmos cristais! Mude um deles.',
    'O raio fez uma volta fechada. Aponte para um cristal que ainda não brilhou.',
  ]),
  porta: Object.freeze([
    'Quase lá! Veja se todos os cristais ajudaram a levar a luz até a porta.',
  ]),
  geral: Object.freeze([
    'Comece pelo cristal onde o raio entra pelo oeste.',
    'Siga a linha dourada com os olhos: em cada cristal ela pode mudar de rumo.',
  ]),
});

/** O tabuleiro do nível (ou o caminho livre gerado). */
export const tabuleiroDoNivel = (nivel = 'aventura') => TABULEIROS_CRISTAL[nivel] ?? TABULEIROS_CRISTAL.aventura;

const chavePos = (col, lin) => `${col},${lin}`;

/**
 * Traça o raio a partir da borda oeste na linha `entradaLin`, indo para Leste (`L`).
 * Nunca entra em loop infinito: guarda cada trio `(col, lin, rumo)` já visitado.
 */
export function tracarRaio(tabuleiro, rumos = []) {
  const { tamanho, entradaLin, cristais, porta, pedras } = tabuleiro;
  const mapaCristais = new Map(cristais.map(([c, l], i) => [chavePos(c, l), i]));
  const setPedras = new Set(pedras.map(([c, l]) => chavePos(c, l)));
  const chavePorta = chavePos(porta[0], porta[1]);

  let col = -1;
  let lin = entradaLin;
  let rumoId = 'L';
  const visitados = new Set();
  const atingidos = [];
  const pontos = [[col, lin]];
  const segmentos = [];
  const maxPassos = tamanho * tamanho * 16 + 16;

  for (let passo = 0; passo < maxPassos; passo += 1) {
    const r = RUMO_CRISTAL_POR_ID[rumoId] ?? RUMO_CRISTAL_POR_ID.L;
    const ncol = col + r.dx;
    const nlin = lin + r.dy;

    if (ncol < 0 || ncol >= tamanho || nlin < 0 || nlin >= tamanho) {
      segmentos.push([[col, lin], [col + r.dx * 0.5, lin + r.dy * 0.5]]);
      return { segmentos, pontos, iluminou: false, motivo: 'borda', atingidos, fim: [col, lin] };
    }

    const chave = chavePos(ncol, nlin);
    if (setPedras.has(chave)) {
      segmentos.push([[col, lin], [ncol, nlin]]);
      pontos.push([ncol, nlin]);
      return { segmentos, pontos, iluminou: false, motivo: 'pedra', atingidos, fim: [ncol, nlin] };
    }

    segmentos.push([[col, lin], [ncol, nlin]]);
    pontos.push([ncol, nlin]);
    col = ncol;
    lin = nlin;

    if (chave === chavePorta) {
      return { segmentos, pontos, iluminou: true, motivo: 'porta', atingidos, fim: [col, lin] };
    }

    const idxCristal = mapaCristais.get(chave);
    if (idxCristal !== undefined) {
      if (!atingidos.includes(idxCristal)) atingidos.push(idxCristal);
      const proxRumo = RUMO_CRISTAL_POR_ID[rumos[idxCristal]] ? rumos[idxCristal] : 'L';
      const estadoVisita = `${col},${lin},${proxRumo}`;
      if (visitados.has(estadoVisita)) {
        return { segmentos, pontos, iluminou: false, motivo: 'volta', atingidos, fim: [col, lin] };
      }
      visitados.add(estadoVisita);
      rumoId = proxRumo;
    } else {
      const estadoVisita = `${col},${lin},${rumoId}`;
      if (visitados.has(estadoVisita)) {
        return { segmentos, pontos, iluminou: false, motivo: 'volta', atingidos, fim: [col, lin] };
      }
      visitados.add(estadoVisita);
    }
  }
  return { segmentos, pontos, iluminou: false, motivo: 'volta', atingidos, fim: [col, lin] };
}

/** Confere se o raio chegou à porta usando todos os cristais do tabuleiro. */
export function resolveuTabuleiro(tabuleiro, rumos) {
  const traco = tracarRaio(tabuleiro, rumos);
  return traco.iluminou && traco.atingidos.length === tabuleiro.cristais.length;
}

/**
 * Gera um tabuleiro 6×6 para brincar depois da casa pronta, sempre com solução verificada por `tracarRaio`
 * e usando todos os 3 cristais.
 */
export function gerarTabuleiroLivre(semente = 1) {
  const sorteio = criarSorteio(40801 + Math.max(0, Math.floor(semente)) * 977);
  const tamanho = 6;
  const bases = [
    {
      entradaLin: 2,
      cristais: [[2, 2], [2, 4], [4, 2]],
      porta: [4, 0],
      pedras: [[3, 2], [1, 4], [4, 4]],
      solucao: ['S', 'NE', 'N'],
    },
    {
      entradaLin: 1,
      cristais: [[1, 1], [1, 4], [4, 4]],
      porta: [4, 1],
      pedras: [[2, 1], [3, 4], [2, 2]],
      solucao: ['S', 'L', 'N'],
    },
    {
      entradaLin: 4,
      cristais: [[2, 4], [2, 1], [5, 1]],
      porta: [5, 4],
      pedras: [[3, 4], [2, 2], [4, 2]],
      solucao: ['N', 'L', 'S'],
    },
    {
      entradaLin: 2,
      cristais: [[1, 2], [3, 0], [3, 3]],
      porta: [5, 3],
      pedras: [[2, 2], [3, 1], [4, 0]],
      solucao: ['NE', 'S', 'L'],
    },
    {
      entradaLin: 3,
      cristais: [[2, 3], [2, 1], [4, 3]],
      porta: [4, 5],
      pedras: [[3, 3], [2, 0], [5, 3]],
      solucao: ['N', 'SE', 'S'],
    },
  ];
  const escolha = bases[Math.floor(sorteio() * bases.length) % bases.length];
  // Espelha horizontalmente (ou não) e mantém sempre a solução válida conferida.
  const espelharV = sorteio() > 0.5;
  const invV = { N: 'S', S: 'N', NE: 'SE', SE: 'NE', NO: 'SO', SO: 'NO', L: 'L', O: 'O' };
  const mapLin = l => (espelharV ? tamanho - 1 - l : l);
  const mapRumo = r => (espelharV ? invV[r] : r);

  const tab = {
    tamanho,
    entradaLin: mapLin(escolha.entradaLin),
    cristais: escolha.cristais.map(([c, l]) => [c, mapLin(l)]),
    porta: [escolha.porta[0], mapLin(escolha.porta[1])],
    pedras: escolha.pedras.map(([c, l]) => [c, mapLin(l)]),
    solucao: escolha.solucao.map(mapRumo),
  };
  if (resolveuTabuleiro(tab, tab.solucao)) return tab;
  return { tamanho, ...bases[0] };
}

/** Lê o estado salvo do brinquedo (ou começa com os cristais apontando para o lado inicial). */
export function lerBrinquedoCristal(dados = {}, nivel = 'aventura') {
  const tab = tabuleiroDoNivel(nivel);
  const n = tab.cristais.length;
  const iniciais = RUMOS_INICIAIS[nivel] ?? Array(n).fill('L');
  const rumos = Array.isArray(dados?.r) && dados.r.length === n && dados.r.every(r => RUMO_CRISTAL_POR_ID[r])
    ? [...dados.r]
    : [...iniciais];
  const cristal = Number.isInteger(dados?.c) && dados.c >= 0 && dados.c < n ? dados.c : 0;
  const pronto = dados?.f === 'pronto' || resolveuTabuleiro(tab, rumos);
  return {
    f: pronto ? 'pronto' : 'alinhar',
    r: rumos,
    c: cristal,
    e: Number.isInteger(dados?.e) && dados.e >= 0 ? dados.e : 0,
    ultimoIndiceDica: -1,
    ultimoMotivo: '',
  };
}

/** Salva de forma compacta (bem abaixo de 180 letras JSON). */
export function guardarBrinquedoCristal(b) {
  return { f: b.f, r: [...b.r], c: b.c, e: b.e };
}

export function escolherCristal(b, indice, tabuleiro) {
  const max = tabuleiro?.cristais?.length ?? b.r.length;
  if (!Number.isInteger(indice) || indice < 0 || indice >= max) return b;
  return { ...b, c: indice };
}

export function definirRumoCristal(b, indice, rumoId, tabuleiro) {
  if (!RUMO_CRISTAL_POR_ID[rumoId]) return b;
  if (!Number.isInteger(indice) || indice < 0 || indice >= b.r.length) return b;
  const r = [...b.r];
  r[indice] = rumoId;
  const traco = tracarRaio(tabuleiro, r);
  const resolveu = traco.iluminou && traco.atingidos.length === tabuleiro.cristais.length;
  if (resolveu) {
    return { ...b, r, c: indice, f: 'pronto', ultimoMotivo: 'porta' };
  }
  return {
    ...b,
    r,
    c: indice,
    f: 'alinhar',
    e: b.e + 1,
    ultimoMotivo: traco.motivo,
  };
}

/** Dica sem repetir duas vezes seguidas, sem dizer “errado” e seguindo o 4.º ano. */
export function dicaDoCristal(b, traco, nivel = 'aventura') {
  if (b.f === 'pronto') return '';
  if (b.e === 0 && nivel === 'passeio') {
    return 'A luz entra pelo oeste. Toque no cristal 1 e escolha o rumo para o sul!';
  }
  if (b.e === 0) return '';
  const motivo = traco?.motivo && DICAS_CRISTAL[traco.motivo] ? traco.motivo : 'geral';
  const lista = DICAS_CRISTAL[motivo];
  const idx = (b.e + (motivo === b.ultimoMotivo ? 1 : 0)) % lista.length;
  return lista[idx] ?? DICAS_CRISTAL.geral[0];
}
