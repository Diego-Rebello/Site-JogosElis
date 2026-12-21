// fila.js — 4 filhotes andando em fila pelo rastro do dino no chão (PURO: sem three e sem DOM).
// Inspirado em Games/ilhas-dos-dragoes/bando.js, simplificado para o chão do Vale dos Dinos.

import { PROFUNDIDADE_LIMITE } from './andar.js';
import * as V from './vale.js';

export const ESPACO_FILA = 2.1;
export const DIST_TELEPORTE = 25;
export const PASSO_RASTRO = 0.45;
export const MAX_RASTRO = 300;
export const VEL_FILHOTE = 9.5;
export const RAIO_FILHOTE = 0.45;
const SEPARACAO_MIN = 1.25;
const ZONA_MORTA = 0.18;

export function criarFila() {
  return {
    ordem: [],     // ids na ordem em que entraram
    rastro: [],    // [{ x, z, s }]
    filhotes: {},  // { [id]: { id, x, y, z, rumo, passo, andando, sRastro } }
  };
}

function atualizarRastro(rastro, lx, lz) {
  if (rastro.length === 0) return [{ x: lx, z: lz, s: 0 }];
  let ult = rastro[rastro.length - 1];
  let dx = lx - ult.x;
  let dz = lz - ult.z;
  let dist = Math.hypot(dx, dz);
  if (dist < PASSO_RASTRO) return rastro;
  const ux = dx / dist;
  const uz = dz / dist;
  while (dist >= PASSO_RASTRO) {
    const novo = { x: ult.x + ux * PASSO_RASTRO, z: ult.z + uz * PASSO_RASTRO, s: ult.s + PASSO_RASTRO };
    rastro.push(novo);
    ult = novo;
    dist -= PASSO_RASTRO;
  }
  if (rastro.length > MAX_RASTRO) {
    rastro.splice(0, rastro.length - MAX_RASTRO);
  }
  return rastro;
}

function amostrarRastro(rastro, sAlvo) {
  if (rastro.length === 0) return { x: 0, z: 0 };
  if (rastro.length === 1 || sAlvo <= rastro[0].s) return { x: rastro[0].x, z: rastro[0].z };
  const ult = rastro[rastro.length - 1];
  if (sAlvo >= ult.s) return { x: ult.x, z: ult.z };
  let lo = 0;
  let hi = rastro.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (rastro[mid].s <= sAlvo) lo = mid;
    else hi = mid;
  }
  const a = rastro[lo];
  const b = rastro[hi];
  const u = (sAlvo - a.s) / Math.max(1e-4, b.s - a.s);
  return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u };
}

function empurrarLivre(f, obstaculos, alturaDoChao, raioDoVale) {
  for (let i = 0; i < obstaculos.length; i += 1) {
    const o = obstaculos[i];
    const soma = o.raio + RAIO_FILHOTE;
    const dx = f.x - o.x;
    if (Math.abs(dx) >= soma) continue;
    const dz = f.z - o.z;
    if (Math.abs(dz) >= soma) continue;
    const dist = Math.hypot(dx, dz);
    if (dist < soma && dist > 1e-4) {
      const nx = dx / dist;
      const nz = dz / dist;
      f.x = o.x + nx * (soma + 0.02);
      f.z = o.z + nz * (soma + 0.02);
    }
  }
  for (let it = 0; it < 6 && alturaDoChao(f.x, f.z) < PROFUNDIDADE_LIMITE; it += 1) {
    const gx = alturaDoChao(f.x + 0.5, f.z) - alturaDoChao(f.x - 0.5, f.z);
    const gz = alturaDoChao(f.x, f.z + 0.5) - alturaDoChao(f.x, f.z - 0.5);
    const mag = Math.hypot(gx, gz);
    if (mag < 1e-4) break;
    f.x += (gx / mag) * 0.25;
    f.z += (gz / mag) * 0.25;
  }
  const dCentro = Math.hypot(f.x, f.z);
  if (dCentro > raioDoVale - 1) {
    const k = (raioDoVale - 1) / dCentro;
    f.x *= k;
    f.z *= k;
  }
}

function anguloSuave(atual, alvo, t) {
  let diff = ((alvo - atual + 540) % 360) - 180;
  return (atual + diff * t + 360) % 360;
}

export function entrarNaFila(fila, id, { x, z, rumo = 0, alturaDoChao = V.alturaDoChao } = {}) {
  if (fila.ordem.includes(id)) return;
  fila.ordem.push(id);
  const sAtual = fila.rastro.length ? fila.rastro[fila.rastro.length - 1].s : 0;
  fila.filhotes[id] = {
    id,
    x,
    y: alturaDoChao(x, z),
    z,
    rumo,
    passo: 0,
    andando: false,
    sRastro: sAtual,
  };
}

export function limparFila(fila) {
  fila.ordem.length = 0;
  fila.rastro.length = 0;
  fila.filhotes = {};
}

export function passoFila(
  fila,
  lider,
  dt = 0,
  { obstaculos = [], alturaDoChao = V.alturaDoChao, raioDoVale = V.RAIO_DO_VALE } = {},
) {
  if (!fila || !lider || fila.ordem.length === 0) return;
  const h = Math.max(0, Math.min(0.1, dt));
  fila.rastro = atualizarRastro(fila.rastro, lider.x, lider.z);
  const sLider = fila.rastro[fila.rastro.length - 1].s;
  const sMin = fila.rastro[0].s;
  const radLider = (lider.rumo * Math.PI) / 180;
  const fxL = Math.sin(radLider);
  const fzL = -Math.cos(radLider);

  for (let slot = 0; slot < fila.ordem.length; slot += 1) {
    const f = fila.filhotes[fila.ordem[slot]];
    if (!f) continue;

    const sAlvo = Math.max(sMin, sLider - (slot + 1) * ESPACO_FILA);
    const distLider = Math.hypot(lider.x - f.x, lider.z - f.z);

    if (distLider > DIST_TELEPORTE) {
      const recuo = 3.5 + slot * 1.4;
      f.x = lider.x - fxL * recuo;
      f.z = lider.z - fzL * recuo;
      empurrarLivre(f, obstaculos, alturaDoChao, raioDoVale);
      f.y = alturaDoChao(f.x, f.z);
      f.rumo = lider.rumo;
      f.sRastro = sAlvo;
      continue;
    }

    let alvoX;
    let alvoZ;
    if (sLider - (slot + 1) * ESPACO_FILA < sMin) {
      const recuo = (slot + 1) * ESPACO_FILA;
      alvoX = lider.x - fxL * recuo;
      alvoZ = lider.z - fzL * recuo;
    } else {
      const pt = amostrarRastro(fila.rastro, sAlvo);
      alvoX = pt.x;
      alvoZ = pt.z;
    }

    const dx = alvoX - f.x;
    const dz = alvoZ - f.z;
    const distAlvo = Math.hypot(dx, dz);
    const x0 = f.x;
    const z0 = f.z;

    if (distAlvo > ZONA_MORTA) {
      const passoMax = Math.min(distAlvo, VEL_FILHOTE * h);
      f.x += (dx / distAlvo) * passoMax;
      f.z += (dz / distAlvo) * passoMax;
      empurrarLivre(f, obstaculos, alturaDoChao, raioDoVale);
      const rumoAlvo = (Math.atan2(f.x - x0, -(f.z - z0)) * 180) / Math.PI;
      if (Math.hypot(f.x - x0, f.z - z0) > 0.01) {
        f.rumo = anguloSuave(f.rumo, rumoAlvo, 1 - Math.exp(-10 * h));
      }
      f.andando = true;
    } else {
      f.andando = false;
    }

    const andou = Math.hypot(f.x - x0, f.z - z0);
    f.passo += andou * 2.2;
    f.y = alturaDoChao(f.x, f.z);
    f.sRastro = sAlvo;
  }

  // Separação suave entre filhotes para não empilharem.
  for (let i = 0; i < fila.ordem.length; i += 1) {
    for (let j = i + 1; j < fila.ordem.length; j += 1) {
      const a = fila.filhotes[fila.ordem[i]];
      const b = fila.filhotes[fila.ordem[j]];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const d = Math.hypot(dx, dz);
      if (d < SEPARACAO_MIN) {
        const nx = d > 1e-4 ? dx / d : 1;
        const nz = d > 1e-4 ? dz / d : 0;
        const emp = (SEPARACAO_MIN - d) * 0.5;
        a.x -= nx * emp;
        a.z -= nz * emp;
        b.x += nx * emp;
        b.z += nz * emp;
        empurrarLivre(a, obstaculos, alturaDoChao, raioDoVale);
        empurrarLivre(b, obstaculos, alturaDoChao, raioDoVale);
        a.y = alturaDoChao(a.x, a.z);
        b.y = alturaDoChao(b.x, b.z);
      }
    }
  }
}
