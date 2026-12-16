/**
 * missoes/lavaRapido.js — missão de atravessar o pórtico do lava-rápido a 0,4x
 * da velocidade por 4 m, limpando o carrinho ao sair (seção 1.4, Etapa C6).
 *
 * Módulo puro: sem three, sem DOM.
 */
import { poseDoCarro } from '../animacoes.js';
import { MAPA } from '../mapa.js';
import { registrarMissao } from './registro.js';

export const MEIO_PORTICO = 2.0;
export const FATOR_VELOCIDADE_LAVAGEM = 0.4;

function mesmaAresta(a, b) {
  return Array.isArray(a) && Array.isArray(b)
    && ((a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]));
}

function dentroDoPortico(estado, mapa = MAPA) {
  const lava = mapa.lavaRapido;
  if (!lava) return false;
  if (estado?.direcao === 'livre') {
    const pose = poseDoCarro(estado, mapa);
    return Math.abs(pose.x - lava.x) <= (mapa.meiaRua ?? 2.2) && Math.abs(pose.z - lava.z) <= MEIO_PORTICO;
  }
  const trecho = estado?.carro?.trecho;
  if (!trecho || !mesmaAresta([trecho.de, trecho.para], lava.aresta)) return false;
  const pose = poseDoCarro(estado, mapa);
  return Math.abs(pose.z - lava.z) <= MEIO_PORTICO;
}

export const missaoLavaRapido = registrarMissao({
  tipo: 'lavaRapido',
  veiculos: ['carro', 'familia'],
  familia: 'lavaRapido',
  // Medição com robô (20 sementes): média 11,6 s; com folga da criança: 40 s (Etapa E1).
  duracaoEstimada: 40,
  noPertoDoAlvo: 'x-22z-22',
  prepararMissao: ({ mapa = MAPA } = {}) => (
    mapa.lavaRapido
      ? {
          tipo: 'lavaRapido',
          lugar: mapa.lavaRapido,
          entrou: false,
          direcaoEntrada: null,
          preparada: true,
        }
      : null
  ),
  aoPularPara: estado => ({ ...estado, sujo: true, lavando: false }),
  texto: () => 'Ir ao lava-rápido',
  icone: () => 'carro.svg',
  falaPedido: () => 'Vamos ao lava-rápido deixar o carro limpinho!',
  falaAcerto: () => 'Que carro limpinho e brilhante!',
  falaErro: () => null,
  alvoAtual: (missao, _estado, mapa = MAPA) => {
    const lava = missao?.lugar || mapa.lavaRapido;
    if (!lava) return null;
    if (missao?.entrou) {
      const zSaida = missao.direcaoEntrada === 'norte' ? lava.z - 3.2 : lava.z + 3.2;
      return {
        tipo: 'lavaRapido',
        id: lava.id || 'lava-rapido',
        aresta: lava.aresta,
        parada: { x: lava.x, z: zSaida },
      };
    }
    return {
      tipo: 'lavaRapido',
      id: lava.id || 'lava-rapido',
      aresta: lava.aresta,
      parada: { x: lava.x, z: lava.z },
    };
  },
  paraEm: () => false,
  ehCerto: () => false,
  aoParar: () => null,
  fatorVelocidade: (_missao, estado, mapa = MAPA) => (
    dentroDoPortico(estado, mapa) ? FATOR_VELOCIDADE_LAVAGEM : 1
  ),
  avancar: (estado, missao, _dt, _entrada, mapa = MAPA) => {
    const lava = missao?.lugar || mapa.lavaRapido;
    if (!lava) return null;
    const dentro = dentroDoPortico(estado, mapa);

    if (!missao.entrou && dentro) {
      const missaoAtualizada = {
        ...missao,
        entrou: true,
        direcaoEntrada: estado.carro?.direcao || 'sul',
      };
      const novasMissoes = estado.missoes.map((m, idx) => (idx === estado.indiceMissao ? missaoAtualizada : m));
      return {
        estado: { ...estado, missoes: novasMissoes, lavando: true },
        eventos: [{ tipo: 'lavandoComecou', lavaId: lava.id }],
      };
    }

    if (missao.entrou && !dentro) {
      const feitos = {
        ...(estado.feitos || {}),
        lavagens: (estado.feitos?.lavagens || 0) + 1,
      };
      return {
        estado: { ...estado, sujo: false, lavando: false, feitos },
        eventos: [{ tipo: 'carroLavado', lavaId: lava.id }],
        cumprida: true,
        alvo: { tipo: 'lavaRapido', id: lava.id || 'lava-rapido' },
      };
    }

    return null;
  },
  avancarLivre: (estado, _dt, mapa = MAPA) => {
    if (!mapa.lavaRapido) return null;
    const dentro = dentroDoPortico(estado, mapa);
    if (!estado.lavando && dentro) {
      return {
        estado: { ...estado, lavando: true },
        eventos: [{ tipo: 'lavandoComecou', lavaId: mapa.lavaRapido.id }],
      };
    }
    if (estado.lavando && !dentro) {
      return {
        estado: { ...estado, sujo: false, lavando: false },
        eventos: estado.sujo ? [{ tipo: 'carroLavado', lavaId: mapa.lavaRapido.id }] : [],
      };
    }
    return null;
  },
});
