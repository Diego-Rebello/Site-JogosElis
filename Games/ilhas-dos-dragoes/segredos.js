// segredos.js — os 24 segredos do arquipélago, ativação por poder e aviso com cadeado (PURO).
// Segue as seções 1.11, Apêndice B.6 e Etapa D1 do plano J16.

import { alturaDoTerreno, quadradoDe } from './mundo.js';
import { FASE_ATIVA, descobrir, faseAtiva } from './caderno.js';
import { ehNoite } from './amigos.js';
import { AVISOS, formatarFala } from './falas.js';

export const NOMES_PODER_SEGREDO = Object.freeze({
  faro: 'O Faro',
  brasa: 'Um sopro de fogo',
  gelo: 'Um sopro gelado',
  mergulho: 'Saber mergulhar',
  canto: 'O Canto',
  lua: 'A Luz da lua',
});

const REGRA_SEGREDO = (
  id,
  ilha,
  x,
  z,
  poder,
  {
    y = null,
    raio = 25,
    hora = null,
    modo = 'passivo',
    permanente = false,
    verbo = '',
    notaEco = false,
  } = {},
) => Object.freeze({
  id,
  ilha,
  x,
  z,
  y,
  raio,
  poder,
  hora,
  modo, // 'passivo' (Faro / Mergulho / Lua) | 'ativo' (Brasa / Gelo / Canto com E)
  permanente,
  verbo,
  notaEco,
});

export const SEGREDOS_DADOS = Object.freeze([
  // Ilha do Ninho (4)
  REGRA_SEGREDO('ovo-dourado', 'ninho', -58, 248, 'faro'),
  REGRA_SEGREDO('trevo-de-quatro-folhas', 'ninho', -30, 225, 'faro'),
  REGRA_SEGREDO('toca-sob-o-ninho', 'ninho', -18, 274, 'brasa', {
    modo: 'ativo',
    verbo: 'iluminar a Toca sob o Ninho',
  }),
  REGRA_SEGREDO('garrafa-com-mensagem', 'ninho', 115, 355, 'mergulho', { y: -3.0 }),

  // Floresta dos Cogumelos (4)
  REGRA_SEGREDO('cogumelos-que-brilham', 'floresta', -440, 122, 'lua', { hora: 'noite' }),
  REGRA_SEGREDO('cogumelo-cantor', 'floresta', -355, 145, 'canto', {
    modo: 'ativo',
    verbo: 'cantar para o Cogumelo cantor',
  }),
  REGRA_SEGREDO('ninho-do-dragao-folha', 'floresta', -335, 55, 'faro'),
  REGRA_SEGREDO('colmeia-da-arvore-oca', 'floresta', -435, 45, 'brasa', {
    modo: 'ativo',
    verbo: 'acalmar as abelhas',
  }),

  // Monte Brasa (4)
  REGRA_SEGREDO('ponte-de-lava-fria', 'vulcao', 10, -300, 'gelo', {
    modo: 'ativo',
    permanente: true,
    verbo: 'esfriar a lava',
  }),
  REGRA_SEGREDO('gruta-de-obsidiana', 'vulcao', 20, -315, 'brasa', {
    modo: 'ativo',
    verbo: 'iluminar a Gruta de Obsidiana',
  }),
  REGRA_SEGREDO('fumarola-que-assobia', 'vulcao', 80, -325, 'canto', {
    modo: 'ativo',
    verbo: 'cantar para a fumarola',
  }),
  REGRA_SEGREDO('pegadas-de-pedra', 'vulcao', -30, -270, 'faro'),

  // Picos Gelados (4)
  REGRA_SEGREDO('gruta-azul', 'gelo', 446, -232.5, 'gelo', {
    modo: 'ativo',
    permanente: true,
    verbo: 'abrir a Gruta Azul',
  }),
  REGRA_SEGREDO('aurora-austral', 'gelo', 425, -255, 'lua', {
    y: 126,
    raio: 45,
    hora: 'noite',
  }),
  REGRA_SEGREDO('boneco-de-neve-antigo', 'gelo', 380, -205, 'faro'),
  REGRA_SEGREDO('cristal-de-gelo-gigante', 'gelo', 469, -299, 'canto', {
    modo: 'ativo',
    verbo: 'cantar para o cristal de gelo',
  }),

  // Lagoa de Cristal (4)
  REGRA_SEGREDO('navio-afundado', 'lagoa', 540, 355, 'mergulho', { y: -7.0 }),
  REGRA_SEGREDO('perola-gigante', 'lagoa', 425, 220, 'mergulho', { y: -3.3 }),
  REGRA_SEGREDO('pedra-pomes', 'lagoa', 347, 209, 'faro', { y: 0.05 }),
  REGRA_SEGREDO('farol-de-conchas', 'lagoa', 405, 255, 'brasa', {
    modo: 'ativo',
    permanente: true,
    verbo: 'acender o Farol de conchas',
  }),

  // Cânion Cantante (4)
  REGRA_SEGREDO('geodo', 'canion', -385, -290, 'canto', {
    modo: 'ativo',
    verbo: 'cantar para o geodo',
  }),
  REGRA_SEGREDO('pinturas-na-pedra', 'canion', -455, -330, 'brasa', {
    modo: 'ativo',
    verbo: 'iluminar as pinturas na pedra',
  }),
  REGRA_SEGREDO('eco-que-responde', 'canion', -405, -335, 'canto', {
    modo: 'ativo',
    notaEco: true,
    verbo: 'cantar no cânion',
  }),
  REGRA_SEGREDO('ossos-de-pedra', 'canion', -415, -355, 'faro'),
]);

export const SEGREDO_POR_ID = Object.freeze(
  Object.fromEntries(SEGREDOS_DADOS.map(s => [s.id, s])),
);

export const RAIO_ACAO_SEGREDO = 12;
export const RAIO_CADEADO_SEGREDO = 18;

/** Posição 3D do segredo no mundo (calculando a altura do chão quando não é fixa). */
export function posicaoDoSegredo(s) {
  if (!s) return { x: 0, y: 0, z: 0 };
  return {
    x: s.x,
    y: s.y ?? Math.max(0, alturaDoTerreno(s.x, s.z)),
    z: s.z,
  };
}

/** Confere se o dragão já tem o poder e a hora certa para o segredo. */
export function segredoCumpreRequisito(s, estado) {
  if (!s || !estado) return false;
  if (s.poder && !estado.poderes?.includes?.(s.poder)) return false;
  if (s.hora === 'noite' && !ehNoite(estado.relogio?.hora ?? 9)) return false;
  return true;
}

/**
 * Segredo ativo (Brasa / Gelo / Canto) pronto para acionar com E a até 12 m (prioridade 3 do E).
 */
export function segredoPertoParaAcao(estado, contexto = {}) {
  const faseAtual = contexto.faseAtual ?? FASE_ATIVA;
  if (!faseAtiva('D', faseAtual) || estado?.etapa !== 'jogando') return null;
  const p = estado.posicao;
  if (!p) return null;
  const feitos = new Set(estado.segredos ?? []);

  let melhor = null;
  let menorDist = RAIO_ACAO_SEGREDO;
  for (const s of SEGREDOS_DADOS) {
    if (s.modo !== 'ativo' || feitos.has(s.id)) continue;
    if (!segredoCumpreRequisito(s, estado)) continue;
    const pos = posicaoDoSegredo(s);
    const d = Math.hypot(p.x - pos.x, p.z - pos.z);
    if (d <= menorDist && Math.abs(p.y - pos.y) <= 12) {
      menorDist = d;
      melhor = s;
    }
  }
  if (!melhor) return null;
  return {
    tipo: 'segredo',
    segredoId: melhor.id,
    poder: melhor.poder,
    rotulo: `E: ${melhor.verbo}`,
  };
}

/**
 * Aviso de cadeado quando o dragão está perto (<= 18 m) de um segredo cujo poder ainda falta
 * (seção 1.11 e Apêndice A.3).
 */
export function segredoBloqueadoPerto(estado, contexto = {}) {
  const faseAtual = contexto.faseAtual ?? FASE_ATIVA;
  if (!faseAtiva('D', faseAtual) || estado?.etapa !== 'jogando') return null;
  const p = estado.posicao;
  if (!p) return null;
  const feitos = new Set(estado.segredos ?? []);

  let melhor = null;
  let menorDist = RAIO_CADEADO_SEGREDO;
  for (const s of SEGREDOS_DADOS) {
    if (feitos.has(s.id)) continue;
    if (estado.poderes?.includes?.(s.poder)) continue;
    const pos = posicaoDoSegredo(s);
    const d = Math.hypot(p.x - pos.x, p.z - pos.z);
    if (d <= menorDist && Math.abs(p.y - pos.y) <= 12) {
      menorDist = d;
      melhor = s;
    }
  }
  if (!melhor) return null;
  const poderNome = NOMES_PODER_SEGREDO[melhor.poder] ?? melhor.poder;
  return {
    segredo: melhor,
    poder: melhor.poder,
    texto: formatarFala(AVISOS.segredoSemPoder, { poder: poderNome }),
  };
}

/** Ativa um segredo com E, registra no caderno e aplica os efeitos permanentes no mundo. */
export function ativarSegredo(estado, id) {
  const s = SEGREDO_POR_ID[id];
  if (!s || !segredoCumpreRequisito(s, estado)) {
    return { estado, eventos: [] };
  }
  const feitos = new Set(estado.segredos ?? []);
  if (feitos.has(id)) {
    return { estado, eventos: [] };
  }
  feitos.add(id);

  let proximo = {
    ...estado,
    segredos: [...feitos],
    cachoeiraCongelada: id === 'gruta-azul' ? true : estado.cachoeiraCongelada,
  };

  const pos = posicaoDoSegredo(s);
  const quad = quadradoDe(pos.x, pos.z);
  const dia = proximo.relogio?.dia ?? 1;
  const eventos = [{ tipo: 'sopro', poder: s.poder, alvo: pos }];
  if (s.notaEco) {
    eventos.push({ tipo: 'cantoNota', nota: 2, pos, eco: true });
  }

  const rDesc = descobrir(proximo, id, { dia, quadrado: quad });
  if (rDesc.nova) {
    proximo = rDesc.estado;
    eventos.push({ tipo: 'descoberta', id, entrada: rDesc.entrada });
  }

  eventos.push({ tipo: 'segredo', id, segredo: s });
  eventos.push({ tipo: 'salvar' });
  return { estado: proximo, eventos };
}
