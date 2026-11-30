/**
 * missoes/passageiro.js — missão de buscar um bichinho no ponto de ônibus e levá-lo
 * até a loja do balão de pensamento (seção 1.4, Etapa C4).
 *
 * Módulo puro: sem three, sem DOM.
 */
import { MAPA } from '../mapa.js';
import { criarSorteio, distanciaPelaRota, sortearLugar } from '../sorteio.js';
import { INFO_LOJAS } from './loja.js';
import { registrarMissao } from './registro.js';

export const BICHOS = Object.freeze({
  cachorro: Object.freeze({ nome: 'cachorrinho', figura: 'cachorro.svg' }),
  gato: Object.freeze({ nome: 'gatinho', figura: 'gato.svg' }),
  coelho: Object.freeze({ nome: 'coelhinho', figura: 'coelho.svg' }),
  pato: Object.freeze({ nome: 'patinho', figura: 'pato.svg' }),
});

export const LISTA_BICHOS = Object.freeze(['cachorro', 'gato', 'coelho', 'pato']);

function passageiroNoCarro(missao, estado) {
  return Boolean(estado?.passageiro && (!missao?.bicho || estado.passageiro.bicho === missao.bicho));
}

export const missaoPassageiro = registrarMissao({
  tipo: 'passageiro',
  veiculos: ['carro'],
  familia: 'passageiro',
  // Medição com robô (20 sementes): média 21,3 s; com folga da criança: 65 s (Etapa E1).
  duracaoEstimada: 65,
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
    const histPonto = (historico?.passageiro || []).slice(-1);
    let ponto = sortearLugar('passageiro', {
      estado,
      mapa,
      sortear,
      historico: { passageiro: histPonto },
      lugarForcado,
      ocupados,
    });
    if (!ponto && !lugarForcado) {
      ponto = sortearLugar('passageiro', { estado, mapa, sortear, historico: {}, ocupados });
    }
    if (!ponto) return null;

    const { escolher } = criarSorteio(sortear);
    const ultimoBicho = historico?.passageiroBicho?.slice(-1)?.[0] || null;
    const bichosLivres = LISTA_BICHOS.filter(b => b !== ultimoBicho);
    const bicho = escolher(bichosLivres.length ? bichosLivres : LISTA_BICHOS) || 'cachorro';

    const ultimoDestino = historico?.passageiroDestino?.slice(-1)?.[0] || null;
    const lojas = mapa.lojas || [];
    const semRepetir = lojas.filter(l => l.id !== ultimoDestino);
    const candidatasBase = semRepetir.length ? semRepetir : lojas;
    const origemPonto = ponto.aresta?.[0] || null;
    const longe = origemPonto
      ? candidatasBase.filter(l => distanciaPelaRota(origemPonto, l, { mapa }) >= 15)
      : [];
    const destino = escolher(longe.length ? longe : candidatasBase);
    if (!destino) return null;

    return {
      tipo: 'passageiro',
      bicho,
      ponto,
      destino,
      lugar: ponto,
      outrosLugares: {
        passageiroBicho: bicho,
        passageiroDestino: destino.id,
      },
      preparada: true,
    };
  },
  texto: missao => {
    const nome = BICHOS[missao?.bicho]?.nome;
    return nome ? `Levar ${nome}` : 'Buscar passageiro';
  },
  icone: missao => BICHOS[missao?.bicho]?.figura || 'onibus.svg',
  falaPedido: (missao, { passageiro } = {}) => {
    const nomeBicho = BICHOS[missao?.bicho]?.nome || 'bichinho';
    const infoLoja = INFO_LOJAS[missao?.destino?.loja];
    if (passageiro && infoLoja) {
      return `O ${nomeBicho} entrou! Ele quer ir à ${infoLoja.nome}.`;
    }
    return `Tem um ${nomeBicho} esperando no ponto de ônibus!`;
  },
  falaAcerto: (missao, alvo) => {
    const nomeBicho = BICHOS[missao?.bicho]?.nome || 'bichinho';
    const infoLoja = INFO_LOJAS[missao?.destino?.loja];
    if (alvo?.tipo === 'ponto') {
      return `O ${nomeBicho} entrou! Ele quer ir à ${infoLoja?.nome || 'loja'}.`;
    }
    return `Chegamos! Tchau, ${nomeBicho}!`;
  },
  falaErro: (missao, alvoErrado) => {
    if (alvoErrado?.tipo !== 'loja') return null;
    const certa = INFO_LOJAS[missao?.destino?.loja];
    const outra = INFO_LOJAS[alvoErrado.loja];
    if (!certa || !outra) return null;
    return `Essa é a ${outra.nome}. Procure a placa ${certa.placa}!`;
  },
  alvoAtual: (missao, estado) => (
    passageiroNoCarro(missao, estado)
      ? (missao?.destino || null)
      : (missao?.ponto || missao?.lugar || null)
  ),
  paraEm: (missao, alvo, estado) => {
    if (passageiroNoCarro(missao, estado)) {
      return alvo?.tipo === 'loja';
    }
    return Boolean(missao?.ponto && alvo?.tipo === 'ponto' && alvo.id === missao.ponto.id);
  },
  ehCerto: (missao, alvo, estado) => {
    if (!alvo) return false;
    if (passageiroNoCarro(missao, estado)) {
      return Boolean(missao?.destino && alvo.tipo === 'loja' && alvo.id === missao.destino.id);
    }
    return Boolean(missao?.ponto && alvo.tipo === 'ponto' && alvo.id === missao.ponto.id);
  },
  aoParar: (estado, missao, alvo) => {
    if (!estado.passageiro) {
      const passageiro = {
        bicho: missao.bicho,
        destino: missao.destino.loja,
        lojaId: missao.destino.id,
        pontoId: missao.ponto.id,
      };
      return {
        estado: { ...estado, passageiro },
        eventos: [
          {
            tipo: 'passageiroEntrou',
            bicho: missao.bicho,
            pontoId: missao.ponto.id,
            destino: missao.destino.loja,
          },
          { tipo: 'alvoCerto', missao, alvo, parcial: true },
        ],
        cumprida: false,
        zerarAjuda: true,
      };
    }

    const feitos = {
      ...(estado.feitos || {}),
      passageiros: (estado.feitos?.passageiros || 0) + 1,
    };
    return {
      estado: {
        ...estado,
        passageiro: null,
        feitos,
      },
      eventos: [{
        tipo: 'passageiroDesceu',
        bicho: missao.bicho,
        lojaId: missao.destino.id,
      }],
      cumprida: true,
      alvo,
    };
  },
});
