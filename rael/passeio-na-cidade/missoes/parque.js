import { MAPA, NO_PARQUE } from '../mapa.js';
import { numeroPorExtenso, registrarMissao } from './registro.js';

export const missaoParque = registrarMissao({
  tipo: 'pulos',
  veiculos: ['carro'],
  familia: 'parque',
  duracaoEstimada: 40,
  estacionaNoParque: true,
  noPertoDoAlvo: NO_PARQUE,
  prepararMissao: ({ quantidade = 3 } = {}) => ({ tipo: 'pulos', quantidade }),
  texto: missao => `Pulos do dino: ${Array.from({ length: missao.quantidade || 3 }, (_, i) => i + 1).join('-')}`,
  icone: () => 'dinossauro.svg',
  falaPedido: (missao, { proximoBloco = 1 } = {}) => (
    `Ajude o dino a pular! Toque no bloco número ${numeroPorExtenso(proximoBloco)}.`
  ),
  falaAcerto: missao => {
    const quantidade = Math.max(3, missao?.quantidade || 3);
    const contagem = Array.from({ length: quantidade }, (_, i) => numeroPorExtenso(i + 1)).join(', ');
    return `${contagem.charAt(0).toUpperCase()}${contagem.slice(1)}! O dino adorou!`;
  },
  falaErro: () => null,
  alvoAtual: (_missao, estado, mapa = MAPA) => {
    const proximoBloco = estado?.blocos?.proximo || 1;
    return mapa?.alvos?.find(a => a.tipo === 'bloco' && a.numero === proximoBloco)
      || mapa?.alvos?.find(a => a.tipo === 'bloco')
      || null;
  },
  paraEm: () => false,
  ehCerto: (_missao, alvo) => Boolean(alvo && alvo.tipo === 'bloco'),
  aoParar: (estado, _missao, alvo) => ({ estado, eventos: [], cumprida: false, alvo }),
  aplicarPuloAnterior: estado => ({
    ...estado,
    feitos: { ...estado.feitos, pulos: true },
  }),
  aoPularPara: estado => ({
    ...estado,
    blocos: { ativo: true, proximo: 1, emCima: 0, pulo: null },
  }),
}, { apelidos: ['parque'] });
