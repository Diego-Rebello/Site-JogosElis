// poderes.js — os 7 poderes dos amigos dragões, escolha do sopro e detecção de alvos (PURO).

import { BICHOS_DADOS } from './bichos.js';
import { ENTRADA_POR_ID } from './dados.js';
import { FASE_ATIVA, faseAtiva, mapaCaderno } from './caderno.js';
import { acaoAtividadePerto, BRASEIROS_ALVOS, CACHOEIRA_PICOS } from './amigos.js';
import { alturaDoTerreno } from './mundo.js';
import {
  SEGREDOS_DADOS, ativarSegredo, posicaoDoSegredo, segredoPertoParaAcao,
} from './segredos.js';

export const ALVOS_FOGO = BRASEIROS_ALVOS;
export { CACHOEIRA_PICOS };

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

  // Na Fase D, o Faro também mostra pegadas até qualquer segredo não descoberto a <= 60 m,
  // mesmo quando o jogador ainda não aprendeu o poder necessário (seção 1.11).
  if (faseAtiva('D', faseAtual)) {
    const feitos = new Set(estado.segredos ?? []);
    for (const s of SEGREDOS_DADOS) {
      if (caderno[s.id] || feitos.has(s.id)) continue;
      const p = posicaoDoSegredo(s);
      const dist = Math.hypot(p.x - pos.x, p.z - pos.z);
      if (dist <= RAIO_FARO) {
        alvos.push({ id: s.id, x: p.x, y: p.y, z: p.z, dist });
      }
    }
  }

  alvos.sort((a, b) => a.dist - b.dist);
  return alvos;
}

/** Alvo de atividade ou poder do mundo perto do dragão (prioridades 2 e 3 do botão E, seção 1.9). */
export function alvoDePoderPerto(estado, contexto = {}) {
  const ativ = acaoAtividadePerto(estado, contexto);
  if (ativ) return ativ;

  if (estado?.etapa !== 'jogando') return null;
  const p = estado.posicao;

  const segredo = segredoPertoParaAcao(estado, contexto);
  if (segredo) return segredo;

  // O alvo do lugar usa o poder certo, seja qual for o escolhido para o sopro livre (1.9, regra 3)
  if (estado.poderes?.includes?.('gelo') && !estado.cachoeiraCongelada && p) {
    const d = Math.hypot(p.x - CACHOEIRA_PICOS.x, p.z - CACHOEIRA_PICOS.z);
    if (d <= 12) {
      return {
        tipo: 'poder',
        poder: 'gelo',
        alvoId: 'cachoeira-picos',
        rotulo: 'E: congelar a cachoeira',
      };
    }
  }
  return null;
}

/** Executa um poder escolhido no alvo do mundo (prioridade 3 do botão E). */
export function usarPoderNoAlvo(estado, acao) {
  if (!acao) return { estado, eventos: [] };
  if (acao.tipo === 'segredo') {
    return ativarSegredo(estado, acao.segredoId);
  }
  if (acao.tipo !== 'poder') return { estado, eventos: [] };
  if (acao.alvoId === 'cachoeira-picos' && acao.poder === 'gelo') {
    return {
      estado: {
        ...estado,
        cachoeiraCongelada: true,
      },
      eventos: [
        { tipo: 'sopro', poder: 'gelo', alvo: CACHOEIRA_PICOS },
        { tipo: 'salvar' },
      ],
    };
  }
  return { estado, eventos: [] };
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
