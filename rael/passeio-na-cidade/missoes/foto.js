/**
 * missoes/foto.js — foto da cidade (P20, Etapa E5): voar até um marco (o farol, a torre do
 * relógio, a roda-gigante…), parar perto olhando para ele e tirar a foto com um toque. A foto
 * (o marco) fica guardada nas marcas do Passeio (`fotos`), para a página do álbum.
 *
 * Módulo puro: sem three, sem DOM.
 */
import { MARCOS } from '../bairros-conteudo.js';
import { MAPA } from '../mapa.js';
import { alturaDoChaoEm } from '../helicoptero.js';
import { criarSorteio } from '../sorteio.js';
import { avancarAcaoNoAr, mudarMissaoAtual, pedirAcaoNoAr } from './helicoptero-comum.js';
import { registrarMissao } from './registro.js';

/** Perto do marco: entre 8 e 40 m dele, na horizontal. */
export /** O marco sorteado fica a mais disto do helicóptero (senão a foto sai sem voar). */
const MARCO_LONGE = 45;
const DISTANCIA_DA_FOTO = Object.freeze({ min: 8, max: 40 });
/** Olhando para ele: a frente do helicóptero a até 50° da direção do marco. */
export const ANGULO_DA_FOTO = (50 * Math.PI) / 180;
const VELOCIDADE_PARADO = 1.6;

/** Artigo de cada marco (“do farol”, “da torre do relógio”). */
const FEMININOS = new Set(['torreDoRelogio', 'rodaGigante', 'caixaDaguaAlta', 'torreDeControle']);

export function nomeDoMarcoCom(marco, preposicao = 'de') {
  const fem = FEMININOS.has(marco?.tipo);
  const artigo = preposicao === 'de' ? (fem ? 'da' : 'do') : (fem ? 'a' : 'o');
  return `${artigo} ${marco?.nome || 'marco'}`;
}

export const FALAS_FOTO = Object.freeze({
  pedido: marco => `Vamos tirar uma foto ${nomeDoMarcoCom(marco)}! Voa até lá e para pertinho, olhando para ele.`,
  vira: marco => `Vira o helicóptero para ${nomeDoMarcoCom(marco, 'para')}!`,
  pronto: 'Que vista! Aperta o botão da foto!',
  acerto: marco => `Clique! Que foto bonita ${nomeDoMarcoCom(marco)}! Ela vai para o álbum.`,
});

/** Os marcos da cidade grande, com a altura do topo (para a seta e o anel). */
export function marcosDaCidade(mapa = MAPA) {
  return Object.entries(MARCOS).map(([area, m]) => ({
    id: `marco-${m.tipo}`,
    tipo: m.tipo,
    area,
    nome: m.nome,
    x: m.x,
    z: m.z,
    y: alturaDoChaoEm(m.x, m.z, mapa, 0.5),
  }));
}

function diferencaAngulo(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d <= -Math.PI) d += 2 * Math.PI;
  return Math.abs(d);
}

/** O helicóptero está num bom lugar para a foto? `{ perto, olhando }`. */
export function posicaoParaAFoto(carro, marco) {
  const dx = marco.x - carro.x;
  const dz = marco.z - carro.z;
  const d = Math.hypot(dx, dz);
  const perto = carro.fase === 'voando' && d >= DISTANCIA_DA_FOTO.min && d <= DISTANCIA_DA_FOTO.max
    && Math.abs(carro.velocidade || 0) <= VELOCIDADE_PARADO;
  const olhando = diferencaAngulo(Math.atan2(-dx, -dz), carro.rumo || 0) <= ANGULO_DA_FOTO;
  return { perto, olhando, distancia: d };
}

export const missaoFoto = registrarMissao({
  tipo: 'foto',
  veiculos: ['helicoptero'],
  familia: 'trabalho',
  duracaoEstimada: 45,
  voa: true,
  sorteiaLugar: true,
  prepararMissao: ({ estado = null, mapa = MAPA, sortear = Math.random, historico = {}, lugarForcado = null } = {}) => {
    const marcos = marcosDaCidade(mapa);
    let marco = lugarForcado ? marcos.find(m => m.id === lugarForcado || m.tipo === lugarForcado) : null;
    if (!marco) {
      // Longe de onde ele está: a torre de controle, do lado do heliporto, saía na hora.
      const carro = estado?.carro;
      const longe = carro
        ? marcos.filter(m => Math.hypot(m.x - carro.x, m.z - carro.z) > MARCO_LONGE)
        : marcos;
      const opcoes = longe.length ? longe : marcos;
      const recentes = new Set(historico?.foto || []);
      const livres = opcoes.filter(m => !recentes.has(m.id));
      marco = criarSorteio(sortear).escolher(livres.length ? livres : opcoes);
    }
    return { tipo: 'foto', lugar: marco, preparada: true };
  },
  texto: missao => `Foto ${nomeDoMarcoCom(missao?.lugar)}`,
  icone: () => 'cidade/camera.svg',
  falaPedido: missao => FALAS_FOTO.pedido(missao?.lugar),
  falaAcerto: missao => FALAS_FOTO.acerto(missao?.lugar),
  falaErro: () => null,
  alvoAtual: missao => missao?.lugar || null,
  paraEm: () => false,
  ehCerto: () => false,
  aoParar: () => null,
  avancar: (estado, missao, dt, entrada) => {
    const carro = estado.carro || {};
    const marco = missao?.lugar;
    if (!marco) return null;
    if (estado.acao?.acao === 'foto') {
      const res = avancarAcaoNoAr(estado, dt, entrada);
      if (!res.concluiu) return { estado: { acao: res.acao }, eventos: res.eventos, cumprida: false };
      const fotos = [...new Set([...(estado.feitos?.fotos || []), marco.tipo])];
      return {
        estado: { acao: null, feitos: { ...(estado.feitos || {}), fotos } },
        eventos: res.eventos,
        cumprida: true,
        alvo: marco,
      };
    }
    const { perto, olhando } = posicaoParaAFoto(carro, marco);
    if (!perto) return null;
    if (!olhando) {
      if (missao.avisouVirar) return null;
      return {
        estado: { missoes: mudarMissaoAtual(estado, { avisouVirar: true }) },
        eventos: [{ tipo: 'viraParaOMarco', missao, marco }],
        cumprida: false,
      };
    }
    return pedirAcaoNoAr(estado, missao, 'foto', marco, {}, { total: 1 });
  },
  visualDoHelicoptero: () => ({}),
});
