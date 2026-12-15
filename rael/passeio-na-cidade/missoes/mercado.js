/**
 * missoes/mercado.js — o Carro da família vai ao supermercado (P20, D3): estaciona na vaga número
 * N, o porta-malas abre e entram N sacolas, uma por toque, contando (“Uma!”, “Duas!”…).
 *
 * Módulo puro: sem three, sem DOM.
 */
import { avancarAcao, criarAcao } from '../acao.js';
import { MAPA } from '../mapa.js';
import { CONTAGEM_FEMININA } from './estrelas.js';
import { lugaresDaFamilia } from './familia-lugares.js';
import { numeroPorExtenso, registrarMissao } from './registro.js';

/** Maior número de vaga sorteado por nível (o mesmo número de sacolas, que o Rael conta). */
export const MAIOR_VAGA_POR_NIVEL = Object.freeze({ curto: 3, medio: 5, longo: 5 });

/** “Uma sacola”, “Três sacolas”: a contagem no feminino, com a primeira letra maiúscula. */
export function sacolasPorExtenso(n) {
  const palavra = CONTAGEM_FEMININA[Math.max(0, Math.min(CONTAGEM_FEMININA.length - 1, n - 1))];
  return `${palavra} ${n === 1 ? 'sacola' : 'sacolas'}`;
}

function vagaDoMercado(numero, mapa) {
  return lugaresDaFamilia(mapa).vagasDoMercado.find(v => v.numero === numero) || null;
}

/** Contorno: o porta-malas fica atrás, então a câmera da ação olha de trás e de cima. */
function enquadramentoDoPortaMalas(_missao, estado) {
  const c = estado?.carro || {};
  const rumo = c.rumo ?? 0;
  return {
    modo: 'rua',
    pontoAlvo: { x: (c.x ?? 0) + Math.sin(rumo) * 3.2, z: (c.z ?? 0) + Math.cos(rumo) * 3.2 },
    distanciaLateral: 1.6,
    distanciaFrontal: -4.6,
    altura: 3.4,
    alturaFoco: 0.7,
  };
}

export const missaoMercado = registrarMissao({
  tipo: 'mercado',
  veiculos: ['familia'],
  familia: 'familia',
  duracaoEstimada: 45,
  sorteiaLugar: true,
  enquadramentoDaAcao: enquadramentoDoPortaMalas,
  prepararMissao: ({ estado, mapa = MAPA, sortear = Math.random, lugarForcado = null } = {}) => {
    const vagas = lugaresDaFamilia(mapa).vagasDoMercado;
    if (!vagas.length) return null;
    const maior = Math.min(vagas.length, MAIOR_VAGA_POR_NIVEL[estado?.nivel] ?? MAIOR_VAGA_POR_NIVEL.medio);
    // `lugarForcado` (DEV `?lugar=3` ou `?lugar=vaga-mercado-3`) escolhe a vaga.
    const forcado = Number(String(lugarForcado ?? '').replace('vaga-mercado-', ''));
    const numero = Number.isInteger(forcado) && forcado >= 1 && forcado <= vagas.length
      ? forcado
      : 1 + Math.min(maior - 1, Math.floor(sortear() * maior));
    return { tipo: 'mercado', numero, lugar: vagaDoMercado(numero, mapa), preparada: true };
  },
  texto: missao => `Mercado: vaga ${missao.numero}`,
  icone: () => 'cidade/sacola.svg',
  falaPedido: missao => `Vamos ao supermercado! Estaciona na vaga número ${numeroPorExtenso(missao.numero)}!`,
  falaAcerto: missao => `${sacolasPorExtenso(missao.numero)} no porta-malas! Compras feitas!`,
  falaErro: (missao, alvoErrado) => {
    if (alvoErrado?.tipo !== 'vaga' || alvoErrado.estacionamento !== 'mercado') return null;
    return `Essa é a vaga número ${numeroPorExtenso(alvoErrado.numero)}. Procura a vaga número ${numeroPorExtenso(missao.numero)}!`;
  },
  alvoAtual: (missao, _estado, mapa = MAPA) => missao?.lugar || vagaDoMercado(missao?.numero, mapa),
  candidatos: (_missao, _estado, mapa = MAPA) => [...lugaresDaFamilia(mapa).vagasDoMercado],
  paraEm: (_missao, alvo) => alvo?.tipo === 'vaga' && alvo.estacionamento === 'mercado',
  ehCerto: (missao, alvo) => Boolean(alvo?.tipo === 'vaga' && alvo.estacionamento === 'mercado' && alvo.numero === missao?.numero),
  aoParar: (estado, missao, alvo) => ({
    estado: { ...estado, acao: criarAcao('sacolas', { total: missao.numero }) },
    eventos: [{ tipo: 'acaoPedida', acao: 'sacolas', missao, alvo }],
    cumprida: false,
    zerarAjuda: true,
  }),
  avancar: (estado, missao, dt, entrada) => {
    if (!estado.acao || estado.acao.acao !== 'sacolas') return null;
    const res = avancarAcao(estado.acao, dt, entrada);
    const concluiu = res.eventos.some(e => e.tipo === 'acaoConcluida');
    const feitos = concluiu
      ? { ...(estado.feitos || {}), sacolas: (estado.feitos?.sacolas || 0) + missao.numero }
      : estado.feitos;
    return {
      estado: { ...estado, acao: res.acao, feitos },
      eventos: res.eventos,
      cumprida: concluiu,
      alvo: concluiu ? missao.lugar : null,
    };
  },
});
