// falas-fila.js — fila de falas com tempo mínimo de leitura e prioridade (PURO: sem three, sem DOM).
// Regras da seção 3.4 do PLANO-J16-EXPANSAO.md.

export const PRIORIDADES = Object.freeze({
  historia: 3,
  aviso: 2,
  companhia: 1,
});

export const MAX_FILA = 4;
export const IDADE_MAX_COMPANHIA = 20;

/** Tempo para uma criança de 9 anos ler com calma: 2 + palavras / 2 segundos. */
export function tempoDeLeitura(texto) {
  const limpo = String(texto ?? '').trim();
  if (!limpo) return 2;
  return 2 + limpo.split(/\s+/).length / 2;
}

export function criarFila() {
  return {
    atual: null,
    fila: [],
  };
}

function prioridadeNum(p) {
  if (typeof p === 'number') return p;
  return PRIORIDADES[p] ?? PRIORIDADES.historia;
}

function inserirPorPrioridade(fila, item) {
  // História entra antes de avisos/companhia, mantendo FIFO dentro da mesma prioridade.
  let idx = fila.length;
  for (let i = 0; i < fila.length; i += 1) {
    if (item.prioridade > fila[i].prioridade) {
      idx = i;
      break;
    }
  }
  fila.splice(idx, 0, item);
}

function abrirEspacoNaFila(fila, novaPrioridade) {
  if (fila.length < MAX_FILA) return true;
  const idxComp = fila.findIndex(f => f.prioridade === PRIORIDADES.companhia);
  if (idxComp >= 0) {
    fila.splice(idxComp, 1);
    return true;
  }
  if (novaPrioridade >= PRIORIDADES.aviso) {
    const idxAviso = fila.findIndex(f => f.prioridade === PRIORIDADES.aviso);
    if (idxAviso >= 0) {
      fila.splice(idxAviso, 1);
      return true;
    }
  }
  return false;
}

/**
 * Enfileira uma fala ({ texto, prioridade, falante, duracao, chave }).
 * Regra 2: aviso com chave já presente na fila (ou exibida agora) é ignorado. História com chave
 * troca a que espera com a mesma chave (leituras do termômetro).
 * Regra 3: fila guarda no máximo 4 falas (ao chegar uma 5.ª, sai primeiro companhia, depois aviso mais velho).
 * Fala de história nunca é jogada fora: com a fila cheia só de história, ela entra mesmo assim.
 * A mesma fala de história (mesmo texto) que já está na tela ou na fila não entra de novo.
 */
export function pedirFala(estadoFila, {
  texto,
  prioridade = 'historia',
  falante = null,
  duracao = 9,
  chave = null,
} = {}) {
  const txt = String(texto ?? '').trim();
  if (!txt) return false;
  const prio = prioridadeNum(prioridade);

  if (prio === PRIORIDADES.aviso && chave) {
    if (estadoFila.atual?.chave === chave) return false;
    if (estadoFila.fila.some(f => f.chave === chave)) return false;
  }
  // História com chave (ex.: a leitura do termômetro) troca a que ainda espera com a mesma chave:
  // ela anda mais depressa do que as falas, e a leitura velha diria o lugar onde ela já não está.
  if (prio === PRIORIDADES.historia && chave) {
    descartarChave(estadoFila, chave);
  }
  // A mesma fala de história já na tela ou na fila não entra de novo (ex.: E na Coruja várias vezes).
  // Antes da fila, a fala nova trocava a da tela; agora ela entraria repetida, uma atrás da outra.
  if (prio === PRIORIDADES.historia) {
    if (estadoFila.atual?.texto === txt) return false;
    if (estadoFila.fila.some(f => f.texto === txt)) return false;
  }

  const minimo = tempoDeLeitura(txt);
  const item = {
    texto: txt,
    prioridade: prio,
    falante: falante ?? null,
    duracao: Math.max(duracao, minimo),
    minimo,
    chave: chave ?? null,
    espera: 0,
    decorrido: 0,
  };

  if (!estadoFila.atual) {
    estadoFila.atual = item;
    return true;
  }

  if (estadoFila.fila.length >= MAX_FILA) {
    const abriu = abrirEspacoNaFila(estadoFila.fila, prio);
    // Fala de história nunca se perde: se a fila só tem história, ela passa do limite.
    if (!abriu && prio !== PRIORIDADES.historia) return false;
  }

  inserirPorPrioridade(estadoFila.fila, item);
  return true;
}

/** Fecha manualmente a fala atual (ex.: botão Entendi! ou Esc) e puxa a próxima. */
export function fecharFalaAtual(estadoFila) {
  estadoFila.atual = estadoFila.fila.shift() ?? null;
  if (estadoFila.atual) {
    estadoFila.atual.decorrido = 0;
  }
  return estadoFila.atual;
}

/**
 * Tira da espera as falas com esta chave. A da tela fica: nenhuma fala sai antes do tempo de leitura.
 */
export function descartarChave(estadoFila, chave) {
  if (!chave) return;
  estadoFila.fila = estadoFila.fila.filter(f => f.chave !== chave);
}

/** Remove comentários do amigo que estão na fila de espera (usado ao entrar numa cena curta). */
export function limparCompanhia(estadoFila) {
  estadoFila.fila = estadoFila.fila.filter(f => f.prioridade !== PRIORIDADES.companhia);
  if (estadoFila.atual?.prioridade === PRIORIDADES.companhia) {
    // Nunca corta antes do tempo mínimo de leitura; reduz apenas a sobra além dele.
    estadoFila.atual.duracao = estadoFila.atual.minimo;
  }
}

export function limparFila(estadoFila) {
  estadoFila.atual = null;
  estadoFila.fila = [];
}

/**
 * Avança o tempo da fila em `dt` segundos (apenas quando nenhuma janela modal está aberta).
 * Devolve `{ atual, entrou, saiu }`.
 */
export function passoDaFila(estadoFila, dt, { manterAtual = false } = {}) {
  const dtLimpo = Math.max(0, dt || 0);
  let entrou = null;
  let saiu = null;

  // Regra 2: comentário do amigo que espera mais de 20 s perde a graça e sai.
  if (estadoFila.fila.length > 0) {
    const mantidas = [];
    for (const f of estadoFila.fila) {
      f.espera += dtLimpo;
      if (f.prioridade === PRIORIDADES.companhia && f.espera > IDADE_MAX_COMPANHIA) {
        continue;
      }
      mantidas.push(f);
    }
    estadoFila.fila = mantidas;
  }

  if (estadoFila.atual) {
    estadoFila.atual.decorrido += dtLimpo;
    const cumpriuMinimo = estadoFila.atual.decorrido >= estadoFila.atual.minimo;
    const temMaisImportante = estadoFila.fila.some(f => f.prioridade > estadoFila.atual.prioridade);
    const expirou = estadoFila.atual.decorrido >= estadoFila.atual.duracao;

    // Regra 1 & 2: nenhuma fala sai antes do tempo de leitura; se uma mais prioritária aguarda,
    // a atual sai assim que cumpre o tempo de leitura.
    if (!manterAtual && cumpriuMinimo && (expirou || temMaisImportante)) {
      saiu = estadoFila.atual;
      estadoFila.atual = estadoFila.fila.shift() ?? null;
      if (estadoFila.atual) {
        estadoFila.atual.decorrido = 0;
        entrou = estadoFila.atual;
      }
    }
  } else if (estadoFila.fila.length > 0) {
    estadoFila.atual = estadoFila.fila.shift();
    estadoFila.atual.decorrido = 0;
    entrou = estadoFila.atual;
  }

  return {
    atual: estadoFila.atual,
    entrou,
    saiu,
  };
}
