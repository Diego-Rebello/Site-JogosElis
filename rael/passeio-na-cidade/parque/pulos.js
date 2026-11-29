/**
 * parque/pulos.js — brincadeira dos pulos do dino sobre os blocos numerados.
 *
 * Módulo puro: não importa three nem toca no DOM.
 */
import { MAPA } from '../mapa.js';
import { numeroNoComeco, numeroPorExtenso } from '../missoes/registro.js';
import { registrarBrincadeira } from './registro.js';

/** Pulo fofinho do dino de um bloco para o próximo (Etapa 6). */
export const DURACAO_PULO_DINO = 0.9;
/** Pulo duplo de festa no último bloco, antes de a missão terminar. */
export const DURACAO_FESTA_DINO = 1.2;

/** Número do bloco num id de toque (`bloco-3` → 3), ou null. */
export function numeroDoBloco(toque, mapa = MAPA) {
  const m = /^bloco-(\d+)$/.exec(String(toque || ''));
  if (!m) return null;
  const numero = Number(m[1]);
  return mapa?.blocos?.some(b => b.numero === numero) ? numero : null;
}

/** Pulos — certo: só o número, a cada pouso (“Dois!”). */
export function falaDoPulo(numero) {
  return `${numeroNoComeco(numero)}!`;
}

/** Pulos — errado: “Esse é o quatro. Agora é o três!”. */
export function falaDePuloErrado(tocado, esperado) {
  return `Esse é o ${numeroPorExtenso(tocado)}. Agora é o ${numeroPorExtenso(esperado)}!`;
}

export const brincadeiraPulos = registrarBrincadeira({
  nome: 'pulos',
  estacao: 'pulos',
  criar: (nivel = 'curto', _sortear = Math.random, opcoes = {}) => ({
    nome: 'pulos',
    ativo: opcoes.ativo ?? true,
    livre: Boolean(opcoes.livre || nivel === 'livre'),
    quantidade: opcoes.quantidade ?? (nivel === 'curto' ? 3 : 5),
    proximo: opcoes.proximo ?? 1,
    emCima: opcoes.emCima ?? 0,
    pulo: opcoes.pulo ? { ...opcoes.pulo } : null,
    concluida: Boolean(opcoes.concluida),
  }),
  avancar: (estadoAtual, dt = 0, entrada = {}, mapa = MAPA) => {
    const b = {
      ...estadoAtual,
      pulo: estadoAtual?.pulo ? { ...estadoAtual.pulo } : null,
    };
    const eventos = [];

    if (b.pulo && dt > 0) {
      const pulo = b.pulo;
      pulo.tempo += dt;
      if (pulo.tempo + 1e-9 >= pulo.duracao) {
        if (pulo.festa) {
          b.pulo = null;
          b.ativo = false;
          b.concluida = true;
          eventos.push({ tipo: 'pulosCompletos', quantidade: b.quantidade || b.emCima });
        } else {
          b.emCima = pulo.para;
          eventos.push({ tipo: 'puloCerto', numero: pulo.para });
          if (!b.livre && b.ativo) {
            b.proximo = pulo.para + 1;
            b.pulo = pulo.para >= (b.quantidade || 3)
              ? { de: pulo.para, para: pulo.para, tempo: 0, duracao: DURACAO_FESTA_DINO, festa: true }
              : null;
          } else {
            b.pulo = null;
          }
        }
      }
    }

    const blocoTocado = numeroDoBloco(entrada?.tocou, mapa);
    if (blocoTocado !== null) {
      if (b.pulo) {
        // No meio de um pulo o toque não vale nada (nem conta tentativa): o dino está no ar.
      } else if (b.livre) {
        b.pulo = { de: b.emCima, para: blocoTocado, tempo: 0, duracao: DURACAO_PULO_DINO, festa: false };
        eventos.push({ tipo: 'puloComecou', numero: blocoTocado });
      } else if (blocoTocado === b.proximo) {
        b.pulo = { de: b.emCima, para: blocoTocado, tempo: 0, duracao: DURACAO_PULO_DINO, festa: false };
        eventos.push({ tipo: 'puloComecou', numero: blocoTocado });
      } else {
        eventos.push({ tipo: 'puloErrado', numero: blocoTocado, esperado: b.proximo });
      }
    }

    return { b, eventos };
  },
  concluida: b => Boolean(b?.concluida),
  falaPedido: b => `Ajude o dino a pular! Toque no bloco número ${numeroPorExtenso(b?.proximo || 1)}.`,
  botoes: b => {
    const quantidade = b?.quantidade ?? 5;
    return Array.from({ length: quantidade }, (_, i) => {
      const numero = i + 1;
      return { id: `bloco-${numero}`, numero, figura: null, tecla: String(numero) };
    });
  },
  tocaveis: () => ['bloco-1', 'bloco-2', 'bloco-3', 'bloco-4', 'bloco-5'],
});
