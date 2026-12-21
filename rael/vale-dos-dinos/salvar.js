// salvar.js — leitura, validação e gravação do jogo salvo do Vale dos Dinos (PURO: sem three e sem DOM).
// Chave própria: `jogos-elis:vale-dos-dinos` (nunca entra em `jogos-elis:descobertas`).

import { CHAVE_SALVO } from './chaves.js';
import { ORDEM_DINOS } from './dados.js';
import { PROFUNDIDADE_LIMITE } from './andar.js';
import * as V from './vale.js';

const IDS_ESTRELAS = new Set(V.ESTRELAS.map(e => e.id));
const IDS_MISSOES = new Set(Array.from({ length: 12 }, (_, i) => `m${i + 1}`));
const IDS_DINOS = new Set(ORDEM_DINOS);

function storagePadrao() {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

export function criarSalvoPadrao() {
  return {
    versao: 1,
    dino: 'rex',
    nascidos: ['rex'],
    estrelas: [],
    missoes: {},
    parciais: {},
    atual: null,
    posicao: { x: V.LARGADA.x, z: V.LARGADA.z, rumo: V.LARGADA.rumo },
  };
}

function objetoPlano(valor) {
  return valor !== null && typeof valor === 'object' && !Array.isArray(valor);
}

/**
 * Aceita qualquer coisa (string JSON, null, primitivo, array, objeto corrompido)
 * e devolve sempre um estado salvo válido, sem lançar erro.
 */
export function normalizar(bruto) {
  const padrao = criarSalvoPadrao();
  let dados = bruto;
  if (typeof bruto === 'string') {
    try {
      dados = JSON.parse(bruto);
    } catch {
      return padrao;
    }
  }
  if (!objetoPlano(dados)) return padrao;

  const nascidosSet = new Set(['rex']);
  if (Array.isArray(dados.nascidos)) {
    for (const item of dados.nascidos) {
      if (typeof item === 'string' && IDS_DINOS.has(item)) nascidosSet.add(item);
    }
  }
  const nascidos = ORDEM_DINOS.filter(id => nascidosSet.has(id));
  const dino = typeof dados.dino === 'string' && nascidosSet.has(dados.dino) ? dados.dino : 'rex';

  const estrelas = [];
  const estrelasSet = new Set();
  if (Array.isArray(dados.estrelas)) {
    for (const id of dados.estrelas) {
      if (typeof id === 'string' && IDS_ESTRELAS.has(id) && !estrelasSet.has(id)) {
        estrelasSet.add(id);
        estrelas.push(id);
      }
    }
  }

  const missoes = {};
  if (objetoPlano(dados.missoes)) {
    for (const [id, entrada] of Object.entries(dados.missoes)) {
      if (!IDS_MISSOES.has(id) || !objetoPlano(entrada)) continue;
      const vezesNum = Number(entrada.vezes);
      const vezes = Number.isFinite(vezesNum) && vezesNum >= 0 ? Math.floor(vezesNum) : 0;
      const feita = Boolean(entrada.feita) || vezes > 0;
      if (feita || vezes > 0) {
        missoes[id] = { feita, vezes: Math.max(feita ? 1 : 0, vezes) };
      }
    }
  }

  const parciais = {};
  if (objetoPlano(dados.parciais)) {
    for (const [id, itens] of Object.entries(dados.parciais)) {
      if (IDS_MISSOES.has(id) && Array.isArray(itens)) parciais[id] = itens.slice(0, 12).map(Boolean);
    }
  }

  let atual = null;
  if (objetoPlano(dados.atual) && typeof dados.atual.id === 'string' && IDS_MISSOES.has(dados.atual.id)) {
    const itensBrutos = Array.isArray(dados.atual.itens) ? dados.atual.itens : [];
    const itens = itensBrutos.slice(0, 12).map(Boolean);
    atual = { id: dados.atual.id, itens };
  }

  let posicao = { ...padrao.posicao };
  if (objetoPlano(dados.posicao)) {
    const x = Number(dados.posicao.x);
    const z = Number(dados.posicao.z);
    const rumoBruto = Number(dados.posicao.rumo);
    const dentroDoVale = Number.isFinite(x) && Number.isFinite(z) && Math.hypot(x, z) <= V.RAIO_DO_VALE;
    const foraDaCratera = dentroDoVale && Math.hypot(x - V.CRATERA.x, z - V.CRATERA.z) >= V.CRATERA.segura;
    const aguaOk = foraDaCratera && (dino === 'braq' || V.alturaDoChao(x, z) >= PROFUNDIDADE_LIMITE);
    if (aguaOk) {
      const rumo = Number.isFinite(rumoBruto) ? ((rumoBruto % 360) + 360) % 360 : 0;
      posicao = {
        x: Math.round(x * 100) / 100,
        z: Math.round(z * 100) / 100,
        rumo: Math.round(rumo * 10) / 10,
      };
    }
  }

  return {
    versao: 1,
    dino,
    nascidos,
    estrelas,
    missoes,
    parciais,
    atual,
    posicao,
  };
}

export function carregarSalvo(armazenamento = storagePadrao()) {
  if (!armazenamento) return criarSalvoPadrao();
  try {
    const bruto = armazenamento.getItem(CHAVE_SALVO);
    if (!bruto) return criarSalvoPadrao();
    return normalizar(bruto);
  } catch {
    return criarSalvoPadrao();
  }
}

export function gravarSalvo(estado, armazenamento = storagePadrao()) {
  if (!armazenamento) return false;
  try {
    const limpo = normalizar(estado);
    armazenamento.setItem(CHAVE_SALVO, JSON.stringify(limpo));
    return true;
  } catch {
    return false;
  }
}
