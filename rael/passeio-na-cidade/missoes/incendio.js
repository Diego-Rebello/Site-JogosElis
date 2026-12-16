/**
 * missoes/incendio.js — missão do caminhão de bombeiros (seção 1.3, Etapa B2).
 *
 * Módulo puro: sem three, sem DOM.
 */
import { avancarAcao, criarAcao } from '../acao.js';
import { MAPA } from '../mapa.js';
import { criarSorteio, sortearLugar } from '../sorteio.js';
import { numeroPorExtenso, registrarMissao } from './registro.js';

const MORADORES = Object.freeze(['cachorro', 'gato', 'coelho', 'pato']);

function falaDePedido(lugar) {
  if (lugar?.numero) {
    return `Fogo na casa número ${numeroPorExtenso(lugar.numero)}! Siga a fumaça!`;
  }
  return 'Fogo numa casa! Siga a fumaça!';
}

export const missaoIncendio = registrarMissao({
  tipo: 'incendio',
  veiculos: ['bombeiros'],
  familia: 'trabalho',
  duracaoEstimada: 45,
  sorteiaLugar: true,
  alinhamentoParada: 'frente',
  enquadramentoDaAcao: Object.freeze({
    modo: 'lote',
    distanciaLateral: 4.5,
    distanciaFrontal: 5.5,
    altura: 4.2,
    alturaFoco: 2.0,
  }),
  prepararMissao: ({
    estado,
    mapa = MAPA,
    sortear = Math.random,
    historico = {},
    lugarForcado = null,
    ocupados = [],
  } = {}) => {
    const lugar = sortearLugar('incendio', {
      estado,
      mapa,
      sortear,
      historico,
      lugarForcado,
      ocupados,
    });
    if (!lugar) return null;
    const morador = criarSorteio(sortear).escolher(MORADORES) || 'cachorro';
    return {
      tipo: 'incendio',
      lugar,
      morador,
      preparada: true,
    };
  },
  texto: missao => (missao?.lugar?.numero ? `Incêndio na casa ${missao.lugar.numero}` : 'Apagar incêndio'),
  icone: () => 'cidade/fogo.svg',
  falaPedido: missao => falaDePedido(missao?.lugar),
  falaAcerto: () => 'Apagou o fogo! Os bombeiros salvaram a casa!',
  falaErro: () => null,
  alvoAtual: missao => missao?.lugar || null,
  paraEm: (missao, alvo) => Boolean(missao?.lugar && alvo?.id === missao.lugar.id),
  ehCerto: (missao, alvo) => Boolean(missao?.lugar && alvo?.id === missao.lugar.id),
  aoParar: (estado, missao, alvo) => {
    const acao = criarAcao('agua');
    return {
      estado: {
        ...estado,
        acao,
        sirene: Math.max(estado.sirene || 0, 3),
      },
      eventos: [{ tipo: 'acaoPedida', acao: 'agua', missao, alvo }],
      cumprida: false,
      zerarAjuda: true,
    };
  },
  avancar: (estado, missao, dt, entrada) => {
    if (!estado.acao || estado.acao.acao !== 'agua') return null;
    const res = avancarAcao(estado.acao, dt, entrada);
    const concluiu = res.eventos.some(e => e.tipo === 'acaoConcluida');
    const feitos = concluiu
      ? { ...(estado.feitos || {}), incendios: (estado.feitos?.incendios || 0) + 1 }
      : estado.feitos;
    return {
      estado: {
        ...estado,
        acao: res.acao,
        feitos,
        ...(concluiu ? { sirene: 0 } : {}),
      },
      eventos: res.eventos,
      cumprida: concluiu,
      alvo: concluiu ? missao.lugar : null,
    };
  },
});
