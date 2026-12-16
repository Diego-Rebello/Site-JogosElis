/**
 * missoes/posto.js — o Carro da família enche o tanque no posto de gasolina (P20, D2): chega na
 * ilha das bombas, para do lado da bomba e enche em 3 toques (abre a tampa, põe o bico, glub).
 *
 * Módulo puro: sem three, sem DOM.
 */
import { avancarAcao, criarAcao } from '../acao.js';
import { MAPA } from '../mapa.js';
import { lugaresDaFamilia } from './familia-lugares.js';
import { registrarMissao } from './registro.js';

/** O que a voz diz em cada toque do botão (passo 1, 2 e 3). */
export const FALAS_PASSO_GASOLINA = Object.freeze(['Abriu a tampa!', 'O bico entrou!', 'Glub, glub, glub!']);

export const missaoPosto = registrarMissao({
  tipo: 'posto',
  veiculos: ['familia'],
  familia: 'familia',
  duracaoEstimada: 35,
  // Não sorteia de verdade (o posto é um só), mas usa o mesmo caminho para achar o lugar no mapa.
  sorteiaLugar: true,
  // Câmera da ação baixa, atrás do carro e um pouco para a direita, no corredor entre o carro e a
  // ilha: vê a tampa (traseira direita), a mangueira e a bomba sem bater na cobertura nem nos
  // pilares (a cobertura do posto não entra na oclusão da câmera).
  enquadramentoDaAcao: (_missao, estado) => {
    const c = estado?.carro || {};
    const rumo = c.rumo ?? 0;
    return {
      modo: 'rua',
      pontoAlvo: { x: (c.x ?? 0) + Math.sin(rumo) * 2.6, z: (c.z ?? 0) + Math.cos(rumo) * 2.6 },
      distanciaLateral: 1.05,
      distanciaFrontal: -5.4,
      altura: 2.3,
      alturaFoco: 0.8,
    };
  },
  prepararMissao: ({ mapa = MAPA } = {}) => {
    const posto = lugaresDaFamilia(mapa).posto;
    return posto ? { tipo: 'posto', lugar: posto, preparada: true } : null;
  },
  texto: () => 'Encher o tanque',
  icone: () => 'cidade/bomba-de-combustivel.svg',
  falaPedido: () => 'O tanque está quase vazio! Vamos ao posto de gasolina!',
  falaAcerto: () => 'Tanque cheio! Vamos passear!',
  falaErro: () => null,
  alvoAtual: missao => missao?.lugar || null,
  candidatos: missao => (missao?.lugar ? [missao.lugar] : []),
  paraEm: (missao, alvo) => Boolean(missao?.lugar && alvo?.id === missao.lugar.id),
  ehCerto: (missao, alvo) => Boolean(missao?.lugar && alvo?.id === missao.lugar.id),
  aoParar: (estado, missao, alvo) => ({
    estado: { ...estado, acao: criarAcao('gasolina') },
    eventos: [{ tipo: 'acaoPedida', acao: 'gasolina', missao, alvo }],
    cumprida: false,
    zerarAjuda: true,
  }),
  avancar: (estado, missao, dt, entrada) => {
    if (!estado.acao || estado.acao.acao !== 'gasolina') return null;
    const res = avancarAcao(estado.acao, dt, entrada);
    const concluiu = res.eventos.some(e => e.tipo === 'acaoConcluida');
    const feitos = concluiu
      ? { ...(estado.feitos || {}), tanquesCheios: (estado.feitos?.tanquesCheios || 0) + 1 }
      : estado.feitos;
    return {
      estado: { ...estado, acao: res.acao, feitos },
      eventos: res.eventos,
      cumprida: concluiu,
      alvo: concluiu ? missao.lugar : null,
    };
  },
});
