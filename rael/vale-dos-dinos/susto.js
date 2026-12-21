// susto.js — sustinho de brincadeira quando o Tiranossauro ruge (D9, seção 4.6 do PLANO-P21).
// PURO: sem three e sem DOM. Ninguém chora, treme ou cai; todo amigo volta ao lugar em até 5 s.

import { PROFUNDIDADE_LIMITE } from './andar.js';
import * as V from './vale.js';

export const RAIO_SUSTO = 12;
export const TEMPO_PULO = 0.3;
export const TEMPO_CORRIDA_MAX = 1.2;
export const TEMPO_RISO = 0.5;
export const TEMPO_VOLTA_MAX = 2.9;
export const TEMPO_TOTAL_MAX = 5.0;

const ANGULOS_FUGA_GRAUS = [0, 25, -25, 50, -50, 75, -75, 110, -110, 150, -150, 180];
const DISTANCIAS_FUGA = [4.5, 3.8, 3.2];

export function criarAmigoSusto({
  id,
  x,
  z,
  rumo = 0,
  raio = 0.9,
  naFila = false,
  noAlto = false,
  escondido = false,
} = {}) {
  return {
    id,
    origemX: x,
    origemZ: z,
    origemRumo: rumo,
    x,
    z,
    rumo,
    raio,
    naFila,
    noAlto,
    escondido,
    fase: 'normal', // normal | pulo | puloCurto | correndo | rindo | voltando
    tFase: 0,
    tTotal: 0,
    puloY: 0,
    olhosGrandes: false,
    rindo: false,
    riu: false,
    atrasoRisoEscondido: 0,
    fugaX: x,
    fugaZ: z,
  };
}

function pontoLivre(px, pz, raio, obstaculos, alturaDoChao, raioDoVale) {
  if (Math.hypot(px, pz) > raioDoVale - 2) return false;
  if (alturaDoChao(px, pz) < PROFUNDIDADE_LIMITE + 0.3) return false;
  for (let i = 0; i < obstaculos.length; i += 1) {
    const o = obstaculos[i];
    if (Math.hypot(px - o.x, pz - o.z) < o.raio + raio + 0.2) return false;
  }
  return true;
}

function segmentoLivre(x0, z0, x1, z1, raio, obstaculos, alturaDoChao, raioDoVale) {
  for (let s = 1; s <= 5; s += 1) {
    const u = s / 5;
    if (!pontoLivre(x0 + (x1 - x0) * u, z0 + (z1 - z0) * u, raio, obstaculos, alturaDoChao, raioDoVale)) {
      return false;
    }
  }
  return true;
}

export function dispararSusto(
  amigos = [],
  {
    x,
    z,
    obstaculos = [],
    alturaDoChao = V.alturaDoChao,
    raioDoVale = V.RAIO_DO_VALE,
    festa = false,
  } = {},
) {
  if (festa) return { riu: false, afetados: [] };
  let riu = false;
  const afetados = [];

  for (let i = 0; i < amigos.length; i += 1) {
    const a = amigos[i];
    if (!a || a.fase !== 'normal') continue;
    const dx = a.x - x;
    const dz = a.z - z;
    const dist = Math.hypot(dx, dz);
    if (dist > RAIO_SUSTO) continue;
    if (a.noAlto) continue;

    if (a.escondido) {
      a.riu = true;
      a.rindo = true;
      a.atrasoRisoEscondido = 0.55;
      riu = true;
      afetados.push(a.id);
      continue;
    }

    if (a.naFila) {
      a.fase = 'puloCurto';
      a.tFase = 0;
      a.tTotal = 0;
      a.olhosGrandes = true;
      a.riu = true;
      a.rindo = false;
      riu = true;
      afetados.push(a.id);
      continue;
    }

    const angBase = dist > 1e-3 ? Math.atan2(dz, dx) : 0;
    let escolhido = null;
    for (const dFuga of DISTANCIAS_FUGA) {
      for (const grau of ANGULOS_FUGA_GRAUS) {
        const ang = angBase + (grau * Math.PI) / 180;
        const fx = a.origemX + Math.cos(ang) * dFuga;
        const fz = a.origemZ + Math.sin(ang) * dFuga;
        if (segmentoLivre(a.origemX, a.origemZ, fx, fz, a.raio, obstaculos, alturaDoChao, raioDoVale)) {
          escolhido = { x: fx, z: fz };
          break;
        }
      }
      if (escolhido) break;
    }

    if (!escolhido) {
      // Sem espaço para correr: apenas pula e ri no lugar, sem entrar em obstáculo.
      a.fase = 'puloCurto';
      a.tFase = 0;
      a.tTotal = 0;
      a.olhosGrandes = true;
      a.riu = true;
      a.rindo = false;
      riu = true;
      afetados.push(a.id);
      continue;
    }

    a.fugaX = escolhido.x;
    a.fugaZ = escolhido.z;
    a.fase = 'pulo';
    a.tFase = 0;
    a.tTotal = 0;
    a.olhosGrandes = true;
    a.rindo = false;
    a.riu = true;
    riu = true;
    afetados.push(a.id);
  }

  return { riu, afetados };
}

/** Põe o amigo num lugar novo (entregue, ou saindo da fila) e encerra a brincadeira. */
export function mudarDeLugar(a, { x, z, rumo = a.rumo }) {
  Object.assign(a, {
    origemX: x, origemZ: z, origemRumo: rumo, x, z, rumo, fugaX: x, fugaZ: z,
    fase: 'normal', tFase: 0, tTotal: 0, puloY: 0, olhosGrandes: false, rindo: false,
  });
}

/** Devolve `comecouARir`: a risadinha toca nesse quadro, depois do susto e não por baixo do rugido. */
export function passoSusto(amigos = [], dt = 0, { xRex = 0, zRex = 0 } = {}) {
  let comecouARir = false;
  const h = Math.max(0, Math.min(0.25, dt));
  for (let i = 0; i < amigos.length; i += 1) {
    const a = amigos[i];
    if (!a || a.fase === 'normal') {
      if (a) {
        a.puloY = 0;
        a.olhosGrandes = false;
        if (a.atrasoRisoEscondido > 0) {
          a.atrasoRisoEscondido = Math.max(0, a.atrasoRisoEscondido - h);
          if (a.atrasoRisoEscondido === 0) comecouARir = true;
        }
      }
      continue;
    }

    a.tFase += h;
    a.tTotal += h;

    if (a.fase === 'puloCurto') {
      const u = Math.min(1, a.tFase / 0.35);
      a.puloY = Math.sin(u * Math.PI) * 0.5;
      if (u >= 0.5 && !a.rindo) comecouARir = true;
      a.rindo = u >= 0.5;
      if (a.tFase >= 0.35) {
        a.fase = 'normal';
        a.puloY = 0;
        a.olhosGrandes = false;
        a.rindo = false;
      }
      continue;
    }

    if (a.fase === 'pulo') {
      const u = Math.min(1, a.tFase / TEMPO_PULO);
      a.puloY = Math.sin(u * Math.PI) * 0.6;
      if (a.tFase >= TEMPO_PULO) {
        a.puloY = 0;
        a.fase = 'correndo';
        a.tFase = 0;
      }
      continue;
    }

    if (a.fase === 'correndo') {
      const u = Math.min(1, a.tFase / TEMPO_CORRIDA_MAX);
      const suave = 1 - (1 - u) * (1 - u);
      a.x = a.origemX + (a.fugaX - a.origemX) * suave;
      a.z = a.origemZ + (a.fugaZ - a.origemZ) * suave;
      a.rumo = (Math.atan2(a.fugaX - a.origemX, -(a.fugaZ - a.origemZ)) * 180) / Math.PI;
      if (u >= 1) {
        a.fase = 'rindo';
        a.tFase = 0;
        a.olhosGrandes = false;
        a.rindo = true;
        comecouARir = true;
        a.rumo = (Math.atan2(xRex - a.x, -(zRex - a.z)) * 180) / Math.PI;
      }
      continue;
    }

    if (a.fase === 'rindo') {
      a.rumo = (Math.atan2(xRex - a.x, -(zRex - a.z)) * 180) / Math.PI;
      if (a.tFase >= TEMPO_RISO) {
        a.fase = 'voltando';
        a.tFase = 0;
        a.rindo = false;
      }
      continue;
    }

    if (a.fase === 'voltando') {
      const u = Math.min(1, a.tFase / TEMPO_VOLTA_MAX);
      a.x = a.fugaX + (a.origemX - a.fugaX) * u;
      a.z = a.fugaZ + (a.origemZ - a.fugaZ) * u;
      a.rumo = (Math.atan2(a.origemX - a.fugaX, -(a.origemZ - a.fugaZ)) * 180) / Math.PI;
      if (u >= 1 || a.tTotal >= TEMPO_TOTAL_MAX) {
        a.x = a.origemX;
        a.z = a.origemZ;
        a.rumo = a.origemRumo;
        a.fase = 'normal';
        a.tFase = 0;
        a.tTotal = 0;
        a.puloY = 0;
        a.olhosGrandes = false;
        a.rindo = false;
      }
    }
  }
  return { comecouARir };
}
