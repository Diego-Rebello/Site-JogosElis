// chaves.js — as chaves do mundo salvo no armazenamento do navegador e o “zerar” (PURO e pequeno).
// Fica separado de salvar.js para que a página de Configurações apague o mundo sem carregar
// o jogo inteiro (salvar.js puxa dados.js, jogo.js e mundo.js: ~90 KB).

export const CHAVE_SALVO = 'jogos-elis:ilhas-dos-dragoes';
export const CHAVE_QUEBRADO = 'jogos-elis:ilhas-dos-dragoes:quebrado';

/**
 * “Novo jogo”: apaga só o mundo de agora. A cópia “quebrada” fica guardada para o adulto tentar
 * recuperar; ela só sai no “Zerar progresso” das Configurações.
 */
export function apagarMundo(armazenamento) {
  if (!armazenamento) return false;
  try {
    armazenamento.removeItem(CHAVE_SALVO);
    return true;
  } catch {
    return false;
  }
}

/** Apaga o mundo salvo e a cópia “quebrada” (D9). Devolve `false` se o armazenamento falhar. */
export function zerarSalvo(armazenamento) {
  if (!armazenamento) return false;
  try {
    armazenamento.removeItem(CHAVE_SALVO);
    armazenamento.removeItem(CHAVE_QUEBRADO);
    return true;
  } catch {
    return false;
  }
}
