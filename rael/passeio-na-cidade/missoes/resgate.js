/**
 * missoes/resgate.js — resgate no telhado (P20, Etapa E3): um gatinho subiu no telhado de um
 * prédio alto do Centro Alto. O Rael voa até lá e para em cima (o helicóptero desce sozinho até
 * 4,5 m do telhado); 3 toques: a cesta desce, o gatinho pula nela, a cesta sobe. Depois leva o
 * gatinho ao H do hospital e pousa.
 *
 * Fases (guardadas na missão): `ir` → (ação `cesta`) → `levar` → cumprida ao pousar no hospital.
 * Módulo puro: sem three, sem DOM.
 */
import { MAPA } from '../mapa.js';
import { pousadoEm } from '../helicoptero.js';
import { criarSorteio } from '../sorteio.js';
import {
  ALTURA_SOBRE_O_TELHADO,
  avancarAcaoNoAr,
  caboAte,
  mudarMissaoAtual,
  paradoEmCima,
  pedirAcaoNoAr,
  prediosAltosDoMapa,
  progressoDosPassos,
  somarFeito,
} from './helicoptero-comum.js';
import { alvoDoHeliponto } from './heliporto.js';
import { registrarMissao } from './registro.js';

/** Raio do ponto baixo: perto do prédio ele já vem descendo para o telhado. */
const RAIO_DESCER_NO_TELHADO = 8;
/** Distância em que a voz pede para parar (uma vez por missão). */
const RAIO_AVISO_PARAR = 9;
/** Comprimento (m) da cesta recolhida, com o gatinho dentro, durante a viagem. */
const CESTA_RECOLHIDA = 0.5;
/** Raio do anel verde desenhado no telhado (cabe na laje; o gatilho é mais largo). */
const RAIO_DO_ANEL = 2.4;

export const FALAS_RESGATE = Object.freeze({
  pedido: 'Um gatinho subiu no telhado de um prédio alto! Voa até lá e para em cima dele!',
  pareAqui: 'É aqui! Solta a seta para parar em cima do gatinho!',
  pegou: 'O gatinho está na cesta! Agora leva ele para o hospital e pousa no H!',
  acerto: 'O gatinho chegou no hospital! Ele está salvinho!',
});

export const missaoResgate = registrarMissao({
  tipo: 'resgate',
  veiculos: ['helicoptero'],
  familia: 'trabalho',
  duracaoEstimada: 70,
  voa: true,
  sorteiaLugar: true,
  prepararMissao: ({ mapa = MAPA, sortear = Math.random, historico = {}, lugarForcado = null } = {}) => {
    const predios = prediosAltosDoMapa(mapa);
    if (!predios.length) return null;
    let lugar = lugarForcado ? predios.find(p => p.id === lugarForcado) : null;
    if (!lugar) {
      const recentes = new Set(historico?.resgate || []);
      const livres = predios.filter(p => !recentes.has(p.id));
      lugar = criarSorteio(sortear).escolher(livres.length ? livres : predios);
    }
    return { tipo: 'resgate', lugar, fase: 'ir', preparada: true };
  },
  texto: missao => (missao?.fase === 'levar' ? 'Levar o gatinho' : 'Gatinho no telhado'),
  icone: () => 'cidade/gatinho.svg',
  falaPedido: () => FALAS_RESGATE.pedido,
  falaAcerto: () => FALAS_RESGATE.acerto,
  falaErro: () => null,
  alvoAtual: (missao, _estado, mapa = MAPA) => (missao?.fase === 'levar'
    ? alvoDoHeliponto('hospital', mapa)
    : missao?.lugar || null),
  // Tudo acontece no `avancar` (o helicóptero não “para no anel” como os carros).
  paraEm: () => false,
  ehCerto: () => false,
  aoParar: () => null,
  helipontoAlvo: missao => (missao?.fase === 'levar' ? 'hospital' : null),
  pontosBaixos: missao => (missao?.fase === 'levar' || !missao?.lugar
    ? []
    : [{ x: missao.lugar.x, z: missao.lugar.z, raio: RAIO_DESCER_NO_TELHADO, altura: missao.lugar.y + ALTURA_SOBRE_O_TELHADO }]),
  // Na ação, a câmera fica do lado: o helicóptero e o gatinho (lá embaixo) juntos na tela.
  enquadramentoDaAcao: (missao, estado) => ({
    pontoAlvo: missao?.lugar || null,
    alturaFoco: ((estado?.carro?.y ?? 0) + (missao?.lugar?.y ?? 0)) / 2,
    distanciaLateral: 15,
    distanciaFrontal: 2,
    altura: 1.5,
  }),
  cameraDeCima: (missao, estado) => {
    if (missao?.fase === 'levar' || !missao?.lugar || !estado?.carro) return false;
    return Math.hypot(estado.carro.x - missao.lugar.x, estado.carro.z - missao.lugar.z) <= RAIO_AVISO_PARAR;
  },
  avancar: (estado, missao, dt, entrada, mapa = MAPA) => {
    const carro = estado.carro || {};
    if (!missao?.lugar) return null;

    if (estado.acao?.acao === 'cesta') {
      const res = avancarAcaoNoAr(estado, dt, entrada);
      if (!res.concluiu) return { estado: { acao: res.acao }, eventos: res.eventos, cumprida: false };
      return {
        estado: { acao: null, missoes: mudarMissaoAtual(estado, { fase: 'levar' }) },
        eventos: [...res.eventos, { tipo: 'gatinhoNaCesta', missao }],
        cumprida: false,
      };
    }

    if (missao.fase === 'levar') {
      if (!pousadoEm(carro, 'hospital')) return null;
      return {
        estado: { feitos: somarFeito(estado, 'resgates') },
        eventos: [],
        cumprida: true,
        alvo: alvoDoHeliponto('hospital', mapa),
      };
    }

    // Fase `ir`: parado em cima do gatinho começa a ação da cesta.
    if (paradoEmCima(carro, missao.lugar)) {
      return pedirAcaoNoAr(estado, missao, 'cesta', missao.lugar, { fase: 'cesta' });
    }
    const perto = carro.fase === 'voando'
      && Math.hypot(carro.x - missao.lugar.x, carro.z - missao.lugar.z) <= RAIO_AVISO_PARAR;
    if (perto && !missao.avisouParar && Math.abs(carro.velocidade || 0) > 1.6) {
      return {
        estado: { missoes: mudarMissaoAtual(estado, { avisouParar: true }) },
        eventos: [{ tipo: 'pareAquiNoAr', missao }],
        cumprida: false,
      };
    }
    return null;
  },
  visualDoHelicoptero: (missao, estado) => {
    if (!missao?.lugar) return {};
    const carro = estado.carro || {};
    const gatinho = { chave: 'gatinho', tipo: 'gatinho', x: missao.lugar.x, y: missao.lugar.y, z: missao.lugar.z };
    if (missao.fase === 'levar') {
      return { cesta: CESTA_RECOLHIDA, desenhos: [{ ...gatinho, naCesta: 1 }] };
    }
    if (estado.acao?.acao === 'cesta') {
      const [desce, pula, sobe] = progressoDosPassos(estado.acao);
      const comprido = caboAte(carro, missao.lugar.y);
      const cesta = CESTA_RECOLHIDA + (comprido - CESTA_RECOLHIDA) * desce * (1 - sobe);
      return { cesta, desenhos: [{ ...gatinho, naCesta: pula }] };
    }
    return {
      desenhos: [
        { ...gatinho, naCesta: 0, chamando: true },
        { chave: 'anel-resgate', tipo: 'anelNoAlvo', x: missao.lugar.x, y: missao.lugar.y, z: missao.lugar.z, raio: RAIO_DO_ANEL },
      ],
    };
  },
});
