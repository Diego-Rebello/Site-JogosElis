import { alturaDoTerreno, corDoChao, ruido } from '../mundo.js';

export const TAM_PEDACO = 100;
export const ALTURA_SAIA = 3;

export function srgbParaLinear(c) {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function hexParaLinear(hex) {
  const r = srgbParaLinear(((hex >> 16) & 255) / 255);
  const g = srgbParaLinear(((hex >> 8) & 255) / 255);
  const b = srgbParaLinear((hex & 255) / 255);
  return [r, g, b];
}

const COR_FUNDO_LINEAR = hexParaLinear(0x2c77a8);

/**
 * Offsets locais dentro de um pedaço de 100 m para um passo dado (ex.: 4, 8 ou 16).
 * Garante que o último ponto seja exatamente TAM_PEDACO (100) para fechar com os vizinhos.
 */
export function gradeDoPedaco(passo) {
  const pontos = [];
  for (let d = 0; d < TAM_PEDACO; d += passo) {
    pontos.push(d);
  }
  pontos.push(TAM_PEDACO);
  return pontos;
}

/**
 * Gera posições e cores lineares (Float32Array) de um pedaço 100x100 m do terreno,
 * com a mesma regra da referência e uma saia de 3 m nas 4 bordas para esconder frestas de LOD.
 * Devolve null no mar fundo (max < -9.5).
 */
export function dadosDoPedaco(x0, z0, passo = 4) {
  const offs = gradeDoPedaco(passo);
  const m = offs.length;
  const alt = new Float32Array(m * m);
  let max = -Infinity;

  for (let i = 0; i < m; i += 1) {
    const z = z0 + offs[i];
    for (let j = 0; j < m; j += 1) {
      const h = alturaDoTerreno(x0 + offs[j], z);
      alt[i * m + j] = h;
      if (h > max) max = h;
    }
  }
  if (max < -9.5) return null;

  const celulas = (m - 1) * (m - 1);
  const triangulosTopo = celulas * 2;
  const triangulosSaia = (m - 1) * 4 * 2;
  const totalTriangulos = triangulosTopo + triangulosSaia;
  const posicoes = new Float32Array(totalTriangulos * 9);
  const cores = new Float32Array(totalTriangulos * 9);

  let cursor = 0;
  const v = (i, j) => [x0 + offs[j], alt[i * m + j], z0 + offs[i]];

  const emitirTri = (p1, p2, p3, cr, cg, cb) => {
    posicoes[cursor] = p1[0];
    posicoes[cursor + 1] = p1[1];
    posicoes[cursor + 2] = p1[2];
    posicoes[cursor + 3] = p2[0];
    posicoes[cursor + 4] = p2[1];
    posicoes[cursor + 5] = p2[2];
    posicoes[cursor + 6] = p3[0];
    posicoes[cursor + 7] = p3[1];
    posicoes[cursor + 8] = p3[2];

    cores[cursor] = cr;
    cores[cursor + 1] = cg;
    cores[cursor + 2] = cb;
    cores[cursor + 3] = cr;
    cores[cursor + 4] = cg;
    cores[cursor + 5] = cb;
    cores[cursor + 6] = cr;
    cores[cursor + 7] = cg;
    cores[cursor + 8] = cb;
    cursor += 9;
  };

  const corTri = (p1, p2, p3) => {
    const ux = p3[0] - p2[0];
    const uy = p3[1] - p2[1];
    const uz = p3[2] - p2[2];
    const vx = p1[0] - p2[0];
    const vy = p1[1] - p2[1];
    const vz = p1[2] - p2[2];

    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;
    if (ny < 0) ny = -ny;

    const cx = (p1[0] + p2[0] + p3[0]) / 3;
    const cy = (p1[1] + p2[1] + p3[1]) / 3;
    const cz = (p1[2] + p2[2] + p3[2]) / 3;
    const s = Math.sqrt(Math.max(0, 1 - ny * ny)) / Math.max(0.05, ny);
    const ru = ruido(cx / 9, cz / 9, 5);

    let [r, g, b] = hexParaLinear(corDoChao(cx, cy, cz, s, ru));
    if (cy < -0.6) {
      const t = Math.min(1, (-cy - 0.6) / 9);
      r += (COR_FUNDO_LINEAR[0] - r) * t;
      g += (COR_FUNDO_LINEAR[1] - g) * t;
      b += (COR_FUNDO_LINEAR[2] - b) * t;
    }
    const brilho = 0.96 + ruido(cx * 0.7, cz * 0.7, 17) * 0.05;
    return [r * brilho, g * brilho, b * brilho];
  };

  // Cores das bordas para a saia acompanhar a cor da célula vizinha
  const corNorte = new Array(m - 1);
  const corSul = new Array(m - 1);
  const corOeste = new Array(m - 1);
  const corLeste = new Array(m - 1);

  for (let i = 0; i < m - 1; i += 1) {
    for (let j = 0; j < m - 1; j += 1) {
      const p00 = v(i, j);
      const p01 = v(i, j + 1);
      const p10 = v(i + 1, j);
      const p11 = v(i + 1, j + 1);
      if ((i + j) % 2) {
        const c1 = corTri(p00, p10, p11);
        const c2 = corTri(p00, p11, p01);
        emitirTri(p00, p10, p11, c1[0], c1[1], c1[2]);
        emitirTri(p00, p11, p01, c2[0], c2[1], c2[2]);
        if (i === 0) corNorte[j] = c2;
        if (i === m - 2) corSul[j] = c1;
        if (j === 0) corOeste[i] = c1;
        if (j === m - 2) corLeste[i] = c2;
      } else {
        const c1 = corTri(p00, p10, p01);
        const c2 = corTri(p01, p10, p11);
        emitirTri(p00, p10, p01, c1[0], c1[1], c1[2]);
        emitirTri(p01, p10, p11, c2[0], c2[1], c2[2]);
        if (i === 0) corNorte[j] = c1;
        if (i === m - 2) corSul[j] = c2;
        if (j === 0) corOeste[i] = c1;
        if (j === m - 2) corLeste[i] = c2;
      }
    }
  }

  // Saia de 3 m nas 4 bordas
  for (let j = 0; j < m - 1; j += 1) {
    // Norte (i = 0)
    const nA = v(0, j);
    const nB = v(0, j + 1);
    const nAb = [nA[0], nA[1] - ALTURA_SAIA, nA[2]];
    const nBb = [nB[0], nB[1] - ALTURA_SAIA, nB[2]];
    const cn = corNorte[j];
    emitirTri(nA, nB, nAb, cn[0], cn[1], cn[2]);
    emitirTri(nB, nBb, nAb, cn[0], cn[1], cn[2]);

    // Sul (i = m - 1)
    const sA = v(m - 1, j);
    const sB = v(m - 1, j + 1);
    const sAb = [sA[0], sA[1] - ALTURA_SAIA, sA[2]];
    const sBb = [sB[0], sB[1] - ALTURA_SAIA, sB[2]];
    const cs = corSul[j];
    emitirTri(sA, sAb, sB, cs[0], cs[1], cs[2]);
    emitirTri(sB, sAb, sBb, cs[0], cs[1], cs[2]);
  }

  for (let i = 0; i < m - 1; i += 1) {
    // Oeste (j = 0)
    const oA = v(i, 0);
    const oB = v(i + 1, 0);
    const oAb = [oA[0], oA[1] - ALTURA_SAIA, oA[2]];
    const oBb = [oB[0], oB[1] - ALTURA_SAIA, oB[2]];
    const co = corOeste[i];
    emitirTri(oA, oAb, oB, co[0], co[1], co[2]);
    emitirTri(oB, oAb, oBb, co[0], co[1], co[2]);

    // Leste (j = m - 1)
    const lA = v(i, m - 1);
    const lB = v(i + 1, m - 1);
    const lAb = [lA[0], lA[1] - ALTURA_SAIA, lA[2]];
    const lBb = [lB[0], lB[1] - ALTURA_SAIA, lB[2]];
    const cl = corLeste[i];
    emitirTri(lA, lB, lAb, cl[0], cl[1], cl[2]);
    emitirTri(lB, lBb, lAb, cl[0], cl[1], cl[2]);
  }

  return { posicoes, cores, triangulosTopo, triangulosSaia };
}
