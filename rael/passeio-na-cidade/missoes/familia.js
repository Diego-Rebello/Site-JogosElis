/**
 * missoes/familia.js — o “Dia da família” do Carro da família (P20, Fase D): monta o passeio
 * com as missões do dia a dia que existem no mapa e a garagem no fim.
 *
 * Módulo puro: sem three, sem DOM.
 */
import { MAPA } from '../mapa.js';
import { criarSorteio } from '../sorteio.js';
import { lugaresDaFamilia } from './familia-lugares.js';

/** Quantas missões (cartas) o Dia da família tem em cada nível, sem contar a garagem. */
export const MISSOES_DO_DIA_POR_NIVEL = Object.freeze({ curto: 2, medio: 3, longo: 4 });

/**
 * Cartas do Dia da família: cada uma vira uma ou mais missões seguidas. `existe(lugares, mapa)`
 * diz se o mapa tem o lugar dela; `primeira` põe a carta no começo (o tanque está vazio).
 */
export const CARTAS_DO_DIA = Object.freeze([
  Object.freeze({
    id: 'posto',
    primeira: true,
    existe: lugares => Boolean(lugares?.posto),
    missoes: () => [{ tipo: 'posto' }],
  }),
  Object.freeze({
    id: 'mercado',
    existe: lugares => (lugares?.vagasDoMercado?.length || 0) > 0,
    missoes: () => [{ tipo: 'mercado' }],
  }),
  Object.freeze({
    id: 'estacionar',
    existe: lugares => (lugares?.vagasComFigura?.length || 0) > 0,
    missoes: () => [{ tipo: 'estacionar' }],
  }),
  Object.freeze({
    id: 'escola',
    existe: (lugares, mapa) => Boolean(lugares?.escola) && (mapa?.alvos || []).some(a => a.tipo === 'casa'),
    missoes: () => [{ tipo: 'escola' }],
  }),
  Object.freeze({
    id: 'vovo',
    existe: (lugares, mapa) => Boolean(lugares?.terminal) && (mapa?.alvos || []).some(a => a.tipo === 'casa'),
    missoes: () => [{ tipo: 'vovo' }],
  }),
  Object.freeze({
    id: 'sorveteria',
    existe: lugares => Boolean(lugares?.sorveteria),
    missoes: () => [{ tipo: 'sorveteria' }],
  }),
  Object.freeze({
    id: 'lavar',
    existe: (_l, mapa) => Boolean(mapa?.lavaRapido && mapa?.pocas?.length),
    missoes: () => [{ tipo: 'lama' }, { tipo: 'lavaRapido' }],
  }),
  Object.freeze({
    id: 'casa',
    reserva: true,
    existe: (_l, mapa) => (mapa?.alvos || []).some(a => a.tipo === 'casa'),
    missoes: (_nivel, sorteio, mapa) => {
      const numeros = (mapa?.alvos || []).filter(a => a.tipo === 'casa').map(a => a.numero);
      return [{ tipo: 'casa', numero: sorteio.escolher(numeros) }];
    },
  }),
]);

/**
 * Monta o Dia da família: `MISSOES_DO_DIA_POR_NIVEL[nivel]` cartas sorteadas sem repetir entre as
 * que existem no mapa (a carta de reserva só entra se faltar carta) e a garagem no fim.
 */
export function montarDiaDaFamilia(nivel = 'curto', sortear = Math.random, { mapa = MAPA } = {}) {
  const base = {
    nivel,
    baloesVisiveis: [],
    baloesLugares: null,
    ponteBaixa: true,
    portaoAberto: true,
  };
  if (nivel === 'livre') return { ...base, missoes: [] };

  const sorteio = criarSorteio(sortear);
  const lugares = lugaresDaFamilia(mapa);
  const quantas = MISSOES_DO_DIA_POR_NIVEL[nivel] ?? MISSOES_DO_DIA_POR_NIVEL.medio;
  const existem = CARTAS_DO_DIA.filter(c => c.existe(lugares, mapa));
  const principais = sorteio.embaralhar(existem.filter(c => !c.reserva));
  const reservas = existem.filter(c => c.reserva);
  const escolhidas = principais.slice(0, quantas);
  while (escolhidas.length < quantas && reservas.length) {
    escolhidas.push(reservas[0]);
  }
  escolhidas.sort((a, b) => Number(Boolean(b.primeira)) - Number(Boolean(a.primeira)));
  const missoes = escolhidas.flatMap(c => c.missoes(nivel, sorteio, mapa, lugares));
  missoes.push({ tipo: 'garagem' });
  return { ...base, missoes };
}
