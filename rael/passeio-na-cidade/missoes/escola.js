/**
 * missoes/escola.js — o Carro da família leva os amiguinhos para a escola (P20, D4): busca 1 a 3
 * amiguinhos (bichinhos de mochila), cada um na calçada da casa dele, e leva todos à escola.
 *
 * O progresso fica na própria missão (`buscados`), que o motor devolve em `estado.missoes`.
 * Módulo puro: sem three, sem DOM.
 */
import { MAPA } from '../mapa.js';
import { criarSorteio } from '../sorteio.js';
import { lugaresDaFamilia } from './familia-lugares.js';
import { BICHOS, LISTA_BICHOS } from './passageiro.js';
import { numeroPorExtenso, registrarMissao } from './registro.js';

/** Quantos amiguinhos por nível. */
export const AMIGUINHOS_POR_NIVEL = Object.freeze({ curto: 1, medio: 2, longo: 3 });

/** Cores das mochilas, uma por amiguinho. */
export const CORES_DAS_MOCHILAS = Object.freeze([0xe8333a, 0x2f80ed, 0xf2b705]);

function casaAlvo(numero, mapa) {
  return (mapa?.alvos || []).find(a => a.tipo === 'casa' && a.numero === numero) || null;
}

function todosNoCarro(missao) {
  return (missao?.buscados || 0) >= (missao?.amigos?.length || 0);
}

function amigoDaVez(missao) {
  return missao?.amigos?.[missao?.buscados || 0] || null;
}

function nomeDoBicho(bicho) {
  return BICHOS[bicho]?.nome || 'amiguinho';
}

export const missaoEscola = registrarMissao({
  tipo: 'escola',
  veiculos: ['familia'],
  familia: 'familia',
  duracaoEstimada: 90,
  sorteiaLugar: true,
  prepararMissao: ({ estado, mapa = MAPA, sortear = Math.random } = {}) => {
    const escola = lugaresDaFamilia(mapa).escola;
    const casas = (mapa?.alvos || []).filter(a => a.tipo === 'casa').map(a => a.numero);
    if (!escola || !casas.length) return null;
    const { embaralhar } = criarSorteio(sortear);
    const quantos = Math.min(casas.length, AMIGUINHOS_POR_NIVEL[estado?.nivel] ?? AMIGUINHOS_POR_NIVEL.medio);
    const numeros = embaralhar(casas).slice(0, quantos);
    const bichos = embaralhar(LISTA_BICHOS);
    const amigos = numeros.map((numero, i) => ({ numero, bicho: bichos[i % bichos.length], mochila: i }));
    return { tipo: 'escola', amigos, buscados: 0, lugar: escola, preparada: true };
  },
  texto: missao => (todosNoCarro(missao) ? 'Ir para a escola' : `Buscar na casa ${amigoDaVez(missao)?.numero}`),
  icone: () => 'cidade/escola.svg',
  falaPedido: missao => {
    if (todosNoCarro(missao)) return 'Todo mundo no carro! Vamos para a escola!';
    const amigo = amigoDaVez(missao);
    const comeco = (missao?.buscados || 0) === 0 ? 'Hora da escola! ' : '';
    return `${comeco}Vamos buscar o ${nomeDoBicho(amigo.bicho)} na casa número ${numeroPorExtenso(amigo.numero)}!`;
  },
  falaAcerto: (missao, alvo) => {
    if (alvo?.tipo === 'casa') {
      const i = (missao?.amigos || []).findIndex(a => a.numero === alvo.numero);
      const amigo = missao?.amigos?.[i];
      const proximo = missao?.amigos?.[i + 1];
      if (proximo) {
        return `O ${nomeDoBicho(amigo?.bicho)} entrou! Agora o ${nomeDoBicho(proximo.bicho)}, na casa número ${numeroPorExtenso(proximo.numero)}!`;
      }
      return `O ${nomeDoBicho(amigo?.bicho)} entrou! Todo mundo no carro! Vamos para a escola!`;
    }
    const varios = (missao?.amigos?.length || 0) > 1;
    return varios ? 'Chegamos na escola! Tchau, amiguinhos! Boa aula!' : 'Chegamos na escola! Tchau, amiguinho! Boa aula!';
  },
  falaErro: (missao, alvoErrado) => {
    if (todosNoCarro(missao) || alvoErrado?.tipo !== 'casa') return null;
    const amigo = amigoDaVez(missao);
    return `Essa é a casa número ${numeroPorExtenso(alvoErrado.numero)}. O ${nomeDoBicho(amigo?.bicho)} está na casa número ${numeroPorExtenso(amigo?.numero)}!`;
  },
  alvoAtual: (missao, _estado, mapa = MAPA) => (
    todosNoCarro(missao) ? (missao?.lugar || lugaresDaFamilia(mapa).escola) : casaAlvo(amigoDaVez(missao)?.numero, mapa)
  ),
  candidatos: missao => (missao?.lugar ? [missao.lugar] : []),
  // As casas de quem já entrou não contam (o carro ainda está parado na frente da última).
  paraEm: (missao, alvo) => (todosNoCarro(missao)
    ? alvo?.id === missao?.lugar?.id
    : alvo?.tipo === 'casa' && !(missao?.amigos || []).slice(0, missao?.buscados || 0).some(a => a.numero === alvo.numero)),
  ehCerto: (missao, alvo) => (
    todosNoCarro(missao)
      ? Boolean(alvo && alvo.id === missao?.lugar?.id)
      : Boolean(alvo?.tipo === 'casa' && alvo.numero === amigoDaVez(missao)?.numero)
  ),
  aoParar: (estado, missao, alvo) => {
    if (!todosNoCarro(missao)) {
      const amigo = amigoDaVez(missao);
      const atualizada = { ...missao, buscados: (missao.buscados || 0) + 1 };
      const missoes = estado.missoes.map((m, i) => (i === estado.indiceMissao ? atualizada : m));
      return {
        estado: { ...estado, missoes },
        eventos: [
          { tipo: 'amiguinhoEntrou', bicho: amigo.bicho, numero: amigo.numero, indice: missao.buscados || 0 },
          { tipo: 'alvoCerto', missao, alvo, parcial: true },
        ],
        cumprida: false,
        zerarAjuda: true,
      };
    }
    return {
      estado: {
        ...estado,
        feitos: { ...(estado.feitos || {}), amiguinhos: (estado.feitos?.amiguinhos || 0) + missao.amigos.length },
      },
      eventos: [{ tipo: 'amiguinhosNaEscola', quantos: missao.amigos.length }],
      cumprida: true,
      alvo,
    };
  },
});
