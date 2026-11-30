/**
 * missoes/socorro.js — missão da ambulância (P19, seções 1.2–1.7 e 2.2):
 * buscar um bichinho em uma das 7 casas do socorro com a maca (3 toques) e levar
 * até o hospital.
 *
 * Módulo puro: sem three, sem DOM.
 */
import { avancarAcao, criarAcao } from '../acao.js';
import { MAPA, RECUO_DA_MACA } from '../mapa.js';
import { criarSorteio, sortearLugar } from '../sorteio.js';
import { traseiraDoVeiculo } from '../veiculos.js';
import { BICHOS, LISTA_BICHOS } from './passageiro.js';
import { numeroPorExtenso, registrarMissao } from './registro.js';

export const LINHA_DO_TEMPO_DA_ENTREGA = Object.freeze({
  portas: 0.4,
  ateAPorta: 1.2,
  entra: 0.6,
  cuidado: 1.5,
  sai: 0.8,
});

export const DESPEDIDA = Object.freeze({
  aceno: 1.2,
  vaiEmbora: 2.0,
});

/** True enquanto a missão atual é `socorro` (luzes de emergência piscam durante o chamado). */
export function luzesDeEmergencia(estado) {
  if (!estado || estado.concluido) return false;
  if ((estado.veiculo || 'carro') !== 'ambulancia') return false;
  const atual = estado.missoes?.[estado.indiceMissao || 0];
  return atual?.tipo === 'socorro';
}

/** True enquanto a ambulância está na entrega no hospital ou no consultório (setas travadas). */
export function socorroTravaOCarro(estado) {
  const fase = estado?.socorro?.fase;
  return fase === 'entregando' || fase === 'consulta';
}

function nomeDoBicho(bicho) {
  return BICHOS[bicho]?.nome || 'bichinho';
}

export const missaoSocorro = registrarMissao({
  tipo: 'socorro',
  veiculos: ['ambulancia'],
  familia: 'trabalho',
  duracaoEstimada: 55,
  sorteiaLugar: true,
  distanciaDeParada: (missao, alvo, estado, { distEixo, comprimento }) => {
    const d = distEixo + traseiraDoVeiculo(estado?.veiculo || 'ambulancia') + RECUO_DA_MACA;
    return Math.max(0.1, Math.min(comprimento - 0.1, d));
  },
  prepararMissao: ({
    estado,
    mapa = MAPA,
    sortear = Math.random,
    historico = {},
    lugarForcado = null,
    ocupados = [],
  } = {}) => {
    const histCasa = (historico?.socorro || []).slice(-1);
    let lugar = sortearLugar('socorro', {
      estado,
      mapa,
      sortear,
      historico: { socorro: histCasa },
      lugarForcado,
      ocupados,
    });
    if (!lugar && !lugarForcado) {
      lugar = sortearLugar('socorro', { estado, mapa, sortear, historico: {}, ocupados });
    }
    if (!lugar) return null;

    const { escolher } = criarSorteio(sortear);
    const ultimoBicho = historico?.socorroBicho?.slice(-1)?.[0] || null;
    const bichosLivres = LISTA_BICHOS.filter(b => b !== ultimoBicho);
    const bicho = escolher(bichosLivres.length ? bichosLivres : LISTA_BICHOS) || 'coelho';

    return {
      tipo: 'socorro',
      lugar,
      bicho,
      dodoi: null,
      aBordo: false,
      preparada: true,
      outrosLugares: {
        socorroBicho: bicho,
      },
    };
  },
  texto: missao => {
    if (missao?.aBordo) {
      return `Levar o ${nomeDoBicho(missao.bicho)} ao hospital`;
    }
    return missao?.lugar?.numero ? `Socorro na casa ${missao.lugar.numero}` : 'Socorro';
  },
  icone: missao => (missao?.aBordo ? 'cidade/hospital.svg' : 'cidade/ambulancia.svg'),
  falaPedido: missao => {
    const bicho = nomeDoBicho(missao?.bicho);
    if (missao?.aBordo) {
      return `Leve o ${bicho} para o hospital. Siga a cruz vermelha!`;
    }
    if (missao?.lugar?.numero) {
      return `Alô, ambulância! O ${bicho} precisa de ajuda na casa número ${numeroPorExtenso(missao.lugar.numero)}. Siga a cruz vermelha!`;
    }
    return `Alô, ambulância! O ${bicho} precisa de ajuda. Siga a cruz vermelha!`;
  },
  falaAcerto: missao => `O ${nomeDoBicho(missao?.bicho)} ficou bom! Obrigado, ambulância!`,
  falaErro: () => null,
  alvoAtual: missao => (missao?.aBordo ? null : (missao?.lugar || null)),
  paraEm: (missao, alvo) => {
    if (missao?.aBordo) return false;
    return Boolean(missao?.lugar && alvo?.tipo === 'casaDoSocorro' && alvo.id === missao.lugar.id);
  },
  ehCerto: (missao, alvo) => {
    if (missao?.aBordo) return false;
    return Boolean(missao?.lugar && alvo?.tipo === 'casaDoSocorro' && alvo.id === missao.lugar.id);
  },
  aoParar: (estado, missao, alvo) => ({
    estado: {
      ...estado,
      socorro: { fase: 'maca', t: 0, cuidado: null, erros: 0, parado: 0 },
      acao: criarAcao('maca'),
    },
    eventos: [{ tipo: 'acaoPedida', acao: 'maca', missao, alvo }],
    cumprida: false,
    zerarAjuda: true,
  }),
  avancar: (estado, missao, dt, entrada) => {
    if (estado?.socorro?.fase !== 'maca' || !estado.acao || estado.acao.acao !== 'maca') return null;
    const res = avancarAcao(estado.acao, dt, entrada);
    const eventos = [...res.eventos];
    const passo2 = res.eventos.find(e => e.tipo === 'acaoPasso' && e.passo === 2);
    if (passo2) {
      eventos.push({ tipo: 'pacienteNaMaca', bicho: missao.bicho });
    }
    const concluiu = res.eventos.some(e => e.tipo === 'acaoConcluida');
    if (concluiu) {
      const missoes = (estado.missoes || []).map((m, i) => (
        i === (estado.indiceMissao || 0) ? { ...m, aBordo: true } : m
      ));
      eventos.push({ tipo: 'pacienteNaAmbulancia', bicho: missao.bicho });
      return {
        estado: {
          ...estado,
          missoes,
          acao: null,
          socorro: { ...estado.socorro, fase: 'a-caminho', t: 0 },
          tentativas: 0,
          ajudaVisivel: false,
        },
        eventos,
        cumprida: false,
      };
    }
    return {
      estado: {
        ...estado,
        acao: res.acao,
      },
      eventos,
      cumprida: false,
    };
  },
});
