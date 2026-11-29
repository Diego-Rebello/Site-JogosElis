/**
 * desempenho.js — PURO (sem three e sem DOM): a troca automática para a qualidade
 * econômica (seção 3.3 do plano) e as contas do medidor `?medir` (Etapa 9).
 */

// Média dos primeiros 3 s de passeio acima de 24 ms por quadro → econômica, e não volta.
export const JANELA_QUALIDADE_S = 3;
export const LIMITE_QUADRO_MS = 24;
// Os primeiros quadros compilam shaders e sobem texturas: ficam fora da média.
export const QUADROS_DE_AQUECIMENTO = 15;
// Intervalo maior que isto é pausa, aba escondida ou tela de fim, não um quadro lento.
export const INTERVALO_DE_PAUSA_MS = 250;

/**
 * Decide uma vez só se a cidade deve passar para a qualidade econômica. Recebe o tempo
 * de cada quadro em ms e devolve 'economica' no quadro em que decidir trocar, ou null.
 * Depois de decidir (para qualquer lado), não muda mais.
 */
export function criarAvaliadorDeQualidade({
  janelaS = JANELA_QUALIDADE_S,
  limiteMs = LIMITE_QUADRO_MS,
  aquecimento = QUADROS_DE_AQUECIMENTO,
} = {}) {
  let ignorados = 0;
  let soma = 0;
  let quadros = 0;
  let decisao = null;

  return {
    registrar(quadroMs) {
      if (decisao || !Number.isFinite(quadroMs) || quadroMs <= 0) return null;
      if (quadroMs > INTERVALO_DE_PAUSA_MS) return null;
      if (ignorados < aquecimento) {
        ignorados += 1;
        return null;
      }
      soma += quadroMs;
      quadros += 1;
      if (soma < janelaS * 1000) return null;
      decisao = soma / quadros > limiteMs ? 'economica' : 'alta';
      return decisao === 'economica' ? 'economica' : null;
    },
    get decisao() {
      return decisao;
    },
    get mediaMs() {
      return quadros ? soma / quadros : 0;
    },
  };
}

/**
 * Contas do medidor de inspeção: quadros por segundo médios desde o começo, o pior
 * segundo (menor qps numa janela de 1 s) e o quadro mais demorado, para o Diego anotar
 * depois de 60 s de passeio em cada qualidade. Pausas (intervalos longos) não contam.
 */
export function criarMedidorDeQuadros({ aquecimento = QUADROS_DE_AQUECIMENTO } = {}) {
  let ignorados = 0;
  let tempoMs = 0;
  let quadros = 0;
  let piorQuadroMs = 0;
  let janelaMs = 0;
  let janelaQuadros = 0;
  let piorQps = Infinity;

  return {
    registrar(quadroMs) {
      if (!Number.isFinite(quadroMs) || quadroMs <= 0 || quadroMs > INTERVALO_DE_PAUSA_MS) return;
      if (ignorados < aquecimento) {
        ignorados += 1;
        return;
      }
      tempoMs += quadroMs;
      quadros += 1;
      piorQuadroMs = Math.max(piorQuadroMs, quadroMs);
      janelaMs += quadroMs;
      janelaQuadros += 1;
      if (janelaMs >= 1000) {
        piorQps = Math.min(piorQps, (janelaQuadros * 1000) / janelaMs);
        janelaMs = 0;
        janelaQuadros = 0;
      }
    },
    resumo() {
      return {
        segundos: tempoMs / 1000,
        qpsMedio: tempoMs ? (quadros * 1000) / tempoMs : 0,
        piorQps: Number.isFinite(piorQps) ? piorQps : 0,
        piorQuadroMs,
      };
    },
  };
}
