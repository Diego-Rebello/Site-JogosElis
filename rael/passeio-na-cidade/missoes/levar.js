import { MAPA } from '../mapa.js';
import { CORES_BALAO } from './balao.js';
import { numeroPorExtenso, registrarMissao } from './registro.js';

/** Na missão “levar” (ou legado “balaoParaCasa”), diz se o balão já está no carro. */
export function balaoJaNoCarro(missao, baloesNoCarro = []) {
  const ehBalao = missao?.tipo === 'balaoParaCasa'
    || (missao?.tipo === 'levar' && (missao.item ?? 'balao') === 'balao');
  return ehBalao && baloesNoCarro.includes(missao.cor);
}

export const missaoLevar = registrarMissao({
  tipo: 'levar',
  veiculos: ['carro', 'policia'],
  familia: 'entrega',
  duracaoEstimada: 40,
  prepararMissao: ({ item = 'balao', cor, numero }) => ({ tipo: 'levar', item, cor, numero }),
  texto: missao => `Balão ${missao.cor} para a casa ${missao.numero}`,
  icone: () => 'cidade/balao.svg',
  iconeTipo: 'levar',
  falaPedido: (missao, { baloesNoCarro = [] } = {}) => (
    balaoJaNoCarro(missao, baloesNoCarro)
      ? `Pegou o balão ${missao.cor}! Agora a casa número ${numeroPorExtenso(missao.numero)}.`
      : `Leve o balão ${missao.cor} para a casa número ${numeroPorExtenso(missao.numero)}!`
  ),
  falaAcerto: (missao, alvo = null) => (
    alvo?.tipo === 'balao'
      ? `Pegou o balão ${missao.cor}! Agora a casa número ${numeroPorExtenso(missao.numero)}.`
      : 'Entregou o balão! Que presente bonito!'
  ),
  falaErro: (missao, alvoErrado) => {
    const tipoDoAlvo = alvoErrado?.tipo;
    if (tipoDoAlvo === 'balao') {
      return `Esse balão é ${alvoErrado.cor}. Procura o balão ${missao.cor}!`;
    }
    if (tipoDoAlvo === 'casa') {
      return `Essa é a casa número ${numeroPorExtenso(alvoErrado.numero)}. Procura a casa número ${numeroPorExtenso(missao.numero)}!`;
    }
    return null;
  },
  alvoAtual: (missao, estado, mapa = MAPA) => {
    const baloesNoCarro = estado?.baloesNoCarro || [];
    return balaoJaNoCarro(missao, baloesNoCarro)
      ? (mapa?.alvos?.find(a => a.tipo === 'casa' && a.numero === missao.numero) || null)
      : (mapa?.alvos?.find(a => a.tipo === 'balao' && a.cor === missao.cor) || null);
  },
  paraEm: (missao, alvo, estado) => {
    const baloesNoCarro = estado?.baloesNoCarro || [];
    const baloesVisiveis = estado?.baloesVisiveis || CORES_BALAO;
    if (!balaoJaNoCarro(missao, baloesNoCarro)) {
      return alvo.tipo === 'balao' && baloesVisiveis.includes(alvo.cor) && !baloesNoCarro.includes(alvo.cor);
    }
    return alvo.tipo === 'casa';
  },
  ehCerto: (missao, alvo, estado) => {
    if (!alvo) return false;
    const baloesNoCarro = estado?.baloesNoCarro || [];
    return balaoJaNoCarro(missao, baloesNoCarro)
      ? (alvo.tipo === 'casa' && alvo.numero === missao.numero)
      : (alvo.tipo === 'balao' && alvo.cor === missao.cor);
  },
  aoParar: (estado, missao, alvo) => {
    const baloesNoCarro = [...(estado.baloesNoCarro || [])];
    const baloesEntregues = [...(estado.baloesEntregues || [])];
    const casas = [...(estado.feitos?.casas || [])];
    if (alvo.tipo === 'balao') {
      baloesNoCarro.push(missao.cor);
      const feitos = { ...estado.feitos, baloes: (estado.feitos?.baloes || 0) + 1 };
      return {
        estado: { ...estado, baloesNoCarro, feitos },
        eventos: [{ tipo: 'alvoCerto', missao, alvo, parcial: true }],
        cumprida: false,
        zerarAjuda: true,
      };
    }
    const idx = baloesNoCarro.indexOf(missao.cor);
    if (idx >= 0) baloesNoCarro.splice(idx, 1);
    baloesEntregues.push({ cor: missao.cor, numero: missao.numero });
    if (!casas.includes(missao.numero)) casas.push(missao.numero);
    const feitos = { ...estado.feitos, casas };
    return {
      estado: { ...estado, baloesNoCarro, baloesEntregues, feitos },
      eventos: [],
      cumprida: true,
      alvo,
    };
  },
  aplicarPuloAnterior: (estado, missao) => ({
    ...estado,
    baloesEntregues: [...(estado.baloesEntregues || []), { cor: missao.cor, numero: missao.numero }],
  }),
}, { apelidos: ['balaoParaCasa'] });
