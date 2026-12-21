import { alturaDoTerreno, corDoChao, ilhasExtras, ruido } from '../mundo.js';

export const TAM_PEDACO = 100;
export const ALTURA_SAIA = 3;
export const ALTURA_SAIA_ESCAVADA = 12;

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

/** Distância em que se mede a inclinação na beira do pedaço, igual em todos os níveis de detalhe. */
const PASSO_DA_BEIRA = 4;

/**
 * Posições, normais e cores lineares por ponto, com índices, de um pedaço de 100×100 m do terreno, e uma
 * saia de 3 m nas 4 bordas para esconder frestas entre níveis de detalhe. Devolve null no mar fundo
 * (max < -9.5).
 *
 * A inclinação sai das alturas vizinhas da própria grade, sem novas contas de terreno. Na beira ela usa
 * sempre ±4 m: dois pedaços vizinhos, mesmo de detalhes diferentes, dão a mesma luz e a mesma cor no
 * ponto que dividem.
 */
export function dadosDoPedaco(x0, z0, passo = 4) {
  const offs = gradeDoPedaco(passo);
  const m = offs.length;
  // A ilha que cava e que encosta neste pedaço, se houver: na folha 1 não há nenhuma, e nada muda.
  const cavada = ilhasExtras().find(i => i.escavar
    && Math.hypot(
      Math.max(x0 - i.x, 0, i.x - x0 - TAM_PEDACO),
      Math.max(z0 - i.z, 0, i.z - z0 - TAM_PEDACO),
    ) <= i.raio) ?? null;
  const alt = new Float32Array(m * m);
  let max = -Infinity;
  let min = Infinity;
  for (let i = 0; i < m; i += 1) {
    for (let j = 0; j < m; j += 1) {
      const h = alturaDoTerreno(x0 + offs[j], z0 + offs[i]);
      alt[i * m + j] = h;
      if (h > max) max = h;
      if (h < min) min = h;
    }
  }
  if (max < -9.5 && min > -16) return null;
  const escavado = min < -16;
  const alturaSaia = escavado ? ALTURA_SAIA_ESCAVADA : ALTURA_SAIA;

  const celulas = (m - 1) * (m - 1);
  const pontosDaSaia = (m - 1) * 4 + 1;
  const pontos = m * m + pontosDaSaia;
  const posicoes = new Float32Array(pontos * 3);
  const normais = new Float32Array(pontos * 3);
  const cores = new Float32Array(pontos * 3);
  const triangulosTopo = celulas * 2;
  const triangulosSaia = (m - 1) * 4 * 2;
  const indices = new Uint32Array((triangulosTopo + triangulosSaia) * 3);

  const D = PASSO_DA_BEIRA;
  const gradeFina = passo === D;
  let p = 0;
  for (let i = 0; i < m; i += 1) {
    const z = z0 + offs[i];
    for (let j = 0; j < m; j += 1) {
      const x = x0 + offs[j];
      const k = i * m + j;
      const y = alt[k];
      const naBeira = i === 0 || j === 0 || i === m - 1 || j === m - 1;
      let dx;
      let dz;
      if (naBeira) {
        const oeste = gradeFina && j > 0 ? alt[k - 1] : alturaDoTerreno(x - D, z);
        const leste = gradeFina && j < m - 1 ? alt[k + 1] : alturaDoTerreno(x + D, z);
        const norte = gradeFina && i > 0 ? alt[k - m] : alturaDoTerreno(x, z - D);
        const sul = gradeFina && i < m - 1 ? alt[k + m] : alturaDoTerreno(x, z + D);
        dx = (leste - oeste) / (2 * D);
        dz = (sul - norte) / (2 * D);
      } else {
        dx = (alt[k + 1] - alt[k - 1]) / (offs[j + 1] - offs[j - 1]);
        dz = (alt[k + m] - alt[k - m]) / (offs[i + 1] - offs[i - 1]);
      }
      const ny = 1 / Math.hypot(dx, 1, dz);
      posicoes[p] = x;
      posicoes[p + 1] = y;
      posicoes[p + 2] = z;
      normais[p] = -dx * ny;
      normais[p + 1] = ny;
      normais[p + 2] = -dz * ny;

      const cor = hexParaLinear(corDoChao(x, y, z, Math.hypot(dx, dz), ruido(x / 9, z / 9, 5)));
      const naCavada = cavada !== null && Math.hypot(x - cavada.x, z - cavada.z) <= cavada.raio;
      const t = y < -0.6 && !naCavada ? Math.min(1, (-y - 0.6) / 9) : 0;
      for (let c = 0; c < 3; c += 1) cores[p + c] = cor[c] + (COR_FUNDO_LINEAR[c] - cor[c]) * t;
      p += 3;
    }
  }

  let q = 0;
  const triangulo = (a, b, c) => {
    indices[q] = a;
    indices[q + 1] = b;
    indices[q + 2] = c;
    q += 3;
  };
  for (let i = 0; i < m - 1; i += 1) {
    for (let j = 0; j < m - 1; j += 1) {
      const p00 = i * m + j;
      const p01 = p00 + 1;
      const p10 = p00 + m;
      const p11 = p10 + 1;
      if (cavada?.vao?.(x0 + offs[j], x0 + offs[j + 1], z0 + offs[i], z0 + offs[i + 1])) {
        // dois triângulos sem área: quem desenha ali é a peça da ilha, e a conta de triângulos não muda
        triangulo(p00, p00, p00);
        triangulo(p00, p00, p00);
        continue;
      }
      // A diagonal alterna; `alturaDaMalha` (rios, marcas no chão) fica sempre com a mais alta das duas.
      if ((i + j) % 2) {
        triangulo(p00, p10, p11);
        triangulo(p00, p11, p01);
      } else {
        triangulo(p00, p10, p01);
        triangulo(p01, p10, p11);
      }
    }
  }

  // Saia: uma volta pela beira (norte, leste, sul, oeste), com cada ponto repetido 3 m abaixo
  let anterior = 0;
  for (let n = 0; n < pontosDaSaia; n += 1) {
    const lado = Math.floor(n / (m - 1)) % 4;
    const r = n % (m - 1);
    const ultimo = m - 1;
    const [i, j] = [[0, r], [r, ultimo], [ultimo, ultimo - r], [ultimo - r, 0]][lado];
    const topo = i * m + j;
    const baixo = m * m + n;
    for (let c = 0; c < 3; c += 1) {
      posicoes[baixo * 3 + c] = posicoes[topo * 3 + c];
      normais[baixo * 3 + c] = normais[topo * 3 + c];
      cores[baixo * 3 + c] = cores[topo * 3 + c];
    }
    posicoes[baixo * 3 + 1] -= alturaSaia;
    if (n > 0) {
      triangulo(anterior, topo, baixo - 1);
      triangulo(topo, baixo, baixo - 1);
    }
    anterior = topo;
  }

  return { posicoes, normais, cores, indices, triangulosTopo, triangulosSaia };
}
