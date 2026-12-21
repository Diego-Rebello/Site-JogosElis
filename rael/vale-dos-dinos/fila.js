// fila.js — 4 filhotes andando em fila pelo rastro do dino no chão (PURO: sem three e sem DOM).
// Inspirado em Games/ilhas-dos-dragoes/bando.js, simplificado para o chão do Vale dos Dinos.

import { PROFUNDIDADE_LIMITE } from './andar.js';
import * as V from './vale.js';

export const ESPACO_FILA = 2.1;
export const DIST_TELEPORTE = 25;
/** Quem ficou para trás reaparece a esta distância: atrás até da câmera do braquiossauro (13,5 m), fora da vista. */
export const RECUO_FORA_DA_VISTA = 16;
export const PASSO_RASTRO = 0.45;
export const MAX_RASTRO = 300;
export const VEL_FILHOTE = 11;
export const RAIO_FILHOTE = 0.45;
const SEPARACAO_MIN = 1.25;
const PRESSA = 6;            // m/s por metro de atraso: a velocidade sobe e desce aos poucos, sem trancos
const COMECA_A_ANDAR = 0.5;  // m/s; a folga entre os dois não deixa a pose piscar
const PARA_DE_ANDAR = 0.2;
const SALTO_DO_LIDER = 5;    // m num passo só: ele não andou até ali, o rastro velho não serve

export function criarFila() {
  return {
    ordem: [],     // ids na ordem em que entraram
    rastro: [],    // [{ x, z, s }]
    filhotes: {},  // { [id]: { id, x, y, z, rumo, passo, velocidade, andando } }
  };
}

/** Rastro novo, reto, para trás do líder: a fila sempre tem para onde ir, mesmo antes de ele andar. */
function semearRastro(lider) {
  const rad = (lider.rumo * Math.PI) / 180;
  const n = Math.ceil((RECUO_FORA_DA_VISTA + 4 * ESPACO_FILA) / PASSO_RASTRO);
  return Array.from({ length: n + 1 }, (_, i) => {
    const recuo = (n - i) * PASSO_RASTRO;
    return { x: lider.x - Math.sin(rad) * recuo, z: lider.z + Math.cos(rad) * recuo, s: i * PASSO_RASTRO };
  });
}

function atualizarRastro(rastro, lider) {
  if (rastro.length === 0) return semearRastro(lider);
  let ult = rastro[rastro.length - 1];
  let dist = Math.hypot(lider.x - ult.x, lider.z - ult.z);
  if (dist > SALTO_DO_LIDER) return semearRastro(lider);
  if (dist < PASSO_RASTRO) return rastro;
  const ux = (lider.x - ult.x) / dist;
  const uz = (lider.z - ult.z) / dist;
  while (dist >= PASSO_RASTRO) {
    const novo = { x: ult.x + ux * PASSO_RASTRO, z: ult.z + uz * PASSO_RASTRO, s: ult.s + PASSO_RASTRO };
    rastro.push(novo);
    ult = novo;
    dist -= PASSO_RASTRO;
  }
  if (rastro.length > MAX_RASTRO) rastro.splice(0, rastro.length - MAX_RASTRO);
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
  const diff = ((alvo - atual + 540) % 360) - 180;
  return (atual + diff * t + 360) % 360;
}

export function entrarNaFila(fila, id, { x, z, rumo = 0, alturaDoChao = V.alturaDoChao } = {}) {
  if (fila.ordem.includes(id)) return;
  fila.ordem.push(id);
  fila.filhotes[id] = { id, x, y: alturaDoChao(x, z), z, rumo, passo: 0, velocidade: 0, andando: false };
}

export function limparFila(fila) {
  fila.ordem.length = 0;
  fila.filhotes = {};
}

export function passoFila(
  fila,
  lider,
  dt = 0,
  { obstaculos = [], alturaDoChao = V.alturaDoChao, raioDoVale = V.RAIO_DO_VALE } = {},
) {
  if (!fila || !lider) return;
  // O rastro é guardado mesmo sem ninguém na fila: o primeiro filhote já entra andando por onde ele passou.
  fila.rastro = atualizarRastro(fila.rastro, lider);
  if (fila.ordem.length === 0) return;
  const h = Math.max(0, Math.min(0.1, dt));
  if (h <= 0) return;
  const ult = fila.rastro[fila.rastro.length - 1];
  // O fim do rastro acompanha o líder entre um ponto e outro; sem isto o alvo pula de 45 em 45 cm e a fila treme.
  const sLider = ult.s + Math.hypot(lider.x - ult.x, lider.z - ult.z);
  const partida = fila.ordem.map(id => ({ x: fila.filhotes[id].x, z: fila.filhotes[id].z }));

  for (let slot = 0; slot < fila.ordem.length; slot += 1) {
    const f = fila.filhotes[fila.ordem[slot]];

    if (Math.hypot(lider.x - f.x, lider.z - f.z) > DIST_TELEPORTE) {
      const pt = amostrarRastro(fila.rastro, sLider - RECUO_FORA_DA_VISTA - slot * ESPACO_FILA);
      f.x = pt.x;
      f.z = pt.z;
      empurrarLivre(f, obstaculos, alturaDoChao, raioDoVale);
      f.rumo = lider.rumo;
      partida[slot] = { x: f.x, z: f.z };
    }

    const alvo = amostrarRastro(fila.rastro, sLider - (slot + 1) * ESPACO_FILA);
    const dx = alvo.x - f.x;
    const dz = alvo.z - f.z;
    const falta = Math.hypot(dx, dz);
    if (falta > 0.02) {
      const avanco = Math.min(falta, Math.min(VEL_FILHOTE, falta * PRESSA) * h);
      f.x += (dx / falta) * avanco;
      f.z += (dz / falta) * avanco;
      empurrarLivre(f, obstaculos, alturaDoChao, raioDoVale);
    }
  }

  // Separação suave entre filhotes para não empilharem.
  for (let i = 0; i < fila.ordem.length; i += 1) {
    for (let j = i + 1; j < fila.ordem.length; j += 1) {
      const a = fila.filhotes[fila.ordem[i]];
      const b = fila.filhotes[fila.ordem[j]];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const d = Math.hypot(dx, dz);
      if (d >= SEPARACAO_MIN) continue;
      const nx = d > 1e-4 ? dx / d : 1;
      const nz = d > 1e-4 ? dz / d : 0;
      const emp = Math.min(SEPARACAO_MIN - d, 3 * h) * 0.5;
      a.x -= nx * emp;
      a.z -= nz * emp;
      b.x += nx * emp;
      b.z += nz * emp;
      empurrarLivre(a, obstaculos, alturaDoChao, raioDoVale);
      empurrarLivre(b, obstaculos, alturaDoChao, raioDoVale);
    }
  }

  // Pose, rumo e passada saem do que cada um andou de verdade: pé não patina e ninguém marcha no lugar.
  fila.ordem.forEach((id, slot) => {
    const f = fila.filhotes[id];
    const mx = f.x - partida[slot].x;
    const mz = f.z - partida[slot].z;
    const andou = Math.hypot(mx, mz);
    f.velocidade += (andou / h - f.velocidade) * (1 - Math.exp(-12 * h));
    f.andando = f.velocidade > (f.andando ? PARA_DE_ANDAR : COMECA_A_ANDAR);
    if (f.andando && andou > 1e-4) {
      f.rumo = anguloSuave(f.rumo, (Math.atan2(mx, -mz) * 180) / Math.PI, 1 - Math.exp(-10 * h));
    }
    f.passo += andou * 2.2;
    f.y = alturaDoChao(f.x, f.z);
  });
}
