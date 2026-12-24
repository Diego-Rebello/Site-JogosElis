// esculpir.mjs — ferramentas de escultura: volumes que se fundem (campos de distância), malha e tubos. Roda só no Node.
export const mix = (a, b, t) => a + (b - a) * t;
export const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const passo = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const V = {
  soma: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], menos: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vezes: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  ponto: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  tam: a => Math.hypot(a[0], a[1], a[2]), uni: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix: (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)],
};
export const dado = (n) => { let h = Math.imul(n | 0, 374761393) + 668265263 | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

// ---------------------------------------------------------------- volumes
export const junta = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const tira = (a, b, k) => -junta(-a, b, k);
export function cone(x, y, z, a, b, ra, rb) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const t = lim((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz));
  return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t);
}
export function ovo(x, y, z, c, r) {
  const px = x - c[0], py = y - c[1], pz = z - c[2];
  const k0 = Math.hypot(px / r[0], py / r[1], pz / r[2]), k1 = Math.hypot(px / (r[0] * r[0]), py / (r[1] * r[1]), pz / (r[2] * r[2]));
  return k1 < 1e-6 ? -Math.min(...r) : k0 * (k0 - 1) / k1;
}
export const caixa = (x, y, z, c, r, raio) => { const a = Math.abs(x - c[0]) - r[0] + raio, b = Math.abs(y - c[1]) - r[1] + raio, d = Math.abs(z - c[2]) - r[2] + raio; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(d, 0)) + Math.min(Math.max(a, b, d), 0) - raio; };

/** Curva suave que passa pelos pontos (cada ponto pode ter mais números depois do x, y, z). */
export function curva(pontos, n) {
  const m = pontos.length - 1, saida = [];
  for (let i = 0; i <= n; i += 1) {
    const u = i / n * m, k = Math.min(m - 1, Math.floor(u)), t = u - k, p0 = pontos[Math.max(0, k - 1)], p1 = pontos[k], p2 = pontos[k + 1], p3 = pontos[Math.min(m, k + 2)];
    saida.push(p1.map((_, j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t)));
  }
  return saida;
}

// ---------------------------------------------------------------- do volume à malha (surface nets), com os vértices puxados para a superfície exata
export function malhar(campo, min, max, cel) {
  const n = [0, 1, 2].map(i => Math.ceil((max[i] - min[i]) / cel) + 1), B = 8, nb = n.map(v => Math.ceil(v / B));
  const vert = new Map(), pos = [], quads = [];
  const meia = Math.hypot(B, B, B) / 2 * cel * 1.5 + cel;
  const blocos = new Map();
  const S = B + 1, chave = (i, j, k) => i + n[0] * (j + n[1] * k);
  for (let c = 0; c < nb[2]; c += 1) for (let b = 0; b < nb[1]; b += 1) for (let a = 0; a < nb[0]; a += 1) {
    if (Math.abs(campo(min[0] + (a + 0.5) * B * cel, min[1] + (b + 0.5) * B * cel, min[2] + (c + 0.5) * B * cel)) > meia) continue;
    const g = new Float32Array(S * S * S);
    for (let k = 0, q = 0; k < S; k += 1) for (let j = 0; j < S; j += 1) for (let i = 0; i < S; i += 1) g[q++] = campo(min[0] + (a * B + i) * cel, min[1] + (b * B + j) * cel, min[2] + (c * B + k) * cel);
    blocos.set(a + nb[0] * (b + nb[1] * c), { a, b, c, g });
  }
  for (const { a, b, c, g } of blocos.values()) for (let k = 0; k < B; k += 1) for (let j = 0; j < B; j += 1) for (let i = 0; i < B; i += 1) {
    const q = i + S * (j + S * k), v = [g[q], g[q + 1], g[q + S], g[q + S + 1], g[q + S * S], g[q + S * S + 1], g[q + S * S + S], g[q + S * S + S + 1]];
    let m = 0; for (let e = 0; e < 8; e += 1) if (v[e] < 0) m |= 1 << e;
    if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, t = 0;
    for (let e = 0; e < 8; e += 1) for (const d of [1, 2, 4]) { if (e & d) continue; const f = e | d; if ((v[e] < 0) === (v[f] < 0)) continue; const u = v[e] / (v[e] - v[f]); x += (e & 1) + (d === 1 ? u : 0); y += (e >> 1 & 1) + (d === 2 ? u : 0); z += (e >> 2 & 1) + (d === 4 ? u : 0); t += 1; }
    const I = a * B + i, J = b * B + j, K = c * B + k;
    vert.set(chave(I, J, K), pos.length / 3);
    pos.push(min[0] + (I + x / t) * cel, min[1] + (J + y / t) * cel, min[2] + (K + z / t) * cel);
    if (m & 1 ? !(m & 2) : m & 2) quads.push([I, J, K, 0, m & 1]);
    if (m & 1 ? !(m & 4) : m & 4) quads.push([I, J, K, 1, m & 1]);
    if (m & 1 ? !(m & 16) : m & 16) quads.push([I, J, K, 2, m & 1]);
  }
  const idx = [];
  for (const [i, j, k, e, dentro] of quads) {
    const o = e === 0 ? [[0, 0, 0], [0, -1, 0], [0, -1, -1], [0, 0, -1]] : e === 1 ? [[0, 0, 0], [0, 0, -1], [-1, 0, -1], [-1, 0, 0]] : [[0, 0, 0], [-1, 0, 0], [-1, -1, 0], [0, -1, 0]];
    const q = o.map(([a, b, c]) => vert.get(chave(i + a, j + b, k + c)));
    if (q.some(v => v === undefined)) continue;
    if (dentro) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); else idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
  }
  const nor = new Float32Array(pos.length), h = cel * 0.35;
  const grad = (x, y, z) => V.uni([campo(x + h, y, z) - campo(x - h, y, z), campo(x, y + h, z) - campo(x, y - h, z), campo(x, y, z + h) - campo(x, y, z - h)]);
  for (let i = 0; i < pos.length; i += 3) {
    let g;
    for (let v = 0; v < 2; v += 1) { g = grad(pos[i], pos[i + 1], pos[i + 2]); const d = lim(campo(pos[i], pos[i + 1], pos[i + 2]), -cel * 0.5, cel * 0.5); for (let e = 0; e < 3; e += 1) pos[i + e] -= g[e] * d; }
    nor.set(grad(pos[i], pos[i + 1], pos[i + 2]), i);
  }
  return { pos: Float32Array.from(pos), nor, idx: Uint32Array.from(idx) };
}

/** Quanta luz do céu chega (0 a 1), olhando o volume em volta; e quanto é dobra (−) ou quina (+). */
export function sombraDeDobra(campo, p, n, alcance = 0.9) {
  let falta = 0, peso = 1, total = 0;
  for (const f of [0.06, 0.16, 0.36, 0.65, 1]) { const h = alcance * f, d = campo(p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h); falta += peso * Math.max(0, 1 - Math.max(d, 0) / h); total += peso; peso *= 0.82; }
  return lim(1 - falta / total * 1.35, 0.04, 1);
}

/** Tubo ao longo de uma curva; `raio(t)` devolve [largura, altura]. Serve para dedos da asa, chifres, espinhos e garras. */
export function tubo(eixo, raio, { lados = 8, cima = [0, 1, 0], perfil = null } = {}) {
  const n = eixo.length, pos = [], nor = [], uv = [], idx = [], t = [];
  let lado = null;
  for (let i = 0; i < n; i += 1) {
    const T = V.uni(V.menos(eixo[Math.min(n - 1, i + 1)], eixo[Math.max(0, i - 1)]));
    lado = V.uni(lado ? V.menos(lado, V.vezes(T, V.ponto(lado, T))) : V.cruz(cima, T));
    const alto = V.cruz(T, lado), [rl, ra] = raio(i / (n - 1));
    for (let j = 0; j <= lados; j += 1) {
      const a = j / lados * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = perfil ? perfil(a, i / (n - 1)) : 1;
      pos.push(...V.soma(V.soma(eixo[i].slice(0, 3), lado, c * rl * k), alto, s * ra * k));
      nor.push(...V.uni(V.soma(V.vezes(lado, c / Math.max(rl, 1e-3)), alto, s / Math.max(ra, 1e-3))));
      uv.push(j / lados, i / (n - 1)); t.push(i / (n - 1));
    }
  }
  const L = lados + 1;
  for (let i = 0; i < n - 1; i += 1) for (let j = 0; j < lados; j += 1) { const q = i * L + j; idx.push(q, q + L, q + 1, q + 1, q + L, q + L + 1); }
  return { pos, nor, uv, idx, t };
}
/** Confere o lado de fora de uma malha: se as faces estiverem viradas para dentro das normais, desvira. */
export function desvirar(m) {
  let soma = 0;
  for (let i = 0; i < m.idx.length; i += 3) { const p = k => Array.from(m.pos.slice(m.idx[i + k] * 3, m.idx[i + k] * 3 + 3)); const a = p(0); soma += Math.sign(V.ponto(V.cruz(V.menos(p(1), a), V.menos(p(2), a)), Array.from(m.nor.slice(m.idx[i] * 3, m.idx[i] * 3 + 3)))); }
  if (soma < 0) for (let i = 0; i < m.idx.length; i += 3) { const t = m.idx[i + 1]; m.idx[i + 1] = m.idx[i + 2]; m.idx[i + 2] = t; }
  return m;
}
