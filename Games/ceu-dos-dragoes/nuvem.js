// nuvem.js — a "areia" deste jogo: uma grade de nuvem que se junta e se fura. Só cálculo, sem tela. Ela se repete para os lados (x e z).
export const NX = 160, NY = 44, NZ = 160, CELULA = 18, LADO = NX * CELULA, ALTO = NY * CELULA, BASE = 70;
const mix = (a, b, t) => a + (b - a) * t, lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), volta = (i, n) => ((i % n) + n) % n;
export const suave = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const dado = (a, b = 0, c = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1440670441) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); h = Math.imul(h ^ h >>> 15, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

/** O passeio: uma volta fechada pelo cânion. `t` de 0 a 1. */
export function caminho(t) {
  const a = t * Math.PI * 2, r = 860 + 130 * Math.sin(3 * a + 0.6) + 60 * Math.sin(5 * a);
  return [Math.cos(a) * r, 385 + 45 * Math.sin(2 * a + 1) + 22 * Math.sin(5 * a), Math.sin(a) * r];
}

export function criarCeu() {
  return { dens: new Float32Array(NX * NY * NZ), dados: new Uint8Array(NX * NY * NZ * 4), forma: null, tau: null, mudou: new Uint8Array(NZ), furada: new Uint8Array(NZ), luzVelha: 0, base: null, versao: 0 };
}
function mexer(ceu, x, y, z, R, f) {
  let saiu = 0; const i0 = Math.floor((x - R) / CELULA + NX / 2), i1 = Math.ceil((x + R) / CELULA + NX / 2), j0 = Math.max(0, Math.floor((y - R - BASE) / CELULA)), j1 = Math.min(NY - 1, Math.ceil((y + R - BASE) / CELULA)), k0 = Math.floor((z - R) / CELULA + NZ / 2), k1 = Math.ceil((z + R) / CELULA + NZ / 2);
  for (let k = k0; k <= k1; k += 1) for (let j = j0; j <= j1; j += 1) for (let i = i0; i <= i1; i += 1) {
    const d = Math.hypot((i + 0.5 - NX / 2) * CELULA - x, (j + 0.5) * CELULA + BASE - y, (k + 0.5 - NZ / 2) * CELULA - z) / R; if (d >= 1) continue;
    const kk = volta(k, NZ), id = volta(i, NX) + NX * (j + NY * kk), v = ceu.dens[id], n = f(v, d, R); if (n === v) continue; saiu += v - n; ceu.dens[id] = n; ceu.dados[id * 4] = n * 255; ceu.mudou[kk] = 1; if (n < v) ceu.furada[kk] = 1;
  }
  return saiu;
}
/** Junta uma bola de nuvem. A borda é macia, mas não mais larga que umas três células. */
export const juntar = (ceu, x, y, z, R) => mexer(ceu, x, y, z, R, (v, d) => Math.max(v, lim((1 - d) * R / 62)));
/** Fura: tira nuvem em volta do ponto. */
export const furar = (ceu, x, y, z, R) => mexer(ceu, x, y, z, R, (v, d) => v * suave(0.5, 1, d));

/** Fura aos poucos, durante o jogo: `quanto` (0 a 1) é a parte que sai nesta vez. Devolve quanta nuvem saiu. */
export function abrir(ceu, x, y, z, R, quanto = 1) { const saiu = mexer(ceu, x, y, z, R, (v, d) => { const n = v * mix(1, suave(0.5, 1, d), quanto); return n < 0.012 ? 0 : n; }); if (saiu > 0.05) ceu.luzVelha = NZ * 2; return saiu; }

/**
 * Junta nuvem aos poucos, durante o jogo. Entra na forma guardada (o que for furado depois volta a ela) e refaz, em volta, a distância que a tela usa
 * para pular o vazio: até 18 células, mais longe do que ela pula de uma vez.
 */
export function crescer(ceu, x, y, z, R, quanto = 1) {
  y = lim(y, BASE + R * 0.8, BASE + ALTO - R * 1.2); const entrou = -mexer(ceu, x, y, z, R, (v, d) => { const a = lim((1 - d) * R / 50); return a > v ? v + (a - v) * quanto : v; }); if (entrou < 0.02) return 0;
  const r = R / CELULA, C = Math.ceil(r) + 18, i0 = Math.floor(x / CELULA + NX / 2), j0 = Math.floor((y - BASE) / CELULA), k0 = Math.floor(z / CELULA + NZ / 2), { dados, dens, forma } = ceu;
  for (let k = -C; k <= C; k += 1) { const kk = volta(k0 + k, NZ); ceu.mudou[kk] = 1;
    for (let j = Math.max(0, j0 - C); j <= Math.min(NY - 1, j0 + C); j += 1) for (let i = -C; i <= C; i += 1) { const q = volta(i0 + i, NX) + NX * (j + NY * kk), D = Math.max(0, Math.floor((Math.sqrt(i * i + (j - j0) ** 2 + k * k) - r - 1) * 1.5)) * 4; if (dados[q * 4 + 2] > D) dados[q * 4 + 2] = D; if (forma && dens[q] > forma[q]) forma[q] = dens[q]; } }
  ceu.luzVelha = NZ * 2; ceu.versao += 1; return entrou;
}

/** Depois de chover, a nuvem que ela juntou se desmancha: volta aos poucos ao céu de antes (`ceu.base`). Assim o céu guardado nunca entope. */
export function desmanchar(ceu, x, y, z, R, quanto) {
  const { dens, forma, base, dados } = ceu, C = Math.ceil(R / CELULA), i0 = Math.floor(x / CELULA + NX / 2), j0 = Math.floor((y - BASE) / CELULA), k0 = Math.floor(z / CELULA + NZ / 2); if (!base) return;
  for (let k = -C; k <= C; k += 1) { const kk = volta(k0 + k, NZ); for (let j = Math.max(0, j0 - C); j <= Math.min(NY - 1, j0 + C); j += 1) for (let i = -C; i <= C; i += 1) {
    const q = volta(i0 + i, NX) + NX * (j + NY * kk), alvo = base[q] / 255; if (forma[q] <= alvo + 0.004) continue; const d = Math.hypot(i, (j - j0) * 0.8, k) / C; if (d >= 1) continue;
    forma[q] = Math.max(alvo, forma[q] - quanto * (1 - d * d) * (0.3 + forma[q])); if (dens[q] > forma[q]) { dens[q] = forma[q]; dados[q * 4] = dens[q] * 255; ceu.mudou[kk] = 1; } } }
  ceu.luzVelha = NZ * 2; ceu.versao += 1;
}

/** Uma nuvem alta: bolas grandes, com bolas menores nascendo na casca delas, mais para cima, como um cúmulo de verdade. */
function torre(ceu, x, z, larg, alto, n, base = 150) {
  const filhas = (cx, cy, cz, r, prof, s) => {
    juntar(ceu, cx, cy, cz, r); if (prof === 0 || r < 58) return;
    const quantas = 5 + Math.floor(dado(s, 1) * 3);
    for (let i = 0; i < quantas; i += 1) { const a = dado(s, i, 2) * 6.283, e = mix(-0.35, 1.25, dado(s, i, 3)), q = r * mix(0.45, 0.68, dado(s, i, 4)), d = r * 0.78; filhas(cx + Math.cos(a) * Math.cos(e) * d, Math.max(base, cy + Math.sin(e) * d), cz + Math.sin(a) * Math.cos(e) * d, q, prof - 1, s * 31 + i * 7 + 1); }
  };
  const andares = Math.max(2, Math.round(alto / (larg * 0.52)));
  for (let i = 0; i < andares; i += 1) { const f = i / (andares - 1 || 1), r = larg * mix(1, 0.56, f) * mix(0.88, 1.1, dado(n, i, 5)), a = dado(n, i, 6) * 6.283, d = larg * 0.42 * (1 - f * 0.5); filhas(x + Math.cos(a) * d, base + 40 + f * alto, z + Math.sin(a) * d, r, 2, n * 97 + i * 13); }
}

export function montarCanion(ceu) {
  // paredes dos dois lados do passeio
  for (let i = 0; i < 46; i += 1) {
    const t = i / 46, [x, , z] = caminho(t), [x2, , z2] = caminho(t + 0.004), l = Math.hypot(x2 - x, z2 - z), nx = (z2 - z) / l, nz = -(x2 - x) / l, lado = i % 2 ? 1 : -1;
    if (dado(i, 40) < 0.2 || (lado < 0 ? t > 0.68 && t < 0.75 : t > 0.71 && t < 0.74)) continue; // vãos: por eles se vê o mar e o sol
    const larg = mix(80, 150, dado(i, 41)), longe = 150 + larg * 1.12 + dado(i, 43) * 130; torre(ceu, x + nx * longe * lado, z + nz * longe * lado, larg, mix(140, 560, dado(i, 42) ** 1.3), i + 1);
  }
  for (let i = 0; i < 26; i += 1) torre(ceu, (dado(i, 50) - 0.5) * LADO, (dado(i, 51) - 0.5) * LADO, mix(60, 130, dado(i, 52)), mix(60, 420, dado(i, 53) ** 1.6), i + 200, mix(130, 210, dado(i, 54)));
  // fiapos baixos, por onde o mar aparece e some
  for (let i = 0; i < 95; i += 1) { const x = (dado(i, 60) - 0.5) * LADO, z = (dado(i, 61) - 0.5) * LADO, y = mix(140, 235, dado(i, 62)); for (let k = 0; k < 4; k += 1) juntar(ceu, x + (dado(i, k, 63) - 0.5) * 150, y + (dado(i, k, 65) - 0.5) * 24, z + (dado(i, k, 64) - 0.5) * 150, mix(44, 74, dado(i, k, 66))); }
  // o corredor fica livre
  for (let i = 0; i < 420; i += 1) { const [x, y, z] = caminho(i / 420); furar(ceu, x, y, z, 128); }
  // retalhos soltos, que sobraram do corte, somem
  const { dens } = ceu, visto = new Uint8Array(dens.length), fila = new Int32Array(dens.length);
  for (let q = 0; q < dens.length; q += 1) {
    if (visto[q] || dens[q] < 0.4) continue; let n = 1; fila[0] = q; visto[q] = 1;
    for (let c = 0; c < n; c += 1) { const v = fila[c], i = v % NX, j = Math.floor(v / NX) % NY, k = Math.floor(v / NX / NY); for (const w of [volta(i + 1, NX) - i, volta(i - 1, NX) - i, j + 1 < NY ? NX : 0, j > 0 ? -NX : 0, (volta(k + 1, NZ) - k) * NX * NY, (volta(k - 1, NZ) - k) * NX * NY]) { const t = v + w; if (!visto[t] && dens[t] >= 0.4) { visto[t] = 1; fila[n] = t; n += 1; } } }
    if (n < 220) for (let c = 0; c < n; c += 1) dens[fila[c]] = 0;
  }
}

/**
 * Prepara o que a tela precisa, por célula: densidade, sol que chega (0 a 1), distância até a nuvem mais perto (em meias células) e céu que se vê para cima.
 * O sol é varrido fatia por fatia, do lado de onde ele vem: rápido, e a sombra fica mais macia quanto mais longe.
 */
export function iluminar(ceu, sol) {
  const { dens, dados } = ceu, eixoX = Math.abs(sol[0]) > Math.abs(sol[2]), n = NX, s = eixoX ? sol[0] : sol[2], o = eixoX ? sol[2] : sol[0], sinal = s > 0 ? 1 : -1, dL = o / Math.abs(s), dY = sol[1] / Math.abs(s), passo = Math.hypot(1, dL, dY) * CELULA;
  const tau = new Float32Array(dens.length); ceu.tau = tau; ceu.forma = dens.slice(); const id = (a, j, b) => (eixoX ? a + NX * (j + NY * b) : b + NX * (j + NY * a));
  for (let r = 0; r < 2 * n; r += 1) {
    const a = volta(sinal > 0 ? n - 1 - r : r, n), ant = volta(a + sinal, n);
    for (let j = 0; j < NY; j += 1) for (let b = 0; b < n; b += 1) {
      const y = j + dY, l = b + dL, y0 = Math.floor(y), l0 = Math.floor(l), fy = y - y0, fl = l - l0; let v = 0;
      for (let q = 0; q < 2; q += 1) { const Y = y0 + q; if (Y >= NY) continue; const w = q ? fy : 1 - fy, k0 = id(ant, Y, volta(l0, n)), k1 = id(ant, Y, volta(l0 + 1, n)); v += w * ((1 - fl) * (tau[k0] + dens[k0] * passo) + fl * (tau[k1] + dens[k1] * passo)); }
      tau[id(a, j, b)] = v;
    }
  }
  const dist = new Uint8Array(dens.length).fill(255); for (let i = 0; i < dens.length; i += 1) if (dens[i] > 0.004) dist[i] = 0;
  for (let v = 0; v < 2; v += 1) for (const d of [1, -1]) for (let c = 0; c < NZ; c += 1) for (let b = 0; b < NY; b += 1) for (let a = 0; a < NX; a += 1) {
    const i = d > 0 ? a : NX - 1 - a, j = d > 0 ? b : NY - 1 - b, k = d > 0 ? c : NZ - 1 - c, q = i + NX * (j + NY * k); let m = dist[q]; if (m === 0) continue;
    m = Math.min(m, dist[volta(i - d, NX) + NX * (j + NY * k)] + 1, dist[i + NX * (j + NY * volta(k - d, NZ))] + 1); if (j - d >= 0 && j - d < NY) m = Math.min(m, dist[i + NX * (j - d + NY * k)] + 1); dist[q] = m;
  }
  for (let k = 0; k < NZ; k += 1) for (let i = 0; i < NX; i += 1) { let c = 0; for (let j = NY - 1; j >= 0; j -= 1) { const q = i + NX * (j + NY * k), p = q * 4; dados[p] = dens[q] * 255; dados[p + 1] = Math.exp(-tau[q] * 0.009) * 255; dados[p + 2] = Math.min(255, dist[q] * 4); c = c * 0.93 + dens[q] * CELULA; dados[p + 3] = Math.exp(-c * 0.0085) * 255; } }
}
/**
 * A ronda: refaz a luz uma fatia por vez, na ordem em que o sol atravessa o céu, e fecha devagar o que foi furado.
 * A nuvem volta à forma de antes em `FECHA` segundos. Nunca passa dela, então a distância guardada continua valendo.
 */
export const FECHA = 150;
export function criarRonda(ceu, sol) {
  const s = sol[2], sinal = s > 0 ? 1 : -1, dL = sol[0] / Math.abs(s), dY = sol[1] / Math.abs(s), passo = Math.hypot(1, dL, dY) * CELULA, visto = new Float64Array(NZ); let a = 0;
  if (Math.abs(sol[0]) > Math.abs(sol[2])) throw new Error('a ronda anda em z: o sol precisa vir mais de z que de x');
  return function rondar(fatias, agora) {
    const { dens, dados, tau, forma } = ceu; let mexeu = false;
    for (let n = 0; n < fatias; n += 1) {
      a = volta(a - sinal, NZ); const ini = a * NX * NY, dt = Math.min(20, agora - visto[a]); visto[a] = agora;
      if (ceu.furada[a]) { let falta = false; const c = dt / FECHA; for (let q = ini; q < ini + NX * NY; q += 1) { const v = dens[q], f = forma[q]; if (v < f) { dens[q] = Math.min(f, v + c * (0.25 + v)); dados[q * 4] = dens[q] * 255; falta = true; } } ceu.furada[a] = falta ? 1 : 0; ceu.mudou[a] = 1; if (falta) ceu.luzVelha = Math.max(ceu.luzVelha, 1); }
      if (ceu.luzVelha <= 0) continue; ceu.luzVelha -= 1; mexeu = true;
      const ant = volta(a + sinal, NZ) * NX * NY;
      for (let j = 0; j < NY; j += 1) {
        const y = j + dY, y0 = Math.floor(y), fy = y - y0;
        for (let b = 0; b < NX; b += 1) {
          const l = b + dL, l0 = Math.floor(l), fl = l - l0, x0 = volta(l0, NX), x1 = x0 + 1 === NX ? 0 : x0 + 1; let v = 0;
          if (y0 < NY) { const e = ant + NX * y0; v += (1 - fy) * ((1 - fl) * (tau[e + x0] + dens[e + x0] * passo) + fl * (tau[e + x1] + dens[e + x1] * passo)); }
          if (y0 + 1 < NY) { const e = ant + NX * (y0 + 1); v += fy * ((1 - fl) * (tau[e + x0] + dens[e + x0] * passo) + fl * (tau[e + x1] + dens[e + x1] * passo)); }
          const q = ini + NX * j + b; tau[q] = v; dados[q * 4 + 1] = Math.exp(-v * 0.009) * 255;
        }
      }
      for (let i = 0; i < NX; i += 1) { let c = 0; for (let j = NY - 1; j >= 0; j -= 1) { const q = ini + NX * j + i; c = c * 0.93 + dens[q] * CELULA; dados[q * 4 + 3] = Math.exp(-c * 0.0085) * 255; } }
      ceu.mudou[a] = 1;
    }
    return mexeu;
  };
}
/** Quanto sol chega num ponto (0 a 1), com a média das células em volta. */
export function solEm(ceu, x, y, z) {
  const X = x / CELULA + NX / 2 - 0.5, Y = lim((y - BASE) / CELULA - 0.5, 0, NY - 1.001), Z = z / CELULA + NZ / 2 - 0.5, i = Math.floor(X), j = Math.floor(Y), k = Math.floor(Z); let v = 0;
  for (let e = 0; e < 8; e += 1) { const a = e & 1, b = e >> 1 & 1, c = e >> 2; v += (a ? X - i : 1 - X + i) * (b ? Y - j : 1 - Y + j) * (c ? Z - k : 1 - Z + k) * ceu.dados[(volta(i + a, NX) + NX * (j + b + NY * volta(k + c, NZ))) * 4 + 1]; }
  return v / 255;
}
export const densidadeEm = (ceu, x, y, z) => { const j = Math.floor((y - BASE) / CELULA); return j < 0 || j >= NY ? 0 : ceu.dens[volta(Math.floor(x / CELULA + NX / 2), NX) + NX * (j + NY * volta(Math.floor(z / CELULA + NZ / 2), NZ))]; };
