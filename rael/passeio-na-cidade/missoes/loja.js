/**
 * missoes/loja.js — missão de ir até uma loja sorteada e pegar o item no bagageiro
 * (seção 1.4, Etapa C2).
 *
 * Módulo puro: sem three, sem DOM.
 */
import { MAPA } from '../mapa.js';
import { sortearLugar } from '../sorteio.js';
import { registrarMissao } from './registro.js';

export const INFO_LOJAS = Object.freeze({
  bolo: Object.freeze({
    nome: 'loja de bolo',
    placa: 'do bolo',
    item: 'bolo',
    artigoItem: 'o bolo',
    figura: 'bolo.svg',
  }),
  pizzaria: Object.freeze({
    nome: 'pizzaria',
    placa: 'da pizza',
    item: 'pizza',
    artigoItem: 'a pizza',
    figura: 'pizza.svg',
  }),
  padaria: Object.freeze({
    nome: 'padaria',
    placa: 'do pão',
    item: 'pao',
    artigoItem: 'o pão',
    figura: 'pao.svg',
  }),
  frutas: Object.freeze({
    nome: 'loja de frutas',
    placa: 'da maçã',
    item: 'frutas',
    artigoItem: 'as frutas',
    figura: 'maca.svg',
  }),
});

function capitalizar(texto) {
  return texto ? texto.charAt(0).toUpperCase() + texto.slice(1) : '';
}

export const missaoLoja = registrarMissao({
  tipo: 'loja',
  veiculos: ['carro'],
  familia: 'loja',
  // Medição com robô (20 sementes): média 8,8 s; com folga da criança: 35 s (Etapa E1).
  duracaoEstimada: 35,
  sorteiaLugar: true,
  alinhamentoParada: 'frente',
  prepararMissao: ({
    estado,
    mapa = MAPA,
    sortear = Math.random,
    historico = {},
    lugarForcado = null,
    ocupados = [],
  } = {}) => {
    let lugar = sortearLugar('loja', {
      estado,
      mapa,
      sortear,
      historico,
      lugarForcado,
      ocupados,
    });
    if (!lugar && !lugarForcado) {
      lugar = sortearLugar('loja', {
        estado,
        mapa,
        sortear,
        historico: { loja: (historico?.loja || []).slice(-1) },
        ocupados,
      });
    }
    if (!lugar && !lugarForcado) {
      lugar = sortearLugar('loja', { estado, mapa, sortear, historico: {}, ocupados });
    }
    if (!lugar) return null;
    const info = INFO_LOJAS[lugar.loja] || INFO_LOJAS.pizzaria;
    return {
      tipo: 'loja',
      loja: lugar.loja,
      item: info.item,
      lugar,
      preparada: true,
    };
  },
  texto: missao => {
    const info = INFO_LOJAS[missao?.loja];
    return info ? capitalizar(info.nome) : 'Ir à loja';
  },
  icone: missao => INFO_LOJAS[missao?.loja]?.figura || 'pizza.svg',
  falaPedido: missao => {
    const info = INFO_LOJAS[missao?.loja];
    if (!info) return 'Vamos à loja!';
    return `Vamos à ${info.nome}! Procure a placa ${info.placa}!`;
  },
  falaAcerto: missao => {
    const info = INFO_LOJAS[missao?.loja];
    if (!info) return 'Chegou na loja!';
    return `Chegou na ${info.nome}! Pegou ${info.artigoItem}!`;
  },
  falaErro: (missao, alvoErrado) => {
    if (alvoErrado?.tipo !== 'loja') return null;
    const certa = INFO_LOJAS[missao?.loja];
    const outra = INFO_LOJAS[alvoErrado.loja];
    if (!certa || !outra) return null;
    return `Essa é a ${outra.nome}. Procure a placa ${certa.placa}!`;
  },
  alvoAtual: missao => missao?.lugar || null,
  paraEm: (_missao, alvo) => alvo?.tipo === 'loja',
  ehCerto: (missao, alvo) => Boolean(missao?.lugar && alvo?.id === missao.lugar.id),
  aoParar: (estado, missao, alvo) => {
    const info = INFO_LOJAS[missao?.loja || alvo?.loja] || INFO_LOJAS.pizzaria;
    const itens = [...(estado.itens || [])];
    if (itens.length < 2) itens.push(info.item);
    const lojasFeitas = [...(estado.feitos?.lojas || [])];
    if (!lojasFeitas.includes(alvo.loja)) lojasFeitas.push(alvo.loja);
    const feitos = { ...(estado.feitos || {}), lojas: lojasFeitas };
    return {
      estado: {
        ...estado,
        itens,
        feitos,
      },
      eventos: [{
        tipo: 'itemNoCarro',
        item: info.item,
        loja: alvo.loja,
        lojaId: alvo.id,
      }],
      cumprida: true,
      alvo,
    };
  },
  aplicarPuloAnterior: (estado, missao) => {
    const item = missao?.item;
    if (!item) return estado;
    const itens = [...(estado.itens || [])];
    if (itens.length < 2) itens.push(item);
    return { ...estado, itens };
  },
});
