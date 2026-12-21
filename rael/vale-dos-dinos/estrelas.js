// estrelas.js — coleta, ímã, queda (rugido) e resumo das estrelas por região (PURO: sem three e sem DOM).

import { CAPITULOS_PRONTOS, DINO_POR_COMO, estrelasDisponiveis } from './dados.js';
import * as V from './vale.js';

export const RAIO_IMA = 2.4;
export const RAIO_AVISO = 2.6;
export const RAIO_RUGIDO_ESTRELA = 7.0;
export const DURACAO_VOO_ESTRELA = 0.24;

const GRAVIDADE = 18;
const ALTURA_POUSADA = 1.3;

export function criarEstadoEstrelas(salvo = {}, { capitulos = CAPITULOS_PRONTOS } = {}) {
  const pegas = new Set(Array.isArray(salvo.estrelas) ? salvo.estrelas : []);
  const regioesCompletas = new Set();
  const disponiveis = estrelasDisponiveis(capitulos);

  for (const r of V.REGIOES) {
    const daRegiao = disponiveis.filter(e => e.regiao === r.id);
    if (daRegiao.length > 0 && daRegiao.every(e => pegas.has(e.id))) {
      regioesCompletas.add(r.id);
    }
  }

  return {
    pegas,
    caidas: new Set(),
    caindo: [],  // { id, x, y, z, vy, alvoY, quicou }
    voando: [],  // { id, deX, deY, deZ, idade, duracao }
    regioesCompletas,
    ultimaPegaId: null,
  };
}

export function podePegarEstrela(estrela, { caida = false, voando = false } = {}) {
  if (!estrela) return false;
  if (estrela.como === 'chao') return true;
  if (estrela.como === 'rugido') return caida;
  if (estrela.como === 'voo') return voando;
  return false;
}

export function derrubarEstrelasComRugido(estado, { x, z, capitulos = CAPITULOS_PRONTOS } = {}) {
  const derrubadas = [];
  const disponiveis = estrelasDisponiveis(capitulos);

  for (const e of disponiveis) {
    if (e.como !== 'rugido') continue;
    if (estado.pegas.has(e.id) || estado.caidas.has(e.id)) continue;
    if (estado.caindo.some(c => c.id === e.id)) continue;
    if (Math.hypot(e.x - x, e.z - z) > RAIO_RUGIDO_ESTRELA) continue;

    const yInicio = V.alturaDaEstrela(e);
    const alvoY = Math.max(V.NIVEL_DA_AGUA, V.alturaDoChao(e.x, e.z)) + ALTURA_POUSADA;
    estado.caindo.push({ id: e.id, x: e.x, y: yInicio, z: e.z, vy: 2.2, alvoY, quicou: false });
    derrubadas.push(e);
  }
  return derrubadas;
}

export function passoEstrelas(
  estado,
  {
    x,
    y = 0,
    z,
    especie = 'rex',
    nascidos = ['rex'],
    capitulos = CAPITULOS_PRONTOS,
    voando: dinoVoando = false,
  } = {},
  dt = 0,
) {
  const coletadas = [];
  const pousaram = [];
  let completouRegiao = null;
  let avisoDino = null;

  // Avança estrelas caindo da árvore (rugido) com 1 quique macio.
  for (let i = estado.caindo.length - 1; i >= 0; i -= 1) {
    const c = estado.caindo[i];
    c.vy -= GRAVIDADE * dt;
    c.y += c.vy * dt;
    if (c.y <= c.alvoY) {
      c.y = c.alvoY;
      if (!c.quicou) {
        c.quicou = true;
        c.vy = 4.6;
      } else {
        estado.caindo.splice(i, 1);
        estado.caidas.add(c.id);
        pousaram.push(c.id);
      }
    }
  }

  // Avança voo de ímã até o dino.
  for (let i = estado.voando.length - 1; i >= 0; i -= 1) {
    const v = estado.voando[i];
    v.idade += dt;
    if (v.idade >= v.duracao) estado.voando.splice(i, 1);
  }

  const disponiveis = estrelasDisponiveis(capitulos);
  for (const e of disponiveis) {
    if (estado.pegas.has(e.id)) continue;
    const caida = estado.caidas.has(e.id);
    const caindoItem = estado.caindo.find(c => c.id === e.id);
    const distXZ = Math.hypot(e.x - x, e.z - z);
    const alcancavel = podePegarEstrela(e, { especie, caida, voando: dinoVoando });

    if (alcancavel && !caindoItem && distXZ <= RAIO_IMA) {
      estado.pegas.add(e.id);
      estado.ultimaPegaId = e.id;
      const yOrigem = caida
        ? Math.max(V.NIVEL_DA_AGUA, V.alturaDoChao(e.x, e.z)) + ALTURA_POUSADA
        : V.alturaDaEstrela(e);
      estado.voando.push({
        id: e.id,
        deX: e.x,
        deY: yOrigem,
        deZ: e.z,
        idade: 0,
        duracao: DURACAO_VOO_ESTRELA,
      });
      coletadas.push(e);

      const resumo = resumoRegiao(estado, e.regiao, { capitulos });
      if (resumo.total > 0 && resumo.pegas === resumo.total && !estado.regioesCompletas.has(e.regiao)) {
        estado.regioesCompletas.add(e.regiao);
        completouRegiao = e.regiao;
      }
    } else if (!alcancavel && !caindoItem && distXZ <= RAIO_AVISO && !avisoDino) {
      const especieNecessaria = DINO_POR_COMO[e.como];
      if (especieNecessaria && especieNecessaria !== especie) {
        avisoDino = {
          estrelaId: e.id,
          especieNecessaria,
          nascido: nascidos.includes(especieNecessaria),
        };
      }
    }
  }

  return { coletadas, pousaram, completouRegiao, avisoDino, y };
}

export function resumoRegiao(estado, regiaoId, { capitulos = CAPITULOS_PRONTOS } = {}) {
  const disponiveis = estrelasDisponiveis(capitulos).filter(e => e.regiao === regiaoId);
  let pegas = 0;
  for (const e of disponiveis) {
    if (estado.pegas.has(e.id)) pegas += 1;
  }
  return {
    regiaoId,
    total: disponiveis.length,
    pegas,
    ids: disponiveis.map(e => e.id),
  };
}
