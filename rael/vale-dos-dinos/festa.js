// festa.js — a Festa das estrelas, Missão 12 (Etapa 5A, PURO: sem three e sem DOM).
//
// No ninho, com as outras 11 missões feitas, a barra grande começa a festa: anoitece em 6 s, e cada aperto é uma
// dança e um fogo de artifício. Com 5 danças a missão fica pronta, mas a festa só acaba quando ele vai embora.

import { MISSAO_POR_ID } from './dados.js';
import { abrirMissao, festaLiberada, marcarDanca, missaoAberta } from './missoes.js';
import * as V from './vale.js';

export const RAIO_COMECAR = 7;    // m do ninho: ele encosta e o botão da dança aparece
export const RAIO_DA_FESTA = 17;  // m: andar para fora disto acaba a festa, sem aviso nem perda
export const TEMPO_ANOITECER = 6; // s
export const TEMPO_AMANHECER = 4; // s
export const TEMPO_DANCA = 1.3;   // s: apertar sem parar emenda uma dança na outra, sem atropelar
export const DANCAS = Object.freeze(['pulinho', 'balanco', 'giro', 'rabo', 'salto']);
export const FOGOS = Object.freeze(['bola', 'estrela', 'coracao', 'anel', 'palmeira']);

export function criarFesta() {
  return {
    ativa: false,
    noite: 0,       // 0 = dia, 1 = noite
    dancas: 0,      // apertos nesta festa
    danca: null,    // { tipo, tempo }
    contando: false, // já fechou as 5 desta vez? então o resto é só brincadeira
  };
}

const doNinho = ({ x, z }) => Math.hypot(x - V.NINHO.x, z - V.NINHO.z);

/** A barra grande agora é dança? Perto do ninho, no chão e de mãos livres. */
export function podeDancar(festa, estadoMissoes, estadoAndar) {
  if (!estadoAndar || estadoAndar.voo) return false;
  if (festa.ativa) return doNinho(estadoAndar) <= RAIO_DA_FESTA;
  return festaLiberada(estadoMissoes) && !estadoMissoes.carregando && estadoMissoes.seguindo.length === 0
    && doNinho(estadoAndar) <= RAIO_COMECAR;
}

/**
 * Um aperto da barra grande. Devolve `null` se não é hora de dançar; senão
 * `{ comecou, tipo, fogo, entregou, concluiu }`.
 */
export function dancar(festa, estadoMissoes, estadoAndar, { nascidos = ['rex'] } = {}) {
  if (!podeDancar(festa, estadoMissoes, estadoAndar) || festa.danca) return null;
  const comecou = !festa.ativa;
  if (comecou) {
    if (!missaoAberta(estadoMissoes, 'm12')) abrirMissao(estadoMissoes, 'm12');
    Object.assign(festa, { ativa: true, dancas: 0, contando: true });
  }
  // Cada festa repetida começa por outra dança.
  const vez = festa.dancas + (estadoMissoes.concluidas.m12?.vezes ?? 0);
  const [tipo, fogo] = [DANCAS[vez % DANCAS.length], FOGOS[vez % FOGOS.length]];
  festa.dancas += 1;
  festa.danca = { tipo, tempo: 0 };
  const ev = festa.contando ? marcarDanca(estadoMissoes, { nascidos }) : { entregou: [], concluiu: null };
  if (ev.concluiu) festa.contando = false;
  return { comecou, tipo, fogo, entregou: ev.entregou, concluiu: ev.concluiu };
}

/** Um quadro. Devolve `{ acabou }`: ele foi embora agora, e o dia volta. */
export function passoFesta(festa, estadoMissoes, estadoAndar, dt) {
  let acabou = false;
  if (festa.danca && (festa.danca.tempo += dt) >= TEMPO_DANCA) festa.danca = null;
  if (festa.ativa && (estadoAndar.voo || doNinho(estadoAndar) > RAIO_DA_FESTA)) {
    festa.ativa = false;
    festa.danca = null;
    acabou = true;
    // As danças feitas continuam guardadas; só saem do alto da tela.
    if (estadoMissoes.atual?.id === 'm12') estadoMissoes.atual = null;
  }
  festa.noite = festa.ativa
    ? Math.min(1, festa.noite + dt / TEMPO_ANOITECER)
    : Math.max(0, festa.noite - dt / TEMPO_AMANHECER);
  return { acabou };
}

/** Quantas danças faltam, para o convite em cima do ninho. 0 se a festa ainda não pode começar ou já ficou pronta. */
export function dancasQueFaltam(estadoMissoes) {
  if (!festaLiberada(estadoMissoes) || !missaoAberta(estadoMissoes, 'm12')) return 0;
  const itens = estadoMissoes.parciais.m12 ?? MISSAO_POR_ID.m12.itens.map(() => false);
  return itens.filter(v => !v).length;
}
