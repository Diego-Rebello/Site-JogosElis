// poderes.js — os 7 poderes dos amigos dragões, escolha do sopro e detecção de alvos (PURO).

import { BICHOS_DADOS } from './bichos.js';
import { ENTRADA_POR_ID } from './dados.js';
import { FASE_ATIVA, faseAtiva, mapaCaderno } from './caderno.js';
import { acaoAtividadePerto, BRASEIROS_ALVOS } from './amigos.js';
import { alturaDoTerreno } from './mundo.js';

export const ALVOS_FOGO = BRASEIROS_ALVOS;

export const PODERES_INFO = Object.freeze([
  Object.freeze({ id: 'faro', nome: 'Faro (do dragão-folha)', figura: 'pinheiro', tipo: 'passivo', escolhivel: false }),
  Object.freeze({ id: 'brasa', nome: 'Sopro de brasa (do dragão-brasa)', figura: 'fogo', tipo: 'sopro', escolhivel: true }),
  Object.freeze({ id: 'gelo', nome: 'Sopro gelado (do dragão-gelo)', figura: 'floco', tipo: 'sopro', escolhivel: true }),
  Object.freeze({ id: 'mergulho', nome: 'Mergulho (do dragão-d’água)', figura: 'gota', tipo: 'passivo', escolhivel: false }),
  Object.freeze({ id: 'canto', nome: 'Canto (do dragão-cristal)', figura: 'cristal', tipo: 'sopro', escolhivel: true }),
  Object.freeze({ id: 'rajada', nome: 'Rajada (do dragão-nuvem)', figura: 'vento', tipo: 'tecla', escolhivel: false }),
  Object.freeze({ id: 'lua', nome: 'Luz da lua (do dragão-lua)', figura: 'lua', tipo: 'passivo', escolhivel: false }),
]);

export const PODERES_ESCOLHIVEIS = Object.freeze(['brasa', 'gelo', 'canto']);
export const RAIO_FARO = 60;

const BICHO_PAU = BICHOS_DADOS.find(b => b.id === 'bicho-pau');

/** Escolhe qual poder de sopro (1 a 7 / clique no slot) o E livre dispara (seção 1.9). */
export function escolherPoder(estado, poderId) {
  if (!estado || !PODERES_ESCOLHIVEIS.includes(poderId)) return estado;
  if (!estado.poderes?.includes?.(poderId)) return estado;
  if (estado.poderEscolhido === poderId) return estado;
  return {
    ...estado,
    poderEscolhido: poderId,
  };
}

/** Retorna o poder escolhido atualmente (ou o primeiro sopro aprendido se nenhum estiver marcado). */
export function poderDeSoproAtual(estado) {
  const poderes = estado?.poderes ?? [];
  if (estado?.poderEscolhido && poderes.includes(estado.poderEscolhido) && PODERES_ESCOLHIVEIS.includes(estado.poderEscolhido)) {
    return estado.poderEscolhido;
  }
  return PODERES_ESCOLHIVEIS.find(id => poderes.includes(id)) ?? null;
}

/**
 * Alvos camuflados ou segredos ainda não descobertos a até 60 m quando o dragão tem o Faro (1.9).
 * Some automaticamente assim que o alvo é descoberto no Caderno.
 */
export function alvosFaroProximos(estado, pos, contexto = {}) {
  if (!estado?.poderes?.includes?.('faro') || !pos) return [];
  const faseAtual = contexto.faseAtual ?? FASE_ATIVA;
  const caderno = mapaCaderno(estado);
  const alvos = [];

  if (BICHO_PAU && faseAtiva(ENTRADA_POR_ID['bicho-pau']?.fase ?? 'C', faseAtual) && !caderno['bicho-pau']) {
    const pb = contexto.posicoesBichos?.['bicho-pau'];
    const bx = pb?.x ?? BICHO_PAU.x;
    const bz = pb?.z ?? BICHO_PAU.z;
    const by = pb?.y ?? Math.max(0, alturaDoTerreno(bx, bz));
    const dist = Math.hypot(bx - pos.x, bz - pos.z);
    if (dist <= RAIO_FARO) {
      alvos.push({ id: 'bicho-pau', x: bx, y: by, z: bz, dist });
    }
  }

  alvos.sort((a, b) => a.dist - b.dist);
  return alvos;
}

/** Alvo de poder do mundo perto do dragão para a prioridade 3 do botão E (seção 1.9). */
export function alvoDePoderPerto(estado, contexto = {}) {
  return acaoAtividadePerto(estado, contexto);
}

/** Dispara o sopro livre (prioridade 4 do botão E, seção 1.9). */
export function usarSoproLivre(estado) {
  const poder = poderDeSoproAtual(estado);
  if (!poder) return { estado, eventos: [] };
  return {
    estado,
    eventos: [{ tipo: 'sopro', poder, livre: true }],
  };
}
