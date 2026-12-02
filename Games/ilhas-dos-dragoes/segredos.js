// segredos.js — os 24 segredos do arquipélago, ativação por poder e aviso com cadeado (PURO).
// Segue as seções 1.11, Apêndice B.6 e Etapa D1 do plano J16.
// Lugar, poder e hora de cada um vêm de dados.js (a mesma entrada que o Caderno usa).

import { alturaDoTerreno, quadradoDe } from './mundo.js';
import { FASE_ATIVA, descobrir, faseAtiva } from './caderno.js';
import { ENTRADAS } from './dados.js';
import { CACHOEIRA_PICOS, ehNoite } from './amigos.js';
import { AVISOS, formatarFala } from './falas.js';

export const NOMES_PODER_SEGREDO = Object.freeze({
  faro: 'O Faro',
  brasa: 'Um sopro de fogo',
  gelo: 'Um sopro gelado',
  mergulho: 'Saber mergulhar',
  canto: 'O Canto',
  lua: 'A Luz da lua',
});

/** Os segredos que pedem E (Sopro de brasa, Sopro gelado e Canto); os outros são achados ao chegar perto. */
const VERBOS = Object.freeze({
  'toca-sob-o-ninho': 'iluminar a Toca sob o Ninho',
  'cogumelo-cantor': 'cantar para o Cogumelo cantor',
  'colmeia-da-arvore-oca': 'acalmar as abelhas',
  'ponte-de-lava-fria': 'esfriar a lava',
  'gruta-de-obsidiana': 'iluminar a Gruta de Obsidiana',
  'fumarola-que-assobia': 'cantar para a fumarola',
  'gruta-azul': 'congelar a cachoeira',
  'cristal-de-gelo-gigante': 'cantar para o cristal de gelo',
  'farol-de-conchas': 'acender o Farol de conchas',
  geodo: 'cantar para o geodo',
  'pinturas-na-pedra': 'iluminar as pinturas na pedra',
  'eco-que-responde': 'cantar no cânion',
});

export const SEGREDOS_DADOS = Object.freeze(ENTRADAS.filter(e => e.aba === 'segredos').map(e => Object.freeze({
  id: e.id,
  ilha: e.ilha,
  x: e.onde.x,
  z: e.onde.z,
  y: e.onde.y ?? null,
  /** Para onde a frente do objeto olha, em graus: 0 é o sul (+z) e 90 é o leste (+x). */
  giro: e.onde.giro ?? 0,
  poder: e.requisito.poder,
  hora: e.requisito.hora ?? null,
  modo: VERBOS[e.id] ? 'ativo' : 'passivo',
  verbo: VERBOS[e.id] ?? '',
})));

export const SEGREDO_POR_ID = Object.freeze(
  Object.fromEntries(SEGREDOS_DADOS.map(s => [s.id, s])),
);

export const RAIO_ACAO_SEGREDO = 12;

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
 * Distância até o ponto onde o segredo aceita o poder. Na Gruta Azul ele é o pé da cachoeira, que
 * congela em escada e mostra a gruta lá em cima (B.6), ou a própria gruta.
 */
function distanciaAteAgir(s, p) {
  const ate = pos => (Math.abs(p.y - pos.y) <= 12 ? Math.hypot(p.x - pos.x, p.z - pos.z) : Infinity);
  const d = ate(posicaoDoSegredo(s));
  if (s.id !== 'gruta-azul') return d;
  return Math.min(d, ate({ ...CACHOEIRA_PICOS, y: alturaDoTerreno(CACHOEIRA_PICOS.x, CACHOEIRA_PICOS.z) }));
}

/** O segredo ainda não achado mais perto do dragão (até 12 m) que passa no `filtro`. */
function segredoPerto(estado, contexto, filtro) {
  if (!faseAtiva('D', contexto.faseAtual ?? FASE_ATIVA) || estado?.etapa !== 'jogando' || !estado.posicao) return null;
  let melhor = null;
  let menor = RAIO_ACAO_SEGREDO;
  for (const s of SEGREDOS_DADOS) {
    if (estado.segredos?.includes(s.id) || !filtro(s)) continue;
    const d = distanciaAteAgir(s, estado.posicao);
    if (d <= menor) {
      menor = d;
      melhor = s;
    }
  }
  return melhor;
}

/** Segredo ativo (Brasa / Gelo / Canto) pronto para acionar com E a até 12 m (prioridade 3 do E). */
export function segredoPertoParaAcao(estado, contexto = {}) {
  const s = segredoPerto(estado, contexto, q => q.modo === 'ativo' && segredoCumpreRequisito(q, estado));
  return s && { tipo: 'segredo', segredoId: s.id, poder: s.poder, rotulo: `E: ${s.verbo}` };
}

/**
 * Aviso perto de um segredo que ainda não dá para abrir (seção 1.11 e Apêndice A.3): falta o poder
 * (cadeado) ou falta anoitecer. O filhote não vê: ele ainda nem conheceu os amigos que ensinam.
 */
export function segredoBloqueadoPerto(estado, contexto = {}) {
  if ((estado?.dragao?.idade ?? 'filhote') === 'filhote') return null;
  const segredo = segredoPerto(estado, contexto, q => !segredoCumpreRequisito(q, estado));
  if (!segredo) return null;
  const { poder } = segredo;
  const temPoder = Boolean(estado.poderes?.includes?.(poder));
  return {
    segredo,
    poder,
    icone: temPoder ? '🌙' : '🔒',
    texto: temPoder ? AVISOS.segredoDeNoite : formatarFala(AVISOS.segredoSemPoder, { poder: NOMES_PODER_SEGREDO[poder] }),
  };
}

/** Ativa um segredo com E, registra no caderno e deixa a mudança no mundo para sempre. */
export function ativarSegredo(estado, id) {
  const s = SEGREDO_POR_ID[id];
  if (!segredoCumpreRequisito(s, estado) || estado.segredos?.includes(id)) {
    return { estado, eventos: [] };
  }
  const pos = posicaoDoSegredo(s);
  const p = estado.posicao;
  // O dragão vira para o segredo: o sopro vai para lá e a câmera mostra o que mudou
  const longe = p && Math.hypot(pos.x - p.x, pos.z - p.z) > 2;
  let proximo = {
    ...estado,
    segredos: [...(estado.segredos ?? []), id],
    cachoeiraCongelada: id === 'gruta-azul' ? true : estado.cachoeiraCongelada,
    posicao: longe
      ? { ...p, direcao: ((Math.atan2(pos.x - p.x, p.z - pos.z) * 180) / Math.PI + 360) % 360 }
      : p,
  };
  const eventos = [{ tipo: 'sopro', poder: s.poder, alvo: pos }];
  const r = descobrir(proximo, id, { dia: proximo.relogio?.dia ?? 1, quadrado: quadradoDe(pos.x, pos.z) });
  if (r.nova) {
    proximo = r.estado;
    eventos.push({ tipo: 'descoberta', id, entrada: r.entrada });
  }
  eventos.push({ tipo: 'segredo', id, segredo: s }, { tipo: 'salvar' });
  return { estado: proximo, eventos };
}
