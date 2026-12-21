// dados.js — constantes e tabelas do Vale dos Dinos (PURO: sem three e sem DOM).

import * as V from './vale.js';

export const CAPITULOS_PRONTOS = 5;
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
export const FIGURA_OSSO = '/figuras/dinos/osso.svg';
export const FIGURA_ESQUELETO = '/figuras/dinos/esqueleto.svg';
export const FIGURA_ARGOLA = '/figuras/dinos/argola.svg';
export const FIGURA_BRASA = '/figuras/dinos/brasa.svg';
export const FIGURA_VULCAO = '/figuras/dinos/vulcao-dormindo.svg';
export const FIGURA_VOAR = '/figuras/dinos/voar.svg';
export const FIGURA_POUSAR = '/figuras/dinos/pousar.svg';
export const FIGURA_FESTA = '/figuras/dinos/festa.svg';
export const FIGURA_FOGOS = '/figuras/dinos/fogos.svg';
export const FIGURA_DANCA = '/figuras/dinos/danca.svg';
export const FIGURA_FRUTO = '/figuras/dragoes/fruto.svg';
export const FIGURA_GOTA = '/figuras/dragoes/gota.svg';
export const FIGURA_ESTRELA = '/figuras/dragoes/estrela.svg';
export const FIGURA_SOM = '/figuras/dragoes/som.svg';
export const FIGURA_PEGADA_GARRA = '/figuras/dragoes/pegada-garra.svg';
export const FIGURA_PEGADA_GORDA = '/figuras/dragoes/pegada-gorda.svg';
export const FIGURA_PEGADA_REDONDA = '/figuras/dragoes/pegada-redonda.svg';

export const PEGADAS_M6 = Object.freeze({
  garra: Object.freeze({ id: 'garra', figura: FIGURA_PEGADA_GARRA }),
  gorda: Object.freeze({ id: 'gorda', figura: FIGURA_PEGADA_GORDA }),
  redonda: Object.freeze({ id: 'redonda', figura: FIGURA_PEGADA_REDONDA }),
});

/** Estrelas já disponíveis até o capítulo informado. */
export function estrelasDisponiveis(capitulos = CAPITULOS_PRONTOS) {
  return V.ESTRELAS.filter(e => (CAPITULO_POR_COMO[e.como] ?? 99) <= capitulos);
}

/**
 * Missões das fases prontas (seção 5 do plano). Missão é dado, não `if`.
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
  Object.freeze({
    id: 'm6',
    capitulo: 2,
    ativa: true,
    dino: null,
    tipo: 'rastrear',
    repetivel: true,
    amigo: 'm6-amigo',
    amigoEspecie: 'rex',
    amigoBebe: false,
    destino: null,
    itens: Object.freeze(['m6-fim-certo']),
    fins: Object.freeze(['m6-fim-certo', 'm6-fim-2', 'm6-fim-3']),
    figura: FIGURA_PEGADA_GARRA,
  }),
  Object.freeze({
    id: 'm7',
    capitulo: 3,
    ativa: true,
    dino: 'braq',
    tipo: 'banho',
    amigo: 'm7-praia',
    amigoEspecie: 'braq',
    amigoBebe: false,
    destino: null,
    itens: Object.freeze(['m7-filhote-1', 'm7-filhote-2', 'm7-filhote-3']),
    figura: FIGURA_GOTA,
  }),
  Object.freeze({
    id: 'm8',
    capitulo: 3,
    ativa: true,
    dino: 'braq',
    tipo: 'escorregador',
    amigo: 'm8-mae',
    amigoEspecie: 'tri',
    amigoBebe: false,
    destino: Object.freeze({ ponto: 'm8-mae', raio: 5.5 }),
    itens: Object.freeze(['m8-pedra-1', 'm8-pedra-2', 'm8-pedra-3']),
    figura: FIGURA_FILHOTE,
  }),
  Object.freeze({
    id: 'm9',
    capitulo: 3,
    ativa: true,
    dino: null,
    tipo: 'levar',
    amigo: null,
    amigoEspecie: FIGURA_ESQUELETO, // aqui não há amigo, e o rosto do Pteranodonte contaria o segredo do ovo
    amigoBebe: false,
    destino: Object.freeze({ ponto: 'm9-esqueleto', raio: 6.5 }),
    itens: Object.freeze(['m9-osso-1', 'm9-osso-2', 'm9-osso-3', 'm9-osso-4', 'm9-osso-5']),
    figura: FIGURA_OSSO,
  }),
  Object.freeze({
    id: 'm10',
    capitulo: 4,
    ativa: true,
    dino: 'ptero',
    tipo: 'argolas',
    amigo: 'm10-poleiro',
    amigoEspecie: 'ptero',
    amigoBebe: true,
    destino: null,
    itens: Object.freeze(V.ARGOLAS.map((_, i) => `m10-argola-${i + 1}`)), // lugares em `V.ARGOLAS`, na ordem
    figura: FIGURA_ARGOLA,
  }),
  Object.freeze({
    id: 'm11',
    capitulo: 4,
    ativa: true,
    dino: 'ptero',
    soDino: true, // só ele leva: com outro dino, a pedra mostra o rosto dele (ou o ovo)
    tipo: 'levar',
    amigo: null,
    amigoEspecie: FIGURA_VULCAO,
    amigoBebe: false,
    destino: Object.freeze({ x: V.CRATERA.x, z: V.CRATERA.z, raio: 8 }),
    itens: Object.freeze(['m11-pedra-1', 'm11-pedra-2', 'm11-pedra-3']),
    figura: FIGURA_BRASA,
  }),
  Object.freeze({
    id: 'm12',
    capitulo: 5,
    ativa: true,
    dino: null,
    tipo: 'festa', // regras em `festa.js`; começa com as outras 11 feitas
    amigo: null,
    amigoEspecie: FIGURA_FESTA,
    amigoBebe: false,
    destino: Object.freeze({ x: V.NINHO.x, z: V.NINHO.z, raio: 5 }),
    itens: Object.freeze(['m12-danca-1', 'm12-danca-2', 'm12-danca-3', 'm12-danca-4', 'm12-danca-5']),
    figura: FIGURA_FOGOS,
  }),
]);

export const MISSAO_POR_ID = Object.freeze(Object.fromEntries(MISSOES.map(m => [m.id, m])));
