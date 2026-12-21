// chaves.js — chave do jogo salvo do Vale dos Dinos e o “recomeçar” (PURO e pequeno).
// Separado de salvar.js para que a página de Configurações apague o vale sem carregar o jogo.

export const CHAVE_SALVO = 'jogos-elis:vale-dos-dinos';

/** Apaga o jogo salvo do Vale dos Dinos. Devolve `false` se o armazenamento falhar. */
export function apagarVale(armazenamento) {
  if (!armazenamento) return false;
  try {
    armazenamento.removeItem(CHAVE_SALVO);
    return true;
  } catch {
    return false;
  }
}

export const zerarSalvo = apagarVale;
