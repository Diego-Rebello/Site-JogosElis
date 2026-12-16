/**
 * missoes/lama.js — missão de passar por uma poça de lama (de passagem,
 * suja o carrinho e prepara o lava-rápido) (seção 1.4, Etapa C6).
 *
 * Módulo puro: sem three, sem DOM.
 */
import { poseDoCarro } from '../animacoes.js';
import { MAPA } from '../mapa.js';
import { sortearLugar } from '../sorteio.js';
import { registrarMissao } from './registro.js';

export const missaoLama = registrarMissao({
  tipo: 'lama',
  veiculos: ['carro', 'familia'],
  familia: 'lama',
  // Medição com robô (20 sementes): média 8,4 s; com folga da criança: 30 s (Etapa E1).
  duracaoEstimada: 30,
  sorteiaLugar: true,
  prepararMissao: ({
    estado,
    mapa = MAPA,
    sortear = Math.random,
    historico = {},
    lugarForcado = null,
    ocupados = [],
  } = {}) => {
    const recentes = (historico?.lama || []).slice(-1);
    let lugar = sortearLugar('lama', {
      estado,
      mapa,
      sortear,
      historico: { lama: recentes },
      lugarForcado,
      ocupados,
    });
    if (!lugar && !lugarForcado) {
      lugar = sortearLugar('lama', { estado, mapa, sortear, historico: {}, ocupados });
    }
    if (!lugar) return null;

    return {
      tipo: 'lama',
      lugar,
      preparada: true,
    };
  },
  texto: () => 'Passar na poça',
  icone: () => 'carro.svg',
  falaPedido: () => 'Olha uma poça de lama na rua!',
  falaAcerto: () => 'Ih! O carro ficou sujo de lama!',
  falaErro: () => null,
  alvoAtual: missao => (missao?.lugar
    ? {
        tipo: 'lama',
        id: missao.lugar.id,
        aresta: missao.lugar.aresta,
        parada: { x: missao.lugar.x, z: missao.lugar.z },
      }
    : null),
  paraEm: () => false,
  ehCerto: () => false,
  aoParar: () => null,
  avancar: (estado, missao, _dt, _entrada, mapa = MAPA) => {
    if (!missao?.lugar) return null;
    const pose = poseDoCarro(estado, mapa);
    const raio = missao.lugar.raio || 1.8;
    const dist = Math.hypot(pose.x - missao.lugar.x, pose.z - missao.lugar.z);
    if (dist > raio) return null;

    return {
      estado: { ...estado, sujo: true },
      eventos: [{
        tipo: 'carroSujou',
        pocaId: missao.lugar.id,
        x: missao.lugar.x,
        z: missao.lugar.z,
      }],
      cumprida: true,
      alvo: { tipo: 'lama', id: missao.lugar.id },
    };
  },
  avancarLivre: (estado, _dt, mapa = MAPA) => {
    if (estado.sujo || !mapa.pocas?.length) return null;
    const pose = poseDoCarro(estado, mapa);
    for (const poca of mapa.pocas) {
      const dist = Math.hypot(pose.x - poca.x, pose.z - poca.z);
      if (dist <= (poca.raio || 1.8)) {
        return {
          estado: { ...estado, sujo: true },
          eventos: [{ tipo: 'carroSujou', pocaId: poca.id, x: poca.x, z: poca.z }],
        };
      }
    }
    return null;
  },
});
