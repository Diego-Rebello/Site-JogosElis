/**
 * missoes/argolas.js — argolas no céu (P20, Etapa E5): um circuito de 5 a 8 argolas coloridas
 * sobre um lugar aberto (o lago da praia, o Parque do Dino ou o Aeroportinho). A próxima argola
 * brilha; passando por ela, a voz conta (“Uma! Duas!…”). Sem tempo. A altura das argolas é a
 * altura em que o helicóptero voa ali (a altura é automática), e passar conta pela distância na
 * horizontal: basta atravessar o círculo.
 *
 * Módulo puro: sem three, sem DOM.
 */
import { MAPA } from '../mapa.js';
import { alturaDesejada } from '../helicoptero.js';
import { criarSorteio } from '../sorteio.js';
import { mudarMissaoAtual, somarFeito } from './helicoptero-comum.js';
import { registrarMissao } from './registro.js';

/** Quantas argolas por nível (proposta: 5 a 8). */
export const ARGOLAS_POR_NIVEL = Object.freeze({ curto: 5, medio: 6, longo: 8, livre: 6 });
/** Passou: o centro do helicóptero a até 4,5 m do centro da argola, na horizontal. */
export const RAIO_DA_ARGOLA = 4.5;
/** O meio do helicóptero fica ~1 m acima do ponto de apoio dele. */
const MEIO_DO_HELICOPTERO = 1;

export const CORES_DAS_ARGOLAS = Object.freeze([0xe8333a, 0xffcc1f, 0x2fbf5a, 0x2f80ed, 0xff8a3d, 0xb07cff, 0xff6fa8, 0x22c7c7]);

const CONTAGEM = Object.freeze(['Uma', 'Duas', 'Três', 'Quatro', 'Cinco', 'Seis', 'Sete', 'Oito']);
const POR_EXTENSO = Object.freeze(['', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito']);

/** Circuitos: elipses sobre lugares abertos (sem prédio alto no caminho). */
export const CIRCUITOS = Object.freeze([
  Object.freeze({ id: 'praia', nome: 'em cima do lago da praia', x: 91, z: 56, rx: 30, rz: 8 }),
  Object.freeze({ id: 'parque', nome: 'em cima do Parque do Dino', x: 0, z: 40, rx: 30, rz: 14 }),
  Object.freeze({ id: 'aeroporto', nome: 'em cima do Aeroportinho', x: -92, z: 48, rx: 30, rz: 10 }),
]);

export const FALAS_ARGOLAS = Object.freeze({
  pedido: (n, circuito) => `Argolas no céu ${circuito.nome}! Passa por dentro das ${POR_EXTENSO[n]} argolas!`,
  conta: numero => `${CONTAGEM[numero - 1] || numero}!`,
  acerto: n => `Passou por todas as ${POR_EXTENSO[n]} argolas! Que piloto!`,
});

/**
 * As argolas do circuito, na ordem (sentido anti-horário), cada uma virada para a próxima
 * (`rumo`, como o do helicóptero) e na altura em que ele voa ali seguindo o circuito.
 */
export function argolasDoCircuito(circuito, n, mapa = MAPA) {
  const argolas = [];
  for (let i = 0; i < n; i += 1) {
    const a = Math.PI / 2 + (i * 2 * Math.PI) / n;
    const x = circuito.x + Math.cos(a) * circuito.rx;
    const z = circuito.z + Math.sin(a) * circuito.rz;
    // Tangente (sentido em que o ângulo cresce) → rumo: frente em −z, rumo = atan2(−dx, −dz).
    const tx = -Math.sin(a) * circuito.rx;
    const tz = Math.cos(a) * circuito.rz;
    const rumo = Math.atan2(-tx, -tz);
    const y = alturaDesejada({ x, z, rumo, velocidade: 9, banda: 'medio' }, mapa) + MEIO_DO_HELICOPTERO;
    argolas.push({ x, z, y, rumo, cor: CORES_DAS_ARGOLAS[i % CORES_DAS_ARGOLAS.length], numero: i + 1 });
  }
  return argolas;
}

export const missaoArgolas = registrarMissao({
  tipo: 'argolas',
  veiculos: ['helicoptero'],
  familia: 'trabalho',
  duracaoEstimada: 60,
  voa: true,
  sorteiaLugar: true,
  prepararMissao: ({ estado, mapa = MAPA, sortear = Math.random, historico = {}, lugarForcado = null } = {}) => {
    const n = ARGOLAS_POR_NIVEL[estado?.nivel] ?? ARGOLAS_POR_NIVEL.curto;
    let circuito = lugarForcado ? CIRCUITOS.find(c => c.id === lugarForcado) : null;
    if (!circuito) {
      const recentes = new Set(historico?.argolas || []);
      const livres = CIRCUITOS.filter(c => !recentes.has(c.id));
      circuito = criarSorteio(sortear).escolher(livres.length ? livres : CIRCUITOS);
    }
    return {
      tipo: 'argolas',
      lugar: { id: circuito.id, tipo: 'circuito', nome: circuito.nome, x: circuito.x, z: circuito.z, y: 0 },
      argolas: argolasDoCircuito(circuito, n, mapa),
      proxima: 0,
      preparada: true,
    };
  },
  texto: missao => `Argolas ${missao?.proxima || 0}/${missao?.argolas?.length || 0}`,
  icone: () => 'cidade/argola.svg',
  falaPedido: missao => FALAS_ARGOLAS.pedido(missao?.argolas?.length || 5, missao?.lugar || { nome: '' }),
  falaAcerto: missao => FALAS_ARGOLAS.acerto(missao?.argolas?.length || 5),
  falaErro: () => null,
  alvoAtual: missao => {
    const a = missao?.argolas?.[missao.proxima || 0];
    return a ? { id: `argola-${a.numero}`, tipo: 'argola', x: a.x, z: a.z, y: a.y } : null;
  },
  paraEm: () => false,
  ehCerto: () => false,
  aoParar: () => null,
  avancar: (estado, missao) => {
    const carro = estado.carro || {};
    const i = missao?.proxima || 0;
    const a = missao?.argolas?.[i];
    if (!a || carro.fase !== 'voando') return null;
    if (Math.hypot(carro.x - a.x, carro.z - a.z) > RAIO_DA_ARGOLA) return null;
    const evento = { tipo: 'argolaPassou', numero: a.numero, total: missao.argolas.length, missao };
    if (i + 1 >= missao.argolas.length) {
      return {
        estado: { missoes: mudarMissaoAtual(estado, { proxima: i + 1 }), feitos: somarFeito(estado, 'argolas') },
        eventos: [evento],
        cumprida: true,
        alvo: { id: `argola-${a.numero}`, tipo: 'argola', x: a.x, z: a.z, y: a.y },
      };
    }
    return { estado: { missoes: mudarMissaoAtual(estado, { proxima: i + 1 }) }, eventos: [evento], cumprida: false };
  },
  visualDoHelicoptero: missao => {
    if (!missao?.argolas) return {};
    const proxima = missao.proxima || 0;
    return {
      desenhos: missao.argolas.map((a, i) => ({
        chave: `argola-${i}`,
        tipo: 'argola',
        ...a,
        estado: i < proxima ? 'passou' : i === proxima ? 'proxima' : 'depois',
      })),
    };
  },
});
