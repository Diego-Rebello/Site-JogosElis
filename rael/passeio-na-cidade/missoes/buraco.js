/**
 * missoes/buraco.js — missão da betoneira: tapar buraco na rua com cimento
 * (seção 1.3, Etapa B4).
 *
 * Módulo puro: sem three, sem DOM.
 */
import { avancarAcao, criarAcao } from '../acao.js';
import { MAPA } from '../mapa.js';
import { sortearLugar } from '../sorteio.js';
import { registrarMissao } from './registro.js';

export const missaoBuraco = registrarMissao({
  tipo: 'buraco',
  veiculos: ['betoneira'],
  familia: 'trabalho',
  duracaoEstimada: 40,
  sorteiaLugar: true,
  alinhamentoParada: 'frente',
  folgaFrente: 1.5,
  enquadramentoDaAcao: Object.freeze({
    modo: 'rua',
    distanciaLateral: 3.6,
    distanciaFrontal: 5.2,
    altura: 3.9,
    alturaFoco: 0.9,
  }),
  prepararMissao: ({
    estado,
    mapa = MAPA,
    sortear = Math.random,
    historico = {},
    lugarForcado = null,
    ocupados = [],
  } = {}) => {
    const lugar = sortearLugar('buraco', {
      estado,
      mapa,
      sortear,
      historico,
      lugarForcado,
      ocupados,
    });
    if (!lugar) return null;
    return {
      tipo: 'buraco',
      lugar,
      preparada: true,
    };
  },
  texto: () => 'Tapar buraco na rua',
  icone: () => 'cidade/cone.svg',
  falaPedido: () => 'Tem um buraco na rua! Procure os cones!',
  falaAcerto: () => 'Tapou o buraco! A rua ficou lisinha!',
  falaErro: () => null,
  alvoAtual: missao => missao?.lugar || null,
  paraEm: (missao, alvo) => Boolean(missao?.lugar && alvo?.id === missao.lugar.id),
  ehCerto: (missao, alvo) => Boolean(missao?.lugar && alvo?.id === missao.lugar.id),
  aoParar: (estado, missao, alvo) => {
    const acao = criarAcao('cimento');
    return {
      estado: {
        ...estado,
        acao,
      },
      eventos: [{ tipo: 'acaoPedida', acao: 'cimento', missao, alvo }],
      cumprida: false,
      zerarAjuda: true,
    };
  },
  avancar: (estado, missao, dt, entrada) => {
    if (!estado.acao || estado.acao.acao !== 'cimento') return null;
    const res = avancarAcao(estado.acao, dt, entrada);
    const concluiu = res.eventos.some(e => e.tipo === 'acaoConcluida');
    const feitos = concluiu
      ? { ...(estado.feitos || {}), buracos: (estado.feitos?.buracos || 0) + 1 }
      : estado.feitos;
    return {
      estado: {
        ...estado,
        acao: res.acao,
        feitos,
      },
      eventos: res.eventos,
      cumprida: concluiu,
      alvo: concluiu ? missao.lugar : null,
    };
  },
});
