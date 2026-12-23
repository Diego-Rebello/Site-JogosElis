// salvar.js — esquema do mundo salvo, normalização, migrações, cópia e passaporte (PURO).

import {
  ILHAS_DO_CEU, alturaDoTerreno, definirIlhasExtras, ilhasExtras, topoDaIlhaDoCeu,
} from './mundo.js';
import { alem } from './alem-ponte.js';
import { expansao } from './expansao-ponte.js';
import { criarEstadoIlhaNova, normalizarIlhaNovaRaso } from './ilha-nova-base.js';
import { IDS_DO_ALEM, criarEstadoAlem, normalizarAlem } from './alem-base.js';
import { IDS_DAS_CASAS, criarEstadoCasas, normalizarCasas } from './casas-base.js';
import {
  DIVISA, TAMANHO_DA_FOLHA, distanciaAoCentroDaFolha, folhaDe,
} from './folhas.js';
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
export const VERSAO_ATUAL = 4;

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
  2: dados => ({
    ...dados,
    versao: 3,
    alem: dados.alem ?? criarEstadoAlem(),
  }),
  3: dados => ({
    ...dados,
    versao: 4,
    casas: dados.casas ?? criarEstadoCasas(),
  }),
});

const RESERVADOS = new Set([...IDS_DO_ALEM, ...IDS_DAS_CASAS]);
/** Ids que o caderno guarda: os que têm texto e os do “Além da névoa” e das “Sete Casas”, mesmo antes de o texto existir. */
const idDoCaderno = id => Boolean(ENTRADA_POR_ID[id]) || RESERVADOS.has(id);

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

function normalizarIlhaNova(bruto) {
  const fnCompleto = expansao()?.normalizarIlhaNovaCompleto;
  if (fnCompleto) {
    return fnCompleto(bruto, { normalizarNome, limparDadosAmigo });
  }
  return normalizarIlhaNovaRaso(bruto);
}

/** Ilha do céu mais próxima de `(x, z)` com a altura na grama (usada ao acordar fora da nuvem). */
function ilhaDoCeuSegura(x, z) {
  let melhor = ILHAS_DO_CEU[0];
  let menorD = Infinity;
  for (const ic of ILHAS_DO_CEU) {
    const d = Math.hypot(x - ic.x, z - ic.z);
    if (d < menorD) { menorD = d; melhor = ic; }
  }
  return { x: melhor.x, y: topoDaIlhaDoCeu(melhor, melhor.x, melhor.z), z: melhor.z, modo: 'chao', naZonaDoCeu: true };
}

/** Altura a partir da qual só se chega pela corrente de ar (o topo da ilha do céu mais baixa). */
const ALTURA_SO_PELA_CORRENTE = Math.min(...ILHAS_DO_CEU.map(ic => ic.y)) - 2;

/**
 * O limite é contado do centro da folha em que ela está. Do lado de lá com a névoa fechada (um arquivo estranho)
 * volta para o Ninho. Não depende de o pedaço `alem` ter chegado: “Abrir uma cópia” normaliza sem ele.
 */
function normalizarPosicao(pos, nevoaAberta) {
  const base = criarEstado({ etapa: 'jogando' }).posicao;
  if (!pos || typeof pos !== 'object') return base;
  const x = pos.x;
  const y = pos.y;
  const z = pos.z;
  if (![x, y, z].every(v => typeof v === 'number' && Number.isFinite(v))) return base;
  if (x >= DIVISA && !nevoaAberta) return base;
  if (distanciaAoCentroDaFolha(x, z) > 785) return base;
  // No mergulho da folha 2, o Buraco Azul desce a 60 m, e a caverna dele fica embaixo do relevo: com o chão como
  // limite, quem salvava lá dentro acordava na superfície. A água segura o resto no primeiro quadro.
  const yMin = x >= DIVISA && pos.modo === 'mergulho' ? -60 : Math.max(-14, alturaDoTerreno(x, z));
  const yFinal = Math.min(260, Math.max(yMin, y));
  // Salvo em cima da nuvem (chão acima das ilhas do céu): acorda na ilha do céu mais perto.
  if (pos.modo === 'chao' && yFinal >= 172 && dentroDaZonaDoCeu(x, z)) {
    return { ...base, ...ilhaDoCeuSegura(x, z), direcao: limparNumero(pos.direcao, 0, 360, 0) };
  }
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

/**
 * V13: o salvo está na folha 2, mas o pedaço novo não veio (a internet caiu no meio). Ela acorda no Ninho,
 * com tudo o mais guardado; para voltar, é só atravessar de novo.
 */
export function acordarNoNinho(estado) {
  return { ...estado, posicao: criarEstado({ etapa: 'jogando' }).posicao };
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
      if (!idDoCaderno(id)) continue;
      caderno[id] = {
        dia: limparNumero(Number(reg?.dia ?? 1), 1, 9999, 1),
        quadrado: typeof reg?.quadrado === 'string' && /^[A-P][1-8]$/.test(reg.quadrado) ? reg.quadrado : 'D6',
      };
    }
  } else if (Array.isArray(src.descobertas)) {
    for (const id of src.descobertas) {
      if (idDoCaderno(id)) caderno[id] = { dia: 1, quadrado: 'D6' };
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

  const ilhaNova = normalizarIlhaNova(src.ilhaNova);
  const alem = normalizarAlem(src.alem, {
    limparDadosAmigo,
    normalizarNome,
    amigos,
    diaDaFesta: ilhaNova.parte3?.etapa === 'fim' ? caderno['festa-dos-filhotes']?.dia ?? null : null,
  });

  const casas = normalizarCasas(src.casas, {
    limparDadosAmigo, normalizarNome, alem, caderno,
  });

  // Na divisa exata o ponto já seria da folha 2: com a névoa fechada, para um passo antes.
  const xMaximo = alem.aberta ? DIVISA + TAMANHO_DA_FOLHA : DIVISA - 0.01;
  const alfRaw = src.alfinete;
  const alfinete = alfRaw && Number.isFinite(alfRaw.x) && Number.isFinite(alfRaw.z)
    ? { x: limparNumero(alfRaw.x, -800, xMaximo, 0), z: limparNumero(alfRaw.z, -800, 800, 0) }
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
    posicao: normalizarPosicao(src.posicao, alem.aberta),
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
    ilhaNova,
    companhia: AMIGOS_VALIDOS.has(src.companhia) && amigos[src.companhia]?.etapa === 'amigo'
      ? src.companhia
      : null,
    alem,
    casas,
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
    posicao: estado?.casaNuvem?.emCima
      ? (() => {
        const s = ilhaDoCeuSegura(n.posicao.x, n.posicao.z);
        return {
          x: Math.round(s.x * 100) / 100,
          y: Math.round(s.y * 100) / 100,
          z: Math.round(s.z * 100) / 100,
          direcao: Math.round(n.posicao.direcao * 10) / 10,
          modo: 'chao',
        };
      })()
      : {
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
    alem: n.alem,
    casas: n.casas,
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
  // A Ilha das Pegadas só entra na lista de quem está na folha 2: na folha 1 ela apareceria nas listas de lá.
  const naFolha2 = atual.alem?.aberta === true && folhaDe(atual.posicao?.x) === 2;
  const extrasAlem = naFolha2
    ? (alem()?.ilhasDoAlemProntas?.() ?? [alem()?.ilhaDasPegadas?.()].filter(Boolean))
    : [];
  definirIlhasExtras([
    expansao()?.criarIlhaExtra?.(atual.ilhaNova),
    ...extrasAlem,
  ].filter(Boolean));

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

/**
 * Quem grava o mundo nesta página. Com o jogo aberto em duas abas, a que ficou para trás gravava o mundo velho por
 * cima do novo ao ser fechada. Por isso cada aba só grava por cima do que ela mesma leu ou gravou.
 */
export function criarGravador(armazenamento) {
  const ler = () => {
    try {
      return armazenamento?.getItem(CHAVE_SALVO) ?? null;
    } catch {
      return undefined; // bloqueado: não dá para saber
    }
  };
  let conhecido = ler();
  const mudouFora = () => {
    const agora = ler();
    return agora !== undefined && conhecido !== undefined && agora !== conhecido;
  };
  return {
    /** Outra aba gravou (ou apagou) o mundo depois desta. */
    mudouFora,
    /** `'ok'`, `'outra-aba'` (não gravou, para não perder o avanço de lá) ou `'falhou'`. */
    gravar(estado) {
      if (mudouFora()) return 'outra-aba';
      if (!gravarSalvo(estado, armazenamento)) return 'falhou';
      conhecido = ler();
      return 'ok';
    },
    /** Esta aba trocou o que está guardado de propósito (Novo jogo). */
    aceitarAtual() {
      conhecido = ler();
    },
  };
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
