/**
 * missoes.js — catálogo de missões, sorteio de passeios e falas do Apêndice A
 * para o Passeio na Cidade.
 *
 * Módulo puro: não importa three nem toca no DOM.
 */
import { MAPA } from './mapa.js';

export const CORES_BALAO = Object.freeze(['vermelho', 'azul', 'amarelo', 'verde']);

export const NUMEROS_POR_EXTENSO = Object.freeze({
  1: 'um',
  2: 'dois',
  3: 'três',
  4: 'quatro',
  5: 'cinco',
});

export const CASAS_CURTO = Object.freeze([1, 2, 3]);
export const CASAS_COMPLETO = Object.freeze([1, 2, 3, 4, 5]);

export const FALAS_FIXAS = Object.freeze({
  convite: 'Vamos passear na cidade! Escolha o passeio.',
  largada: 'Bi-bi! Vamos passear! Use as setas para dirigir.',
  ajuda: 'Siga as setinhas verdes!',
  semRua: 'Por aí não tem rua.',
});

function escolher(lista, sortear = Math.random) {
  const indice = Math.min(lista.length - 1, Math.max(0, Math.floor(sortear() * lista.length)));
  return lista[indice];
}

/** Devolve o número por extenso para a fala (1 a 5). */
export function numeroPorExtenso(numero) {
  return NUMEROS_POR_EXTENSO[numero] || String(numero);
}

/**
 * Monta um passeio para o nível pedido.
 * Na Fase A (Etapa 4), todos os passeios guiados seguem balão → casa → garagem
 * com ponte abaixada e portão aberto; médio e longo já trazem 1 ou 2 balões de distração.
 */
export function montarPasseio(nivel = 'curto', sortear = Math.random) {
  if (nivel === 'livre') {
    return {
      nivel: 'livre',
      missoes: [],
      baloesVisiveis: [...CORES_BALAO],
      ponteBaixa: true,
      portaoAberto: true,
    };
  }

  const cor = escolher(CORES_BALAO, sortear);
  const casasPermitidas = nivel === 'curto' ? CASAS_CURTO : CASAS_COMPLETO;
  const numero = escolher(casasPermitidas, sortear);

  const quantidadeDistracoes = nivel === 'longo' ? 2 : nivel === 'medio' ? 1 : 0;
  const outrasCores = CORES_BALAO.filter(c => c !== cor);
  const distracoes = [];
  for (let i = 0; i < quantidadeDistracoes && outrasCores.length > 0; i += 1) {
    const escolhida = escolher(outrasCores, sortear);
    distracoes.push(escolhida);
    outrasCores.splice(outrasCores.indexOf(escolhida), 1);
  }

  return {
    nivel,
    missoes: [
      { tipo: 'balao', cor },
      { tipo: 'casa', numero },
      { tipo: 'garagem' },
    ],
    baloesVisiveis: [cor, ...distracoes],
    ponteBaixa: true,
    portaoAberto: true,
  };
}

/** Fala de pedido da missão (Apêndice A). */
export function falaDaMissao(missao) {
  if (!missao) return '';
  if (missao.tipo === 'balao') return `Pega o balão ${missao.cor}!`;
  if (missao.tipo === 'casa') return `Vai até a casa número ${numeroPorExtenso(missao.numero)}!`;
  if (missao.tipo === 'garagem') return 'Agora leve o carrinho para a garagem!';
  return '';
}

/** Fala ao cumprir a missão (Apêndice A). */
export function falaDeAcerto(missao) {
  if (!missao) return '';
  if (missao.tipo === 'balao') return `Pegou o balão ${missao.cor}! Ele vai passear com você.`;
  if (missao.tipo === 'casa') return `Chegou na casa número ${numeroPorExtenso(missao.numero)}! Toc, toc!`;
  if (missao.tipo === 'garagem') return 'Chegou em casa! Que passeio legal!';
  return '';
}

/** Fala gentil quando a criança para no alvo errado (Apêndice A). */
export function falaDeErro(missao, alvoErrado) {
  if (!missao || !alvoErrado) return '';
  if (missao.tipo === 'balao') {
    return `Esse balão é ${alvoErrado.cor}. Procura o balão ${missao.cor}!`;
  }
  if (missao.tipo === 'casa') {
    return `Essa é a casa número ${numeroPorExtenso(alvoErrado.numero)}. Procura a casa número ${numeroPorExtenso(missao.numero)}!`;
  }
  return '';
}

/** Texto curto com algarismo para o cartão da missão na tela. */
export function textoDaMissao(missao) {
  if (!missao) return 'Passeio livre';
  if (missao.tipo === 'balao') return `Balão ${missao.cor}`;
  if (missao.tipo === 'casa') return `Casa ${missao.numero}`;
  if (missao.tipo === 'garagem') return 'Garagem';
  return 'Passeio na Cidade';
}

/** Localiza o alvo do mapa correspondente à missão informada. */
export function alvoDaMissao(missao, mapa = MAPA) {
  if (!missao || !mapa?.alvos) return null;
  if (missao.tipo === 'balao') {
    return mapa.alvos.find(alvo => alvo.tipo === 'balao' && alvo.cor === missao.cor) || null;
  }
  if (missao.tipo === 'casa') {
    return mapa.alvos.find(alvo => alvo.tipo === 'casa' && alvo.numero === missao.numero) || null;
  }
  if (missao.tipo === 'garagem') {
    return mapa.alvos.find(alvo => alvo.tipo === 'garagem') || null;
  }
  return null;
}
