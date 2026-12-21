// dados.js — constantes e tabelas da Fase 1 do Vale dos Dinos (PURO: sem three e sem DOM).

import * as V from './vale.js';

export const CAPITULOS_PRONTOS = 2;
export const ORDEM_DINOS = Object.freeze(['rex', 'tri', 'braq', 'ptero']);
export const CAPITULO_POR_COMO = Object.freeze({
  chao: 1,
  rugido: 1,
  cabecada: 2,
  agua: 3,
  pescoco: 3,
  voo: 4,
});
export const DINO_POR_COMO = Object.freeze({
  chao: null,
  rugido: 'rex',
  cabecada: 'tri',
  agua: 'braq',
  pescoco: 'braq',
  voo: 'ptero',
});

export const FIGURA_OVO = '/figuras/dinos/ovo-pintado.svg';
export const FIGURA_PEDRA = '/figuras/dinos/pedra.svg';
export const FIGURA_FILHOTE = '/figuras/dinos/filhote.svg';
export const FIGURA_FRUTO = '/figuras/dragoes/fruto.svg';
export const FIGURA_ESTRELA = '/figuras/dragoes/estrela.svg';
export const FIGURA_SOM = '/figuras/dragoes/som.svg';

/** Estrelas já disponíveis até o capítulo informado. */
export function estrelasDisponiveis(capitulos = CAPITULOS_PRONTOS) {
  return V.ESTRELAS.filter(e => (CAPITULO_POR_COMO[e.como] ?? 99) <= capitulos);
}

/**
 * Missões da Fase 1 (seção 5 do plano). Missão é dado, não `if`.
 * As missões 2 e 3 entram ativas na Etapa 1E (flag `ativa`).
 */
export const MISSOES = Object.freeze([
  Object.freeze({
    id: 'm1',
    capitulo: 1,
    ativa: true,
    dino: null,
    tipo: 'levar',
    amigo: 'm1-mae',
    amigoEspecie: 'tri',
    amigoBebe: false,
    destino: Object.freeze({ x: V.NINHO.x, z: V.NINHO.z, raio: 5 }),
    itens: Object.freeze(['m1-ovo-1', 'm1-ovo-2', 'm1-ovo-3']),
    figura: FIGURA_OVO,
  }),
  Object.freeze({
    id: 'm2',
    capitulo: 1,
    ativa: true,
    dino: 'rex',
    tipo: 'levar',
    requerRugido: true,
    amigo: 'm2-filhote',
    amigoEspecie: 'braq',
    amigoBebe: true,
    destino: Object.freeze({ ponto: 'm2-filhote', raio: 5 }),
    itens: Object.freeze(['m2-arvore-1', 'm2-arvore-2', 'm2-arvore-3']),
    figura: FIGURA_FRUTO,
  }),
  Object.freeze({
    id: 'm3',
    capitulo: 1,
    ativa: true,
    dino: null,
    tipo: 'juntar',
    amigo: 'm3-mae',
    amigoEspecie: 'rex',
    amigoBebe: false,
    destino: Object.freeze({ ponto: 'm3-mae', raio: 5.5 }),
    itens: Object.freeze(['m3-filhote-1', 'm3-filhote-2', 'm3-filhote-3', 'm3-filhote-4']),
    figura: FIGURA_FILHOTE,
  }),
  Object.freeze({
    id: 'm4',
    capitulo: 2,
    ativa: true,
    dino: 'tri',
    tipo: 'quebrar',
    amigo: null,
    amigoEspecie: 'tri',
    amigoBebe: false,
    destino: null,
    itens: Object.freeze(['m4-pedra-1', 'm4-pedra-2', 'm4-pedra-3']),
    figura: FIGURA_PEDRA,
  }),
  Object.freeze({
    id: 'm5',
    capitulo: 2,
    ativa: true,
    dino: null,
    tipo: 'achar',
    amigo: 'm5-mae',
    amigoEspecie: 'tri',
    amigoBebe: false,
    destino: Object.freeze({ ponto: 'm5-mae', raio: 5.5 }),
    itens: Object.freeze(['m5-esconde-1', 'm5-esconde-2', 'm5-esconde-3']),
    figura: FIGURA_FILHOTE,
  }),
]);

export const MISSAO_POR_ID = Object.freeze(Object.fromEntries(MISSOES.map(m => [m.id, m])));
