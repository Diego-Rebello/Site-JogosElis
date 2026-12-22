// sete-luzes.js — a noite das sete luzes, o voo em V, o desenho da constelação e o cartão final (PURO).
//
// A constelação dela fica ao norte (az = 0°, elev = 32°), longe (> 15°) do Cruzeiro do Sul, das Três Marias,
// de Vênus e do arco da Lua (62° de elevação). A câmera final fica em (-45, 235, -60), de onde as 7 lanternas
// aparecem sem nenhum obstáculo.

import { DONOS_DAS_CASAS, MAX_LINHAS_DA_CONSTELACAO } from './casas-base.js';
import { CASAS, PECAS, pontoDaCasa } from './casas-lugares.js';
import { ILHAS_DO_CEU, alturaDoTerreno } from './mundo.js';

export const CAMERA_SETE_LUZES = Object.freeze({ x: -45, y: 235, z: -60 });
export const SUGESTOES_CONSTELACAO = Object.freeze([
  'Sete Luzes',
  'Asa Brilhante',
  'Caminho dos Dragões',
  'Céu do Ninho',
]);

export const FALAS_SETE_LUZES = Object.freeze({
  brasa: 'Daqui de cima, o Monte Brasa parece uma estrelinha quente!',
  gelo: 'Olha o brilho azul dos Picos Gelados!',
  folha: 'Meu jardim verde acendeu junto com a Floresta!',
  agua: 'A Lagoa de Cristal está refletindo a minha luz!',
  nuvem: 'Aqui no alto, a casa da nuvem acena para todas as outras!',
  cristal: 'O Cânion Cantante mandou um raio de luz para a noite!',
  lua: 'E a casa da lua completa as sete luzes do arquipélago!',
});

export const TEMPO_POR_LUZ = 2.6;
export const TEMPO_CENA_SETE_LUZES = TEMPO_POR_LUZ * DONOS_DAS_CASAS.length + 1.8;

/** Direção central da constelação no céu (norte, 32° acima do horizonte). */
const ELEV_CONSTELACAO_RAD = (32 * Math.PI) / 180;
export const DIR_CONSTELACAO = Object.freeze({
  x: 0,
  y: Math.sin(ELEV_CONSTELACAO_RAD),
  z: -Math.cos(ELEV_CONSTELACAO_RAD),
});

/** Coordenada 3D de cada lanterna pronta. */
export function posicaoLanterna(id) {
  const c = CASAS[id];
  const L = PECAS[id]?.lanterna;
  const p = L ? pontoDaCasa(id, L.x, L.z) : { x: c.x, z: c.z };
  return { x: p.x, y: (c.piso ?? 12) + 2.3, z: p.z };
}

/** Confere se a linha reta entre dois pontos não corta o terreno nem nenhuma ilha do céu. */
export function linhaDeVisaoLivre(origem, destino, passos = 600) {
  for (let i = 1; i < passos; i += 1) {
    const u = i / passos;
    const x = origem.x + (destino.x - origem.x) * u;
    const y = origem.y + (destino.y - origem.y) * u;
    const z = origem.z + (destino.z - origem.z) * u;
    if (alturaDoTerreno(x, z) > y) return false;
    if (ILHAS_DO_CEU.some(k => Math.hypot(x - k.x, z - k.z) < k.raio && y < k.y + 1 && y > k.y - k.raio * 0.9)) {
      return false;
    }
  }
  return true;
}

/** Os 7 pontos das luzes normalizados em `[0.12..0.88]` com o mesmo desenho do mapa da folha 1. */
export const PONTOS_CONSTELACAO = (() => {
  const coords = DONOS_DAS_CASAS.map(id => ({ id, x: CASAS[id].x, z: CASAS[id].z }));
  const xs = coords.map(c => c.x);
  const zs = coords.map(c => c.z);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minZ = Math.min(...zs);
  const maxZ = Math.max(...zs);
  const spanX = Math.max(1, maxX - minX);
  const spanZ = Math.max(1, maxZ - minZ);
  return Object.freeze(coords.map((c, i) => Object.freeze({
    indice: i,
    id: c.id,
    u: 0.14 + ((c.x - minX) / spanX) * 0.72,
    v: 0.14 + ((c.z - minZ) / spanZ) * 0.72,
    cor: CASAS[c.id].cor,
  })));
})();

/** Ordem em que a câmera gira uma volta inteira pelas 7 casas em torno de `(-45, 235, -60)`. */
export const ORDEM_CENA_LUZES = Object.freeze([...DONOS_DAS_CASAS].sort((a, b) => {
  const pa = posicaoLanterna(a);
  const pb = posicaoLanterna(b);
  const aa = Math.atan2(pa.x - CAMERA_SETE_LUZES.x, -(pa.z - CAMERA_SETE_LUZES.z));
  const ab = Math.atan2(pb.x - CAMERA_SETE_LUZES.x, -(pb.z - CAMERA_SETE_LUZES.z));
  return aa - ab;
}));

const chaveLinha = (a, b) => `${Math.min(a, b)}:${Math.max(a, b)}`;

/** Adiciona ou remove uma linha entre `a` e `b` (sem repetir, sem ligar ponto nele mesmo, máx. 12). */
export function alternarLinhaConstelacao(linhas = [], a, b) {
  if (!Number.isInteger(a) || !Number.isInteger(b) || a === b || a < 0 || a >= 7 || b < 0 || b >= 7) return [...linhas];
  const alvo = chaveLinha(a, b);
  const existe = linhas.findIndex(([x, y]) => chaveLinha(x, y) === alvo);
  if (existe >= 0) return linhas.filter((_, i) => i !== existe);
  if (linhas.length >= MAX_LINHAS_DA_CONSTELACAO) return [...linhas];
  return [...linhas, [a, b]];
}

/** Adiciona uma linha ignorando duplicatas, ponto igual e limite de 12. */
export function adicionarLinhaConstelacao(linhas = [], a, b) {
  if (!Number.isInteger(a) || !Number.isInteger(b) || a === b || a < 0 || a >= 7 || b < 0 || b >= 7) return [...linhas];
  const alvo = chaveLinha(a, b);
  if (linhas.some(([x, y]) => chaveLinha(x, y) === alvo)) return [...linhas];
  if (linhas.length >= MAX_LINHAS_DA_CONSTELACAO) return [...linhas];
  return [...linhas, [a, b]];
}

export const podeConfirmarConstelacao = linhas => Array.isArray(linhas) && linhas.length >= 1 && linhas.length <= MAX_LINHAS_DA_CONSTELACAO;

export function nomeFinalConstelacao(texto = '') {
  const limpo = String(texto ?? '').replace(/\s+/g, ' ').trim().slice(0, 24);
  return limpo || SUGESTOES_CONSTELACAO[0];
}

/** Coordenadas 3D na abóbada (`raio = 2150`), ao norte, 32° acima do horizonte. */
export function posicoesConstelacaoNoCeu(raio = 2150) {
  const baseAz = 0; // norte (-z)
  const baseEl = ELEV_CONSTELACAO_RAD;
  return PONTOS_CONSTELACAO.map((pt) => {
    const az = baseAz + (pt.u - 0.5) * 0.42; // ±12° em azimute
    const el = baseEl + (0.5 - pt.v) * 0.24; // ±7° em elevação
    return [
      Math.cos(el) * Math.sin(az) * raio,
      Math.sin(el) * raio,
      -Math.cos(el) * Math.cos(az) * raio,
    ];
  });
}

// ---------------- Voo em V dos 7 jovens (do Ninho até ceu-4) ----------------

const DESTINO_CEU4 = Object.freeze({ x: -45, y: 175, z: -165 });
const SAIDA_NINHO = Object.freeze({ x: 0, y: 26, z: 250 });

function posicoesEmV(liderPos, giro, ordem) {
  const fx = Math.sin(giro);
  const fz = Math.cos(giro);
  const rx = Math.cos(giro);
  const rz = -Math.sin(giro);
  const jovens = {};
  ordem.forEach((esp, idx) => {
    if (idx === 0) {
      jovens[esp] = { x: liderPos.x, y: liderPos.y, z: liderPos.z, giro, pose: 'voando', noAr: true };
      return;
    }
    const lado = idx % 2 === 1 ? -1 : 1;
    const fila = Math.ceil(idx / 2);
    jovens[esp] = {
      x: liderPos.x - fx * fila * 6.5 + rx * lado * fila * 5.2,
      y: liderPos.y + fila * 0.5,
      z: liderPos.z - fz * fila * 6.5 + rz * lado * fila * 5.2,
      giro,
      pose: 'voando',
      noAr: true,
    };
  });
  return jovens;
}

export function criarVooSeteLuzes(ordem = DONOS_DAS_CASAS) {
  const fila = Array.isArray(ordem) && ordem.length === 7 ? [...ordem] : [...DONOS_DAS_CASAS];
  const inicio = { ...SAIDA_NINHO };
  const giro = Math.atan2(DESTINO_CEU4.x - inicio.x, DESTINO_CEU4.z - inicio.z);
  return {
    ordem: fila,
    x: inicio.x,
    y: inicio.y,
    z: inicio.z,
    giro,
    fase: 'voando', // voando | circulando | chegou
    anguloCirculo: 0,
    jovens: posicoesEmV(inicio, giro, fila),
  };
}

/**
 * Avança o V dos 7 jovens. Se a Elis ficar para trás (> 55 m), eles dão voltas esperando.
 * Quando ela chega ao topo de `ceu-4`, `fase = 'chegou'`.
 */
export function passoDoVooSeteLuzes(voo, posJog, dt = 0.05) {
  if (!voo || !posJog) return voo;
  const passoDt = Math.max(0, Math.min(0.2, dt));
  const distElaCeu = Math.hypot(posJog.x - DESTINO_CEU4.x, posJog.z - DESTINO_CEU4.z);
  if (distElaCeu <= 32 && (posJog.y ?? 0) >= 152) {
    return { ...voo, fase: 'chegou', jovens: posicoesEmV({ x: DESTINO_CEU4.x, y: DESTINO_CEU4.y, z: DESTINO_CEU4.z }, voo.giro, voo.ordem) };
  }
  const distV = Math.hypot(voo.x - posJog.x, voo.z - posJog.z);
  const distVDestino = Math.hypot(DESTINO_CEU4.x - voo.x, DESTINO_CEU4.z - voo.z);

  let x = voo.x;
  let y = voo.y;
  let z = voo.z;
  let giro = voo.giro;
  let fase = 'voando';
  let anguloCirculo = voo.anguloCirculo ?? 0;

  // Se ela ficou longe ou parada muito atrás, o V circula esperando
  if (distV > 55 && distVDestino < distElaCeu + 35) {
    fase = 'circulando';
    anguloCirculo = (anguloCirculo + passoDt * 0.9) % (Math.PI * 2);
    const raioEspera = 18;
    const cx = posJog.x;
    const cz = posJog.z;
    const tx = cx + Math.cos(anguloCirculo) * raioEspera;
    const tz = cz + Math.sin(anguloCirculo) * raioEspera;
    const ty = Math.max(30, (posJog.y ?? 20) + 12);
    const vel = 18 * passoDt;
    const dx = tx - x;
    const dy = ty - y;
    const dz = tz - z;
    const d = Math.hypot(dx, dy, dz) || 1;
    const k = Math.min(1, vel / d);
    x += dx * k;
    y += dy * k;
    z += dz * k;
    giro = Math.atan2(dx, dz);
  } else if (distVDestino > 4) {
    const vel = 20 * passoDt;
    const dx = DESTINO_CEU4.x - x;
    const dy = DESTINO_CEU4.y - y;
    const dz = DESTINO_CEU4.z - z;
    const d = Math.hypot(dx, dy, dz) || 1;
    const k = Math.min(1, vel / d);
    x += dx * k;
    y += dy * k;
    z += dz * k;
    giro = Math.atan2(dx, dz);
  }

  return {
    ...voo,
    x,
    y,
    z,
    giro,
    fase,
    anguloCirculo,
    jovens: posicoesEmV({ x, y, z }, giro, voo.ordem),
  };
}

/**
 * Quadro da cena final “As sete luzes”.
 * A câmera fica em `(-45, 235, -60)` e gira uma volta inteira (ou 7 cortes em movimento reduzido).
 */
export function quadroDasSeteLuzes(t, { movimentoReduzido = false } = {}) {
  const n = ORDEM_CENA_LUZES.length;
  const idx = Math.min(n - 1, Math.max(0, Math.floor(t / TEMPO_POR_LUZ)));
  const atual = ORDEM_CENA_LUZES[idx];
  const prox = ORDEM_CENA_LUZES[(idx + 1) % n];
  const localT = Math.min(1, Math.max(0, (t - idx * TEMPO_POR_LUZ) / TEMPO_POR_LUZ));
  const pAtual = posicaoLanterna(atual);
  const pProx = posicaoLanterna(prox);
  const u = movimentoReduzido ? 0 : localT * localT * (3 - 2 * localT) * 0.35;

  const mira = {
    x: pAtual.x + (pProx.x - pAtual.x) * u,
    y: pAtual.y + (pProx.y - pAtual.y) * u,
    z: pAtual.z + (pProx.z - pAtual.z) * u,
  };
  return {
    cam: CAMERA_SETE_LUZES,
    mira,
    pisca: atual,
    especie: atual,
    acesas: ORDEM_CENA_LUZES.slice(0, idx + 1),
    fala: FALAS_SETE_LUZES[atual],
    idx,
    ela: { x: -45, y: 164, z: -158, direcao: 0, modo: 'chao', pose: 'feliz' },
  };
}
