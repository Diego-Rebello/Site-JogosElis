// parte3.js — estado, abertura, escola de voo, pistas e regras puras da Parte 3 (“Os filhotes voam”) (PURO: sem three, sem DOM).

import { ENTRADA_DO_AMIGO, POLEIROS_SANTUARIO } from './amigos.js';
import { criarEstadoAlem, diaAbreAposFesta } from './alem-base.js';
import {
  DISTANCIA_TELEPORTE, criarBando, distanciaNaFila, giroDaDirecao, passoDoBando, pisoSeguro,
} from './bando.js';
import { descobrir, pontosDaEntrada } from './caderno.js';
import { casas } from './casas-ponte.js';
import { criarCompanhia, passoDaCompanhia } from './companhia.js';
import { ENTRADAS, ENTRADA_POR_ID } from './dados.js';
import { formatarFala, rumoPorExtenso } from './falas.js';
import { folhaDe } from './folhas.js';
import {
  ILHA_MISTERIOSA, LADOS, PRAIA_DO_BERCARIO, alturaDaIlhaMisteriosa,
} from './ilha-misteriosa.js';
import { posicaoHomeFilhote } from './ilha-nova.js';
import { criarEstadoParte3 } from './ilha-nova-base.js';
import { CASINHA, NINHO_TARTARUGA, PISCINA, TUBO } from './ilha-parte2.js';
import {
  CIRCULO_DE_POUSO, DURACAO_DA_FESTA, ORDEM_DOS_FILHOTES, PALMEIRA_DO_COCHILO, RAIO_DO_ANEL, RAIO_DO_CIRCULO,
  SANTUARIO, TENTATIVAS_ANTES_DE_CRESCER, VELOCIDADE_DO_BANDO, aneisDaLicao, ehNoiteDaFesta,
  escolherCirculoDePouso, lugarNoSantuario, momentoDaFesta, posicaoNoV,
} from './ilha-parte3.js';
import { alturaDoTerreno, criarSorteio, quadradoDe, rumoDe } from './mundo.js';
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
export const DISTANCIA_ABANDONO_ILHA = ILHA_MISTERIOSA.raio + 150;
export const FILA_ESTICADA_LIMITE = 60;
export const COOLDOWN_FALA_FILHOTE = 6;
export const COOLDOWN_FALA_ESPERA = 20;
/** Chegada do grande voo: a até 30 m do meio do Santuário (no chão ou até 60 m acima dele). */
export const ALTURA_DA_CHEGADA = 60;
/** A cena da chegada (s): um filhote desce a cada 1,5 s, e cada descida leva 2,6 s. */
export const DURACAO_DA_CHEGADA = 12;
const INTERVALO_DA_DESCIDA = 1.5;
const TEMPO_DA_DESCIDA = 2.6;
/** Até esta distância (m) do lugar dele no V, um filhote conta como “junto” no painel. */
export const DISTANCIA_JUNTO = 25;

export const FIGURA_DA_ESPECIE = Object.freeze({
  brasa: 'fogo',
  nuvem: 'nuvem',
  folha: 'pinheiro',
  agua: 'gota',
  cristal: 'cristal',
  gelo: 'floco',
  lua: 'lua',
});

export const TITULOS_LICAO = Object.freeze({
  1: 'Decolar e pousar',
  2: 'Subir e descer',
  3: 'Curvas',
});

export const FALANTE_FILHOTES = Object.freeze({
  nome: 'Os filhotes',
  figura: 'dragao',
});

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
  // Todos os anéis passados: falta só o pouso (a pista dos anéis dizia “Faltam 1” para sempre).
  'p3.licao1.pouso': Object.freeze({
    passeio: 'Você passou pelo anel! Agora pouse no círculo de areia clara.',
    aventura: 'Você passou pelo anel! Agora pouse no círculo de areia clara.',
    desafio: 'Você passou pelo anel! Agora pouse no círculo de areia clara. Ele é pequeno: chegue devagar, segurando Shift.',
  }),
  'p3.licao2.pouso': Object.freeze({
    passeio: 'Você passou por todos os anéis! Agora pouse na ilha, onde quiser.',
    aventura: 'Você passou por todos os anéis! Agora pouse na ilha, onde quiser.',
    desafio: 'Você passou por todos os anéis! Agora pouse na ilha, onde quiser.',
  }),
  'p3.licao3.pouso': Object.freeze({
    passeio: 'Você passou por todos os anéis! Agora pouse no círculo de areia clara.',
    aventura: 'Você passou por todos os anéis! Agora pouse no círculo de areia clara.',
    desafio: 'Você passou por todos os anéis! Agora pouse no círculo de areia clara, a {rumo}.',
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
    aventura: 'Leve o bando até o Santuário: quadrado D6, a {rumo}.',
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
  // Um passeio que não é o pedido do dia.
  'p3.passeio': Object.freeze({
    passeio: '{nome} quer ver {entrada}.',
    aventura: '{nome} quer ver {entrada}.',
    desafio: '{nome} quer ver {entrada}.',
  }),
});

const ESPECIES_SET = new Set(ORDEM_DOS_FILHOTES);
const CHAVES_PROIBIDAS = new Set(['__proto__', 'constructor', 'prototype']);
const chao = (x, z) => Math.max(0, alturaDoTerreno(x, z));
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
  // As cenas não são gravadas: ao carregar, a abertura e a chegada tocam de novo.
  if (etapa === 'abertura' && dados.aberturaDisparada) {
    delete dados.aberturaDisparada;
  }
  if (etapa === 'chegada' && dados.chegadaDisparada) {
    delete dados.chegadaDisparada;
  }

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
    const { especie, entrada, chegou } = bruto.passeio;
    if (etapa === 'fim' && ESPECIES_SET.has(especie) && typeof entrada === 'string' && ENTRADA_POR_ID[entrada]) {
      passeio = { especie, entrada, ...(chegou === true ? { chegou: true } : {}) };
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

/** Falante do filhote a partir do nome salvo. */
export function falanteFilhote(il, especie) {
  return {
    nome: il?.filhotes?.[especie]?.nome ?? especie,
    figura: FIGURA_DA_ESPECIE[especie] ?? 'dragao',
  };
}

/** Raio efetivo do círculo de pouso considerando o crescimento no Desafio. */
export function raioEfetivoCirculo(nivel = 'aventura', cresceu = false) {
  if (nivel === 'desafio' && cresceu) return RAIO_DO_CIRCULO.aventura;
  return RAIO_DO_CIRCULO[nivel] ?? RAIO_DO_CIRCULO.aventura;
}

/** Posição exata do topo da `PALMEIRA_DO_COCHILO` (igual à R3 `cena.js:298-304`). */
export function topoPalmeiraCochilo() {
  const P = PALMEIRA_DO_COCHILO;
  const yBase = chao(P.x, P.z) - 0.1;
  return {
    x: P.x + 1.2 * Math.cos(P.giro),
    y: yBase + 5.25 + 0.1,
    z: P.z - 1.2 * Math.sin(P.giro),
    giro: Math.atan2(P.x - ILHA_MISTERIOSA.x, P.z - ILHA_MISTERIOSA.z),
  };
}

/** Índice do anel mais alto da lição (onde o filhote do gelo hesita na lição 2). */
export function indiceAnelMaisAlto(aneis = []) {
  let melhor = 0;
  let maxY = -Infinity;
  aneis.forEach((a, i) => {
    if ((a?.y ?? 0) > maxY) {
      maxY = a?.y ?? 0;
      melhor = i;
    }
  });
  return melhor;
}

/** Índice do anel mais próximo da `PALMEIRA_DO_COCHILO` (onde o filhote da lua sai na lição 3). */
export function indiceAnelCochilo(aneis = []) {
  let melhor = 0;
  let menorD = Infinity;
  aneis.forEach((a, i) => {
    const d = Math.hypot((a?.x ?? 0) - PALMEIRA_DO_COCHILO.x, (a?.z ?? 0) - PALMEIRA_DO_COCHILO.z);
    if (d < menorD) {
      menorD = d;
      melhor = i;
    }
  });
  return melhor;
}

/** Destinos fixos dos 7 filhotes ao pousarem dentro do círculo (≥ 2,4 m entre si, dentro do raio). */
export function posicoesNoCirculo(circulo = CIRCULO_DE_POUSO, ordem = ORDEM_DOS_FILHOTES, raio = RAIO_DO_CIRCULO.desafio) {
  const c = circulo ?? CIRCULO_DE_POUSO;
  const r = Math.min(Math.max(2.9, raio - 0.6), 3.2);
  const ladoMar = Math.atan2(c.x - ILHA_MISTERIOSA.x, c.z - ILHA_MISTERIOSA.z);
  const saida = {};
  ordem.forEach((esp, i) => {
    const ang = ladoMar + Math.PI + (i * Math.PI * 2) / ordem.length;
    const x = c.x + Math.sin(ang) * r;
    const z = c.z + Math.cos(ang) * r;
    saida[esp] = {
      x: arred1(x),
      y: chao(x, z),
      z: arred1(z),
      giro: Math.atan2(c.x - x, c.z - z),
    };
  });
  return saida;
}

const ROTULOS_ESCOLA = Object.freeze({
  praia: 'na praia',
  voando: 'voando',
  pousou: 'pousou!',
  esperando: 'esperando',
  cochilando: 'cochilando…',
});

/** Lista ordenada com o estado visual de cada filhote para o painel “Escola de voo”. */
export function estadoFilhotesEscola(estado) {
  const il = estado?.ilhaNova;
  const p3 = obterParte3(il);
  const ordem = ordemDaFila(il);
  const dados = p3.dados ?? {};
  const pousados = new Set(dados.pousados ?? []);
  const idxGelo = ordem.indexOf('gelo');
  const geloEsperando = Boolean(p3.emAula && p3.licao === 2 && dados.geloRecusou && !dados.geloConseguiu);
  const luaCochilando = Boolean(p3.emAula && p3.licao === 3 && dados.luaDormindo && !dados.luaAcordou);

  return ordem.map((esp, idx) => {
    let est = 'praia';
    if (p3.emAula) {
      if (luaCochilando && esp === 'lua') est = 'cochilando';
      else if (geloEsperando && idxGelo >= 0 && idx >= idxGelo) est = 'esperando';
      else if (pousados.has(esp)) est = 'pousou';
      else est = 'voando';
    }
    return {
      especie: esp,
      nome: il?.filhotes?.[esp]?.nome ?? esp,
      estado: est,
      rotulo: ROTULOS_ESCOLA[est],
    };
  });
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

/** Transição ao terminar uma cena da Parte 3 (`p3-abertura` -> `escola`, lição 1). */
export function fecharCenaParte3(estado, tipo) {
  const il = estado?.ilhaNova;
  if (!parte2Completa(il)) return { estado, eventos: [] };
  const p3 = obterParte3(il);
  if (tipo === 'p3-abertura') {
    const circulo = p3.circulo ?? escolherCirculoDePouso(il.mudas ?? [], estado?.nivel ?? 'aventura');
    const proximo = {
      ...estado,
      ilhaNova: {
        ...il,
        parte3: {
          ...p3,
          etapa: 'escola',
          licao: 1,
          anel: 0,
          emAula: false,
          circulo: { x: circulo.x, z: circulo.z },
          tentativas: 0,
          cresceu: false,
          dados: {},
        },
      },
    };
    return {
      estado: proximo,
      eventos: [
        { tipo: 'falaIlha', texto: 'A gente quer voar igual a você! Ensina?', falante: FALANTE_FILHOTES },
        { tipo: 'salvar' },
      ],
    };
  }
  if (tipo === 'p3-chegada' && p3.etapa === 'chegada') return fecharChegada(estado);
  return { estado, eventos: [] };
}

function obterCirculoAtual(estado, il, p3) {
  return p3.circulo ?? escolherCirculoDePouso(il.mudas ?? [], estado?.nivel ?? 'aventura');
}

function moverParaPonto(atual, alvo, vel, dt, poseNoFim = 'sentado') {
  const dx = alvo.x - atual.x;
  const dy = alvo.y - atual.y;
  const dz = alvo.z - atual.z;
  const d = Math.hypot(dx, dy, dz);
  if (d <= 0.6) {
    return {
      x: alvo.x,
      y: alvo.y,
      z: alvo.z,
      giro: Number.isFinite(alvo.giro) ? alvo.giro : atual.giro,
      pose: poseNoFim,
    };
  }
  const av = Math.min(d, vel * Math.max(0.001, dt));
  const u = av / d;
  return {
    x: atual.x + dx * u,
    y: Math.max(pisoSeguro(atual.x + dx * u, atual.z + dz * u), atual.y + dy * u),
    z: atual.z + dz * u,
    giro: Math.hypot(dx, dz) > 0.05 ? Math.atan2(dx, dz) : atual.giro,
    pose: 'voando',
  };
}

function construirRetidosEscola(p3, ordem, aneis, bando, circulo, nivel, dt) {
  const dados = p3.dados ?? {};
  const retidos = {};

  if (p3.licao === 2 && dados.geloRecusou && !dados.geloConseguiu) {
    const idxAlto = indiceAnelMaisAlto(aneis);
    const anelAlto = aneis[idxAlto];
    if (anelAlto) {
      const fx = Math.sin(anelAlto.giro);
      const fz = Math.cos(anelAlto.giro);
      const idxGelo = ordem.indexOf('gelo');
      for (let k = Math.max(0, idxGelo); k < ordem.length; k += 1) {
        const esp = ordem[k];
        const j = k - Math.max(0, idxGelo);
        const distAntes = 8 + j * 3.2;
        const rx = anelAlto.x - fx * distAntes;
        const rz = anelAlto.z - fz * distAntes;
        const ry = Math.max(pisoSeguro(rx, rz), anelAlto.y);
        retidos[esp] = { x: rx, y: ry, z: rz, giro: anelAlto.giro, pose: 'planando' };
      }
    }
  }

  if (p3.licao === 3 && dados.luaDormindo && !dados.luaAcordou) {
    const topo = topoPalmeiraCochilo();
    const atualLua = bando?.filhotes?.lua;
    if (atualLua) {
      retidos.lua = moverParaPonto(atualLua, topo, 20, dt, 'sentado');
    } else {
      retidos.lua = { ...topo, pose: 'sentado' };
    }
  }

  if (dados.pousandoNoCirculo) {
    const raio = raioEfetivoCirculo(nivel, p3.cresceu);
    const destinos = posicoesNoCirculo(circulo, ordem, raio);
    const pousadosSet = new Set(dados.pousados ?? []);
    const liberados = Math.min(ordem.length, Math.floor(dados.tempoPouso ?? 0) + 1);
    const dxMar = circulo.x - ILHA_MISTERIOSA.x;
    const dzMar = circulo.z - ILHA_MISTERIOSA.z;
    const nMar = Math.hypot(dxMar, dzMar) || 1;
    const ux = dxMar / nMar;
    const uz = dzMar / nMar;
    const yC = chao(circulo.x, circulo.z);

    ordem.forEach((esp, idx) => {
      if (esp === 'lua' && p3.licao === 3 && dados.luaDormindo && !dados.luaAcordou) return;
      if (pousadosSet.has(esp)) {
        retidos[esp] = { ...destinos[esp], pose: 'sentado' };
        return;
      }
      if (idx >= liberados) {
        const slotEspera = idx - liberados + 1;
        const distMar = raio + 2 + slotEspera * 2.8;
        const ex = circulo.x + ux * distMar;
        const ez = circulo.z + uz * distMar;
        const ey = Math.max(pisoSeguro(ex, ez), yC + 3.0 + slotEspera * 1.1);
        const giro = Math.atan2(circulo.x - ex, circulo.z - ez);
        const atual = bando?.filhotes?.[esp];
        retidos[esp] = atual
          ? moverParaPonto(atual, { x: ex, y: ey, z: ez, giro }, 18, dt, 'planando')
          : { x: ex, y: ey, z: ez, giro, pose: 'planando' };
      }
    });
  }

  return retidos;
}

function falaInicialDaLicao(licao, il) {
  if (licao === 1) return { texto: 'Eu primeiro! Eu primeiro!', falante: falanteFilhote(il, 'brasa') };
  if (licao === 2) return { texto: 'Subir e descer? Igual nuvem!', falante: falanteFilhote(il, 'nuvem') };
  return { texto: 'Vamos dar a volta na ilha inteira!', falante: falanteFilhote(il, 'folha') };
}

// ---------------------------------------------------------------------------------------------------
// O grande voo (3.7)
// ---------------------------------------------------------------------------------------------------

/** O limite (m/s) dela no ar enquanto lidera o bando, ou `null` fora do grande voo (F5). */
export function velocidadeMaximaParte3(estado) {
  const il = estado?.ilhaNova;
  return parte2Completa(il) && obterParte3(il).etapa === 'grande-voo' ? VELOCIDADE_DO_BANDO : null;
}

/** Ela já está no Santuário? No chão, ou voando até 60 m acima dele. */
export function chegouAoSantuario(p) {
  if (!p || Math.hypot(p.x - SANTUARIO.x, p.z - SANTUARIO.z) > SANTUARIO.raio) return false;
  return p.modo === 'chao' || (p.y ?? 0) - chao(p.x, p.z) <= ALTURA_DA_CHEGADA;
}

/** O bando já formado em V em volta dela: usado ao recarregar no meio do grande voo. */
export function bandoNoV(estado) {
  const ordem = ordemDaFila(estado?.ilhaNova);
  const p = estado?.posicao ?? { x: 0, y: 0, z: 0 };
  const giro = giroDaDirecao(p.direcao ?? 0);
  const inicio = {};
  ordem.forEach((esp, i) => {
    const v = posicaoNoV({ x: p.x, y: p.y ?? 0, z: p.z }, giro, i);
    inicio[esp] = { x: v.x, y: Math.max(pisoSeguro(v.x, v.z), v.y), z: v.z, giro, pose: 'voando' };
  });
  return criarBando(ordem, inicio);
}

/** Quantos dos filhotes estão juntos dela (a até 25 m do lugar deles no V). */
export function contarJuntos(bando, lider) {
  const ordem = bando?.ordem ?? [];
  if (!lider) return 0;
  const giro = giroDaDirecao(lider.direcao ?? 0);
  return ordem.filter((esp, i) => {
    const f = bando.filhotes?.[esp];
    if (!f) return false;
    const v = posicaoNoV({ x: lider.x, y: lider.y ?? 0, z: lider.z }, giro, i);
    return Math.hypot(f.x - v.x, f.y - v.y, f.z - v.z) <= DISTANCIA_JUNTO;
  }).length;
}

function comecarChegada(estado) {
  const il = estado.ilhaNova;
  const p3 = obterParte3(il);
  return {
    estado: {
      ...estado,
      bandoParte3: estado.bandoParte3 ?? bandoNoV(estado),
      ilhaNova: { ...il, parte3: { ...p3, etapa: 'chegada', dados: { chegadaDisparada: true } } },
    },
    eventos: [
      { tipo: 'descartarFala', chave: 'p3-devagar' },
      { tipo: 'cenaIlha', cena: 'p3-chegada' },
      { tipo: 'salvar' },
    ],
  };
}

function passoDoGrandeVoo(estado, entrada, dt) {
  const il = estado.ilhaNova;
  const p3 = obterParte3(il);
  const p = estado.posicao;
  const dtLimpo = Math.max(0, Math.min(0.1, Number.isFinite(dt) ? dt : 0));
  if (chegouAoSantuario(p)) return comecarChegada(estado);

  const bando = passoDoBando(estado.bandoParte3 ?? bandoNoV(estado), p, dtLimpo, {
    modo: 'v',
    chao: alturaDoTerreno,
  });
  const dados = { ...(p3.dados ?? {}) };
  const tempo = (dados.tempoVoo ?? 0) + dtLimpo;
  dados.tempoVoo = tempo;
  const eventos = [];
  const apertouR = Boolean(entrada?.rajada) && p.modo === 'voo' && Boolean(estado.poderes?.includes?.('rajada'));
  if (apertouR && !dados.rAntes && tempo - (dados.ultimaFalaFilhote ?? -999) >= COOLDOWN_FALA_FILHOTE) {
    dados.ultimaFalaFilhote = tempo;
    eventos.push({
      tipo: 'falaIlha',
      texto: 'Devagar, a gente ainda é pequeno! A Rajada é rápida demais para nós.',
      falante: falanteFilhote(il, ordemDaFila(il)[0]),
      chave: 'p3-devagar',
    });
  }
  dados.rAntes = apertouR;
  return {
    estado: { ...estado, bandoParte3: bando, ilhaNova: { ...il, parte3: { ...p3, dados } } },
    eventos,
  };
}

/**
 * Um quadro da cena da chegada: de onde está no V (`inicio`), cada filhote desce até o lugar dele no
 * Santuário, na ordem da fila. Devolve `{ filhotes, recebendo }`: `recebendo` são as espécies cujo pai
 * ou mãe está contente agora (o filhote acabou de pousar).
 */
export function quadroDaChegada(tempo, inicio, ordem = ORDEM_DOS_FILHOTES) {
  const filhotes = {};
  const recebendo = [];
  ordem.forEach((esp, i) => {
    const dest = lugarNoSantuario(esp);
    const yDest = chao(dest.x, dest.z);
    const de = inicio?.[esp] ?? { x: dest.x, y: yDest + 20, z: dest.z };
    const u = (tempo - i * INTERVALO_DA_DESCIDA) / TEMPO_DA_DESCIDA;
    if (u >= 1) {
      const poleiro = POLEIROS_SANTUARIO[esp];
      const desde = (u - 1) * TEMPO_DA_DESCIDA;
      if (desde < 2) recebendo.push(esp);
      filhotes[esp] = {
        x: dest.x,
        y: yDest,
        z: dest.z,
        giro: Math.atan2(poleiro.x - dest.x, poleiro.z - dest.z),
        pose: desde < 2 ? 'feliz' : 'sentado',
      };
      return;
    }
    if (u <= 0) {
      const y = Math.max(de.y, pisoSeguro(de.x, de.z)) + Math.sin(tempo * 2.2 + i) * 0.35;
      filhotes[esp] = { x: de.x, y, z: de.z, giro: Math.atan2(dest.x - de.x, dest.z - de.z), pose: 'voando' };
      return;
    }
    const s = u * u * (3 - 2 * u);
    const x = de.x + (dest.x - de.x) * s;
    const z = de.z + (dest.z - de.z) * s;
    // Desce menos no começo, para passar por cima das árvores antes de chegar no lugar.
    const yLivre = de.y + (yDest - de.y) * (s * s);
    const piso = chao(x, z) + (1 - s) * 3;
    filhotes[esp] = { x, y: Math.max(piso, yLivre), z, giro: Math.atan2(dest.x - de.x, dest.z - de.z), pose: 'voando' };
  });
  return { filhotes, recebendo };
}

/**
 * Onde ela fica na cena da chegada. No chão, não sai do lugar. Voando, plana em 4 s até pairar ao lado do
 * Ninho (o lugar dela na R3), para aparecer na cena e ficar no meio dos dragões quando a cena acaba.
 */
export function lugarDelaNaChegada(posicao, tempo = DURACAO_DA_CHEGADA) {
  const p = posicao;
  if (p.modo !== 'voo') return { x: p.x, y: p.y, z: p.z, direcao: p.direcao ?? 0 };
  const alvo = { x: SANTUARIO.x + 4, y: chao(SANTUARIO.x + 4, SANTUARIO.z + 6) + 7, z: SANTUARIO.z + 6 };
  const u = Math.min(1, Math.max(0, tempo / 4));
  const s = u * u * (3 - 2 * u);
  const x = p.x + (alvo.x - p.x) * s;
  const z = p.z + (alvo.z - p.z) * s;
  return { x, y: Math.max(pisoSeguro(x, z), p.y + (alvo.y - p.y) * s), z, direcao: p.direcao ?? 0 };
}

function fecharChegada(estado) {
  const il = estado.ilhaNova;
  const p3 = obterParte3(il);
  const eventos = [];
  const desc = descobrir(estado, 'voo-em-v', {
    dia: Math.max(1, Math.floor(estado.relogio?.dia ?? 1)),
    quadrado: quadradoDe(estado.posicao.x, estado.posicao.z),
  });
  if (desc.nova) eventos.push({ tipo: 'descoberta', id: 'voo-em-v', entrada: desc.entrada });
  const fica = lugarDelaNaChegada(estado.posicao);
  const proximo = {
    ...desc.estado,
    posicao: estado.posicao.modo === 'voo'
      ? { ...desc.estado.posicao, ...fica, velocidade: 0, vy: 0 }
      : desc.estado.posicao,
    bandoParte3: null,
    ilhaNova: { ...desc.estado.ilhaNova, parte3: { ...p3, etapa: 'esperar-noite', dados: {} } },
  };
  if (!ehNoiteDaFesta(estado.relogio?.hora ?? 12)) {
    // De dia o dragão-lua adulto não está no Santuário: só vem de noite.
    eventos.push({ tipo: 'falaIlha', texto: 'O papai lua chega de noite. Eu espero!', falante: falanteFilhote(il, 'lua') });
    eventos.push({ tipo: 'balaoFestaNoite' });
  }
  eventos.push({ tipo: 'salvar' });
  return { estado: proximo, eventos };
}

// ---------------------------------------------------------------------------------------------------
// A Festa dos Filhotes (3.8)
// ---------------------------------------------------------------------------------------------------

/** A festa começa sozinha, de noite, com ela a até 50 m do meio do Santuário. */
export const RAIO_DA_FESTA = 50;
export const FALA_DA_FESTA = 'Olha o meu primeiro poder!';
export const BALAO_DA_FESTA = Object.freeze({
  texto: 'Que voo lindo! Hoje tem Festa dos Filhotes, mas festa é quando escurecer.',
  dormir: 'Dormir até a noite',
  agoraNao: 'Agora não',
});

/** `momentoDaFesta` com a vez de cada um na ordem em que chocaram (a fila dela, e não a ordem fixa). */
export function momentoDaFestaNaFila(tempo, ordem = ORDEM_DOS_FILHOTES) {
  const m = momentoDaFesta(tempo);
  return m.especie ? { ...m, especie: ordem[ORDEM_DOS_FILHOTES.indexOf(m.especie)] } : m;
}

/** Verdadeiro quando o balão do dragão-brasa pode abrir: é dia, ela espera a festa e está por perto. */
export function podeAbrirBalaoDaFesta(estado) {
  const il = estado?.ilhaNova;
  const p = estado?.posicao;
  return estado?.etapa === 'jogando' && parte2Completa(il) && obterParte3(il).etapa === 'esperar-noite'
    && !ehNoiteDaFesta(estado.relogio?.hora ?? 12)
    && Boolean(p) && Math.hypot(p.x - SANTUARIO.x, p.z - SANTUARIO.z) <= RAIO_DA_FESTA;
}

function horaDaFesta(estado) {
  const p = estado.posicao;
  return ehNoiteDaFesta(estado.relogio?.hora ?? 12)
    && Math.hypot(p.x - SANTUARIO.x, p.z - SANTUARIO.z) <= RAIO_DA_FESTA
    && (p.modo === 'chao' || (p.y ?? 0) - chao(p.x, p.z) <= ALTURA_DA_CHEGADA);
}

/** Começa a festa: ela pousa ao lado do Ninho, e os 14 dragões ficam em volta. */
export function iniciarFestaParte3(estado) {
  const il = estado.ilhaNova;
  const z = SANTUARIO.z + 3;
  return {
    estado: {
      ...estado,
      tempoFestaParte3: 0,
      posicao: {
        ...estado.posicao, x: SANTUARIO.x, y: chao(SANTUARIO.x, z), z, modo: 'chao', velocidade: 0, vy: 0,
      },
      ilhaNova: { ...il, parte3: { ...obterParte3(il), etapa: 'festa', dados: {} } },
    },
    eventos: [{ tipo: 'festaParte3' }, { tipo: 'som', som: 'vitoria' }, { tipo: 'salvar' }],
  };
}

/** Um quadro da festa. Devolve também se ela acabou (aos 42 s). */
export function passoDaFestaParte3(estado, dt = 0) {
  const tempo = (estado.tempoFestaParte3 ?? 0) + Math.max(0, Number.isFinite(dt) ? dt : 0);
  return { estado: { ...estado, tempoFestaParte3: tempo }, acabou: tempo >= DURACAO_DA_FESTA };
}

/** Fim da festa (ou Esc): a entrada do caderno, a etapa `fim` e o cartão final. */
export function concluirFestaParte3(estado) {
  const il = estado?.ilhaNova;
  if (obterParte3(il).etapa !== 'festa') return { estado, eventos: [] };
  const eventos = [];
  const desc = descobrir(estado, 'festa-dos-filhotes', {
    dia: Math.max(1, Math.floor(estado.relogio?.dia ?? 1)),
    quadrado: quadradoDe(SANTUARIO.x, SANTUARIO.z),
  });
  if (desc.nova) eventos.push({ tipo: 'descoberta', id: 'festa-dos-filhotes', entrada: desc.entrada });
  const { tempoFestaParte3: _tempo, ...resto } = desc.estado;
  eventos.push({ tipo: 'cartaoFinalParte3' }, { tipo: 'salvar' });
  const alemAtual = resto.alem ?? criarEstadoAlem();
  const alemProximo = alemAtual.aberta
    ? alemAtual
    : { ...alemAtual, diaAbre: diaAbreAposFesta(resto.relogio) };
  return {
    estado: {
      ...resto,
      ilhaNova: { ...resto.ilhaNova, parte3: { ...obterParte3(resto.ilhaNova), etapa: 'fim', dados: {} } },
      alem: alemProximo,
    },
    eventos,
  };
}

// ---------------------------------------------------------------------------------------------------
// Depois do fim: os filhotes moram no Santuário e visitam a ilha (3.9, Q5 e Q8)
// ---------------------------------------------------------------------------------------------------

/** A hora (de, até) em que cada filhote visita o canto dele na Ilha Misteriosa (Q8). */
export const HORARIO_DA_VISITA = Object.freeze({
  brasa: Object.freeze([7, 9]),
  nuvem: Object.freeze([9, 11]),
  folha: Object.freeze([11, 13]),
  agua: Object.freeze([13, 15]),
  cristal: Object.freeze([15, 17]),
  gelo: Object.freeze([17, 19]),
  lua: Object.freeze([19, 21]),
});

export function estaVisitando(especie, hora) {
  const [de, ate] = HORARIO_DA_VISITA[especie] ?? [0, 0];
  return hora >= de && hora < ate;
}

const ladoDe = (P, graus, dist) => ({
  x: P.x + Math.cos((graus * Math.PI) / 180) * dist,
  z: P.z + Math.sin((graus * Math.PI) / 180) * dist,
});

/** O canto de cada um na ilha: os mesmos lugares de quando moravam lá. */
export function lugarDaVisita(especie, il = null) {
  let p;
  if (especie === 'agua') return { x: PISCINA.x, y: -0.15, z: PISCINA.z };
  if (especie === 'cristal') p = ladoDe(TUBO, LADOS.tubo, 2.2);
  else if (especie === 'gelo') p = ladoDe(CASINHA, LADOS.sombra, 3.2);
  // Do lado da areia seca do ninho das tartarugas: do lado do mar, ele ficava sentado na beira da água.
  else if (especie === 'lua') p = ladoDe(NINHO_TARTARUGA, NINHO_TARTARUGA.rumoDoMar + 135, 2.6);
  else p = posicaoHomeFilhote(especie, il);
  return { x: p.x, y: chao(p.x, p.z), z: p.z };
}

/**
 * Onde o filhote está de `esperar-noite` em diante: no Santuário, ou no canto dele na hora da visita. Na Parte 4,
 * quem está fazendo a casa espera na obra, e quem já cresceu mora nela (`casa: true`).
 */
export function lugarDoFilhote(estado, especie) {
  const il = estado?.ilhaNova;
  const naIlha = obterParte3(il).etapa === 'fim' && estaVisitando(especie, estado?.relogio?.hora ?? 12);
  const daCasa = casas()?.lugarDoDono?.(estado, especie, { naIlha });
  if (daCasa) return daCasa;
  if (naIlha) {
    return { ...lugarDaVisita(especie, il), visita: true };
  }
  const L = lugarNoSantuario(especie);
  return { x: L.x, y: chao(L.x, L.z), z: L.z, visita: false };
}

/** De mais longe que isto da câmera (m), o filhote troca de lugar sem voo: ninguém vê. */
export const DISTANCIA_DA_VIAGEM = 150;
const VELOCIDADE_DA_VIAGEM = 22;

/**
 * Um filhote mudando de lugar sozinho (a ida e a volta da visita, e o fim de um passeio). Perto da câmera
 * ele voa: sai voando e some longe, ou chega voando de longe. Fora da vista, aparece direto no lugar.
 * `atual`: `{ x, y, z, giro, noAr }`; devolve o mesmo formato.
 */
export function passoDaViagem(atual, alvo, dt, camera) {
  const giroAlvo = alvo.giro ?? 0;
  const noLugar = { x: alvo.x, y: alvo.y, z: alvo.z, giro: giroAlvo, noAr: false };
  if (!atual) return noLugar;
  const dx = alvo.x - atual.x;
  const dz = alvo.z - atual.z;
  const d = Math.hypot(dx, dz);
  if (d <= 0.6 && Math.abs(atual.y - alvo.y) <= 0.6) return noLugar;
  const longe = p => !camera || Math.hypot(p.x - camera.x, p.y - camera.y, p.z - camera.z) > DISTANCIA_DA_VIAGEM;
  if (longe(atual)) {
    if (longe(alvo)) return noLugar;
    // Ela está onde ele vai chegar: ele entra voando a 120 m dali, do lado de onde vem.
    if (d > 140) {
      const x = alvo.x - (dx / d) * 120;
      const z = alvo.z - (dz / d) * 120;
      return { x, y: Math.max(chao(x, z) + 12, alvo.y + 18), z, giro: Math.atan2(dx, dz), noAr: true };
    }
  }
  const passo = VELOCIDADE_DA_VIAGEM * Math.max(0, Math.min(0.1, dt));
  const u = d > 0 ? Math.min(1, passo / d) : 1;
  const x = atual.x + dx * u;
  const z = atual.z + dz * u;
  const resta = d * (1 - u);
  // Voa uns 14 m acima do chão e desce nos últimos 40 m.
  const alto = resta > 40 ? Math.max(alvo.y, chao(x, z)) + 14 : alvo.y + (resta / 40) * 14;
  const subida = Math.max(-12 * dt, Math.min(12 * dt, alto - atual.y));
  const piso = resta > 3 ? Math.max(chao(x, z) + 0.6, atual.y + subida) : atual.y + (alvo.y - atual.y) * Math.min(1, dt * 5);
  return { x, y: piso, z, giro: d > 0.5 ? Math.atan2(dx, dz) : giroAlvo, noAr: true };
}

/** De noite todos dormem, menos o da lua; de dia é o da lua que cochila. Na visita, ninguém dorme. */
export function estaDormindo(estado, especie) {
  if (obterParte3(estado?.ilhaNova).etapa !== 'fim') return false;
  const hora = estado?.relogio?.hora ?? 12;
  if (estaVisitando(especie, hora) || casas()?.naObra?.(estado, especie)) return false;
  return ehNoiteDaFesta(hora) ? especie !== 'lua' : especie === 'lua';
}

/**
 * O filhote mais perto dela para o E (a até 5,5 m, e no máximo 4 m acima ou abaixo), ou `null`.
 * `jogo.js` compara a distância com a do amigo adulto: vale o mais perto (Q5).
 */
export function filhotePertoParaFalar(estado, contexto = {}) {
  const il = estado?.ilhaNova;
  const p = estado?.posicao;
  if (!p || !parte2Completa(il) || !['esperar-noite', 'fim'].includes(obterParte3(il).etapa)) return null;
  let perto = null;
  const noPasseio = obterParte3(il).passeio?.especie;
  for (const esp of ORDEM_DOS_FILHOTES) {
    if (!il.filhotes?.[esp] || esp === noPasseio || casas()?.corpoDoDono?.(estado, esp)) continue;
    const f = contexto.posFilhotes?.[esp] ?? lugarDoFilhote(estado, esp);
    if (f.noAr) continue;
    const dist = Math.hypot(p.x - f.x, p.z - f.z);
    if (dist <= 5.5 && Math.abs((p.y ?? 0) - f.y) <= 4 && (!perto || dist < perto.dist)) {
      perto = { especie: esp, dist, acao: acaoDoFilhote(estado, esp) };
    }
  }
  return perto;
}

function acaoDoFilhote(estado, especie) {
  return casas()?.acaoDoDono?.(estado, especie) ?? {
    tipo: 'ilha',
    acao: 'brincar-filhote',
    especie,
    rotulo: `E: brincar com ${estado.ilhaNova.filhotes[especie].nome}`,
  };
}

/** Os dados do cartão final (F8). */
export function dadosDoCartaoFinal(estado, jogadora = 'você') {
  const il = estado?.ilhaNova ?? {};
  const daAba = Object.values(ENTRADA_POR_ID).filter(e => e.aba === 'misteriosa');
  return {
    frase: `${estado?.dragao?.nome || 'Faísca'} e ${jogadora} trouxeram a vida para a ilha nova, e os 7 filhotes aprenderam a voar!`,
    filhotes: ordemDaFila(il).map(especie => ({
      especie,
      nome: il.filhotes?.[especie]?.nome ?? especie,
      dia: il.filhotes?.[especie]?.dia ?? null,
    })),
    diasNaIlha: Math.max(1, Math.floor(estado?.relogio?.dia ?? 1) - Math.floor(il.dia ?? estado?.relogio?.dia ?? 1)),
    noCaderno: `${daAba.filter(e => estado?.caderno?.[e.id]).length} de ${daAba.length}`,
  };
}

// ---------------------------------------------------------------------------------------------------
// Pedidos e passeios (3.10, Q6 e Q7)
// ---------------------------------------------------------------------------------------------------

/** O filhote conta como “junto” na chegada do passeio a até esta distância dela (m). */
export const DISTANCIA_JUNTO_NO_PASSEIO = 45;
/** Com esta semente, a lista começa como na R3: o pinguim e depois o ipê-amarelo. */
const SEMENTE_DOS_PEDIDOS = 16198;
/** Com 25 pedidos e 7 filhotes, andar de 7 em 7 faz cada um passar pela lista toda. */
const PASSO_DA_LISTA = ORDEM_DOS_FILHOTES.length;

/** Como se fala o nome de cada entrada da lista: o artigo e o nome no meio da frase. */
const NOME_NA_FRASE = Object.freeze({
  'casa-da-coruja': 'a Casa da Coruja',
  'campo-de-pouso': 'o Campo de Pouso',
  'circulo-de-cogumelos': 'o Círculo de Cogumelos',
  'arvore-oca': 'a Árvore Oca',
  cratera: 'a Cratera de Lava',
  'circulo-dos-braseiros': 'o Círculo dos Braseiros',
  geleira: 'a Geleira',
  'lago-congelado': 'o Lago Congelado',
  recife: 'o Recife de Coral',
  ilhota: 'a Ilhota da Lagoa',
  'cristais-cantantes': 'os Cristais Cantantes',
  'maria-farinha': 'a maria-farinha',
  salamandra: 'a salamandra',
  'besouro-bombardeiro': 'o besouro-bombardeiro',
  pinguim: 'o pinguim',
  'raposa-do-artico': 'a raposa-do-ártico',
  foca: 'a foca',
  'tartaruga-marinha': 'a tartaruga-marinha',
  coral: 'o coral',
  'tatu-bola': 'o tatu-bola',
  'ipe-amarelo': 'o ipê-amarelo',
  jequitiba: 'o jequitibá',
  barriguda: 'a barriguda',
  orquidea: 'a orquídea',
  bromelia: 'a bromélia',
  // Os 15 pedidos do Além da Névoa (Fase 5, seção 3.8).
  'o-acampamento': 'o Acampamento',
  'a-passagem': 'a Passagem',
  'ilha-das-pegadas': 'a Ilha das Pegadas',
  'farol-das-pegadas': 'o Farol das Pegadas',
  pescocudo: 'o pescoçudo',
  'tres-dedos': 'o três-dedos',
  'cacador-pequeno': 'o caçador pequeno',
  'jardim-gigante': 'o Jardim Gigante',
  'farol-do-jardim': 'o Farol do Jardim',
  'flor-gigante': 'a flor gigante',
  abelha: 'a abelha',
  'fruto-gigante': 'o fruto gigante',
  'anel-de-coral': 'a Ilha do Buraco Azul',
  'farol-do-buraco-azul': 'o Farol do Buraco Azul',
  'ilha-escondida': 'a ilha escondida',
  // As 7 casas (Parte 4, 4K): só entram na roda depois do `casas.etapa === 'fim'`.
  'casa-do-brasa': 'a casa do vulcão',
  'casa-do-gelo': 'a casa de blocos',
  'casa-da-folha': 'a casa do jardim',
  'casa-da-agua': 'a casa da praia',
  'casa-da-nuvem': 'a casa no céu',
  'casa-do-cristal': 'a gruta iluminada',
  'casa-da-lua': 'o observatório',
});
/** As 7 casas (Parte 4, 4K): só entram depois do cartão “As sete casas”. */
export const PEDIDOS_DAS_CASAS = Object.freeze([
  'casa-do-brasa', 'casa-do-gelo', 'casa-da-folha', 'casa-da-agua', 'casa-da-nuvem', 'casa-do-cristal', 'casa-da-lua',
]);
const CASA_DO_PEDIDO = Object.freeze({
  'casa-do-brasa': 'brasa', 'casa-do-gelo': 'gelo', 'casa-da-folha': 'folha', 'casa-da-agua': 'agua',
  'casa-da-nuvem': 'nuvem', 'casa-do-cristal': 'cristal', 'casa-da-lua': 'lua',
});
export const PONTOS_PEDIDOS_CASAS = Object.freeze({
  'casa-do-brasa': Object.freeze({ x: 161.5, y: 10.7, z: -324.5 }),
  'casa-do-gelo': Object.freeze({ x: 312.5, y: 26.8, z: -288.5 }),
  'casa-da-folha': Object.freeze({ x: -393, y: 38.2, z: 87 }),
  'casa-da-agua': Object.freeze({ x: 349, y: 9.75, z: 169 }),
  'casa-da-nuvem': Object.freeze({ x: -45, y: 163.3, z: -165 }),
  'casa-do-cristal': Object.freeze({ x: -319, y: 26.5, z: -381 }),
  'casa-da-lua': Object.freeze({ x: -97, y: 12.9, z: 217 }),
});
/** Os 15 pedidos novos do lado de lá (só entram na roda depois do `alem.etapa === 'fim'`). */
export const PEDIDOS_DO_ALEM = Object.freeze([
  'o-acampamento', 'a-passagem', 'ilha-das-pegadas', 'farol-das-pegadas', 'pescocudo',
  'tres-dedos', 'cacador-pequeno', 'jardim-gigante', 'farol-do-jardim', 'flor-gigante',
  'abelha', 'fruto-gigante', 'anel-de-coral', 'farol-do-buraco-azul', 'ilha-escondida',
]);
const SET_PEDIDOS_DO_ALEM = new Set(PEDIDOS_DO_ALEM);
export const ehPedidoDoAlem = id => SET_PEDIDOS_DO_ALEM.has(id);

/** Pedidos do lado de lá cuja entrada é “história” (sem ponto no caderno): onde o filhote quer ir. Conferido por teste. */
export const PONTOS_PEDIDOS_ALEM = Object.freeze({
  'o-acampamento': Object.freeze({ x: 1094, y: 3.5, z: 20 }),
  'a-passagem': Object.freeze({ x: 915, y: 27, z: 0 }),
  'ilha-das-pegadas': Object.freeze({ x: 1235, y: 7.4, z: 20 }),
  'farol-das-pegadas': Object.freeze({ x: 1235, y: 7.4, z: 20 }),
  pescocudo: Object.freeze({ x: 1330, y: 6.6, z: 42 }),
  'tres-dedos': Object.freeze({ x: 1218, y: 6.6, z: 92 }),
  'cacador-pequeno': Object.freeze({ x: 1218, y: 6.6, z: -58 }),
  'jardim-gigante': Object.freeze({ x: 1695, y: 6.2, z: -395 }),
  'farol-do-jardim': Object.freeze({ x: 1695, y: 6.2, z: -395 }),
  'flor-gigante': Object.freeze({ x: 1670, y: 6.2, z: -395 }),
  abelha: Object.freeze({ x: 1670, y: 8.5, z: -395 }),
  // Os 5 frutos de `FRUTOS_JARDIM` (jardim-gigante.js): o ponto antigo, (1742, −445), ficava a 38 m do mais perto.
  'fruto-gigante': Object.freeze([
    Object.freeze({ x: 1638, y: 6.4, z: -424 }), Object.freeze({ x: 1682, y: 6.4, z: -326 }),
    Object.freeze({ x: 1744, y: 6.4, z: -392 }), Object.freeze({ x: 1712, y: 6.4, z: -468 }),
    Object.freeze({ x: 1613, y: 6.4, z: -390 }),
  ]),
  'anel-de-coral': Object.freeze({ x: 1700, y: 3.6, z: 430 }),
  'farol-do-buraco-azul': Object.freeze({ x: 1700, y: 3.6, z: 430 }),
  'ilha-escondida': Object.freeze({ x: 2024, y: 3.0, z: 20 }),
});

const PRONOME = Object.freeze({ a: 'Ela', o: 'Ele', os: 'Eles', as: 'Elas' });
/** [em, até]: “no Monte Brasa”, “até o Monte Brasa”. */
const NOME_DA_ILHA = Object.freeze({
  ninho: ['na Ilha do Ninho', 'a Ilha do Ninho'],
  floresta: ['na Floresta dos Cogumelos', 'a Floresta dos Cogumelos'],
  vulcao: ['no Monte Brasa', 'o Monte Brasa'],
  gelo: ['nos Picos Gelados', 'os Picos Gelados'],
  lagoa: ['na Lagoa de Cristal', 'a Lagoa de Cristal'],
  canion: ['no Cânion Cantante', 'o Cânion Cantante'],
  ceu: ['nas Ilhas do Céu', 'as Ilhas do Céu'],
  alem: ['Além da Névoa', 'Além da Névoa'],
  'casas-vulcao': ['no Monte Brasa', 'o Monte Brasa'],
  'casas-gelo': ['nos Picos Gelados', 'os Picos Gelados'],
  'casas-floresta': ['na Floresta dos Cogumelos', 'a Floresta dos Cogumelos'],
  'casas-lagoa': ['na Lagoa de Cristal', 'a Lagoa de Cristal'],
  'casas-ceu': ['nas Ilhas do Céu', 'as Ilhas do Céu'],
  'casas-canion': ['no Cânion Cantante', 'o Cânion Cantante'],
  'casas-ninho': ['na Ilha do Ninho', 'a Ilha do Ninho'],
});

/** “o pinguim”, “a Geleira”: o nome da entrada com o artigo. */
export function comArtigo(entradaId) {
  return NOME_NA_FRASE[entradaId] ?? ENTRADA_POR_ID[entradaId]?.nome ?? '';
}

const nomeDoFilhote = (il, especie) => il?.filhotes?.[especie]?.nome ?? especie;
const diaDe = estado => Math.max(1, Math.floor(estado?.relogio?.dia ?? 1));

/** Só entra na lista o que tem lugar fixo e não pede hora, poder nem o Relógio (Q7). */
export function serveDePedido(entrada) {
  return ['bichos', 'plantas', 'lugares'].includes(entrada?.aba)
    && ['lugar', 'ponto', 'pontos'].includes(entrada.onde?.tipo)
    && (!entrada.requisito || entrada.requisito.tipo === 'pouso')
    && entrada.id !== 'o-ninho';
}

let listaPronta = null;
/** Os ids dos 25 pedidos, sempre na mesma ordem embaralhada. */
export function listaDePedidos() {
  if (!listaPronta) {
    const ids = ENTRADAS.filter(serveDePedido).map(e => e.id).sort();
    const sorteio = criarSorteio(SEMENTE_DOS_PEDIDOS);
    for (let i = ids.length - 1; i > 0; i -= 1) {
      const j = Math.floor(sorteio() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    listaPronta = Object.freeze(ids);
  }
  return listaPronta;
}

let listaAlemPronta = null;
/** Os ids dos 15 pedidos novos do lado de lá, sempre na mesma ordem embaralhada. */
export function listaDePedidosDoAlem() {
  if (!listaAlemPronta) {
    const ids = [...PEDIDOS_DO_ALEM];
    const sorteio = criarSorteio(SEMENTE_DOS_PEDIDOS + 501);
    for (let i = ids.length - 1; i > 0; i -= 1) {
      const j = Math.floor(sorteio() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    listaAlemPronta = Object.freeze(ids);
  }
  return listaAlemPronta;
}

let listaCasasPronta = null;
/** Os ids dos 7 pedidos das casas, sempre na mesma ordem embaralhada. */
export function listaDePedidosDasCasas() {
  if (!listaCasasPronta) {
    const ids = [...PEDIDOS_DAS_CASAS];
    const sorteio = criarSorteio(SEMENTE_DOS_PEDIDOS + 701);
    for (let i = ids.length - 1; i > 0; i -= 1) {
      const j = Math.floor(sorteio() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    listaCasasPronta = Object.freeze(ids);
  }
  return listaCasasPronta;
}

/** O dia em que a festa acabou (o dia 0 dos pedidos). */
function diaDoFim(estado) {
  return Math.floor(estado?.caderno?.['festa-dos-filhotes']?.dia ?? obterParte3(estado?.ilhaNova).diaAbre ?? 1);
}

/** O pedido de um dia do jogo: `{ especie, entrada }`. O mesmo dia dá sempre o mesmo pedido. */
export function pedidoDoDia(estado, dia = diaDe(estado)) {
  const il = estado?.ilhaNova;
  if (!parte2Completa(il) || obterParte3(il).etapa !== 'fim') return null;
  const diaInt = Math.floor(dia);
  const n = Math.max(0, diaInt - diaDoFim(estado));
  const ordem = ordemDaFila(il);
  // Parte 4 (4K): depois do cartão “As sete casas”, dia 2 (mod 3) sorteia das 7 casas (40 → 47 pedidos).
  const usarCasas = estado?.casas?.etapa === 'fim' && diaInt % 3 === 2;
  if (usarCasas) {
    const especie = ordem[n % ordem.length];
    const listaCasas = listaDePedidosDasCasas();
    const inicio = Math.floor(n / 3);
    for (let k = 0; k < listaCasas.length; k += 1) {
      const entrada = listaCasas[(inicio + k) % listaCasas.length];
      if (CASA_DO_PEDIDO[entrada] !== especie && estado.caderno?.[entrada]) return { especie, entrada };
    }
  }
  // Seção 3.8: depois do fim do Além da Névoa, dia ímpar sorteia dos 15 novos; dia par, dos 25 antigos.
  const usarAlem = estado?.alem?.etapa === 'fim' && diaInt % 2 === 1;
  if (usarAlem) {
    const listaAlem = listaDePedidosDoAlem();
    for (let k = 0; k < listaAlem.length; k += 1) {
      const entrada = listaAlem[(n + k) % listaAlem.length];
      if (estado.caderno?.[entrada]) return { especie: ordem[n % ordem.length], entrada };
    }
  }
  const lista = listaDePedidos();
  for (let k = 0; k < lista.length; k += 1) {
    const entrada = lista[(n + k) % lista.length];
    if (estado.caderno?.[entrada]) return { especie: ordem[n % ordem.length], entrada };
  }
  return null;
}

/** O pedido de hoje, se ela ainda não fez. */
export function pedidoPendente(estado) {
  return obterParte3(estado?.ilhaNova).pedidoFeito === diaDe(estado) ? null : pedidoDoDia(estado);
}

/** O que este filhote pede agora: o pedido do dia, se a vez é dele, ou o próximo da lista dele. */
export function pedidoDoFilhote(estado, especie) {
  const il = estado?.ilhaNova;
  const p3 = obterParte3(il);
  if (p3.etapa !== 'fim') return null;
  const hoje = pedidoPendente(estado);
  if (hoje?.especie === especie) return { ...hoje, doDia: true };
  // Na visita à ilha, só quem tem o pedido do dia chama para passear; os outros só brincam.
  if (lugarDoFilhote(estado, especie).visita) return null;
  const lista = listaDePedidos();
  const vez = ordemDaFila(il).indexOf(especie);
  const vistos = new Set((p3.carimbos?.[especie] ?? []).map(c => c.entrada));
  const dele = lista.map((_, j) => lista[(vez + PASSO_DA_LISTA * j) % lista.length])
    .filter(id => estado.caderno?.[id]);
  const entrada = dele.find(id => !vistos.has(id)) ?? dele[0];
  return entrada ? { especie, entrada, doDia: false } : null;
}

/** O ponto da entrada mais perto de `pos` (com o `y` de verdade). */
export function pontoDoPasseio(entradaId, pos) {
  const fixoAlem = PONTOS_PEDIDOS_ALEM[entradaId] ?? PONTOS_PEDIDOS_CASAS[entradaId];
  const pts = pontosDaEntrada(ENTRADA_POR_ID[entradaId]);
  const lista = pts.length > 0 ? pts : [fixoAlem ?? []].flat();
  let melhor = null;
  let menor = Infinity;
  for (const pt of lista) {
    const d = Math.hypot(pt.x - (pos?.x ?? 0), pt.y - (pos?.y ?? 0), pt.z - (pos?.z ?? 0));
    if (d < menor) {
      menor = d;
      melhor = { ...pt, dist: d };
    }
  }
  return melhor;
}

/** A fala do balão (Apêndice A.3). Sem o nome na tabela, fica sem artigo e sem pronome. */
export function textoDoPedido(estado, { entrada, doDia }, nivel = estado?.nivel ?? 'aventura') {
  const e = ENTRADA_POR_ID[entrada];
  const nome = comArtigo(entrada);
  if (!doDia) return `Vamos passear? Eu quero ver ${nome}!`;
  const artigo = NOME_NA_FRASE[entrada]?.split(' ')[0];
  const plural = artigo === 'os' || artigo === 'as';
  const verbo = e.aba === 'bichos' ? (plural ? 'moram' : 'mora') : (plural ? 'ficam' : 'fica');
  const sujeito = artigo ? `${PRONOME[artigo]} ${verbo}` : `${verbo[0].toUpperCase()}${verbo.slice(1)}`;
  const naIlha = NOME_DA_ILHA[e.ilha]?.[0];
  const pt = pontoDoPasseio(entrada, estado?.posicao);
  if (!pt) return `Quero ver ${nome}!`;
  if (nivel === 'passeio' && naIlha) return `Quero ver ${nome}! ${sujeito} ${naIlha}. A seta mostra o caminho!`;
  // Nas Ilhas do Céu, só o quadrado levaria ela para o chão embaixo.
  const noAlto = ['ceu', 'casas-ceu'].includes(e.ilha);
  const onde = `${noAlto ? `${naIlha}, ` : ''}no quadrado ${quadradoDe(pt.x, pt.z)}`;
  if (nivel === 'desafio') return `Quero ver ${nome}! ${sujeito} ${onde}.`;
  const p = estado.posicao;
  const rumo = rumoPorExtenso(rumoDe((Math.atan2(pt.x - p.x, -(pt.z - p.z)) * 180) / Math.PI));
  return `Quero ver ${nome}! ${sujeito} ${onde}, a ${rumo} daqui.`;
}

/** O que a pista mostra no `fim`: o passeio em curso ou o pedido de hoje. */
function pedidoNaPista(estado, p3) {
  const hoje = pedidoPendente(estado);
  if (p3.passeio && !p3.passeio.chegou) {
    const { especie, entrada } = p3.passeio;
    return { especie, entrada, passeando: true, doDia: hoje?.especie === especie && hoje.entrada === entrada };
  }
  return hoje ? { ...hoje, passeando: false, doDia: true } : null;
}

/** Passeando, a seta vai para o lugar do pedido; antes, para o filhote que pediu. */
function alvoDoPedido(estado, p3) {
  const pedido = pedidoNaPista(estado, p3);
  if (!pedido) return null;
  if (!pedido.passeando) {
    const f = lugarDoFilhote(estado, pedido.especie);
    return { x: f.x, y: f.y + 4, z: f.z, nome: nomeDoFilhote(estado.ilhaNova, pedido.especie) };
  }
  const pt = pontoDoPasseio(pedido.entrada, estado.posicao);
  if (!pt) return null;
  const folhaAqui = folhaDe(estado?.posicao?.x ?? 0);
  const folhaAlvo = folhaDe(pt.x);
  if (folhaAqui !== folhaAlvo) {
    return folhaAqui === 1
      ? { x: 700, y: 27, z: 0, nome: 'A passagem' }
      : { x: 900, y: 27, z: 0, nome: 'A passagem' };
  }
  return { x: pt.x, y: pt.y + 3, z: pt.z, nome: ENTRADA_POR_ID[pedido.entrada].nome };
}

const comParte3 = (estado, mudanca) => ({
  ...estado,
  ilhaNova: { ...estado.ilhaNova, parte3: { ...obterParte3(estado.ilhaNova), ...mudanca } },
});

/** O filhote sai para passear com ela. O amigo adulto que voava junto vai para casa (Q6). */
export function iniciarPasseioParte3(estado, { especie, entrada } = {}, { origem = null } = {}) {
  const il = estado?.ilhaNova;
  if (!parte2Completa(il) || obterParte3(il).etapa !== 'fim' || !il.filhotes?.[especie] || !ENTRADA_POR_ID[entrada]) {
    return { estado, eventos: [] };
  }
  const eventos = [];
  if (estado.companhia) eventos.push({ tipo: 'dispensarCompanhia', amigo: estado.companhia });
  eventos.push({ tipo: 'salvar' });
  return {
    estado: {
      ...comParte3(estado, { passeio: { especie, entrada } }),
      companhia: null,
      passeioParte3: criarCompanhia(especie, estado.posicao, { origem: origem ?? lugarDoFilhote(estado, especie) }),
    },
    eventos,
  };
}

/** O passeio acaba sem despedida: ela dormiu ou chamou um amigo adulto (Q6). */
export function desfazerPasseioParte3(estado) {
  if (!estado?.passeioParte3 && !estado?.ilhaNova?.parte3?.passeio) return estado;
  return { ...comParte3(estado, { passeio: null }), passeioParte3: null };
}

/** “E: até logo”: o filhote se despede e volta voando para o Santuário. */
export function darAteLogoParte3(estado) {
  const passeio = obterParte3(estado?.ilhaNova).passeio;
  if (!passeio) return { estado, eventos: [] };
  return {
    estado: desfazerPasseioParte3(estado),
    eventos: [
      {
        tipo: 'falaIlha',
        texto: casas()?.jaCresceu?.(estado, passeio.especie) ? 'Até logo! Vou voando para a minha casa!' : 'Até logo! Vou contar tudo para o papai!',
        falante: falanteFilhote(estado.ilhaNova, passeio.especie),
        chave: 'p3-passeio',
      },
      { tipo: 'salvar' },
    ],
  };
}

/**
 * “E: até logo” no filhote que passeia com ela: no chão, depois de chegar ao lugar, ou no Santuário. É a
 * última ação da fila (`jogo.js`), para não tirar o E do poder durante a viagem. Na pausa, vale sempre.
 */
export function ateLogoPerto(estado) {
  const passeio = obterParte3(estado?.ilhaNova).passeio;
  const f = estado?.passeioParte3;
  const p = estado?.posicao;
  if (!passeio || !f || p?.modo !== 'chao') return null;
  if (!passeio.chegou && Math.hypot(p.x - SANTUARIO.x, p.z - SANTUARIO.z) > RAIO_DA_FESTA) return null;
  if (Math.hypot(p.x - f.x, p.z - f.z) > 7 || Math.abs(p.y - f.y) > 4) return null;
  return {
    tipo: 'ilha',
    acao: 'ate-logo',
    especie: passeio.especie,
    rotulo: `E: até logo, ${nomeDoFilhote(estado.ilhaNova, passeio.especie)}`,
  };
}

/** Um quadro do passeio: o filhote segue ela, e a chegada dá o carimbo. */
function passoDoPasseio(estado, dt) {
  const p3 = obterParte3(estado.ilhaNova);
  const { passeio } = p3;
  if (!passeio) return { estado: estado.passeioParte3 ? { ...estado, passeioParte3: null } : estado, eventos: [] };
  if (estado.companhia) return { estado: desfazerPasseioParte3(estado), eventos: [{ tipo: 'salvar' }] };
  const p = estado.posicao;
  // Recarregou no meio do passeio: ele recomeça logo atrás dela.
  const antes = estado.passeioParte3?.amigoId === passeio.especie
    ? estado.passeioParte3
    : criarCompanhia(passeio.especie, p);
  const f = passoDaCompanhia(antes, p, dt).companhia;
  const proximo = { ...estado, passeioParte3: f };
  if (passeio.chegou) return { estado: proximo, eventos: [] };

  const pt = pontoDoPasseio(passeio.entrada, p);
  const junto = Math.hypot(f.x - p.x, f.y - p.y, f.z - p.z) <= DISTANCIA_JUNTO_NO_PASSEIO;
  if (!pt || pt.dist > ENTRADA_POR_ID[passeio.entrada].raio || !junto) return { estado: proximo, eventos: [] };

  const { especie, entrada } = passeio;
  const dia = diaDe(estado);
  const hoje = pedidoPendente(estado);
  const doDia = hoje?.especie === especie && hoje.entrada === entrada;
  const carimbos = [...(p3.carimbos?.[especie] ?? []), { entrada, dia }].slice(-MAX_CARIMBOS_POR_FILHOTE);
  return {
    estado: comParte3(proximo, {
      passeio: { especie, entrada, chegou: true },
      carimbos: { ...p3.carimbos, [especie]: carimbos },
      ...(doDia ? { pedidoFeito: dia } : {}),
    }),
    eventos: [
      { tipo: 'brincarFilhote', especie, pos: { x: f.x, y: f.y, z: f.z } },
      {
        tipo: 'falaIlha',
        texto: `Olha ${comArtigo(entrada)}! Que lindo!`,
        falante: falanteFilhote(estado.ilhaNova, especie),
        chave: 'p3-passeio',
      },
      { tipo: 'carimboParte3', especie, entrada, total: carimbos.length },
      { tipo: 'salvar' },
    ],
  };
}

/** Wrapper público para atualizar o passeio do filhote também na folha 2 (N5D). */
export function atualizarPasseioParte3(estado, dt) {
  return passoDoPasseio(estado, dt);
}

/** A página “Passeios” mostra os 4 carimbos mais novos de cada filhote. */
export const CARIMBOS_NA_PAGINA = 4;
const ALEGRIA = Object.freeze({
  brasa: 'uma faisquinha',
  nuvem: 'uma garoa',
  folha: 'umas folhinhas',
  agua: 'umas bolhas',
  cristal: 'um brilho',
  gelo: 'uns floquinhos',
  lua: 'uma luzinha',
});

/** Tudo o que a página “Passeios” do caderno mostra. */
export function dadosDosPasseios(estado) {
  const il = estado?.ilhaNova;
  const carimbos = obterParte3(il).carimbos ?? {};
  let ultimo = null;
  const linhas = ordemDaFila(il).map((especie) => {
    const lista = carimbos[especie] ?? [];
    const ult = lista.at(-1);
    if (ult && (!ultimo || ult.dia > ultimo.dia)) ultimo = { especie, ...ult };
    return { especie, nome: nomeDoFilhote(il, especie), carimbos: lista.slice(-CARIMBOS_NA_PAGINA).reverse() };
  });
  const hoje = pedidoPendente(estado);
  return {
    linhas,
    ultimo: ultimo && {
      ...ultimo,
      titulo: `${nomeDoFilhote(il, ultimo.especie)} viu ${comArtigo(ultimo.entrada)}!`,
      texto: `No dia ${ultimo.dia}, vocês voaram juntos até ${NOME_DA_ILHA[ENTRADA_POR_ID[ultimo.entrada].ilha]?.[1] ?? 'lá'}. `
        + `${nomeDoFilhote(il, ultimo.especie)} soltou ${ALEGRIA[ultimo.especie]} de alegria.`,
    },
    pedido: hoje
      ? `${nomeDoFilhote(il, hoje.especie)} quer ver ${comArtigo(hoje.entrada)}.`
      : 'você já fez! Amanhã tem outro.',
  };
}

/** Atualização por quadro da Parte 3 (abertura, Escola de Voo, grande voo, chegada e festa). */
export function atualizarParte3(estado, entrada = {}, dt = 0, _contexto = {}) {
  const il = estado?.ilhaNova;
  if (!parte2Completa(il) || estado?.etapa !== 'jogando') {
    return { estado, eventos: [] };
  }
  const ab = abrirParte3SeNaHora(estado);
  let proximo = ab.estado;
  const eventos = [...ab.eventos];

  const ilAtual = proximo.ilhaNova;
  const p3 = obterParte3(ilAtual);
  const p = proximo.posicao;
  if (!p) return { estado: proximo, eventos };

  const nivel = proximo.nivel ?? 'aventura';
  const circulo = obterCirculoAtual(proximo, ilAtual, p3);
  const ordem = ordemDaFila(ilAtual);

  if (p3.etapa === 'abertura') {
    if (!p3.dados?.aberturaDisparada && Math.hypot(p.x - circulo.x, p.z - circulo.z) <= 40) {
      proximo = {
        ...proximo,
        ilhaNova: {
          ...ilAtual,
          parte3: {
            ...p3,
            dados: { ...(p3.dados ?? {}), aberturaDisparada: true },
          },
        },
      };
      eventos.push({ tipo: 'cenaIlha', cena: 'p3-abertura' });
    }
    return { estado: proximo, eventos };
  }

  if (p3.etapa === 'grande-voo') {
    const r = passoDoGrandeVoo(proximo, entrada, dt);
    return { estado: r.estado, eventos: [...eventos, ...r.eventos] };
  }

  if (p3.etapa === 'chegada') {
    // Recarregou no meio da chegada: os 7 voltam ao V e a cena começa de novo.
    if (p3.dados?.chegadaDisparada) return { estado: proximo, eventos };
    const r = comecarChegada(proximo);
    return { estado: r.estado, eventos: [...eventos, ...r.eventos] };
  }

  if (p3.etapa === 'esperar-noite') {
    if (!horaDaFesta(proximo)) return { estado: proximo, eventos };
    const r = iniciarFestaParte3(proximo);
    return { estado: r.estado, eventos: [...eventos, ...r.eventos] };
  }

  if (p3.etapa === 'fim') {
    const r = passoDoPasseio(proximo, dt);
    return { estado: r.estado, eventos: [...eventos, ...r.eventos] };
  }

  if (p3.etapa === 'festa') {
    // Na tela, a festa tem o laço dela (como o Festival) e não passa por aqui.
    const r = passoDaFestaParte3(proximo, dt);
    if (!r.acabou) return { estado: r.estado, eventos };
    const f = concluirFestaParte3(r.estado);
    return { estado: f.estado, eventos: [...eventos, ...f.eventos] };
  }

  // Entre as lições, os filhotes voltam voando para a praia (sem pular de onde pousaram).
  if (p3.etapa === 'escola' && !p3.emAula && proximo.bandoParte3) {
    const dtVolta = Math.max(0, Math.min(0.1, Number.isFinite(dt) ? dt : 0));
    const posPraiaVolta = posicoesNaPraiaParte3(circulo, ordem);
    const b = passoDoBando(proximo.bandoParte3, p, dtVolta, {
      modo: 'pousar',
      chao: alturaDoTerreno,
      destinos: posPraiaVolta,
    });
    const chegaram = ordem.every((esp) => {
      const f = b.filhotes?.[esp];
      const d = posPraiaVolta[esp];
      return f && d && f.pose === 'sentado' && Math.hypot(f.x - d.x, f.z - d.z) <= 0.7;
    });
    return { estado: { ...proximo, bandoParte3: chegaram ? null : b }, eventos };
  }

  if (p3.etapa !== 'escola' || !p3.emAula) {
    return { estado: proximo, eventos };
  }

  // Q14: sair para longe da ilha (> 150 m da praia) devolve os filhotes à praia sem punição.
  if (Math.hypot(p.x - ILHA_MISTERIOSA.x, p.z - ILHA_MISTERIOSA.z) > DISTANCIA_ABANDONO_ILHA) {
    proximo = {
      ...proximo,
      bandoParte3: null,
      ilhaNova: {
        ...ilAtual,
        parte3: {
          ...p3,
          emAula: false,
          anel: 0,
          dados: {},
        },
      },
    };
    eventos.push({ tipo: 'descartarFala', chave: 'p3-espera' });
    eventos.push({ tipo: 'salvar' });
    return { estado: proximo, eventos };
  }

  const dtLimpo = Math.max(0, Math.min(0.1, Number.isFinite(dt) ? dt : 0));
  const dados = { ...(p3.dados ?? {}) };
  const tempoAula = (dados.tempoAula ?? 0) + dtLimpo;
  dados.tempoAula = tempoAula;
  if (!Number.isFinite(dados.ultimaFalaFilhote)) dados.ultimaFalaFilhote = 0;
  if (!Number.isFinite(dados.ultimaFalaEspera)) dados.ultimaFalaEspera = -999;

  const posPraia = posicoesNaPraiaParte3(circulo, ordem);
  let bando = proximo.bandoParte3 ?? criarBando(ordem, posPraia);
  const aneis = aneisDaLicao(p3.licao, nivel, alturaDoTerreno, circulo);

  const retidos = construirRetidosEscola(p3, ordem, aneis, bando, circulo, nivel, dtLimpo);

  // Avança o movimento do bando segundo o estado atual da lição.
  if (dados.pousandoNoCirculo) {
    dados.tempoPouso = (dados.tempoPouso ?? 0) + dtLimpo;
    const raio = raioEfetivoCirculo(nivel, p3.cresceu);
    const destinos = posicoesNoCirculo(circulo, ordem, raio);
    bando = passoDoBando(bando, p, dtLimpo, {
      modo: 'pousar',
      chao: alturaDoTerreno,
      retidos,
      destinos,
    });

    const pousados = [...(dados.pousados ?? [])];
    const pousadosSet = new Set(pousados);
    const liberados = Math.min(ordem.length, Math.floor(dados.tempoPouso) + 1);
    ordem.forEach((esp, idx) => {
      if (pousadosSet.has(esp) || idx >= liberados) return;
      if (esp === 'lua' && p3.licao === 3 && dados.luaDormindo && !dados.luaAcordou) return;
      const f = bando.filhotes?.[esp];
      const dest = destinos[esp];
      if (!f || !dest) return;
      const dist = Math.hypot(f.x - dest.x, f.z - dest.z);
      const dy = Math.abs(f.y - dest.y);
      if (dist <= 1.2 && dy <= 1.5 && (f.pose === 'sentado' || dados.tempoPouso >= idx + 1.2)) {
        pousados.push(esp);
        pousadosSet.add(esp);
      }
    });
    dados.pousados = pousados;

    if (pousadosSet.size === ordem.length) {
      if (p3.licao === 1) {
        const dia = Math.max(1, Math.floor(proximo.relogio?.dia ?? 1));
        const quad = quadradoDe(p.x, p.z);
        const rDesc = descobrir(proximo, 'primeiro-voo', { dia, quadrado: quad });
        proximo = rDesc.estado;
        if (rDesc.nova) {
          eventos.push({ tipo: 'descoberta', id: 'primeiro-voo', entrada: rDesc.entrada });
        }
        eventos.push({ tipo: 'falaIlha', texto: 'A gente voou! A gente voou!', falante: FALANTE_FILHOTES });
        eventos.push({ tipo: 'som', som: 'vitoria' });
        eventos.push({ tipo: 'salvar' });
        proximo = {
          ...proximo,
          bandoParte3: bando,
          ilhaNova: {
            ...proximo.ilhaNova,
            parte3: {
              ...p3,
              licao: 2,
              anel: 0,
              emAula: false,
              tentativas: 0,
              dados: {},
            },
          },
        };
        return { estado: proximo, eventos };
      }

      // Fim da lição 3 -> entra no Grande Voo (3C).
      eventos.push({
        tipo: 'falaIlha',
        texto: 'Agora a gente quer mostrar para os nossos pais!',
        falante: FALANTE_FILHOTES,
      });
      eventos.push({ tipo: 'som', som: 'vitoria' });
      eventos.push({ tipo: 'salvar' });
      proximo = {
        ...proximo,
        bandoParte3: bando,
        ilhaNova: {
          ...proximo.ilhaNova,
          parte3: {
            ...p3,
            etapa: 'grande-voo',
            anel: 0,
            emAula: false,
            dados: {},
          },
        },
      };
      return { estado: proximo, eventos };
    }

    dados.modoAnterior = p.modo;
    proximo = {
      ...proximo,
      bandoParte3: bando,
      ilhaNova: { ...ilAtual, parte3: { ...p3, dados } },
    };
    return { estado: proximo, eventos };
  }

  if (dados.pousandoNaIlha) {
    dados.tempoPouso = (dados.tempoPouso ?? 0) + dtLimpo;
    const giroLider = giroDaDirecao(p.direcao ?? 0);
    const destinos = {};
    ordem.forEach((esp, idx) => {
      const ang = giroLider + Math.PI + ((idx - 3) * 0.42);
      const dist = 4.5 + (idx % 2) * 1.4;
      const tx = p.x + Math.sin(ang) * dist;
      const tz = p.z + Math.cos(ang) * dist;
      destinos[esp] = { x: tx, y: chao(tx, tz), z: tz, giro: Math.atan2(p.x - tx, p.z - tz) };
    });
    bando = passoDoBando(bando, p, dtLimpo, {
      modo: 'pousar',
      chao: alturaDoTerreno,
      destinos,
    });
    const todosSentados = ordem.every(esp => bando.filhotes?.[esp]?.pose === 'sentado');
    if (todosSentados || dados.tempoPouso >= 3.5) {
      eventos.push({ tipo: 'som', som: 'vitoria' });
      eventos.push({ tipo: 'salvar' });
      proximo = {
        ...proximo,
        bandoParte3: bando,
        ilhaNova: {
          ...ilAtual,
          parte3: {
            ...p3,
            licao: 3,
            anel: 0,
            emAula: false,
            tentativas: 0,
            dados: {},
          },
        },
      };
      return { estado: proximo, eventos };
    }
    dados.modoAnterior = p.modo;
    proximo = {
      ...proximo,
      bandoParte3: bando,
      ilhaNova: { ...ilAtual, parte3: { ...p3, dados } },
    };
    return { estado: proximo, eventos };
  }

  bando = passoDoBando(bando, p, dtLimpo, {
    modo: 'fila',
    chao: alturaDoTerreno,
    retidos,
  });

  // Verificação de fila esticada (FILA_ESTICADA = 60 m pelo rastro até o 1.º filhote ativo).
  const primeiroAtivo = ordem.find(e => !retidos[e]);
  const ultimoAtivo = [...ordem].reverse().find(e => !retidos[e]);
  const distFila = primeiroAtivo ? distanciaNaFila(bando, primeiroAtivo) : 0;
  const esticada = distFila > FILA_ESTICADA_LIMITE;
  if (esticada) {
    dados.filaEsticada = true;
    if (
      ultimoAtivo
      && tempoAula - dados.ultimaFalaEspera >= COOLDOWN_FALA_ESPERA
      && tempoAula - dados.ultimaFalaFilhote >= COOLDOWN_FALA_FILHOTE
    ) {
      dados.vezesEsticou = (dados.vezesEsticou ?? 0) + 1;
      dados.ultimaFalaEspera = tempoAula;
      dados.ultimaFalaFilhote = tempoAula;
      eventos.push({
        tipo: 'falaIlha',
        texto: 'Espera a gente!',
        falante: falanteFilhote(ilAtual, ultimoAtivo),
        chave: 'p3-espera',
      });
    }
  } else if (distFila <= FILA_ESTICADA_LIMITE - 5) {
    dados.filaEsticada = false;
  }

  let novoAnel = p3.anel;
  let novasTentativas = p3.tentativas ?? 0;
  let novoCresceu = Boolean(p3.cresceu);

  // Passagem pelos anéis (sem impulso, Q4).
  if (novoAnel < aneis.length) {
    const a = aneis[novoAnel];
    const dAnel = Math.hypot(p.x - a.x, (p.y ?? 0) - a.y, p.z - a.z);
    if (p3.licao === 2 && dados.geloRecusou && !dados.geloConseguiu && dAnel > RAIO_DO_ANEL + 2) {
      dados.geloSaiuDoAnel = true;
    }
    if (dAnel <= RAIO_DO_ANEL && !esticada) {
      const idxAlto = indiceAnelMaisAlto(aneis);
      if (p3.licao === 2 && novoAnel === idxAlto && !dados.geloRecusou) {
        dados.geloRecusou = true;
        dados.geloSaiuDoAnel = false;
        dados.ultimaFalaFilhote = tempoAula;
        eventos.push({
          tipo: 'falaIlha',
          texto: 'Tá muito alto! Passa de novo comigo?',
          falante: falanteFilhote(ilAtual, 'gelo'),
          chave: 'p3-gelo',
        });
      } else if (p3.licao === 2 && dados.geloRecusou && !dados.geloConseguiu && novoAnel === idxAlto) {
        if (dados.geloSaiuDoAnel) {
          dados.geloConseguiu = true;
          novoAnel += 1;
          dados.ultimaFalaFilhote = tempoAula;
          eventos.push({ tipo: 'anelPassado', anel: novoAnel - 1 });
          eventos.push({
            tipo: 'falaIlha',
            texto: 'Consegui!',
            falante: falanteFilhote(ilAtual, 'gelo'),
            chave: 'p3-gelo',
          });
        }
      } else {
        if (p3.licao === 3 && novoAnel === indiceAnelCochilo(aneis) && !dados.luaDormindo && !dados.luaAcordou) {
          dados.luaDormindo = true;
        }
        novoAnel += 1;
        eventos.push({ tipo: 'anelPassado', anel: novoAnel - 1 });

        if (tempoAula - dados.ultimaFalaFilhote >= COOLDOWN_FALA_FILHOTE) {
          if (p3.licao >= 2 && !dados.falouCristal && novoAnel >= 1) {
            dados.falouCristal = true;
            dados.ultimaFalaFilhote = tempoAula;
            eventos.push({
              tipo: 'falaIlha',
              texto: 'Olha como o anel brilha!',
              falante: falanteFilhote(ilAtual, 'cristal'),
              prioridade: 'companhia',
              chave: 'p3-ambiente',
            });
          } else if ((p3.licao === 1 || p3.licao === 3) && !dados.falouAgua) {
            dados.falouAgua = true;
            dados.ultimaFalaFilhote = tempoAula;
            eventos.push({
              tipo: 'falaIlha',
              texto: 'Eu prefiro mergulhar!',
              falante: falanteFilhote(ilAtual, 'agua'),
              prioridade: 'companhia',
              chave: 'p3-ambiente',
            });
          }
        }
      }
    }
  } else {
    // Todos os anéis foram passados: verifica pouso no chão.
    // Na lição 2 vale qualquer lugar da ilha, e o último anel é baixo: dá para passar por ele andando.
    // Aí ela já está no chão, e a lição termina sem precisar decolar e pousar de novo.
    const pousouAgora = p.modo === 'chao' && (dados.modoAnterior !== 'chao' || p3.licao === 2);
    if (pousouAgora) {
      if (p3.licao === 2) {
        if (dentroDaIlha(p.x, p.z)) {
          dados.pousandoNaIlha = true;
          dados.tempoPouso = 0;
        }
      } else {
        const raio = raioEfetivoCirculo(nivel, novoCresceu);
        const distCirc = Math.hypot(p.x - circulo.x, p.z - circulo.z);
        if (distCirc <= raio) {
          dados.pousandoNoCirculo = true;
          dados.tempoPouso = 0;
          dados.pousados = [];
          if (p3.licao === 3 && dados.luaDormindo && !dados.luaAcordou) {
            dados.esperandoLuaNoCirculo = true;
            dados.ultimaFalaFilhote = tempoAula;
            eventos.push({
              tipo: 'falaIlha',
              texto: formatarFala('Cadê o {lua}? Ele ficou na palmeira!', {
                lua: ilAtual.filhotes?.lua?.nome ?? 'Lua',
              }),
              falante: falanteFilhote(ilAtual, ordem[0]),
              chave: 'p3-cade-lua',
            });
          }
        } else {
          novasTentativas = Math.min(99, novasTentativas + 1); // o mesmo teto do salvo
          if (novasTentativas === 1 && !dados.falouFora) {
            dados.falouFora = true;
            dados.ultimaFalaFilhote = tempoAula;
            eventos.push({
              tipo: 'falaIlha',
              texto: 'Pousa no círculo, a gente quer ver!',
              falante: falanteFilhote(ilAtual, ordem[0]),
              chave: 'p3-pouso-fora',
            });
          }
          if (nivel === 'desafio' && !novoCresceu && novasTentativas >= TENTATIVAS_ANTES_DE_CRESCER) {
            novoCresceu = true;
          }
        }
      }
    }
  }

  dados.modoAnterior = p.modo;
  proximo = {
    ...proximo,
    bandoParte3: bando,
    ilhaNova: {
      ...ilAtual,
      parte3: {
        ...p3,
        anel: novoAnel,
        tentativas: novasTentativas,
        cresceu: novoCresceu,
        dados,
      },
    },
  };
  return { estado: proximo, eventos };
}

/** Ações de interação E da Parte 3 (3B: começar lição e acordar a lua na palmeira). */
export function acaoParte3Perto(estado, contexto = {}) {
  const il = estado?.ilhaNova;
  if (!parte2Completa(il)) return null;
  const p3 = obterParte3(il);
  const p = estado?.posicao;
  if (!p) return null;

  if (p3.etapa !== 'escola') return null;

  if (!p3.emAula) {
    const circulo = obterCirculoAtual(estado, il, p3);
    const ordem = ordemDaFila(il);
    const posPraia = posicoesNaPraiaParte3(circulo, ordem);
    let maisPerto = null;
    let menorDist = Infinity;
    for (const esp of ordem) {
      if (!il.filhotes?.[esp]) continue;
      const posF = contexto.posFilhotes?.[esp] ?? posPraia[esp];
      if (!posF) continue;
      const d = Math.hypot(p.x - posF.x, p.z - posF.z);
      const chaoF = chao(posF.x, posF.z);
      if (d <= 5.5 && (p.y ?? 0) - chaoF <= 4 && d < menorDist) {
        menorDist = d;
        maisPerto = esp;
      }
    }
    if (maisPerto) {
      return {
        tipo: 'ilha',
        acao: 'comecar-licao',
        especie: maisPerto,
        licao: p3.licao,
        rotulo: `E: começar a lição ${p3.licao}`,
      };
    }
    return null;
  }

  if (p3.licao === 3 && p3.dados?.luaDormindo && !p3.dados?.luaAcordou) {
    const topo = topoPalmeiraCochilo();
    const dHoriz = Math.hypot(p.x - topo.x, p.z - topo.z);
    const dy = Math.abs((p.y ?? 0) - topo.y);
    if (dHoriz <= 7 && dy <= 6) {
      const nomeLua = il.filhotes?.lua?.nome ?? 'Lua';
      return {
        tipo: 'ilha',
        acao: 'acordar-lua',
        especie: 'lua',
        rotulo: `E: acordar ${nomeLua}`,
      };
    }
  }

  return null;
}

/** Execução das ações E da Parte 3. */
export function executarAcaoParte3(estado, acao, contexto = {}) {
  const il = estado?.ilhaNova;
  if (!parte2Completa(il) || !acao || acao.tipo !== 'ilha') return { estado, eventos: [] };
  const p3 = obterParte3(il);
  if (acao.acao === 'brincar-filhote' && ['esperar-noite', 'fim'].includes(p3.etapa)) {
    const { x, y, z } = contexto.posFilhotes?.[acao.especie] ?? lugarDoFilhote(estado, acao.especie);
    const eventos = [{ tipo: 'brincarFilhote', especie: acao.especie, pos: { x, y: Math.max(0, y), z } }];
    const pedido = pedidoDoFilhote(estado, acao.especie);
    if (pedido) eventos.push({ tipo: 'balaoPedido', ...pedido });
    return { estado, eventos };
  }
  if (acao.acao === 'ate-logo') return darAteLogoParte3(estado);
  if (p3.etapa !== 'escola') return { estado, eventos: [] };

  if (acao.acao === 'comecar-licao' && !p3.emAula) {
    const ordem = ordemDaFila(il);
    const circulo = obterCirculoAtual(estado, il, p3);
    const posPraia = posicoesNaPraiaParte3(circulo, ordem);
    const eventos = [];
    let proximo = estado;

    if (estado.companhia) {
      const amigoAnt = estado.companhia;
      proximo = { ...proximo, companhia: null };
      eventos.push({ tipo: 'dispensarCompanhia', amigo: amigoAnt });
      eventos.push({
        tipo: 'falaIlha',
        texto: 'Hoje a aula é dos filhotes. Até depois!',
        falante: ENTRADA_POR_ID[ENTRADA_DO_AMIGO[amigoAnt]],
      });
    }

    const falaInicio = falaInicialDaLicao(p3.licao, il);
    eventos.push({ tipo: 'falaIlha', texto: falaInicio.texto, falante: falaInicio.falante });
    eventos.push({ tipo: 'som', som: 'clique' });

    const bando = criarBando(ordem, estado.bandoParte3?.filhotes ?? posPraia);
    proximo = {
      ...proximo,
      bandoParte3: bando,
      ilhaNova: {
        ...il,
        parte3: {
          ...p3,
          anel: 0,
          emAula: true,
          tentativas: 0,
          dados: {
            tempoAula: 0,
            modoAnterior: estado.posicao?.modo ?? 'chao',
            pousandoNoCirculo: false,
            pousandoNaIlha: false,
            pousados: [],
            tempoPouso: 0,
            geloRecusou: false,
            geloSaiuDoAnel: false,
            geloConseguiu: false,
            luaDormindo: false,
            luaAcordou: false,
            esperandoLuaNoCirculo: false,
            vezesEsticou: 0,
            filaEsticada: false,
            falouFora: false,
            falouAgua: false,
            falouCristal: false,
            ultimaFalaFilhote: 0,
            ultimaFalaEspera: -999,
          },
        },
      },
    };
    return { estado: proximo, eventos };
  }

  if (acao.acao === 'acordar-lua' && p3.emAula && p3.licao === 3 && p3.dados?.luaDormindo && !p3.dados?.luaAcordou) {
    const dados = { ...(p3.dados ?? {}), luaDormindo: false, luaAcordou: true };
    const eventos = [
      { tipo: 'falaIlha', texto: 'Ops! Já acabou?', falante: falanteFilhote(il, 'lua'), chave: 'p3-lua' },
      { tipo: 'som', som: 'acerto' },
    ];
    return {
      estado: {
        ...estado,
        ilhaNova: {
          ...il,
          parte3: {
            ...p3,
            dados,
          },
        },
      },
      eventos,
    };
  }

  return { estado, eventos: [] };
}

export function temPistaParte3(estado) {
  return Boolean(parte2Completa(estado?.ilhaNova));
}

export function alvoDaParte3(estado, { lugarPorId: _lugarPorId } = {}) {
  const il = estado?.ilhaNova;
  if (!parte2Completa(il)) return null;
  const p3 = obterParte3(il);
  const c = obterCirculoAtual(estado, il, p3);
  const nivel = estado?.nivel ?? 'aventura';
  switch (p3.etapa) {
    case 'esperar':
      return null;
    case 'abertura':
      return { x: c.x, y: chao(c.x, c.z) + 3, z: c.z, nome: 'Praia do berçário' };
    case 'escola': {
      if (!p3.emAula) {
        return { x: c.x, y: chao(c.x, c.z) + 3, z: c.z, nome: 'Praia do berçário' };
      }
      const aneis = aneisDaLicao(p3.licao, nivel, alturaDoTerreno, c);
      if (
        p3.licao === 3
        && p3.dados?.luaDormindo
        && !p3.dados?.luaAcordou
        && (p3.anel >= aneis.length || p3.dados?.esperandoLuaNoCirculo)
      ) {
        const topo = topoPalmeiraCochilo();
        return { x: topo.x, y: topo.y, z: topo.z, nome: 'Palmeira do cochilo' };
      }
      if (p3.anel < aneis.length) {
        const a = aneis[p3.anel];
        return { x: a.x, y: a.y, z: a.z, nome: `Anel ${p3.anel + 1}` };
      }
      return { x: c.x, y: chao(c.x, c.z) + 3, z: c.z, nome: 'Círculo de pouso' };
    }
    case 'grande-voo':
    case 'esperar-noite':
      return { x: SANTUARIO.x, y: 12, z: SANTUARIO.z, nome: 'Santuário do Ninho' };
    case 'fim':
      return alvoDoPedido(estado, p3);
    case 'festa':
    default:
      return null;
  }
}

export function textoDaPistaParte3(estado, nivelValido = 'aventura', { pos, alvo, rumoEntre } = {}) {
  const il = estado?.ilhaNova;
  const p3 = obterParte3(il);
  const nivel = nivelValido in PISTAS_PARTE_3['p3.abertura'] ? nivelValido : 'aventura';
  const c = obterCirculoAtual(estado, il, p3);
  const aneis = p3.etapa === 'escola' ? aneisDaLicao(p3.licao, nivel, alturaDoTerreno, c) : [];

  let chave = 'p3.esperar';
  if (p3.etapa === 'abertura') {
    chave = 'p3.abertura';
  } else if (p3.etapa === 'escola') {
    if (!p3.emAula) {
      chave = 'p3.escola.comecar';
    } else if (p3.licao === 2 && p3.dados?.geloRecusou && !p3.dados?.geloConseguiu) {
      chave = 'p3.licao2.gelo';
    } else if (
      p3.licao === 3
      && p3.dados?.luaDormindo
      && !p3.dados?.luaAcordou
      && (p3.anel >= aneis.length || p3.dados?.esperandoLuaNoCirculo)
    ) {
      chave = 'p3.licao3.lua';
    } else if (p3.anel >= aneis.length) {
      chave = `p3.licao${p3.licao}.pouso`;
    } else if (p3.dados?.filaEsticada && (p3.dados?.vezesEsticou ?? 0) >= 2) {
      chave = 'p3.fila';
    } else {
      chave = `p3.licao${p3.licao}`;
    }
  } else if (p3.etapa === 'grande-voo') {
    chave = 'p3.grande-voo';
  } else if (p3.etapa === 'chegada' || p3.etapa === 'esperar-noite') {
    chave = 'p3.esperar-noite';
  } else if (p3.etapa === 'festa' || p3.etapa === 'fim') {
    chave = 'p3.fim';
  }
  const pedido = p3.etapa === 'fim' ? pedidoNaPista(estado, p3) : null;
  if (pedido) chave = pedido.doDia ? 'p3.pedido' : 'p3.passeio';

  const alvoReal = alvo ?? alvoDaParte3(estado);
  const posReal = pos ?? estado?.posicao ?? null;
  const rumoSigla = alvoReal && posReal
    ? (rumoEntre
      ? rumoEntre(posReal, alvoReal)
      : rumoDe((Math.atan2(alvoReal.x - posReal.x, -(alvoReal.z - posReal.z)) * 180) / Math.PI))
    : null;
  const rumo = rumoSigla ? rumoPorExtenso(rumoSigla) : null;
  const quad = alvoReal ? quadradoDe(alvoReal.x, alvoReal.z) : null;
  const faltam = Math.max(1, aneis.length - (p3.anel ?? 0));

  const modelo = PISTAS_PARTE_3[chave]?.[nivel] ?? PISTAS_PARTE_3['p3.esperar'].aventura;
  let texto = formatarFala(modelo, {
    n: p3.licao ?? 1,
    k: faltam,
    rumo: rumo ?? 'nordeste',
    lua: il?.filhotes?.lua?.nome ?? 'Lua',
    nome: pedido ? nomeDoFilhote(il, pedido.especie) : '',
    entrada: pedido ? comArtigo(pedido.entrada) : '',
  });
  if (pedido && !pedido.passeando) {
    const la = lugarDoFilhote(estado, pedido.especie);
    const onde = la.casa ? (casas().jaCresceu(estado, pedido.especie) ? `em casa, ${casas().ondeMora(estado, pedido.especie)}` : 'na obra da casa') : (la.visita ? 'na Ilha Misteriosa' : 'no Santuário');
    texto += ` ${nomeDoFilhote(il, pedido.especie)} está ${onde}.`;
  }
  // Plano 3.5, lição 3: o aviso do cochilo aparece na hora, junto com a pista dos anéis.
  if (chave === 'p3.licao3' && p3.dados?.luaDormindo && !p3.dados?.luaAcordou) {
    texto += ` ${formatarFala('O {lua} ficou dormindo numa palmeira!', { lua: il?.filhotes?.lua?.nome ?? 'Lua' })}`;
  }
  const yAlvo = alvoReal ? (alvoReal.y ?? chao(alvoReal.x, alvoReal.z) + 4) : null;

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

export { DISTANCIA_TELEPORTE };
