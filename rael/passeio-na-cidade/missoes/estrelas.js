/**
 * missoes/estrelas.js — missão de pegar estrelas em fileira num beco sem saída
 * (seção 1.4, Etapa C5).
 *
 * Módulo puro: sem three, sem DOM.
 */
import { poseDoCarro } from '../animacoes.js';
import { MAPA, obterNo } from '../mapa.js';
import { sortearLugar } from '../sorteio.js';
import { frenteDoVeiculo } from '../veiculos.js';
import { registrarMissao } from './registro.js';

export const ESTRELAS_POR_NIVEL = Object.freeze({ curto: 3, medio: 4, longo: 5 });
export const CONTAGEM_FEMININA = Object.freeze(['Uma', 'Duas', 'Três', 'Quatro', 'Cinco']);
export const RAIO_COLETA_ESTRELA = 1.2;
export const RAIO_COLETA_ESTRELA_LIVRE = 1.6;

function mesmaAresta(a, b) {
  return Array.isArray(a) && Array.isArray(b)
    && ((a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]));
}

function pontoPertoDaAresta(x, z, aresta, mapa, margem) {
  if (!Array.isArray(aresta)) return false;
  const a = obterNo(aresta[0], mapa);
  const b = obterNo(aresta[1], mapa);
  if (!a || !b) return false;
  const abx = b.x - a.x;
  const abz = b.z - a.z;
  const len2 = abx * abx + abz * abz;
  const t = len2 > 1e-6 ? Math.max(0, Math.min(1, ((x - a.x) * abx + (z - a.z) * abz) / len2)) : 0;
  return Math.hypot(x - (a.x + abx * t), z - (a.z + abz * t)) <= margem;
}

export const missaoEstrelas = registrarMissao({
  tipo: 'estrelas',
  veiculos: ['carro'],
  familia: 'estrelas',
  // Medição com robô (20 sementes): média 12,3 s; com folga da criança: 45 s (Etapa E1).
  duracaoEstimada: 45,
  sorteiaLugar: true,
  prepararMissao: ({
    estado,
    mapa = MAPA,
    sortear = Math.random,
    historico = {},
    lugarForcado = null,
    ocupados = [],
  } = {}) => {
    const quantidade = ESTRELAS_POR_NIVEL[estado?.nivel] || 3;
    const recentes = (historico?.estrelas || []).slice(-1);
    let lugar = sortearLugar('estrelas', {
      estado,
      mapa,
      sortear,
      historico: { estrelas: recentes },
      lugarForcado,
      ocupados,
      quantidade,
    });
    if (!lugar && !lugarForcado) {
      lugar = sortearLugar('estrelas', { estado, mapa, sortear, historico: {}, ocupados, quantidade });
    }
    if (!lugar || !lugar.pontos?.length) return null;

    const pontos = lugar.pontos.slice(0, quantidade).map((p, indice) => ({
      x: p.x,
      z: p.z,
      pega: false,
      indice,
    }));

    return {
      tipo: 'estrelas',
      lugar,
      quantidade: pontos.length,
      pontos,
      pegas: 0,
      estavaNoBeco: false,
      preparada: true,
    };
  },
  texto: missao => `Pegar ${missao?.quantidade || 3} estrelas`,
  icone: () => 'estrela.svg',
  falaPedido: () => 'Tem estrelas na rua! Vamos pegar e contar!',
  falaAcerto: missao => {
    const n = missao?.quantidade || 3;
    const palavra = CONTAGEM_FEMININA[Math.max(0, Math.min(CONTAGEM_FEMININA.length - 1, n - 1))];
    return `${palavra} estrelas! Muito bem!`;
  },
  falaErro: () => null,
  alvoAtual: missao => {
    if (!missao?.pontos?.length || !missao?.lugar) return null;
    const proxima = missao.pontos.find(p => !p.pega);
    if (!proxima) return null;
    return {
      tipo: 'estrelas',
      id: missao.lugar.id,
      aresta: missao.lugar.aresta,
      parada: { x: proxima.x, z: proxima.z },
    };
  },
  paraEm: () => false,
  ehCerto: () => false,
  aoParar: () => null,
  avancar: (estado, missao, _dt, _entrada, mapa = MAPA) => {
    if (!missao?.pontos?.length || !missao?.lugar) return null;
    const pose = poseDoCarro(estado, mapa);
    const frente = frenteDoVeiculo(estado.veiculo || 'carro');
    const fx = pose.x - Math.sin(pose.rotacaoY) * frente;
    const fz = pose.z - Math.cos(pose.rotacaoY) * frente;

    const ehLivre = estado.direcao === 'livre';
    const trecho = estado.carro?.trecho;
    const noBeco = ehLivre
      ? pontoPertoDaAresta(pose.x, pose.z, missao.lugar.aresta, mapa, (mapa.meiaRua ?? 2.2) + 1.5)
      : Boolean(trecho && missao.lugar.aresta && mesmaAresta([trecho.de, trecho.para], missao.lugar.aresta));

    let pegas = missao.pegas || 0;
    let mudou = false;
    const eventos = [];
    const pontosAtualizados = missao.pontos.map(p => {
      if (p.pega) return p;
      const dist = ehLivre
        ? Math.min(Math.hypot(fx - p.x, fz - p.z), Math.hypot(pose.x - p.x, pose.z - p.z))
        : Math.hypot(fx - p.x, fz - p.z);
      const raioColeta = ehLivre ? RAIO_COLETA_ESTRELA_LIVRE : RAIO_COLETA_ESTRELA;
      if (dist <= raioColeta) {
        pegas += 1;
        mudou = true;
        eventos.push({
          tipo: 'estrelaPega',
          indice: p.indice,
          numero: pegas,
          total: missao.quantidade,
          x: p.x,
          z: p.z,
        });
        return { ...p, pega: true };
      }
      return p;
    });

    if (missao.estavaNoBeco && !noBeco && pegas > 0 && pegas < missao.quantidade) {
      eventos.push({ tipo: 'estrelasSaiuAntes', pegas, total: missao.quantidade });
    }

    if (!mudou && Boolean(missao.estavaNoBeco) === noBeco && eventos.length === 0) return null;

    const missaoAtualizada = {
      ...missao,
      pontos: pontosAtualizados,
      pegas,
      estavaNoBeco: noBeco,
    };
    const novasMissoes = estado.missoes.map((m, idx) => (idx === estado.indiceMissao ? missaoAtualizada : m));

    if (pegas >= missao.quantidade) {
      const feitos = {
        ...(estado.feitos || {}),
        estrelas: (estado.feitos?.estrelas || 0) + missao.quantidade,
      };
      return {
        estado: { ...estado, missoes: novasMissoes, feitos },
        eventos,
        cumprida: true,
        alvo: { tipo: 'estrelas', id: missao.lugar.id },
      };
    }

    return {
      estado: { ...estado, missoes: novasMissoes },
      eventos,
    };
  },
});
