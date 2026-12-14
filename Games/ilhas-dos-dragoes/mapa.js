// mapa.js — névoa do mapa (32x32 bits = 128 bytes), mirantes e alfinete (PURO).

import {
  GRADE, ILHAS_DO_CEU, LUGARES, alturaDoTerreno, rumoDe, todasAsIlhas,
} from './mundo.js';

export const CELULAS_MAPA = 32;
export const TAMANHO_CELULA = 50;
export const RAIO_EXPLORACAO = 90;
export const ALTURA_MAXIMA_EXPLORACAO = 200;
export const BYTES_NEVOA = (CELULAS_MAPA * CELULAS_MAPA) / 8; // 128 bytes

const B64_ALFABETO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const B64_REVERSO = new Int16Array(128).fill(-1);
for (let i = 0; i < B64_ALFABETO.length; i += 1) {
  B64_REVERSO[B64_ALFABETO.charCodeAt(i)] = i;
}

export function criarNevoaVazia() {
  return new Uint8Array(BYTES_NEVOA);
}

/** Converte Uint8Array(128) para Base64 sem depender de globais de navegador/Node. */
export function paraBase64(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(BYTES_NEVOA);
  let out = '';
  for (let i = 0; i < arr.length; i += 3) {
    const a = arr[i];
    const b = i + 1 < arr.length ? arr[i + 1] : 0;
    const c = i + 2 < arr.length ? arr[i + 2] : 0;
    const trio = (a << 16) | (b << 8) | c;
    out += B64_ALFABETO[(trio >> 18) & 63];
    out += B64_ALFABETO[(trio >> 12) & 63];
    out += i + 1 < arr.length ? B64_ALFABETO[(trio >> 6) & 63] : '=';
    out += i + 2 < arr.length ? B64_ALFABETO[trio & 63] : '=';
  }
  return out;
}

/** Converte Base64 para Uint8Array(128), devolvendo névoa vazia se inválido. */
export function deBase64(texto) {
  const out = criarNevoaVazia();
  if (typeof texto !== 'string' || texto.length < 4) return out;
  const limpo = texto.trim();
  // 128 bytes viram 172 caracteres em Base64; texto bem maior que isso não é um mapa nosso.
  if (limpo.length > 256) return out;
  const bytes = [];
  for (let i = 0; i < limpo.length; i += 4) {
    const c0 = B64_REVERSO[limpo.charCodeAt(i)] ?? -1;
    const c1 = B64_REVERSO[limpo.charCodeAt(i + 1)] ?? -1;
    const ch2 = limpo[i + 2];
    const ch3 = limpo[i + 3];
    const c2 = ch2 === '=' ? 0 : (B64_REVERSO[limpo.charCodeAt(i + 2)] ?? -1);
    const c3 = ch3 === '=' ? 0 : (B64_REVERSO[limpo.charCodeAt(i + 3)] ?? -1);
    if (c0 < 0 || c1 < 0 || c2 < 0 || c3 < 0) return criarNevoaVazia();
    const trio = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;
    bytes.push((trio >> 16) & 255);
    if (ch2 !== '=') bytes.push((trio >> 8) & 255);
    if (ch3 !== '=') bytes.push(trio & 255);
  }
  out.set(bytes.slice(0, BYTES_NEVOA));
  return out;
}

function indiceCelula(x, z) {
  const col = Math.floor((x - GRADE.origem) / TAMANHO_CELULA);
  const lin = Math.floor((z - GRADE.origem) / TAMANHO_CELULA);
  if (col < 0 || col >= CELULAS_MAPA || lin < 0 || lin >= CELULAS_MAPA) return -1;
  return lin * CELULAS_MAPA + col;
}

function bitCelula(bits, col, lin) {
  if (col < 0 || col >= CELULAS_MAPA || lin < 0 || lin >= CELULAS_MAPA) return 0;
  const idx = lin * CELULAS_MAPA + col;
  return (bits[idx >> 3] & (1 << (idx & 7))) ? 1 : 0;
}

/** Confere se a célula correspondente a `(x, z)` já foi revelada. */
export function estaVisto(bits, x, z) {
  if (!bits || bits.length < BYTES_NEVOA) return false;
  const idx = indiceCelula(x, z);
  if (idx < 0) return false;
  return (bits[idx >> 3] & (1 << (idx & 7))) !== 0;
}

/** Mistura bilinear com 1 célula de suavidade na borda da névoa (para desenharMapa). */
export function nevoaSuave(bits, x, z) {
  if (!bits || bits.length < BYTES_NEVOA) return 0;
  const fx = (x - GRADE.origem) / TAMANHO_CELULA - 0.5;
  const fz = (z - GRADE.origem) / TAMANHO_CELULA - 0.5;
  const c0 = Math.floor(fx);
  const l0 = Math.floor(fz);
  const tx = fx - c0;
  const tz = fz - l0;
  const v00 = bitCelula(bits, c0, l0);
  const v10 = bitCelula(bits, c0 + 1, l0);
  const v01 = bitCelula(bits, c0, l0 + 1);
  const v11 = bitCelula(bits, c0 + 1, l0 + 1);
  const a = v00 + (v10 - v00) * tx;
  const b = v01 + (v11 - v01) * tx;
  return a + (b - a) * tz;
}

function revelarCirculo(bits, cx, cz, raio, { incluirBordas = false } = {}) {
  const copia = new Uint8Array(bits?.length >= BYTES_NEVOA ? bits : BYTES_NEVOA);
  let mudou = false;
  const margem = incluirBordas ? TAMANHO_CELULA * 0.5 : 0;
  const colMin = Math.max(0, Math.floor((cx - raio - margem - GRADE.origem) / TAMANHO_CELULA));
  const colMax = Math.min(CELULAS_MAPA - 1, Math.floor((cx + raio + margem - GRADE.origem) / TAMANHO_CELULA));
  const linMin = Math.max(0, Math.floor((cz - raio - margem - GRADE.origem) / TAMANHO_CELULA));
  const linMax = Math.min(CELULAS_MAPA - 1, Math.floor((cz + raio + margem - GRADE.origem) / TAMANHO_CELULA));

  for (let lin = linMin; lin <= linMax; lin += 1) {
    const pz = GRADE.origem + (lin + 0.5) * TAMANHO_CELULA;
    for (let col = colMin; col <= colMax; col += 1) {
      const px = GRADE.origem + (col + 0.5) * TAMANHO_CELULA;
      const dx = Math.max(0, Math.abs(px - cx) - margem);
      const dz = Math.max(0, Math.abs(pz - cz) - margem);
      if (Math.hypot(dx, dz) <= raio) {
        const idx = lin * CELULAS_MAPA + col;
        const bIdx = idx >> 3;
        const mask = 1 << (idx & 7);
        if ((copia[bIdx] & mask) === 0) {
          copia[bIdx] |= mask;
          mudou = true;
        }
      }
    }
  }
  return { bits: mudou ? copia : bits, mudou };
}

/** Marca todas as células cujo centro está a <= 90 m de (x, z), se altura <= 200 m. */
export function explorar(bits, x, z, y = 0) {
  const atual = bits instanceof Uint8Array && bits.length >= BYTES_NEVOA ? bits : criarNevoaVazia();
  if (y > ALTURA_MAXIMA_EXPLORACAO) {
    return { bits: atual, mudou: false };
  }
  return revelarCirculo(atual, x, z, RAIO_EXPLORACAO);
}

/** Revela no mapa toda a área de uma ilha (raio * 1,2). */
export function revelarIlha(bits, ilhaId) {
  const atual = bits instanceof Uint8Array && bits.length >= BYTES_NEVOA ? bits : criarNevoaVazia();
  const ilha = todasAsIlhas().find(i => i.id === ilhaId);
  if (!ilha) return atual;
  return revelarCirculo(atual, ilha.x, ilha.z, ilha.raio * 1.2, { incluirBordas: true }).bits;
}

/** Confere a regra de ativação de um mirante (1.7): <= 10 m do topo ou pousado a <= 12 m da base. */
export function podeAtivarMirante(posicao, mirante) {
  if (!posicao || !mirante) return false;
  const topoY = Math.max(0, alturaDoTerreno(mirante.x, mirante.z)) + 13;
  const distTopo = Math.hypot(posicao.x - mirante.x, posicao.y - topoY, posicao.z - mirante.z);
  if (distTopo <= 10) return true;
  if (posicao.modo === 'chao') {
    const distBase = Math.hypot(posicao.x - mirante.x, posicao.z - mirante.z);
    if (distBase <= 12) return true;
  }
  return false;
}

function rumoExtensoEntre(de, para) {
  const dx = para.x - de.x;
  const dz = para.z - de.z;
  const ang = (Math.atan2(dx, -dz) * 180) / Math.PI;
  const codigo = rumoDe(ang);
  const nomes = {
    N: 'norte', NE: 'nordeste', L: 'leste', SE: 'sudeste',
    S: 'sul', SO: 'sudoeste', O: 'oeste', NO: 'noroeste',
  };
  return nomes[codigo] ?? 'norte';
}

/** Escolhe até 3 coisas (lugares conhecidos ou ilhas vizinhas) vistas do mirante com o rumo. */
export function vistasDoMirante(estado, ilhaId) {
  const mirante = LUGARES.find(l => l.tipo === 'mirante' && l.ilha === ilhaId);
  const origem = mirante ?? todasAsIlhas().find(i => i.id === ilhaId) ?? { x: 0, z: 0 };

  // Só os lugares que ela já descobriu (1.7: “as 3 coisas mais próximas já conhecidas”).
  const caderno = estado?.caderno ?? {};
  const conhecido = l => Boolean(caderno[l.id] || caderno[`o-${l.id}`]);
  const lugaresConhecidos = LUGARES
    .filter(l => l.ilha === ilhaId && l.id !== mirante?.id && conhecido(l))
    .map(l => ({
      // “O Ninho” vira “o Ninho” no meio da frase do panorama
      nome: l.nome.replace(/^O /, 'o '),
      dist: Math.hypot(l.x - origem.x, l.z - origem.z),
      rumo: rumoExtensoEntre(origem, l),
    }))
    .sort((a, b) => a.dist - b.dist);

  const outrasIlhas = todasAsIlhas()
    .filter(i => i.id !== ilhaId)
    .map(i => ({
      nome: i.nome,
      dist: Math.hypot(i.x - origem.x, i.z - origem.z),
      rumo: rumoExtensoEntre(origem, i),
    }))
    .sort((a, b) => a.dist - b.dist);

  const vistas = [];
  if (lugaresConhecidos.length > 0 && estado?.caderno) {
    for (const item of lugaresConhecidos) {
      if (vistas.length < 2) vistas.push(item);
    }
  }
  for (const ilha of outrasIlhas) {
    if (vistas.length < 3) vistas.push(ilha);
  }
  return vistas.slice(0, 3);
}

/** Ativa o mirante de uma ilha: marca em `mirantes`, revela a ilha na névoa e calcula 3 vistas. */
export function ativarMirante(estado, ilhaId) {
  const mirantes = Array.isArray(estado?.mirantes) ? estado.mirantes : [];
  if (mirantes.includes(ilhaId)) {
    return { estado, novo: false, vistas: [] };
  }
  const bitsAtuais = deBase64(estado?.mapa);
  const bitsRevelados = revelarIlha(bitsAtuais, ilhaId);
  const vistas = vistasDoMirante(estado, ilhaId);
  return {
    estado: {
      ...estado,
      mirantes: [...mirantes, ilhaId],
      mapa: paraBase64(bitsRevelados),
    },
    novo: true,
    vistas,
  };
}

/** Põe ou remove o alfinete único no mapa. Clicar perto (< 60 m) do alfinete atual remove. */
export function alternarAlfinete(estado, ponto) {
  if (!ponto) {
    return { ...estado, alfinete: null };
  }
  const atual = estado?.alfinete;
  if (atual && Math.hypot(atual.x - ponto.x, atual.z - ponto.z) < 60) {
    return { ...estado, alfinete: null };
  }
  return { ...estado, alfinete: { x: ponto.x, z: ponto.z } };
}
