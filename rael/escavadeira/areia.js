// areia.js — a areia de verdade: uma grade de alturas que se cava, se amontoa e escorre. Sem three.js.
//
// Nada some: o que sai do chão está na concha, no ar (grãos) ou em outro lugar da caixa.
// Só os quadradinhos ("ladrilhos") mexidos são calculados; areia quieta não custa nada.

export const NX = 400;
export const NZ = 304;
export const CEL = 0.025;
export const LARGURA = NX * CEL; // 10
export const PROFUNDIDADE = NZ * CEL; // 7,6
export const NIVEL = 0.75;
export const FUNDO = 0.07;
const LAD = 16;
const LX = NX / LAD;
const LZ = NZ / LAD;
const AREA = CEL * CEL;

export const limitar = (v, a, b) => (v < a ? a : v > b ? b : v);
export const suave = (a, b, v) => { const t = limitar((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const acaso = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
export function ruido(x, z) {
  const i = Math.floor(x), j = Math.floor(z);
  const u = suave(0, 1, x - i), v = suave(0, 1, z - j);
  const a = acaso(i, j), b = acaso(i + 1, j), c = acaso(i, j + 1), d = acaso(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** O laguinho da mangueira, a poça seca do barquinho e o castelo: o que já está na caixa ao abrir. */
export const LAGO = Object.freeze({ x: -3.4, z: -2.2, rx: 0.92, rz: 0.78, nivel: 0.67 });
export const BACIA = Object.freeze({ x: 2.2, z: 0.9, raio: 1 });
/** A pista do caminhão: estaciona em x = vaga e dá ré até x = fundo. A escavadeira não para nela. */
export const PISTA = Object.freeze({ z: 2.95, vaga: 0, fundo: -1.3, limiteX: 1.5, limiteZ: 2.07 });
export const CASTELO = Object.freeze({ x: 3.3, z: -2.4 });
export const PIRAMIDE = Object.freeze({ x: 4.15, z: -0.5 });
/** O morro com um laguinho no alto: é só abrir a beirada que a água desce. Ladeira mansa, para não desmoronar sozinho. */
export const MORRO = Object.freeze({ x: 0.1, z: -2.55, topo: 0.62, alto: 0.45, nivel: 1.1, fundo: 0.68 });
/** Enterrados: o dinossauro (só o crânio já aparece um pouco) e o baú, debaixo do X. */
export const DINO = Object.freeze({ x: -3.95, z: 1.55, y: 0.6, rumo: 0.45 });
export const BAU = Object.freeze({ x: 4.05, z: 2.6, y: 0.12, topo: 0.6 });
/** Do desenho do esqueleto (u = para o focinho, v = para as costas) para o mundo. */
export const noDino = (u, v) => ({ x: DINO.x + Math.sin(DINO.rumo) * u + Math.cos(DINO.rumo) * v, z: DINO.z + Math.cos(DINO.rumo) * u - Math.sin(DINO.rumo) * v });
const CRANIO = noDino(0.72, 0.36);
/** 0 = no meio dos ossos, 1 = na beirada do lugar onde ele está. */
export function longeDoDino(x, z) {
  const dx = x - DINO.x, dz = z - DINO.z, s = Math.sin(DINO.rumo), c = Math.cos(DINO.rumo);
  return Math.hypot((dx * s + dz * c) / 1.15, (dx * c - dz * s) / 0.62);
}

export function criarAreia() {
  const n = NX * NZ;
  const areia = {
    h: new Float32Array(n),
    umidade: new Float32Array(n),
    aspereza: new Float32Array(n), // cada ponto desmorona num ângulo um pouco diferente
    submersa: new Uint8Array(n),
    ativos: new Uint8Array(LX * LZ),
    proximos: new Uint8Array(LX * LZ),
    passo: 0,
    mudou: true,
  };
  for (let j = 0; j < NZ; j += 1) {
    for (let i = 0; i < NX; i += 1) {
      const k = j * NX + i;
      const x = xDe(i), z = zDe(j);
      let h = NIVEL + (ruido(x * 0.9 + 7, z * 0.9) - 0.5) * 0.13 + (ruido(x * 3.1, z * 3.1 + 4) - 0.5) * 0.035;
      let u = 0;
      // Laguinho, com uma beirada mais alta: a água só sai se ele abrir caminho.
      const dl = Math.hypot((x - LAGO.x) / LAGO.rx, (z - LAGO.z) / LAGO.rz);
      const anel = Math.exp(-(((dl - 1.12) / 0.2) ** 2)) * 0.1;
      h = h + (0.36 - h) * (1 - suave(0.45, 1.05, dl)) + anel;
      u = Math.max(u, 1 - suave(0.95, 1.2, dl));
      const db = Math.hypot(x - BACIA.x, z - BACIA.z) / BACIA.raio;
      h += (0.36 - h) * (1 - suave(0.45, 1.0, db));
      u = Math.max(u, 0.35 * (1 - suave(0.4, 0.9, db)));
      const c = alturaDoCastelo(x - CASTELO.x, z - CASTELO.z);
      if (c > 0) { h = NIVEL + 0.02 + c; u = 0.42; }
      const p = Math.floor((0.64 - Math.max(Math.abs(x - PIRAMIDE.x), Math.abs(z - PIRAMIDE.z))) / 0.15);
      if (p >= 0) { h = NIVEL + 0.02 + 0.14 * (p + 1); u = 0.42; }
      const dm = Math.hypot(x - MORRO.x, z - MORRO.z);
      const morro = MORRO.alto - 0.47 * Math.sqrt(Math.max(0, dm - MORRO.topo) ** 2 + 0.004) + 0.03;
      if (morro > 0) { h += morro; u = Math.max(u, 0.3); }
      h = Math.min(h, dm < MORRO.topo ? MORRO.fundo + Math.max(0, dm - 0.08) ** 2 * 1.9 : 9);
      h += (0.705 - h) * (1 - suave(0.8, 1.15, longeDoDino(x, z))); // uma camada fina cobre os ossos
      h -= 0.13 * (1 - suave(0.08, 0.27, Math.hypot(x - CRANIO.x, z - CRANIO.z))); // e o crânio já espia
      areia.h[k] = h;
      areia.umidade[k] = u;
      areia.aspereza[k] = 0.86 + 0.28 * acaso(i * 3 + 1, j * 5 + 2);
    }
  }
  return areia;
}

function alturaDoCastelo(x, z) {
  const L = 0.42;
  let c = 0;
  if (Math.abs(x) < L && Math.abs(z) < L) c = Math.max(Math.abs(x), Math.abs(z)) > L - 0.12 ? 0.24 : 0.05;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) c = Math.max(c, torre(x - sx * L, z - sz * L, 0.17, 0.42));
  }
  return Math.max(c, torre(x, z, 0.21, 0.62));
}
function torre(x, z, raio, altura) {
  const d = Math.hypot(x, z);
  if (d > raio * 1.12) return 0;
  if (d > raio) return altura * (1 - (d - raio) / (raio * 0.12)) * 0.96;
  const ameia = Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 12) % 2;
  return d > raio * 0.68 ? altura - (ameia ? 0.055 : 0) : altura - 0.055;
}

export const xDe = i => (i + 0.5) * CEL - LARGURA / 2;
export const zDe = j => (j + 0.5) * CEL - PROFUNDIDADE / 2;
export const iDe = x => (x + LARGURA / 2) / CEL - 0.5;
export const jDe = z => (z + PROFUNDIDADE / 2) / CEL - 0.5;

export function alturaEm(areia, x, z) {
  const fx = limitar(iDe(x), 0, NX - 1.001), fz = limitar(jDe(z), 0, NZ - 1.001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * NX + i, h = areia.h;
  return (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + NX] * (1 - u) + h[k + NX + 1] * u) * v;
}

export function volumeTotal(areia) {
  let s = 0;
  for (let k = 0; k < areia.h.length; k += 1) s += areia.h[k];
  return s * AREA;
}

function acordar(areia, i, j) {
  const a = Math.max(0, i - 1) >> 4, b = Math.min(NX - 1, i + 1) >> 4;
  const c = Math.max(0, j - 1) >> 4, d = Math.min(NZ - 1, j + 1) >> 4;
  for (let z = c; z <= d; z += 1) for (let x = a; x <= b; x += 1) areia.proximos[z * LX + x] = 1;
}

/** Acorda a areia de uma região: a água chegou lá e a beirada amolece. */
export const acordarEm = (areia, i, j) => acordar(areia, i, j);

/** Soma volume num ponto, espalhado num raio pequeno. */
export function depositar(areia, x, z, volume, raio = 0.045, umidade = 0) {
  const ci = iDe(x), cj = jDe(z), r = raio / CEL;
  const i0 = Math.max(0, Math.ceil(ci - r)), i1 = Math.min(NX - 1, Math.floor(ci + r));
  const j0 = Math.max(0, Math.ceil(cj - r)), j1 = Math.min(NZ - 1, Math.floor(cj + r));
  let soma = 0;
  for (let j = j0; j <= j1; j += 1) for (let i = i0; i <= i1; i += 1) soma += Math.max(0, 1 - Math.hypot(i - ci, j - cj) / r);
  if (soma <= 0) {
    const i = Math.round(limitar(ci, 0, NX - 1)), j = Math.round(limitar(cj, 0, NZ - 1));
    areia.h[j * NX + i] += volume / AREA;
    acordar(areia, i, j);
  } else {
    for (let j = j0; j <= j1; j += 1) {
      for (let i = i0; i <= i1; i += 1) {
        const p = Math.max(0, 1 - Math.hypot(i - ci, j - cj) / r) / soma;
        if (p <= 0) continue;
        const k = j * NX + i, dh = (volume * p) / AREA;
        areia.h[k] += dh;
        areia.umidade[k] += (umidade - areia.umidade[k]) * Math.min(1, dh * 14);
        acordar(areia, i, j);
      }
    }
  }
  areia.mudou = true;
}

/**
 * Passa a concha pelo chão. `p` = { x, z, rumo, largura, comprimento, base, mx, mz }: tudo acima de `base` dentro do
 * retângulo sai. Até `cabe` vai para a concha; o resto é empurrado para os lados do caminho (mx, mz = para onde ela
 * anda), nunca para trás, senão o canal se tampa sozinho. Devolve o volume que entrou.
 */
export function cavar(areia, p, cabe) {
  const s = Math.sin(p.rumo), c = Math.cos(p.rumo);
  const ml = p.largura / 2, mc = p.comprimento / 2, borda = 0.44;
  const mx = p.mx ?? 0, mz = p.mz ?? 0;
  const alcance = Math.hypot(ml + borda, mc + borda);
  const i0 = Math.max(0, Math.floor(iDe(p.x - alcance))), i1 = Math.min(NX - 1, Math.ceil(iDe(p.x + alcance)));
  const j0 = Math.max(0, Math.floor(jDe(p.z - alcance))), j1 = Math.min(NZ - 1, Math.ceil(jDe(p.z + alcance)));
  let tirado = 0;
  let pesoBorda = 0;
  const beira = [];
  for (let j = j0; j <= j1; j += 1) {
    for (let i = i0; i <= i1; i += 1) {
      const dx = xDe(i) - p.x, dz = zDe(j) - p.z;
      const u = dx * c - dz * s, v = dx * s + dz * c; // u = de lado, v = para a frente
      const au = Math.abs(u), av = Math.abs(v);
      const k = j * NX + i;
      if (au <= ml && av <= mc) {
        const canto = (au / ml) ** 6 * 0.03;
        const base = Math.max(FUNDO, p.base + canto);
        const sai = areia.h[k] - base;
        if (sai > 0) {
          areia.h[k] = base;
          tirado += sai;
          areia.umidade[k] = Math.max(areia.umidade[k], 0.62 * suave(0, 0.2, NIVEL - base));
          acordar(areia, i, j);
        }
      } else if (au <= ml + borda && av <= mc + borda) {
        const fora = Math.max(au - ml, av - mc, 0) / borda;
        const longe = Math.hypot(dx, dz) || 1;
        const lado = 1 - Math.abs(dx * mx + dz * mz) / longe; // 1 = bem ao lado do caminho
        const anda = Math.min(1, Math.hypot(mx, mz));
        const peso = suave(0.08, 0.5, fora) * (1 - suave(0.45, 1, fora)) * (0.35 + acaso(i + areia.passo, j)) * (1 - anda + anda * suave(0.15, 0.6, lado));
        if (peso <= 0) continue;
        beira.push(k, peso);
        pesoBorda += peso;
      }
    }
  }
  tirado *= AREA;
  const entrou = Math.min(tirado, Math.max(0, cabe));
  const sobra = tirado - entrou;
  if (sobra > 0) {
    if (pesoBorda > 0) {
      for (let b = 0; b < beira.length; b += 2) {
        const k = beira[b], dh = (sobra * beira[b + 1]) / pesoBorda / AREA;
        areia.h[k] += dh;
        areia.umidade[k] += (0.5 - areia.umidade[k]) * Math.min(1, dh * 10);
        acordar(areia, k % NX, (k / NX) | 0);
      }
    } else depositar(areia, p.x, p.z, sobra, 0.2);
  }
  if (tirado > 0) areia.mudou = true;
  return { entrou, sobra, tirado };
}

/**
 * A esteira inteira assenta a areia numa rampa lisa e, andando, deixa o desenho das garras.
 * O que desce num ponto sobe em outro debaixo dela: não cava nem amontoa.
 */
export function amassar(areia, x, z, rumo, andado, andando, meiaLargura = 0.1, meio = 0.4) {
  const s = Math.sin(rumo), c = Math.cos(rumo), alcance = meio + 0.05;
  const i0 = Math.max(0, Math.floor(iDe(x - alcance))), i1 = Math.min(NX - 1, Math.ceil(iDe(x + alcance)));
  const j0 = Math.max(0, Math.floor(jDe(z - alcance))), j1 = Math.min(NZ - 1, Math.ceil(jDe(z + alcance)));
  const ks = [], vs = [];
  let topo = 0, todos = 0;
  const cada = (fazer) => {
    for (let j = j0; j <= j1; j += 1) {
      for (let i = i0; i <= i1; i += 1) {
        const dx = xDe(i) - x, dz = zDe(j) - z, v = dx * s + dz * c;
        if (Math.abs(dx * c - dz * s) <= meiaLargura && Math.abs(v) <= meio) fazer(j * NX + i, v);
      }
    }
  };
  cada((k) => { topo += areia.h[k]; todos += 1; });
  const vala = topo / todos - 0.07; // a esteira é comprida: passa por cima de um canal sem tampar
  let sv = 0, sh = 0, svv = 0, svh = 0;
  cada((k, v) => {
    const h = areia.h[k];
    if (h < vala || areia.submersa[k]) return;
    ks.push(k); vs.push(v);
    sv += v; sh += h; svv += v * v; svh += v * h;
  });
  const n = ks.length;
  if (n < 8 || n < todos * 0.85) return; // com um canal embaixo, faz ponte: amassar a beirada derrubaria a areia nele
  const rampa = (svh - (sv * sh) / n) / (svv - (sv * sv) / n || 1), base = (sh - rampa * sv) / n;
  let saldo = 0, maior = 0;
  for (let q = 0; q < n; q += 1) {
    const garra = Math.sin(((andado + vs[q]) / 0.1) * Math.PI * 2) * 0.008;
    let dh = base + rampa * vs[q] + garra - areia.h[ks[q]];
    if (!andando && Math.abs(dh) < 0.022) dh = 0; // parada e já assentada: sossega
    vs[q] = limitar(dh * (andando ? 0.3 : 0.08), -0.012, 0.012);
    saldo += vs[q];
    maior = Math.max(maior, Math.abs(vs[q]));
  }
  if (maior === 0) return;
  for (let q = 0; q < n; q += 1) {
    areia.h[ks[q]] += vs[q] - saldo / n;
    if (maior > 0.004) acordar(areia, ks[q] % NX, (ks[q] / NX) | 0);
  }
  areia.mudou = true;
}

/** A traseira do caminhão empurra para a esquerda o que estiver acima de `base`: o monte anda, a pista fica livre. */
export function empurrar(areia, x, z, meiaLargura, base) {
  const i0 = Math.max(0, Math.floor(iDe(x - 0.06))), i1 = Math.min(NX - 1, Math.ceil(iDe(x + 0.16)));
  const j0 = Math.max(0, Math.floor(jDe(z - meiaLargura))), j1 = Math.min(NZ - 1, Math.ceil(jDe(z + meiaLargura)));
  let andou = 0;
  for (let j = j0; j <= j1; j += 1) {
    for (let i = i0; i <= i1; i += 1) {
      const k = j * NX + i, sobra = (areia.h[k] - base) * 0.35;
      if (sobra <= 0.002) continue;
      const para = Math.max(0, i0 - 1 - Math.floor(acaso(i + areia.passo, j) * 12)); // espalha logo atrás
      if (para >= i) continue;
      areia.h[k] -= sobra; areia.h[j * NX + para] += sobra;
      andou += sobra;
      acordar(areia, i, j); acordar(areia, para, j);
    }
  }
  if (andou > 0) areia.mudou = true;
  return andou;
}

/** Um passo do desmoronamento. Devolve quanta areia andou (serve para o som). */
export function escorrer(areia) {
  const { h, umidade, aspereza, submersa } = areia;
  const troca = areia.ativos;
  areia.ativos = areia.proximos;
  areia.proximos = troca;
  areia.proximos.fill(0);
  areia.passo += 1;
  const volta = areia.passo % 2 === 1;
  const DIAG = Math.SQRT2;
  let andou = 0;

  const par = (k, m, dist, i, j) => {
    const dh = h[k] - h[m];
    const alto = dh > 0 ? k : m;
    // Seca escorre a uns 32°; úmida segura barranco; a margem do canal também, senão ele se fecha.
    const u = umidade[alto];
    const inclina = submersa[alto] ? 1.25 : 0.62 + 0.75 * Math.min(1, u * 1.6);
    const excesso = Math.abs(dh) - inclina * aspereza[alto] * CEL * dist;
    if (excesso <= 0.0004) return;
    const move = Math.min(excesso * 0.22, 0.02);
    if (dh > 0) { h[k] -= move; h[m] += move; } else { h[k] += move; h[m] -= move; }
    const baixo = dh > 0 ? m : k;
    umidade[baixo] += (u - umidade[baixo]) * Math.min(0.5, move * 12);
    andou += move;
    acordar(areia, i, j);
    acordar(areia, m % NX, (m / NX) | 0);
  };

  for (let t = 0; t < LX * LZ; t += 1) {
    const l = volta ? LX * LZ - 1 - t : t;
    if (!areia.ativos[l]) continue;
    const i0 = (l % LX) * LAD, j0 = ((l / LX) | 0) * LAD;
    for (let b = 0; b < LAD; b += 1) {
      const j = volta ? j0 + LAD - 1 - b : j0 + b;
      for (let a = 0; a < LAD; a += 1) {
        const i = volta ? i0 + LAD - 1 - a : i0 + a;
        const k = j * NX + i;
        if (i + 1 < NX) par(k, k + 1, 1, i, j);
        if (j + 1 < NZ) {
          par(k, k + NX, 1, i, j);
          if (i + 1 < NX) par(k, k + NX + 1, DIAG, i, j);
          if (i > 0) par(k, k + NX - 1, DIAG, i, j);
        }
      }
    }
  }
  if (andou > 0) areia.mudou = true;
  return andou;
}

/** A umidade se espalha um pouquinho e o sol seca. Cada chamada cuida de uma fatia das linhas. */
export function secar(areia, dt, fatias = 8) {
  const { umidade: u, submersa } = areia;
  areia.linha = ((areia.linha ?? 0) + 1) % fatias;
  const tempo = dt * fatias;
  for (let j = areia.linha; j < NZ; j += fatias) {
    for (let i = 0; i < NX; i += 1) {
      const k = j * NX + i;
      if (submersa[k]) { u[k] = 1; continue; }
      const m = Math.max(i > 0 ? u[k - 1] : 0, i < NX - 1 ? u[k + 1] : 0, j > 0 ? u[k - NX] : 0, j < NZ - 1 ? u[k + NX] : 0);
      if (m > 0.9) u[k] += (m * 0.94 - u[k]) * Math.min(1, tempo * 1.5);
      u[k] = Math.max(0, u[k] - tempo * 0.012);
    }
  }
  areia.mudou = true;
}
