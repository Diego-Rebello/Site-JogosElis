/**
 * missoes/helicoptero-comum.js — o que as missões do helicóptero (P20, Fase E) têm em comum:
 * mudar a missão atual guardada no estado, a altura de um telhado, os prédios altos onde um
 * chamado pode acontecer e a ação de 3 toques feita parado no ar.
 *
 * Módulo puro: sem three, sem DOM.
 */
import { avancarAcao, criarAcao, DURACAO_PASSO_ACAO } from '../acao.js';
import { ALTURA_DO_GUINCHO, pairandoSobre } from '../helicoptero.js';

/** Lista de missões com a missão atual trocada por `{ ...m, ...mudanca }`. */
export function mudarMissaoAtual(estado, mudanca) {
  return (estado.missoes || []).map((m, i) => (i === estado.indiceMissao ? { ...m, ...mudanca } : m));
}

/** Altura (y) da laje de um prédio alto: base 0,2 + 3 m por andar (térreo incluído) + laje. */
export function alturaDoTelhado(predio) {
  return 0.2 + 3 * ((predio.andares || 4) + 1) + 0.06;
}

/** Prédios altos sem H no telhado (onde dá para descer a cesta), com o canto livre da laje. */
export function prediosAltosDoMapa(mapa) {
  return (mapa?.construcoes || [])
    .filter(c => c.tipo === 'predioAlto' && !c.heliponto)
    .map(c => {
      // A caixa d'água fica em (+25 %, −15 %) da laje; o lugar livre fica do outro lado.
      const r = c.rotacaoY || 0;
      const lx = -(c.largura || 8) * 0.2;
      const lz = (c.profundidade || 8) * 0.12;
      return {
        id: `predio-${Math.round(c.x * 10)}-${Math.round(c.z * 10)}`,
        tipo: 'telhado',
        x: c.x + lx * Math.cos(r) + lz * Math.sin(r),
        z: c.z - lx * Math.sin(r) + lz * Math.cos(r),
        y: alturaDoTelhado(c),
        predio: { x: c.x, z: c.z, largura: c.largura || 8, profundidade: c.profundidade || 8, andares: c.andares || 4 },
      };
    });
}

/**
 * Raio (m) em que vale “parar em cima” de um lugar: largo para os 5 anos, mas sem pegar o
 * prédio do lado (as quadras do Centro Alto têm prédios a ~10 m um do outro).
 */
export const RAIO_PARAR_EM_CIMA = 4.5;
/** Até que velocidade (m/s) conta como parado no ar. */
export const VELOCIDADE_PARADO_NO_AR = 1.6;
/** Quanto acima do telhado ele desce sozinho perto do lugar (ponto baixo da missão). */
export const ALTURA_SOBRE_O_TELHADO = 4.5;

/** O helicóptero está parado no ar sobre o lugar, e baixo o bastante para a cesta? */
export function paradoEmCima(carro, lugar, { raio = RAIO_PARAR_EM_CIMA, alturaMaxima = ALTURA_SOBRE_O_TELHADO + 2.5 } = {}) {
  if (!carro || !lugar) return false;
  return pairandoSobre(carro, lugar, raio) && (carro.y - (lugar.y || 0)) <= alturaMaxima;
}

/** Comprimento do cabo (m) para a cesta (ou a caixa) encostar em `yAlvo` embaixo do helicóptero. */
export function caboAte(carro, yAlvo) {
  return Math.max(0.6, (carro?.y ?? 0) - yAlvo + ALTURA_DO_GUINCHO);
}

/**
 * Progresso (0..1) de cada um dos 3 passos da ação: `[p1, p2, p3]`. O passo em animação vai de
 * 0 a 1 em 0,8 s; os anteriores ficam em 1.
 */
export function progressoDosPassos(acao) {
  const passo = acao?.passo || 0;
  const t = acao?.animando > 0 ? 1 - acao.animando / DURACAO_PASSO_ACAO : 1;
  return [1, 2, 3].map(n => (n < passo ? 1 : n === passo ? suave(t) : 0));
}

function suave(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

/** Começa a ação de 3 toques parado no ar (o helicóptero fica pairando até ela acabar). */
export function pedirAcaoNoAr(estado, missao, acao, alvo, mudanca = {}, { total } = {}) {
  return {
    estado: { acao: criarAcao(acao, total ? { total } : {}), missoes: mudarMissaoAtual(estado, mudanca) },
    eventos: [{ tipo: 'acaoPedida', acao, missao, alvo }],
    cumprida: false,
  };
}

/** Avança a ação de 3 toques; devolve `{ acao, eventos, concluiu }`. */
export function avancarAcaoNoAr(estado, dt, entrada) {
  const res = avancarAcao(estado.acao, dt, entrada);
  return { ...res, concluiu: res.eventos.some(e => e.tipo === 'acaoConcluida') };
}

/** Soma 1 numa marca de `feitos` (criada na hora: o `feitos` inicial do jogo não muda). */
export function somarFeito(estado, chave) {
  return { ...(estado.feitos || {}), [chave]: (estado.feitos?.[chave] || 0) + 1 };
}
