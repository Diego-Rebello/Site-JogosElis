/**
 * bairros-conteudo.js — o que fica em cada bairro novo da Cidade Grande (P20, Fase C):
 * casas 6–10, marcos, casas dos veículos e as áreas ao sul do rio.
 *
 * Tudo com coordenadas fixas e congeladas, como `LOTES_DA_CIDADE`. Módulo puro.
 */

/** Casas 6–10 da Vila das Flores (C2). */
export const CASAS_NUMERADAS_DA_VILA = Object.freeze([]);

/** Conteúdo próprio por chave de quadra: `(quadra, alvos, area) => { construcoes, arvores, postes }`. */
export const CONTEUDO_DAS_QUADRAS = Object.freeze({});

/** Lagos (água sólida): a Praia do Lago. */
export const LAGOS_DA_CIDADE_GRANDE = Object.freeze([
  Object.freeze({ id: 'lago-da-praia', x0: 50, x1: 152, z0: 44, z1: 90 }),
]);

/** Áreas fora da grade de quadras (ao sul do rio). */
export const EXTRAS_DA_CIDADE_GRANDE = Object.freeze([]);
