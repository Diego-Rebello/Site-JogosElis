// bando.js — movimento do bando de 7 filhotes em fila pelo rastro e em V (PURO: sem three.js).

import { DISTANCIA_TELEPORTE } from './companhia.js';
import { ESPACO_NA_FILA, ORDEM_DOS_FILHOTES, posicaoNoV } from './ilha-parte3.js';
import { alturaDoTerreno, ilhaMaisProxima } from './mundo.js';

export { DISTANCIA_TELEPORTE };

export const PASSO_RASTRO = 0.5;
export const MAX_PONTOS_RASTRO = 400;
export const VELOCIDADE_FILA = 26;
export const VELOCIDADE_POUSO = 20;
export const DISTANCIA_MINIMA_BANDO = 1.5;
export const SUAVIZACAO_V = 0.4;
export const RAIO_MEIA_LUA = 5;

const SEPARACAO_ALVO = 1.6;
const GRAU = Math.PI / 180;

const finito = (v, fallback = 0) => (Number.isFinite(v) ? v : fallback);

/** Converte `posicao.direcao` (graus, 0 = norte = -z) para `giro` do modelo 3D (`sin(g), cos(g)`). */
export function giroDaDirecao(direcao = 0) {
  return Math.PI - (finito(direcao, 0) * Math.PI) / 180;
}

/** Piso seguro para voo (reaproveita a regra de `companhia.js`: chão + 1,2 m, ou + 6 m na Floresta). */
export function pisoSeguro(x, z, chao = alturaDoTerreno, folgaNormal = 1.2) {
  const chaoNum = finito(chao(x, z), 0);
  const chaoSeguro = Math.max(0, chaoNum);
  let folga = folgaNormal;
  if (chao === alturaDoTerreno) {
    const prox = ilhaMaisProxima(x, z);
    if (prox.ilha?.id === 'floresta' && prox.d <= 1.05) {
      folga = 6;
    }
  }
  return chaoSeguro + folga;
}

function pontoInicial(inicio, ordem, esp, idx) {
  const especifico = inicio?.[esp];
  if (especifico && Number.isFinite(especifico.x) && Number.isFinite(especifico.z)) {
    return {
      x: especifico.x,
      y: finito(especifico.y, 0),
      z: especifico.z,
      giro: finito(especifico.giro, 0),
      pose: especifico.pose ?? 'sentado',
    };
  }
  const baseX = finito(inicio?.x, 0);
  const baseY = finito(inicio?.y, 0);
  const baseZ = finito(inicio?.z, 0);
  const giro = finito(inicio?.giro, 0);
  const ang = giro + Math.PI + ((idx - (ordem.length - 1) / 2) * 0.45);
  const dist = 3 + Math.floor(idx / 2) * 2.2;
  return {
    x: baseX + Math.sin(ang) * dist,
    y: baseY,
    z: baseZ + Math.cos(ang) * dist,
    giro,
    pose: inicio?.pose ?? 'sentado',
  };
}

/**
 * Cria o estado transitório do bando dos 7 filhotes.
 * `ordem`: lista das 7 espécies na ordem em que chocaram.
 * `inicio`: mapa `{ [especie]: { x, y, z, giro?, pose? } }` ou um ponto base `{ x, y, z, giro? }`.
 */
export function criarBando(ordem = ORDEM_DOS_FILHOTES, inicio = {}) {
  const listaOrdem = Array.isArray(ordem) && ordem.length > 0 ? [...ordem] : [...ORDEM_DOS_FILHOTES];
  const filhotes = {};
  listaOrdem.forEach((esp, idx) => {
    const p = pontoInicial(inicio, listaOrdem, esp, idx);
    filhotes[esp] = {
      especie: esp,
      x: p.x,
      y: p.y,
      z: p.z,
      giro: p.giro,
      pose: p.pose,
      sRastro: 0,
    };
  });
  return {
    ordem: listaOrdem,
    rastro: [],
    filhotes,
  };
}

function atualizarRastro(rastro, lx, ly, lz) {
  if (!Array.isArray(rastro) || rastro.length === 0) {
    return [{ x: lx, y: ly, z: lz, s: 0 }];
  }
  const saida = rastro.slice();
  let ult = saida[saida.length - 1];
  let dx = lx - ult.x;
  let dy = ly - ult.y;
  let dz = lz - ult.z;
  let dist = Math.hypot(dx, dy, dz);
  if (dist < PASSO_RASTRO) {
    return saida;
  }
  const ux = dx / dist;
  const uy = dy / dist;
  const uz = dz / dist;
  let percorrido = PASSO_RASTRO;
  while (percorrido <= dist + 1e-6) {
    const novo = {
      x: ult.x + ux * percorrido,
      y: ult.y + uy * percorrido,
      z: ult.z + uz * percorrido,
      s: ult.s + PASSO_RASTRO,
    };
    saida.push(novo);
    ult = novo;
    dist -= PASSO_RASTRO;
    percorrido = PASSO_RASTRO;
  }
  if (saida.length > MAX_PONTOS_RASTRO) {
    return saida.slice(saida.length - MAX_PONTOS_RASTRO);
  }
  return saida;
}

function amostrarRastro(rastro, sAlvo) {
  const prim = rastro[0];
  const ult = rastro[rastro.length - 1];
  if (rastro.length === 1) {
    return { x: prim.x, y: prim.y, z: prim.z, tx: 0, ty: 0, tz: 1 };
  }
  if (sAlvo <= prim.s) {
    const seg = rastro[1];
    const d = Math.hypot(seg.x - prim.x, seg.y - prim.y, seg.z - prim.z) || 1;
    return {
      x: prim.x,
      y: prim.y,
      z: prim.z,
      tx: (seg.x - prim.x) / d,
      ty: (seg.y - prim.y) / d,
      tz: (seg.z - prim.z) / d,
    };
  }
  if (sAlvo >= ult.s) {
    const ant = rastro[rastro.length - 2];
    const d = Math.hypot(ult.x - ant.x, ult.y - ant.y, ult.z - ant.z) || 1;
    return {
      x: ult.x,
      y: ult.y,
      z: ult.z,
      tx: (ult.x - ant.x) / d,
      ty: (ult.y - ant.y) / d,
      tz: (ult.z - ant.z) / d,
    };
  }
  let lo = 0;
  let hi = rastro.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (rastro[mid].s <= sAlvo) lo = mid;
    else hi = mid;
  }
  const a = rastro[lo];
  const b = rastro[hi];
  const span = Math.max(1e-6, b.s - a.s);
  const u = Math.max(0, Math.min(1, (sAlvo - a.s) / span));
  const d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) || 1;
  return {
    x: a.x + (b.x - a.x) * u,
    y: a.y + (b.y - a.y) * u,
    z: a.z + (b.z - a.z) * u,
    tx: (b.x - a.x) / d,
    ty: (b.y - a.y) / d,
    tz: (b.z - a.z) / d,
  };
}

/** Distância pelo rastro entre a líder e o filhote `especie` (m). */
export function distanciaNaFila(bando, especie) {
  const f = bando?.filhotes?.[especie];
  const rastro = bando?.rastro;
  if (!f || !Array.isArray(rastro) || rastro.length === 0) return 0;
  const sLider = rastro[rastro.length - 1].s;
  return Math.max(0, sLider - finito(f.sRastro, sLider));
}

function separarPares(filhotes, ordem, retidos, chao, emChao) {
  const moveis = ordem.filter(esp => filhotes[esp] && !retidos?.[esp]);
  for (let it = 0; it < 3; it += 1) {
    for (let i = 0; i < moveis.length; i += 1) {
      for (let j = i + 1; j < moveis.length; j += 1) {
        const a = filhotes[moveis[i]];
        const b = filhotes[moveis[j]];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dz = b.z - a.z;
        const d3 = Math.hypot(dx, dy, dz);
        if (d3 < SEPARACAO_ALVO) {
          const dHoriz = Math.hypot(dx, dz);
          let ux;
          let uz;
          if (dHoriz > 1e-4) {
            ux = dx / dHoriz;
            uz = dz / dHoriz;
          } else {
            const ang = ((i * 7 + j * 13) % 12) * ((Math.PI * 2) / 12);
            ux = Math.cos(ang);
            uz = Math.sin(ang);
          }
          const emp = (SEPARACAO_ALVO - dHoriz) * 0.5 + 0.05;
          if (emp > 0) {
            a.x -= ux * emp;
            a.z -= uz * emp;
            b.x += ux * emp;
            b.z += uz * emp;
          }
        }
      }
    }
  }
  for (const esp of moveis) {
    const f = filhotes[esp];
    f.x = finito(f.x, 0);
    f.z = finito(f.z, 0);
    const minimo = emChao || f.pose === 'sentado'
      ? Math.max(0, finito(chao(f.x, f.z), 0))
      : pisoSeguro(f.x, f.z, chao);
    f.y = Math.max(minimo, finito(f.y, minimo));
    f.giro = finito(f.giro, 0);
  }
}

/**
 * Atualiza um passo do bando nos modos `'fila'`, `'v'` ou `'pousar'`.
 * `retidos`: mapa `{ [especie]: { x, y, z, giro?, pose? } }` para filhotes parados fora da formação.
 */
export function passoDoBando(bando, lider, dt = 0, {
  modo = 'fila',
  chao = alturaDoTerreno,
  giro = null,
  retidos = null,
  destinos = null,
} = {}) {
  if (!bando || !lider) return bando;
  const dtLimpo = Math.max(0, Math.min(0.1, finito(dt, 0)));
  const lx = finito(lider.x, 0);
  const lz = finito(lider.z, 0);
  const ly = finito(lider.y, Math.max(0, finito(chao(lx, lz), 0)));
  const giroLider = Number.isFinite(giro) ? giro : giroDaDirecao(lider.direcao ?? 0);
  const fxL = Math.sin(giroLider);
  const fzL = Math.cos(giroLider);

  const ordem = bando.ordem ?? ORDEM_DOS_FILHOTES;
  const rastro = modo === 'fila'
    ? atualizarRastro(bando.rastro, lx, ly, lz)
    : (Array.isArray(bando.rastro) ? bando.rastro : []);
  // No V, cada filhote anda junto com ela e só a diferença até o lugar dele é suavizada: sem isto, a
  // 24 m/s o V inteiro ficaria 10 m atrás do desenho (e no meio da câmera).
  const avancoLider = lider.modo !== 'chao' ? finito(lider.velocidade, 0) * dtLimpo : 0;
  const subidaLider = lider.modo !== 'chao' ? finito(lider.vy, 0) * dtLimpo : 0;
  const primRastro = rastro[0] ?? { x: lx, y: ly, z: lz, s: 0 };
  const ultRastro = rastro[rastro.length - 1] ?? primRastro;
  const sLider = ultRastro.s;
  const dirInicio = rastro.length >= 2
    ? (() => {
      const a = rastro[0];
      const b = rastro[1];
      const d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) || 1;
      return { x: (b.x - a.x) / d, y: (b.y - a.y) / d, z: (b.z - a.z) / d };
    })()
    : { x: fxL, y: 0, z: fzL };

  const novosFilhotes = {};
  let slotFila = 0;

  ordem.forEach((esp, idx) => {
    const atual = bando.filhotes?.[esp] ?? pontoInicial({ x: lx, y: ly, z: lz, giro: giroLider }, ordem, esp, idx);
    const ret = retidos?.[esp];
    if (ret) {
      novosFilhotes[esp] = {
        ...atual,
        x: finito(ret.x, atual.x),
        y: finito(ret.y, atual.y),
        z: finito(ret.z, atual.z),
        giro: finito(ret.giro, atual.giro),
        pose: ret.pose ?? atual.pose ?? 'planando',
      };
      return;
    }

    if (modo === 'fila') {
      const sAlvo = sLider - (slotFila + 1) * ESPACO_NA_FILA;
      slotFila += 1;

      const distLider = Math.hypot(lx - atual.x, ly - atual.y, lz - atual.z);
      if (distLider > DISTANCIA_TELEPORTE) {
        const sSnap = Math.max(primRastro.s, sAlvo);
        const pSnap = amostrarRastro(rastro, sSnap);
        const nx = pSnap.x - (sAlvo < primRastro.s ? dirInicio.x * (primRastro.s - sAlvo) : 0);
        const nz = pSnap.z - (sAlvo < primRastro.s ? dirInicio.z * (primRastro.s - sAlvo) : 0);
        const ny = Math.max(pisoSeguro(nx, nz, chao), pSnap.y);
        novosFilhotes[esp] = {
          ...atual,
          x: nx,
          y: ny,
          z: nz,
          giro: Math.hypot(pSnap.tx, pSnap.tz) > 1e-3 ? Math.atan2(pSnap.tx, pSnap.tz) : giroLider,
          pose: 'voando',
          sRastro: sSnap,
        };
        return;
      }

      let sCur = Math.max(primRastro.s, Math.min(sLider, finito(atual.sRastro, primRastro.s)));
      const maxAvanco = VELOCIDADE_FILA * dtLimpo;
      let tx;
      let ty;
      let tz;
      if (sAlvo <= primRastro.s) {
        const recuo = primRastro.s - sAlvo;
        tx = primRastro.x - dirInicio.x * recuo;
        ty = Math.max(pisoSeguro(tx, primRastro.z - dirInicio.z * recuo, chao), primRastro.y - dirInicio.y * recuo);
        tz = primRastro.z - dirInicio.z * recuo;
        sCur = primRastro.s;
      } else {
        const ds = sAlvo - sCur;
        if (Math.abs(ds) <= maxAvanco) sCur = sAlvo;
        else sCur += Math.sign(ds) * maxAvanco;
        const pt = amostrarRastro(rastro, sCur);
        tx = pt.x;
        tz = pt.z;
        ty = Math.max(pisoSeguro(tx, tz, chao), pt.y);
      }

      const dx = tx - atual.x;
      const dy = ty - atual.y;
      const dz = tz - atual.z;
      const distAlvo = Math.hypot(dx, dy, dz);
      const passo = distAlvo > 1e-4 ? Math.min(distAlvo, maxAvanco) : 0;
      const razao = distAlvo > 1e-4 ? passo / distAlvo : 0;
      const nx = atual.x + dx * razao;
      const nz = atual.z + dz * razao;
      const ny = Math.max(pisoSeguro(nx, nz, chao), atual.y + dy * razao);
      const gi = Math.hypot(dx, dz) > 0.05 ? Math.atan2(dx, dz) : (Math.hypot(fxL, fzL) > 1e-3 ? giroLider : atual.giro);
      const pose = distAlvo < 1.2 && (lider.velocidade ?? 0) > 18 ? 'planando' : 'voando';

      novosFilhotes[esp] = {
        ...atual,
        x: nx,
        y: ny,
        z: nz,
        giro: gi,
        pose,
        sRastro: sCur,
      };
      return;
    }

    if (modo === 'v') {
      if (lider.modo === 'chao') {
        const ang = giroLider + Math.PI + ((idx - (ordem.length - 1) / 2) * (24 * GRAU));
        const tx = lx + Math.sin(ang) * RAIO_MEIA_LUA;
        const tz = lz + Math.cos(ang) * RAIO_MEIA_LUA;
        const ty = Math.max(0, finito(chao(tx, tz), 0));
        const dx = tx - atual.x;
        const dy = ty - atual.y;
        const dz = tz - atual.z;
        const distAlvo = Math.hypot(dx, dy, dz);
        const maxPasso = VELOCIDADE_POUSO * dtLimpo;
        const passo = distAlvo > 1e-4 ? Math.min(distAlvo, maxPasso) : 0;
        const razao = distAlvo > 1e-4 ? passo / distAlvo : 0;
        const nx = atual.x + dx * razao;
        const nz = atual.z + dz * razao;
        const pousou = distAlvo <= 0.8;
        const ny = pousou ? Math.max(0, finito(chao(nx, nz), 0)) : Math.max(Math.max(0, finito(chao(nx, nz), 0)), atual.y + dy * razao);
        // Se ela anda, eles andam atrás (sentados, deslizariam pela grama).
        const andando = pousou && dtLimpo > 0 && passo / dtLimpo > 0.8;
        const gi = pousou && !andando
          ? Math.atan2(lx - nx, lz - nz)
          : (Math.hypot(dx, dz) > 0.02 ? Math.atan2(dx, dz) : atual.giro);
        novosFilhotes[esp] = {
          ...atual,
          x: nx,
          y: ny,
          z: nz,
          giro: gi,
          pose: pousou ? (andando ? 'andando' : 'sentado') : 'voando',
        };
        return;
      }

      const alvoV = posicaoNoV({ x: lx, y: ly, z: lz }, giroLider, idx);
      const ty = Math.max(pisoSeguro(alvoV.x, alvoV.z, chao), alvoV.y);
      const distLider = Math.hypot(lx - atual.x, ly - atual.y, lz - atual.z);
      if (distLider > DISTANCIA_TELEPORTE) {
        novosFilhotes[esp] = {
          ...atual,
          x: alvoV.x,
          y: ty,
          z: alvoV.z,
          giro: giroLider,
          pose: 'voando',
        };
        return;
      }
      const alpha = dtLimpo > 0 ? 1 - Math.exp(-dtLimpo / SUAVIZACAO_V) : 0;
      const ax = atual.x + fxL * avancoLider;
      const ay = atual.y + subidaLider;
      const az = atual.z + fzL * avancoLider;
      const nx = ax + (alvoV.x - ax) * alpha;
      const nz = az + (alvoV.z - az) * alpha;
      const ny = Math.max(pisoSeguro(nx, nz, chao), ay + (ty - ay) * alpha);
      // Olha para onde anda de verdade; quase parado, olha para onde ela olha.
      const mx = nx - atual.x;
      const mz = nz - atual.z;
      const gi = Math.hypot(mx, mz) > 2 * dtLimpo + 1e-4 ? Math.atan2(mx, mz) : giroLider;
      const pose = idx % 2 === 1 && Math.hypot(alvoV.x - nx, alvoV.z - nz) < 3 ? 'planando' : 'voando';
      novosFilhotes[esp] = {
        ...atual,
        x: nx,
        y: ny,
        z: nz,
        giro: gi,
        pose,
      };
      return;
    }

    // modo === 'pousar'
    const dest = destinos?.[esp] ?? { x: atual.x, z: atual.z };
    const tx = finito(dest.x, atual.x);
    const tz = finito(dest.z, atual.z);
    const ty = Math.max(0, finito(dest.y ?? chao(tx, tz), 0));
    const dx = tx - atual.x;
    const dy = ty - atual.y;
    const dz = tz - atual.z;
    const distAlvo = Math.hypot(dx, dy, dz);
    const maxPasso = VELOCIDADE_POUSO * dtLimpo;
    const passo = distAlvo > 1e-4 ? Math.min(distAlvo, maxPasso) : 0;
    const razao = distAlvo > 1e-4 ? passo / distAlvo : 0;
    const nx = atual.x + dx * razao;
    const nz = atual.z + dz * razao;
    const pousou = distAlvo <= 0.6;
    const pisoLocal = pousou || Math.hypot(tx - nx, tz - nz) < 4
      ? Math.max(0, finito(chao(nx, nz), 0))
      : pisoSeguro(nx, nz, chao);
    const ny = pousou ? Math.max(0, finito(chao(nx, nz), 0)) : Math.max(pisoLocal, atual.y + dy * razao);
    const gi = pousou && Number.isFinite(dest.giro)
      ? dest.giro
      : (Math.hypot(dx, dz) > 0.05 ? Math.atan2(dx, dz) : atual.giro);
    novosFilhotes[esp] = {
      ...atual,
      x: nx,
      y: ny,
      z: nz,
      giro: gi,
      pose: pousou ? 'sentado' : 'voando',
    };
  });

  const emChao = modo === 'pousar' || (modo === 'v' && lider.modo === 'chao');
  separarPares(novosFilhotes, ordem, retidos, chao, emChao);

  return {
    ordem,
    rastro,
    filhotes: novosFilhotes,
  };
}
