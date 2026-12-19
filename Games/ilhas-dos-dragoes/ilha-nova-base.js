// ilha-nova-base.js — estado inicial, totais e abertura da Ilha Misteriosa (PURO: fica no bundle principal).

import { LUGARES } from './mundo.js';
import { ENTRADAS_ORIGINAIS } from './dados.js';
import { ESTRELAS_DO_MUNDO } from './estrelas.js';
import { SEGREDOS_DADOS } from './segredos.js';
import { AMIGOS_IDS } from './amigos.js';
import { PODERES_INFO } from './poderes.js';

export { ENTRADAS_ORIGINAIS };

export const MIRANTES_IDS = Object.freeze(
  LUGARES.filter(l => l.tipo === 'mirante').map(l => l.ilha),
);

export const PODERES_IDS = Object.freeze(PODERES_INFO.map(p => p.id));

export const TOTAIS_JOGO_COMPLETO = Object.freeze({
  estrelas: ESTRELAS_DO_MUNDO.length,
  entradas: ENTRADAS_ORIGINAIS.length,
  segredos: SEGREDOS_DADOS.length,
  amigos: AMIGOS_IDS.length,
  poderes: PODERES_IDS.length,
  mirantes: MIRANTES_IDS.length,
});

export const FASE_MAX_PARTE_1 = 3;

export const PISTA_ILHA_ABRIU = 'Senti o chão tremer esta noite. O mar a sudoeste do Ninho está borbulhando! Quadrado C7.';

const CHAVES_PROIBIDAS = new Set(['__proto__', 'constructor', 'prototype']);

/** Estado inicial de `ilhaNova.parte2` (seção 3.2 do plano da Parte 2). */
export function criarEstadoParte2() {
  return {
    capitulo: null,
    etapa: null,
    feitos: [],
    marcas: [],
    dados: {},
    recife: [],
    medidas: [],
    ninho: null,
  };
}

/** Estado inicial de `ilhaNova.parte3` (seção 3.2 do plano da Parte 3). */
export function criarEstadoParte3() {
  return {
    etapa: 'esperar',
    diaAbre: null,
    licao: 1,
    anel: 0,
    emAula: false,
    circulo: null,
    tentativas: 0,
    cresceu: false,
    dados: {},
    pedidoFeito: null,
    carimbos: {},
    passeio: null,
  };
}

/** Estado inicial de `ilhaNova` antes da ilha abrir (seção 3.3). */
export function criarEstadoIlhaNova() {
  return {
    aberta: false,
    dia: null,
    fase: 0,
    capitulo: 0,
    etapa: 'mar',
    dados: {},
    bercario: null,
    filhotes: {},
    terra: [],
    mudas: [],
    ciclo: [],
    parte2: criarEstadoParte2(),
    parte3: criarEstadoParte3(),
  };
}

function limparInteiro(v, min, max, fallback) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(v)));
}

/**
 * Normalizador raso usado em `salvar.js` enquanto o pedaço da expansão ainda não foi carregado:
 * confere os tipos de topo (`aberta`, `dia`, `fase`, `capitulo`, `etapa`) e preserva o resto
 * sem perder dados da Parte 1 nem da Parte 2.
 */
export function normalizarIlhaNovaRaso(bruto) {
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto) || bruto.aberta !== true) {
    return criarEstadoIlhaNova();
  }
  const saida = {};
  for (const [k, v] of Object.entries(bruto)) {
    if (!CHAVES_PROIBIDAS.has(k) && v !== undefined) {
      saida[k] = v;
    }
  }
  const dia = typeof bruto.dia === 'number' && Number.isFinite(bruto.dia)
    ? limparInteiro(bruto.dia, 1, 9999, 1)
    : null;
  const fase = limparInteiro(bruto.fase, 0, FASE_MAX_PARTE_1, 0);
  const capitulo = limparInteiro(bruto.capitulo, 0, 4, 0);
  const etapa = typeof bruto.etapa === 'string' && bruto.etapa.length > 0 && bruto.etapa.length <= 32
    ? bruto.etapa
    : 'mar';

  return {
    ...saida,
    aberta: true,
    dia,
    fase,
    capitulo,
    etapa,
    dados: bruto.dados && typeof bruto.dados === 'object' && !Array.isArray(bruto.dados) ? bruto.dados : {},
    bercario: bruto.bercario && typeof bruto.bercario === 'object' && !Array.isArray(bruto.bercario) ? bruto.bercario : null,
    filhotes: bruto.filhotes && typeof bruto.filhotes === 'object' && !Array.isArray(bruto.filhotes) ? bruto.filhotes : {},
    terra: Array.isArray(bruto.terra) ? bruto.terra : [],
    mudas: Array.isArray(bruto.mudas) ? bruto.mudas : [],
    ciclo: Array.isArray(bruto.ciclo) ? bruto.ciclo : [],
    parte2: bruto.parte2 && typeof bruto.parte2 === 'object' && !Array.isArray(bruto.parte2)
      ? bruto.parte2
      : criarEstadoParte2(),
  };
}

/** Confere as 9 condições do jogo completo usando os dados do jogo (seção 3.1). */
export function jogoCompleto(estado) {
  if (!estado || typeof estado !== 'object') return false;
  if (estado.dragao?.idade !== 'adulto') return false;
  if (estado.relogioFeito !== true || estado.festival !== true) return false;

  const estrelas = new Set(Array.isArray(estado.estrelas) ? estado.estrelas : []);
  if (!ESTRELAS_DO_MUNDO.every(e => estrelas.has(e.indice))) return false;

  const caderno = estado.caderno && typeof estado.caderno === 'object' && !Array.isArray(estado.caderno)
    ? estado.caderno
    : null;
  const descobertas = caderno
    ? null
    : new Set(Array.isArray(estado.descobertas) ? estado.descobertas : []);
  if (!ENTRADAS_ORIGINAIS.every(e => (caderno ? Boolean(caderno[e.id]) : descobertas.has(e.id)))) {
    return false;
  }

  const segredos = new Set(Array.isArray(estado.segredos) ? estado.segredos : []);
  if (!SEGREDOS_DADOS.every(s => segredos.has(s.id))) return false;

  if (!AMIGOS_IDS.every(id => estado.amigos?.[id]?.etapa === 'amigo')) return false;

  const poderes = new Set(Array.isArray(estado.poderes) ? estado.poderes : []);
  if (!PODERES_IDS.every(id => poderes.has(id))) return false;

  const mirantes = new Set(Array.isArray(estado.mirantes) ? estado.mirantes : []);
  if (!MIRANTES_IDS.every(id => mirantes.has(id))) return false;

  return true;
}

/** Verdadeiro se o relógio cruzou as 6h da manhã entre `horaAntes` e `horaDepois`. */
export function passouPelasSeis(horaAntes, horaDepois) {
  if (!Number.isFinite(horaAntes) || !Number.isFinite(horaDepois)) return false;
  const h1 = ((horaAntes % 24) + 24) % 24;
  const h2 = ((horaDepois % 24) + 24) % 24;
  if (h1 === h2) return false;
  if (h1 < h2) return h1 < 6 && h2 >= 6;
  return h1 < 6 || h2 >= 6;
}

/**
 * Abre a Ilha Misteriosa no primeiro amanhecer (entre 6h e 7h30) em que `jogoCompleto(estado)` é verdade.
 * Dormir das 5h às 19h cruza as 6h no relógio, mas acorda à noite — então espera o próximo amanhecer.
 */
export function abrirNoAmanhecer(estado, horaAntes, horaDepois) {
  if (!estado || typeof estado !== 'object') return estado;
  const atual = estado.ilhaNova ?? criarEstadoIlhaNova();
  if (atual.aberta) return estado;
  if (!passouPelasSeis(horaAntes, horaDepois)) return estado;
  const h2 = ((horaDepois % 24) + 24) % 24;
  if (!(h2 >= 6 && h2 < 7.5)) return estado;
  if (!jogoCompleto(estado)) return estado;
  const dia = Math.max(1, Math.floor(estado.relogio?.dia ?? 1));
  return {
    ...estado,
    ilhaNova: {
      ...atual,
      aberta: true,
      dia,
      capitulo: 0,
      etapa: 'mar',
    },
  };
}
