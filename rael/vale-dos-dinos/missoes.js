// missoes.js — motor puro de missões orientado a dados do Vale dos Dinos (PURO: sem three e sem DOM).
// Suporta `tipo: 'levar'` (1, 2, 9, 11) e `tipo: 'juntar'` (3, 5). Item na mão nunca é salvo.

import { MISSAO_POR_ID, MISSOES } from './dados.js';
import * as V from './vale.js';

export const RAIO_INICIAR_AMIGO = 8.0;
export const RAIO_PEGAR_ITEM = 2.4;
export const RAIO_PEGAR_FILHOTE = 2.6;
export const RAIO_RUGIDO_FRUTA = 7.0;
export const RAIO_ACHAR_ESCONDE = 3.0;
export const RAIO_RISADINHA_ESCONDE = 12.0;
/** A fruta leva este tempo para cair e quicar; só depois dá para pegar, senão ela pula do ar para a cabeça. */
export const TEMPO_QUEDA_FRUTA = 0.55;

const CHOCAR_POR_TOTAL = Object.freeze([
  Object.freeze({ meta: 3, especie: 'tri' }),
  Object.freeze({ meta: 6, especie: 'braq' }),
  Object.freeze({ meta: 9, especie: 'ptero' }),
]);

const ESCONDERIJO_POR_ID = Object.freeze(Object.fromEntries(V.PEDRAS_ESCONDERIJO.map(p => [p.id, p])));

export function posicaoDoFilhoteEscondido(id) {
  const esc = ESCONDERIJO_POR_ID[id];
  if (esc) return { x: esc.filhoteX, z: esc.filhoteZ };
  return V.PONTO_POR_ID[id] ?? null;
}

export function destinoDaMissao(def) {
  if (!def?.destino) return null;
  if (def.destino.ponto) {
    const p = V.PONTO_POR_ID[def.destino.ponto];
    return p ? { x: p.x, z: p.z, raio: def.destino.raio ?? 5 } : null;
  }
  return { x: def.destino.x, z: def.destino.z, raio: def.destino.raio ?? 5 };
}

export function criarEstadoMissoes(salvo = {}) {
  const concluidas = {};
  if (salvo.missoes && typeof salvo.missoes === 'object') {
    for (const [id, v] of Object.entries(salvo.missoes)) {
      if (v && typeof v === 'object') {
        concluidas[id] = { feita: Boolean(v.feita), vezes: Math.max(0, Math.floor(Number(v.vezes) || 0)) };
      }
    }
  }

  // O que já foi entregue fica guardado em todas as missões, não só na do alto da tela.
  const parciais = {};
  const guardar = (id, itensSalvos) => {
    const def = MISSAO_POR_ID[id];
    if (!def || concluidas[id]?.feita) return null;
    const itens = def.itens.map((_, i) => Boolean(itensSalvos?.[i]));
    if (itens.every(Boolean)) return null;
    parciais[id] = itens;
    return itens;
  };
  for (const [id, itens] of Object.entries(salvo.parciais ?? {})) guardar(id, itens);
  const itensAtuais = salvo.atual ? guardar(salvo.atual.id, salvo.atual.itens) : null;
  const atual = itensAtuais ? { id: salvo.atual.id, itens: itensAtuais } : null;

  return {
    atual,         // { id, itens: boolean[] } | null
    parciais,      // { [id]: boolean[] }
    concluidas,    // { [id]: { feita, vezes } }
    carregando: null, // { missaoId, indice } | null
    derrubados: {},   // { [missaoId]: { [indice]: { x, z, falta } } }  falta = segundos até chegar ao chão
    seguindo: [],     // índices de filhotes seguindo na missão `juntar` ativa
    emFilaId: null,   // id da missão `juntar` cujos filhotes estão na fila
  };
}

function garantirItens(estado, def) {
  if (!estado.parciais[def.id]) {
    estado.parciais[def.id] = def.itens.map(() => false);
  }
  return estado.parciais[def.id];
}

function ativarMissao(estado, def, eventos) {
  if (estado.atual?.id === def.id) return;
  const itens = garantirItens(estado, def);
  estado.atual = { id: def.id, itens };
  eventos.iniciou = def.id;
}

export function totalMissoesFeitas(estado) {
  return Object.values(estado?.concluidas ?? {}).filter(m => m?.feita).length;
}

export function derrubarItensComRugido(estado, { x, z } = {}) {
  const derrubados = [];
  for (const def of MISSOES) {
    if (!def.ativa || !def.requerRugido) continue;
    if (estado.concluidas[def.id]?.feita) continue;
    const itens = garantirItens(estado, def);
    if (!estado.derrubados[def.id]) estado.derrubados[def.id] = {};
    for (let i = 0; i < def.itens.length; i += 1) {
      if (itens[i]) continue;
      if (estado.derrubados[def.id][i]) continue;
      if (estado.carregando?.missaoId === def.id && estado.carregando.indice === i) continue;
      const arvore = V.PONTO_POR_ID[def.itens[i]];
      if (!arvore) continue;
      if (Math.hypot(arvore.x - x, arvore.z - z) > RAIO_RUGIDO_FRUTA) continue;
      const ang = Math.atan2(z - arvore.z, x - arvore.x);
      const fx = arvore.x + Math.cos(ang) * 1.9;
      const fz = arvore.z + Math.sin(ang) * 1.9;
      estado.derrubados[def.id][i] = { x: fx, z: fz, falta: TEMPO_QUEDA_FRUTA };
      derrubados.push({ missaoId: def.id, indice: i, de: { x: arvore.x, z: arvore.z }, para: { x: fx, z: fz } });
    }
  }
  return derrubados;
}

function concluirMissao(estado, def, nascidos, eventos) {
  const prev = estado.concluidas[def.id]?.vezes ?? 0;
  estado.concluidas[def.id] = { feita: true, vezes: prev + 1 };
  delete estado.parciais[def.id];
  delete estado.derrubados[def.id];
  if (estado.atual?.id === def.id) estado.atual = null;
  if (estado.carregando?.missaoId === def.id) estado.carregando = null;
  if (estado.emFilaId === def.id) {
    estado.emFilaId = null;
    estado.seguindo = [];
  }
  const totalFeitas = totalMissoesFeitas(estado);
  let chocar = null;
  if (prev === 0) {
    for (const regra of CHOCAR_POR_TOTAL) {
      if (totalFeitas >= regra.meta && !nascidos.includes(regra.especie)) {
        chocar = regra.especie;
        break;
      }
    }
  }
  eventos.concluiu = { id: def.id, totalFeitas, chocar };
}

export function quebrarItemDaMissao(estado, { missaoId, indice, nascidos = ['rex'] } = {}) {
  const eventos = { iniciou: null, pegou: null, entregou: [], concluiu: null };
  const def = MISSAO_POR_ID[missaoId];
  if (!def || !def.ativa || def.tipo !== 'quebrar') return eventos;
  if (estado.concluidas[def.id]?.feita) return eventos;
  if (indice < 0 || indice >= def.itens.length) return eventos;

  ativarMissao(estado, def, eventos);
  const itens = garantirItens(estado, def);
  if (itens[indice]) return eventos;

  const p = V.PONTO_POR_ID[def.itens[indice]];
  itens[indice] = true;
  eventos.entregou.push({
    missaoId: def.id,
    indice,
    de: p ? { x: p.x, z: p.z } : { x: 0, z: 0 },
    para: p ? { x: p.x, z: p.z } : { x: 0, z: 0 },
  });
  if (itens.every(Boolean)) {
    concluirMissao(estado, def, nascidos, eventos);
  }
  return eventos;
}

export function alvoDaMissao(def, estadoMissoes, { x = 0, z = 0 } = {}) {
  if (!def) return null;
  const itens = estadoMissoes?.atual?.id === def.id
    ? estadoMissoes.atual.itens
    : (estadoMissoes?.parciais?.[def.id] ?? def.itens.map(() => false));
  const dest = destinoDaMissao(def);
  const carregando = estadoMissoes?.carregando?.missaoId === def.id;
  const temSeguindo = def.tipo === 'juntar' && (estadoMissoes?.seguindo?.length ?? 0) > 0;
  if ((carregando || temSeguindo) && dest) {
    return { x: dest.x, z: dest.z, chave: `m:${def.id}:entrega` };
  }

  let melhor = null;
  let melhorDist = Infinity;
  for (let i = 0; i < def.itens.length; i += 1) {
    if (itens[i]) continue;
    if (def.tipo === 'juntar' && estadoMissoes?.seguindo?.includes(i)) continue;
    const p = def.tipo === 'achar'
      ? posicaoDoFilhoteEscondido(def.itens[i])
      : V.PONTO_POR_ID[def.itens[i]];
    if (!p) continue;
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < melhorDist) {
      melhorDist = d;
      melhor = { x: p.x, z: p.z, chave: `m:${def.id}:item:${i}` };
    }
  }
  return melhor;
}

export function criarEstadoRisadinhaEsconde() {
  return { timer: 0, ultimoIndice: -1 };
}

export function passoRisadinhaEsconde(estadoMissoes, estadoRiso, { x = 0, z = 0, dt = 0 } = {}) {
  const def = MISSAO_POR_ID.m5;
  if (!def || !def.ativa || estadoMissoes?.concluidas?.m5?.feita) {
    estadoRiso.timer = 0;
    estadoRiso.ultimoIndice = -1;
    return { riu: false, indice: -1 };
  }
  const itens = estadoMissoes?.atual?.id === 'm5'
    ? estadoMissoes.atual.itens
    : (estadoMissoes?.parciais?.m5 ?? def.itens.map(() => false));
  let maisPerto = -1;
  let menorDist = Infinity;
  for (let i = 0; i < def.itens.length; i += 1) {
    if (itens[i]) continue;
    const p = posicaoDoFilhoteEscondido(def.itens[i]);
    if (!p) continue;
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < menorDist) {
      menorDist = d;
      maisPerto = i;
    }
  }
  if (maisPerto === -1 || menorDist > RAIO_RISADINHA_ESCONDE) {
    estadoRiso.timer = 0;
    estadoRiso.ultimoIndice = -1;
    return { riu: false, indice: -1 };
  }
  if (estadoRiso.ultimoIndice !== maisPerto) {
    estadoRiso.ultimoIndice = maisPerto;
    estadoRiso.timer = 0.5;
  }
  estadoRiso.timer -= Math.max(0, dt);
  if (estadoRiso.timer <= 0) {
    estadoRiso.timer = 3.8;
    return { riu: true, indice: maisPerto };
  }
  return { riu: false, indice: maisPerto };
}

export function passoMissoes(
  estado,
  { x, z, nascidos = ['rex'], dt = 1 } = {},
) {
  const eventos = {
    iniciou: null,
    pegou: null,       // { missaoId, indice }
    entregou: [],      // [{ missaoId, indice, de, para }]
    concluiu: null,    // { id, totalFeitas, chocar }
  };

  for (const caidos of Object.values(estado.derrubados)) {
    for (const item of Object.values(caidos)) item.falta = Math.max(0, item.falta - dt);
  }

  for (const def of MISSOES) {
    if (!def.ativa) continue;
    if (estado.concluidas[def.id]?.feita) continue;

    const amigo = def.amigo ? V.PONTO_POR_ID[def.amigo] : null;
    if (amigo && Math.hypot(amigo.x - x, amigo.z - z) <= RAIO_INICIAR_AMIGO) {
      if (!estado.carregando && estado.seguindo.length === 0) {
        ativarMissao(estado, def, eventos);
      }
    }

    const itens = estado.atual?.id === def.id ? estado.atual.itens : garantirItens(estado, def);
    const dest = destinoDaMissao(def);

    if (def.tipo === 'quebrar') {
      if (!estado.carregando && estado.seguindo.length === 0) {
        for (let i = 0; i < def.itens.length; i += 1) {
          if (itens[i]) continue;
          const p = V.PONTO_POR_ID[def.itens[i]];
          if (p && Math.hypot(p.x - x, p.z - z) <= RAIO_INICIAR_AMIGO) {
            ativarMissao(estado, def, eventos);
            break;
          }
        }
      }
    } else if (def.tipo === 'achar') {
      for (let i = 0; i < def.itens.length; i += 1) {
        if (itens[i]) continue;
        const pos = posicaoDoFilhoteEscondido(def.itens[i]);
        if (!pos) continue;
        if (Math.hypot(pos.x - x, pos.z - z) <= RAIO_ACHAR_ESCONDE) {
          ativarMissao(estado, def, eventos);
          itens[i] = true;
          eventos.entregou.push({
            missaoId: def.id,
            indice: i,
            de: { x: pos.x, z: pos.z },
            para: dest ? { x: dest.x, z: dest.z } : { x: pos.x, z: pos.z },
          });
          if (itens.every(Boolean)) {
            concluirMissao(estado, def, nascidos, eventos);
          }
          break;
        }
      }
    } else if (def.tipo === 'levar') {
      // Pegar item se não estiver carregando nada.
      if (!estado.carregando) {
        for (let i = 0; i < def.itens.length; i += 1) {
          if (itens[i]) continue;
          let pos = null;
          if (def.requerRugido) {
            pos = estado.derrubados[def.id]?.[i] ?? null;
          } else {
            pos = V.PONTO_POR_ID[def.itens[i]] ?? null;
          }
          if (!pos || pos.falta > 0) continue;
          if (Math.hypot(pos.x - x, pos.z - z) <= RAIO_PEGAR_ITEM) {
            ativarMissao(estado, def, eventos);
            estado.carregando = { missaoId: def.id, indice: i };
            eventos.pegou = { missaoId: def.id, indice: i };
            break;
          }
        }
      }

      // Entregar item carregado no destino fixo.
      if (estado.carregando?.missaoId === def.id && dest) {
        if (Math.hypot(dest.x - x, dest.z - z) <= dest.raio) {
          const { indice } = estado.carregando;
          estado.carregando = null;
          itens[indice] = true;
          if (estado.derrubados[def.id]) delete estado.derrubados[def.id][indice];
          eventos.entregou.push({ missaoId: def.id, indice, de: { x, z }, para: { x: dest.x, z: dest.z } });
          if (itens.every(Boolean)) {
            concluirMissao(estado, def, nascidos, eventos);
          }
        }
      }
    } else if (def.tipo === 'juntar') {
      // Encostar em filhote livre coloca ele na fila.
      for (let i = 0; i < def.itens.length; i += 1) {
        if (itens[i]) continue;
        if (estado.emFilaId === def.id && estado.seguindo.includes(i)) continue;
        const pos = V.PONTO_POR_ID[def.itens[i]];
        if (!pos) continue;
        if (Math.hypot(pos.x - x, pos.z - z) <= RAIO_PEGAR_FILHOTE) {
          ativarMissao(estado, def, eventos);
          estado.emFilaId = def.id;
          estado.seguindo.push(i);
          eventos.pegou = { missaoId: def.id, indice: i };
          break; // um por passo: o evento leva um filhote só
        }
      }

      // Entregar todos os filhotes da fila no destino fixo (mesmo durante o sustinho da mamãe).
      if (estado.emFilaId === def.id && estado.seguindo.length > 0 && dest) {
        if (Math.hypot(dest.x - x, dest.z - z) <= dest.raio) {
          const entreguesAgora = [...estado.seguindo];
          estado.seguindo = [];
          estado.emFilaId = null;
          for (const indice of entreguesAgora) {
            itens[indice] = true;
            eventos.entregou.push({ missaoId: def.id, indice, de: { x, z }, para: { x: dest.x, z: dest.z } });
          }
          if (itens.every(Boolean)) {
            concluirMissao(estado, def, nascidos, eventos);
          }
        }
      }
    }
  }

  return eventos;
}

export function sincronizarSalvoMissoes(estado, salvo) {
  salvo.missoes = {};
  for (const [id, v] of Object.entries(estado.concluidas)) {
    salvo.missoes[id] = { feita: Boolean(v.feita), vezes: Math.max(0, Math.floor(Number(v.vezes) || 0)) };
  }
  salvo.parciais = {};
  for (const [id, itens] of Object.entries(estado.parciais)) {
    if (itens.some(Boolean)) salvo.parciais[id] = [...itens];
  }
  salvo.atual = estado.atual ? { id: estado.atual.id, itens: [...estado.atual.itens] } : null;
}
