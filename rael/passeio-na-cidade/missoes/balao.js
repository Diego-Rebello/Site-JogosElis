import { MAPA } from '../mapa.js';
import { registrarMissao } from './registro.js';

export const CORES_BALAO = Object.freeze(['vermelho', 'azul', 'amarelo', 'verde']);

export const missaoBalao = registrarMissao({
  tipo: 'balao',
  veiculos: ['carro'],
  familia: 'balao',
  // Medição com robô (20 sementes): média 4,9 s; com folga da criança: 30 s (Etapa E1).
  duracaoEstimada: 30,
  prepararMissao: ({ cor }) => ({ tipo: 'balao', cor }),
  texto: missao => `Balão ${missao.cor}`,
  icone: () => 'cidade/balao.svg',
  iconeTipo: 'balao',
  falaPedido: missao => `Pega o balão ${missao.cor}!`,
  falaAcerto: missao => `Pegou o balão ${missao.cor}! Ele vai passear com você.`,
  falaErro: (missao, alvoErrado) => {
    const tipoDoAlvo = alvoErrado?.tipo || 'balao';
    if (tipoDoAlvo !== 'balao') return null;
    return `Esse balão é ${alvoErrado.cor}. Procura o balão ${missao.cor}!`;
  },
  alvoAtual: (missao, estado, mapa = MAPA) => (
    estado?.baloesLugares?.[missao.cor]
    || mapa?.alvos?.find(a => a.tipo === 'balao' && a.cor === missao.cor)
    || null
  ),
  paraEm: (_missao, alvo, estado) => {
    const visiveis = estado?.baloesVisiveis || CORES_BALAO;
    const noCarro = estado?.baloesNoCarro || [];
    return alvo.tipo === 'balao' && visiveis.includes(alvo.cor) && !noCarro.includes(alvo.cor);
  },
  ehCerto: (missao, alvo) => Boolean(alvo && alvo.tipo === 'balao' && alvo.cor === missao.cor),
  aoParar: (estado, missao, alvo) => {
    const baloesNoCarro = [...(estado.baloesNoCarro || [])];
    if (!baloesNoCarro.includes(missao.cor)) baloesNoCarro.push(missao.cor);
    const feitos = {
      ...estado.feitos,
      baloes: (estado.feitos?.baloes || 0) + 1,
    };
    return {
      estado: { ...estado, baloesNoCarro, feitos },
      eventos: [],
      cumprida: true,
      alvo,
    };
  },
  aplicarPuloAnterior: (estado, missao) => ({
    ...estado,
    baloesNoCarro: [...(estado.baloesNoCarro || []), missao.cor],
  }),
});
