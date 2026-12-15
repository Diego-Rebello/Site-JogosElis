/**
 * missoes/registro.js — contrato puro e registro dos tipos de missão.
 *
 * Não importa three nem toca no DOM.
 */

export const NUMEROS_POR_EXTENSO = Object.freeze({
  1: 'um',
  2: 'dois',
  3: 'três',
  4: 'quatro',
  5: 'cinco',
  6: 'seis',
  7: 'sete',
  8: 'oito',
  9: 'nove',
  10: 'dez',
});

/** Devolve o número por extenso para a fala (1 a 10). */
export function numeroPorExtenso(numero) {
  return NUMEROS_POR_EXTENSO[numero] || String(numero);
}

/** Número por extenso com a primeira letra maiúscula, para começar uma frase (“Três!”). */
export function numeroNoComeco(numero) {
  const extenso = numeroPorExtenso(numero);
  return extenso.charAt(0).toUpperCase() + extenso.slice(1);
}

const REGISTRO = new Map();
const TIPOS_CANONICOS = new Map();

/**
 * Registra um tipo de missão (e apelidos opcionais, como `balaoParaCasa` → `levar`).
 * @param {object} definicao
 * @param {{ apelidos?: string[] }} [opcoes]
 */
export function registrarMissao(definicao, { apelidos = [] } = {}) {
  if (!definicao?.tipo) {
    throw new Error('Tipo de missão precisa de `tipo`');
  }
  const entrada = Object.freeze({ ...definicao });
  REGISTRO.set(entrada.tipo, entrada);
  TIPOS_CANONICOS.set(entrada.tipo, entrada);
  for (const apelido of apelidos) {
    REGISTRO.set(apelido, entrada);
  }
  return entrada;
}

/** Devolve a definição registrada de um tipo de missão (ou null). */
export function tipoDaMissao(tipo) {
  return tipo ? (REGISTRO.get(tipo) || null) : null;
}

/** Lista todos os tipos canônicos registrados. */
export function listarTiposDeMissao() {
  return [...TIPOS_CANONICOS.values()];
}

/** Compara dois nomes de tipo considerando apelidos (ex.: `levar` === `balaoParaCasa`). */
export function ehMesmoTipoDeMissao(tipoA, tipoB) {
  if (!tipoA || !tipoB) return false;
  if (tipoA === tipoB) return true;
  const defA = tipoDaMissao(tipoA);
  const defB = tipoDaMissao(tipoB);
  return Boolean(defA && defB && defA.tipo === defB.tipo);
}
