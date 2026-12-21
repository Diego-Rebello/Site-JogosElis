// caminho.js — grade de 2 m e busca A* para as pegadas douradas da ajuda (PURO: sem three e sem DOM).

import { PROFUNDIDADE_LIMITE } from './andar.js';
import * as V from './vale.js';

export const PASSO_GRADE = 2;
export const MEIO_GRADE = 110;
const LADO = Math.floor((MEIO_GRADE * 2) / PASSO_GRADE) + 1; // 111
const TOTAL = LADO * LADO;

const VIZINHOS = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2],
];

const paraCelula = (v) => Math.max(0, Math.min(LADO - 1, Math.round((v + MEIO_GRADE) / PASSO_GRADE)));
const paraMundo = (c) => c * PASSO_GRADE - MEIO_GRADE;
const idx = (ix, iz) => iz * LADO + ix;

export function criarGradeCaminho(
  obstaculos = [],
  { podeAgua = false, alturaDoChao = V.alturaDoChao, raioDoVale = V.RAIO_DO_VALE } = {},
) {
  const bloqueado = new Uint8Array(TOTAL);

  for (let iz = 0; iz < LADO; iz += 1) {
    const z = paraMundo(iz);
    for (let ix = 0; ix < LADO; ix += 1) {
      const x = paraMundo(ix);
      if (Math.hypot(x, z) > raioDoVale - 1) {
        bloqueado[idx(ix, iz)] = 1;
        continue;
      }
      if (!podeAgua && alturaDoChao(x, z) < PROFUNDIDADE_LIMITE) {
        bloqueado[idx(ix, iz)] = 1;
      }
    }
  }

  for (let i = 0; i < obstaculos.length; i += 1) {
    const o = obstaculos[i];
    const r = o.raio + 0.9;
    const x0 = paraCelula(o.x - r);
    const x1 = paraCelula(o.x + r);
    const z0 = paraCelula(o.z - r);
    const z1 = paraCelula(o.z + r);
    for (let iz = z0; iz <= z1; iz += 1) {
      const z = paraMundo(iz);
      for (let ix = x0; ix <= x1; ix += 1) {
        const x = paraMundo(ix);
        if (Math.hypot(x - o.x, z - o.z) < r) {
          bloqueado[idx(ix, iz)] = 1;
        }
      }
    }
  }

  return { lado: LADO, bloqueado };
}

function celulaLivreMaisPerto(grade, ix0, iz0) {
  if (!grade.bloqueado[idx(ix0, iz0)]) return [ix0, iz0];
  for (let r = 1; r <= 8; r += 1) {
    for (let dz = -r; dz <= r; dz += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        if (Math.abs(dx) !== r && Math.abs(dz) !== r) continue;
        const ix = ix0 + dx;
        const iz = iz0 + dz;
        if (ix < 0 || ix >= LADO || iz < 0 || iz >= LADO) continue;
        if (!grade.bloqueado[idx(ix, iz)]) return [ix, iz];
      }
    }
  }
  return null;
}

class HeapMin {
  constructor() {
    this.nos = [];
    this.prioridades = [];
  }

  get tamanho() {
    return this.nos.length;
  }

  inserir(no, p) {
    const { nos, prioridades } = this;
    nos.push(no);
    prioridades.push(p);
    let i = nos.length - 1;
    while (i > 0) {
      const pai = (i - 1) >> 1;
      if (prioridades[pai] <= prioridades[i]) break;
      [nos[pai], nos[i]] = [nos[i], nos[pai]];
      [prioridades[pai], prioridades[i]] = [prioridades[i], prioridades[pai]];
      i = pai;
    }
  }

  retirar() {
    const { nos, prioridades } = this;
    const topo = nos[0];
    const ultimo = nos.pop();
    const ultimaP = prioridades.pop();
    if (nos.length > 0) {
      nos[0] = ultimo;
      prioridades[0] = ultimaP;
      let i = 0;
      const n = nos.length;
      while (true) {
        let menor = i;
        const esq = i * 2 + 1;
        const dir = esq + 1;
        if (esq < n && prioridades[esq] < prioridades[menor]) menor = esq;
        if (dir < n && prioridades[dir] < prioridades[menor]) menor = dir;
        if (menor === i) break;
        [nos[i], nos[menor]] = [nos[menor], nos[i]];
        [prioridades[i], prioridades[menor]] = [prioridades[menor], prioridades[i]];
        i = menor;
      }
    }
    return topo;
  }
}

function heuristica(ax, az, bx, bz) {
  const dx = Math.abs(ax - bx);
  const dz = Math.abs(az - bz);
  return Math.max(dx, dz) + (Math.SQRT2 - 1) * Math.min(dx, dz);
}

/**
 * Busca A* sobre a grade de 2 m. Se não encontrar caminho, devolve linha reta `[de, para]`.
 */
export function calcularCaminho(grade, de, para) {
  const reta = [{ x: de.x, z: de.z }, { x: para.x, z: para.z }];
  if (!grade?.bloqueado) return reta;

  const inicio = celulaLivreMaisPerto(grade, paraCelula(de.x), paraCelula(de.z));
  const fim = celulaLivreMaisPerto(grade, paraCelula(para.x), paraCelula(para.z));
  if (!inicio || !fim) return reta;

  const idInicio = idx(inicio[0], inicio[1]);
  const idFim = idx(fim[0], fim[1]);
  if (idInicio === idFim) return reta;

  const gScore = new Float32Array(TOTAL);
  gScore.fill(Infinity);
  const veioDe = new Int32Array(TOTAL);
  veioDe.fill(-1);
  const fechado = new Uint8Array(TOTAL);

  gScore[idInicio] = 0;
  const fila = new HeapMin();
  fila.inserir(idInicio, heuristica(inicio[0], inicio[1], fim[0], fim[1]));

  let achou = false;
  while (fila.tamanho > 0) {
    const atual = fila.retirar();
    if (atual === idFim) {
      achou = true;
      break;
    }
    if (fechado[atual]) continue;
    fechado[atual] = 1;

    const ax = atual % LADO;
    const az = (atual - ax) / LADO;
    const gAtual = gScore[atual];

    for (let v = 0; v < VIZINHOS.length; v += 1) {
      const [dx, dz, custo] = VIZINHOS[v];
      const nx = ax + dx;
      const nz = az + dz;
      if (nx < 0 || nx >= LADO || nz < 0 || nz >= LADO) continue;
      const prox = idx(nx, nz);
      if (fechado[prox] || grade.bloqueado[prox]) continue;
      // Evita cortar quina por dentro de obstáculo.
      if (dx !== 0 && dz !== 0 && (grade.bloqueado[idx(ax + dx, az)] || grade.bloqueado[idx(ax, az + dz)])) continue;
      const tent = gAtual + custo;
      if (tent < gScore[prox]) {
        veioDe[prox] = atual;
        gScore[prox] = tent;
        fila.inserir(prox, tent + heuristica(nx, nz, fim[0], fim[1]));
      }
    }
  }

  if (!achou) return reta;

  const pontos = [];
  let cur = idFim;
  while (cur !== -1) {
    const cx = cur % LADO;
    const cz = (cur - cx) / LADO;
    pontos.push({ x: paraMundo(cx), z: paraMundo(cz) });
    if (cur === idInicio) break;
    cur = veioDe[cur];
  }
  pontos.reverse();
  if (pontos.length > 0) {
    pontos[0] = { x: de.x, z: de.z };
    pontos[pontos.length - 1] = { x: para.x, z: para.z };
  }
  return pontos;
}

/**
 * Amostra até `maximo` pegadas alternadas ao longo do caminho.
 */
export function amostrarPegadas(pontos, { espaco = 1.9, maximo = 24 } = {}) {
  if (!Array.isArray(pontos) || pontos.length < 2) return [];
  const acum = [0];
  let total = 0;
  for (let i = 1; i < pontos.length; i += 1) {
    total += Math.hypot(pontos[i].x - pontos[i - 1].x, pontos[i].z - pontos[i - 1].z);
    acum.push(total);
  }
  if (total < 1.2) return [];

  const n = Math.min(maximo, Math.max(1, Math.floor(total / espaco)));
  const passoReal = total / (n + 1);
  const pegadas = [];
  let seg = 1;

  for (let i = 1; i <= n; i += 1) {
    const distAlvo = i * passoReal;
    while (seg < acum.length - 1 && acum[seg] < distAlvo) seg += 1;
    const a = pontos[seg - 1];
    const b = pontos[seg];
    const comp = Math.max(1e-4, acum[seg] - acum[seg - 1]);
    const u = Math.max(0, Math.min(1, (distAlvo - acum[seg - 1]) / comp));
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const mag = Math.hypot(dx, dz) || 1;
    const tx = dx / mag;
    const tz = dz / mag;
    const lado = i % 2 ? 0.5 : -0.5;
    pegadas.push({
      x: a.x + dx * u + tz * lado,
      z: a.z + dz * u - tx * lado,
      angulo: Math.atan2(-tx, -tz),
      lado,
    });
  }
  return pegadas;
}

/**
 * Tira os cantos do caminho da grade: liga cada ponto ao mais distante que dá para ver, sem encostar em nada.
 * O começo pode estar colado numa pedra (o filhote escondido), por isso a folga de lá não conta.
 */
export function suavizarCaminho(pontos, obstaculos = [], raio = 0.45) {
  if (pontos.length < 3) return pontos;
  const inicio = pontos[0];
  const livre = (a, b) => obstaculos.every((o) => {
    const minimo = Math.min(o.raio + raio, Math.hypot(o.x - inicio.x, o.z - inicio.z) - 0.02);
    return distPontoSegmento(o.x, o.z, a.x, a.z, b.x, b.z) >= minimo;
  });
  const saida = [inicio];
  let i = 0;
  while (i < pontos.length - 1) {
    let j = pontos.length - 1;
    while (j > i + 1 && !livre(pontos[i], pontos[j])) j -= 1;
    saida.push(pontos[j]);
    i = j;
  }
  return saida;
}

function bloquearCaminho(bloqueado, pontos, inicio, { margem = 3.0, raioInicio = 5.0 } = {}) {
  for (let i = 0; i < pontos.length; i += 1) {
    const p = pontos[i];
    if (Math.hypot(p.x - inicio.x, p.z - inicio.z) <= raioInicio) continue;
    const x0 = paraCelula(p.x - margem);
    const x1 = paraCelula(p.x + margem);
    const z0 = paraCelula(p.z - margem);
    const z1 = paraCelula(p.z + margem);
    for (let iz = z0; iz <= z1; iz += 1) {
      const z = paraMundo(iz);
      for (let ix = x0; ix <= x1; ix += 1) {
        const x = paraMundo(ix);
        if (Math.hypot(x - p.x, z - p.z) <= margem) {
          bloqueado[idx(ix, iz)] = 1;
        }
      }
    }
  }
}

/**
 * Calcula 3 rastros a partir de `inicio` até cada ponto em `fins`, sem se cruzarem fora de `raioInicio`.
 */
export function calcularRastrosSemCruzar(grade, inicio, fins, { margem = 3.0, raioInicio = 5.0 } = {}) {
  const bloqueadoTemp = grade?.bloqueado ? new Uint8Array(grade.bloqueado) : null;
  const gradeTemp = bloqueadoTemp ? { lado: grade.lado, bloqueado: bloqueadoTemp } : null;
  const rastros = [];

  for (let i = 0; i < fins.length; i += 1) {
    const fim = fins[i];
    const pts = calcularCaminho(gradeTemp, inicio, fim);
    rastros.push(pts);
    if (bloqueadoTemp && i < fins.length - 1) {
      bloquearCaminho(bloqueadoTemp, pts, inicio, { margem, raioInicio });
    }
  }
  return rastros;
}

function distPontoSegmento(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const l2 = dx * dx + dz * dz;
  const t = l2 > 1e-8 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

function orient(ax, az, bx, bz, cx, cz) {
  return (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
}

function segmentosCruzam(a, b, c, d) {
  const o1 = orient(a.x, a.z, b.x, b.z, c.x, c.z);
  const o2 = orient(a.x, a.z, b.x, b.z, d.x, d.z);
  const o3 = orient(c.x, c.z, d.x, d.z, a.x, a.z);
  const o4 = orient(c.x, c.z, d.x, d.z, b.x, b.z);
  return (o1 * o2 < 0) && (o3 * o4 < 0);
}

/**
 * Confere se dois rastros diferentes se cruzam ou chegam perto demais (< `distMin`) fora de `raioInicio`.
 */
export function rastrosSeCruzam(rastros, { raioInicio = 4.5, distMin = 1.6 } = {}) {
  if (!Array.isArray(rastros) || rastros.length < 2) return false;
  const inicio = rastros[0]?.[0];
  if (!inicio) return false;

  for (let i = 0; i < rastros.length; i += 1) {
    for (let j = i + 1; j < rastros.length; j += 1) {
      const ra = rastros[i];
      const rb = rastros[j];
      for (let sa = 1; sa < ra.length; sa += 1) {
        const a0 = ra[sa - 1];
        const a1 = ra[sa];
        if (Math.hypot((a0.x + a1.x) * 0.5 - inicio.x, (a0.z + a1.z) * 0.5 - inicio.z) < raioInicio) continue;
        for (let sb = 1; sb < rb.length; sb += 1) {
          const b0 = rb[sb - 1];
          const b1 = rb[sb];
          if (Math.hypot((b0.x + b1.x) * 0.5 - inicio.x, (b0.z + b1.z) * 0.5 - inicio.z) < raioInicio) continue;
          if (segmentosCruzam(a0, a1, b0, b1)) return true;
          if (distPontoSegmento(a1.x, a1.z, b0.x, b0.z, b1.x, b1.z) < distMin) return true;
        }
      }
    }
  }
  return false;
}

/** Voando, a trilha da ajuda vai pelo ar, em linha reta, na altura dele até a altura do alvo, por cima dos morros. */
export function pegadasNoAr(de, alvo, { alturaDoChao = V.alturaDoChao, espaco = 3.2 } = {}) {
  const total = Math.hypot(alvo.x - de.x, alvo.z - de.z);
  const ate = alvo.y ?? alturaDoChao(alvo.x, alvo.z) + 2;
  return amostrarPegadas([de, alvo], { espaco }).map((p) => {
    const u = Math.min(1, Math.hypot(p.x - de.x, p.z - de.z) / Math.max(1, total));
    return { ...p, y: Math.max(de.y + (ate - de.y) * u - 1, alturaDoChao(p.x, p.z) + 4) };
  });
}
