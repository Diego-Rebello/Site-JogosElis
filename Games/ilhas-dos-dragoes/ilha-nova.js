// ilha-nova.js — regras puras da Ilha Misteriosa: conclusão do jogo base, abertura e fases (PURO).

import { LUGARES } from './mundo.js';
import { ENTRADAS } from './dados.js';
import { ESTRELAS_DO_MUNDO } from './estrelas.js';
import { SEGREDOS_DADOS } from './segredos.js';
import { AMIGOS_IDS } from './amigos.js';
import { PODERES_INFO } from './poderes.js';

export const ENTRADAS_ORIGINAIS = Object.freeze(
  ENTRADAS.filter(e => e.aba !== 'misteriosa'),
);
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
export const TIPOS_MUDA_VALIDOS = Object.freeze(['coqueiro', 'arvore', 'samambaia']);
export const PASSOS_CICLO_VALIDOS = Object.freeze(['evaporacao', 'nuvem', 'chuva', 'rio']);

export const ETAPAS_POR_CAPITULO = Object.freeze({
  0: Object.freeze(['mar', 'dormir', 'ver', 'pousar', 'amigos']),
  1: Object.freeze(['chamar', 'medir', 'ovos', 'nome']),
  2: Object.freeze(['chamar', 'nuvens', 'chuva', 'nome', 'dormir', 'ver']),
  3: Object.freeze(['chamar', 'folhas', 'dormir-terra', 'sementes', 'plantar', 'dormir-verde', 'ver', 'nome']),
  4: Object.freeze(['esperar']),
});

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
 * Abre a Ilha Misteriosa no primeiro amanhecer (6h) em que `jogoCompleto(estado)` é verdade.
 * Depois de aberta, nunca mais fecha.
 */
export function abrirNoAmanhecer(estado, horaAntes, horaDepois) {
  if (!estado || typeof estado !== 'object') return estado;
  const atual = estado.ilhaNova ?? criarEstadoIlhaNova();
  if (atual.aberta) return estado;
  if (!passouPelasSeis(horaAntes, horaDepois)) return estado;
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

/** Fase da ilha após dormir na etapa atual (seção 3.6). */
export function faseDepoisDeDormir(ilhaNova) {
  if (!ilhaNova?.aberta) return 0;
  const fase = Number.isInteger(ilhaNova.fase) ? Math.max(0, ilhaNova.fase) : 0;
  const { capitulo, etapa } = ilhaNova;
  if (capitulo === 0 && etapa === 'dormir') return Math.max(fase, 1);
  if (capitulo === 2 && etapa === 'dormir') return Math.max(fase, 2);
  if (capitulo === 3 && etapa === 'dormir-verde') return Math.max(fase, 3);
  return fase;
}

/** Fase que corresponde a um passo `<capitulo>.<etapa>` da história (para ?passo= e normalização). */
export function faseDoPasso(capitulo, etapa) {
  const cap = Number(capitulo);
  if (cap === 0) return ['mar', 'dormir'].includes(etapa) ? 0 : 1;
  if (cap === 1) return 1;
  if (cap === 2) return etapa === 'ver' ? 2 : 1;
  if (cap === 3) return ['ver', 'nome'].includes(etapa) ? 3 : 2;
  if (cap >= 4) return 3;
  return 0;
}

/** Etapa seguinte ao acordar depois de dormir no Ninho (seção 3.6). */
export function etapaDepoisDeDormir(ilhaNova) {
  if (!ilhaNova?.aberta) return ilhaNova?.etapa ?? 'mar';
  const { capitulo, etapa } = ilhaNova;
  if (capitulo === 0 && etapa === 'dormir') return 'ver';
  if (capitulo === 2 && etapa === 'dormir') return 'ver';
  if (capitulo === 3 && etapa === 'dormir-terra') return 'sementes';
  if (capitulo === 3 && etapa === 'dormir-verde') return 'ver';
  return etapa;
}
