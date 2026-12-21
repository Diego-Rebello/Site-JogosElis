// andar.js — física de andar, correr, girar e contornar obstáculos no Vale dos Dinos (PURO: sem three e sem DOM).
// Inspirado em Games/ilhas-dos-dragoes/voo.js (virarSuave e contorno de obstáculos), sem ilhas nem mergulho.

import { limitar } from '../../Games/ilhas-dos-dragoes/mundo.js';
import * as V from './vale.js';

const RAD_PARA_GRAUS = 180 / Math.PI;
const GRAUS_PARA_RAD = Math.PI / 180;

export const DADOS_ANDAR = Object.freeze({
  rex: Object.freeze({ andar: 5.5, correr: 8.5, giro: 2.3, raio: 0.80, passoPorMetro: 1 / (1.35 * 0.62) }),
  tri: Object.freeze({ andar: 5.0, correr: 8.0, giro: 2.1, raio: 0.90, passoPorMetro: 1 / (1.05 * 0.62) }),
  braq: Object.freeze({ andar: 4.8, correr: 7.5, giro: 1.8, raio: 1.10, passoPorMetro: 1 / (1.70 * 0.62) }),
  ptero: Object.freeze({ andar: 5.0, correr: 7.0, giro: 2.5, raio: 0.60, passoPorMetro: 1 / (0.75 * 0.62) }),
});

export const VELOCIDADE_RE = 2.5;
export const TEMPO_PARA_CORRER = 1.2;
export const PROFUNDIDADE_LIMITE = -0.9;

const TEMPO_RAMPA_CORRER = 0.35;
const ACEL_FRENTE = 24;
const ACEL_RE = 22;
const FREIO = 24;
const CURVA = Object.freeze({ toque: 0.6, segurando: 1.0, entra: 12, sai: 22 });
const TEMPO_PARA_FECHAR = 0.7;

const normalizarAngulo = graus => ((graus % 360) + 360) % 360;

/** Altura da `rocha` com escala 1 (1,70 m na malha, mais folga): a câmera passa por cima das que ficam abaixo da vista. */
const ALTURA_DA_PEDRA = 1.9;

/** Só troncos e pedras (`r > 0`) seguram o dino; folhas e moitas não. A cratera entra junto: ninguém cai na lava. */
export function obstaculosDoVale(itens = V.espalhar()) {
  return [...itens
    .filter(i => i.r > 0)
    .map(i => Object.freeze({
      x: i.x,
      z: i.z,
      raio: i.r * (i.escala ?? 1),
      tipo: i.tipo,
      ...(i.tipo === 'pedra' ? { alto: ALTURA_DA_PEDRA * (i.escala ?? 1) } : {}),
    })), Object.freeze({ x: V.CRATERA.x, z: V.CRATERA.z, raio: V.CRATERA.segura, tipo: 'cratera' })];
}

export function criarEstadoAndar({
  especie = 'rex',
  x = V.LARGADA.x,
  z = V.LARGADA.z,
  rumo = V.LARGADA.rumo,
  alturaDoChao = V.alturaDoChao,
} = {}) {
  const sp = DADOS_ANDAR[especie] ? especie : 'rex';
  return {
    especie: sp,
    x,
    y: alturaDoChao(x, z),
    z,
    rumo: normalizarAngulo(rumo),
    velocidade: 0,
    giro: 0,
    tempoGirando: 0,
    tempoFrente: 0,
    correndo: false,
    passo: 0,
    cooldownRespingo: 0,
  };
}

function virarSuave(estado, giroEntrada, giroMaxRad, h) {
  const giro = estado.giro ?? 0;
  const mesmoLado = giroEntrada !== 0 && giroEntrada * giro >= 0;
  estado.tempoGirando = mesmoLado ? (estado.tempoGirando ?? 0) + h : 0;
  const fechou = Math.min(1, estado.tempoGirando / TEMPO_PARA_FECHAR);
  const alvo = giroEntrada * (CURVA.toque + (CURVA.segurando - CURVA.toque) * fechou);
  estado.giro = giro + (alvo - giro) * (1 - Math.exp(-(mesmoLado ? CURVA.entra : CURVA.sai) * h));
  if (giroEntrada === 0 && Math.abs(estado.giro) < 1e-3) estado.giro = 0;
  estado.rumo = normalizarAngulo(estado.rumo + estado.giro * giroMaxRad * RAD_PARA_GRAUS * h);
}

/**
 * Quem não é o braquiossauro e aparece na água funda (trocou de dino no meio do lago, ou o salvo ficou lá)
 * vai para a beira livre mais perto. O fundo do lago é plano: a ladeira não diz para onde sair.
 */
function levarParaABeira(estado, raioDoCorpo, { obstaculos, alturaDoChao, raioDoVale }) {
  for (let r = 0.5; r <= 60; r += 0.5) {
    const n = Math.max(12, Math.ceil(r * 4));
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2;
      const x = estado.x + Math.sin(a) * r;
      const z = estado.z - Math.cos(a) * r;
      if (Math.hypot(x, z) > raioDoVale - 1 || alturaDoChao(x, z) < PROFUNDIDADE_LIMITE + 0.3) continue;
      if (obstaculos.some(o => Math.hypot(o.x - x, o.z - z) < o.raio + raioDoCorpo)) continue;
      estado.x = x;
      estado.z = z;
      estado.velocidade = 0;
      return true;
    }
  }
  return false;
}

function empurrarParaForaDaAgua(estado, alturaDoChao, x0, z0) {
  let y = alturaDoChao(estado.x, estado.z);
  for (let i = 0; i < 8 && y < PROFUNDIDADE_LIMITE; i += 1) {
    const gx = alturaDoChao(estado.x + 0.5, estado.z) - alturaDoChao(estado.x - 0.5, estado.z);
    const gz = alturaDoChao(estado.x, estado.z + 0.5) - alturaDoChao(estado.x, estado.z - 0.5);
    const mag = Math.hypot(gx, gz);
    if (mag < 1e-4) break;
    estado.x += (gx / mag) * 0.15;
    estado.z += (gz / mag) * 0.15;
    y = alturaDoChao(estado.x, estado.z);
  }
  if (y < PROFUNDIDADE_LIMITE && alturaDoChao(x0, z0) >= PROFUNDIDADE_LIMITE) {
    estado.x = x0;
    estado.z = z0;
  }
}

export function passoAndar(
  estado,
  entrada = {},
  dt = 0,
  { obstaculos = [], alturaDoChao = V.alturaDoChao, raioDoVale = V.RAIO_DO_VALE } = {},
) {
  const dados = DADOS_ANDAR[estado.especie] ?? DADOS_ANDAR.rex;
  const dtLim = limitar(dt, 0, 0.1);
  if (dtLim <= 0) {
    estado.y = alturaDoChao(estado.x, estado.z);
    return { andou: 0, passoDado: false, respingo: false, correndo: false };
  }

  const { frente = false, tras = false, esquerda = false, direita = false } = entrada;
  const giroEntrada = (direita ? 1 : 0) - (esquerda ? 1 : 0);
  const n = Math.max(1, Math.ceil(dtLim / 0.025));
  const h = dtLim / n;
  let andou = 0;
  let passoDado = false;
  let respingo = false;

  if (estado.especie !== 'braq' && alturaDoChao(estado.x, estado.z) < PROFUNDIDADE_LIMITE - 0.05) {
    if (levarParaABeira(estado, dados.raio, { obstaculos, alturaDoChao, raioDoVale })) {
      respingo = true;
      estado.cooldownRespingo = 0.6;
    }
  }

  for (let s = 0; s < n; s += 1) {
    virarSuave(estado, giroEntrada, dados.giro, h);

    if (frente && !tras) {
      estado.tempoFrente += h;
      const tCorrida = limitar((estado.tempoFrente - TEMPO_PARA_CORRER) / TEMPO_RAMPA_CORRER, 0, 1);
      const alvo = dados.andar + (dados.correr - dados.andar) * tCorrida;
      const delta = alvo - estado.velocidade;
      estado.velocidade += limitar(delta, -ACEL_FRENTE * h, ACEL_FRENTE * h);
    } else if (tras && !frente) {
      estado.tempoFrente = 0;
      const alvo = -VELOCIDADE_RE;
      const delta = alvo - estado.velocidade;
      estado.velocidade += limitar(delta, -ACEL_RE * h, ACEL_RE * h);
    } else {
      estado.tempoFrente = 0;
      const delta = -estado.velocidade;
      estado.velocidade += limitar(delta, -FREIO * h, FREIO * h);
      if (Math.abs(estado.velocidade) < 1e-3) estado.velocidade = 0;
    }

    const rad = estado.rumo * GRAUS_PARA_RAD;
    const fx = Math.sin(rad);
    const fz = -Math.cos(rad);
    const x0 = estado.x;
    const z0 = estado.z;

    estado.x += fx * estado.velocidade * h;
    estado.z += fz * estado.velocidade * h;

    let bateuAgua = false;
    for (let p = 0; p < 4; p += 1) {
      for (let i = 0; i < obstaculos.length; i += 1) {
        const o = obstaculos[i];
        const soma = o.raio + dados.raio;
        const dx = estado.x - o.x;
        if (Math.abs(dx) >= soma) continue;
        const dz = estado.z - o.z;
        if (Math.abs(dz) >= soma) continue;
        const dist = Math.hypot(dx, dz);
        if (dist >= soma) continue;
        if (dist > 1e-4) {
          const nx = dx / dist;
          const nz = dz / dist;
          estado.x = o.x + nx * (soma + 1e-4);
          estado.z = o.z + nz * (soma + 1e-4);
          // De frente para a lava ele para e olha; de lado, segue passeando pela borda.
          if (o.tipo === 'cratera' && -(nx * fx + nz * fz) * Math.sign(estado.velocidade) > 0.8) {
            estado.velocidade = 0;
            estado.tempoFrente = 0;
            continue;
          }
          // De frente para o obstáculo, um leve desvio tangencial faz escorregar em vez de travar.
          if (Math.abs(estado.velocidade) > 0.2 && Math.abs(dx * fz - dz * fx) < 0.08 * dist) {
            estado.x += -nz * 0.03 * soma;
            estado.z += nx * 0.03 * soma;
          }
        } else {
          estado.x = o.x - fz * (soma + 1e-4);
          estado.z = o.z + fx * (soma + 1e-4);
        }
      }

      if (estado.especie !== 'braq' && alturaDoChao(estado.x, estado.z) < PROFUNDIDADE_LIMITE) {
        bateuAgua = true;
        empurrarParaForaDaAgua(estado, alturaDoChao, x0, z0);
      }

      const dCentro = Math.hypot(estado.x, estado.z);
      if (dCentro > raioDoVale) {
        const escala = (raioDoVale - 1e-4) / dCentro;
        estado.x *= escala;
        estado.z *= escala;
      }
    }

    const dist = Math.hypot(estado.x - x0, estado.z - z0);
    andou += dist;

    const meioPassoAntes = Math.floor(estado.passo / Math.PI);
    // De ré, a passada volta: as pernas empurram para trás e o pé não patina.
    estado.passo += dist * dados.passoPorMetro * (estado.velocidade < 0 ? -1 : 1);
    if (Math.floor(estado.passo / Math.PI) !== meioPassoAntes) passoDado = true;

    estado.y = alturaDoChao(estado.x, estado.z);
    estado.correndo = estado.tempoFrente >= TEMPO_PARA_CORRER && (dist / h) > dados.andar * 1.05;

    estado.cooldownRespingo = Math.max(0, estado.cooldownRespingo - h);
    if (bateuAgua && estado.cooldownRespingo <= 0) {
      respingo = true;
      estado.cooldownRespingo = 0.6;
    }
  }

  return {
    andou,
    passoDado,
    respingo,
    correndo: estado.correndo,
  };
}
