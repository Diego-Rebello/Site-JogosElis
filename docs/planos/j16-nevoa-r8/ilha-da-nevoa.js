// ilha-da-nevoa.js — a Ilha do Dragão-Névoa em números (PURO: sem three e sem DOM).
//
// Referência R8 do “Além da névoa”. O jogo copia este arquivo para Games/ilhas-dos-dragoes/ilha-da-nevoa.js
// (Etapa N5A) trocando só o import por `from './mundo.js'`.
//
// INVARIANTES:
// - Centro (2110, 20), raio 130, no quadrado O5.
// - Rumos dos 3 faróis até (2110, 20): Pegadas 90°, Jardim 135°, Buraco Azul 45°.
// - Praia oeste plana (x ≈ 2015..2045) para pousar longe (> 45 m da cabeça).
// - As 3 marcas de aproximação (45, 25 e 12 m da cabeça) ficam todas no seco, em inclinação suave.
// - O Dragão-Névoa tem ~82 m (rabo de ~40 m, decisão W5) e descansa no platô central/leste.

import { FUNDO_DO_MAR, limitar, passoSuave, ruidoFractal } from '../../../Games/ilhas-dos-dragoes/mundo.js';

export const ILHA_DA_NEVOA = Object.freeze({
  id: 'nevoa',
  nome: 'Ilha do Dragão-Névoa',
  bioma: 'nevoa',
  forma: 'nova',
  x: 2110,
  z: 20,
  raio: 130,
  altura: 28,
  semente: 9511,
});

/** Os 6 quadrados de mar livre onde o morro pode dormir depois do fim (1 em cada 3 dias). */
export const QUADRADOS_MORRO_MAR = Object.freeze(['J3', 'K2', 'K7', 'M5', 'O3', 'O6']);

/** Posição do corpo (82 m) e da cabeça voltada para oeste, além das 3 marcas a pé no chão. */
export const LUGARES_NEVOA = Object.freeze({
  praia: Object.freeze({ x: 2024, z: 20, raio: 12, altura: 3.0 }),
  dragao: Object.freeze({ x: 2124, z: 20, giro: Math.PI, altura: 6.0 }),
  cabeca: Object.freeze({ x: 2088, z: 20, raio: 8, altura: 6.0 }),
  marcas: Object.freeze([
    Object.freeze({ id: 'ramo', dist: 45, x: 2043, z: 20, nome: 'ramo do vale' }),
    Object.freeze({ id: 'flor', dist: 25, x: 2063, z: 20, nome: 'flor caída' }),
    Object.freeze({ id: 'concha', dist: 12, x: 2076, z: 20, nome: 'concha que brilha' }),
  ]),
  chegada14: Object.freeze([
    Object.freeze({ x: 2052, z: -12, giro: 1.1 }),
    Object.freeze({ x: 2048, z: 4, giro: 1.4 }),
    Object.freeze({ x: 2048, z: 36, giro: 1.7 }),
    Object.freeze({ x: 2054, z: 52, giro: 2.0 }),
    Object.freeze({ x: 2066, z: -20, giro: 0.9 }),
    Object.freeze({ x: 2068, z: 60, giro: 2.2 }),
    Object.freeze({ x: 2038, z: 18, giro: 1.57 }),
    Object.freeze({ x: 2046, z: -8, giro: 1.15 }),
    Object.freeze({ x: 2042, z: 8, giro: 1.45 }),
    Object.freeze({ x: 2042, z: 32, giro: 1.68 }),
    Object.freeze({ x: 2048, z: 48, giro: 1.95 }),
    Object.freeze({ x: 2060, z: -16, giro: 0.95 }),
    Object.freeze({ x: 2062, z: 54, giro: 2.15 }),
    Object.freeze({ x: 2032, z: 22, giro: 1.55 }),
  ]),
});

/**
 * Círculos locais de colisão cobrindo corpo, patas e rabo (~40 m) do Dragão-Névoa.
 * Em espaço local do modelo: cabeça em `+z` (+36), cauda em `-z` (-46).
 */
export const COLISOES_DRAGAO_NEVOA = Object.freeze([
  Object.freeze({ dx: 0, dz: 26, raio: 10.5, altura: 14 }), // cabeça / pescoço
  Object.freeze({ dx: 0, dz: 10, raio: 16.5, altura: 22 }), // peito
  Object.freeze({ dx: 0, dz: -8, raio: 17.0, altura: 23 }), // barriga / dorso
  Object.freeze({ dx: 0, dz: -26, raio: 12.0, altura: 14 }), // base do rabo
  Object.freeze({ dx: 11, dz: 8, raio: 8.5, altura: 10 }), // pata direita
  Object.freeze({ dx: -11, dz: 8, raio: 8.5, altura: 10 }), // pata esquerda
  Object.freeze({ dx: 8, dz: -38, raio: 8.0, altura: 8 }), // meio do rabo
  Object.freeze({ dx: 16, dz: -46, raio: 6.5, altura: 6 }), // ponta do rabo
]);

/** Relevo da Ilha do Dragão-Névoa: praia plana a oeste e platô suave no centro/leste. */
export function alturaDaIlhaDaNevoa(x, z) {
  const I = ILHA_DA_NEVOA;
  const dx = x - I.x;
  const dz = z - I.z;
  const dist = Math.hypot(dx, dz);
  const w = ruidoFractal(x / 62, z / 62, 3, I.semente) * 14;
  const r = dist + w;
  if (r > I.raio + 46) return FUNDO_DO_MAR;

  // Borda da ilha saindo suave do mar
  const costa = 1 - passoSuave(I.raio * 0.56, I.raio + 16, r);
  let h = FUNDO_DO_MAR + (6.2 - FUNDO_DO_MAR) * Math.pow(limitar(costa, 0, 1), 0.72);

  // Micro-variação suave no interior
  const interior = 1 - passoSuave(I.raio * 0.45, I.raio * 0.92, r);
  h += interior * (ruidoFractal(x / 40, z / 40, 2, I.semente + 17) * 1.4);

  // Leve colina rochosa atrás do dragão (leste/nordeste), para emoldurar o morro
  const dCol = Math.hypot(x - (I.x + 64), z - (I.z - 22));
  h += Math.max(0, 1 - dCol / 52) ** 2 * 14;

  // Praia oeste plana (pouso seguro e corredor das 3 marcas a pé)
  const fxPraia = 1 - passoSuave(16, 42, Math.abs(z - I.z));
  const dCorredor = passoSuave(1998, 2022, x) * (1 - passoSuave(2086, 2106, x));
  const tPlano = limitar(fxPraia * dCorredor, 0, 1);
  const hPlano = 3.0 + (x - 2024) * 0.045;
  h = h * (1 - tPlano) + hPlano * tPlano;

  // Platô central para o corpo do Dragão-Névoa de 82 m nunca atravessar o chão
  const dPlato = Math.hypot(x - LUGARES_NEVOA.dragao.x, z - LUGARES_NEVOA.dragao.z);
  const tPlato = 1 - passoSuave(28, 52, dPlato);
  h = h * (1 - tPlato) + 6.0 * tPlato;

  return Math.max(FUNDO_DO_MAR, h);
}

/** Cores da ilha: areia clara, musgo verde-azulado e pedra acinzentada. */
export function corDaIlhaDaNevoa(x, y, _z, inclinacao = 0, n = 0) {
  if (y < 0.2) return 0x8d897a;
  if (y < 3.4 && x < 2060) return n > 0.15 ? 0xe7dec6 : 0xddd2b6;
  if (inclinacao > 0.45) return n > 0 ? 0x6e7b80 : 0x5f6b71;
  if (y > 11) return n > 0.1 ? 0x7c8f83 : 0x697c72;
  return n > 0.05 ? 0x5a8c72 : 0x4b7862;
}

/** Descritor de ilha extra compatível com `mundo.js`. */
export function ilhaDaNevoa() {
  return {
    ...ILHA_DA_NEVOA,
    alturaEm: alturaDaIlhaDaNevoa,
    corEm: corDaIlhaDaNevoa,
  };
}
