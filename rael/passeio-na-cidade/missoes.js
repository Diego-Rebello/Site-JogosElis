/**
 * missoes.js — fachada de catálogo de missões, sorteio de passeios e falas do
 * Apêndice A para o Passeio na Cidade.
 *
 * Módulo puro: não importa three nem toca no DOM.
 */
import { MAPA } from './mapa.js';
import { CORES_BALAO } from './missoes/balao.js';
import './missoes/bandido.js';
import './missoes/buraco.js';
import './missoes/casa.js';
import './missoes/chave.js';
import './missoes/combustivel.js';
import './missoes/estrelas.js';
import './missoes/garagem.js';
import './missoes/incendio.js';
import './missoes/lama.js';
import './missoes/lavaRapido.js';
import { balaoJaNoCarro } from './missoes/levar.js';
import './missoes/loja.js';
import './missoes/obra.js';
import { montarModoParque } from './missoes/parque.js';
import './missoes/passageiro.js';
import './missoes/ponte.js';
import './missoes/portao.js';
import {
  NUMEROS_POR_EXTENSO, ehMesmoTipoDeMissao, listarTiposDeMissao, numeroNoComeco,
  numeroPorExtenso, registrarMissao, tipoDaMissao,
} from './missoes/registro.js';

export {
  CORES_BALAO,
  NUMEROS_POR_EXTENSO,
  balaoJaNoCarro,
  ehMesmoTipoDeMissao,
  listarTiposDeMissao,
  montarModoParque,
  numeroPorExtenso,
  registrarMissao,
  tipoDaMissao,
};

export const CASAS_CURTO = Object.freeze([1, 2, 3]);
export const CASAS_COMPLETO = Object.freeze([1, 2, 3, 4, 5]);
/** Quantos blocos o dino pula em cada passeio (seção 2.5): 1-2-3 no curto, 1 a 5 nos outros. */
export const BLOCOS_POR_NIVEL = Object.freeze({ curto: 3, medio: 5, longo: 5 });

export const FALAS_FIXAS = Object.freeze({
  convite: 'Vamos passear na cidade! Escolha o veículo e o passeio.',
  largada: 'Bi-bi! Vamos passear! Use as setas para dirigir.',
  ajuda: 'Siga as setinhas verdes!',
  semRua: 'Por aí não tem rua.',
});

function escolher(lista, sortear = Math.random) {
  const indice = Math.min(lista.length - 1, Math.max(0, Math.floor(sortear() * lista.length)));
  return lista[indice];
}

function embaralhar(lista, sortear = Math.random) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.min(i, Math.max(0, Math.floor(sortear() * (i + 1))));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function tirar(lista, sortear) {
  const escolhido = escolher(lista, sortear);
  lista.splice(lista.indexOf(escolhido), 1);
  return escolhido;
}

/**
 * Monta um passeio para o nível pedido (seção 2.5).
 * - curto: balão → casa → pulos (1-2-3) → garagem, ponte abaixada, portão aberto.
 * - médio: balão → casa → ponte → pulos (1 a 5) → garagem, ponte levantada.
 * - longo: [balão, casa, levar balão para a casa] sorteados → chave → ponte → portão → pulos
 *   (1 a 5) → garagem, ponte levantada e portão trancado. A chave fica por último na cidade
 *   porque a fala dela é “Achou a chave! Agora vamos até o portão.” e o caminho até o portão
 *   passa pela ponte.
 * Nunca repete cor de balão nem número de casa no mesmo passeio. Distrações (balões de
 * outra cor): curto 0, médio 1, longo 2. O Passeio livre não tem missões.
 */
export function montarPasseio(nivel = 'curto', sortear = Math.random) {
  if (nivel === 'livre') {
    return {
      nivel: 'livre',
      missoes: [],
      baloesVisiveis: [...CORES_BALAO],
      ponteBaixa: true,
      portaoAberto: true,
    };
  }

  const longo = nivel === 'longo';
  const coresLivres = [...CORES_BALAO];
  const numerosLivres = [...(nivel === 'curto' ? CASAS_CURTO : CASAS_COMPLETO)];

  const balao = { tipo: 'balao', cor: tirar(coresLivres, sortear) };
  const loja = { tipo: 'loja' };
  const entrega = { tipo: 'levar', origem: 'loja' };
  let daCidade = nivel === 'medio'
    ? [balao, loja, entrega, { tipo: 'estrelas' }]
    : [balao, loja, entrega];
  const coresDasMissoes = [balao.cor];
  if (longo) {
    const presente = {
      tipo: 'levar',
      item: 'balao',
      cor: tirar(coresLivres, sortear),
      numero: tirar(numerosLivres, sortear),
    };
    coresDasMissoes.push(presente.cor);
    daCidade = [
      balao,
      presente,
      loja,
      entrega,
      { tipo: 'estrelas' },
      { tipo: 'passageiro' },
      { tipo: 'lama' },
      { tipo: 'lavaRapido' },
      { tipo: 'chave' },
    ];
  }

  const quantidadeDistracoes = longo ? 2 : nivel === 'medio' ? 1 : 0;
  const distracoes = [];
  for (let i = 0; i < quantidadeDistracoes && coresLivres.length > 0; i += 1) {
    distracoes.push(tirar(coresLivres, sortear));
  }

  const ponteBaixa = nivel === 'curto';
  const portaoAberto = !longo;
  const missoes = [
    ...daCidade,
    ...(ponteBaixa ? [] : [{ tipo: 'ponte' }]),
    ...(portaoAberto ? [] : [{ tipo: 'portao' }]),
    { tipo: 'pulos', quantidade: BLOCOS_POR_NIVEL[nivel] ?? BLOCOS_POR_NIVEL.medio },
    { tipo: 'garagem' },
  ];

  return {
    nivel,
    missoes,
    baloesVisiveis: [...coresDasMissoes, ...distracoes],
    ponteBaixa,
    portaoAberto,
  };
}

/** Falas do semáforo (Apêndice A): espera, contagem um a um e a volta do verde. */
export const FALAS_SEMAFORO = Object.freeze({
  espera: 'Sinal vermelho! Vamos esperar.',
  contagem: Object.freeze(['Um…', 'dois…', 'três…']),
  verde: 'Verde! Pode ir!',
});

/**
 * Fala de pedido da missão (Apêndice A). Nos pulos, o bloco pedido é o próximo da
 * sequência: no começo é o “um” do Apêndice A; repetida no meio (🔊 ou lembrete), pede o
 * bloco que falta.
 */
export function falaDaMissao(missao, contexto = {}) {
  const def = tipoDaMissao(missao?.tipo);
  return def ? def.falaPedido(missao, contexto) : '';
}

/** Pulos — certo: só o número, a cada pouso (“Dois!”). */
export function falaDoPulo(numero) {
  return `${numeroNoComeco(numero)}!`;
}

/** Pulos — errado: “Esse é o quatro. Agora é o três!”. */
export function falaDePuloErrado(tocado, esperado) {
  return `Esse é o ${numeroPorExtenso(tocado)}. Agora é o ${numeroPorExtenso(esperado)}!`;
}

/**
 * Fala ao cumprir a missão (Apêndice A). Na missão “levar”, o alvo diz qual
 * das duas partes acabou: o balão (pegou) ou a casa (entregou).
 */
export function falaDeAcerto(missao, alvo = null, contexto = {}) {
  const def = tipoDaMissao(missao?.tipo);
  return def ? def.falaAcerto(missao, alvo, contexto) : '';
}

/** Fala gentil quando a criança para no alvo errado (Apêndice A). */
export function falaDeErro(missao, alvoErrado) {
  if (!missao || !alvoErrado) return '';
  const def = tipoDaMissao(missao.tipo);
  return def ? (def.falaErro(missao, alvoErrado) || '') : '';
}

/** Texto curto com algarismo para o cartão da missão na tela. */
export function textoDaMissao(missao) {
  if (!missao) return 'Passeio livre';
  const def = tipoDaMissao(missao.tipo);
  return def ? def.texto(missao) : 'Passeio na Cidade';
}

/**
 * Localiza o alvo do mapa correspondente à missão informada.
 */
export function alvoDaMissao(missao, mapa = MAPA, { baloesNoCarro = [], proximoBloco = 1, estado = null } = {}) {
  if (!missao || !mapa?.alvos) return null;
  const def = tipoDaMissao(missao.tipo);
  return def ? def.alvoAtual(missao, estado || { baloesNoCarro, blocos: { proximo: proximoBloco } }, mapa) : null;
}
