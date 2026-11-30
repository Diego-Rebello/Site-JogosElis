import { MAPA } from '../mapa.js';
import { sortearLugar } from '../sorteio.js';
import { CORES_BALAO } from './balao.js';
import { numeroPorExtenso, registrarMissao } from './registro.js';

export const MAX_ITENS_NO_CARRO = 2;

const ARTIGO_POR_ITEM = Object.freeze({
  bolo: 'o bolo',
  pizza: 'a pizza',
  pao: 'o pão',
  frutas: 'as frutas',
});

const FIGURA_POR_ITEM = Object.freeze({
  bolo: 'bolo.svg',
  pizza: 'pizza.svg',
  pao: 'pao.svg',
  frutas: 'maca.svg',
});

const NOME_CURTO_POR_ITEM = Object.freeze({
  bolo: 'bolo',
  pizza: 'pizza',
  pao: 'pão',
  frutas: 'frutas',
});

function ehEntregaDeLoja(missao) {
  return missao?.origem === 'loja';
}

/** Na missão “levar” (ou legado “balaoParaCasa”), diz se o item já está no carro. */
export function balaoJaNoCarro(missao, baloesNoCarro = [], itens = []) {
  if (ehEntregaDeLoja(missao)) {
    return true;
  }
  const item = missao?.item ?? 'balao';
  if (item === 'bolo') {
    return itens.includes('bolo') || Boolean(missao?.preparada);
  }
  const ehBalao = missao?.tipo === 'balaoParaCasa'
    || (missao?.tipo === 'levar' && item === 'balao');
  return ehBalao && baloesNoCarro.includes(missao.cor);
}

export const missaoLevar = registrarMissao({
  tipo: 'levar',
  veiculos: ['carro', 'policia'],
  familia: 'entrega',
  // Medição com robô (20 sementes): média 5,0 s (loja) a 9,2 s (balão); com folga: 35 s (Etapa E1).
  duracaoEstimada: 35,
  sorteiaLugar: true,
  prepararMissao: (ctx = {}) => {
    const {
      estado,
      mapa = MAPA,
      sortear = Math.random,
      historico = {},
      lugarForcado = null,
      ocupados = [],
      origem,
      item: itemCtx,
      cor,
      numero,
    } = ctx;
    const missaoAtual = estado?.missoes?.[estado?.indiceMissao || 0];
    if (!estado && origem !== 'loja' && (cor !== undefined || numero !== undefined)) {
      return { tipo: 'levar', item: itemCtx || 'balao', cor, numero };
    }
    if (origem !== 'loja' && !ehEntregaDeLoja(missaoAtual)) return null;

    const item = missaoAtual?.item || itemCtx || estado?.itens?.at(-1) || 'pizza';
    const idsReservados = (estado?.missoes || [])
      .filter((m, idx) => idx !== (estado?.indiceMissao || 0) && Number.isFinite(m?.numero))
      .map(m => `casa-${m.numero}`);
    const histEntrega = [...(historico?.entrega || []), ...idsReservados];
    let casa = sortearLugar('entrega', {
      estado,
      mapa,
      sortear,
      historico: { ...historico, entrega: histEntrega },
      lugarForcado,
      ocupados,
    });
    if (!casa && !lugarForcado) {
      casa = sortearLugar('entrega', {
        estado,
        mapa,
        sortear,
        historico: { entrega: [...(historico?.entrega || []).slice(-1), ...idsReservados].slice(-3) },
        ocupados,
      });
    }
    if (!casa && !lugarForcado) {
      casa = sortearLugar('entrega', {
        estado,
        mapa,
        sortear,
        historico: { entrega: idsReservados.slice(-3) },
        ocupados,
      });
    }
    if (!casa && !lugarForcado) {
      casa = sortearLugar('entrega', { estado, mapa, sortear, historico: {}, ocupados });
    }
    if (!casa) return null;
    return {
      tipo: 'levar',
      origem: 'loja',
      item,
      numero: casa.numero,
      lugar: casa,
      outrosLugares: { entrega: casa.id },
      preparada: true,
    };
  },
  texto: missao => {
    if (ehEntregaDeLoja(missao)) {
      const nome = NOME_CURTO_POR_ITEM[missao?.item] || 'pedido';
      return missao?.numero ? `Entregar ${nome} na casa ${missao.numero}` : 'Entregar pedido';
    }
    return missao?.item === 'bolo'
      ? `Devolver bolo à casa ${missao.numero}`
      : `Balão ${missao.cor} para a casa ${missao.numero}`;
  },
  icone: missao => {
    if (missao?.item && missao.item !== 'balao') {
      return FIGURA_POR_ITEM[missao.item] || 'bolo.svg';
    }
    return 'cidade/balao.svg';
  },
  iconeTipo: 'levar',
  falaPedido: (missao, { baloesNoCarro = [], itens = [] } = {}) => {
    if (ehEntregaDeLoja(missao)) {
      if (!missao?.numero) return 'Leve o pedido para a casa!';
      const artigo = ARTIGO_POR_ITEM[missao.item] || 'o pedido';
      return `Leve ${artigo} para a casa número ${numeroPorExtenso(missao.numero)}!`;
    }
    if (missao?.item === 'bolo') {
      return `Agora leve o bolo de volta para a casa número ${numeroPorExtenso(missao.numero)}!`;
    }
    return balaoJaNoCarro(missao, baloesNoCarro, itens)
      ? `Pegou o balão ${missao.cor}! Agora a casa número ${numeroPorExtenso(missao.numero)}.`
      : `Leve o balão ${missao.cor} para a casa número ${numeroPorExtenso(missao.numero)}!`;
  },
  falaAcerto: (missao, alvo = null) => {
    if (ehEntregaDeLoja(missao)) {
      const artigo = ARTIGO_POR_ITEM[missao.item] || 'o pedido';
      return `Entregou ${artigo}! Que delícia!`;
    }
    if (missao?.item === 'bolo') {
      return 'Devolveu o bolo! Muito bem, polícia!';
    }
    return alvo?.tipo === 'balao'
      ? `Pegou o balão ${missao.cor}! Agora a casa número ${numeroPorExtenso(missao.numero)}.`
      : 'Entregou o balão! Que presente bonito!';
  },
  falaErro: (missao, alvoErrado) => {
    const tipoDoAlvo = alvoErrado?.tipo;
    if (ehEntregaDeLoja(missao) && tipoDoAlvo === 'casa') {
      return `Essa é a casa número ${numeroPorExtenso(alvoErrado.numero)}. Procura a casa número ${numeroPorExtenso(missao.numero)}!`;
    }
    if (missao?.item === 'bolo' && tipoDoAlvo === 'casa') {
      return `Essa é a casa número ${numeroPorExtenso(alvoErrado.numero)}. O bolo é da casa número ${numeroPorExtenso(missao.numero)}!`;
    }
    if (tipoDoAlvo === 'balao') {
      return `Esse balão é ${alvoErrado.cor}. Procura o balão ${missao.cor}!`;
    }
    if (tipoDoAlvo === 'casa') {
      return `Essa é a casa número ${numeroPorExtenso(alvoErrado.numero)}. Procura a casa número ${numeroPorExtenso(missao.numero)}!`;
    }
    return null;
  },
  alvoAtual: (missao, estado, mapa = MAPA) => {
    if (ehEntregaDeLoja(missao)) {
      return missao?.lugar || (mapa?.alvos?.find(a => a.tipo === 'casa' && a.numero === missao.numero) || null);
    }
    const baloesNoCarro = estado?.baloesNoCarro || [];
    const itens = estado?.itens || [];
    return balaoJaNoCarro(missao, baloesNoCarro, itens)
      ? (mapa?.alvos?.find(a => a.tipo === 'casa' && a.numero === missao.numero) || null)
      : (estado?.baloesLugares?.[missao.cor] || mapa?.alvos?.find(a => a.tipo === 'balao' && a.cor === missao.cor) || null);
  },
  paraEm: (missao, alvo, estado) => {
    if (ehEntregaDeLoja(missao)) {
      return alvo.tipo === 'casa';
    }
    const baloesNoCarro = estado?.baloesNoCarro || [];
    const itens = estado?.itens || [];
    const baloesVisiveis = estado?.baloesVisiveis || CORES_BALAO;
    if (!balaoJaNoCarro(missao, baloesNoCarro, itens)) {
      return alvo.tipo === 'balao' && baloesVisiveis.includes(alvo.cor) && !baloesNoCarro.includes(alvo.cor);
    }
    return alvo.tipo === 'casa';
  },
  ehCerto: (missao, alvo, estado) => {
    if (!alvo) return false;
    if (ehEntregaDeLoja(missao)) {
      return alvo.tipo === 'casa' && alvo.numero === missao.numero;
    }
    const baloesNoCarro = estado?.baloesNoCarro || [];
    const itens = estado?.itens || [];
    return balaoJaNoCarro(missao, baloesNoCarro, itens)
      ? (alvo.tipo === 'casa' && alvo.numero === missao.numero)
      : (alvo.tipo === 'balao' && alvo.cor === missao.cor);
  },
  aoParar: (estado, missao, alvo) => {
    const baloesNoCarro = [...(estado.baloesNoCarro || [])];
    const baloesEntregues = [...(estado.baloesEntregues || [])];
    const itens = [...(estado.itens || [])];
    const casas = [...(estado.feitos?.casas || [])];
    if (ehEntregaDeLoja(missao)) {
      const idxItem = itens.indexOf(missao.item);
      if (idxItem >= 0) itens.splice(idxItem, 1);
      else if (itens.length) itens.pop();
      if (missao.numero && !casas.includes(missao.numero)) casas.push(missao.numero);
      const feitos = {
        ...estado.feitos,
        casas,
        entregas: (estado.feitos?.entregas || 0) + 1,
      };
      return {
        estado: { ...estado, itens, feitos },
        eventos: [{ tipo: 'itemEntregue', item: missao.item, casa: missao.numero }],
        cumprida: true,
        alvo,
      };
    }
    if (missao?.item === 'bolo') {
      const idxItem = itens.indexOf('bolo');
      if (idxItem >= 0) itens.splice(idxItem, 1);
      if (!casas.includes(missao.numero)) casas.push(missao.numero);
      const feitos = { ...estado.feitos, casas };
      return {
        estado: {
          ...estado,
          itens,
          bandido: null,
          bandidoNoBanco: false,
          sirene: 0,
          feitos,
        },
        eventos: [{ tipo: 'itemEntregue', item: 'bolo', casa: missao.numero }],
        cumprida: true,
        alvo,
      };
    }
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
  aplicarPuloAnterior: (estado, missao) => {
    if (ehEntregaDeLoja(missao)) {
      const itens = [...(estado.itens || [])];
      const idx = missao.item ? itens.indexOf(missao.item) : -1;
      if (idx >= 0) itens.splice(idx, 1);
      else if (itens.length) itens.pop();
      return { ...estado, itens };
    }
    return {
      ...estado,
      baloesEntregues: [...(estado.baloesEntregues || []), { cor: missao.cor, numero: missao.numero }],
    };
  },
  aoPularPara: (estado, missao) => {
    if (ehEntregaDeLoja(missao) && (!estado.itens || !estado.itens.length)) {
      return { ...estado, itens: [missao.item || 'pizza'] };
    }
    return estado;
  },
}, { apelidos: ['balaoParaCasa'] });
