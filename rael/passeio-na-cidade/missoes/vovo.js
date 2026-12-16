/**
 * missoes/vovo.js — buscar a vovó no Aeroportinho (P20, D4): ela espera na calçada do terminal
 * com a mala; entra no banco da frente e o carro a leva até a casa número N.
 *
 * O progresso fica na própria missão (`aBordo`). Módulo puro: sem three, sem DOM.
 */
import { MAPA } from '../mapa.js';
import { lugaresDaFamilia } from './familia-lugares.js';
import { numeroPorExtenso, registrarMissao } from './registro.js';

function casaAlvo(numero, mapa) {
  return (mapa?.alvos || []).find(a => a.tipo === 'casa' && a.numero === numero) || null;
}

export const missaoVovo = registrarMissao({
  tipo: 'vovo',
  veiculos: ['familia'],
  familia: 'familia',
  duracaoEstimada: 80,
  sorteiaLugar: true,
  prepararMissao: ({ mapa = MAPA, sortear = Math.random, lugarForcado = null } = {}) => {
    const terminal = lugaresDaFamilia(mapa).terminal;
    const casas = (mapa?.alvos || []).filter(a => a.tipo === 'casa').map(a => a.numero);
    if (!terminal || !casas.length) return null;
    const forcado = Number(lugarForcado);
    const numero = casas.includes(forcado)
      ? forcado
      : casas[Math.min(casas.length - 1, Math.floor(sortear() * casas.length))];
    return { tipo: 'vovo', numero, aBordo: false, lugar: terminal, preparada: true };
  },
  texto: missao => (missao?.aBordo ? `Vovó: casa ${missao.numero}` : 'Buscar a vovó'),
  icone: () => 'cidade/vovo.svg',
  falaPedido: missao => (missao?.aBordo
    ? `A vovó está no carro! Vamos levar a vovó para a casa número ${numeroPorExtenso(missao.numero)}!`
    : 'A vovó chegou de avião! Vamos buscar a vovó no aeroporto!'),
  falaAcerto: (missao, alvo) => (alvo?.tipo === 'terminal'
    ? `Oi, vovó! Ela entrou! Vamos para a casa número ${numeroPorExtenso(missao.numero)}!`
    : 'Chegamos! Tchau, vovó! Beijinho!'),
  falaErro: (missao, alvoErrado) => {
    if (!missao?.aBordo || alvoErrado?.tipo !== 'casa') return null;
    return `Essa é a casa número ${numeroPorExtenso(alvoErrado.numero)}. A vovó mora na casa número ${numeroPorExtenso(missao.numero)}!`;
  },
  alvoAtual: (missao, _estado, mapa = MAPA) => (missao?.aBordo ? casaAlvo(missao.numero, mapa) : missao?.lugar || null),
  candidatos: missao => (missao?.lugar ? [missao.lugar] : []),
  paraEm: (missao, alvo) => (missao?.aBordo ? alvo?.tipo === 'casa' : alvo?.id === missao?.lugar?.id),
  ehCerto: (missao, alvo) => (missao?.aBordo
    ? Boolean(alvo?.tipo === 'casa' && alvo.numero === missao.numero)
    : Boolean(alvo && alvo.id === missao?.lugar?.id)),
  aoParar: (estado, missao, alvo) => {
    if (!missao.aBordo) {
      const missoes = estado.missoes.map((m, i) => (i === estado.indiceMissao ? { ...missao, aBordo: true } : m));
      return {
        estado: { ...estado, missoes },
        eventos: [
          { tipo: 'vovoEntrou' },
          { tipo: 'alvoCerto', missao, alvo, parcial: true },
        ],
        cumprida: false,
        zerarAjuda: true,
      };
    }
    return {
      estado: { ...estado, feitos: { ...(estado.feitos || {}), vovo: (estado.feitos?.vovo || 0) + 1 } },
      eventos: [{ tipo: 'vovoEmCasa', numero: missao.numero }],
      cumprida: true,
      alvo,
    };
  },
});
