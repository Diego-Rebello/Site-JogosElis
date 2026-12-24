// anatomia.mjs — o dragão e a cavaleira: ossos, músculos, asas. Medidas em metros; +z é a frente, +y é para cima, +x é a esquerda dele.
import { V, caixa, cone, curva, junta, lim, mix, ovo, passo, tira } from './esculpir.mjs';

// ---------------------------------------------------------------- espinha: [z, y, meia largura, para cima, para baixo]
const ESPINHA = [
  [-11.2, -0.34, 0.02, 0.02, 0.02], [-10.2, -0.33, 0.055, 0.055, 0.055], [-8.8, -0.3, 0.105, 0.11, 0.105], [-7.2, -0.25, 0.17, 0.175, 0.17], [-5.7, -0.17, 0.25, 0.255, 0.245], [-4.4, -0.07, 0.345, 0.35, 0.34],
  [-3.2, 0.02, 0.46, 0.45, 0.46], [-2.2, 0.07, 0.57, 0.53, 0.55], [-1.3, 0.1, 0.62, 0.56, 0.6], [-0.4, 0.13, 0.66, 0.58, 0.7], [0.4, 0.17, 0.78, 0.64, 0.88], [1.2, 0.24, 0.88, 0.68, 1.06], [1.9, 0.38, 0.76, 0.6, 0.94],
  [2.4, 0.58, 0.61, 0.52, 0.72], [2.9, 0.85, 0.51, 0.47, 0.57], [3.4, 1.14, 0.445, 0.44, 0.47], [3.85, 1.36, 0.405, 0.41, 0.42], [4.25, 1.48, 0.385, 0.39, 0.38], [4.65, 1.5, 0.36, 0.36, 0.34],
];
const NE = 220;
export const espinha = curva(ESPINHA, NE).map(([z, y, rx, ru, rd]) => ({ z, y, rx, ru, rd, s: 0, v: 0 }));
export const ESCAMAS_EM_VOLTA = 40;
for (let i = 0; i <= NE; i += 1) {
  const e = espinha[i], a = espinha[Math.max(0, i - 1)], b = espinha[Math.min(NE, i + 1)], l = Math.hypot(b.z - a.z, b.y - a.y);
  e.tz = (b.z - a.z) / l; e.ty = (b.y - a.y) / l;
  if (i) { const ds = Math.hypot(e.z - a.z, e.y - a.y); e.s = a.s + ds; e.v = a.v + ds * ESCAMAS_EM_VOLTA / (2 * Math.PI * Math.max(0.05, (e.rx + (e.ru + e.rd) / 2) / 2)); }
}
/** O ponto da espinha mais perto, e a distância à pele do tronco. */
export function naEspinha(x, y, z) {
  let melhor = 1e9, k = 0, t = 0;
  let ini = 0, fim = NE; while (fim - ini > 1) { const m = (ini + fim) >> 1; if (espinha[m].z < z) ini = m; else fim = m; } // só o trecho vizinho em z interessa
  for (let i = Math.max(0, ini - 26); i < Math.min(NE, ini + 27); i += 1) {
    const a = espinha[i], b = espinha[i + 1], bz = b.z - a.z, by = b.y - a.y, u = lim(((z - a.z) * bz + (y - a.y) * by) / (bz * bz + by * by)), d = (z - a.z - bz * u) ** 2 + (y - a.y - by * u) ** 2;
    if (d < melhor) { melhor = d; k = i; t = u; }
  }
  const a = espinha[k], b = espinha[k + 1], m = c => mix(a[c], b[c], t), v = (y - m('y')) * m('tz') - (z - m('z')) * m('ty'), fora = (z - m('z')) * m('tz') + (y - m('y')) * m('ty');
  const rx = m('rx'), ry = mix(m('rd'), m('ru'), passo(-0.25, 0.25, v / m('ru')));
  const k0 = Math.hypot(x / rx, v / ry), k1 = Math.hypot(x / (rx * rx), v / (ry * ry));
  let d = k1 < 1e-5 ? -Math.min(rx, ry) : k0 * (k0 - 1) / k1;
  if (k === 0 || k === NE - 1) d = Math.max(d, Math.hypot(Math.max(d, 0), fora));
  return { d, s: m('s'), v: m('v'), z: m('z'), ang: Math.atan2(x, v), r: (rx + ry) / 2 };
}

// ---------------------------------------------------------------- cabeça (eixos próprios: a frente aponta um pouco para baixo)
export const CABECA = [0, 1.5, 4.4], INCLINA = -0.2;
const ci = Math.cos(INCLINA), si = Math.sin(INCLINA), TC = 1.34, CURTA = 0.86;
export const naCabeca = (x, y, z) => { const b = y - CABECA[1], c = z - CABECA[2]; return [x / TC, (b * ci - c * si) / TC, (b * si + c * ci) / TC / CURTA]; };
export const daCabeca = ([x, y, z]) => { x *= TC; y *= TC; z *= TC * CURTA; return [x, CABECA[1] + y * ci + z * si, CABECA[2] - y * si + z * ci]; };
export const OLHO = [0.235, 0.135, 0.6], RAIO_OLHO = 0.108;
const boca = z => -0.105 + 0.03 * Math.sin((z - 0.5) * 5) + 0.09 * passo(0.62, 0.22, z);
function cabeca(X, Y, Z) {
  if (Math.hypot(X, Y - CABECA[1], Z - CABECA[2] - 0.8) > 2.2) return Math.hypot(X, Y - CABECA[1], Z - CABECA[2] - 0.8) - 1.5;
  const [x, y, z] = naCabeca(X, Y, Z);
  // crânio e focinho de cima
  let c = ovo(x, y, z, [0, 0.03, 0.2], [0.31, 0.27, 0.46]);
  c = junta(c, ovo(x, y, z, [0, 0.03, 0.7], [0.245, 0.205, 0.42]), 0.16);
  c = junta(c, ovo(x, y, z, [0, 0.0, 1.1], [0.185, 0.145, 0.34]), 0.13);
  c = junta(c, ovo(x, y, z, [0, 0.005, 1.36], [0.165, 0.108, 0.15]), 0.07);
  c = junta(c, cone(x, y, z, [0, 0.185, 0.6], [0, 0.1, 1.26], 0.055, 0.03), 0.06); // crista do focinho
  c = junta(c, ovo(x, y, z, [0.105, 0.075, 1.38], [0.068, 0.062, 0.1]), 0.045); // narina, por fora
  c = junta(c, cone(x, y, z, [0.15, 0.225, 0.34], [0.205, 0.268, 0.6], 0.07, 0.05), 0.09); // sobrancelha
  c = junta(c, cone(x, y, z, [0.205, 0.268, 0.6], [0.16, 0.18, 0.86], 0.05, 0.035), 0.08);
  c = junta(c, cone(x, y, z, [0.285, -0.015, 0.34], [0.165, 0.0, 1.02], 0.085, 0.032), 0.07); // osso da bochecha
  c = junta(c, cone(x, y, z, [0.15, -0.065, 0.55], [0.09, -0.075, 1.46], 0.055, 0.04), 0.05); // lábio de cima
  c = junta(c, ovo(x, y, z, [0.18, 0.2, 0.16], [0.125, 0.115, 0.14]), 0.05); c = junta(c, ovo(x, y, z, [0.25, 0.085, 0.07], [0.09, 0.085, 0.11]), 0.05); // de onde nascem os chifres
  c = tira(c, ovo(x, y, z, [0.3, 0.135, 0.62], [0.1, 0.085, 0.125]), 0.06); // órbita
  c = tira(c, ovo(x, y, z, [0.15, 0.09, 1.445], [0.042, 0.03, 0.058]), 0.022); // buraco da narina
  c = junta(c, tira(ovo(x, y, z, OLHO, [0.124, 0.124, 0.13]), ovo(x, y, z, [0.35, 0.132, 0.64], [0.13, 0.078, 0.098]), 0.02), 0.035); // pálpebras
  // queixo
  let q = ovo(x, y, z, [0.19, -0.13, 0.16], [0.155, 0.23, 0.31]);
  q = junta(q, cone(x, y, z, [0.185, -0.2, 0.3], [0.09, -0.18, 1.32], 0.1, 0.055), 0.08);
  q = junta(q, ovo(x, y, z, [0, -0.18, 0.85], [0.14, 0.08, 0.5]), 0.08);
  q = junta(q, ovo(x, y, z, [0, -0.175, 1.31], [0.12, 0.072, 0.11]), 0.06);
  let d = Math.min(c, q); d = junta(c, q, 0.045);
  // a linha da boca, que sobe no canto: ele está sorrindo de leve
  const corte = Math.max(Math.abs(y - boca(z)) - 0.008, 0.24 - z, -(d + 0.04));
  d = tira(d, corte, 0.018);
  return d * TC;
}
// ---------------------------------------------------------------- membros
export const PERNA = { quadril: [0.5, -0.02, -1.45], joelho: [0.92, -0.95, -0.72], tornozelo: [0.86, -1.3, -2.0], pe: [0.84, -1.95, -2.42] };
export const DEDOS_PE = [[-0.25, -0.46, 0.04], [0.0, -0.55, -0.03], [0.26, -0.46, 0.02], [0.02, -0.26, -0.4]].map(d => { const a = PERNA.pe, m = V.soma(a, d, 0.62), p = V.soma(V.soma(a, d), [0, -0.02, -0.12]); return [a, m, p]; });
function perna(x, y, z) {
  if (y > 0.7 || z < -3.6 || z > 0.6) return 0.6 + Math.max(0, y - 0.7, -3.6 - z, z - 0.6);
  let d = cone(x, y, z, PERNA.quadril, PERNA.joelho, 0.46, 0.25);
  d = junta(d, ovo(x, y, z, [0.7, -0.42, -1.22], [0.33, 0.58, 0.5]), 0.25);
  d = junta(d, ovo(x, y, z, [0.93, -1.0, -0.68], [0.15, 0.17, 0.17]), 0.1);
  let c = cone(x, y, z, PERNA.joelho, PERNA.tornozelo, 0.25, 0.155);
  c = junta(c, ovo(x, y, z, [0.9, -1.13, -1.2], [0.22, 0.26, 0.46]), 0.18);
  c = junta(c, cone(x, y, z, PERNA.tornozelo, PERNA.pe, 0.155, 0.165), 0.07);
  c = junta(c, cone(x, y, z, PERNA.tornozelo, [0.86, -1.24, -2.2], 0.08, 0.03), 0.06);
  for (const [a, b, e] of DEDOS_PE) c = junta(c, Math.min(cone(x, y, z, a, b, 0.125, 0.092), junta(cone(x, y, z, b, e, 0.088, 0.068), ovo(x, y, z, b, [0.105, 0.098, 0.104]), 0.03)), 0.06);
  return junta(d, c, 0.2);
}
export const BRACO = { ombro: [0.56, -0.3, 1.62], cotovelo: [0.92, -0.86, 0.98], pulso: [0.78, -1.02, 1.72], mao: [0.74, -1.14, 1.92] };
export const DEDOS_MAO = [[-0.18, -0.22, 0.17], [0.0, -0.28, 0.2], [0.18, -0.22, 0.16]].map(d => { const a = BRACO.mao, m = V.soma(a, d, 0.6), p = V.soma(V.soma(a, d), [0, -0.09, -0.06]); return [a, m, p]; });
function braco(x, y, z) {
  if (y > 0.5 || z < 0.1 || z > 3) return 0.6 + Math.max(0, y - 0.5, 0.1 - z, z - 3);
  let d = cone(x, y, z, BRACO.ombro, BRACO.cotovelo, 0.32, 0.17);
  d = junta(d, ovo(x, y, z, [0.72, -0.48, 1.4], [0.24, 0.34, 0.3]), 0.18);
  let c = cone(x, y, z, BRACO.cotovelo, BRACO.pulso, 0.165, 0.11);
  c = junta(c, ovo(x, y, z, [0.88, -0.89, 1.2], [0.155, 0.165, 0.27]), 0.1);
  c = junta(c, cone(x, y, z, BRACO.pulso, BRACO.mao, 0.11, 0.12), 0.06);
  for (const [a, b, e] of DEDOS_MAO) c = junta(c, Math.min(cone(x, y, z, a, b, 0.085, 0.066), cone(x, y, z, b, e, 0.066, 0.05)), 0.045);
  return junta(d, c, 0.08);
}
export const ASA = { ombro: [0.55, 0.6, 1.15], cotovelo: [2.15, 1.02, 0.2], pulso: [4.35, 1.4, 1.75] };
function asa(x, y, z) {
  if (y < -0.3 || y > 2.2 || z < -1 || z > 2.8) return 0.6 + Math.max(0, -0.3 - y, y - 2.2, -1 - z, z - 2.8);
  let d = cone(x, y, z, ASA.ombro, ASA.cotovelo, 0.32, 0.17);
  d = junta(d, ovo(x, y, z, [1.0, 0.76, 0.98], [0.62, 0.27, 0.36]), 0.24);
  d = junta(d, cone(x, y, z, [0.75, 0.6, 0.7], [1.9, 0.94, 0.28], 0.17, 0.1), 0.16);
  d = junta(d, ovo(x, y, z, [2.12, 1.0, 0.16], [0.15, 0.14, 0.16]), 0.16);
  let c = cone(x, y, z, ASA.cotovelo, ASA.pulso, 0.17, 0.115);
  c = junta(c, ovo(x, y, z, [2.72, 1.14, 0.6], [0.55, 0.17, 0.42]), 0.22);
  c = junta(c, ovo(x, y, z, ASA.pulso, [0.17, 0.145, 0.17]), 0.14);
  return junta(d, c, 0.16);
}
function musculos(x, y, z, d) {
  if (z < -3.4 || z > 3.2) return d;
  d = junta(d, ovo(x, y, z, [0.38, -0.22, 1.4], [0.5, 0.6, 0.7]), 0.3); // peito
  d = junta(d, ovo(x, y, z, [0.46, 0.42, 0.75], [0.36, 0.3, 0.85]), 0.3); // costas, atrás da asa
  d = junta(d, ovo(x, y, z, [0.42, 0.02, -1.5], [0.36, 0.42, 0.72]), 0.28); // anca
  const costela = Math.sin((z + y * 0.35) * 16) * passo(-0.75, -0.3, z) * passo(0.85, 0.5, z) * passo(0.62, 0.8, x) * passo(0.35, 0.05, Math.abs(y + 0.12));
  return d - costela * 0.012;
}
/** As partes separadas (para saber a que osso cada pedacinho pertence) e o corpo inteiro fundido. */
export function partes(X, y, z) {
  const x = Math.abs(X), e = naEspinha(x, y, z);
  return { e, tronco: musculos(x, y, z, e.d), cabeca: cabeca(x, y, z), perna: perna(x, y, z), braco: braco(x, y, z), asa: asa(x, y, z) };
}
export function corpo(X, y, z) {
  const p = partes(X, y, z);
  let d = junta(p.tronco, p.cabeca, 0.22);
  d = junta(d, p.perna, 0.3); d = junta(d, p.braco, 0.22); d = junta(d, p.asa, 0.24);
  return d;
}

// ---------------------------------------------------------------- dedos da asa
export const DEDOS_ASA = [
  [ASA.pulso, [6.5, 1.72, 2.0], [8.7, 1.62, 1.0], [10.5, 1.15, -1.0]],
  [ASA.pulso, [6.1, 1.68, 0.6], [7.7, 1.5, -1.5], [8.7, 1.02, -4.1]],
  [ASA.pulso, [5.4, 1.58, -0.2], [6.25, 1.38, -2.5], [6.35, 0.95, -5.1]],
  [ASA.pulso, [4.6, 1.5, -0.5], [4.45, 1.25, -2.7], [3.95, 0.88, -4.9]],
];

// ---------------------------------------------------------------- ossos: [nome, pai, junta]. Todos começam sem giro.
export const OSSOS = [];
const osso = (nome, pai, p) => { OSSOS.push({ nome, pai: pai === null ? -1 : OSSOS.findIndex(o => o.nome === pai), p: p.slice(0, 3) }); };
export const indice = nome => OSSOS.findIndex(o => o.nome === nome);
const eixo = (z) => { let m = espinha[0]; for (const e of espinha) if (Math.abs(e.z - z) < Math.abs(m.z - z)) m = e; return [0, m.y, z]; };
export const Z_CAUDA = [-1.9, -2.9, -3.9, -4.9, -5.9, -6.9, -7.9, -8.9, -9.9], Z_PESCOCO = [2.0, 2.5, 3.0, 3.5, 3.95];
osso('peito', null, eixo(0.7)); osso('quadril', 'peito', eixo(-0.4));
Z_CAUDA.forEach((z, i) => osso(`cauda${i}`, i ? `cauda${i - 1}` : 'quadril', eixo(z)));
Z_PESCOCO.forEach((z, i) => osso(`pescoco${i}`, i ? `pescoco${i - 1}` : 'peito', eixo(z)));
osso('cabeca', 'pescoco4', CABECA); osso('queixo', 'cabeca', daCabeca([0, -0.08, 0.25]));
for (const [L, k] of [['E', 1], ['D', -1]]) {
  const m = p => [p[0] * k, p[1], p[2]];
  osso(`ombro${L}`, 'peito', m(ASA.ombro)); osso(`cotovelo${L}`, `ombro${L}`, m(ASA.cotovelo)); osso(`pulso${L}`, `cotovelo${L}`, m(ASA.pulso));
  DEDOS_ASA.forEach((d, i) => { osso(`dedo${i}a${L}`, `pulso${L}`, m(d[0])); osso(`dedo${i}b${L}`, `dedo${i}a${L}`, m(d[1])); osso(`dedo${i}c${L}`, `dedo${i}b${L}`, m(d[2])); });
  osso(`coxa${L}`, 'quadril', m(PERNA.quadril)); osso(`joelho${L}`, `coxa${L}`, m(PERNA.joelho)); osso(`tornozelo${L}`, `joelho${L}`, m(PERNA.tornozelo)); osso(`pe${L}`, `tornozelo${L}`, m(PERNA.pe));
  osso(`braco${L}`, 'peito', m(BRACO.ombro)); osso(`antebraco${L}`, `braco${L}`, m(BRACO.cotovelo)); osso(`mao${L}`, `antebraco${L}`, m(BRACO.pulso));
}

// ---------------------------------------------------------------- a cavaleira e a sela
const S = 1.14, ASSENTO = [0, 0.97, 1.86];
export const nela = ([x, y, z]) => [x * S, ASSENTO[1] + y * S, ASSENTO[2] + z * S];
osso('cavaleira', 'peito', nela([0, 0.12, 0])); osso('tronco', 'cavaleira', nela([0, 0.26, 0.05])); osso('rosto', 'tronco', nela([0, 0.6, 0.3]));
osso('cabelo0', 'rosto', nela([0, 0.76, 0.26])); osso('cabelo1', 'cabelo0', nela([0, 0.74, 0.08])); osso('cabelo2', 'cabelo1', nela([0, 0.7, -0.12]));

export const COR = { pele: [0.72, 0.45, 0.31], tunica: [0.05, 0.27, 0.3], colete: [0.04, 0.215, 0.245], calca: [0.2, 0.15, 0.1], bota: [0.13, 0.06, 0.028], luva: [0.16, 0.075, 0.035], cabelo: [0.17, 0.075, 0.035], lenco: [0.66, 0.07, 0.03], sela: [0.17, 0.066, 0.026], correia: [0.1, 0.042, 0.02], metal: [0.75, 0.6, 0.35] };
/** Devolve a distância e a peça mais perto (cor, brilho e osso). */
export function cavaleira(X, Y, Z) {
  const lado = Math.abs(X), x = lado / S, y = (Y - ASSENTO[1]) / S, z = (Z - ASSENTO[2]) / S;
  let d = 9, peca = 'tunica';
  const por = (v, nome, k = 0.012) => { v *= S; if (v < d) peca = nome; d = junta(d, v, k); };
  if (Math.hypot(x, y - 0.2, z - 0.2) < 1.3) {
    por(junta(ovo(x, y, z, [0, 0.13, -0.02], [0.145, 0.115, 0.13]), cone(x, y, z, [0.085, 0.13, 0.03], [0.47, 0.055, 0.25], 0.088, 0.066), 0.07), 'calca');
    por(cone(x, y, z, [0.47, 0.05, 0.25], [0.72, -0.31, 0.02], 0.066, 0.05), 'calca', 0.03);
    por(Math.min(cone(x, y, z, [0.58, -0.105, 0.155], [0.72, -0.31, 0.02], 0.068, 0.058), junta(cone(x, y, z, [0.72, -0.31, 0.0], [0.755, -0.38, 0.13], 0.056, 0.042), cone(x, y, z, [0.585, -0.115, 0.15], [0.6, -0.135, 0.14], 0.078, 0.076), 0.02)), 'bota');
    let t = junta(ovo(x, y, z, [0, 0.25, 0.06], [0.128, 0.14, 0.1]), ovo(x, y, z, [0, 0.43, 0.185], [0.15, 0.155, 0.112]), 0.09);
    t = junta(t, cone(x, y, z, [0, 0.21, 0.0], [0.05, 0.12, -0.1], 0.11, 0.1), 0.08);
    t = junta(t, ovo(x, y, z, [0, 0.13, -0.03], [0.165, 0.055, 0.145]), 0.03); por(t + 0.004 * Math.sin(y * 70 + x * 25), 'colete'); por(ovo(x, y, z, [0, 0.565, 0.262], [0.1, 0.05, 0.095]), 'colete', 0.02);
    por(junta(cone(x, y, z, [0.145, 0.5, 0.235], [0.275, 0.37, 0.36], 0.068, 0.052), cone(x, y, z, [0.275, 0.37, 0.36], [0.13, 0.355, 0.6], 0.055, 0.04), 0.012) + 0.0045 * Math.sin(y * 95 + z * 60) * passo(0.16, 0.24, x), 'tunica', 0.03);
    por(junta(cone(x, y, z, [0.18, 0.36, 0.52], [0.125, 0.353, 0.62], 0.056, 0.042), ovo(x, y, z, [0.1, 0.35, 0.655], [0.052, 0.038, 0.042]), 0.02), 'luva');
    por(Math.max(ovo(x, y, z, [0, 0.21, 0.035], [0.142, 0.16, 0.122]), Math.abs(y - 0.2 - z * -0.4) - 0.018), 'correia', 0.004); // cinto
    por(cone(x, y, z, [0, 0.55, 0.27], [0, 0.63, 0.33], 0.048, 0.046), 'pele', 0.03);
    por(ovo(x, y, z, [0, 0.6, 0.29], [0.1, 0.052, 0.098]), 'lenco', 0.012);
    let r = junta(ovo(x, y, z, [0, 0.74, 0.355], [0.094, 0.112, 0.108]), ovo(x, y, z, [0, 0.672, 0.405], [0.062, 0.05, 0.062]), 0.05);
    r = junta(r, ovo(x, y, z, [0, 0.708, 0.47], [0.012, 0.014, 0.014]), 0.02); r = junta(r, ovo(x, y, z, [0.05, 0.698, 0.43], [0.03, 0.026, 0.026]), 0.03); r = junta(r, ovo(x, y, z, [0.094, 0.725, 0.345], [0.012, 0.028, 0.02]), 0.01);
    por(r, 'pele', 0.01);
    por(tira(ovo(x, y, z, [0, 0.752, 0.337], [0.1, 0.112, 0.115]), ovo(x, y, z, [0, 0.71, 0.47], [0.078, 0.078, 0.09]), 0.02), 'cabelo', 0.006);
  }
  // sela e correias: uma casca por cima da pele do dragão
  if (Z > 0.05 && Z < 3.4) {
    const pele = corpo(X, Y, Z), casca = (g, r, k = 0.02) => tira(-junta(-(pele - g), -r, k), pele + 0.03, 0.01);
    por(casca(0.055, ovo(lado, Y, Z, [0, 0.98, 1.86], [0.6, 0.62, 0.62]), 0.05) / S, 'sela', 0.004);
    const aba = caixa(lado, Y, Z + (Y - 0.6) * 0.22, [0.75, 0.62, 1.93], [0.3, 0.34, 0.2], 0.11); por(casca(0.07, aba, 0.02) / S, 'sela', 0.004); por(casca(0.082, Math.abs(aba + 0.03) - 0.008, 0.006) / S, 'correia', 0.003);
    por(casca(0.05, Math.max(Math.abs(Z - 1.93 + (Y - 0.6) * 0.22) - 0.03, Y - 0.95, 0.42 - Y), 0.01) / S, 'correia', 0.003);
    por(junta(ovo(lado, Y, Z, [0, 1.12, 1.36], [0.27, 0.13, 0.085]), ovo(lado, Y, Z, [0, 1.1, 2.34], [0.17, 0.15, 0.08]), 0.02) / S, 'sela', 0.05);
    por(cone(lado, Y, Z, [0, 1.37, 2.6], [0.19, 1.37, 2.6], 0.024, 0.024) / S, 'metal', 0.004);
    por(cone(lado, Y, Z, [0.19, 1.37, 2.6], [0.2, 1.05, 2.5], 0.024, 0.032) / S, 'metal', 0.01);
    for (const [z0, k, w] of [[1.9, -0.3, 0.07], [2.36, -0.42, 0.055]]) { const fita = Math.abs(Z - z0 - (Y - 0.5) * k) - w; por(casca(0.026, fita, 0.01) / S, 'correia', 0.003); por(casca(0.045, Math.max(Math.abs(fita + 0.01) - 0.014, Math.abs(Y - 0.42) - 0.075), 0.006) / S, 'metal', 0.003); }
  }
  return { d, peca };
}
export const PECAS = { pele: { rug: 0.6, osso: 'rosto' }, tunica: { rug: 0.85, osso: 'tronco' }, colete: { rug: 0.62, osso: 'tronco' }, calca: { rug: 0.9, osso: 'cavaleira' }, bota: { rug: 0.5, osso: 'cavaleira' }, luva: { rug: 0.6, osso: 'tronco' }, cabelo: { rug: 0.45, osso: 'rosto' }, lenco: { rug: 0.85, osso: 'tronco' }, sela: { rug: 0.55, osso: null }, correia: { rug: 0.5, osso: null }, metal: { rug: 0.35, osso: null } };
export { caixa };
