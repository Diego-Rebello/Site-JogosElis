import { describe, expect, it } from 'vitest';
import {
  ALCANCE_DA_ESTRELA, ESTRELAS_DO_MUNDO, estrelasProximasParaColetar,
} from '../Games/ilhas-dos-dragoes/estrelas.js';
import { CORRENTE_DE_AR, alturaDoTerreno } from '../Games/ilhas-dos-dragoes/mundo.js';
import {
  DADOS_IDADE, alturaDoSuporte, criarEstadoDoVoo, passoDoVoo,
} from '../Games/ilhas-dos-dragoes/voo.js';
import { circuloNaFaixa, obstaculosPerto } from '../Games/ilhas-dos-dragoes/obstaculos.js';

// A Ilha Misteriosa só aparece com as 100 estrelas (X2 da proposta da expansão, seção 2.0).
// Uma estrela que ninguém consegue pegar trancaria a ilha para sempre. Aqui um piloto robô voa
// até cada uma com a física de verdade do jogo: a mesma chamada de `jogo.js` (terreno, Ilhas do
// Céu, árvores e pedras, corrente de ar, teto) e a mesma conta de coleta.

const PODERES = ['rajada', 'mergulho', 'canto', 'chama', 'gelo', 'nuvem', 'luz'];
const CENTRO = ALCANCE_DA_ESTRELA.adulto.centro;
const DT = 1 / 30;
const TEMPO_MAXIMO = 40;
const TETO_ADULTO = DADOS_IDADE.adulto.teto;
const RAIO_CORRENTE = 18;
const obstaculos = (x, z) => obstaculosPerto(x, z);

function rumoGraus(dx, dz) {
  return ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
}

function deltaAngular(de, para) {
  return ((para - de + 540) % 360) - 180;
}

/** O ponto de partida é ar livre: nada de começar dentro de uma Ilha do Céu, árvore ou pedra. */
function arLivre(x, y, z) {
  if (y > TETO_ADULTO - 2) return false;
  if (y < alturaDoSuporte(alturaDoTerreno, x, z, y) + 10) return false;
  return !obstaculosPerto(x, z).some((o) => {
    const c = circuloNaFaixa(o, y - 4, y + 4);
    return c && Math.hypot(x - c.x, z - c.z) < c.raio + 4;
  });
}

/** Lugares de partida razoáveis perto da estrela, do jeito que ela chegaria jogando. */
function partidas(estrela) {
  const lista = [];
  if (Math.hypot(estrela.x - CORRENTE_DE_AR.x, estrela.z - CORRENTE_DE_AR.z) < RAIO_CORRENTE) {
    // Parada dentro da corrente, abaixo da estrela: a corrente leva para cima.
    lista.push(criarEstadoDoVoo({ x: estrela.x + 3, y: Math.max(1, estrela.y - 25), z: estrela.z, modo: 'voo' }));
  }
  for (let k = 0; k < 8; k += 1) {
    const a = (k * Math.PI) / 4;
    const dist = estrela.submersa ? 20 : 40;
    const x = estrela.x + Math.sin(a) * dist;
    const z = estrela.z - Math.cos(a) * dist;
    const direcao = rumoGraus(estrela.x - x, estrela.z - z);
    if (estrela.submersa) {
      if (alturaDoTerreno(x, z) < -0.5) lista.push(criarEstadoDoVoo({ x, y: 0.2, z, modo: 'nadando', direcao }));
      continue;
    }
    for (const acima of [0, 20, 40]) {
      const y = Math.max(estrela.y + acima, alturaDoSuporte(alturaDoTerreno, x, z, estrela.y + acima) + 12);
      if (!arLivre(x, y, z)) continue;
      lista.push({ ...criarEstadoDoVoo({ x, y, z, modo: 'voo', direcao }), velocidade: 20 });
    }
  }
  return lista;
}

/** Só as teclas que ela tem: setas, subir, descer, frente e freio. */
function comando(s, alvo) {
  const dx = alvo.x - s.x;
  const dz = alvo.z - s.z;
  const dh = Math.hypot(dx, dz);
  const dy = alvo.y - CENTRO - s.y;
  const d = deltaAngular(s.direcao, rumoGraus(dx, dz));
  const e = { giro: dh > 1.5 ? Math.max(-1, Math.min(1, d / 25)) : 0 };
  if (s.modo === 'nadando') {
    e.frente = dh > 2;
    if (dh < 6 && dy < -1) e.descer = true;
  } else if (s.modo === 'mergulho') {
    if (dh < 3) e.freio = true;
    if (dy > 0.5) e.subir = true;
    else if (dy < -0.5) e.descer = true;
  } else if (s.modo === 'chao') {
    e.subir = true;
  } else {
    if ((Math.abs(d) > 60 && dh < 25) || dh < 8) e.freio = true;
    if (dy > 1) e.subir = true;
    else if (dy < -1) e.descer = true;
  }
  return e;
}

/** Voa até `alvo`; `pega(s)` diz se a estrela entrou. */
function voarAte(inicio, alvo, pega) {
  let s = inicio;
  for (let t = 0; t < TEMPO_MAXIMO; t += DT) {
    s = passoDoVoo(s, comando(s, alvo), DT, {
      alturaDoChao: alturaDoTerreno,
      idade: 'adulto',
      poderes: PODERES,
      zonaDoCeu: Boolean(s.naZonaDoCeu),
      obstaculos,
    }).estadoDoVoo;
    if (pega(s)) return true;
  }
  return false;
}

function alcancavel(estrela, pega) {
  return partidas(estrela).some(inicio => voarAte(inicio, estrela, pega));
}

describe('Ilhas dos Dragões — as 100 estrelas podem ser pegas (porta da Ilha Misteriosa)', () => {
  it('um dragão adulto com os 7 poderes pega cada uma das 100 estrelas', () => {
    const presas = ESTRELAS_DO_MUNDO.filter(estrela => !alcancavel(
      estrela,
      s => estrelasProximasParaColetar(s, [], PODERES, 'adulto').includes(estrela.indice),
    ));
    expect(presas.map(e => `${e.indice} (${e.lugar}, ${e.tipo}, y=${e.y})`)).toEqual([]);
  });

  it('o piloto não pega estrela impossível (acima do teto, enterrada no chão ou no fundo)', () => {
    const vulcao = { x: 25, z: -335 };
    const falsas = [
      { x: 0, y: TETO_ADULTO + 50, z: 250, submersa: false },
      { ...vulcao, y: alturaDoTerreno(vulcao.x, vulcao.z) - 12, submersa: false },
      { x: 300, y: alturaDoTerreno(300, 470) - 8, z: 470, submersa: true },
    ];
    for (const f of falsas) {
      // A mesma conta de `estrelasProximasParaColetar`, para uma estrela fora da lista congelada.
      const pega = s => Math.hypot(s.x - f.x, s.y + CENTRO - f.y, s.z - f.z) <= ALCANCE_DA_ESTRELA.adulto.raio
        && (!f.submersa || s.y < 0);
      expect(alcancavel(f, pega), JSON.stringify(f)).toBe(false);
    }
  });
});
