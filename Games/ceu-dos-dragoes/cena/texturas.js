// texturas.js — escamas, placas da barriga e veias da asa, desenhadas na hora (sem arquivo de imagem).
import * as THREE from 'three';

const mix = (a, b, t) => a + (b - a) * t, lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const passo = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const dado = (x, y = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

function textura(dados, l, a, repete = true) {
  const t = new THREE.DataTexture(dados, l, a, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = repete ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
/** De uma altura (0 a 1) para relevo: RG = inclinação, B = o que quiser, A = altura. */
function relevo(alt, l, a, forca, extra, repete = true) {
  const d = new Uint8Array(l * a * 4), em = (x, y) => (repete ? alt[((y + a) % a) * l + (x + l) % l] : alt[lim(y, 0, a - 1) * l + lim(x, 0, l - 1)]);
  for (let y = 0, i = 0; y < a; y += 1) for (let x = 0; x < l; x += 1, i += 4) {
    const dx = (em(x - 1, y) - em(x + 1, y)) * forca, dy = (em(x, y - 1) - em(x, y + 1)) * forca, n = Math.hypot(dx, dy, 1);
    d[i] = (dx / n * 0.5 + 0.5) * 255; d[i + 1] = (dy / n * 0.5 + 0.5) * 255; d[i + 2] = (extra ? extra[y * l + x] : 0) * 255; d[i + 3] = lim(alt[y * l + x]) * 255;
  }
  return textura(d, l, a, repete);
}

/** 8 × 8 escamas em telha, com quilha no meio; a ponta aponta para −v. B = número da escama (para variar a cor). */
export function escamas(N = 512) {
  const alt = new Float32Array(N * N), num = new Float32Array(N * N), F = 8, FILAS = 16;
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
    const u = x / N * F, v = y / N * F; let m = 0, q = 0;
    const f0 = Math.floor(v / F * FILAS);
    for (let f = f0 - 1; f <= f0 + 2; f += 1) {
      const F2 = (f + FILAS) % FILAS, o = F2 % 2 ? 0.5 : 0, c0 = Math.round(u - o), cv = (f + 0.5) * F / FILAS;
      for (let c = c0 - 1; c <= c0 + 1; c += 1) {
        const id = dado(((c + F) % F) + 11, F2 + 5), du = (u - o - c) * (1.02 + id * 0.12), dv = (v - cv) / 0.62; // dv: −1 ponta … +1 raiz
        if (dv < -1.05 || dv > 1.15) continue;
        const larg = 0.56 * (dv < 0 ? Math.sqrt(Math.max(0, 1 - (-dv) ** 2.1)) : 1), e = larg - Math.abs(du); if (e <= 0) continue;
        const borda = passo(0, 0.15, e), h = borda * (0.62 - 0.4 * dv) * (1 - 0.35 * (du / 0.56) ** 2) + 0.12 * passo(0.1, 0, Math.abs(du)) * borda * passo(0.9, -0.2, dv);
        if (h > m) { m = h; q = id; }
      }
    }
    alt[y * N + x] = m * 0.9 + 0.03 * dado(x, y); num[y * N + x] = q;
  }
  return relevo(alt, N, N, N / 34, num);
}

/** Placas largas da barriga: 4 por volta da textura. */
export function placas(L = 256, A = 512) {
  const alt = new Float32Array(L * A), num = new Float32Array(L * A);
  for (let y = 0; y < A; y += 1) for (let x = 0; x < L; x += 1) {
    const u = x / L, v = y / A * 4 + 0.05 * Math.sin(u * 6.283) + 0.025 * Math.sin(u * 18.85 + 1), f = v - Math.floor(v);
    alt[y * L + x] = passo(0, 0.09, f) * (1 - 0.6 * f) * passo(1, 0.985, f) + 0.03 * Math.sin(u * 50 + Math.sin(v * 9)) * f * 0.4; num[y * L + x] = dado(Math.floor(v) % 4, 3);
  }
  return relevo(alt, L, A, 11, num);
}

/** A pele das asas: 5 faixas (uma por painel). R,G = relevo; B = veia (escura e grossa); A = manchas. */
export function veias(L = 1600, A = 640) {
  const c = document.createElement('canvas'); c.width = L; c.height = A; const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#000'; g.fillRect(0, 0, L, A); g.lineCap = 'round'; const F = L / 5; let n = 0; const rr = () => dado(n += 1, 77);
  const ramo = (x, y, dx, dy, comp, w, prof, x0, x1) => {
    let px = x, py = y; const passos = 14;
    for (let i = 0; i < passos; i += 1) {
      dx += (rr() - 0.5) * 0.24; dy += 0.045 + (rr() - 0.5) * 0.1; const l = Math.hypot(dx, dy); dx /= l; dy /= l; const nx = px + dx * comp / passos, ny = py + dy * comp / passos;
      if (nx < x0 + 2 || nx > x1 - 2) return; g.strokeStyle = `rgba(255,255,255,${0.35 + 0.5 * Math.min(1, w / 4)})`; g.lineWidth = Math.max(0.7, w * (1 - i / passos * 0.7)); g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke();
      if (prof < 3 && rr() < 0.42) { const s = rr() < 0.5 ? 1 : -1, a = 0.5 + rr() * 0.5; ramo(nx, ny, dx * Math.cos(a) - s * dy * Math.sin(a), dy * Math.cos(a) + s * dx * Math.sin(a), comp * 0.55, w * 0.55, prof + 1, x0, x1); }
      px = nx; py = ny;
    }
  };
  for (let f = 0; f < 5; f += 1) {
    g.save(); g.beginPath(); g.rect(f * F, 0, F, A); g.clip();
    for (let i = 0; i < 9; i += 1) { const y = A * (0.04 + i * 0.1 + rr() * 0.04); ramo(f * F, y, 0.75, 0.65, F * (0.75 + rr() * 0.3), 4.6 - i * 0.25, 0, f * F, f * F + F); ramo(f * F + F, y + 12, -0.75, 0.65, F * (0.75 + rr() * 0.3), 4.6 - i * 0.25, 0, f * F, f * F + F); }
    g.restore();
  }
  const px = g.getImageData(0, 0, L, A).data, alt = new Float32Array(L * A), veia = new Float32Array(L * A), man = new Float32Array(L * A);
  const suave = (x, y, k) => { const X = Math.floor(x), Y = Math.floor(y), a = passo(0, 1, x - X), b = passo(0, 1, y - Y); return mix(mix(dado(X, Y + k * 999), dado(X + 1, Y + k * 999), a), mix(dado(X, Y + 1 + k * 999), dado(X + 1, Y + 1 + k * 999), a), b); };
  for (let y = 0; y < A; y += 1) for (let x = 0; x < L; x += 1) {
    const i = y * L + x, v = px[i * 4] / 255, ruga = Math.abs(suave(x / 26 + suave(x / 60, y / 60, 5) * 3, y / 90, 1) * 2 - 1); // rugas compridas, no sentido dos dedos
    veia[i] = v; man[i] = suave(x / 70, y / 70, 2) * 0.5 + suave(x / 24, y / 24, 3) * 0.3 + suave(x / 8, y / 8, 4) * 0.2; alt[i] = v * 0.55 + ruga * 0.3 + man[i] * 0.12;
  }
  const t = relevo(alt, L, A, 7, veia, false), d = t.image.data; for (let i = 0; i < man.length; i += 1) d[i * 4 + 3] = man[i] * 255; return t;
}

// ---------- a ilha de perto (tudo emenda nas quatro beiradas) ----------
const volta = (v, n) => ((v % n) + n) % n;
/** Ruído que se repete a cada `n` quadrados. */
const roda = (x, y, n, s) => { const X = Math.floor(x), Y = Math.floor(y), a = passo(0, 1, x - X), b = passo(0, 1, y - Y), x0 = volta(X, n), x1 = volta(X + 1, n), y0 = volta(Y, n) + s * 131, y1 = volta(Y + 1, n) + s * 131; return mix(mix(dado(x0, y0), dado(x1, y0), a), mix(dado(x0, y1), dado(x1, y1), a), b); };

/** Pedra rachada: blocos inclinados, fendas fundas e camadas deitadas. B = abrigo da luz (fenda escura); A = altura. */
export function rocha(N = 512) {
  const alt = new Float32Array(N * N), fenda = new Float32Array(N * N);
  const blocos = (x, y, nx, ny, s) => { // camadas deitadas, cortadas por fraturas quase retas; umas fundas, outras só um risco. Devolve [altura, fenda 0..1]
    const Y = Math.floor(y), l = volta(Y, ny) + s * 97, fy = y - Y, X = x + dado(l, 7) * nx + (fy - 0.5) * (dado(l, 8) - 0.5) * 0.5, beira = k => k + (dado(volta(k, nx), l) - 0.5) * 0.7, funda = k => dado(volta(k, nx) + 60, l) ** 2;
    let k = Math.floor(X); if (X < beira(k)) k -= 1; else if (X > beira(k + 1)) k += 1; const e = X - beira(k), d = beira(k + 1) - X, id = volta(k, nx), lb = volta(Y + 1, ny) + s * 97, risco = (dist, larg, forca) => 1 - forca * passo(larg, 0, dist);
    const h = dado(id + 90, l) * 0.7 + (e / (e + d) - 0.5) * (dado(id + 130, l) - 0.5) * 0.9 + (fy - 0.5) * (dado(id + 170, l) - 0.3) * 0.7;
    return [h, risco(e, 0.09, 0.25 + 0.75 * funda(k)) * risco(d, 0.05, 0.25 + 0.75 * funda(k + 1)) * risco(fy, 0.12, 0.3 + 0.6 * dado(l, 9)) * risco(1 - fy, 0.05, 0.3 + 0.6 * dado(lb, 9))];
  };
  for (let y = 0, i = 0; y < N; y += 1) for (let x = 0; x < N; x += 1, i += 1) {
    const u = x / N, v = y / N, wx = u + (roda(u * 6, v * 6, 6, 1) - 0.5) * 0.03 + (roda(u * 40, v * 40, 40, 2) - 0.5) * 0.012, wy = v + (roda(u * 6, v * 6, 6, 3) - 0.5) * 0.03 + (roda(u * 40, v * 40, 40, 4) - 0.5) * 0.012;
    const [h1, f1] = blocos(wx * 5, wy * 5, 5, 5, 1), [h2, f2] = blocos(wx * 15, wy * 17, 15, 17, 2);
    let c = 0, a = 0.5; for (let o = 0, n = 10; o < 4; o += 1, n *= 2, a *= 0.55) { const r = 1 - Math.abs(roda(wx * n, wy * n, n, 10 + o) * 2 - 1); c += r * r * a; }
    const cam = wy * 9 + roda(u * 5, v * 5, 5, 20) * 0.35, deg = passo(0.05, 0.3, cam - Math.floor(cam)) * (1 - 0.5 * (cam - Math.floor(cam))), g1 = f1, g2 = f2;
    alt[i] = lim((0.08 + h1 * 0.42 + h2 * 0.17 + c * 0.11 + deg * 0.2) * (0.6 + 0.4 * g1) * (0.82 + 0.18 * g2)); fenda[i] = lim((0.5 + 0.5 * g1) * (0.72 + 0.28 * g2) * (0.76 + 0.28 * deg) * (0.66 + 0.3 * h1 + 0.4 * c));
  }
  return relevo(alt, N, N, N / 42, fenda);
}

/** Capim visto de cima: milhares de riscos curtos, em tufos. B = tom da folha; A = altura. */
export function capim(N = 512) {
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = 'rgb(20,60,0)'; g.fillRect(0, 0, N, N); g.lineCap = 'round';
  const F = 11000; for (let i = 0; i < F; i += 1) {
    const k = i / F, x = dado(i, 401) * N, y = dado(i, 402) * N, tufo = roda(x / N * 9, y / N * 9, 9, 40), a = roda(x / N * 7, y / N * 7, 7, 41) * 9 + (dado(i, 403) - 0.5) * 1.9, l = (7 + 13 * dado(i, 404)) * (0.6 + tufo * 0.7), dx = Math.cos(a) * l, dy = Math.sin(a) * l, h = 30 + 215 * k * (0.45 + 0.55 * tufo);
    g.strokeStyle = `rgb(${h | 0},${(40 + 190 * dado(i, 405)) | 0},0)`; g.lineWidth = 1.2 + 1.5 * dado(i, 406);
    for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { if (x + ox < -24 || x + ox > N + 24 || y + oy < -24 || y + oy > N + 24) continue; g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + dx * 0.5 - dy * 0.15, y + oy + dy * 0.5 + dx * 0.15, x + ox + dx, y + oy + dy); g.stroke(); }
  }
  const px = g.getImageData(0, 0, N, N).data, alt = new Float32Array(N * N), tom = new Float32Array(N * N); for (let i = 0; i < alt.length; i += 1) { alt[i] = px[i * 4] / 255; tom[i] = px[i * 4 + 1] / 255; }
  return relevo(alt, N, N, 1.6, tom);
}

/** Um tufo de folhas recortado. R = tom, G = fundura (0 no miolo escuro), A = recorte. */
export function folhagem(N = 256) {
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }), F = 720;
  for (let i = 0; i < F; i += 1) {
    const k = i / F, a = dado(i, 501) * 6.283, r = Math.sqrt(dado(i, 502)) * N * 0.4 * (0.8 + 0.2 * Math.sin(a * 5 + 1)), x = N / 2 + Math.cos(a) * r, y = N / 2 + Math.sin(a) * r, l = N * (0.024 + 0.02 * dado(i, 503)), t = a + (dado(i, 504) - 0.5) * 2.2;
    g.save(); g.translate(x, y); g.rotate(t); g.fillStyle = `rgb(${(70 + 180 * dado(i, 505)) | 0},${(70 + 185 * k) | 0},0)`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * 0.62, l, 0); g.quadraticCurveTo(0, l * 0.62, -l, 0); g.fill(); g.restore();
  }
  const px = g.getImageData(0, 0, N, N).data, d = new Uint8Array(N * N * 4); for (let i = 0; i < d.length; i += 4) { const a = px[i + 3]; d[i] = a ? px[i] : 150; d[i + 1] = a ? px[i + 1] : 150; d[i + 3] = a; }
  return textura(d, N, N, false);
}
