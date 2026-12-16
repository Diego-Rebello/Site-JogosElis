/**
 * missoes/holofote.js — ajudar a polícia com o holofote (P20, Etapa E5): o guaxinim pegou um
 * bolo e se escondeu numa de três moitas. Perto delas o helicóptero desce sozinho (a 9 m) com o
 * holofote ligado; passando com a luz em cima de cada moita o Rael descobre onde ele está. Achou:
 * segura a luz em cima dele (parado ali perto) até o carro da polícia chegar.
 *
 * Fases (guardadas na missão): `procurar` → `segurar` → cumprida.
 * Módulo puro: sem three, sem DOM.
 */
import { superficieNoPonto } from '../direcao.js';
import { MAPA } from '../mapa.js';
import { aguaEmbaixo, alturaDoChaoEm } from '../helicoptero.js';
import { criarSorteio } from '../sorteio.js';
import { mudarMissaoAtual, somarFeito } from './helicoptero-comum.js';
import { registrarMissao } from './registro.js';

/** Altura em que ele passa perto das moitas (o ponto baixo da missão). */
const ALTURA_DA_BUSCA = 9;
const RAIO_DA_BUSCA = 26;
/** Luz em cima da moita: o helicóptero a até 4 m dela (na horizontal), baixo. */
export const RAIO_DA_LUZ = 4;
const ALTURA_MAXIMA_DA_LUZ = 16;
/** Segurando a luz: perto (6 m) e devagar; a polícia leva 5 s para chegar. */
const RAIO_SEGURAR = 6;
const VELOCIDADE_SEGURAR = 2.5;
/**
 * A voz só pede para voltar quando ele saiu de verdade: depois de ter começado a segurar e se
 * afastado, ou depois de 4 s sem conseguir segurar (achando o guaxinim em velocidade, ele ainda
 * está freando por cima da moita, e o aviso atropelava o “Achei o guaxinim!”).
 */
const TEMPO_ATE_AVISAR_VOLTA = 4;
export const TEMPO_DA_POLICIA = 5;
/** O carro da polícia vem de 25 m e para a 2,5 m do guaxinim. */
const CAMINHO_DA_POLICIA = 25;
const PARADA_DA_POLICIA = 2.5;

/** Onde o guaxinim pode se esconder (o centro; as moitas são achadas em volta, na grama). */
export const AREAS_DO_ESCONDE = Object.freeze([
  Object.freeze({ id: 'parque', nome: 'no Parque do Dino', x: -10, z: 30 }),
  Object.freeze({ id: 'praia', nome: 'na Praia do Lago', x: 85, z: 32 }),
  Object.freeze({ id: 'aeroporto', nome: 'no Aeroportinho', x: -58, z: 28 }),
  Object.freeze({ id: 'feira', nome: 'perto da Feira', x: -105, z: -75 }),
  Object.freeze({ id: 'sitio', nome: 'no Sítio do Vovô', x: 96, z: -88 }),
]);

export const FALAS_HOLOFOTE = Object.freeze({
  pedido: area => `O guaxinim pegou um bolo e se escondeu numa moita ${area.nome}! Liga o holofote e procura!`,
  vazia: 'Aqui não tem nada! Procura na outra moita!',
  achou: 'Achei o guaxinim! Fica com a luz em cima dele até a polícia chegar!',
  volta: 'Volta com a luz em cima do guaxinim!',
  acerto: 'A polícia chegou! O bolo voltou para casa. Obrigado, piloto!',
});

function livre(x, z, mapa, raio = 1.6) {
  return alturaDoChaoEm(x, z, mapa, raio) <= 0.3 && !aguaEmbaixo(x, z, mapa);
}

/** Um caminho reto e livre de 25 m até o guaxinim, para o carro da polícia (ou null). */
function caminhoDaPolicia(p, mapa) {
  for (let k = 0; k < 8; k += 1) {
    const a = (k * Math.PI) / 4;
    const dx = Math.cos(a);
    const dz = Math.sin(a);
    let ok = true;
    const passos = Math.ceil((CAMINHO_DA_POLICIA - PARADA_DA_POLICIA) / 0.5);
    for (let k2 = 0; k2 <= passos && ok; k2 += 1) {
      const d = PARADA_DA_POLICIA + ((CAMINHO_DA_POLICIA - PARADA_DA_POLICIA) * k2) / passos;
      ok = livre(p.x + dx * d, p.z + dz * d, mapa, 1.3);
    }
    if (ok) {
      return {
        x0: p.x + dx * CAMINHO_DA_POLICIA,
        z0: p.z + dz * CAMINHO_DA_POLICIA,
        x1: p.x + dx * PARADA_DA_POLICIA,
        z1: p.z + dz * PARADA_DA_POLICIA,
      };
    }
  }
  return null;
}

const CACHE = new WeakMap();

/**
 * As três moitas de uma área: na grama, livres, a 9–14 m do centro e longe uma da outra; cada
 * uma com um caminho livre para o carro da polícia. Igual para o mesmo mapa (sem sorteio).
 */
export function moitasDaArea(area, mapa = MAPA) {
  let porArea = CACHE.get(mapa);
  if (!porArea) {
    porArea = new Map();
    CACHE.set(mapa, porArea);
  }
  if (porArea.has(area.id)) return porArea.get(area.id);
  let achadas = null;
  for (const raio of [10, 12, 14, 9]) {
    for (let giro = 0; giro < 12 && !achadas; giro += 1) {
      const moitas = [0, 1, 2].map(i => {
        const a = (giro * Math.PI) / 6 + (i * 2 * Math.PI) / 3;
        const p = { x: area.x + Math.cos(a) * raio, z: area.z + Math.sin(a) * raio };
        return { ...p, policia: null };
      });
      const boas = moitas.every(m => livre(m.x, m.z, mapa) && superficieNoPonto(m.x, m.z, mapa) === 'grama');
      if (!boas) continue;
      for (const m of moitas) m.policia = caminhoDaPolicia(m, mapa);
      if (moitas.every(m => m.policia)) achadas = moitas;
    }
    if (achadas) break;
  }
  porArea.set(area.id, achadas);
  return achadas;
}

function moitaCerta(missao) {
  return missao?.moitas?.[missao.certa] || null;
}

export const missaoHolofote = registrarMissao({
  tipo: 'holofote',
  veiculos: ['helicoptero'],
  familia: 'trabalho',
  duracaoEstimada: 60,
  voa: true,
  sorteiaLugar: true,
  prepararMissao: ({ mapa = MAPA, sortear = Math.random, historico = {}, lugarForcado = null } = {}) => {
    const areas = AREAS_DO_ESCONDE.filter(a => moitasDaArea(a, mapa));
    if (!areas.length) return null;
    const s = criarSorteio(sortear);
    let area = lugarForcado ? areas.find(a => a.id === lugarForcado) : null;
    if (!area) {
      const recentes = new Set(historico?.holofote || []);
      const livres = areas.filter(a => !recentes.has(a.id));
      area = s.escolher(livres.length ? livres : areas);
    }
    const moitas = moitasDaArea(area, mapa);
    return {
      tipo: 'holofote',
      lugar: { id: area.id, tipo: 'esconde', nome: area.nome, x: area.x, z: area.z, y: 0 },
      moitas,
      certa: Math.floor(sortear() * moitas.length) % moitas.length,
      vistas: [],
      fase: 'procurar',
      policia: 0,
      preparada: true,
    };
  },
  texto: missao => (missao?.fase === 'segurar' ? 'Segurar a luz' : 'Achar o guaxinim'),
  icone: () => 'cidade/lanterna.svg',
  falaPedido: missao => FALAS_HOLOFOTE.pedido(missao?.lugar || { nome: '' }),
  falaAcerto: () => FALAS_HOLOFOTE.acerto,
  falaErro: () => null,
  alvoAtual: missao => {
    if (!missao?.lugar) return null;
    const m = moitaCerta(missao);
    return missao.fase === 'segurar' && m ? { id: 'guaxinim-escondido', tipo: 'esconde', x: m.x, z: m.z, y: 0 } : missao.lugar;
  },
  paraEm: () => false,
  ehCerto: () => false,
  aoParar: () => null,
  pontosBaixos: missao => (missao?.lugar
    ? [{ x: missao.lugar.x, z: missao.lugar.z, raio: RAIO_DA_BUSCA, altura: ALTURA_DA_BUSCA }]
    : []),
  cameraDeCima: (missao, estado) => {
    if (!missao?.lugar || !estado?.carro) return false;
    return Math.hypot(estado.carro.x - missao.lugar.x, estado.carro.z - missao.lugar.z) <= RAIO_DA_BUSCA;
  },
  avancar: (estado, missao, dt, _entrada, mapa = MAPA) => {
    const carro = estado.carro || {};
    if (!missao?.moitas || carro.fase !== 'voando') return null;
    const yChao = alturaDoChaoEm(carro.x, carro.z, mapa, 0.5);
    const baixo = (carro.y ?? 99) - yChao <= ALTURA_MAXIMA_DA_LUZ;

    if (missao.fase === 'procurar') {
      if (!baixo) return null;
      const i = missao.moitas.findIndex(m => Math.hypot(carro.x - m.x, carro.z - m.z) <= RAIO_DA_LUZ);
      if (i < 0) return null;
      if (i === missao.certa) {
        return {
          estado: { missoes: mudarMissaoAtual(estado, { fase: 'segurar', policia: 0 }) },
          eventos: [{ tipo: 'guaxinimAchado', missao }],
          cumprida: false,
        };
      }
      if ((missao.vistas || []).includes(i)) return null;
      return {
        estado: { missoes: mudarMissaoAtual(estado, { vistas: [...(missao.vistas || []), i] }) },
        eventos: [{ tipo: 'moitaVazia', missao, moita: i }],
        cumprida: false,
      };
    }

    // Fase `segurar`: perto e devagar, a polícia vem chegando; longe, ela espera.
    const m = moitaCerta(missao);
    const segurando = baixo && Math.hypot(carro.x - m.x, carro.z - m.z) <= RAIO_SEGURAR
      && Math.abs(carro.velocidade || 0) <= VELOCIDADE_SEGURAR;
    if (!segurando) {
      if (missao.avisouVolta) return null;
      const semSegurar = (missao.semSegurar || 0) + dt;
      const saiu = (missao.policia || 0) > 0 && Math.hypot(carro.x - m.x, carro.z - m.z) > RAIO_SEGURAR;
      if (!saiu && semSegurar < TEMPO_ATE_AVISAR_VOLTA) {
        return { estado: { missoes: mudarMissaoAtual(estado, { semSegurar }) }, eventos: [], cumprida: false };
      }
      return {
        estado: { missoes: mudarMissaoAtual(estado, { avisouVolta: true, semSegurar: 0 }) },
        eventos: [{ tipo: 'voltaComALuz', missao }],
        cumprida: false,
      };
    }
    const policia = Math.min(1, (missao.policia || 0) + dt / TEMPO_DA_POLICIA);
    if (policia >= 1) {
      return {
        estado: { missoes: mudarMissaoAtual(estado, { policia: 1 }), feitos: somarFeito(estado, 'holofotes') },
        eventos: [],
        cumprida: true,
        alvo: { id: 'guaxinim-escondido', tipo: 'esconde', x: m.x, z: m.z, y: 0 },
      };
    }
    return {
      estado: { missoes: mudarMissaoAtual(estado, { policia, avisouVolta: false, semSegurar: 0 }) },
      eventos: missao.policia ? [] : [{ tipo: 'policiaVindo', missao }],
      cumprida: false,
    };
  },
  visualDoHelicoptero: (missao, estado, mapa = MAPA) => {
    if (!missao?.moitas) return {};
    const carro = estado.carro || {};
    const yChao = alturaDoChaoEm(carro.x, carro.z, mapa, 0.5);
    const perto = Math.hypot(carro.x - missao.lugar.x, carro.z - missao.lugar.z) <= RAIO_DA_BUSCA + 10;
    const altura = Math.max(1, (carro.y ?? 0) - yChao);
    const desenhos = missao.moitas.map((m, i) => ({
      chave: `moita-${i}`,
      tipo: 'moita',
      x: m.x,
      y: alturaDoChaoEm(m.x, m.z, mapa, 0.3),
      z: m.z,
      vazia: (missao.vistas || []).includes(i),
      iluminada: Math.hypot(carro.x - m.x, carro.z - m.z) <= RAIO_DA_LUZ,
    }));
    if (perto && carro.fase === 'voando') {
      desenhos.push({ chave: 'luz-no-chao', tipo: 'luzNoChao', x: carro.x, y: yChao, z: carro.z });
    }
    if (missao.fase === 'segurar') {
      const m = moitaCerta(missao);
      desenhos.push({ chave: 'guaxinim-achado', tipo: 'guaxinimAchado', x: m.x, y: alturaDoChaoEm(m.x, m.z, mapa, 0.3), z: m.z });
      if (missao.policia > 0) {
        const t = missao.policia;
        const p = m.policia;
        desenhos.push({
          chave: 'carro-da-policia',
          tipo: 'carroDaPolicia',
          x: p.x0 + (p.x1 - p.x0) * t,
          z: p.z0 + (p.z1 - p.z0) * t,
          rumo: Math.atan2(-(p.x1 - p.x0), -(p.z1 - p.z0)),
          sirene: true,
        });
      }
    }
    return { holofote: perto && carro.fase === 'voando' ? altura : 0, desenhos };
  },
});
