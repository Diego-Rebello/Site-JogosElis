// caderno.js — regras puras do Caderno da Exploradora e do crescimento (sem three, sem DOM).

import {
  ILHAS_DO_CEU, LUGARES, alturaDoTerreno, todasAsIlhas, topoDaIlhaDoCeu,
} from './mundo.js';
import {
  FUMAROLAS, LAGO_DA_CRATERA, PRAIA_DO_BERCARIO,
} from './ilha-misteriosa.js';
import { espalharIlha } from './espalhamento.js';
import {
  ABAS_CADERNO, ENTRADAS, ENTRADAS_ORIGINAIS, ENTRADA_POR_ID,
} from './dados.js';

export const FASE_ATIVA = 'D';
export const ORDEM_FASES = Object.freeze(['A', 'B', 'C', 'D']);
export const TEMPO_MIRA_DESCOBERTA = 0.8;
export const ANGULO_MIRA_MUNDO_GRAUS = 30;
export const ANGULO_MIRA_CEU_GRAUS = 25;
/** Raio do gramado do Campo de Pouso para as entradas com requisito `pouso`. */
export const RAIO_POUSO = 22;
/** Distância até a beira de qualquer Ilha do Céu que já conta como “chegou” (Etapa B3). */
export const ALCANCE_ILHAS_DO_CEU = 30;
/** Meia largura da coluna de chuva embaixo da nuvem (a mesma de cena/ceu.js). */
export const RAIO_COLUNA_CHUVA = 32;

const COS_MIRA_MUNDO = Math.cos((ANGULO_MIRA_MUNDO_GRAUS * Math.PI) / 180);
const COS_MIRA_CEU = Math.cos((ANGULO_MIRA_CEU_GRAUS * Math.PI) / 180);
const COS_MIRA_POR_SOL = Math.cos((40 * Math.PI) / 180);
const COS_MIRA_CADENTE = Math.cos((38 * Math.PI) / 180);

const ORDEM_IDADES = Object.freeze(['filhote', 'jovem', 'adulto']);

const cacheEspalhados = new Map();

function pontosEspalhados(ilhaId, itens) {
  const chave = `${ilhaId}:${itens.join(',')}`;
  if (!cacheEspalhados.has(chave)) {
    const ilha = todasAsIlhas().find(i => i.id === ilhaId);
    const lista = ilha
      ? espalharIlha(ilha)
        .filter(it => itens.includes(it.tipo))
        .map(it => ({ x: it.x, y: it.y + 0.7, z: it.z }))
      : [];
    cacheEspalhados.set(chave, lista);
  }
  return cacheEspalhados.get(chave);
}

/** Verifica se a fase da entrada já está ativa no jogo. */
export function faseAtiva(faseEntrada, faseAtual = FASE_ATIVA) {
  const idxEntrada = ORDEM_FASES.indexOf(faseEntrada);
  const idxAtual = ORDEM_FASES.indexOf(faseAtual);
  if (idxEntrada === -1 || idxAtual === -1) return false;
  return idxEntrada <= idxAtual;
}

/** Devolve a distância mínima de brilho ✨ pelo nível do jogo (seção 1.6). */
export function alcanceBrilho(nivel) {
  if (nivel === 'passeio') return 90;
  if (nivel === 'desafio') return 25;
  return 60;
}

/** Devolve todos os pontos 3D no mundo associados a uma entrada (`[]` para entradas do céu). */
export function pontosDaEntrada(entrada, contexto = null) {
  if (!entrada?.onde) return [];
  const o = entrada.onde;
  if (entrada.aba === 'bichos' && contexto?.posicoesBichos?.[entrada.id]) {
    const p = contexto.posicoesBichos[entrada.id];
    return [{ x: p.x, y: p.y + 0.5, z: p.z }];
  }
  switch (o.tipo) {
    case 'lugar': {
      const l = LUGARES.find(item => item.id === o.id);
      if (!l) return [];
      return [{ x: l.x, y: Math.max(0, alturaDoTerreno(l.x, l.z)) + 1.2, z: l.z }];
    }
    case 'ilha': {
      const ilha = todasAsIlhas().find(i => i.id === o.id);
      if (!ilha) return [];
      return [{ x: ilha.x, y: Math.max(0, alturaDoTerreno(ilha.x, ilha.z)) + 4, z: ilha.z }];
    }
    case 'ponto':
      return [{ x: o.x, y: o.y ?? Math.max(0, alturaDoTerreno(o.x, o.z)) + 1.0, z: o.z }];
    case 'ilhas-do-ceu':
      return ILHAS_DO_CEU.map(ic => ({ x: ic.x, y: topoDaIlhaDoCeu(ic, ic.x, ic.z) + 2, z: ic.z }));
    case 'pontos':
      return o.pontos.map(p => ({
        x: p.x,
        y: p.y ?? Math.max(0, alturaDoTerreno(p.x, p.z)) + 2.2,
        z: p.z,
      }));
    case 'espalhado':
      return pontosEspalhados(o.ilha, o.items ?? [o.item]);
    case 'ilha-nova': {
      const il = contexto?.ilhaNova;
      if (!il) return [];
      if (o.ponto === 'bercario' && il.bercario) {
        return [{ x: il.bercario.x, y: Math.max(0, alturaDoTerreno(il.bercario.x, il.bercario.z)) + 0.5, z: il.bercario.z }];
      }
      if (o.ponto === 'circulo-1' && il.terra?.[0]) {
        const c = il.terra[0];
        return [{ x: c.x, y: Math.max(0, alturaDoTerreno(c.x, c.z)) + 0.5, z: c.z }];
      }
      if (o.ponto === 'coco' && il.dados?.posCoco) {
        const c = il.dados.posCoco;
        return [{ x: c.x, y: c.y ?? 0.8, z: c.z }];
      }
      if (o.ponto === 'filhote-brasa' && il.filhotes?.brasa) {
        const f = il.dados?.posFilhotes?.brasa ?? FUMAROLAS[1];
        return [{ x: f.x, y: Math.max(0, alturaDoTerreno(f.x, f.z)) + 0.8, z: f.z }];
      }
      if (o.ponto === 'filhote-nuvem' && il.filhotes?.nuvem) {
        const f = il.dados?.posFilhotes?.nuvem ?? LAGO_DA_CRATERA;
        return [{ x: f.x, y: Math.max(0, alturaDoTerreno(f.x, f.z)) + 0.8, z: f.z }];
      }
      if (o.ponto === 'filhote-folha' && il.filhotes?.folha && il.terra?.[0]) {
        const f = il.dados?.posFilhotes?.folha ?? il.terra[0];
        return [{ x: f.x, y: Math.max(0, alturaDoTerreno(f.x, f.z)) + 0.8, z: f.z }];
      }
      return [];
    }
    default:
      return [];
  }
}

/** Encontra o ponto da entrada mais próximo de `(x, y, z)`. */
export function pontoMaisProximo(entrada, ref, contexto = null) {
  const pts = pontosDaEntrada(entrada, contexto);
  if (pts.length === 0) return null;
  let melhor = pts[0];
  let melhorD2 = Infinity;
  for (const p of pts) {
    const dx = p.x - ref.x;
    const dy = (ref.y !== undefined ? p.y - ref.y : 0);
    const dz = p.z - ref.z;
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < melhorD2) {
      melhorD2 = d2;
      melhor = p;
    }
  }
  return melhor;
}

/** Distância de um ponto até a Ilha do Céu mais próxima (a pedra pendurada também conta). */
export function distanciaAteIlhasDoCeu(pos) {
  let melhor = Infinity;
  for (const ic of ILHAS_DO_CEU) {
    const dh = Math.max(0, Math.hypot(pos.x - ic.x, pos.z - ic.z) - ic.raio);
    const dv = Math.max(0, pos.y - (ic.y + 1), ic.y - ic.raio * 0.8 - pos.y);
    melhor = Math.min(melhor, Math.hypot(dh, dv));
  }
  return melhor;
}

/** Confere se os requisitos de hora, poder, idade ou atividade estão cumpridos. */
export function requisitoCumprido(entrada, contexto = {}) {
  const req = entrada?.requisito;
  if (!req) return true;

  const h = Number.isFinite(contexto.hora) ? ((contexto.hora % 24) + 24) % 24 : 9;

  if (req.tipo === 'chocar') return Boolean(contexto.chocou);
  if (req.tipo === 'relogio') return Boolean(contexto.relogioFeito);
  if (req.tipo === 'pouso') return contexto.modo === 'chao';
  if (req.tipo === 'ilha' || req.tipo === 'ilha-pouso') {
    const il = contexto.ilhaNova;
    if (!il?.aberta) return false;
    const faseIlha = il.fase ?? 0;
    if (req.fase !== undefined && faseIlha !== req.fase) return false;
    if (req.faseMin !== undefined && faseIlha < req.faseMin) return false;
    if (req.etapa && il.etapa !== req.etapa) return false;
    if (req.bercario && !il.bercario) return false;
    if (req.filhote && !il.filhotes?.[req.filhote]) return false;
    if (req.terra && !(il.terra?.length > 0)) return false;
    if (req.coco && !il.dados?.cocoChegou) return false;
    if (req.cicloCompleto && (il.ciclo?.length ?? 0) < 4) return false;
    if (req.tipo === 'ilha-pouso' && !contexto.apenasBrilho) {
      if (contexto.modo !== 'chao' || (contexto.posDragao?.y ?? 99) >= 4) return false;
    }
    return true;
  }
  // Dragões do céu: ela já subiu pela corrente (ou tem a Rajada) e está lá no alto.
  if (req.tipo === 'corrente-de-ar') {
    return Boolean(contexto.subiuCorrente || contexto.poderes?.includes?.('rajada') || (contexto.posDragao?.y ?? 0) >= 95);
  }
  // Corrente de ar: só conta quando ela entra na coluna (o evento 'corrente' do voo marca em jogo.js).
  if (req.tipo === 'corrente') return Boolean(contexto.naCorrente);
  // O mesmo horário em que os bichos do dia aparecem na cena (`bichoAtivoNaHora`, Etapa B2).
  if (req.hora === 'dia' && !(h >= 6 && h < 18)) return false;
  if (req.hora === 'tarde' && !(h >= 16.5 && h < 18.5)) return false;
  if (req.hora === 'noite' && !(h >= 19 || h < 5)) return false;

  if (req.horaMin !== undefined && h < req.horaMin) return false;
  if (req.horaMax !== undefined && h > req.horaMax) return false;

  if (req.poder && !contexto.poderes?.includes?.(req.poder)) return false;
  if (req.amigo && contexto.amigos?.[req.amigo]?.etapa !== 'amigo') return false;
  if (req.idade) {
    const iAtual = ORDEM_IDADES.indexOf(contexto.idade ?? 'filhote');
    const iReq = ORDEM_IDADES.indexOf(req.idade);
    if (iAtual < iReq) return false;
  }

  return true;
}

function normalizarVetor(v) {
  if (!v) return null;
  const mag = Math.hypot(v.x, v.y, v.z);
  if (!mag || !Number.isFinite(mag)) return null;
  return { x: v.x / mag, y: v.y / mag, z: v.z / mag };
}

/**
 * Decide se a entrada está em condições de ser descoberta neste quadro (seção 1.6).
 * As 3 condições (perto, na mira e requisito cumprido) precisam se manter por >= 0,8 s.
 */
export function podeDescobrir(entrada, contexto = {}, tempoNaMira = 0) {
  if (!entrada) return false;
  const faseAtual = contexto.faseAtual ?? FASE_ATIVA;
  if (!faseAtiva(entrada.fase, faseAtual)) return false;
  if (!requisitoCumprido(entrada, contexto)) return false;

  if (entrada.requisito?.tipo === 'chocar') {
    return Boolean(contexto.chocou);
  }

  const posRef = contexto.posDragao ?? contexto.posCamera;
  const o = entrada.onde;

  if (o?.tipo === 'historia') {
    return false;
  }

  // Entradas de ilha inteira: basta entrar no raio da ilha, sem exigir mira.
  if (o?.tipo === 'ilha') {
    if (!posRef) return false;
    const ilha = todasAsIlhas().find(i => i.id === o.id);
    if (!ilha) return false;
    const raio = entrada.raio ?? ilha.raio;
    return Math.hypot(posRef.x - ilha.x, posRef.z - ilha.z) <= raio;
  }

  // Ilhas do Céu: basta chegar a 30 m da beira de qualquer uma das cinco, sem exigir mira.
  if (o?.tipo === 'ilhas-do-ceu') {
    return Boolean(posRef) && distanciaAteIlhasDoCeu(posRef) <= ALCANCE_ILHAS_DO_CEU;
  }

  // Campo de Pouso e Areia Preta: basta pousar no raio sem exigir mira.
  if (entrada.requisito?.tipo === 'pouso' || entrada.requisito?.tipo === 'ilha-pouso') {
    if (!posRef) return false;
    const alvo = pontoMaisProximo(entrada, posRef, contexto);
    if (!alvo) return false;
    const r = entrada.requisito.tipo === 'ilha-pouso' ? (entrada.raio ?? 26) : RAIO_POUSO;
    return Math.hypot(posRef.x - alvo.x, posRef.z - alvo.z) <= r;
  }

  if (tempoNaMira < TEMPO_MIRA_DESCOBERTA) return false;

  const dirCam = normalizarVetor(contexto.dirCamera);
  if (!dirCam) return false;

  // Entradas do céu: sem limite de distância (exceto nuvem de chuva, com raio 60 m); basta a mira.
  if (o?.tipo === 'ceu') {
    if (o.alvo === 'oeste') {
      return -dirCam.x >= COS_MIRA_POR_SOL && dirCam.y > -0.15;
    }
    if (o.alvo === 'nuvem-de-chuva') {
      const posChuva = contexto.direcoesCeu?.posChuva ?? contexto.clima?.posChuva;
      if (!posChuva || !posRef) return false;
      const dHoriz = Math.hypot(posRef.x - posChuva.x, posRef.z - posChuva.z);
      if (dHoriz > (entrada.raio ?? 60)) return false;
      // Debaixo da chuva não precisa mirar. De fora, vale olhar para qualquer altura da coluna:
      // a nuvem fica acima do teto de voo do jovem, e a câmera dela quase nunca olha tão para cima.
      if (dHoriz <= RAIO_COLUNA_CHUVA) return true;
      const posCam = contexto.posCamera ?? posRef;
      const rumo = normalizarVetor({ x: posChuva.x - posCam.x, y: 0, z: posChuva.z - posCam.z });
      const frente = normalizarVetor({ x: dirCam.x, y: 0, z: dirCam.z });
      if (!rumo || !frente) return true;
      return frente.x * rumo.x + frente.z * rumo.z >= COS_MIRA_MUNDO;
    }
    const dirAlvo = normalizarVetor(contexto.direcoesCeu?.[o.alvo]);
    if (!dirAlvo) return false;
    const dot = dirCam.x * dirAlvo.x + dirCam.y * dirAlvo.y + dirCam.z * dirAlvo.z;
    const limiteCos = o.alvo === 'estrela-cadente' ? COS_MIRA_CADENTE : COS_MIRA_CEU;
    return dot >= limiteCos;
  }

  if (!posRef) return false;
  const alvo = pontoMaisProximo(entrada, posRef, contexto);
  if (!alvo) return false;

  const raio = entrada.raio ?? 20;
  const dist = Math.hypot(posRef.x - alvo.x, posRef.y - alvo.y, posRef.z - alvo.z);
  if (dist > raio) return false;

  const posCam = contexto.posCamera ?? posRef;
  const vAlvo = normalizarVetor({
    x: alvo.x - posCam.x,
    y: alvo.y - posCam.y,
    z: alvo.z - posCam.z,
  });
  if (!vAlvo) return true; // Câmera em cima do alvo
  const dot = dirCam.x * vAlvo.x + dirCam.y * vAlvo.y + dirCam.z * vAlvo.z;
  return dot >= COS_MIRA_MUNDO;
}

/** Verifica se um ponto está na mira + raio (sem exigir ainda 0,8 s) para acumular tempoNaMira. */
export function naMiraParaAcumular(entrada, contexto = {}) {
  return podeDescobrir(entrada, contexto, TEMPO_MIRA_DESCOBERTA);
}

/** Mapa normalizado `{ [id]: { dia, quadrado } }` a partir do estado do jogo. */
export function mapaCaderno(estado) {
  if (estado?.caderno && typeof estado.caderno === 'object') {
    return estado.caderno;
  }
  const mapa = {};
  for (const id of estado?.descobertas ?? []) {
    mapa[id] = { dia: 1, quadrado: 'D6' };
  }
  return mapa;
}

/** Marca uma entrada no caderno (idempotente). Mantém `caderno` e `descobertas` sincronizados. */
export function descobrir(estado, id, { dia = 1, quadrado = 'D6' } = {}) {
  const entrada = ENTRADA_POR_ID[id];
  if (!entrada) {
    return { estado, nova: false, entrada: null };
  }
  const atual = mapaCaderno(estado);
  if (atual[id]) {
    return { estado, nova: false, entrada };
  }
  const novoCaderno = { ...atual, [id]: { dia, quadrado } };
  const novasDescobertas = Array.isArray(estado.descobertas) && estado.descobertas.includes(id)
    ? estado.descobertas
    : [...(estado.descobertas ?? []), id];

  return {
    estado: {
      ...estado,
      caderno: novoCaderno,
      descobertas: novasDescobertas,
    },
    nova: true,
    entrada,
  };
}

/** Devolve os totais descobertos no geral, por aba e por ilha. */
export function contagens(estado) {
  const descobertasMap = mapaCaderno(estado);
  const temId = id => Boolean(descobertasMap[id]);

  const porAba = {};
  for (const aba of ABAS_CADERNO) {
    const lista = ENTRADAS.filter(e => e.aba === aba.id);
    porAba[aba.id] = {
      tem: lista.filter(e => temId(e.id)).length,
      total: aba.total,
    };
  }

  const porIlha = {};
  const idsIlhas = [...todasAsIlhas().map(i => i.id), 'misteriosa', 'ceu', 'arquipelago'];
  for (const ilhaId of new Set(idsIlhas)) {
    const lista = ENTRADAS.filter(e => e.ilha === ilhaId);
    porIlha[ilhaId] = {
      tem: lista.filter(e => temId(e.id)).length,
      total: lista.length,
    };
  }

  const total = ENTRADAS_ORIGINAIS.filter(e => temId(e.id)).length;
  return {
    total,
    totalMaximo: ENTRADAS_ORIGINAIS.length,
    porAba,
    porIlha,
  };
}

/**
 * Decide se o dragão deve crescer agora (D5):
 * - filhote -> jovem ao atingir 8 descobertas;
 * - jovem -> adulto com 4 amigos e 40 descobertas.
 */
export function deveCrescer(estado) {
  const idade = estado?.dragao?.idade ?? 'filhote';
  const totalDescobertas = Object.keys(mapaCaderno(estado)).length;
  const totalAmigos = Object.values(estado?.amigos ?? {}).filter(a => a?.etapa === 'amigo').length;

  if (idade === 'filhote' && totalDescobertas >= 8) {
    return 'jovem';
  }
  if (idade === 'jovem' && totalAmigos >= 4 && totalDescobertas >= 40) {
    return 'adulto';
  }
  return null;
}

/** Lista entradas ativas ainda não descobertas cujo requisito já está pronto (para os brilhos ✨). */
export function entradasComBrilho(estado, contexto = {}) {
  const descobertasMap = mapaCaderno(estado);
  const faseAtual = contexto.faseAtual ?? FASE_ATIVA;
  const ctx = {
    ...contexto,
    ilhaNova: contexto.ilhaNova ?? estado?.ilhaNova,
    apenasBrilho: true,
  };
  return ENTRADAS.filter((e) => {
    if (descobertasMap[e.id]) return false;
    if (!faseAtiva(e.fase, faseAtual)) return false;
    if (!e.onde || e.onde.tipo === 'ceu' || e.onde.tipo === 'ilha' || e.onde.tipo === 'historia') return false;
    const soChegando = e.requisito?.tipo === 'pouso' || e.requisito?.tipo === 'corrente';
    if (e.requisito && !soChegando && !requisitoCumprido(e, ctx)) return false;
    return true;
  });
}
