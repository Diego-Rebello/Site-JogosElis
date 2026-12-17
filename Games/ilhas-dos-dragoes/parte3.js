// parte3.js — estado, abertura, pistas e regras puras da Parte 3 (“Os filhotes voam”) (PURO: sem three, sem DOM).

import { ENTRADA_POR_ID } from './dados.js';
import { formatarFala, rumoPorExtenso } from './falas.js';
import {
  ILHA_MISTERIOSA, PRAIA_DO_BERCARIO, alturaDaIlhaMisteriosa,
} from './ilha-misteriosa.js';
import { criarEstadoParte3 } from './ilha-nova-base.js';
import {
  CIRCULO_DE_POUSO, ORDEM_DOS_FILHOTES, PALMEIRA_DO_COCHILO, SANTUARIO, escolherCirculoDePouso,
} from './ilha-parte3.js';
import { alturaDoTerreno, quadradoDe, rumoDe } from './mundo.js';
import { parte2Completa } from './parte2.js';

export const ETAPAS_PARTE_3 = Object.freeze([
  'esperar',
  'abertura',
  'escola',
  'grande-voo',
  'chegada',
  'esperar-noite',
  'festa',
  'fim',
]);

export const MAX_CARIMBOS_POR_FILHOTE = 12;

export const PISTAS_PARTE_3 = Object.freeze({
  'p3.esperar': Object.freeze({
    passeio: 'Os 7 filhotes nasceram! Amanhã cedo, vá ver o que eles estão aprontando na praia do berçário.',
    aventura: 'Os 7 filhotes nasceram! Amanhã cedo, vá ver o que eles estão aprontando na praia do berçário.',
    desafio: 'Os 7 filhotes nasceram! Amanhã cedo, vá ver o que eles estão aprontando na praia do berçário.',
  }),
  'p3.abertura': Object.freeze({
    passeio: 'Os filhotes estão tentando voar! Vá até a praia do berçário. Siga a seta!',
    aventura: 'Os filhotes estão tentando voar! Vá até a praia do berçário.',
    desafio: 'Os filhotes estão tentando voar! Vá até a praia do berçário, na Ilha Misteriosa.',
  }),
  'p3.escola.comecar': Object.freeze({
    passeio: 'Chegue perto de um filhote na praia e aperte E para começar a lição {n}.',
    aventura: 'Chegue perto de um filhote na praia e aperte E para começar a lição {n}.',
    desafio: 'Chegue perto de um filhote na praia e aperte E para começar a lição {n}.',
  }),
  'p3.licao1': Object.freeze({
    passeio: 'Passe pelo anel sobre o mar e pouse no círculo de areia clara. Os filhotes copiam você!',
    aventura: 'Passe pelo anel sobre o mar e pouse no círculo de areia clara. Os filhotes copiam você!',
    desafio: 'Passe pelo anel sobre o mar e pouse no círculo de areia clara. Ele é pequeno: chegue devagar, segurando Shift.',
  }),
  'p3.licao2': Object.freeze({
    passeio: 'Suba e desça pelos 3 anéis em volta da cratera. Siga a seta!',
    aventura: 'Suba e desça pelos anéis em volta da cratera. Faltam {k}.',
    desafio: 'Suba e desça pelos anéis em volta da cratera. Faltam {k}.',
  }),
  'p3.licao2.gelo': Object.freeze({
    passeio: 'Passe de novo pelo anel alto: o filhote do gelo vai junto.',
    aventura: 'Passe de novo pelo anel alto: o filhote do gelo vai junto.',
    desafio: 'Passe de novo pelo anel alto: o filhote do gelo vai junto.',
  }),
  'p3.licao3': Object.freeze({
    passeio: 'Dê a volta na ilha pelos anéis e pouse no círculo. Faltam {k}.',
    aventura: 'Dê a volta na ilha pelos anéis e pouse no círculo. Faltam {k}.',
    desafio: 'Dê a volta na ilha pelos anéis. O próximo fica a {rumo}.',
  }),
  'p3.licao3.lua': Object.freeze({
    passeio: 'O filhote da lua ficou dormindo numa palmeira! Volte lá e aperte E.',
    aventura: 'O filhote da lua ficou dormindo numa palmeira! Volte lá e aperte E.',
    desafio: 'O {lua} ficou dormindo numa palmeira, a {rumo} daqui.',
  }),
  'p3.fila': Object.freeze({
    passeio: 'Voe mais devagar: os filhotes copiam você.',
    aventura: 'Voe mais devagar: os filhotes copiam você.',
    desafio: 'Voe mais devagar: os filhotes copiam você.',
  }),
  'p3.grande-voo': Object.freeze({
    passeio: 'Leve o bando até o Santuário do Ninho. Siga a seta!',
    aventura: 'Leve o bando até o Santuário: quadrado D6, a nordeste.',
    desafio: 'Leve o bando até o Santuário, no quadrado D6.',
  }),
  'p3.esperar-noite': Object.freeze({
    passeio: 'A Festa dos Filhotes é de noite, no Santuário.',
    aventura: 'A Festa dos Filhotes é de noite, no Santuário.',
    desafio: 'A Festa dos Filhotes é de noite, no Santuário.',
  }),
  'p3.fim': Object.freeze({
    passeio: 'Os 7 filhotes nasceram e voam! Peça um passeio a um deles no Santuário.',
    aventura: 'Os 7 filhotes nasceram e voam! Peça um passeio a um deles no Santuário.',
    desafio: 'Os 7 filhotes nasceram e voam! Peça um passeio a um deles no Santuário.',
  }),
  'p3.pedido': Object.freeze({
    passeio: 'Pedido do dia: {nome} quer ver {entrada}.',
    aventura: 'Pedido do dia: {nome} quer ver {entrada}.',
    desafio: 'Pedido do dia: {nome} quer ver {entrada}.',
  }),
});

const ESPECIES_SET = new Set(ORDEM_DOS_FILHOTES);
const CHAVES_PROIBIDAS = new Set(['__proto__', 'constructor', 'prototype']);
const arred1 = v => Math.round(v * 10) / 10;

const limparInt = (v, min, max, fallback) => {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(v)));
};

const dentroDaIlha = (x, z) => Number.isFinite(x)
  && Number.isFinite(z)
  && Math.hypot(x - ILHA_MISTERIOSA.x, z - ILHA_MISTERIOSA.z) <= ILHA_MISTERIOSA.raio * 1.15;

function limparObjetoSimples(valor) {
  let orcamento = 256;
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

/** Devolve o bloco `parte3` para leitura (ou o estado vazio). */
export function obterParte3(ilhaNova) {
  return ilhaNova?.parte3 ?? criarEstadoParte3();
}

/** Verdadeiro quando a Parte 3 já abriu (etapa !== 'esperar' com a Parte 2 completa). */
export function parte3Aberta(ilhaNova) {
  if (!parte2Completa(ilhaNova)) return false;
  const etapa = obterParte3(ilhaNova).etapa;
  return Boolean(etapa && etapa !== 'esperar');
}

/** Ordem em que os 7 filhotes chocaram (por `dia`, desempatando por `ORDEM_DOS_FILHOTES`). */
export function ordemDaFila(ilhaNova) {
  const filhotes = ilhaNova?.filhotes ?? {};
  return [...ORDEM_DOS_FILHOTES].sort((a, b) => {
    const da = Number.isFinite(filhotes[a]?.dia) ? filhotes[a].dia : Infinity;
    const db = Number.isFinite(filhotes[b]?.dia) ? filhotes[b].dia : Infinity;
    if (da !== db) return da - db;
    return ORDEM_DOS_FILHOTES.indexOf(a) - ORDEM_DOS_FILHOTES.indexOf(b);
  });
}

/** Dia em que a Parte 3 abre para salvos migrados que já concluíram a Parte 2 (`max(dia) + 1`). */
export function diaAbreMigrado(filhotes) {
  if (!filhotes || typeof filhotes !== 'object') return null;
  let maxDia = 0;
  for (const esp of ORDEM_DOS_FILHOTES) {
    const d = filhotes[esp]?.dia;
    if (typeof d === 'number' && Number.isFinite(d) && d > maxDia) {
      maxDia = Math.floor(d);
    }
  }
  return maxDia > 0 ? Math.min(9999, maxDia + 1) : null;
}

/** Normalizador completo de `ilhaNova.parte3` (seção 3.2). */
export function normalizarParte3(bruto, {
  limparDadosAmigo = limparObjetoSimples,
  parte2Ok = false,
  filhotes = null,
} = {}) {
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) {
    const base = criarEstadoParte3();
    if (parte2Ok) {
      base.diaAbre = diaAbreMigrado(filhotes);
    }
    return base;
  }

  const etapa = ETAPAS_PARTE_3.includes(bruto.etapa) ? bruto.etapa : 'esperar';
  let diaAbre = typeof bruto.diaAbre === 'number' && Number.isFinite(bruto.diaAbre)
    ? limparInt(bruto.diaAbre, 1, 9999, 1)
    : null;
  if (diaAbre === null && etapa === 'esperar' && parte2Ok) {
    diaAbre = diaAbreMigrado(filhotes);
  }

  const licao = limparInt(bruto.licao, 1, 3, 1);
  const anel = limparInt(bruto.anel, 0, 12, 0);
  const emAula = bruto.emAula === true;

  const circulo = bruto.circulo
    && typeof bruto.circulo === 'object'
    && !Array.isArray(bruto.circulo)
    && dentroDaIlha(bruto.circulo.x, bruto.circulo.z)
    ? { x: arred1(bruto.circulo.x), z: arred1(bruto.circulo.z) }
    : null;

  const tentativas = limparInt(bruto.tentativas, 0, 99, 0);
  const cresceu = bruto.cresceu === true;
  const dados = limparDadosAmigo(bruto.dados);

  const pedidoFeito = typeof bruto.pedidoFeito === 'number' && Number.isFinite(bruto.pedidoFeito)
    ? limparInt(bruto.pedidoFeito, 1, 9999, 1)
    : null;

  const carimbos = {};
  if (bruto.carimbos && typeof bruto.carimbos === 'object' && !Array.isArray(bruto.carimbos)) {
    for (const [esp, lista] of Object.entries(bruto.carimbos)) {
      if (!ESPECIES_SET.has(esp) || !Array.isArray(lista)) continue;
      const limpos = [];
      for (const item of lista) {
        if (limpos.length >= MAX_CARIMBOS_POR_FILHOTE) break;
        if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
        if (typeof item.entrada !== 'string' || !ENTRADA_POR_ID[item.entrada]) continue;
        const diaBruto = typeof item.dia === 'number' ? item.dia : Number(item.dia);
        if (!Number.isFinite(diaBruto) || Math.floor(diaBruto) < 1) continue;
        const diaItem = limparInt(diaBruto, 1, 9999, 1);
        limpos.push({ entrada: item.entrada, dia: diaItem });
      }
      if (limpos.length > 0) carimbos[esp] = limpos;
    }
  }

  let passeio = null;
  if (bruto.passeio && typeof bruto.passeio === 'object' && !Array.isArray(bruto.passeio)) {
    const { especie, entrada } = bruto.passeio;
    if (ESPECIES_SET.has(especie) && typeof entrada === 'string' && ENTRADA_POR_ID[entrada]) {
      passeio = { especie, entrada };
    }
  }

  return {
    etapa,
    diaAbre,
    licao,
    anel,
    emAula,
    circulo,
    tentativas,
    cresceu,
    dados,
    pedidoFeito,
    carimbos,
    passeio,
  };
}

/**
 * Abre a Parte 3 sozinha quando a Parte 2 está completa, `etapa === 'esperar'`,
 * `relogio.dia >= diaAbre` e `hora >= 6` (seção 3.3 / F1).
 * Escolhe e grava `parte3.circulo` uma única vez na abertura (Q2).
 */
export function abrirParte3SeNaHora(estado) {
  const il = estado?.ilhaNova;
  if (!parte2Completa(il)) return { estado, abriu: false, eventos: [] };
  const p3 = obterParte3(il);
  if (p3.etapa !== 'esperar') return { estado, abriu: false, eventos: [] };

  const diaAbre = p3.diaAbre ?? diaAbreMigrado(il.filhotes);
  const dia = Math.floor(estado?.relogio?.dia ?? 1);
  const hora = estado?.relogio?.hora ?? 0;
  if (diaAbre === null || dia < diaAbre || hora < 6) {
    return { estado, abriu: false, eventos: [] };
  }

  const circulo = p3.circulo ?? escolherCirculoDePouso(il.mudas ?? [], estado?.nivel ?? 'aventura');
  const proximo = {
    ...estado,
    ilhaNova: {
      ...il,
      parte3: {
        ...p3,
        etapa: 'abertura',
        diaAbre,
        licao: 1,
        anel: 0,
        emAula: false,
        circulo: { x: circulo.x, z: circulo.z },
      },
    },
  };
  return { estado: proximo, abriu: true, eventos: [{ tipo: 'salvar' }] };
}

/**
 * Posições dos 7 filhotes em fila na praia do berçário (abertura e intervalos da escola).
 * Mantém todos em areia seca (altura ≥ 0,8 m) e separados entre si (≥ 2,4 m), olhando para o mar.
 */
export function posicoesNaPraiaParte3(circulo = CIRCULO_DE_POUSO, ordem = ORDEM_DOS_FILHOTES) {
  const c = circulo ?? CIRCULO_DE_POUSO;
  const dxMar = c.x - ILHA_MISTERIOSA.x;
  const dzMar = c.z - ILHA_MISTERIOSA.z;
  const norm = Math.hypot(dxMar, dzMar) || 1;
  const ux = dxMar / norm;
  const uz = dzMar / norm;
  const tx = -uz;
  const tz = ux;
  const giroMar = Math.atan2(ux, uz);
  const saida = {};

  ordem.forEach((esp, i) => {
    const desloc = (i - 3) * 2.6;
    let px = c.x - ux * 5 + tx * desloc;
    let pz = c.z - uz * 5 + tz * desloc;
    for (let passo = 0; passo < 8 && alturaDaIlhaMisteriosa(px, pz) < 0.85; passo += 1) {
      px -= ux * 1.0;
      pz -= uz * 1.0;
    }
    saida[esp] = {
      x: arred1(px),
      y: Math.max(0.8, alturaDoTerreno(px, pz)),
      z: arred1(pz),
      giro: giroMar,
    };
  });
  return saida;
}

/** Atualização por quadro da Parte 3 (abertura na 3A; escola/voo/festa/passeios nas 3B–3E). */
export function atualizarParte3(estado, _entrada = {}, _dt = 0, _contexto = {}) {
  const il = estado?.ilhaNova;
  if (!parte2Completa(il) || estado?.etapa !== 'jogando') {
    return { estado, eventos: [] };
  }
  const ab = abrirParte3SeNaHora(estado);
  return { estado: ab.estado, eventos: ab.eventos };
}

/** Ações de interação E da Parte 3 (3B–3E). */
export function acaoParte3Perto(_estado, _contexto = {}) {
  return null;
}

/** Execução das ações E da Parte 3 (3B–3E). */
export function executarAcaoParte3(estado, _acao, _contexto = {}) {
  return { estado, eventos: [] };
}

export function temPistaParte3(estado) {
  return Boolean(parte2Completa(estado?.ilhaNova));
}

export function alvoDaParte3(estado, { lugarPorId: _lugarPorId } = {}) {
  const il = estado?.ilhaNova;
  if (!parte2Completa(il)) return null;
  const p3 = obterParte3(il);
  const c = p3.circulo ?? PRAIA_DO_BERCARIO;
  switch (p3.etapa) {
    case 'esperar':
      return null;
    case 'abertura':
    case 'escola':
      if (p3.etapa === 'escola' && p3.emAula && p3.licao === 3 && p3.dados?.luaDormindo && !p3.dados?.luaAcordou) {
        return { x: PALMEIRA_DO_COCHILO.x, y: 6, z: PALMEIRA_DO_COCHILO.z, nome: 'Palmeira do cochilo' };
      }
      return { x: c.x, y: 3, z: c.z, nome: 'Praia do berçário' };
    case 'grande-voo':
    case 'esperar-noite':
      return { x: SANTUARIO.x, y: 12, z: SANTUARIO.z, nome: 'Santuário do Ninho' };
    case 'festa':
    case 'fim':
    default:
      return null;
  }
}

export function textoDaPistaParte3(estado, nivelValido = 'aventura', { pos, alvo, rumoEntre } = {}) {
  const il = estado?.ilhaNova;
  const p3 = obterParte3(il);
  const nivel = nivelValido in PISTAS_PARTE_3['p3.abertura'] ? nivelValido : 'aventura';

  let chave = 'p3.esperar';
  if (p3.etapa === 'abertura') chave = 'p3.abertura';
  else if (p3.etapa === 'escola') chave = p3.emAula ? `p3.licao${p3.licao}` : 'p3.escola.comecar';
  else if (p3.etapa === 'grande-voo') chave = 'p3.grande-voo';
  else if (p3.etapa === 'chegada' || p3.etapa === 'esperar-noite') chave = 'p3.esperar-noite';
  else if (p3.etapa === 'festa' || p3.etapa === 'fim') chave = 'p3.fim';

  const alvoReal = alvo ?? alvoDaParte3(estado);
  const posReal = pos ?? estado?.posicao ?? null;
  const rumoSigla = alvoReal && posReal
    ? (rumoEntre ? rumoEntre(posReal, alvoReal) : rumoDe((Math.atan2(alvoReal.x - posReal.x, -(alvoReal.z - posReal.z)) * 180) / Math.PI))
    : null;
  const rumo = rumoSigla ? rumoPorExtenso(rumoSigla) : null;
  const quad = alvoReal ? quadradoDe(alvoReal.x, alvoReal.z) : null;

  const modelo = PISTAS_PARTE_3[chave]?.[nivel] ?? PISTAS_PARTE_3['p3.esperar'].aventura;
  const texto = formatarFala(modelo, {
    n: p3.licao ?? 1,
    k: 1,
    rumo: rumo ?? 'nordeste',
    lua: il?.filhotes?.lua?.nome ?? 'Lua',
  });
  const yAlvo = alvoReal ? (alvoReal.y ?? Math.max(0, alturaDoTerreno(alvoReal.x, alvoReal.z)) + 4) : null;

  return {
    id: 'ilha',
    texto,
    guia: nivel === 'passeio' && alvoReal ? { x: alvoReal.x, y: yAlvo, z: alvoReal.z } : null,
    quadrado: nivel === 'desafio' || !alvoReal ? null : quad,
    rumo,
    marco: nivel === 'desafio' || !alvoReal ? null : {
      x: alvoReal.x,
      z: alvoReal.z,
      figura: 'ilha',
      rotulo: `${quad} ?`,
    },
  };
}
