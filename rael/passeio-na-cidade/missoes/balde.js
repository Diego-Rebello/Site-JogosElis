/**
 * missoes/balde.js — balde no incêndio (P20, Etapa E4): fogo no telhado de um prédio alto ou no
 * Sítio. Primeiro o Rael passa baixinho sobre a água (o rio, o lago da praia ou o laguinho do
 * Sítio): em cima da água o helicóptero desce sozinho e o balde enche. Depois voa até o fogo e
 * para em cima; 3 toques soltam a água e o fogo apaga.
 *
 * Fases (guardadas na missão): `agua` → `fogo` → (ação `balde`) → cumprida.
 * Módulo puro: sem three, sem DOM.
 */
import { MAPA } from '../mapa.js';
import { ALTURA_SOBRE_A_AGUA, aguaEmbaixo, aguasDoMapa, alturaDoChaoEm } from '../helicoptero.js';
import { criarSorteio } from '../sorteio.js';
import {
  avancarAcaoNoAr,
  mudarMissaoAtual,
  paradoEmCima,
  pedirAcaoNoAr,
  prediosAltosDoMapa,
  progressoDosPassos,
  somarFeito,
} from './helicoptero-comum.js';
import { registrarMissao } from './registro.js';

/** Acima do fogo ele para mais alto que no gatinho (a fumaça sobe uns 7 m). */
const ALTURA_SOBRE_O_FOGO = 7;
const RAIO_DESCER_NO_FOGO = 8;
/** Em cima da água, abaixo desta altura, por este tempo (s): o balde enche. */
const ALTURA_PARA_ENCHER = 6;
const TEMPO_PARA_ENCHER = 0.5;
/** Cabo do balde (m) longe da água e o máximo quando ele desce para encher. */
const CABO_DO_BALDE = 2.2;
const CABO_MAXIMO = 4;
/** Altura (m, mundo) do fundo do balde abaixo do helicóptero, além do cabo. */
const FUNDO_DO_BALDE = 0.72;

export const FALAS_BALDE = Object.freeze({
  pedido: 'Fogo lá no alto! Primeiro voa baixinho em cima da água para encher o balde!',
  cheio: 'Balde cheio! Agora voa até o fogo e para em cima dele!',
  acerto: 'Apagou o fogo lá do alto! Muito bem, piloto!',
});

const CACHE_AGUA = new WeakMap();

/**
 * Pontos de água com o céu livre em cima (de 6 em 6 m, sem o braço do guindaste nem a ponte),
 * onde dá para descer e encher o balde.
 */
export function pontosDeAgua(mapa = MAPA) {
  if (CACHE_AGUA.has(mapa)) return CACHE_AGUA.get(mapa);
  const pontos = [];
  for (const a of aguasDoMapa(mapa)) {
    const meioZ = (a.z0 + a.z1) / 2;
    const zs = a.z1 - a.z0 > 8 ? [a.z0 + 3, meioZ, a.z1 - 3] : [meioZ];
    for (let x = a.x0 + 3; x <= a.x1 - 3; x += 6) {
      for (const z of zs) {
        // Até 2 m: a borda do laguinho do Sítio (1,6 m) não atrapalha descer.
        if (alturaDoChaoEm(x, z, mapa, 3.2) <= 2) pontos.push({ x, z, agua: a.id });
      }
    }
  }
  CACHE_AGUA.set(mapa, pontos);
  return pontos;
}

/** A água livre mais perto do helicóptero: o alvo da seta enquanto o balde está vazio. */
export function aguaMaisPerto(carro, mapa = MAPA) {
  let melhor = null;
  let dMelhor = Infinity;
  for (const p of pontosDeAgua(mapa)) {
    const d = Math.hypot(p.x - (carro?.x ?? 0), p.z - (carro?.z ?? 0));
    if (d < dMelhor) {
      dMelhor = d;
      melhor = p;
    }
  }
  return melhor ? { id: `agua-${melhor.agua}`, tipo: 'agua', x: melhor.x, z: melhor.z, y: 0 } : null;
}

/** Lugares do fogo: telhados dos prédios altos e o celeiro e o galpão do Sítio. */
export function lugaresDoFogo(mapa = MAPA) {
  const sitio = (mapa?.construcoes || [])
    .filter(c => c.tipo === 'celeiro' || (c.tipo === 'galpao' && c.x > 45 && c.x < 90 && c.z < -20))
    .map(c => ({
      id: `${c.tipo}-${Math.round(c.x)}-${Math.round(c.z)}`,
      tipo: 'fogoNoAlto',
      x: c.x,
      z: c.z,
      y: alturaDoChaoEm(c.x, c.z, mapa, 0.5),
      onde: c.tipo,
    }));
  const predios = prediosAltosDoMapa(mapa).map(p => ({ ...p, tipo: 'fogoNoAlto', onde: 'predio' }));
  return [...predios, ...sitio];
}

export const missaoBalde = registrarMissao({
  tipo: 'balde',
  veiculos: ['helicoptero'],
  familia: 'trabalho',
  duracaoEstimada: 80,
  voa: true,
  sorteiaLugar: true,
  prepararMissao: ({ mapa = MAPA, sortear = Math.random, historico = {}, lugarForcado = null } = {}) => {
    const lugares = lugaresDoFogo(mapa);
    if (!lugares.length) return null;
    let lugar = lugarForcado ? lugares.find(l => l.id === lugarForcado) : null;
    if (!lugar) {
      const recentes = new Set(historico?.balde || []);
      const livres = lugares.filter(l => !recentes.has(l.id));
      lugar = criarSorteio(sortear).escolher(livres.length ? livres : lugares);
    }
    return { tipo: 'balde', lugar, fase: 'agua', preparada: true };
  },
  texto: missao => (missao?.fase === 'agua' ? 'Encher o balde' : 'Apagar o fogo'),
  icone: () => 'cidade/balde.svg',
  falaPedido: () => FALAS_BALDE.pedido,
  falaAcerto: () => FALAS_BALDE.acerto,
  falaErro: () => null,
  // Com o balde vazio a seta mostra a água livre mais perto; cheio, o fogo.
  alvoAtual: (missao, estado, mapa = MAPA) => (missao?.fase === 'agua'
    ? aguaMaisPerto(estado?.carro, mapa)
    : missao?.lugar || null),
  paraEm: () => false,
  ehCerto: () => false,
  aoParar: () => null,
  pontosBaixos: missao => {
    if (!missao?.lugar) return [];
    if (missao.fase === 'agua') return [{ agua: true, altura: ALTURA_SOBRE_A_AGUA }];
    return [{ x: missao.lugar.x, z: missao.lugar.z, raio: RAIO_DESCER_NO_FOGO, altura: missao.lugar.y + ALTURA_SOBRE_O_FOGO }];
  },
  enquadramentoDaAcao: (missao, estado) => ({
    pontoAlvo: missao?.lugar || null,
    alturaFoco: ((estado?.carro?.y ?? 0) + (missao?.lugar?.y ?? 0)) / 2,
    distanciaLateral: 16,
    distanciaFrontal: 2,
    altura: 1.5,
  }),
  cameraDeCima: (missao, estado, mapa = MAPA) => {
    if (!missao?.lugar || !estado?.carro) return false;
    if (missao.fase === 'agua') return Boolean(aguaEmbaixo(estado.carro.x, estado.carro.z, mapa));
    return Math.hypot(estado.carro.x - missao.lugar.x, estado.carro.z - missao.lugar.z) <= 9;
  },
  avancar: (estado, missao, dt, entrada, mapa = MAPA) => {
    const carro = estado.carro || {};
    if (!missao?.lugar) return null;

    if (estado.acao?.acao === 'balde') {
      const res = avancarAcaoNoAr(estado, dt, entrada);
      if (!res.concluiu) return { estado: { acao: res.acao }, eventos: res.eventos, cumprida: false };
      return {
        estado: { acao: null, feitos: somarFeito(estado, 'incendiosDoAlto') },
        eventos: res.eventos,
        cumprida: true,
        alvo: missao.lugar,
      };
    }

    if (missao.fase === 'agua') {
      const naAgua = carro.fase === 'voando' && aguaEmbaixo(carro.x, carro.z, mapa)
        && (carro.y ?? 99) <= ALTURA_PARA_ENCHER;
      const tempo = naAgua ? (missao.tempoNaAgua || 0) + dt : 0;
      if (tempo >= TEMPO_PARA_ENCHER) {
        return {
          estado: { missoes: mudarMissaoAtual(estado, { fase: 'fogo', tempoNaAgua: 0 }) },
          eventos: [{ tipo: 'baldeCheio', missao }],
          cumprida: false,
        };
      }
      if (tempo === (missao.tempoNaAgua || 0)) return null;
      return { estado: { missoes: mudarMissaoAtual(estado, { tempoNaAgua: tempo }) }, eventos: [], cumprida: false };
    }

    // Fase `fogo`: parado em cima do fogo, o balde é pedido.
    if (paradoEmCima(carro, missao.lugar, { alturaMaxima: ALTURA_SOBRE_O_FOGO + 2.5 })) {
      return pedirAcaoNoAr(estado, missao, 'balde', missao.lugar, { fase: 'apagando' });
    }
    return null;
  },
  visualDoHelicoptero: (missao, estado, mapa = MAPA) => {
    if (!missao?.lugar) return {};
    const carro = estado.carro || {};
    const fogo = { chave: 'fogo-do-alto', tipo: 'fogoNoAlto', x: missao.lugar.x, y: missao.lugar.y, z: missao.lugar.z };
    if (missao.fase === 'agua') {
      // Em cima da água o cabo desce até a água (o balde mergulha).
      const agua = aguaEmbaixo(carro.x, carro.z, mapa);
      const cabo = agua ? Math.min(CABO_MAXIMO, Math.max(CABO_DO_BALDE, (carro.y ?? 0) - FUNDO_DO_BALDE)) : CABO_DO_BALDE;
      return { balde: { comprimento: cabo, cheio: false }, desenhos: [{ ...fogo, quanto: 1 }] };
    }
    if (estado.acao?.acao === 'balde') {
      const passos = progressoDosPassos(estado.acao);
      const apagado = passos.reduce((s, p) => s + p, 0) / 3;
      const caindo = estado.acao.animando > 0;
      return {
        balde: { comprimento: CABO_DO_BALDE, cheio: apagado < 0.99 },
        desenhos: [
          { ...fogo, quanto: 1 - apagado },
          ...(caindo ? [{ chave: 'chuva-do-balde', tipo: 'chuvaDoBalde', ateX: missao.lugar.x, ateY: missao.lugar.y, ateZ: missao.lugar.z }] : []),
        ],
      };
    }
    return {
      balde: { comprimento: CABO_DO_BALDE, cheio: true },
      desenhos: [
        { ...fogo, quanto: 1 },
        { chave: 'anel-fogo', tipo: 'anelNoAlvo', x: missao.lugar.x, y: missao.lugar.y, z: missao.lugar.z, raio: 2.6 },
      ],
    };
  },
});
