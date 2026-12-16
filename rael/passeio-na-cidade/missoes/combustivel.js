/**
 * missoes/combustivel.js — missão do caminhão-tanque: encontrar carro sem gasolina,
 * abastecer em 3 passos e vê-lo seguir viagem (seção 1.3, Etapa B5).
 *
 * Módulo puro: sem three, sem DOM.
 */
import { avancarAcao, criarAcao } from '../acao.js';
import { MAPA } from '../mapa.js';
import { sortearLugar } from '../sorteio.js';
import { frenteDoVeiculo } from '../veiculos.js';
import { registrarMissao } from './registro.js';

const FOLGA_MESMA_FAIXA = 3.0;
const FOLGA_OUTRA_FAIXA = 1.9;

export const CORES_CARRO_SEM_COMBUSTIVEL = Object.freeze([0xff8fc8, 0x5fd3c4, 0xb89cff]);

function escolherCor(sortear = Math.random) {
  const indice = Math.min(
    CORES_CARRO_SEM_COMBUSTIVEL.length - 1,
    Math.max(0, Math.floor(sortear() * CORES_CARRO_SEM_COMBUSTIVEL.length)),
  );
  return CORES_CARRO_SEM_COMBUSTIVEL[indice];
}

export const missaoCombustivel = registrarMissao({
  tipo: 'combustivel',
  veiculos: ['tanque'],
  familia: 'trabalho',
  duracaoEstimada: 40,
  sorteiaLugar: true,
  alinhamentoParada: 'frente',
  enquadramentoDaAcao: Object.freeze({
    modo: 'rua',
    distanciaLateral: 4.2,
    distanciaFrontal: 5.2,
    altura: 4.0,
    alturaFoco: 1.5,
  }),
  // Vindo por trás (mesma faixa), a frente do tanque para a 3 m do centro do carro parado:
  // ~1,5 m de vão, como na referência (com 1,9 a cabine tampava a traseira do carro na câmera do
  // jogo). Vindo de frente (outra faixa), para a 1,9 m, ao lado. As duas ≤ 3 m do carro (1.3).
  folgaFrente: FOLGA_MESMA_FAIXA,
  distanciaDeParada: (missao, _alvo, estado, { distEixo, comprimento, direcao }) => {
    const folga = direcao === missao?.direcaoCarro ? FOLGA_MESMA_FAIXA : FOLGA_OUTRA_FAIXA;
    const d = distEixo - frenteDoVeiculo(estado?.veiculo || 'tanque') - folga;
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
    const lugar = sortearLugar('combustivel', {
      estado,
      mapa,
      sortear,
      historico,
      lugarForcado,
      ocupados,
    });
    if (!lugar) return null;
    const cor = escolherCor(sortear);
    const direcaoCarro = lugar.direcao || (lugar.orientacao === 'leste-oeste' ? 'leste' : 'sul');
    return {
      tipo: 'combustivel',
      lugar,
      cor,
      direcaoCarro,
      preparada: true,
    };
  },
  texto: () => 'Abastecer o carro',
  icone: () => 'cidade/bomba-de-combustivel.svg',
  falaPedido: () => 'Um carro ficou sem combustível! Procure o pisca-pisca!',
  falaAcerto: () => 'Tanque cheio! O carro agradece: bi-bi!',
  falaErro: () => null,
  alvoAtual: missao => missao?.lugar || null,
  paraEm: (missao, alvo) => Boolean(missao?.lugar && alvo?.id === missao.lugar.id),
  ehCerto: (missao, alvo) => Boolean(missao?.lugar && alvo?.id === missao.lugar.id),
  aoParar: (estado, missao, alvo) => {
    const acao = criarAcao('combustivel');
    return {
      estado: {
        ...estado,
        acao,
      },
      eventos: [{ tipo: 'acaoPedida', acao: 'combustivel', missao, alvo }],
      cumprida: false,
      zerarAjuda: true,
    };
  },
  avancar: (estado, missao, dt, entrada) => {
    if (!estado.acao || estado.acao.acao !== 'combustivel') return null;
    const res = avancarAcao(estado.acao, dt, entrada);
    const concluiu = res.eventos.some(e => e.tipo === 'acaoConcluida');
    const eventos = [...res.eventos];
    if (concluiu) {
      eventos.push({
        tipo: 'carroAbastecido',
        lugar: missao.lugar,
        cor: missao.cor,
        direcaoCarro: missao.direcaoCarro,
      });
    }
    const feitos = concluiu
      ? { ...(estado.feitos || {}), abastecidos: (estado.feitos?.abastecidos || 0) + 1 }
      : estado.feitos;
    return {
      estado: {
        ...estado,
        acao: res.acao,
        feitos,
      },
      eventos,
      cumprida: concluiu,
      alvo: concluiu ? missao.lugar : null,
    };
  },
});
