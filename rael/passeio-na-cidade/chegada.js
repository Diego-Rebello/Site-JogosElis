/**
 * chegada.js — anéis de chegada no chão, pose canônica de parada e encaixe suave
 * para todas as missões na direção livre, além da captura lateral do guaxinim.
 *
 * Módulo puro: não importa three nem toca no DOM.
 */
import { MAPA, NO_GARAGEM, NO_PARQUE, obterNo } from './mapa.js';
import { tipoDaMissao } from './missoes.js';
import { frenteDoVeiculo, traseiraDoVeiculo } from './veiculos.js';
import { diferencaAngular, normalizarAngulo } from './direcao.js';
import { RAIO_CARRO, resolverColisao } from './colisao.js';

export const RAIO_ANEL_PADRAO = 2.0;
export const RAIO_ANEL_TRABALHO = 2.5;
export const RAIO_ANEL_COMBUSTIVEL = 3.2;
export const RAIO_ANEL_PARQUE = 2.4;
export const RAIO_ANEL_GARAGEM = 2.4;
export const DISTANCIA_PEGA_BANDIDO_LIVRE = 4.0;
export const VELOCIDADE_PARADO_ANEL = 0.35;
export const DURACAO_ENCAIXE_MIN = 0.45;
export const DURACAO_ENCAIXE_MAX = 0.95;

const RUMOS_CARDEAIS = Object.freeze([
  Object.freeze({ direcao: 'norte', fx: 0, fz: -1, rumo: 0 }),
  Object.freeze({ direcao: 'sul', fx: 0, fz: 1, rumo: Math.PI }),
  Object.freeze({ direcao: 'leste', fx: 1, fz: 0, rumo: -Math.PI / 2 }),
  Object.freeze({ direcao: 'oeste', fx: -1, fz: 0, rumo: Math.PI / 2 }),
]);

const VETOR_POR_DIRECAO = Object.freeze({
  sul: Object.freeze([0, 1]),
  norte: Object.freeze([0, -1]),
  leste: Object.freeze([1, 0]),
  oeste: Object.freeze([-1, 0]),
});

const TIPOS_ANEL_TRABALHO = new Set([
  'loja',
  'passageiro',
  'incendio',
  'obra',
  'buraco',
  'combustivel',
  'socorro',
]);

const TIPOS_USAR_FRENTE = new Set([
  'loja',
  'passageiro',
  'incendio',
  'buraco',
  'combustivel',
  'socorro',
]);

function direcaoCardeal(fx, fz) {
  if (Math.abs(fz) >= Math.abs(fx)) {
    return fz >= 0 ? 'sul' : 'norte';
  }
  return fx >= 0 ? 'leste' : 'oeste';
}

/**
 * Folga além do contato em que o freio de segurança já segura o carro diante de um obstáculo
 * vivo (`DISTANCIA_FREIO_SEGURANCA` 1,5 m + 0,4 m de margem). Perto assim do alvo da missão,
 * vale como chegada: senão o carro para a 3 m do paciente, fora do anel, e fica ali para sempre.
 */
export const FOLGA_ZONA_VIVA = 1.9;

/**
 * Obstáculos vivos da missão (o freio de segurança para antes deles): o paciente do socorro,
 * enquanto não está a bordo, e o carro sem combustível. `daMissao` marca o alvo da missão.
 */
export function obstaculosVivosDaMissao(missao) {
  if (missao?.tipo === 'combustivel' && missao.lugar) {
    return [{ x: missao.lugar.x, z: missao.lugar.z, raio: 0.85, daMissao: true }];
  }
  if (missao?.tipo === 'socorro' && !missao.aBordo && missao.lugar?.paciente) {
    return [{ x: missao.lugar.paciente.x, z: missao.lugar.paciente.z, raio: 0.6, daMissao: true }];
  }
  return [];
}

/** Lista de alvos de mapa candidatos considerando os balões sorteados do passeio. */
export function candidatosDoMapaComBaloes(estado, mapa = MAPA) {
  const baloesMap = estado?.baloesLugares && Object.keys(estado.baloesLugares).length
    ? Object.values(estado.baloesLugares)
    : null;
  const alvosBase = baloesMap
    ? [...(mapa.alvos || []).filter(a => a.tipo !== 'balao'), ...baloesMap]
    : (mapa.alvos || []);
  return [...alvosBase, ...(mapa.lojas || []), ...(mapa.pontos || [])];
}

/**
 * Distância de parada ao longo do trecho `de → para` para `alvo`,
 * compartilhada entre trilho e direção livre.
 */
export function distanciaDeParadaDoAlvo(alvo, distEixo, comprimento, missao, estado, direcao) {
  const def = tipoDaMissao(missao?.tipo);
  if (typeof def?.distanciaDeParada === 'function') {
    return def.distanciaDeParada(missao, alvo, estado, {
      distEixo,
      comprimento,
      direcao,
    });
  }
  const veiculo = estado?.veiculo || 'carro';
  const carroDePasseio = veiculo === 'carro' || veiculo === 'familia';
  const alinhamento = def?.alinhamentoParada || (!carroDePasseio && alvo?.tipo === 'casa' ? 'frente' : null);
  if (alinhamento === 'frente') {
    const folga = def?.folgaFrente || 0;
    return Math.max(0.1, Math.min(comprimento - 0.1, distEixo - frenteDoVeiculo(veiculo) - folga));
  }
  if (alinhamento === 'traseira') {
    return Math.max(0.1, Math.min(comprimento - 0.1, distEixo + traseiraDoVeiculo(veiculo)));
  }
  return distEixo;
}

/**
 * Converte um alvo com `aresta` e `parada` na pose canônica `{ x, z, rumo, direcao, de, para, distAlvo }`
 * na faixa da direita, escolhendo o sentido da rua mais alinhado com `estado.carro.rumo`
 * (ou sul fixo para entrada do parque e garagem) e garantindo que não esteja dentro de colisão.
 */
export function poseCanonicoDoAlvo(alvo, missao, estado, mapa = MAPA) {
  if (!alvo?.parada) return null;
  // Alvo fora da rua (vaga, bomba do posto, guichê): poses prontas; vale a de rumo mais perto
  // ou, com `escolherPose: 'perto'` (os dois lados da ilha do posto), a mais perto do carro.
  if (Array.isArray(alvo.poses) && alvo.poses.length) {
    const rumoAtual = normalizarAngulo(estado?.carro?.rumo ?? Math.PI);
    const cx = estado?.carro?.x;
    const cz = estado?.carro?.z;
    const pertoDoCarro = alvo.escolherPose === 'perto' && Number.isFinite(cx) && Number.isFinite(cz);
    const custo = p => (pertoDoCarro
      ? Math.hypot(p.x - cx, p.z - cz)
      : Math.abs(diferencaAngular(rumoAtual, p.rumo)));
    const melhor = alvo.poses.reduce((m, p) => (custo(p) < custo(m) ? p : m));
    return {
      x: melhor.x,
      z: melhor.z,
      rumo: normalizarAngulo(melhor.rumo),
      direcao: direcaoCardeal(-Math.sin(melhor.rumo), -Math.cos(melhor.rumo)),
      de: null,
      para: null,
      distAlvo: 0,
    };
  }
  const faixa = mapa.faixaDireita ?? 1.1;
  const opcoesCol = {
    ponteBaixa: estado?.ponte?.baixa ?? true,
    portaoAberto: estado?.portao?.aberto ?? true,
  };
  const rumoCarro = normalizarAngulo(estado?.carro?.rumo ?? Math.PI);

  const [idA, idB] = Array.isArray(alvo.aresta) ? alvo.aresta : [null, null];
  const noA = idA ? obterNo(idA, mapa) : null;
  const noB = idB ? obterNo(idB, mapa) : null;

  let opcoesSentido = [];
  if (noA && noB && idA !== idB) {
    const abx = noB.x - noA.x;
    const abz = noB.z - noA.z;
    const comp = Math.hypot(abx, abz);
    if (comp > 1e-4) {
      const ux = abx / comp;
      const uz = abz / comp;
      opcoesSentido = [
        { de: idA, para: idB, noDe: noA, fx: ux, fz: uz, comp },
        { de: idB, para: idA, noDe: noB, fx: -ux, fz: -uz, comp },
      ];
    }
  }

  if (!opcoesSentido.length) {
    // Fallback para alvos sem aresta distinta: usa eixos cardeais.
    const cardeal = RUMOS_CARDEAIS.reduce((melhor, c) => (
      Math.abs(diferencaAngular(rumoCarro, c.rumo)) < Math.abs(diferencaAngular(rumoCarro, melhor.rumo)) ? c : melhor
    ), RUMOS_CARDEAIS[1]);
    return {
      x: alvo.parada.x - cardeal.fz * faixa,
      z: alvo.parada.z + cardeal.fx * faixa,
      rumo: cardeal.rumo,
      direcao: cardeal.direcao,
      de: idA,
      para: idB,
      distAlvo: 0,
    };
  }

  const candidatos = opcoesSentido.map(op => {
    const direcao = direcaoCardeal(op.fx, op.fz);
    const rumo = normalizarAngulo(Math.atan2(-op.fx || 0, -op.fz || 0) || 0);
    const distEixo = (alvo.parada.x - op.noDe.x) * op.fx + (alvo.parada.z - op.noDe.z) * op.fz;
    const distAlvo = distanciaDeParadaDoAlvo(alvo, distEixo, op.comp, missao, estado, direcao);
    const ex = op.noDe.x + op.fx * distAlvo;
    const ez = op.noDe.z + op.fz * distAlvo;
    const x = ex - op.fz * faixa;
    const z = ez + op.fx * faixa;
    const col = resolverColisao(mapa, x, z, RAIO_CARRO, opcoesCol);
    const diff = Math.abs(diferencaAngular(rumoCarro, rumo));
    return {
      x: col.x,
      z: col.z,
      rumo,
      direcao,
      de: op.de,
      para: op.para,
      distAlvo,
      bateu: col.bateu,
      diff,
    };
  });

  if (alvo.tipo === 'garagem' || alvo.tipo === 'parque') {
    const sul = candidatos.find(c => c.direcao === 'sul');
    if (sul) return sul;
  }

  candidatos.sort((a, b) => {
    if (a.bateu !== b.bateu) return a.bateu ? 1 : -1;
    return a.diff - b.diff;
  });
  return candidatos[0];
}

function alvoAtualParaAnel(missao, estado, mapa) {
  const def = tipoDaMissao(missao?.tipo);
  if (!def) return null;
  if (missao?.lugar && typeof def.alvoAtual === 'function') {
    return def.alvoAtual(missao, estado, mapa);
  }
  return def.alvoAtual(missao, estado, mapa);
}

/**
 * Devolve os anéis ativos no chão para a missão atual na direção livre:
 * `[{ id, alvo, x, z, raio, certo, usarFrente, tipo }]`.
 */
export function aneisDaMissao(estado, mapa = MAPA) {
  if (!estado || estado.concluido) return [];
  if (estado.acao || estado.brincadeira?.ativo) return [];
  const faseSocorro = estado.socorro?.fase;
  if (faseSocorro === 'entregando' || faseSocorro === 'consulta') return [];

  const missao = estado.missoes?.[estado.indiceMissao];
  const def = tipoDaMissao(missao?.tipo);
  if (!missao || !def) return [];
  if (def.travaOCarro?.(missao, estado)) return [];

  if (def.estacionaNoParque) {
    const noParque = obterNo(NO_PARQUE, mapa);
    const px = noParque?.x ?? mapa.ponte?.x ?? 0;
    const pz = noParque?.z ?? mapa.parque?.ruaZ ?? 23;
    return [{
      id: 'parque',
      alvo: {
        id: 'parque',
        tipo: 'parque',
        aresta: ['ponteSul', NO_PARQUE],
        parada: { x: px, z: pz },
      },
      x: px,
      z: pz,
      raio: RAIO_ANEL_PARQUE,
      certo: true,
      usarFrente: false,
      tipo: 'parque',
    }];
  }

  if (def.noDeChegada === NO_GARAGEM) {
    const alvoGaragem = alvoAtualParaAnel(missao, estado, mapa);
    if (!alvoGaragem?.parada) return [];
    return [{
      id: alvoGaragem.id || 'garagem',
      alvo: alvoGaragem,
      x: alvoGaragem.parada.x,
      z: alvoGaragem.parada.z,
      raio: RAIO_ANEL_GARAGEM,
      certo: true,
      usarFrente: false,
      tipo: 'alvo',
    }];
  }

  // Missões de proximidade, brinquedo ou perseguição não usam anel de parada.
  if (['lama', 'lavaRapido', 'estrelas', 'ponte', 'portao', 'bandido'].includes(def.tipo)) {
    return [];
  }

  const candidatos = candidatosDoMapaComBaloes(estado, mapa);
  // Alvos que só a missão conhece (as vagas do estacionamento, por exemplo).
  if (typeof def.candidatos === 'function') candidatos.push(...(def.candidatos(missao, estado, mapa) || []));
  const alvoMissao = alvoAtualParaAnel(missao, estado, mapa);
  if (alvoMissao?.parada && !candidatos.some(c => c.id === alvoMissao.id)) {
    candidatos.push(alvoMissao);
  }

  const vivo = obstaculosVivosDaMissao(missao)[0] || null;
  const aneis = [];
  const vistos = new Set();
  for (const alvo of candidatos) {
    if (!alvo?.parada || !alvo.id || vistos.has(alvo.id)) continue;
    if (!def.paraEm(missao, alvo, estado)) continue;
    vistos.add(alvo.id);
    const certo = Boolean(def.ehCerto(missao, alvo, estado));
    const raio = alvo.raioAnel ?? def.raioAnel ?? (def.tipo === 'combustivel'
      ? RAIO_ANEL_COMBUSTIVEL
      : (TIPOS_ANEL_TRABALHO.has(def.tipo) ? RAIO_ANEL_TRABALHO : RAIO_ANEL_PADRAO));
    const usarFrente = alvo.usarFrente ?? (alvo.anel ? false : (def.usarFrente ?? TIPOS_USAR_FRENTE.has(def.tipo)));
    // O anel fica na `parada` (na rua) ou, nos alvos fora da rua, no `anel` (meio da vaga).
    const centro = alvo.anel || alvo.parada;
    aneis.push({
      id: alvo.id,
      alvo,
      x: centro.x,
      z: centro.z,
      raio,
      certo,
      usarFrente,
      tipo: 'alvo',
      zonaViva: (certo && vivo)
        ? { x: vivo.x, z: vivo.z, raio: RAIO_CARRO + vivo.raio + FOLGA_ZONA_VIVA }
        : null,
    });
  }
  return aneis;
}

/**
 * Verifica se o carro entrou no anel certo (dispara encaixe mesmo andando)
 * ou parou dentro de um anel errado (só conta erro quando para).
 */
export function detectarChegadaNoAnel(estado, mapa = MAPA) {
  const carro = estado?.carro;
  if (!carro || carro.encaixe) return null;
  if (typeof carro.x !== 'number' || typeof carro.z !== 'number') return null;

  const aneis = aneisDaMissao(estado, mapa);
  if (!aneis.length) return null;

  const rumo = carro.rumo ?? Math.PI;
  const frente = frenteDoVeiculo(estado.veiculo || 'carro');
  const bx = carro.x - Math.sin(rumo) * frente;
  const bz = carro.z - Math.cos(rumo) * frente;
  const parado = Math.abs(carro.velocidade || 0) <= VELOCIDADE_PARADO_ANEL;

  let melhorCerto = null;
  let menorDistCerto = Infinity;
  let melhorErrado = null;
  let menorDistErrado = Infinity;

  for (const anel of aneis) {
    if (carro.anelIgnorado && carro.anelIgnorado === anel.id) continue;
    const distCentro = Math.hypot(carro.x - anel.x, carro.z - anel.z);
    const distBico = Math.hypot(bx - anel.x, bz - anel.z);
    let dist = anel.usarFrente ? Math.min(distBico, distCentro) : distCentro;
    // Encostado no paciente (ou no carro sem combustível), o freio de segurança não deixa
    // chegar mais perto: ali já é a chegada.
    if (dist > anel.raio && anel.zonaViva
      && Math.hypot(carro.x - anel.zonaViva.x, carro.z - anel.zonaViva.z) <= anel.zonaViva.raio) {
      dist = anel.raio;
    }
    if (dist > anel.raio) continue;

    if (anel.certo) {
      if (dist < menorDistCerto) {
        menorDistCerto = dist;
        melhorCerto = anel;
      }
    } else if (parado && dist < menorDistErrado) {
      menorDistErrado = dist;
      melhorErrado = anel;
    }
  }

  if (melhorCerto) return { acao: 'encaixar', anel: melhorCerto };
  if (melhorErrado) return { acao: 'erro', anel: melhorErrado };
  return null;
}

/** Cria o estado de encaixe suave do carro até a pose canônica do alvo. */
export function criarEncaixe(carro, destino, { alvo = null, tipo = 'alvo', missaoIndice = 0 } = {}) {
  const x0 = carro.x ?? 0;
  const z0 = carro.z ?? 0;
  const rumo0 = normalizarAngulo(carro.rumo ?? Math.PI);
  const x1 = destino.x;
  const z1 = destino.z;
  const rumo1 = normalizarAngulo(destino.rumo ?? rumo0);
  const dist = Math.hypot(x1 - x0, z1 - z0);
  const diffAng = Math.abs(diferencaAngular(rumo0, rumo1));
  const duracao = Math.max(
    DURACAO_ENCAIXE_MIN,
    Math.min(DURACAO_ENCAIXE_MAX, dist / 4.5 + diffAng / 4.0),
  );
  return {
    tipo,
    missaoIndice,
    alvo,
    x0,
    z0,
    rumo0,
    x1,
    z1,
    rumo1,
    tempo: 0,
    duracao,
  };
}

/** Avança o encaixe suave até a pose canônica, girando as rodas pelo deslocamento. */
export function avancarEncaixe(carro, dt) {
  const enc = carro?.encaixe;
  if (!enc) return { carro, concluido: false, encaixe: null };

  const duracao = Math.max(0.05, enc.duracao || DURACAO_ENCAIXE_MIN);
  const tempo = Math.min(duracao, (enc.tempo || 0) + Math.max(0, Number(dt) || 0));
  const u = Math.max(0, Math.min(1, tempo / duracao));
  const k = u * u * (3 - 2 * u);

  const nx = enc.x0 + (enc.x1 - enc.x0) * k;
  const nz = enc.z0 + (enc.z1 - enc.z0) * k;
  const diffRumo = diferencaAngular(enc.rumo0, enc.rumo1);
  const nRumo = normalizarAngulo(enc.rumo0 + diffRumo * k);
  const distPasso = Math.hypot(nx - (carro.x ?? nx), nz - (carro.z ?? nz));
  const concluido = u >= 1 - 1e-6;

  const proxCarro = {
    ...carro,
    x: concluido ? enc.x1 : nx,
    z: concluido ? enc.z1 : nz,
    rumo: concluido ? enc.rumo1 : nRumo,
    velocidade: 0,
    volante: 0,
    taxaGiro: 0,
    marchaAuto: false,
    curvaAssistida: null,
    preso: false,
    tempoPreso: 0,
    odometroRoda: (carro.odometroRoda || 0) + distPasso,
    encaixe: concluido ? null : { ...enc, tempo },
  };

  return { carro: proxCarro, concluido, encaixe: enc };
}

/** Posição exata do guaxinim no mundo (na faixa da direita da rota), igual à renderização 3D. */
export function posicaoMundialDoBandido(bandido, mapa = MAPA) {
  const rota = bandido?.rota;
  if (!rota?.pontos?.length) return null;
  const s = Math.max(0, Math.min(rota.comprimentoTotal, bandido.s ?? 0));
  let pontoBase = null;
  for (let i = 0; i < rota.pontos.length - 1; i += 1) {
    const a = rota.pontos[i];
    const b = rota.pontos[i + 1];
    if (s <= b.s + 1e-6 || i === rota.pontos.length - 2) {
      const span = Math.max(1e-6, b.s - a.s);
      const f = Math.max(0, Math.min(1, (s - a.s) / span));
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const direcao = Math.abs(dx) >= Math.abs(dz)
        ? (dx >= 0 ? 'leste' : 'oeste')
        : (dz >= 0 ? 'sul' : 'norte');
      pontoBase = {
        x: a.x + dx * f,
        z: a.z + dz * f,
        direcao,
        aresta: a.aresta && a.no === null ? a.aresta : b.aresta,
      };
      break;
    }
  }
  if (!pontoBase) {
    const u = rota.pontos.at(-1);
    pontoBase = { x: u.x, z: u.z, direcao: 'sul', aresta: u.aresta };
  }
  const vet = VETOR_POR_DIRECAO[pontoBase.direcao] || VETOR_POR_DIRECAO.sul;
  const faixa = mapa.faixaDireita ?? 1.1;
  return {
    x: pontoBase.x - vet[1] * faixa,
    z: pontoBase.z + vet[0] * faixa,
    fx: vet[0],
    fz: vet[1],
    direcao: pontoBase.direcao,
    aresta: pontoBase.aresta,
    eixoX: pontoBase.x,
    eixoZ: pontoBase.z,
  };
}

/** Cria o encaixe suave da polícia ao lado/atrás do guaxinim quando chega a <= 4 m na direção livre. */
export function criarEncaixeBandido(estado, bandido, mapa = MAPA) {
  const pos = posicaoMundialDoBandido(bandido, mapa);
  if (!pos || !estado?.carro) return null;

  const carro = estado.carro;
  const rumoCarro = normalizarAngulo(carro.rumo ?? Math.PI);
  const cFx = -Math.sin(rumoCarro);
  const cFz = -Math.cos(rumoCarro);
  const mesmoSentido = cFx * pos.fx + cFz * pos.fz >= -0.25;
  const faixa = mapa.faixaDireita ?? 1.1;

  // Vindo atrás/no mesmo sentido: para ~1,9 m atrás do guaxinim na mesma faixa.
  // Vindo de frente na outra mão: para ao lado dele na outra faixa.
  const destFx = mesmoSentido ? pos.fx : -pos.fx;
  const destFz = mesmoSentido ? pos.fz : -pos.fz;
  const rumoDest = normalizarAngulo(Math.atan2(-destFx || 0, -destFz || 0) || 0);
  const tx = mesmoSentido
    ? pos.x - pos.fx * 1.9
    : pos.eixoX - destFz * faixa - destFx * 0.8;
  const tz = mesmoSentido
    ? pos.z - pos.fz * 1.9
    : pos.eixoZ + destFx * faixa - destFz * 0.8;

  const livre = resolverColisao(mapa, tx, tz, RAIO_CARRO, {
    ponteBaixa: estado?.ponte?.baixa ?? true,
    portaoAberto: estado?.portao?.aberto ?? true,
  });

  const alvo = {
    id: 'guaxinim',
    tipo: 'bandido',
    x: pos.eixoX,
    z: pos.eixoZ,
    parada: { x: pos.eixoX, z: pos.eixoZ },
    aresta: pos.aresta || ['x0z-22', 'x0z0'],
    direcao: pos.direcao,
  };

  return criarEncaixe(
    carro,
    { x: livre.x, z: livre.z, rumo: rumoDest },
    { alvo, tipo: 'bandido', missaoIndice: estado.indiceMissao || 0 },
  );
}
