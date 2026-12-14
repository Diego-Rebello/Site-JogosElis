// salvar.js — esquema do mundo salvo, normalização, migrações, cópia e passaporte (PURO).

import {
  ILHAS_DO_CEU, alturaDoTerreno, definirIlhasExtras, ilhasExtras,
} from './mundo.js';
import {
  ILHA_MISTERIOSA, alturaDaIlhaMisteriosa, ilhaMisteriosa,
} from './ilha-misteriosa.js';
import {
  ETAPAS_POR_CAPITULO, FASE_MAX_PARTE_1, MAX_MUDAS_ILHA, NOMES_DE_FILHOTE, PASSOS_CICLO_VALIDOS, TIPOS_MUDA_VALIDOS,
  criarEstadoIlhaNova, foraDoLagoERiacho,
} from './ilha-nova.js';
import { definirMudasObstaculos } from './obstaculos.js';
import { ENTRADA_POR_ID } from './dados.js';
import { ENFEITES, enfeitesDesbloqueados } from './estrelas.js';
import { dentroDaZonaDoCeu } from './voo.js';
import { criarNevoaVazia, deBase64, paraBase64 } from './mapa.js';
import {
  CORES_PADRAO, PALETA_CORES, criarEstado, normalizarNome,
} from './jogo.js';
import { CHAVE_QUEBRADO, CHAVE_SALVO, apagarMundo, zerarSalvo } from './chaves.js';

export { CHAVE_QUEBRADO, CHAVE_SALVO, apagarMundo, zerarSalvo };
export const VERSAO_ATUAL = 2;

const AMIGOS_VALIDOS = new Set(['folha', 'brasa', 'gelo', 'agua', 'cristal', 'nuvem', 'lua']);
const PODERES_VALIDOS = new Set(['faro', 'brasa', 'gelo', 'mergulho', 'canto', 'rajada', 'lua']);
const ILHAS_VALIDAS = new Set(['ninho', 'floresta', 'vulcao', 'gelo', 'lagoa', 'canion']);
const QUALIDADES_VALIDAS = new Set(['auto', 'leve', 'normal', 'bonito']);
const ENFEITES_VALIDOS = new Set(ENFEITES.map(e => e.id));
const IDADES_VALIDAS = new Set(['filhote', 'jovem', 'adulto']);
const NIVEIS_VALIDOS = new Set(['passeio', 'aventura', 'desafio']);

export const MIGRACOES = Object.freeze({
  0: dados => ({
    ...dados,
    versao: 1,
    opcoes: dados.opcoes ?? { qualidade: 'auto', movimentoReduzido: false, mostrarTeclas: true, som: true },
  }),
  1: dados => ({
    ...dados,
    versao: 2,
    ilhaNova: dados.ilhaNova ?? criarEstadoIlhaNova(),
    companhia: dados.companhia ?? null,
  }),
});

/** Tamanho máximo do texto de um mundo salvo; um save real tem uns 2 KB. */
export const TAMANHO_MAXIMO_SALVO = 64 * 1024;

const CHAVES_PROIBIDAS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Cópia limitada de `amigos[id].dados`: cada amigo guarda ali o andamento da própria atividade
 * (números, textos curtos, listas e listas de objetos pequenos). Só passa JSON simples, com
 * profundidade, tamanho e quantidade de itens limitados, para um arquivo de cópia estranho não
 * conseguir regravar no aparelho algo grande ou de formato inesperado.
 */
function limparDadosAmigo(valor) {
  let orcamento = 512;
  const copiar = (v, profundidade) => {
    if (--orcamento < 0) return undefined;
    if (v === null || typeof v === 'boolean') return v;
    if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
    if (typeof v === 'string') return v.length <= 64 ? v : undefined;
    if (profundidade >= 4 || typeof v !== 'object') return undefined;
    if (Array.isArray(v)) {
      return v.slice(0, 64).map(item => copiar(item, profundidade + 1)).filter(item => item !== undefined);
    }
    const out = {};
    for (const [k, item] of Object.entries(v).slice(0, 40)) {
      if (k.length > 40 || CHAVES_PROIBIDAS.has(k)) continue;
      const limpo = copiar(item, profundidade + 1);
      if (limpo !== undefined) out[k] = limpo;
    }
    return out;
  };
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return {};
  return copiar(valor, 0) ?? {};
}

function limparNumero(v, min, max, fallback) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.min(max, Math.max(min, v));
}

function limparInteiro(v, min, max, fallback) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return limparNumero(Math.floor(v), min, max, fallback);
}

const arred1 = v => Math.round(v * 10) / 10;
const dentroDaIlhaNova = (x, z) => Number.isFinite(x)
  && Number.isFinite(z)
  && Math.hypot(x - ILHA_MISTERIOSA.x, z - ILHA_MISTERIOSA.z) <= ILHA_MISTERIOSA.raio * 1.15;

function normalizarIlhaNova(bruto) {
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto) || bruto.aberta !== true) {
    return criarEstadoIlhaNova();
  }
  const dia = typeof bruto.dia === 'number' && Number.isFinite(bruto.dia)
    ? limparInteiro(bruto.dia, 1, 9999, 1)
    : null;
  const fase = limparInteiro(bruto.fase, 0, FASE_MAX_PARTE_1, 0);
  const capitulo = limparInteiro(bruto.capitulo, 0, 4, 0);
  const etapasValidas = ETAPAS_POR_CAPITULO[capitulo] ?? ETAPAS_POR_CAPITULO[0];
  const etapa = etapasValidas.includes(bruto.etapa) ? bruto.etapa : etapasValidas[0];

  const bercario = bruto.bercario
    && typeof bruto.bercario === 'object'
    && !Array.isArray(bruto.bercario)
    && dentroDaIlhaNova(bruto.bercario.x, bruto.bercario.z)
    ? { x: arred1(bruto.bercario.x), z: arred1(bruto.bercario.z) }
    : null;

  const filhotes = {};
  if (bruto.filhotes && typeof bruto.filhotes === 'object' && !Array.isArray(bruto.filhotes)) {
    for (const [especie, info] of Object.entries(bruto.filhotes)) {
      if (!AMIGOS_VALIDOS.has(especie) || !info || typeof info !== 'object' || Array.isArray(info)) continue;
      filhotes[especie] = {
        nome: normalizarNome(info.nome, NOMES_DE_FILHOTE[especie]?.[0] ?? 'Faísca'),
        dia: limparInteiro(typeof info.dia === 'number' ? info.dia : Number(info.dia), 1, 9999, 1),
      };
    }
  }

  const terra = [];
  if (Array.isArray(bruto.terra)) {
    for (const ponto of bruto.terra) {
      if (terra.length >= 3) break;
      if (!ponto || typeof ponto !== 'object' || Array.isArray(ponto)) continue;
      if (!dentroDaIlhaNova(ponto.x, ponto.z)) continue;
      terra.push({ x: arred1(ponto.x), z: arred1(ponto.z) });
    }
  }

  const mudas = [];
  if (Array.isArray(bruto.mudas)) {
    for (const item of bruto.mudas) {
      if (mudas.length >= MAX_MUDAS_ILHA) break;
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      if (!TIPOS_MUDA_VALIDOS.includes(item.tipo)) continue;
      if (!dentroDaIlhaNova(item.x, item.z)) continue;
      if (alturaDaIlhaMisteriosa(item.x, item.z) <= 0) continue;
      if (!foraDoLagoERiacho(item.x, item.z)) continue;
      mudas.push({ tipo: item.tipo, x: arred1(item.x), z: arred1(item.z) });
    }
  }

  const cicloSet = new Set(
    Array.isArray(bruto.ciclo) ? bruto.ciclo.filter(p => PASSOS_CICLO_VALIDOS.includes(p)) : [],
  );
  const ciclo = PASSOS_CICLO_VALIDOS.filter(p => cicloSet.has(p));

  return {
    aberta: true,
    dia,
    fase,
    capitulo,
    etapa,
    dados: limparDadosAmigo(bruto.dados),
    bercario,
    filhotes,
    terra,
    mudas,
    ciclo,
  };
}

/** Altura a partir da qual só se chega pela corrente de ar (o topo da ilha do céu mais baixa). */
const ALTURA_SO_PELA_CORRENTE = Math.min(...ILHAS_DO_CEU.map(ic => ic.y)) - 2;

function normalizarPosicao(pos) {
  const base = criarEstado({ etapa: 'jogando' }).posicao;
  if (!pos || typeof pos !== 'object') return base;
  const x = pos.x;
  const y = pos.y;
  const z = pos.z;
  if (![x, y, z].every(v => typeof v === 'number' && Number.isFinite(v))) return base;
  if (Math.hypot(x, z) > 785) return base;
  const yMin = Math.max(-14, alturaDoTerreno(x, z));
  const yFinal = Math.min(260, Math.max(yMin, y));
  return {
    ...base,
    x,
    y: yFinal,
    z,
    // Salvou lá em cima, nas Ilhas do Céu: o teto alto continua valendo ao recarregar. Sem isto o
    // jovem acordava a 160 m com o teto de 120 e era empurrado para baixo.
    naZonaDoCeu: yFinal >= ALTURA_SO_PELA_CORRENTE && dentroDaZonaDoCeu(x, z),
    direcao: limparNumero(pos.direcao, 0, 360, 0),
    modo: ['chao', 'voo', 'nadando', 'mergulho'].includes(pos.modo) ? pos.modo : 'chao',
  };
}

/** Normaliza qualquer objeto carregado, ignorando IDs desconhecidos e mantendo faixas seguras. */
export function normalizar(dados) {
  const base = criarEstado({ etapa: 'jogando' });
  const src = dados && typeof dados === 'object' ? dados : {};

  const coresRaw = src.dragao?.cores ?? {};
  const cores = {
    corpo: PALETA_CORES.includes(coresRaw.corpo) ? coresRaw.corpo : CORES_PADRAO.corpo,
    barriga: PALETA_CORES.includes(coresRaw.barriga) ? coresRaw.barriga : CORES_PADRAO.barriga,
    asa: PALETA_CORES.includes(coresRaw.asa) ? coresRaw.asa : CORES_PADRAO.asa,
  };

  const caderno = {};
  if (src.caderno && typeof src.caderno === 'object' && !Array.isArray(src.caderno)) {
    for (const [id, reg] of Object.entries(src.caderno)) {
      if (!ENTRADA_POR_ID[id]) continue;
      caderno[id] = {
        dia: limparNumero(Number(reg?.dia ?? 1), 1, 9999, 1),
        quadrado: typeof reg?.quadrado === 'string' && /^[A-H][1-8]$/.test(reg.quadrado) ? reg.quadrado : 'D6',
      };
    }
  } else if (Array.isArray(src.descobertas)) {
    for (const id of src.descobertas) {
      if (ENTRADA_POR_ID[id]) caderno[id] = { dia: 1, quadrado: 'D6' };
    }
  }

  const estrelasSet = new Set();
  if (Array.isArray(src.estrelas)) {
    for (const idx of src.estrelas) {
      if (Number.isInteger(idx) && idx >= 0 && idx < 100) {
        estrelasSet.add(idx);
      }
    }
  }

  const enfeites = [...new Set([
    ...(Array.isArray(src.dragao?.enfeites) ? src.dragao.enfeites.filter(e => ENFEITES_VALIDOS.has(e)) : []),
    ...enfeitesDesbloqueados(estrelasSet.size),
  ])];

  const mirantes = Array.isArray(src.mirantes)
    ? [...new Set(src.mirantes.filter(id => ILHAS_VALIDAS.has(id)))]
    : [];

  const amigos = {};
  if (src.amigos && typeof src.amigos === 'object') {
    for (const [id, info] of Object.entries(src.amigos)) {
      if (!AMIGOS_VALIDOS.has(id) || !info || typeof info !== 'object') continue;
      amigos[id] = {
        etapa: ['escondido', 'encontrado', 'atividade', 'amigo'].includes(info.etapa) ? info.etapa : 'escondido',
        passo: limparNumero(Number(info.passo ?? 0), 0, 20, 0),
        dados: limparDadosAmigo(info.dados),
      };
    }
  }

  const poderes = Array.isArray(src.poderes)
    ? [...new Set(src.poderes.filter(p => PODERES_VALIDOS.has(p)))]
    : [];

  const alfRaw = src.alfinete;
  const alfinete = alfRaw && Number.isFinite(alfRaw.x) && Number.isFinite(alfRaw.z)
    ? { x: limparNumero(alfRaw.x, -800, 800, 0), z: limparNumero(alfRaw.z, -800, 800, 0) }
    : null;

  const fasesLua = Array.isArray(src.lua?.fasesAnotadas)
    ? [...new Set(src.lua.fasesAnotadas.filter(f => Number.isInteger(f) && f >= 0 && f <= 3))]
    : [];

  const segredos = Array.isArray(src.segredos)
    ? [...new Set(src.segredos.filter(id => ENTRADA_POR_ID[id]?.aba === 'segredos'))]
    : [];

  const bits = typeof src.mapa === 'string' && src.mapa.length > 0
    ? deBase64(src.mapa)
    : criarNevoaVazia();

  const op = src.opcoes && typeof src.opcoes === 'object' ? src.opcoes : {};
  const tut = src.progressoTutorial && typeof src.progressoTutorial === 'object' ? src.progressoTutorial : {};

  const estadoNormalizado = {
    ...base,
    etapa: 'jogando',
    criadoEm: typeof src.criadoEm === 'string' ? src.criadoEm : new Date().toISOString(),
    nivel: NIVEIS_VALIDOS.has(src.nivel) ? src.nivel : 'aventura',
    toquesOvo: 3,
    dragao: {
      nome: normalizarNome(src.dragao?.nome),
      cores,
      idade: IDADES_VALIDAS.has(src.dragao?.idade) ? src.dragao.idade : 'filhote',
      enfeites,
      enfeiteUsado: enfeites.includes(src.dragao?.enfeiteUsado) ? src.dragao.enfeiteUsado : null,
    },
    posicao: normalizarPosicao(src.posicao),
    relogio: {
      dia: limparNumero(Math.floor(src.relogio?.dia ?? 1), 1, 9999, 1),
      hora: limparNumero(src.relogio?.hora ?? 9, 0, 23.9999, 9),
    },
    caderno,
    descobertas: Object.keys(caderno),
    estrelas: [...estrelasSet].sort((a, b) => a - b),
    mapa: paraBase64(bits),
    mirantes,
    alfinete,
    amigos,
    poderes,
    poderEscolhido: PODERES_VALIDOS.has(src.poderEscolhido) ? src.poderEscolhido : null,
    lua: { fasesAnotadas: fasesLua },
    segredos,
    cachoeiraCongelada: segredos.includes('gruta-azul') || src.cachoeiraCongelada === true,
    festival: src.festival === true,
    relogioFeito: src.relogioFeito === true,
    tempoDeJogo: limparNumero(src.tempoDeJogo ?? 0, 0, 1e9, 0),
    estrelasDoPassaporte: limparNumero(Math.floor(src.estrelasDoPassaporte ?? 0), 0, 3, 0),
    ultimaDicaCoruja: limparNumero(Math.floor(src.ultimaDicaCoruja ?? -1), -1, 10, -1),
    ultimoDiaAvisoCopia: limparNumero(Math.floor(src.ultimoDiaAvisoCopia ?? -10), -10, 9999, -10),
    progressoTutorial: {
      andou: tut.andou === true,
      decolou: tut.decolou === true,
      voou: tut.voou === true,
      pousouNoCampo: tut.pousouNoCampo === true,
      falouCoruja: tut.falouCoruja === true,
    },
    opcoes: {
      qualidade: QUALIDADES_VALIDAS.has(op.qualidade) ? op.qualidade : 'auto',
      movimentoReduzido: op.movimentoReduzido === true,
      mostrarTeclas: op.mostrarTeclas !== false,
      som: op.som !== false,
    },
    ilhaNova: normalizarIlhaNova(src.ilhaNova),
    companhia: AMIGOS_VALIDOS.has(src.companhia) && amigos[src.companhia]?.etapa === 'amigo'
      ? src.companhia
      : null,
  };

  return estadoNormalizado;
}

/** Gera a representação JSON da versão atual do mundo salvo (seção 2.2). */
export function serializar(estado) {
  const n = normalizar(estado);
  const caderno = { ...n.caderno };
  return JSON.stringify({
    versao: VERSAO_ATUAL,
    criadoEm: n.criadoEm,
    nivel: n.nivel,
    dragao: {
      nome: n.dragao.nome,
      cores: n.dragao.cores,
      idade: n.dragao.idade,
      enfeites: n.dragao.enfeites,
      enfeiteUsado: n.dragao.enfeiteUsado,
    },
    posicao: {
      x: Math.round(n.posicao.x * 100) / 100,
      y: Math.round(n.posicao.y * 100) / 100,
      z: Math.round(n.posicao.z * 100) / 100,
      direcao: Math.round(n.posicao.direcao * 10) / 10,
      modo: n.posicao.modo,
    },
    relogio: {
      dia: n.relogio.dia,
      hora: Math.round(n.relogio.hora * 10000) / 10000,
    },
    caderno,
    estrelas: n.estrelas,
    mapa: n.mapa,
    mirantes: n.mirantes,
    alfinete: n.alfinete,
    amigos: n.amigos,
    poderes: n.poderes,
    poderEscolhido: n.poderEscolhido,
    lua: n.lua,
    segredos: n.segredos,
    festival: n.festival,
    relogioFeito: n.relogioFeito,
    progressoTutorial: n.progressoTutorial,
    tempoDeJogo: Math.round(n.tempoDeJogo * 10) / 10,
    estrelasDoPassaporte: n.estrelasDoPassaporte,
    opcoes: n.opcoes,
    ilhaNova: n.ilhaNova,
    companhia: n.companhia,
  });
}

/**
 * Valida e carrega um texto JSON salvo, aplicando migrações quando a versão for antiga.
 * Se o JSON for inválido ou de versão futura, não quebra e sinaliza erro preservando os dados brutos.
 */
export function carregar(texto, { versaoAtual = VERSAO_ATUAL, migracoes = MIGRACOES, aplicarIlhas = true } = {}) {
  const aviso = 'Não consegui abrir o seu mundo. Ele foi guardado; chame um adulto.';
  if (typeof texto !== 'string' || !texto.trim()) {
    return { ok: false, motivo: 'vazio', bruto: texto, estado: criarEstado(), aviso };
  }
  if (texto.length > TAMANHO_MAXIMO_SALVO) {
    return { ok: false, motivo: 'grande_demais', bruto: texto, estado: criarEstado(), aviso };
  }
  let dados;
  try {
    dados = JSON.parse(texto);
  } catch {
    return { ok: false, motivo: 'json', bruto: texto, estado: criarEstado(), aviso };
  }
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
    return { ok: false, motivo: 'formato', bruto: texto, estado: criarEstado(), aviso };
  }
  if (!Number.isInteger(dados.versao) || dados.versao < 0) {
    return { ok: false, motivo: 'versao_invalida', bruto: texto, estado: criarEstado(), aviso };
  }
  if (dados.versao > versaoAtual) {
    return { ok: false, motivo: 'versao_futura', bruto: texto, estado: criarEstado(), aviso };
  }

  let atual = dados;
  let migrado = false;
  while (atual.versao < versaoAtual) {
    const fn = migracoes[atual.versao];
    if (typeof fn !== 'function') {
      return { ok: false, motivo: 'sem_migracao', bruto: texto, estado: criarEstado(), aviso };
    }
    atual = fn(atual);
    migrado = true;
  }

  const ilhasAntes = ilhasExtras();
  const faseIlha = atual.ilhaNova?.aberta === true
    ? limparInteiro(atual.ilhaNova.fase, 0, FASE_MAX_PARTE_1, 0)
    : 0;
  const extra = faseIlha >= 1 ? ilhaMisteriosa(faseIlha) : null;
  definirIlhasExtras(extra ? [extra] : []);

  try {
    const estadoNorm = normalizar(atual);
    if (aplicarIlhas) {
      definirMudasObstaculos(estadoNorm.ilhaNova?.mudas ?? []);
    }
    return {
      ok: true,
      estado: estadoNorm,
      migrado,
    };
  } finally {
    if (!aplicarIlhas) {
      definirIlhasExtras(ilhasAntes);
    }
  }
}

export function lerSalvo(armazenamento) {
  if (!armazenamento) return { existe: false, quebrado: false, estado: null };
  let bruto = null;
  try {
    bruto = armazenamento.getItem(CHAVE_SALVO);
  } catch {
    return { existe: false, quebrado: false, estado: null };
  }
  if (!bruto) return { existe: false, quebrado: false, estado: null };
  const res = carregar(bruto);
  if (!res.ok) {
    try {
      armazenamento.setItem(CHAVE_QUEBRADO, bruto);
    } catch {
      /* ignora falha se armazenamento estiver cheio ou bloqueado */
    }
    return { existe: false, quebrado: true, aviso: res.aviso, estado: res.estado };
  }
  return { existe: true, quebrado: false, estado: res.estado };
}

export function gravarSalvo(estado, armazenamento) {
  if (!armazenamento) return false;
  try {
    armazenamento.setItem(CHAVE_SALVO, serializar(estado));
    return true;
  } catch {
    return false;
  }
}

export function nomeArquivoCopia(nomeDragao, data = new Date()) {
  const limpo = String(nomeDragao || 'faisca')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'faisca';
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `ilhas-dos-dragoes-${limpo}-${ano}-${mes}-${dia}.json`;
}

/** Estrelas do passaporte do site (D10): 1 ao chocar, 2 com 4 amigos, 3 no Festival. */
export function estrelasDoPassaporte(estado) {
  if (!estado) return 0;
  if (estado.festival) return 3;
  const totalAmigos = Object.values(estado.amigos ?? {}).filter(a => a?.etapa === 'amigo').length;
  if (totalAmigos >= 4) return 2;
  const chocou = Boolean(estado.caderno?.faisca)
    || Boolean(estado.descobertas?.includes?.('faisca'))
    || estado.etapa === 'jogando';
  return chocou ? 1 : 0;
}
