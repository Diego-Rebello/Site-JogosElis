/**
 * parque/esconde.js — brincadeira de esconde-esconde do dino.
 *
 * Módulo puro: não importa three nem toca no DOM.
 */
import { PARQUE_DO_DINO } from '../mapa.js';
import { registrarBrincadeira } from './registro.js';

export const TOTAL_RODADAS_ESCONDE = 3;
export const DURACAO_ESCONDER_METADE = 0.4;
export const DURACAO_ACHOU_ESCONDE = 1.2;
export const DURACAO_SURPRESA_ESCONDE = 1.2;
export const OPACIDADE_ESCURO_ESCONDE = 0.6;

export const SURPRESAS_ESCONDE = Object.freeze([
  Object.freeze({ arquivo: 'sapo.svg', texto: 'um sapo' }),
  Object.freeze({ arquivo: 'borboleta.svg', texto: 'uma borboleta' }),
  Object.freeze({ arquivo: 'passarinho.svg', texto: 'um passarinho' }),
]);

const META_ESCONDERIJO = Object.freeze({
  arbusto: Object.freeze({ lugar: 'atrás do arbusto', icone: '🌿', rotulo: 'Arbusto' }),
  escorregador: Object.freeze({ lugar: 'no escorregador', icone: '🛝', rotulo: 'Escorregador' }),
  casinha: Object.freeze({ lugar: 'na casinha', icone: '🏠', rotulo: 'Casinha' }),
  arvore: Object.freeze({ lugar: 'atrás da árvore', icone: '🌳', rotulo: 'Árvore' }),
});

function esconderijosOrdenados() {
  const brutos = PARQUE_DO_DINO.estacoes.esconde.esconderijos;
  // +x = esquerda da tela, −x = direita: teclas 1 a 4 seguem da esquerda para a direita.
  return [...brutos]
    .sort((a, b) => b.x - a.x)
    .map((e, i) => ({
      id: e.id,
      tipo: e.tipo,
      x: e.x,
      z: e.z,
      tecla: String(i + 1),
      ...(META_ESCONDERIJO[e.tipo] || { lugar: 'ali', icone: '🌿', rotulo: e.tipo }),
    }));
}

function escolherDiferente(lista, anteriorId, sortear = Math.random) {
  const candidatas = anteriorId && lista.length > 1
    ? lista.filter(e => e.id !== anteriorId)
    : lista;
  const idx = Math.min(candidatas.length - 1, Math.max(0, Math.floor(sortear() * candidatas.length)));
  return candidatas[idx].id;
}

function criarSequenciaSemRepetir(lista, total, sortear, fixarPrimeiro = false) {
  const seq = [];
  let anterior = null;
  for (let i = 0; i < total; i += 1) {
    const id = (i === 0 && fixarPrimeiro)
      ? lista[0].id
      : escolherDiferente(lista, anterior, sortear);
    seq.push(id);
    anterior = id;
  }
  return seq;
}

function criarPoolSurpresas(sortear, tamanho = 12) {
  const pool = [];
  for (let i = 0; i < tamanho; i += 1) {
    const idx = Math.min(
      SURPRESAS_ESCONDE.length - 1,
      Math.max(0, Math.floor(sortear() * SURPRESAS_ESCONDE.length)),
    );
    pool.push(SURPRESAS_ESCONDE[idx]);
  }
  return pool;
}

function resolverEsconderijo(esconderijos, tocou) {
  const texto = String(tocou || '');
  if (!texto) return null;
  if (/^[1-4]$/.test(texto)) {
    return esconderijos.find(e => e.tecla === texto) || null;
  }
  const limpo = texto.replace(/^(esconde-|esconderijo-)/, '');
  return esconderijos.find(e => e.id === texto || e.tipo === limpo) || null;
}

export function falaEscondeCerto(lugar) {
  return `Achou! O dino estava ${lugar}!`;
}

export function falaEscondeErrado(surpresa) {
  return `Não está aqui! Olha, ${surpresa}!`;
}

export const brincadeiraEsconde = registrarBrincadeira({
  nome: 'esconde',
  estacao: 'esconde',
  criar: (_nivel = 'curto', sortear = Math.random, opcoes = {}) => {
    const esconderijos = esconderijosOrdenados();
    const sequencia = criarSequenciaSemRepetir(
      esconderijos,
      TOTAL_RODADAS_ESCONDE,
      sortear,
      Boolean(opcoes.parado),
    );
    const surpresasPool = criarPoolSurpresas(sortear);
    const primeiro = sequencia[0];
    const parado = Boolean(opcoes.parado);
    return {
      nome: 'esconde',
      ativo: opcoes.ativo ?? true,
      esconderijos,
      sequencia,
      surpresasPool,
      indiceSurpresa: 0,
      rodada: 0,
      totalRodadas: TOTAL_RODADAS_ESCONDE,
      esconderijoId: primeiro,
      // Onde o desenho mostra o dino escondido: só troca no escuro (null = ainda de pé na estação).
      visualEsconderijoId: parado ? primeiro : null,
      fase: parado ? 'procurando' : 'escondendo',
      tempoFase: 0,
      trocouPosicao: parado,
      escuro: 0,
      errosRodada: 0,
      raboForte: false,
      surpresa: null,
      concluida: false,
    };
  },
  avancar: (estadoAtual, dt = 0, entrada = {}) => {
    const b = {
      ...estadoAtual,
      surpresa: estadoAtual?.surpresa ? { ...estadoAtual.surpresa } : null,
    };
    const eventos = [];

    if (b.surpresa && dt > 0) {
      b.surpresa.tempo += dt;
      if (b.surpresa.tempo + 1e-9 >= b.surpresa.duracao) {
        b.surpresa = null;
      }
    }

    if (b.fase === 'escondendo' && dt > 0) {
      b.tempoFase += dt;
      if (b.tempoFase + 1e-9 < DURACAO_ESCONDER_METADE) {
        const k = Math.max(0, Math.min(1, b.tempoFase / DURACAO_ESCONDER_METADE));
        b.escuro = OPACIDADE_ESCURO_ESCONDE * k;
      } else if (b.tempoFase + 1e-9 < DURACAO_ESCONDER_METADE * 2) {
        if (!b.trocouPosicao) {
          b.trocouPosicao = true;
          b.visualEsconderijoId = b.esconderijoId;
        }
        const k = Math.max(0, Math.min(1, (b.tempoFase - DURACAO_ESCONDER_METADE) / DURACAO_ESCONDER_METADE));
        b.escuro = OPACIDADE_ESCURO_ESCONDE * (1 - k);
      } else {
        b.trocouPosicao = true;
        b.visualEsconderijoId = b.esconderijoId;
        b.escuro = 0;
        b.tempoFase = 0;
        b.fase = 'procurando';
      }
    } else if (b.fase === 'achou' && dt > 0) {
      b.tempoFase += dt;
      if (b.tempoFase + 1e-9 >= DURACAO_ACHOU_ESCONDE) {
        b.rodada += 1;
        b.tempoFase = 0;
        b.surpresa = null;
        b.errosRodada = 0;
        b.raboForte = false;
        if (b.rodada >= b.totalRodadas) {
          b.fase = 'fim';
          b.ativo = false;
          b.concluida = true;
          b.escuro = 0;
          eventos.push({ tipo: 'brincadeiraConcluida', nome: 'esconde' });
        } else {
          b.esconderijoId = b.sequencia[b.rodada];
          b.fase = 'escondendo';
          b.trocouPosicao = false;
          b.escuro = 0;
        }
      }
    } else if (b.fase === 'procurando' && b.ativo && entrada?.tocou) {
      const alvo = resolverEsconderijo(b.esconderijos, entrada.tocou);
      if (alvo) {
        if (alvo.id === b.esconderijoId) {
          b.fase = 'achou';
          b.tempoFase = 0;
          b.surpresa = null;
          b.visualEsconderijoId = alvo.id;
          eventos.push({
            tipo: 'brincadeiraPasso',
            nome: 'esconde',
            certo: true,
            rodada: b.rodada + 1,
            esconderijoId: alvo.id,
            lugar: alvo.lugar,
            // Ainda tem rodada: a tela emenda o pedido de novo depois do “Achou!”.
            ultima: b.rodada + 1 >= b.totalRodadas,
          });
        } else {
          const item = b.surpresasPool[b.indiceSurpresa % b.surpresasPool.length] || SURPRESAS_ESCONDE[0];
          b.indiceSurpresa += 1;
          b.errosRodada += 1;
          b.raboForte = b.errosRodada >= 2;
          b.surpresa = {
            arquivo: item.arquivo,
            texto: item.texto,
            esconderijoId: alvo.id,
            tempo: 0,
            duracao: DURACAO_SURPRESA_ESCONDE,
          };
          eventos.push({
            tipo: 'brincadeiraPasso',
            nome: 'esconde',
            certo: false,
            esconderijoId: alvo.id,
            surpresa: item.texto,
            arquivo: item.arquivo,
          });
        }
      }
    }

    return { b, eventos };
  },
  concluida: b => Boolean(b?.concluida),
  ocupada: b => b?.fase !== 'procurando',
  falaPedido: () => 'O dino se escondeu! Onde ele está?',
  falaFim: () => 'Você achou o dino três vezes!',
  teclaParaAlvo: (b, tecla) => {
    const alvo = (b?.esconderijos || []).find(e => e.tecla === String(tecla));
    return alvo ? alvo.id : null;
  },
  botoes: b => (b?.esconderijos || []).map(e => ({
    id: e.id,
    tipo: e.tipo,
    icone: e.icone,
    rotulo: e.rotulo,
    tecla: e.tecla,
    desabilitado: b?.fase !== 'procurando',
    ajuda: e.id === b?.esconderijoId,
  })),
  tocaveis: b => (b?.fase === 'procurando' ? (b?.esconderijos || []).map(e => e.id) : []),
  alvoAtual: b => {
    const esc = (b?.esconderijos || []).find(e => e.id === b?.esconderijoId);
    if (!esc) return null;
    return {
      id: esc.id,
      tipo: 'esconde',
      x: esc.x,
      y: 1.9,
      z: esc.z,
      parada: { x: esc.x, z: esc.z },
    };
  },
});
