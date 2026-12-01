// espalhamento.js — posições determinísticas de árvores, pedras, plantas e corais (PURO).

import {
  ILHAS, LUGARES, alturaDoTerreno, criarSorteio, inclinacao, ruido,
} from './mundo.js';

export const REGRAS = Object.freeze({
  campo: {
    tentativas: 420,
    itens: [
      ['arvore', 0.3],
      ['arvore2', 0.12],
      ['arbusto', 0.18],
      ['arbusto2', 0.1],
      ['rocha', 0.08],
    ],
  },
  floresta: {
    tentativas: 1300,
    itens: [
      ['arvoreF', 0.42],
      ['arvoreF2', 0.2],
      ['pinheiro', 0.12],
      ['cogumelo1', 0.04],
      ['cogumelo2', 0.035],
      ['cogumelo3', 0.03],
      ['arbusto3', 0.08],
    ],
  },
  vulcao: {
    tentativas: 520,
    itens: [
      ['seca', 0.12],
      ['basalto', 0.22],
      ['arvoreV', 0.1],
    ],
  },
  gelo: {
    tentativas: 800,
    itens: [
      ['pinheiroN', 0.38],
      ['espinhos', 0.08],
      ['rochaF', 0.1],
    ],
  },
  recife: {
    tentativas: 500,
    itens: [
      ['palmeira', 0.34],
      ['arbustoR', 0.12],
    ],
  },
  canion: {
    tentativas: 650,
    itens: [
      ['cristalR', 0.035],
      ['cristalL', 0.03],
      ['rochaC', 0.18],
      ['secaC', 0.06],
      ['arvoreC', 0.06],
    ],
  },
});

export function pertoDeLugar(x, z, raio = 12) {
  return LUGARES.some(l => Math.hypot(l.x - x, l.z - z) < raio);
}

/** Gera a lista determinística `{ tipo, x, y, z, giro, escala }` para uma ilha. */
export function espalharIlha(ilha) {
  const regra = REGRAS[ilha.bioma];
  if (!regra) return [];
  const sorteio = criarSorteio(ilha.semente * 7 + 101);
  const lista = [];

  for (let k = 0; k < regra.tentativas; k += 1) {
    const ang = sorteio() * Math.PI * 2;
    const r = Math.sqrt(sorteio()) * ilha.raio * 0.98;
    const x = ilha.x + Math.cos(ang) * r;
    const z = ilha.z + Math.sin(ang) * r;
    const y = alturaDoTerreno(x, z);
    const s = inclinacao(x, z);
    let escolha = sorteio();
    if (y < 2.6 || s > 0.75 || pertoDeLugar(x, z, 12)) continue;
    if (ilha.bioma === 'gelo' && y > 75) continue;
    if (ilha.bioma === 'vulcao' && y > 70) continue;
    if (ruido(x / 45, z / 45, ilha.semente) < -0.25 && ilha.bioma !== 'floresta') continue;
    for (const [tipo, chance] of regra.itens) {
      if (escolha < chance) {
        lista.push({
          tipo,
          x,
          y: y - 0.25,
          z,
          giro: sorteio() * Math.PI * 2,
          escala: 0.8 + sorteio() * 0.6,
        });
        break;
      }
      escolha -= chance;
    }
  }
  return lista;
}

/** Gera a lista determinística de corais na Lagoa de Cristal (debaixo d'água). */
export function espalharCorais() {
  const lagoa = ILHAS.find(i => i.id === 'lagoa');
  const sorteio = criarSorteio(90001);
  const lista = [];
  for (let k = 0; k < 600; k += 1) {
    const ang = sorteio() * Math.PI * 2;
    const r = Math.sqrt(sorteio()) * lagoa.raio * 1.1;
    const x = lagoa.x + Math.cos(ang) * r;
    const z = lagoa.z + Math.sin(ang) * r;
    const y = alturaDoTerreno(x, z);
    if (y > -0.9 || y < -7) continue;
    const c = Math.floor(sorteio() * 3);
    const tipo = Math.floor(sorteio() * 3);
    lista.push({
      tipo: `coral${c}-${tipo}`,
      x,
      y,
      z,
      giro: sorteio() * 6.28,
      escala: 0.8 + sorteio() * 0.8,
    });
  }
  return lista;
}

/** Espalhamento completo do arquipélago: `{ porIlha, corais }`. */
export function espalharMundo() {
  const porIlha = {};
  for (const ilha of ILHAS) {
    porIlha[ilha.id] = espalharIlha(ilha);
  }
  const corais = espalharCorais();
  return { porIlha, corais };
}
