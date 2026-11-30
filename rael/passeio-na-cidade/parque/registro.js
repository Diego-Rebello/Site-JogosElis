/**
 * parque/registro.js — contrato puro e registro das brincadeiras do parque.
 *
 * Não importa three nem toca no DOM.
 */

import { geradorComSemente } from '../sorteio.js';

const REGISTRO = new Map();

/**
 * Gerador da brincadeira da missão `indice`, tirado da semente do passeio (`estado.semente`).
 * Assim a mesma semente dá as mesmas rodadas (testes e `?semente=`), sem `Math.random` no jogo.
 */
export function sortearDaBrincadeira(estado, indice = estado?.indiceMissao || 0) {
  return geradorComSemente(((estado?.semente || 0) + (indice + 1) * 7919) >>> 0);
}

/**
 * Registra uma brincadeira do parque seguindo o contrato da seção 2.3.
 * @param {object} brincadeira
 */
export function registrarBrincadeira(brincadeira) {
  if (!brincadeira?.nome) {
    throw new Error('Brincadeira precisa de `nome`');
  }
  const entrada = Object.freeze({ ...brincadeira });
  REGISTRO.set(entrada.nome, entrada);
  return entrada;
}

/** Devolve a definição registrada de uma brincadeira pelo nome (ou null). */
export function obterBrincadeira(nome) {
  return nome ? (REGISTRO.get(nome) || null) : null;
}

/** Lista todas as brincadeiras registradas. */
export function listarBrincadeiras() {
  return [...REGISTRO.values()];
}
