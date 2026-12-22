// casas-ponte.js — carregador sob demanda do pedaço "casas" (fica no bundle principal).
//
// Irmã da alem-ponte.js. O principal só fala com o pedaço por `casas()?.…`: antes dos 7 desenhos ele
// nunca é pedido, e `casas()` devolve null.

let modulo = null;
let promessa = null;

/** Carrega `./casas.js` uma vez só e guarda a promessa; se falhar, permite tentar de novo. */
export function carregarCasas() {
  if (modulo?.__carregada) {
    return Promise.resolve(modulo);
  }
  if (!promessa) {
    promessa = import('./casas.js')
      .then((mod) => {
        modulo = { ...(modulo ?? {}), ...mod, __carregada: true };
        return modulo;
      })
      .catch((erro) => {
        promessa = null;
        throw erro;
      });
  }
  return promessa;
}

/** Devolve o pedaço já carregado (ou registrado), ou `null` se ainda não chegou. */
export function casas() {
  return modulo;
}

/** Registra ganchos puros quando um módulo do pedaço é importado direto (testes no Node). */
export function registrarCasasPuro(hooks) {
  if (!hooks || typeof hooks !== 'object') return modulo;
  if (!modulo?.__carregada) {
    modulo = { ...(modulo ?? {}), ...hooks };
  }
  return modulo;
}

/** Sobrescreve o módulo em memória (para testes do jogo com ou sem o pedaço). */
export function definirCasas(mod) {
  modulo = mod ?? null;
  if (!mod) promessa = null;
}
