// bichos.js — casas, jeitos, horários e movimento determinístico dos 18 bichos (PURO).

import { alturaDoTerreno, criarSorteio } from './mundo.js';

/** Altura da pedra chata onde a foca dorme, na costa dos Picos Gelados (desenhada em cena/lugares.js). */
export const ALTURA_PEDRA_DA_FOCA = 0.75;

export const BICHOS_DADOS = Object.freeze([
  // Ilha do Ninho
  { id: 'beija-flor', ilha: 'ninho', x: 8, z: 245, jeito: 'voar', horario: 'dia', raio: 7, alturaVoo: 2.2, semente: 1101 },
  { id: 'joaninha', ilha: 'ninho', x: -25, z: 295, jeito: 'andar', horario: 'dia', raio: 9, semente: 1102 },
  { id: 'maria-farinha', ilha: 'ninho', x: 90, z: 345, jeito: 'andar', horario: 'sempre', raio: 8, semente: 1103 },

  // Floresta dos Cogumelos
  { id: 'bicho-pau', ilha: 'floresta', x: -375, z: 110, jeito: 'parado', horario: 'sempre', raio: 0, semente: 1201, fase: 'C' },
  { id: 'vaga-lume', ilha: 'floresta', x: -410, z: 120, jeito: 'voar', horario: 'noite', raio: 10, alturaVoo: 2.6, semente: 1202 },
  { id: 'tucano', ilha: 'floresta', x: -340, z: 75, jeito: 'voar', horario: 'dia', raio: 11, alturaVoo: 7.0, semente: 1203 },

  // Monte Brasa
  { id: 'salamandra', ilha: 'vulcao', x: 95, z: -230, jeito: 'andar', horario: 'sempre', raio: 8, semente: 1301 },
  { id: 'gaviao', ilha: 'vulcao', x: 25, z: -275, jeito: 'voar', horario: 'dia', raio: 32, yVoo: 108, semente: 1302 },
  { id: 'besouro-bombardeiro', ilha: 'vulcao', x: -65, z: -315, jeito: 'andar', horario: 'sempre', raio: 8, semente: 1303 },

  // Picos Gelados
  { id: 'pinguim', ilha: 'gelo', x: 576, z: -252, jeito: 'andar', horario: 'sempre', raio: 6, semente: 1401 },
  { id: 'raposa-do-artico', ilha: 'gelo', x: 495, z: -315, jeito: 'andar', horario: 'sempre', raio: 10, semente: 1402 },
  { id: 'foca', ilha: 'gelo', x: 588, z: -226, jeito: 'parado', horario: 'sempre', raio: 0, acimaDoChao: ALTURA_PEDRA_DA_FOCA, direcao: 1.9, semente: 1403 },

  // Lagoa de Cristal
  { id: 'tartaruga-marinha', ilha: 'lagoa', x: 465, z: 235, jeito: 'nadar', horario: 'sempre', raio: 12, yNado: -0.1, semente: 1501 },
  { id: 'peixe-palhaco', ilha: 'lagoa', x: 375, z: 225, jeito: 'nadar', horario: 'sempre', raio: 9, yNado: -2.6, semente: 1502, fase: 'C' },
  { id: 'coral', ilha: 'lagoa', x: 475, z: 275, jeito: 'parado', horario: 'sempre', raio: 0, yFixo: -1.6, semente: 1503 },

  // Cânion Cantante
  { id: 'morcego', ilha: 'canion', x: -395, z: -325, jeito: 'voar', horario: 'noite', raio: 15, yVoo: 60, semente: 1601 },
  { id: 'tatu-bola', ilha: 'canion', x: -510, z: -330, jeito: 'andar', horario: 'sempre', raio: 11, semente: 1602 },
  { id: 'calango', ilha: 'canion', x: -510, z: -300, jeito: 'andar', horario: 'dia', raio: 9, semente: 1603 },
]);

export const BICHO_POR_ID = Object.freeze(
  Object.fromEntries(BICHOS_DADOS.map(b => [b.id, b])),
);

const WAYPOINTS_POR_BICHO = new Map();

function obterWaypoints(bicho) {
  if (WAYPOINTS_POR_BICHO.has(bicho.id)) return WAYPOINTS_POR_BICHO.get(bicho.id);
  const sorteio = criarSorteio(bicho.semente);
  const pts = [];
  const total = 8;
  for (let i = 0; i < total; i += 1) {
    const ang = (i / total) * Math.PI * 2 + (sorteio() - 0.5) * 0.5;
    const dist = (0.35 + sorteio() * 0.65) * Math.min(15, bicho.raio || 8);
    pts.push({
      dx: Math.cos(ang) * dist,
      dz: Math.sin(ang) * dist,
    });
  }
  WAYPOINTS_POR_BICHO.set(bicho.id, pts);
  return pts;
}

/** Confere se o bicho aparece na hora informada do jogo (seção 4.B2). */
export function bichoAtivoNaHora(bicho, hora = 9) {
  const h = Number.isFinite(hora) ? ((hora % 24) + 24) % 24 : 9;
  if (bicho.horario === 'dia') return h >= 6 && h < 18;
  if (bicho.horario === 'noite') return h >= 19 || h < 5;
  return true;
}

function ajustarParaMeio(bicho, xCand, zCand) {
  if (bicho.jeito === 'andar') {
    for (let f = 1; f >= 0; f -= 0.2) {
      const x = bicho.x + (xCand - bicho.x) * f;
      const z = bicho.z + (zCand - bicho.z) * f;
      if (alturaDoTerreno(x, z) > 0.4) return { x, z };
    }
    return { x: bicho.x, z: bicho.z };
  }
  if (bicho.jeito === 'nadar') {
    for (let f = 1; f >= 0; f -= 0.2) {
      const x = bicho.x + (xCand - bicho.x) * f;
      const z = bicho.z + (zCand - bicho.z) * f;
      if (alturaDoTerreno(x, z) <= -0.8) return { x, z };
    }
    return { x: bicho.x, z: bicho.z };
  }
  return { x: xCand, z: zCand };
}

/**
 * Calcula a posição e rotação determinísticas de um bicho em `tempo` (segundos).
 * Quando o dragão chega a <= 6 m, o bicho não foge: ele vira para olhar.
 */
export function posicaoDoBicho(bicho, tempo = 0, { posDragao = null } = {}) {
  const t = Math.max(0, Number.isFinite(tempo) ? tempo : 0);
  let x = bicho.x;
  let z = bicho.z;
  let direcao = bicho.direcao ?? (bicho.semente % 628) / 100;

  if (bicho.jeito === 'andar') {
    const pts = obterWaypoints(bicho);
    const durCiclo = 5.5; // 4 s andando + 1,5 s parado olhando em volta
    const ciclo = t / durCiclo;
    const idx = Math.floor(ciclo) % pts.length;
    const prox = (idx + 1) % pts.length;
    const frac = Math.min(1, (ciclo - Math.floor(ciclo)) / 0.72);
    const s = frac * frac * (3 - 2 * frac);
    const p0 = pts[idx];
    const p1 = pts[prox];
    const xCand = bicho.x + p0.dx + (p1.dx - p0.dx) * s;
    const zCand = bicho.z + p0.dz + (p1.dz - p0.dz) * s;
    ({ x, z } = ajustarParaMeio(bicho, xCand, zCand));
    const vx = p1.dx - p0.dx;
    const vz = p1.dz - p0.dz;
    if (Math.hypot(vx, vz) > 0.01) direcao = Math.atan2(vx, vz);
  } else if (bicho.jeito === 'nadar') {
    const vel = bicho.id === 'tartaruga-marinha' ? 0.24 : 0.45;
    const ang = t * vel + (bicho.semente % 100);
    const xCand = bicho.x + Math.cos(ang) * bicho.raio;
    const zCand = bicho.z + Math.sin(ang) * bicho.raio * 0.85;
    ({ x, z } = ajustarParaMeio(bicho, xCand, zCand));
    direcao = Math.atan2(-Math.sin(ang), Math.cos(ang) * 0.85);
  } else if (bicho.jeito === 'voar') {
    const vel = bicho.id === 'beija-flor' ? 0.7 : (bicho.id === 'gaviao' ? 0.28 : 0.48);
    const ang = t * vel + (bicho.semente % 100);
    x = bicho.x + Math.cos(ang) * bicho.raio;
    z = bicho.z + Math.sin(ang) * bicho.raio * 0.85;
    direcao = Math.atan2(-Math.sin(ang), Math.cos(ang) * 0.85);
  }

  let y;
  if (bicho.jeito === 'parado') {
    y = bicho.yFixo ?? Math.max(0, alturaDoTerreno(x, z)) + (bicho.acimaDoChao ?? 0);
  } else if (bicho.jeito === 'nadar') {
    const fundo = alturaDoTerreno(x, z);
    y = Math.max(fundo + 0.6, (bicho.yNado ?? -0.1) + Math.sin(t * 1.8 + bicho.semente) * 0.12);
  } else if (bicho.jeito === 'voar') {
    // Quem plana alto (gavião, morcego) fica numa altura só: seguindo o relevo, eles pulavam nos
    // degraus do cânion e o gavião passava do teto de voo do jovem (120 m).
    const base = bicho.yVoo ?? Math.max(0, alturaDoTerreno(x, z)) + (bicho.alturaVoo ?? 3);
    y = base + Math.sin(t * 1.5 + bicho.semente) * 0.55;
  } else {
    y = Math.max(0.4, alturaDoTerreno(x, z));
  }

  let olhandoJogador = false;
  if (posDragao && Number.isFinite(posDragao.x) && Number.isFinite(posDragao.z)) {
    const dx = posDragao.x - x;
    const dz = posDragao.z - z;
    if (Math.hypot(dx, dz) <= 6) {
      direcao = Math.atan2(dx, dz);
      olhandoJogador = true;
    }
  }

  return { x, y, z, direcao, olhandoJogador };
}
