// expansao-ponte.js — carregador sob demanda do pedaço "expansao" (fica no bundle principal).

let modulo = null;
let promessa = null;

/** Carrega `./expansao.js` uma vez só e guarda a promessa; se falhar, permite tentar de novo. */
export function carregarExpansao() {
  if (modulo?.__carregada) {
    return Promise.resolve(modulo);
  }
  if (!promessa) {
    promessa = import('./expansao.js')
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

/** Devolve o módulo da expansão já carregado (ou registrado), ou `null` se ainda não chegou. */
export function expansao() {
  return modulo;
}

/**
 * Registra ganchos puros quando um módulo da expansão é importado diretamente (ex.: testes no Node).
 * Nunca é chamado no bundle principal enquanto `expansao.js` não for baixado.
 */
export function registrarExpansaoPura(hooks) {
  if (!hooks || typeof hooks !== 'object') return modulo;
  if (!modulo?.__carregada) {
    modulo = { ...(modulo ?? {}), ...hooks };
  }
  return modulo;
}

/** Sobrescreve o módulo em memória (para testes do jogo com ou sem o pedaço). */
export function definirExpansao(mod) {
  modulo = mod ?? null;
  if (!mod) promessa = null;
}
