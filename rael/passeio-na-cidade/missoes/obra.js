/**
 * missoes/obra.js — missão da betoneira: levar cimento e construir um prédio em 3 etapas
 * (seção 1.3, Etapa B4).
 *
 * Módulo puro: sem three, sem DOM.
 */
import { avancarAcao, criarAcao } from '../acao.js';
import { MAPA } from '../mapa.js';
import { sortearLugar } from '../sorteio.js';
import { registrarMissao } from './registro.js';

export const missaoObra = registrarMissao({
  tipo: 'obra',
  veiculos: ['betoneira'],
  familia: 'trabalho',
  // Medição com robô (20 sementes): média 16,2 s; com folga da criança: 55 s (Etapa E1).
  duracaoEstimada: 55,
  sorteiaLugar: true,
  alinhamentoParada: 'traseira',
  enquadramentoDaAcao: Object.freeze({
    modo: 'lote',
    distanciaLateral: 5.2,
    distanciaFrontal: -5.5,
    altura: 4.8,
    alturaFoco: 2.4,
  }),
  prepararMissao: ({
    estado,
    mapa = MAPA,
    sortear = Math.random,
    historico = {},
    lugarForcado = null,
    ocupados = [],
  } = {}) => {
    const obrasFeitas = estado?.obrasFeitas || [];
    const historicoSemRepetir = {
      ...(historico || {}),
      obra: [...new Set([...(historico?.obra || []), ...obrasFeitas])].slice(-10),
    };
    let lugar = sortearLugar('obra', {
      estado,
      mapa,
      sortear,
      historico: historicoSemRepetir,
      lugarForcado,
      ocupados,
    });
    if (!lugar && !lugarForcado) {
      // Fallback: evita apenas os lotes já feitos neste plantão.
      lugar = sortearLugar('obra', {
        estado,
        mapa,
        sortear,
        historico: { obra: obrasFeitas },
        ocupados,
      });
    }
    if (!lugar) return null;
    return {
      tipo: 'obra',
      lugar,
      preparada: true,
    };
  },
  texto: () => 'Levar cimento à obra',
  icone: () => 'cidade/obra.svg',
  falaPedido: () => 'A obra precisa de cimento! Siga o guindaste amarelo!',
  falaAcerto: () => 'O prédio ficou pronto! Que bonito!',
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
        obra: { lote: missao.lugar.id, etapa: 0 },
      },
      eventos: [{ tipo: 'acaoPedida', acao: 'cimento', missao, alvo }],
      cumprida: false,
      zerarAjuda: true,
    };
  },
  avancar: (estado, missao, dt, entrada) => {
    if (!estado.acao || estado.acao.acao !== 'cimento') return null;
    const res = avancarAcao(estado.acao, dt, entrada);
    const eventos = [...res.eventos];
    let obra = estado.obra ? { ...estado.obra } : { lote: missao.lugar.id, etapa: 0 };

    for (const ev of res.eventos) {
      if (ev.tipo === 'acaoPasso') {
        obra = { lote: missao.lugar.id, etapa: ev.passo };
        eventos.push({ tipo: 'obraSubiu', etapa: ev.passo, lote: missao.lugar.id });
      }
    }

    const concluiu = res.eventos.some(e => e.tipo === 'acaoConcluida');
    const obrasFeitas = concluiu && !estado.obrasFeitas?.includes(missao.lugar.id)
      ? [...(estado.obrasFeitas || []), missao.lugar.id]
      : (estado.obrasFeitas || []);
    const feitos = concluiu
      ? { ...(estado.feitos || {}), obras: (estado.feitos?.obras || 0) + 1 }
      : estado.feitos;

    return {
      estado: {
        ...estado,
        acao: res.acao,
        obra,
        obrasFeitas,
        feitos,
      },
      eventos,
      cumprida: concluiu,
      alvo: concluiu ? missao.lugar : null,
    };
  },
});
