// agua.js — a água que corre pela areia (canos virtuais entre quadradinhos vizinhos). Sem three.js.
//
// A mangueira só enche até o nível do laguinho. Como a areia fica acima dele, a caixa nunca inunda:
// a água só vai aonde ele cavar.
import { CEL, LAGO, LARGURA, MORRO, NX as SX, NZ as SZ, PROFUNDIDADE, acordarEm, limitar } from './areia.js';

export const AX = SX / 2;
export const AZ = SZ / 2;
export const L = CEL * 2;
const G = 9;
const PASSO = 1 / 120;
const TAMPA = LAGO.nivel - 0.13;
export const VAZAO = 0.3; // volume por segundo, com a mangueira aberta toda

export const xAgua = i => (i + 0.5) * L - LARGURA / 2;
export const zAgua = j => (j + 0.5) * L - PROFUNDIDADE / 2;

export function criarAgua(areia) {
  const n = AX * AZ;
  const a = {
    d: new Float32Array(n), chao: new Float32Array(n),
    e: new Float32Array(n), r: new Float32Array(n), c: new Float32Array(n), b: new Float32Array(n), // esq., dir., cima, baixo
    vx: new Float32Array(n), vz: new Float32Array(n), nivel: new Float32Array(n), molhado: new Uint8Array(n), guarda: new Uint8Array(n),
    sobra: 0, mangueira: 0, total: 0, noComeco: 0,
  };
  lerChao(a, areia);
  for (let j = 0; j < AZ; j += 1) {
    for (let i = 0; i < AX; i += 1) {
      const dl = Math.hypot((xAgua(i) - LAGO.x) / LAGO.rx, (zAgua(j) - LAGO.z) / LAGO.rz);
      if (dl < 1.1) a.d[j * AX + i] = Math.max(0, LAGO.nivel - a.chao[j * AX + i]);
      if (Math.hypot(xAgua(i) - MORRO.x, zAgua(j) - MORRO.z) < MORRO.topo) { a.d[j * AX + i] = Math.max(0, MORRO.nivel - a.chao[j * AX + i]); a.guarda[j * AX + i] = 1; }
    }
  }
  marcarMolhado(a, areia);
  a.noComeco = a.total;
  nivelar(a);
  return a;
}

function lerChao(a, areia) {
  const { h } = areia;
  for (let j = 0; j < AZ; j += 1) {
    for (let i = 0; i < AX; i += 1) {
      const k = j * 2 * SX + i * 2;
      a.chao[j * AX + i] = (h[k] + h[k + 1] + h[k + SX] + h[k + SX + 1]) * 0.25;
    }
  }
}

export function volumeDeAgua(a) {
  let s = 0;
  for (let k = 0; k < a.d.length; k += 1) s += a.d[k];
  return s * L * L;
}

const K_FONTE = (() => {
  const i = Math.floor((LAGO.x + LARGURA / 2) / L), j = Math.floor((LAGO.z - 0.25 + PROFUNDIDADE / 2) / L);
  return j * AX + i;
})();
export const FONTE = Object.freeze({ x: xAgua(K_FONTE % AX), z: zAgua((K_FONTE / AX) | 0) });

const K_NASCENTE = Math.floor((MORRO.z + PROFUNDIDADE / 2) / L) * AX + Math.floor((MORRO.x + LARGURA / 2) / L);

function umPasso(a, dt) {
  const { d, chao, e, r, c, b, vx, vz } = a;
  // No alto do morro nasce um fiozinho de água, e o laguinho enche de novo. Com água demais solta na caixa, ele espera secar.
  if (chao[K_NASCENTE] + d[K_NASCENTE] < MORRO.nivel - 0.005 && a.total < a.noComeco + 0.22) {
    const nasce = (0.022 * dt) / (L * L) / 9;
    for (let y = -1; y <= 1; y += 1) for (let x = -1; x <= 1; x += 1) d[K_NASCENTE + y * AX + x] += nasce;
  }
  // A mangueira abre mais quanto mais baixo estiver o laguinho.
  const falta = LAGO.nivel - (chao[K_FONTE] + d[K_FONTE]);
  a.mangueira += (limitar(falta * 90, 0, 1) - a.mangueira) * Math.min(1, dt * 3);
  const entra = (VAZAO * a.mangueira * dt) / (L * L) / 9;
  if (entra > 0) for (let y = -1; y <= 1; y += 1) for (let x = -1; x <= 1; x += 1) d[K_FONTE + y * AX + x] += entra;

  const ganho = dt * G * L;
  const atrito = 1 - dt * 0.9;
  for (let j = 0; j < AZ; j += 1) {
    for (let i = 0; i < AX; i += 1) {
      const k = j * AX + i;
      const dk = d[k];
      if (dk <= 0) { e[k] = 0; r[k] = 0; c[k] = 0; b[k] = 0; continue; }
      const s = chao[k] + dk;
      const fe = i > 0 ? Math.max(0, e[k] * atrito + ganho * (s - chao[k - 1] - d[k - 1])) : 0;
      const fr = i < AX - 1 ? Math.max(0, r[k] * atrito + ganho * (s - chao[k + 1] - d[k + 1])) : 0;
      const fc = j > 0 ? Math.max(0, c[k] * atrito + ganho * (s - chao[k - AX] - d[k - AX])) : 0;
      const fb = j < AZ - 1 ? Math.max(0, b[k] * atrito + ganho * (s - chao[k + AX] - d[k + AX])) : 0;
      const soma = fe + fr + fc + fb;
      // Ninguém manda mais água do que tem; lâmina fininha anda devagar.
      const q = soma > 0 ? Math.min(1, (dk * L * L) / (soma * dt)) * Math.min(1, dk / 0.012) : 0;
      e[k] = fe * q; r[k] = fr * q; c[k] = fc * q; b[k] = fb * q;
    }
  }
  const troca = dt / (L * L);
  for (let j = 0; j < AZ; j += 1) {
    for (let i = 0; i < AX; i += 1) {
      const k = j * AX + i;
      const deEsq = i > 0 ? r[k - 1] : 0, deDir = i < AX - 1 ? e[k + 1] : 0;
      const deCima = j > 0 ? b[k - AX] : 0, deBaixo = j < AZ - 1 ? c[k + AX] : 0;
      const antes = d[k];
      const depois = Math.max(0, antes + (deEsq + deDir + deCima + deBaixo - e[k] - r[k] - c[k] - b[k]) * troca);
      d[k] = depois;
      const media = (antes + depois) * 0.5;
      if (media > 0.003) {
        vx[k] = limitar((deEsq - e[k] + r[k] - deDir) * 0.5 / (L * media), -1.5, 1.5);
        vz[k] = limitar((deCima - c[k] + b[k] - deBaixo) * 0.5 / (L * media), -1.5, 1.5);
      } else { vx[k] = 0; vz[k] = 0; }
    }
  }
}

/** A correnteza leva areia para a frente: um canal quase tampado se abre sozinho. O volume de areia não muda. */
function carregar(a, areia, dt) {
  const { h } = areia;
  let levou = false;
  for (let j = 1; j < AZ - 1; j += 1) {
    for (let i = 1; i < AX - 1; i += 1) {
      const k = j * AX + i;
      if (a.d[k] < 0.004) continue;
      const vx = a.vx[k], vz = a.vz[k], v = Math.hypot(vx, vz);
      if (v < 0.06) continue;
      const m = Math.abs(vx) > Math.abs(vz) ? k + Math.sign(vx) : k + Math.sign(vz) * AX;
      const dh = Math.min(0.16 * Math.min(v, 0.6) * dt, 0.002);
      const de = j * 2 * SX + i * 2, para = ((m / AX) | 0) * 2 * SX + (m % AX) * 2;
      if (h[de] < TAMPA || h[para] > h[de]) continue; // só desmancha o que está tampando, sempre ladeira abaixo
      for (const q of [0, 1, SX, SX + 1]) { h[de + q] -= dh; h[para + q] += dh; }
      levou = true;
    }
  }
  // Debaixo d'água somem as costelas que a concha deixa. Só elas: alisar a rampa inteira levaria a margem para dentro.
  const { submersa } = areia;
  for (let w = 0; w < a.d.length; w += 1) {
    if (!a.molhado[w]) continue;
    const k0 = ((w / AX) | 0) * 2 * SX + (w % AX) * 2;
    for (const k of [k0, k0 + 1, k0 + SX, k0 + SX + 1]) {
      for (const p of [2, SX * 2]) {
        if (k < p || k + p >= h.length || !submersa[k - p] || !submersa[k + p]) continue;
        if (Math.abs(h[k + p] - h[k - p]) > 0.03) continue; // pé do barranco: comer aqui derrubaria a margem no canal
        const m = (h[k - p] - 2 * h[k] + h[k + p]) * 0.02;
        if (Math.abs(m) < 0.00002) continue;
        h[k] += 2 * m; h[k - p] -= m; h[k + p] -= m;
        levou = true;
      }
    }
  }
  if (levou) areia.mudou = true;
}

/** A areia bebe a água devagar; onde molhou, a areia muda de cor e amolece. */
function marcarMolhado(a, areia, dt = 0) {
  let total = 0;
  for (let k = 0; k < a.d.length; k += 1) {
    // O laguinho do morro não tem mangueira: enquanto está cheio, não seca.
    if (a.d[k] > 0 && !(a.guarda[k] && a.d[k] > 0.03)) a.d[k] = Math.max(0, a.d[k] - dt * (a.d[k] < 0.012 ? 0.004 : 0.0009));
    total += a.d[k];
    const m = a.d[k] > 0.006 ? 1 : 0;
    if (m === a.molhado[k]) continue;
    a.molhado[k] = m;
    const i = (k % AX) * 2, j = ((k / AX) | 0) * 2, s = j * SX + i;
    areia.submersa[s] = m; areia.submersa[s + 1] = m; areia.submersa[s + SX] = m; areia.submersa[s + SX + 1] = m;
    if (dt > 0) { acordarEm(areia, i, j); acordarEm(areia, i + 1, j + 1); }
  }
  a.total = total * L * L;
}

/**
 * O nível que se desenha. No seco ao lado da água ele continua reto para dentro do barranco, e assim quem
 * recorta a margem é a própria areia, nítida, e não a grade grossa da água. Só o desenho usa: uma vez por quadro basta.
 */
export function nivelar(a) {
  const { d, chao, nivel } = a;
  for (let k = 0; k < d.length; k += 1) nivel[k] = d[k] > 0.004 ? chao[k] + d[k] : -1;
  for (let volta = 0; volta < 2; volta += 1) {
    for (let j = 0; j < AZ; j += 1) {
      for (let i = 0; i < AX; i += 1) {
        const k = j * AX + i;
        if (nivel[k] > -1) continue;
        let s = 0, n = 0;
        const e = i > 0 ? nivel[k - 1] : -1, r = i < AX - 1 ? nivel[k + 1] : -1, c = j > 0 ? nivel[k - AX] : -1, b = j < AZ - 1 ? nivel[k + AX] : -1;
        if (e > -1 && e < 90) { s += e; n += 1; }
        if (r > -1 && r < 90) { s += r; n += 1; }
        if (c > -1 && c < 90) { s += c; n += 1; }
        if (b > -1 && b < 90) { s += b; n += 1; }
        if (n) nivel[k] = 100 + Math.min(s / n, chao[k] + 0.002); // 100 = marcado nesta volta
      }
    }
    for (let k = 0; k < d.length; k += 1) if (nivel[k] >= 90) nivel[k] -= 100;
  }
  for (let k = 0; k < d.length; k += 1) if (nivel[k] === -1) nivel[k] = chao[k] - 1; // bem fundo: não aparece nem no pé do castelo
}

export function correr(a, areia, dt) {
  lerChao(a, areia);
  a.sobra = Math.min(a.sobra + dt, PASSO * 5);
  while (a.sobra >= PASSO) { umPasso(a, PASSO); a.sobra -= PASSO; }
  carregar(a, areia, dt);
  marcarMolhado(a, areia, dt);
}

/** Água num ponto: { fundura, nivel, vx, vz }. */
export function aguaEm(a, x, z) {
  const i = limitar(Math.floor((x + LARGURA / 2) / L), 0, AX - 1), j = limitar(Math.floor((z + PROFUNDIDADE / 2) / L), 0, AZ - 1);
  const k = j * AX + i;
  return { fundura: a.d[k], nivel: a.chao[k] + a.d[k], vx: a.vx[k], vz: a.vz[k] };
}

/** Um empurrão na superfície (concha entrando, barco, bolinha caindo): só faz onda, não cria água. */
export function ondular(a, x, z, forca) {
  const i = Math.floor((x + LARGURA / 2) / L), j = Math.floor((z + PROFUNDIDADE / 2) / L);
  if (i < 2 || j < 2 || i > AX - 3 || j > AZ - 3) return;
  const k = j * AX + i;
  if (a.d[k] < 0.03) return;
  const tira = Math.min(a.d[k] * 0.4, forca);
  const vizinhos = [k - 1, k + 1, k - AX, k + AX].filter(m => a.d[m] > 0.01);
  if (!vizinhos.length) return;
  a.d[k] -= tira;
  for (const m of vizinhos) a.d[m] += tira / vizinhos.length;
}
