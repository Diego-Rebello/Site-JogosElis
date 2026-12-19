// alem-ponte.js — carregador sob demanda do pedaço "alem" (fica no bundle principal).
//
// Irmã da expansao-ponte.js. O principal só fala com o pedaço por `alem()?.…`: com a névoa fechada ele
// nunca é pedido, e `alem()` devolve null.

let modulo = null;
let promessa = null;

/** Carrega `./alem.js` uma vez só e guarda a promessa; se falhar, permite tentar de novo. */
export function carregarAlem() {
  if (modulo?.__carregada) {
    return Promise.resolve(modulo);
  }
  if (!promessa) {
    promessa = import('./alem.js')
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
export function alem() {
  return modulo;
}

/** Registra ganchos puros quando um módulo do pedaço é importado direto (testes no Node). */
export function registrarAlemPuro(hooks) {
  if (!hooks || typeof hooks !== 'object') return modulo;
  if (!modulo?.__carregada) {
    modulo = { ...(modulo ?? {}), ...hooks };
  }
  return modulo;
}

/** Sobrescreve o módulo em memória (para testes do jogo com ou sem o pedaço). */
export function definirAlem(mod) {
  modulo = mod ?? null;
  if (!mod) promessa = null;
}
