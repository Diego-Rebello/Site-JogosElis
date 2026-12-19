// amigos.js — máquinas de estado puras dos 7 amigos dragões e suas atividades (PURO: sem three e sem DOM).
// Segue as seções 1.9, 1.10 e Apêndices A.4, C.4 e C.5 do plano J16.

import {
  LUGARES, RUMOS, alturaDoTerreno, criarSorteio, quadradoDe, rumoDe,
} from './mundo.js';
import { CRISTAIS_CANTANTES } from './obstaculos.js';
import { FALAS_AMIGOS, FALAS_SANTUARIO, formatarFala, rumoPorExtenso } from './falas.js';
import { FASE_ATIVA, descobrir, faseAtiva } from './caderno.js';
import { faseDaLua, noiteDoRelogio } from './tempo.js';

export const AMIGOS_IDS = Object.freeze(['folha', 'brasa', 'gelo', 'agua', 'cristal', 'nuvem', 'lua']);

export const PODER_DO_AMIGO = Object.freeze({
  folha: 'faro',
  brasa: 'brasa',
  gelo: 'gelo',
  agua: 'mergulho',
  cristal: 'canto',
  nuvem: 'rajada',
  lua: 'lua',
});

export const ENTRADA_DO_AMIGO = Object.freeze({
  folha: 'dragao-folha',
  brasa: 'dragao-brasa',
  gelo: 'dragao-gelo',
  agua: 'dragao-agua',
  cristal: 'dragao-cristal',
  nuvem: 'dragao-nuvem',
  lua: 'dragao-lua',
});

export const NOME_AMIGO = Object.freeze({
  folha: 'dragão-folha',
  brasa: 'dragão-brasa',
  gelo: 'dragão-gelo',
  agua: 'dragão-d’água',
  cristal: 'dragão-cristal',
  nuvem: 'dragão-nuvem',
  lua: 'dragão-lua',
});

/**
 * Os 7 poleiros do Santuário, a 25 m do Ninho e longe das árvores (1.14 / D1). `angulo` em graus, do
 * leste para o sul, na ordem em que a câmera do Festival passa; no Festival os 7 estão juntos.
 */
export const POLEIROS_SANTUARIO = Object.freeze(Object.fromEntries(Object.entries({
  folha: 350, brasa: 35, gelo: 95, agua: 150, cristal: 225, nuvem: 280, lua: 310,
}).map(([id, angulo]) => {
  const a = (angulo * Math.PI) / 180;
  return [id, Object.freeze({ x: -18 + Math.cos(a) * 25, z: 262 + Math.sin(a) * 25, angulo })];
})));

const POLEIROS_CENTRO = Object.freeze({ x: -18, z: 262 });

/** Os 6 esconderijos do dragão-folha na Floresta (Apêndice C.5). */
export const ESCONDERIJOS_FOLHA = Object.freeze([
  Object.freeze({ x: -355, z: 145 }),
  Object.freeze({ x: -430, z: 115 }),
  Object.freeze({ x: -445, z: 55 }),
  Object.freeze({ x: -380, z: 15 }),
  Object.freeze({ x: -325, z: 85 }),
  Object.freeze({ x: -410, z: 160 }),
]);

const MARCOS_FLORESTA = Object.freeze([
  { id: 'circulo-de-cogumelos', doNome: 'do Círculo de Cogumelos', x: -355, z: 145 },
  { id: 'arvore-oca', doNome: 'da Árvore Oca', x: -435, z: 45 },
  { id: 'mirante-floresta', doNome: 'do Mirante da Floresta', x: -360, z: 40 },
]);

/** Os 8 braseiros em volta do Círculo dos Braseiros (1.10.2, C2). */
const CENTRO_BRASEIROS = LUGARES.find(l => l.id === 'braseiros');
export const BRASEIROS_ALVOS = Object.freeze(
  Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    const x = Math.round((CENTRO_BRASEIROS.x + Math.sin(a) * 10) * 100) / 100;
    const z = Math.round((CENTRO_BRASEIROS.z - Math.cos(a) * 10) * 100) / 100;
    return Object.freeze({
      indice: i,
      rumo: RUMOS[i],
      x,
      y: Math.max(0, alturaDoTerreno(x, z)),
      z,
    });
  }),
);

/**
 * Zona de sombra na Gruta Fria e os 3 blocos de gelo na beira da geleira (1.10.3 / C.5, C3). Eles
 * ficam no patamar plano do lado oeste dela: no meio da geleira, o gelo (2,6 m) os cobria.
 */
export const ZONA_SOMBRA_GRUTA = Object.freeze({ x: 425, z: -175, raio: 12 });
export const BLOCOS_GELEIRA = Object.freeze([
  Object.freeze({ x: 456, z: -297 }),
  Object.freeze({ x: 456, z: -302.5 }),
  Object.freeze({ x: 460, z: -307 }),
]);
/**
 * Cachoeira dos Picos, que congela com o Sopro gelado (C3 / C.5): desce o paredão a leste do Lago
 * Congelado. `CACHOEIRA_PICOS` é o pé dela; o caminho vai de cima para baixo, como os `RIOS`.
 */
export const CACHOEIRA_PICOS = Object.freeze({ x: 433, z: -226 });
export const CAMINHO_CACHOEIRA = Object.freeze({
  pontos: [[448, -233.8], [441.5, -230], [436.5, -227.5], [432, -225.5]],
  larguras: [1.6, 2.2, 2.7, 3.3],
});

/** Ilhota central e as 5 pérolas rasas da Lagoa de Cristal (1.10.4 / Apêndice C.5, C4). */
export const ILHOTA_LAGOA = Object.freeze({ x: 405, z: 255 });
export const PEROLAS_LAGOA = Object.freeze([
  Object.freeze({ rumo: 'NE', x: 445, z: 215 }),
  Object.freeze({ rumo: 'SE', x: 455, z: 285 }),
  Object.freeze({ rumo: 'S', x: 415, z: 305 }),
  Object.freeze({ rumo: 'O', x: 365, z: 245 }),
  Object.freeze({ rumo: 'N', x: 395, z: 195 }),
]);

/** Os 5 Cristais Cantantes no Cânion (1.10.5 / C5) e tamanhos das sequências (C.4). */
const CENTRO_CRISTAIS = LUGARES.find(l => l.id === 'cristais-cantantes');
export const CRISTAIS_MUNDO = Object.freeze(
  CRISTAIS_CANTANTES.map(([dx, dz, escala], indice) => {
    const x = CENTRO_CRISTAIS.x + dx;
    const z = CENTRO_CRISTAIS.z + dz;
    return Object.freeze({
      indice,
      x,
      y: Math.max(0, alturaDoTerreno(x, z)),
      z,
      escala,
    });
  }),
);
export const SEQUENCIAS_CRISTAL = Object.freeze({
  passeio: Object.freeze([2, 3, 3]),
  aventura: Object.freeze([3, 4, 5]),
  desafio: Object.freeze([4, 5, 6, 7]),
});

const NINHO_LUA = LUGARES.find(l => l.id === 'ninho');
/** Ele voa em círculos de 40 m sobre o Ninho (C7): dali dá para conversar do chão. */
const RAIO_CONVERSA_LUA = 45;
/** Precisa ficar virada para o sul um instante, como nas descobertas por mira (1.6). */
const TEMPO_OLHANDO_SUL = 0.8;
/** Se já estava virada para o sul ao começar, espera ela ler o pedido antes do “Isso!”. */
const TEMPO_LENDO_PEDIDO_SUL = 14;

/** Retorna verdadeiro no período noturno do arquipélago (19h às 5h). */
export function ehNoite(hora = 9) {
  const h = ((hora % 24) + 24) % 24;
  return h >= 19 || h < 5;
}

/** Verdadeiro quando o dragão aponta para o sul (180° ± 22,5°) para achar o Cruzeiro do Sul (C7). */
export function olhandoParaSul(direcao = 0) {
  const diff = ((((direcao - 180) % 360) + 540) % 360) - 180;
  return Math.abs(diff) <= 22.5;
}

/** Os 8 anéis de vento entre as 5 Ilhas do Céu (1.10.6 / Apêndice C.5, C6). */
export const ANEIS_DE_VENTO = Object.freeze([
  Object.freeze({ indice: 0, x: -65, y: 134, z: -75 }),
  Object.freeze({ indice: 1, x: -32, y: 145, z: -56 }),
  Object.freeze({ indice: 2, x: -22, y: 155, z: -108 }),
  Object.freeze({ indice: 3, x: -52, y: 169.5, z: -152 }),
  Object.freeze({ indice: 4, x: -105, y: 154, z: -158 }),
  Object.freeze({ indice: 5, x: -154, y: 138, z: -112 }),
  Object.freeze({ indice: 6, x: -162, y: 118, z: -55 }),
  Object.freeze({ indice: 7, x: -125, y: 126, z: -72 }),
]);

/** Onde o dragão-cristal fica, na beira da roda. */
const CASA_CRISTAL = Object.freeze({ x: CENTRO_CRISTAIS.x + 5, z: CENTRO_CRISTAIS.z + 7 });
/** Dentro da roda ela escuta e canta; só ao passar de 25 m a música volta para o começo. */
const RAIO_RODA_CRISTAIS = 18;
const RAIO_SAIU_DA_RODA = 25;
/** A música da rodada, do começo: a 1.ª nota toca depois de um intervalo, com ela na roda. */
const MUSICA_DO_COMECO = Object.freeze({
  fase: 'tocando',
  indiceTocando: 0,
  tempoNota: 0,
  entrada: Object.freeze([]),
  cristalAceso: -1,
  tempoBrilho: 0,
});

/**
 * Retorna o índice (0..4) do cristal mais alinhado com a direção atual do dragão dentro da roda
 * (<= 18 m), ou -1. Perto do dragão-cristal e virada para ele, também é -1: ali o E é conversar.
 */
export function cristalNaDirecao(pos, direcao = 0) {
  if (!pos || Math.hypot(pos.x - CENTRO_CRISTAIS.x, pos.z - CENTRO_CRISTAIS.z) > RAIO_RODA_CRISTAIS) return -1;
  const rad = (direcao * Math.PI) / 180;
  const fx = Math.sin(rad);
  const fz = -Math.cos(rad);
  const alinhamento = (alvo) => {
    const dx = alvo.x - pos.x;
    const dz = alvo.z - pos.z;
    const dist = Math.hypot(dx, dz);
    return dist <= 0.2 ? 0.82 : ((dx / dist) * fx + (dz / dist) * fz);
  };
  let melhor = 0;
  let melhorDot = -Infinity;
  for (const c of CRISTAIS_MUNDO) {
    const dot = alinhamento(c);
    if (dot > melhorDot) {
      melhorDot = dot;
      melhor = c.indice;
    }
  }
  const pertoDoDragao = Math.hypot(pos.x - CASA_CRISTAL.x, pos.z - CASA_CRISTAL.z) <= 8;
  return pertoDoDragao && alinhamento(CASA_CRISTAL) > melhorDot ? -1 : melhor;
}

/**
 * A música dos cristais volta para o começo da rodada, sem perder a rodada. Ao abrir um mundo salvo
 * no meio da música, ninguém lembra das notas que já tocaram.
 */
export function recomecarMusicaDosCristais(estado) {
  const cristal = obterEstadoAmigo(estado, 'cristal');
  if (cristal.etapa !== 'atividade') return estado;
  return atualizarRegistroAmigo(estado, 'cristal', {
    ...cristal,
    dados: { ...cristal.dados, ...MUSICA_DO_COMECO },
  });
}

/** Índice do rumo oposto na rosa de 8 rumos (C2). */
export function rumoOposto(indice) {
  return ((indice % 8) + 8 + 4) % 8;
}

const COS_MIRA_AMIGO = Math.cos((30 * Math.PI) / 180);
const DURACAO_VOO_FOLHA = 2.6;

function sementeDoEstado(estado, sal = 1901) {
  const base = String(estado?.criadoEm || 'ilhas-dos-dragoes');
  let h = sal >>> 0;
  for (let i = 0; i < base.length; i += 1) {
    h = (Math.imul(h, 31) + base.charCodeAt(i)) >>> 0;
  }
  return h || sal;
}

function rumoEntrePontos(de, para) {
  const ang = (Math.atan2(para.x - de.x, -(para.z - de.z)) * 180) / Math.PI;
  return rumoDe(ang);
}

function lugarPorId(id) {
  return LUGARES.find(l => l.id === id);
}

function noChaoPonto(x, z) {
  return { x, y: Math.max(0, alturaDoTerreno(x, z)), z };
}

function normalizarEstadoAmigo(raw) {
  const etapa = ['escondido', 'encontrado', 'atividade', 'amigo'].includes(raw?.etapa)
    ? raw.etapa
    : 'escondido';
  return {
    etapa,
    passo: Number.isFinite(raw?.passo) ? raw.passo : 0,
    dados: raw?.dados && typeof raw.dados === 'object' ? { ...raw.dados } : {},
  };
}

export function obterEstadoAmigo(estado, id) {
  return normalizarEstadoAmigo(estado?.amigos?.[id]);
}

function atualizarRegistroAmigo(estado, id, info) {
  return {
    ...estado,
    amigos: {
      ...(estado?.amigos ?? {}),
      [id]: {
        etapa: info.etapa,
        passo: info.passo ?? 0,
        dados: info.dados ?? {},
      },
    },
  };
}

function concederAmizade(estado, amigoId, eventos) {
  const poder = PODER_DO_AMIGO[amigoId];
  const poderesAtuais = estado?.poderes ?? [];
  const novosPoderes = poder && !poderesAtuais.includes(poder)
    ? [...poderesAtuais, poder]
    : [...poderesAtuais];
  const escolherAuto = ['brasa', 'gelo', 'canto'].includes(poder) && !estado?.poderEscolhido
    ? poder
    : estado?.poderEscolhido ?? null;

  let proximo = {
    ...estado,
    poderes: novosPoderes,
    poderEscolhido: escolherAuto,
  };

  const pos = proximo.posicao ?? { x: 0, z: 250 };
  const rDesc = descobrir(proximo, ENTRADA_DO_AMIGO[amigoId], {
    dia: proximo.relogio?.dia ?? 1,
    quadrado: quadradoDe(pos.x, pos.z),
  });
  if (rDesc.nova) {
    proximo = rDesc.estado;
    eventos.push({ tipo: 'descoberta', id: rDesc.entrada.id, entrada: rDesc.entrada });
  }
  eventos.push({ tipo: 'amigo', amigo: amigoId });
  if (poder && !poderesAtuais.includes(poder)) {
    eventos.push({ tipo: 'poder', poder, amigo: amigoId });
  }
  eventos.push({ tipo: 'salvar' });
  return proximo;
}

/** Raio do Santuário em volta do Ninho: os poleiros ficam a 25 m do centro. */
export const RAIO_SANTUARIO = 38;

/**
 * O amigo que voa junto conversa (balão com “Até logo”) só no Santuário e só quando não há outra
 * ação: ele fica sempre a 5–8 m dela, e em qualquer outro lugar o E é do poder, do Ninho, dos
 * segredos e das atividades. Longe do Santuário, o “Até logo” fica na pausa (seção 3.5).
 */
export function companhiaPertoParaFalar(estado, contexto = {}) {
  const id = estado?.companhia;
  const posC = contexto?.posCompanhia;
  const p = estado?.posicao;
  if (!id || !posC || !p || !NOME_AMIGO[id]) return null;
  if (Math.hypot(p.x - POLEIROS_CENTRO.x, p.z - POLEIROS_CENTRO.z) > RAIO_SANTUARIO) return null;
  if (Math.hypot(p.x - posC.x, p.z - posC.z) > 8 || Math.abs(p.y - posC.y) > 7) return null;
  return { tipo: 'santuario', amigo: id, naCompanhia: true, rotulo: `E: conversar com o ${NOME_AMIGO[id]}` };
}

/** Verdadeiro quando o amigo já está no Santuário do Ninho (1.14 / D1). */
export function estaNoSantuario(estado, amigoId, faseAtual = FASE_ATIVA) {
  if (!faseAtiva('D', faseAtual)) return false;
  const emFesta = Boolean(estado?.festivalEmCurso || estado?.ilhaNova?.parte3?.etapa === 'festa');
  if (estado?.companhia === amigoId && !emFesta) return false;
  const info = obterEstadoAmigo(estado, amigoId);
  if (info.etapa !== 'amigo') return false;
  if (emFesta) return true;
  const noite = ehNoite(estado?.relogio?.hora ?? 9);
  return amigoId === 'lua' ? noite : !noite;
}

/** Posição 3D atual de um amigo dragão no mundo. */
export function posicaoDoAmigo(estado, amigoId) {
  if (estaNoSantuario(estado, amigoId)) {
    const poleiro = POLEIROS_SANTUARIO[amigoId];
    if (poleiro) return noChaoPonto(poleiro.x, poleiro.z);
  }
  const info = obterEstadoAmigo(estado, amigoId);
  switch (amigoId) {
    case 'folha': {
      const idx = Math.max(0, Math.min(ESCONDERIJOS_FOLHA.length - 1, info.dados?.esconderijoAtual ?? 0));
      const p = ESCONDERIJOS_FOLHA[idx];
      return noChaoPonto(p.x, p.z);
    }
    case 'brasa': {
      const l = lugarPorId('braseiros');
      return noChaoPonto(l.x + 1, l.z + 2);
    }
    case 'gelo': {
      const l = lugarPorId('lago-congelado');
      return noChaoPonto(l.x + 4, l.z + 4);
    }
    case 'agua':
      // Boiando no raso, na beira oeste da ilhota (por onde ela chega voando do Ninho)
      return { x: 383, y: 0.2, z: 258 };
    case 'cristal':
      return noChaoPonto(CASA_CRISTAL.x, CASA_CRISTAL.z);
    case 'nuvem':
      return { x: -85, y: 122 + 3.6, z: -81 };
    case 'lua': {
      const n = lugarPorId('ninho');
      const baseY = Math.max(0, alturaDoTerreno(n.x, n.z));
      return { x: n.x + 9, y: baseY + 15, z: n.z + 26 };
    }
    default:
      return noChaoPonto(0, 250);
  }
}

function escolherMarcoFolha(ponto) {
  const ordenados = [...MARCOS_FLORESTA]
    .map(m => ({ ...m, d: Math.hypot(ponto.x - m.x, ponto.z - m.z) }))
    .filter(m => m.d >= 20)
    .sort((a, b) => a.d - b.d);
  return ordenados[0] ?? MARCOS_FLORESTA[0];
}

function sortearProximoEsconderijoFolha(estado, atualIdx, passo) {
  const sorteio = criarSorteio(sementeDoEstado(estado, 5171 + passo * 97));
  const candidatos = ESCONDERIJOS_FOLHA
    .map((_, i) => i)
    .filter(i => i !== atualIdx);
  return candidatos[Math.floor(sorteio() * candidatos.length)] ?? (atualIdx + 1) % ESCONDERIJOS_FOLHA.length;
}

function textoNovaRodadaFolha(esconderijoIdx, nivel) {
  const alvo = ESCONDERIJOS_FOLHA[esconderijoIdx];
  const marco = escolherMarcoFolha(alvo);
  const rumo = rumoPorExtenso(rumoEntrePontos(marco, alvo));
  const quadrado = quadradoDe(alvo.x, alvo.z);
  const nv = ['passeio', 'aventura', 'desafio'].includes(nivel) ? nivel : 'aventura';
  return formatarFala(FALAS_AMIGOS.folha.novaRodada[nv], {
    rumo,
    doMarco: marco.doNome,
    quadrado,
  });
}

function estaNaMiraAmigo(posJogador, posCamera, dirCamera, posAlvo, direcaoDragao = 0) {
  const origem = posCamera ?? posJogador;
  const dx = posAlvo.x - origem.x;
  const dy = (posAlvo.y ?? 0) + 1.0 - origem.y;
  const dz = posAlvo.z - origem.z;
  const magA = Math.hypot(dx, dy, dz);
  if (magA < 1e-4) return true;

  let fx;
  let fy;
  let fz;
  if (dirCamera && Math.hypot(dirCamera.x, dirCamera.y, dirCamera.z) > 1e-4) {
    const magC = Math.hypot(dirCamera.x, dirCamera.y, dirCamera.z);
    fx = dirCamera.x / magC;
    fy = dirCamera.y / magC;
    fz = dirCamera.z / magC;
  } else {
    const rad = (direcaoDragao * Math.PI) / 180;
    fx = Math.sin(rad);
    fy = 0;
    fz = -Math.cos(rad);
  }
  const dot = (dx / magA) * fx + (dy / magA) * fy + (dz / magA) * fz;
  return dot >= COS_MIRA_AMIGO;
}

function pedidoBrasaTexto(dados, passo) {
  const ordem = dados?.ordem ?? [0, 2, 4, 6];
  const alvoIdx = ordem[passo] ?? 0;
  const opostos = dados?.opostos ?? [];
  if (opostos.includes(passo)) {
    const opostoIdx = rumoOposto(alvoIdx);
    return formatarFala(FALAS_AMIGOS.brasa.pedidoOposto, {
      rumo: rumoPorExtenso(RUMOS[opostoIdx]),
    });
  }
  return formatarFala(FALAS_AMIGOS.brasa.pedido, {
    RUMO: rumoPorExtenso(RUMOS[alvoIdx]).toUpperCase(),
  });
}

function embaralharDeterministico(lista, semente) {
  const arr = [...lista];
  const sorteio = criarSorteio(semente);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(sorteio() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Verifica se há um amigo disponível para conversar com E a até 8 m (prioridade 1 do E). */
export function amigoPertoParaFalar(estado, contexto = {}) {
  const faseAtual = contexto.faseAtual ?? FASE_ATIVA;
  if (!faseAtiva('C', faseAtual) || estado?.etapa !== 'jogando') return null;
  if ((estado?.dragao?.idade ?? 'filhote') === 'filhote') return null;
  const p = estado.posicao;

  // No Santuário, os amigos já conquistados ficam nos poleiros em volta do Ninho (1.14 / D1).
  if (faseAtiva('D', faseAtual)) {
    for (const id of AMIGOS_IDS) {
      if (!estaNoSantuario(estado, id, faseAtual)) continue;
      const posS = posicaoDoAmigo(estado, id);
      if (Math.hypot(p.x - posS.x, p.z - posS.z) <= 8 && Math.abs(p.y - posS.y) <= 7) {
        return { tipo: 'santuario', amigo: id, rotulo: `E: brincar com o ${NOME_AMIGO[id]}` };
      }
    }
  }

  const brasa = obterEstadoAmigo(estado, 'brasa');
  if (brasa.etapa === 'escondido' || brasa.etapa === 'atividade') {
    const posB = posicaoDoAmigo(estado, 'brasa');
    const pertoBraseiro = brasa.etapa === 'atividade'
      && BRASEIROS_ALVOS.some(b => Math.hypot(p.x - b.x, p.z - b.z) <= 6 && Math.abs(p.y - b.y) <= 7);
    if (!pertoBraseiro && Math.hypot(p.x - posB.x, p.z - posB.z) <= 8 && Math.abs(p.y - posB.y) <= 7) {
      return { tipo: 'amigo', amigo: 'brasa', rotulo: 'E: conversar com o dragão-brasa' };
    }
  }

  const gelo = obterEstadoAmigo(estado, 'gelo');
  if (gelo.etapa === 'escondido' || gelo.etapa === 'atividade') {
    const posG = posicaoDoAmigo(estado, 'gelo');
    if (Math.hypot(p.x - posG.x, p.z - posG.z) <= 8 && Math.abs(p.y - posG.y) <= 7) {
      return { tipo: 'amigo', amigo: 'gelo', rotulo: 'E: conversar com o dragão-gelo' };
    }
  }

  const agua = obterEstadoAmigo(estado, 'agua');
  if (agua.etapa === 'escondido' || agua.etapa === 'atividade') {
    const posA = posicaoDoAmigo(estado, 'agua');
    if (Math.hypot(p.x - posA.x, p.z - posA.z) <= 8 && Math.abs(p.y - posA.y) <= 7) {
      return { tipo: 'amigo', amigo: 'agua', rotulo: 'E: conversar com o dragão-d’água' };
    }
  }

  const cristal = obterEstadoAmigo(estado, 'cristal');
  if (cristal.etapa === 'escondido' || cristal.etapa === 'atividade') {
    const posC = posicaoDoAmigo(estado, 'cristal');
    // Na vez dela cantar, o E só é do dragão se ela estiver virada para ele, e não para um cristal
    const cantando = cristal.etapa === 'atividade' && cristal.dados?.fase === 'aguardando'
      && cristalNaDirecao(p, p.direcao) >= 0;
    if (!cantando && Math.hypot(p.x - posC.x, p.z - posC.z) <= 8 && Math.abs(p.y - posC.y) <= 7) {
      return {
        tipo: 'amigo',
        amigo: 'cristal',
        rotulo: cristal.etapa === 'escondido'
          ? 'E: conversar com o dragão-cristal'
          : 'E: ouvir a música de novo',
      };
    }
  }

  const nuvem = obterEstadoAmigo(estado, 'nuvem');
  if (nuvem.etapa === 'escondido' || nuvem.etapa === 'atividade') {
    const posN = posicaoDoAmigo(estado, 'nuvem');
    if (Math.hypot(p.x - posN.x, p.z - posN.z) <= 8 && Math.abs(p.y - posN.y) <= 7) {
      return { tipo: 'amigo', amigo: 'nuvem', rotulo: 'E: conversar com o dragão-nuvem' };
    }
  }

  const lua = obterEstadoAmigo(estado, 'lua');
  if (ehNoite(estado.relogio?.hora ?? 9) && (lua.etapa === 'escondido' || lua.etapa === 'atividade')) {
    const distNinho = Math.hypot(p.x - NINHO_LUA.x, p.z - NINHO_LUA.z);
    if (distNinho <= RAIO_CONVERSA_LUA) {
      if (lua.etapa === 'escondido' || lua.dados?.subetapa === 'cruzeiro') {
        return { tipo: 'amigo', amigo: 'lua', rotulo: 'E: conversar com o dragão-lua' };
      }
      if (lua.etapa === 'atividade' && lua.dados?.subetapa === 'calendario' && p.modo === 'chao' && distNinho <= 16) {
        const noite = noiteDoRelogio(estado.relogio);
        const fase = faseDaLua(noite);
        const anotadas = estado.lua?.fasesAnotadas ?? [];
        const jaNaNoite = lua.dados?.ultimoDiaAnotado === noite;
        const avisoHoje = lua.dados?.avisoRepetidaDia === noite;
        if (!jaNaNoite && (!anotadas.includes(fase) || !avisoHoje)) {
          return { tipo: 'atividade', amigo: 'lua', rotulo: 'E: anotar a fase da Lua' };
        }
      }
    }
  }
  return null;
}

function gerarSequenciasCristal(estado, nivel) {
  const tamanhos = SEQUENCIAS_CRISTAL[nivel] ?? SEQUENCIAS_CRISTAL.aventura;
  return tamanhos.map((tam, r) => {
    const sorteio = criarSorteio(sementeDoEstado(estado, 5301 + r * 43));
    const seq = [];
    for (let i = 0; i < tam; i += 1) {
      seq.push(Math.floor(sorteio() * CRISTAIS_MUNDO.length));
    }
    return seq;
  });
}

function falaCalendarioLua(total = 3) {
  return formatarFala(FALAS_AMIGOS.lua.calendario, { n: total });
}

function pedidoAguaTexto(dados, passo, nivel) {
  const ordem = dados?.ordem ?? [0, 1, 2];
  const idx = ordem[passo] ?? 0;
  const perola = PEROLAS_LAGOA[idx] ?? PEROLAS_LAGOA[0];
  const rumo = rumoPorExtenso(perola.rumo);
  if (nivel === 'desafio') {
    const dist = Math.hypot(perola.x - ILHOTA_LAGOA.x, perola.z - ILHOTA_LAGOA.z);
    const metros = Math.max(10, Math.round(dist / 5) * 5);
    return formatarFala(FALAS_AMIGOS.agua.pedidoDesafio, { rumo, metros });
  }
  return formatarFala(FALAS_AMIGOS.agua.pedido, { rumo });
}

/** Verifica se há uma ação de atividade de amizade perto do dragão (prioridade 2/3 do E). */
export function acaoAtividadePerto(estado, contexto = {}) {
  const faseAtual = contexto.faseAtual ?? FASE_ATIVA;
  if (!faseAtiva('C', faseAtual) || estado?.etapa !== 'jogando') return null;
  if ((estado?.dragao?.idade ?? 'filhote') === 'filhote') return null;
  const p = estado.posicao;

  const gelo = obterEstadoAmigo(estado, 'gelo');
  if (gelo.etapa === 'atividade') {
    const carregando = gelo.dados?.carregando ?? -1;
    if (carregando >= 0) {
      return {
        tipo: 'bloco',
        amigo: 'gelo',
        acao: 'soltar',
        indice: carregando,
        rotulo: 'E: soltar bloco de gelo',
      };
    }
    const blocos = gelo.dados?.blocos ?? [];
    let maisPerto = null;
    let menorDist = 3;
    blocos.forEach((b, idx) => {
      if (b.estado !== 'geleira' && b.estado !== 'derretendo') return;
      const yB = noChaoPonto(b.x, b.z).y;
      const d = Math.hypot(p.x - b.x, p.z - b.z);
      if (d <= menorDist && Math.abs(p.y - yB) <= 7) {
        menorDist = d;
        maisPerto = idx;
      }
    });
    if (maisPerto !== null) {
      return {
        tipo: 'bloco',
        amigo: 'gelo',
        acao: 'pegar',
        indice: maisPerto,
        rotulo: 'E: pegar bloco de gelo',
      };
    }
  }

  const brasa = obterEstadoAmigo(estado, 'brasa');
  if (brasa.etapa === 'atividade') {
    let maisPerto = null;
    let menorDist = 6;
    for (const b of BRASEIROS_ALVOS) {
      const d = Math.hypot(p.x - b.x, p.z - b.z);
      if (d <= menorDist && Math.abs(p.y - b.y) <= 7) {
        menorDist = d;
        maisPerto = b;
      }
    }
    if (maisPerto) {
      return {
        tipo: 'atividade',
        amigo: 'brasa',
        alvoIdx: maisPerto.indice,
        rotulo: 'E: acender este braseiro',
      };
    }
  }

  const agua = obterEstadoAmigo(estado, 'agua');
  if (agua.etapa === 'atividade') {
    const ordem = agua.dados?.ordem ?? [0, 1, 2];
    const perolaIdx = ordem[agua.passo ?? 0];
    const perola = PEROLAS_LAGOA[perolaIdx];
    if (perola && Math.hypot(p.x - perola.x, p.z - perola.z) <= 4 && p.y <= 5) {
      return {
        tipo: 'atividade',
        amigo: 'agua',
        perolaIdx,
        rotulo: 'E: pegar a pérola',
      };
    }
  }

  const cristal = obterEstadoAmigo(estado, 'cristal');
  if (cristal.etapa === 'atividade' && cristal.dados?.fase === 'aguardando') {
    const cristalIdx = cristalNaDirecao(p, p.direcao);
    if (cristalIdx >= 0 && Math.abs(p.y - CRISTAIS_MUNDO[0].y) <= 10) {
      return {
        tipo: 'atividade',
        amigo: 'cristal',
        cristalIdx,
        rotulo: 'E: cantar para este cristal',
      };
    }
  }

  return null;
}

/** Inicia ou avança uma ação do botão E ligada a um amigo ou atividade. */
export function acaoAmigo(estado, contexto = {}) {
  const acao = contexto.acao;
  if (!acao) return { estado, eventos: [] };

  if (acao.tipo === 'santuario' && AMIGOS_IDS.includes(acao.amigo)) {
    const info = obterEstadoAmigo(estado, acao.amigo);
    if (info.etapa !== 'amigo') return { estado, eventos: [] };
    const falas = FALAS_SANTUARIO[acao.amigo] ?? [];
    const anterior = Number.isInteger(info.dados?.ultimaFalaSantuario) ? info.dados.ultimaFalaSantuario : -1;
    const candidatos = falas.map((_, i) => i).filter(i => i !== anterior);
    const semente = (Math.floor((estado.tempoDeJogo ?? 0) * 10) + (estado.relogio?.dia ?? 1) * 7 + acao.amigo.length) >>> 0;
    const escolha = candidatos[semente % candidatos.length] ?? 0;
    const texto = falas[escolha] ?? '';
    const proximo = atualizarRegistroAmigo(estado, acao.amigo, {
      etapa: 'amigo',
      passo: info.passo,
      dados: { ...(info.dados ?? {}), ultimaFalaSantuario: escolha },
    });
    return {
      estado: proximo,
      eventos: [
        { tipo: 'amigoFala', amigo: acao.amigo, texto },
        {
          tipo: 'brincadeiraSantuario',
          amigo: acao.amigo,
          poder: PODER_DO_AMIGO[acao.amigo],
          pos: posicaoDoAmigo(proximo, acao.amigo),
        },
      ],
    };
  }

  if (acao.amigo === 'brasa') {
    const brasa = obterEstadoAmigo(estado, 'brasa');
    if (acao.tipo === 'amigo') {
      if (brasa.etapa === 'escondido') {
        const semente = sementeDoEstado(estado, 3101);
        const nivel = estado.nivel ?? 'aventura';
        const base = nivel === 'desafio' ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 2, 4, 6];
        const ordem = nivel === 'passeio' ? base : embaralharDeterministico(base, semente);
        const opostos = nivel === 'desafio' ? [2, 5] : [];
        const dados = {
          ordem,
          opostos,
          acesos: [],
          brasaEmprestada: true,
          errosPasso: 0,
          brilharBraseiro: -1,
        };
        const proximo = atualizarRegistroAmigo(estado, 'brasa', {
          etapa: 'atividade',
          passo: 0,
          dados,
        });
        const fala = `${FALAS_AMIGOS.brasa.encontro} ${FALAS_AMIGOS.brasa.brasaEmprestada} ${pedidoBrasaTexto(dados, 0)}`;
        return {
          estado: proximo,
          eventos: [
            { tipo: 'amigoPasso', amigo: 'brasa', passo: 0 },
            { tipo: 'amigoFala', amigo: 'brasa', texto: fala },
            { tipo: 'salvar' },
          ],
        };
      }
      if (brasa.etapa === 'atividade') {
        const fala = `${FALAS_AMIGOS.brasa.brasaEmprestada} ${pedidoBrasaTexto(brasa.dados, brasa.passo)}`;
        return {
          estado,
          eventos: [{ tipo: 'amigoFala', amigo: 'brasa', texto: fala }],
        };
      }
    }

    if (acao.tipo === 'atividade' && brasa.etapa === 'atividade') {
      const dados = { ...(brasa.dados ?? {}) };
      const ordem = dados.ordem ?? [0, 2, 4, 6];
      const passo = brasa.passo ?? 0;
      const esperado = ordem[passo] ?? 0;
      const escolhido = acao.alvoIdx;
      const braseiro = BRASEIROS_ALVOS[escolhido];

      if (escolhido === esperado) {
        const acesos = [...new Set([...(dados.acesos ?? []), esperado])];
        const novoPasso = passo + 1;
        const eventos = [{ tipo: 'sopro', poder: 'brasa', alvo: braseiro }];

        if (novoPasso >= ordem.length) {
          let proximo = atualizarRegistroAmigo(estado, 'brasa', {
            etapa: 'amigo',
            passo: ordem.length,
            dados: {
              ...dados,
              acesos: [0, 1, 2, 3, 4, 5, 6, 7],
              brasaEmprestada: false,
              errosPasso: 0,
              brilharBraseiro: -1,
            },
          });
          proximo = concederAmizade(proximo, 'brasa', eventos);
          eventos.push({ tipo: 'amigoFala', amigo: 'brasa', texto: FALAS_AMIGOS.brasa.fim });
          return { estado: proximo, eventos };
        }

        const novosDados = {
          ...dados,
          acesos,
          errosPasso: 0,
          brilharBraseiro: -1,
        };
        const proximo = atualizarRegistroAmigo(estado, 'brasa', {
          etapa: 'atividade',
          passo: novoPasso,
          dados: novosDados,
        });
        eventos.push(
          { tipo: 'amigoPasso', amigo: 'brasa', passo: novoPasso },
          {
            tipo: 'amigoFala',
            amigo: 'brasa',
            texto: `${FALAS_AMIGOS.brasa.acerto} ${pedidoBrasaTexto(novosDados, novoPasso)}`,
          },
          { tipo: 'salvar' },
        );
        return { estado: proximo, eventos };
      }

      // Braseiro errado: nunca acende e nunca volta passo
      const errosPasso = (dados.errosPasso ?? 0) + 1;
      const brilharBraseiro = estado.nivel === 'passeio' && errosPasso >= 2 ? esperado : -1;
      const proximo = atualizarRegistroAmigo(estado, 'brasa', {
        etapa: 'atividade',
        passo,
        dados: { ...dados, errosPasso, brilharBraseiro },
      });
      const rumoEle = rumoPorExtenso(RUMOS[escolhido]);
      const rumoPedido = RUMOS[esperado];
      const falaErro = formatarFala(FALAS_AMIGOS.brasa.erro, {
        rumoEle,
        pedido: rumoPorExtenso(rumoPedido),
        dica: FALAS_AMIGOS.dicasRumoBrasa[rumoPedido] ?? 'na direção da bússola',
      });
      return {
        estado: proximo,
        eventos: [{ tipo: 'amigoFala', amigo: 'brasa', texto: falaErro }],
      };
    }
  }

  if (acao.amigo === 'gelo') {
    const gelo = obterEstadoAmigo(estado, 'gelo');
    if (acao.tipo === 'amigo') {
      if (gelo.etapa === 'escondido') {
        const total = estado.nivel === 'passeio' ? 2 : 3;
        const blocos = BLOCOS_GELEIRA.map((b, i) => ({
          id: i,
          estado: 'geleira',
          x: b.x,
          z: b.z,
          tempoDerreter: 0,
        }));
        const proximo = atualizarRegistroAmigo(estado, 'gelo', {
          etapa: 'atividade',
          passo: 0,
          dados: { total, carregando: -1, blocos },
        });
        const encontro = formatarFala(FALAS_AMIGOS.gelo.encontro, { n: total });
        const fala = estado.nivel === 'passeio'
          ? `${encontro} ${FALAS_AMIGOS.gelo.pedido} ${FALAS_AMIGOS.gelo.dica}`
          : `${encontro} ${FALAS_AMIGOS.gelo.pedido}`;
        return {
          estado: proximo,
          eventos: [
            { tipo: 'amigoPasso', amigo: 'gelo', passo: 0 },
            { tipo: 'amigoFala', amigo: 'gelo', texto: fala },
            { tipo: 'salvar' },
          ],
        };
      }
      if (gelo.etapa === 'atividade') {
        const fala = `${FALAS_AMIGOS.gelo.pedido} ${FALAS_AMIGOS.gelo.dica}`;
        return {
          estado,
          eventos: [{ tipo: 'amigoFala', amigo: 'gelo', texto: fala }],
        };
      }
    }

    if (acao.tipo === 'bloco' && gelo.etapa === 'atividade') {
      const dados = { ...(gelo.dados ?? {}) };
      const blocos = (dados.blocos ?? []).map(b => ({ ...b }));
      const idx = acao.indice;
      if (acao.acao === 'pegar' && (dados.carregando ?? -1) < 0 && blocos[idx]) {
        blocos[idx] = { ...blocos[idx], estado: 'carregando', tempoDerreter: 0 };
        const proximo = atualizarRegistroAmigo(estado, 'gelo', {
          etapa: 'atividade',
          passo: gelo.passo,
          dados: { ...dados, carregando: idx, blocos },
        });
        return {
          estado: proximo,
          eventos: [{ tipo: 'blocoPegar', amigo: 'gelo', indice: idx }, { tipo: 'salvar' }],
        };
      }
      if (acao.acao === 'soltar' && (dados.carregando ?? -1) >= 0) {
        const carregIdx = dados.carregando;
        const p = estado.posicao;
        const naSombra = Math.hypot(p.x - ZONA_SOMBRA_GRUTA.x, p.z - ZONA_SOMBRA_GRUTA.z) <= ZONA_SOMBRA_GRUTA.raio;
        if (naSombra && blocos[carregIdx]) {
          blocos[carregIdx] = {
            ...blocos[carregIdx],
            estado: 'entregue',
            x: ZONA_SOMBRA_GRUTA.x,
            z: ZONA_SOMBRA_GRUTA.z,
            tempoDerreter: 0,
          };
          const total = dados.total ?? (estado.nivel === 'passeio' ? 2 : 3);
          const novoPasso = (gelo.passo ?? 0) + 1;
          const eventos = [];
          if (novoPasso >= total) {
            let proximo = atualizarRegistroAmigo(estado, 'gelo', {
              etapa: 'amigo',
              passo: total,
              dados: { ...dados, total, carregando: -1, blocos },
            });
            proximo = concederAmizade(proximo, 'gelo', eventos);
            eventos.push({ tipo: 'amigoFala', amigo: 'gelo', texto: FALAS_AMIGOS.gelo.fim });
            return { estado: proximo, eventos };
          }
          const proximo = atualizarRegistroAmigo(estado, 'gelo', {
            etapa: 'atividade',
            passo: novoPasso,
            dados: { ...dados, total, carregando: -1, blocos },
          });
          const faltam = total - novoPasso;
          const fala = faltam === 1
            ? FALAS_AMIGOS.gelo.acertoUm
            : formatarFala(FALAS_AMIGOS.gelo.acerto, { n: faltam });
          eventos.push(
            { tipo: 'amigoPasso', amigo: 'gelo', passo: novoPasso },
            { tipo: 'amigoFala', amigo: 'gelo', texto: fala },
            { tipo: 'salvar' },
          );
          return { estado: proximo, eventos };
        }
        if (blocos[carregIdx]) {
          blocos[carregIdx] = {
            ...blocos[carregIdx],
            estado: 'derretendo',
            x: p.x,
            z: p.z,
            tempoDerreter: 0,
          };
        }
        const proximo = atualizarRegistroAmigo(estado, 'gelo', {
          etapa: 'atividade',
          passo: gelo.passo,
          dados: { ...dados, carregando: -1, blocos },
        });
        return {
          estado: proximo,
          eventos: [
            { tipo: 'amigoFala', amigo: 'gelo', texto: FALAS_AMIGOS.gelo.soltouNoSol },
            { tipo: 'salvar' },
          ],
        };
      }
    }
  }

  if (acao.amigo === 'agua') {
    const agua = obterEstadoAmigo(estado, 'agua');
    const nivel = estado.nivel ?? 'aventura';
    if (acao.tipo === 'amigo') {
      if (agua.etapa === 'escondido') {
        const semente = sementeDoEstado(estado, 4109);
        const ordem = nivel === 'passeio'
          ? [0, 1, 2]
          : embaralharDeterministico([0, 1, 2, 3, 4], semente);
        const dados = { ordem, coletadas: [] };
        const proximo = atualizarRegistroAmigo(estado, 'agua', {
          etapa: 'atividade',
          passo: 0,
          dados,
        });
        const fala = `${formatarFala(FALAS_AMIGOS.agua.encontro, { n: ordem.length })} ${pedidoAguaTexto(dados, 0, nivel)}`;
        return {
          estado: proximo,
          eventos: [
            { tipo: 'amigoPasso', amigo: 'agua', passo: 0 },
            { tipo: 'amigoFala', amigo: 'agua', texto: fala },
            { tipo: 'salvar' },
          ],
        };
      }
      if (agua.etapa === 'atividade') {
        const fala = pedidoAguaTexto(agua.dados, agua.passo, nivel);
        return {
          estado,
          eventos: [{ tipo: 'amigoFala', amigo: 'agua', texto: fala }],
        };
      }
    }

    if (acao.tipo === 'atividade' && agua.etapa === 'atividade') {
      const ordem = agua.dados?.ordem ?? [0, 1, 2];
      const novoPasso = (agua.passo ?? 0) + 1;
      const coletadas = [...(agua.dados?.coletadas ?? []), acao.perolaIdx];
      const eventos = [];
      if (novoPasso >= ordem.length) {
        let proximo = atualizarRegistroAmigo(estado, 'agua', {
          etapa: 'amigo',
          passo: ordem.length,
          dados: { ordem, coletadas },
        });
        proximo = concederAmizade(proximo, 'agua', eventos);
        eventos.push({ tipo: 'amigoFala', amigo: 'agua', texto: FALAS_AMIGOS.agua.fim });
        return { estado: proximo, eventos };
      }
      const novosDados = { ordem, coletadas };
      const proximo = atualizarRegistroAmigo(estado, 'agua', {
        etapa: 'atividade',
        passo: novoPasso,
        dados: novosDados,
      });
      const faltam = ordem.length - novoPasso;
      const prefixo = faltam === 1
        ? FALAS_AMIGOS.agua.acertoUm
        : formatarFala(FALAS_AMIGOS.agua.acerto, { n: faltam });
      const fala = `${prefixo} ${pedidoAguaTexto(novosDados, novoPasso, nivel)}`;
      eventos.push(
        { tipo: 'amigoPasso', amigo: 'agua', passo: novoPasso },
        { tipo: 'amigoFala', amigo: 'agua', texto: fala },
        { tipo: 'salvar' },
      );
      return { estado: proximo, eventos };
    }
  }

  if (acao.amigo === 'cristal') {
    const cristal = obterEstadoAmigo(estado, 'cristal');
    const nivel = estado.nivel ?? 'aventura';
    if (acao.tipo === 'amigo' && cristal.etapa === 'escondido') {
      const sequencias = gerarSequenciasCristal(estado, nivel);
      const primeira = sequencias[0]?.[0] ?? 0;
      const proximo = atualizarRegistroAmigo(estado, 'cristal', {
        etapa: 'atividade',
        passo: 0,
        dados: {
          sequencias,
          fase: 'tocando',
          indiceTocando: 1,
          tempoNota: 0,
          intervaloNota: 0.72,
          entrada: [],
          cristalAceso: primeira,
          tempoBrilho: 0.45,
        },
      });
      return {
        estado: proximo,
        eventos: [
          { tipo: 'amigoPasso', amigo: 'cristal', passo: 0 },
          { tipo: 'amigoFala', amigo: 'cristal', texto: FALAS_AMIGOS.cristal.encontro },
          { tipo: 'cantoNota', nota: primeira, cristal: primeira, pos: CRISTAIS_MUNDO[primeira] },
          { tipo: 'salvar' },
        ],
      };
    }

    if (acao.tipo === 'amigo' && cristal.etapa === 'atividade') {
      return {
        estado: recomecarMusicaDosCristais(estado),
        eventos: [{ tipo: 'amigoFala', amigo: 'cristal', texto: FALAS_AMIGOS.cristal.deNovo }],
      };
    }

    if (acao.tipo === 'atividade' && cristal.etapa === 'atividade' && cristal.dados?.fase === 'aguardando') {
      const dados = { ...(cristal.dados ?? {}) };
      const sequencias = dados.sequencias ?? gerarSequenciasCristal(estado, nivel);
      const passo = cristal.passo ?? 0;
      const seq = sequencias[passo] ?? [0, 1];
      const escolhido = acao.cristalIdx;
      const eventos = [{ tipo: 'cantoNota', nota: escolhido, cristal: escolhido, pos: CRISTAIS_MUNDO[escolhido] }];
      const entrada = dados.entrada ?? [];
      const esperado = seq[entrada.length];

      if (escolhido === esperado) {
        const novaEntrada = [...entrada, escolhido];
        if (novaEntrada.length >= seq.length) {
          const novoPasso = passo + 1;
          if (novoPasso >= sequencias.length) {
            let proximo = atualizarRegistroAmigo(estado, 'cristal', {
              etapa: 'amigo',
              passo: sequencias.length,
              dados: { ...dados, entrada: [], fase: 'fim', cristalAceso: -1, tempoBrilho: 0 },
            });
            proximo = concederAmizade(proximo, 'cristal', eventos);
            eventos.push({ tipo: 'amigoFala', amigo: 'cristal', texto: FALAS_AMIGOS.cristal.fim });
            return { estado: proximo, eventos };
          }
          const proxNota = sequencias[novoPasso][0] ?? 0;
          const proximo = atualizarRegistroAmigo(estado, 'cristal', {
            etapa: 'atividade',
            passo: novoPasso,
            dados: {
              ...dados,
              fase: 'tocando',
              indiceTocando: 1,
              tempoNota: 0,
              intervaloNota: 0.72,
              entrada: [],
              cristalAceso: proxNota,
              tempoBrilho: 0.45,
            },
          });
          eventos.push(
            { tipo: 'amigoPasso', amigo: 'cristal', passo: novoPasso },
            { tipo: 'amigoFala', amigo: 'cristal', texto: FALAS_AMIGOS.cristal.rodada },
            { tipo: 'cantoNota', nota: proxNota, cristal: proxNota, pos: CRISTAIS_MUNDO[proxNota] },
            { tipo: 'salvar' },
          );
          return { estado: proximo, eventos };
        }
        const proximo = atualizarRegistroAmigo(estado, 'cristal', {
          etapa: 'atividade',
          passo,
          dados: {
            ...dados,
            entrada: novaEntrada,
            cristalAceso: escolhido,
            tempoBrilho: 0.35,
          },
        });
        return { estado: proximo, eventos };
      }

      // Nota errada: repete a sequência mais devagar, sem perder passo
      const intervaloMaisLento = Math.min(1.4, (dados.intervaloNota ?? 0.72) + 0.25);
      const primeiraNota = seq[0] ?? 0;
      const proximo = atualizarRegistroAmigo(estado, 'cristal', {
        etapa: 'atividade',
        passo,
        dados: {
          ...dados,
          fase: 'tocando',
          indiceTocando: 1,
          tempoNota: 0,
          intervaloNota: intervaloMaisLento,
          entrada: [],
          cristalAceso: primeiraNota,
          tempoBrilho: 0.5,
        },
      });
      eventos.push(
        { tipo: 'amigoFala', amigo: 'cristal', texto: FALAS_AMIGOS.cristal.erro },
        { tipo: 'cantoNota', nota: primeiraNota, cristal: primeiraNota, pos: CRISTAIS_MUNDO[primeiraNota] },
      );
      return { estado: proximo, eventos };
    }
  }

  if (acao.amigo === 'nuvem') {
    const nuvem = obterEstadoAmigo(estado, 'nuvem');
    const nivel = estado.nivel ?? 'aventura';
    if (acao.tipo === 'amigo') {
      if (nuvem.etapa === 'escondido') {
        const total = nivel === 'passeio' ? 5 : 8;
        const proximo = atualizarRegistroAmigo(estado, 'nuvem', {
          etapa: 'atividade',
          passo: 0,
          dados: { total },
        });
        const prox = ANEIS_DE_VENTO[0];
        const rumo = rumoPorExtenso(rumoEntrePontos(estado.posicao, prox));
        const fala = nivel === 'desafio'
          ? `${FALAS_AMIGOS.nuvem.encontro} ${formatarFala(FALAS_AMIGOS.nuvem.desafio, { rumo })}`
          : FALAS_AMIGOS.nuvem.encontro;
        return {
          estado: proximo,
          eventos: [
            { tipo: 'amigoPasso', amigo: 'nuvem', passo: 0 },
            { tipo: 'amigoFala', amigo: 'nuvem', texto: fala },
            { tipo: 'salvar' },
          ],
        };
      }
      if (nuvem.etapa === 'atividade') {
        const prox = ANEIS_DE_VENTO[nuvem.passo ?? 0] ?? ANEIS_DE_VENTO[0];
        const rumo = rumoPorExtenso(rumoEntrePontos(estado.posicao, prox));
        const fala = nivel === 'desafio'
          ? formatarFala(FALAS_AMIGOS.nuvem.desafio, { rumo })
          : FALAS_AMIGOS.nuvem.encontro;
        return {
          estado,
          eventos: [{ tipo: 'amigoFala', amigo: 'nuvem', texto: fala }],
        };
      }
    }
  }

  if (acao.amigo === 'lua') {
    const lua = obterEstadoAmigo(estado, 'lua');
    const nivel = estado.nivel ?? 'aventura';
    if (acao.tipo === 'amigo') {
      if (lua.etapa === 'escondido') {
        const total = nivel === 'passeio' ? 2 : (nivel === 'desafio' ? 4 : 3);
        const proximo = atualizarRegistroAmigo(estado, 'lua', {
          etapa: 'atividade',
          passo: 0,
          dados: {
            subetapa: 'cruzeiro',
            total,
            ultimoDiaAnotado: -1,
            avisoRepetidaDia: -1,
            faltaOlharSul: olhandoParaSul(estado.posicao?.direcao ?? 0)
              ? TEMPO_LENDO_PEDIDO_SUL
              : TEMPO_OLHANDO_SUL,
          },
        });
        return {
          estado: proximo,
          eventos: [
            { tipo: 'amigoPasso', amigo: 'lua', passo: 0 },
            { tipo: 'amigoFala', amigo: 'lua', texto: `${FALAS_AMIGOS.lua.encontro} ${FALAS_AMIGOS.lua.cruzeiro}` },
            { tipo: 'salvar' },
          ],
        };
      }
      if (lua.etapa === 'atividade' && lua.dados?.subetapa === 'cruzeiro') {
        return {
          estado,
          eventos: [{ tipo: 'amigoFala', amigo: 'lua', texto: FALAS_AMIGOS.lua.cruzeiro }],
        };
      }
    }

    if (acao.tipo === 'atividade' && lua.etapa === 'atividade' && lua.dados?.subetapa === 'calendario') {
      const noite = noiteDoRelogio(estado.relogio);
      const fase = faseDaLua(noite);
      const anotadas = [...(estado.lua?.fasesAnotadas ?? [])];
      if (lua.dados?.ultimoDiaAnotado === noite || anotadas.includes(fase)) {
        const proximo = atualizarRegistroAmigo(estado, 'lua', {
          etapa: 'atividade',
          passo: lua.passo,
          dados: { ...(lua.dados ?? {}), avisoRepetidaDia: noite },
        });
        return {
          estado: proximo,
          eventos: [{ tipo: 'amigoFala', amigo: 'lua', texto: FALAS_AMIGOS.lua.faseRepetida }],
        };
      }

      anotadas.push(fase);
      const total = lua.dados?.total ?? (nivel === 'passeio' ? 2 : (nivel === 'desafio' ? 4 : 3));
      let proximo = {
        ...estado,
        lua: { ...(estado.lua ?? {}), fasesAnotadas: anotadas },
      };
      const eventos = [];
      if (anotadas.length >= total) {
        proximo = atualizarRegistroAmigo(proximo, 'lua', {
          etapa: 'amigo',
          passo: total,
          dados: { ...(lua.dados ?? {}), total, ultimoDiaAnotado: noite, avisoRepetidaDia: noite },
        });
        proximo = concederAmizade(proximo, 'lua', eventos);
        eventos.push({ tipo: 'amigoFala', amigo: 'lua', texto: FALAS_AMIGOS.lua.fim });
        return { estado: proximo, eventos };
      }

      proximo = atualizarRegistroAmigo(proximo, 'lua', {
        etapa: 'atividade',
        passo: anotadas.length,
        dados: { ...(lua.dados ?? {}), total, ultimoDiaAnotado: noite, avisoRepetidaDia: -1 },
      });
      const faltam = total - anotadas.length;
      const faseNome = FALAS_AMIGOS.fasesLua[fase] ?? 'nova';
      const fala = faltam === 1
        ? formatarFala(FALAS_AMIGOS.lua.anotouUm, { fase: faseNome })
        : formatarFala(FALAS_AMIGOS.lua.anotou, { fase: faseNome, n: faltam });
      eventos.push(
        { tipo: 'amigoPasso', amigo: 'lua', passo: anotadas.length },
        { tipo: 'amigoFala', amigo: 'lua', texto: fala },
        { tipo: 'salvar' },
      );
      return { estado: proximo, eventos };
    }
  }

  return { estado, eventos: [] };
}

/** Atualiza as máquinas de estado dos amigos a cada quadro (`dt` em segundos). */
export function atualizarAmigos(estado, dt = 0, contexto = {}) {
  const faseAtual = contexto.faseAtual ?? FASE_ATIVA;
  if (!faseAtiva('C', faseAtual) || estado?.etapa !== 'jogando') {
    return { estado, eventos: [] };
  }
  if ((estado?.dragao?.idade ?? 'filhote') === 'filhote') {
    return { estado, eventos: [] };
  }

  let proximo = estado;
  const eventos = [];
  const dtLimpo = Math.max(0, dt);

  // ---------------- Dragão-folha: esconde-esconde (1.10.1) ----------------
  const folha = obterEstadoAmigo(proximo, 'folha');
  if (folha.etapa === 'escondido' || folha.etapa === 'atividade') {
    const dados = { ...folha.dados };
    let mudou = false;

    if ((dados.tempoVoo ?? 0) > 0) {
      dados.tempoVoo = Math.max(0, dados.tempoVoo - dtLimpo);
      mudou = true;
    } else {
      if (folha.etapa === 'atividade' && proximo.nivel === 'passeio') {
        dados.tempoProcurando = (dados.tempoProcurando ?? 0) + dtLimpo;
        if (dados.tempoProcurando >= 60 && !dados.brilharDica) {
          dados.brilharDica = true;
        }
        mudou = true;
      }

      const posDragao = proximo.posicao;
      const idxAtual = Math.max(0, Math.min(ESCONDERIJOS_FOLHA.length - 1, dados.esconderijoAtual ?? 0));
      const posFolha = noChaoPonto(ESCONDERIJOS_FOLHA[idxAtual].x, ESCONDERIJOS_FOLHA[idxAtual].z);
      const distHoriz = Math.hypot(posDragao.x - posFolha.x, posDragao.z - posFolha.z);
      const distVert = Math.abs(posDragao.y - posFolha.y);

      if (
        distHoriz <= 8
        && distVert <= 7
        && estaNaMiraAmigo(posDragao, contexto.posCamera, contexto.dirCamera, posFolha, posDragao.direcao)
      ) {
        const rodadasTotal = proximo.nivel === 'passeio' ? 2 : 3;
        if (folha.etapa === 'escondido') {
          const proxIdx = sortearProximoEsconderijoFolha(proximo, idxAtual, 0);
          const posDestino = noChaoPonto(ESCONDERIJOS_FOLHA[proxIdx].x, ESCONDERIJOS_FOLHA[proxIdx].z);
          const textoRodada = textoNovaRodadaFolha(proxIdx, proximo.nivel);
          proximo = atualizarRegistroAmigo(proximo, 'folha', {
            etapa: 'atividade',
            passo: 0,
            dados: {
              esconderijoAtual: proxIdx,
              rodadasTotal,
              tempoVoo: DURACAO_VOO_FOLHA,
              vooDe: posFolha,
              vooPara: posDestino,
              tempoProcurando: 0,
              brilharDica: false,
            },
          });
          eventos.push(
            { tipo: 'amigoPasso', amigo: 'folha', passo: 0 },
            { tipo: 'amigoVoar', amigo: 'folha', de: posFolha, para: posDestino },
            { tipo: 'amigoFala', amigo: 'folha', texto: `${FALAS_AMIGOS.folha.encontro} ${textoRodada}` },
            { tipo: 'salvar' },
          );
          mudou = false;
        } else {
          const novoPasso = (folha.passo ?? 0) + 1;
          const total = dados.rodadasTotal ?? rodadasTotal;
          if (novoPasso >= total) {
            proximo = atualizarRegistroAmigo(proximo, 'folha', {
              etapa: 'amigo',
              passo: total,
              dados: {
                ...dados,
                tempoVoo: 0,
                tempoProcurando: 0,
                brilharDica: false,
              },
            });
            proximo = concederAmizade(proximo, 'folha', eventos);
            eventos.push({
              tipo: 'amigoFala',
              amigo: 'folha',
              texto: FALAS_AMIGOS.folha.fim,
            });
            mudou = false;
          } else {
            const proxIdx = sortearProximoEsconderijoFolha(proximo, idxAtual, novoPasso);
            const posDestino = noChaoPonto(ESCONDERIJOS_FOLHA[proxIdx].x, ESCONDERIJOS_FOLHA[proxIdx].z);
            const textoRodada = textoNovaRodadaFolha(proxIdx, proximo.nivel);
            proximo = atualizarRegistroAmigo(proximo, 'folha', {
              etapa: 'atividade',
              passo: novoPasso,
              dados: {
                esconderijoAtual: proxIdx,
                rodadasTotal: total,
                tempoVoo: DURACAO_VOO_FOLHA,
                vooDe: posFolha,
                vooPara: posDestino,
                tempoProcurando: 0,
                brilharDica: false,
              },
            });
            eventos.push(
              { tipo: 'amigoPasso', amigo: 'folha', passo: novoPasso },
              { tipo: 'amigoVoar', amigo: 'folha', de: posFolha, para: posDestino },
              { tipo: 'amigoFala', amigo: 'folha', texto: `${FALAS_AMIGOS.folha.achadoDeNovo} ${textoRodada}` },
              { tipo: 'salvar' },
            );
            mudou = false;
          }
        }
      }
    }

    if (mudou) {
      proximo = atualizarRegistroAmigo(proximo, 'folha', {
        etapa: folha.etapa,
        passo: folha.passo,
        dados,
      });
    }
  }

  // ---------------- Dragão-gelo: derretimento de bloco solto no sol em 6 s ----------------
  const gelo = obterEstadoAmigo(proximo, 'gelo');
  if (gelo.etapa === 'atividade' && Array.isArray(gelo.dados?.blocos)) {
    let mudouGelo = false;
    const blocos = gelo.dados.blocos.map((b, i) => {
      if (b.estado !== 'derretendo') return b;
      mudouGelo = true;
      const tempo = (b.tempoDerreter ?? 0) + dtLimpo;
      if (tempo >= 6) {
        const orig = BLOCOS_GELEIRA[i] ?? BLOCOS_GELEIRA[0];
        return { id: i, estado: 'geleira', x: orig.x, z: orig.z, tempoDerreter: 0 };
      }
      return { ...b, tempoDerreter: tempo };
    });
    if (mudouGelo) {
      proximo = atualizarRegistroAmigo(proximo, 'gelo', {
        etapa: 'atividade',
        passo: gelo.passo,
        dados: { ...gelo.dados, blocos },
      });
    }
  }

  // ---------------- Cachoeira congelada: descongela ao se afastar > 100 m (exceto quando Gruta Azul já foi aberta na D1) ----------------
  if (proximo.cachoeiraCongelada && proximo.posicao && !proximo.segredos?.includes?.('gruta-azul')) {
    const distC = Math.hypot(proximo.posicao.x - CACHOEIRA_PICOS.x, proximo.posicao.z - CACHOEIRA_PICOS.z);
    if (distC > 100) {
      proximo = { ...proximo, cachoeiraCongelada: false };
    }
  }

  // ---------------- Dragão-cristal: toca notas e controla o brilho ativo ----------------
  const cristal = obterEstadoAmigo(proximo, 'cristal');
  if (cristal.etapa === 'atividade' && cristal.dados) {
    let dCristal = { ...cristal.dados };
    let mudouCristal = false;
    const pC = proximo.posicao ?? CENTRO_CRISTAIS;
    const distRoda = Math.hypot(pC.x - CENTRO_CRISTAIS.x, pC.z - CENTRO_CRISTAIS.z);
    const noComeco = dCristal.fase === 'tocando' && (dCristal.indiceTocando ?? 0) === 0;
    // Saiu da roda no meio: quando ela voltar, a música toca de novo, do começo
    if (distRoda > RAIO_SAIU_DA_RODA && !noComeco) {
      dCristal = { ...dCristal, ...MUSICA_DO_COMECO };
      mudouCristal = true;
    }
    const naRoda = distRoda <= RAIO_RODA_CRISTAIS
      && Math.abs((pC.y ?? CRISTAIS_MUNDO[0].y) - CRISTAIS_MUNDO[0].y) <= 10;
    const esperando = dCristal.fase === 'tocando' && (dCristal.indiceTocando ?? 0) === 0 && !naRoda;
    if ((dCristal.tempoBrilho ?? 0) > 0) {
      dCristal.tempoBrilho = Math.max(0, dCristal.tempoBrilho - dtLimpo);
      if (dCristal.tempoBrilho === 0 && dCristal.fase === 'aguardando') {
        dCristal.cristalAceso = -1;
      }
      mudouCristal = true;
    }
    if (dCristal.fase === 'tocando' && !esperando) {
      const seq = dCristal.sequencias?.[cristal.passo ?? 0] ?? [];
      const intervalo = dCristal.intervaloNota ?? 0.72;
      dCristal.tempoNota = (dCristal.tempoNota ?? 0) + dtLimpo;
      mudouCristal = true;
      while (dCristal.fase === 'tocando' && dCristal.tempoNota >= intervalo) {
        dCristal.tempoNota -= intervalo;
        const idxTocar = dCristal.indiceTocando ?? 0;
        if (idxTocar < seq.length) {
          const nota = seq[idxTocar];
          dCristal.cristalAceso = nota;
          dCristal.tempoBrilho = 0.45;
          dCristal.indiceTocando = idxTocar + 1;
          eventos.push({ tipo: 'cantoNota', nota, cristal: nota, pos: CRISTAIS_MUNDO[nota] });
        } else {
          dCristal.fase = 'aguardando';
          dCristal.cristalAceso = -1;
          dCristal.tempoBrilho = 0;
          dCristal.tempoNota = 0;
        }
      }
    }
    if (mudouCristal) {
      proximo = atualizarRegistroAmigo(proximo, 'cristal', {
        etapa: 'atividade',
        passo: cristal.passo,
        dados: dCristal,
      });
    }
  }

  // ---------------- Dragão-nuvem: 8 anéis de vento entre as Ilhas do Céu (1.10.6) ----------------
  const nuvem = obterEstadoAmigo(proximo, 'nuvem');
  if (nuvem.etapa === 'atividade' && proximo.posicao) {
    const idx = nuvem.passo ?? 0;
    const total = nuvem.dados?.total ?? (proximo.nivel === 'passeio' ? 5 : 8);
    const anel = ANEIS_DE_VENTO[idx];
    const p = proximo.posicao;
    if (anel && Math.hypot(p.x - anel.x, p.y - anel.y, p.z - anel.z) <= 6) {
      proximo = {
        ...proximo,
        posicao: {
          ...p,
          velocidade: Math.max(p.velocidade ?? 0, 28),
        },
      };
      const novoPasso = idx + 1;
      if (novoPasso >= total) {
        proximo = atualizarRegistroAmigo(proximo, 'nuvem', {
          etapa: 'amigo',
          passo: total,
          dados: { total },
        });
        proximo = concederAmizade(proximo, 'nuvem', eventos);
        eventos.push({ tipo: 'amigoFala', amigo: 'nuvem', texto: FALAS_AMIGOS.nuvem.fim });
      } else {
        proximo = atualizarRegistroAmigo(proximo, 'nuvem', {
          etapa: 'atividade',
          passo: novoPasso,
          dados: { total },
        });
        const proxAnel = ANEIS_DE_VENTO[novoPasso];
        eventos.push(
          { tipo: 'amigoPasso', amigo: 'nuvem', passo: novoPasso },
          { tipo: 'anelPassado', indice: idx },
          { tipo: 'salvar' },
        );
        if (proximo.nivel === 'desafio' && proxAnel) {
          const rumo = rumoPorExtenso(rumoEntrePontos(anel, proxAnel));
          eventos.push({
            tipo: 'amigoFala',
            amigo: 'nuvem',
            texto: formatarFala(FALAS_AMIGOS.nuvem.desafio, { rumo }),
          });
        }
      }
    }
  }

  // ---------------- Dragão-lua: Cruzeiro do Sul à noite (1.10.7 / C7) ----------------
  const lua = obterEstadoAmigo(proximo, 'lua');
  if (
    lua.etapa === 'atividade'
    && lua.dados?.subetapa === 'cruzeiro'
    && ehNoite(proximo.relogio?.hora ?? 9)
  ) {
    const noSul = olhandoParaSul(proximo.posicao?.direcao ?? 0);
    const falta = noSul ? (lua.dados.faltaOlharSul ?? TEMPO_OLHANDO_SUL) - dtLimpo : TEMPO_OLHANDO_SUL;
    if (!noSul || falta > 0) {
      if (falta !== lua.dados.faltaOlharSul) {
        proximo = atualizarRegistroAmigo(proximo, 'lua', {
          etapa: 'atividade',
          passo: lua.passo,
          dados: { ...lua.dados, faltaOlharSul: falta },
        });
      }
      return { estado: proximo, eventos };
    }
    const posL = proximo.posicao ?? { x: NINHO_LUA.x, z: NINHO_LUA.z };
    const rCruz = descobrir(proximo, 'cruzeiro-do-sul', {
      dia: proximo.relogio?.dia ?? 1,
      quadrado: quadradoDe(posL.x, posL.z),
    });
    if (rCruz.nova) {
      proximo = rCruz.estado;
      eventos.push({ tipo: 'descoberta', id: 'cruzeiro-do-sul', entrada: rCruz.entrada });
    }
    proximo = atualizarRegistroAmigo(proximo, 'lua', {
      etapa: 'atividade',
      passo: 0,
      dados: { ...(lua.dados ?? {}), subetapa: 'calendario' },
    });
    eventos.push(
      { tipo: 'amigoPasso', amigo: 'lua', passo: 0 },
      { tipo: 'amigoFala', amigo: 'lua', texto: `${FALAS_AMIGOS.lua.achouSul} ${falaCalendarioLua(lua.dados?.total)}` },
      { tipo: 'salvar' },
    );
  }

  return { estado: proximo, eventos };
}

/** Até aqui ela ainda está “na” atividade: a pista fica com este amigo mesmo à noite. */
const RAIO_DA_ATIVIDADE = 150;

const PISTA_POR_AMIGO = {
  folha(estado, nv, folha) {
    const idx = Math.max(0, Math.min(ESCONDERIJOS_FOLHA.length - 1, folha.dados?.esconderijoAtual ?? 0));
    const alvo = noChaoPonto(ESCONDERIJOS_FOLHA[idx].x, ESCONDERIJOS_FOLHA[idx].z);
    return {
      texto: textoNovaRodadaFolha(idx, nv),
      rumo: rumoPorExtenso(rumoEntrePontos(escolherMarcoFolha(alvo), alvo)),
      guia: { x: alvo.x, y: alvo.y + 4, z: alvo.z },
      marco: { x: alvo.x, z: alvo.z, figura: 'dragao' },
    };
  },
  brasa(estado, nv, brasa) {
    const idx = brasa.dados?.ordem?.[brasa.passo ?? 0] ?? 0;
    const alvo = BRASEIROS_ALVOS[idx] ?? BRASEIROS_ALVOS[0];
    return {
      texto: pedidoBrasaTexto(brasa.dados, brasa.passo ?? 0),
      rumo: rumoPorExtenso(RUMOS[idx]),
      guia: { x: alvo.x, y: alvo.y + 3, z: alvo.z },
      marco: { x: CENTRO_BRASEIROS.x, z: CENTRO_BRASEIROS.z, figura: 'fogo' },
    };
  },
  gelo(estado, nv, gelo) {
    const carregando = (gelo.dados?.carregando ?? -1) >= 0;
    // O primeiro bloco que ainda está na geleira (e não sempre o primeiro da lista)
    const bloco = (gelo.dados?.blocos ?? []).find(b => b.estado === 'geleira' || b.estado === 'derretendo');
    const destino = carregando
      ? noChaoPonto(ZONA_SOMBRA_GRUTA.x, ZONA_SOMBRA_GRUTA.z)
      : noChaoPonto(bloco?.x ?? BLOCOS_GELEIRA[0].x, bloco?.z ?? BLOCOS_GELEIRA[0].z);
    return {
      texto: `${FALAS_AMIGOS.gelo.pedido} ${FALAS_AMIGOS.gelo.dica}`,
      rumo: carregando ? 'sul' : 'norte',
      guia: { x: destino.x, y: destino.y + 3, z: destino.z },
      marco: {
        x: destino.x,
        z: destino.z,
        figura: 'montanha-neve',
        rotulo: carregando ? 'Gruta fria' : 'Geleira',
      },
    };
  },
  agua(estado, nv, agua) {
    const idx = agua.dados?.ordem?.[agua.passo ?? 0] ?? 0;
    const perola = PEROLAS_LAGOA[idx] ?? PEROLAS_LAGOA[0];
    return {
      texto: pedidoAguaTexto(agua.dados, agua.passo ?? 0, nv),
      rumo: rumoPorExtenso(perola.rumo),
      guia: { x: perola.x, y: 0.5, z: perola.z },
      marco: { x: ILHOTA_LAGOA.x, z: ILHOTA_LAGOA.z, figura: 'gota' },
    };
  },
  cristal() {
    const { x, z } = CENTRO_CRISTAIS;
    return {
      texto: FALAS_AMIGOS.cristal.encontro,
      rumo: null,
      guia: { x, y: Math.max(0, alturaDoTerreno(x, z)) + 3, z },
      marco: { x, z, figura: 'cristal' },
    };
  },
  nuvem(estado, nv, nuvem) {
    const anel = ANEIS_DE_VENTO[nuvem.passo ?? 0] ?? ANEIS_DE_VENTO[0];
    const rumo = estado.posicao ? rumoPorExtenso(rumoEntrePontos(estado.posicao, anel)) : null;
    return {
      texto: nv === 'desafio' && rumo
        ? formatarFala(FALAS_AMIGOS.nuvem.desafio, { rumo })
        : FALAS_AMIGOS.nuvem.encontro,
      rumo,
      guia: { x: anel.x, y: anel.y, z: anel.z },
      marco: { x: anel.x, z: anel.z, figura: 'vento', rotulo: 'Anel' },
    };
  },
  lua(estado, nv, lua) {
    const ehCruzeiro = lua.dados?.subetapa === 'cruzeiro';
    const { x, z } = NINHO_LUA;
    return {
      texto: ehCruzeiro ? FALAS_AMIGOS.lua.cruzeiro : falaCalendarioLua(lua.dados?.total),
      rumo: ehCruzeiro ? 'sul' : null,
      guia: { x, y: Math.max(0, alturaDoTerreno(x, z)) + 4, z },
      marco: { x, z, figura: 'lua' },
    };
  },
};

/** Se há o que fazer com o dragão-lua agora: só de noite e com uma Lua que ela ainda não anotou. */
function luaTemOQueFazer(estado, lua) {
  if (!ehNoite(estado?.relogio?.hora ?? 9)) return false;
  if (lua.dados?.subetapa !== 'calendario') return true;
  const noite = noiteDoRelogio(estado.relogio);
  return lua.dados?.ultimoDiaAnotado !== noite
    && !(estado.lua?.fasesAnotadas ?? []).includes(faseDaLua(noite));
}

/**
 * O amigo da atividade em curso que manda na pista: o mais perto dela, se ela está no lugar dele;
 * senão a Lua, que à noite passa na frente de todas (A.3); senão a primeira começada da lista.
 */
function amigoDaPista(estado) {
  const p = estado?.posicao;
  const emCurso = AMIGOS_IDS.filter(id => id !== 'lua' && obterEstadoAmigo(estado, id).etapa === 'atividade');
  let melhor = null;
  let menor = RAIO_DA_ATIVIDADE;
  for (const id of emCurso) {
    const q = posicaoDoAmigo(estado, id);
    const d = p ? Math.hypot(p.x - q.x, p.z - q.z) : Infinity;
    if (d <= menor) {
      menor = d;
      melhor = id;
    }
  }
  if (melhor) return { id: melhor, aqui: true };
  const lua = obterEstadoAmigo(estado, 'lua');
  if (lua.etapa === 'atividade' && luaTemOQueFazer(estado, lua)) return { id: 'lua', aqui: true };
  return emCurso.length > 0 ? { id: emCurso[0], aqui: false } : null;
}

/**
 * Se houver uma atividade de amizade em curso, devolve a pista ativa para o HUD e o mapa. `aqui` diz
 * se ela está no lugar da atividade (aí nem a chegada da noite troca a pista).
 */
export function pistaDaAtividade(estado, nivel = estado?.nivel ?? 'aventura') {
  const nv = ['passeio', 'aventura', 'desafio'].includes(nivel) ? nivel : 'aventura';
  const escolhido = amigoDaPista(estado);
  if (!escolhido) return null;
  const { id, aqui } = escolhido;
  const pista = PISTA_POR_AMIGO[id](estado, nv, obterEstadoAmigo(estado, id));
  // O quadrado sai sempre do mapa de verdade: escritos à mão, quatro deles estavam errados.
  const quadrado = quadradoDe(pista.marco.x, pista.marco.z);
  return {
    id: `atividade-${id}`,
    aqui,
    texto: pista.texto,
    guia: nv === 'passeio' ? pista.guia : null,
    quadrado: nv === 'desafio' ? null : quadrado,
    rumo: pista.rumo,
    marco: nv === 'desafio' ? null : { rotulo: `${quadrado} ?`, ...pista.marco },
  };
}

/** Retorna verdadeiro quando o dragão está segurando um bloco de gelo (Etapa C3). */
export function estaCarregandoBloco(estado) {
  const gelo = obterEstadoAmigo(estado, 'gelo');
  return gelo.etapa === 'atividade' && (gelo.dados?.carregando ?? -1) >= 0;
}

export { RUMOS };
