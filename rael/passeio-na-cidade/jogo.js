/**
 * jogo.js — estado e regras puras do movimento do carrinho, missões,
 * paradas automáticas, semáforo, ponte, chave e portão, pulos do dino no parque,
 * ajuda por tentativas e inatividade.
 *
 * Não importa three nem toca no DOM.
 */
import {
  DIRECOES_DA_TELA, MAPA, NO_GARAGEM, NO_LARGADA, NO_PARQUE, caminhoMaisCurto, ehNoDePassagem,
  obterAresta, obterNo, saidasDoNo,
} from './mapa.js';
import { duracaoCaminhadaDino, estaNaCurva } from './animacoes.js';
import {
  CORES_BALAO, alvoDaMissao, ehMesmoTipoDeMissao, montarDiaDaFamilia, montarModoParque, montarPasseio, tipoDaMissao,
} from './missoes.js';
import { DURACAO_FESTA_DINO, DURACAO_PULO_DINO, numeroDoBloco } from './parque/pulos.js';
import { obterBrincadeira, sortearDaBrincadeira } from './parque/registro.js';
import { geradorComSemente } from './sorteio.js';
import {
  ehCarroDePasseio, ehVeiculoDeTrabalho, ehVeiculoQueVoa, frenteDoVeiculo, montarPlantao, traseiraDoVeiculo,
} from './veiculos.js';
import { criarEstadoHelicoptero, passoDoHelicoptero } from './helicoptero.js';
import { socorroTravaOCarro } from './missoes/socorro.js';
import { prenderBandido } from './missoes/bandido.js';
import { criarEstadoDirecao, diferencaAngular, passoDaDirecao } from './direcao.js';
import { pontoDeRuaMaisPerto } from './colisao.js';
import {
  DISTANCIA_PEGA_BANDIDO_LIVRE,
  aneisDaMissao,
  avancarEncaixe,
  candidatosDoMapaComBaloes,
  criarEncaixe,
  criarEncaixeBandido,
  detectarChegadaNoAnel,
  distanciaDeParadaDoAlvo as distanciaDeParadaDoAlvoBase,
  obstaculosVivosDaMissao,
  poseCanonicoDoAlvo,
  posicaoMundialDoBandido,
} from './chegada.js';
import { calcularRotaLivre } from './navegacao.js';

export { DURACAO_FESTA_DINO, DURACAO_PULO_DINO };

/**
 * Modo Parque do Dino (revisão da Fase D, 2026-11-30): depois de cada brincadeira, a câmera fica
 * na estação por este tempo (a voz diz a fala do fim e o pedido da próxima); depois o dino anda
 * até a estação seguinte (`duracaoCaminhadaDino`) e só então a brincadeira começa a valer.
 */
export const DURACAO_FESTA_PARQUE = 3.0;
/** Silêncio antes de o dino músico mostrar as notas: na 1ª brincadeira e depois da caminhada. */
export const ESPERA_MUSICA_LARGADA_PARQUE = 4.5;
export const ESPERA_MUSICA_DEPOIS_DA_CAMINHADA = 1.0;

export const VELOCIDADE_POR_NIVEL = Object.freeze({
  curto: 4.0,
  medio: 4.5,
  longo: 5.0,
  livre: 4.5,
});

export const TEMPO_ACELERACAO = 0.4;
export const FATOR_MEIA_VOLTA = 0.4;
export const TEMPO_INATIVIDADE_FALA = 12;
export const TEMPO_INATIVIDADE_AJUDA = 24;

/** Ciclo do semáforo em segundos (Etapa 5): vermelho 3, verde 6, amarelo 1. */
export const CICLO_SEMAFORO = Object.freeze({ verde: 6, amarelo: 1, vermelho: 3 });
/** Espera na linha de pare: sempre exatamente 3 s depois que o carro para (nunca mais). */
export const ESPERA_NO_SINAL = 3;
/** A que distância da linha de pare a voz avisa “Sinal vermelho! Vamos esperar.”. */
export const DISTANCIA_AVISO_SINAL = 10;
/** Tempo reservado para a frase do aviso antes do “Um…”; encurta a contagem se faltar. */
export const TEMPO_FALA_AVISO = 2;
export const DURACAO_PONTE = 1.2;
export const DURACAO_PORTAO = 1.2;

const PROXIMA_COR = Object.freeze({ verde: 'amarelo', amarelo: 'vermelho', vermelho: 'verde' });
// Folga além da distância de freio: perto assim da linha, o verde não troca (não dá para frear).
const FOLGA_COMPROMISSO = 0.6;
// Do centro do carro ao para-choque da frente (2,35 m × escala 1,2, Apêndice B) e uma folga:
// no sinal o carro para com a frente na linha de pare, não com o meio.
export const FRENTE_DO_CARRO = frenteDoVeiculo('carro');

const SETA_POR_DIRECAO = Object.freeze({
  sul: 'cima',
  norte: 'baixo',
  leste: 'esquerda',
  oeste: 'direita',
});

const SETA_OPOSTA = Object.freeze({
  cima: 'baixo',
  baixo: 'cima',
  esquerda: 'direita',
  direita: 'esquerda',
});

function comprimentoEntreNos(idDe, idPara, mapa) {
  const a = obterNo(idDe, mapa);
  const b = obterNo(idPara, mapa);
  return Math.hypot(b.x - a.x, b.z - a.z);
}

function distanciaNoTrecho(ponto, de, para, mapa) {
  const noDe = obterNo(de, mapa);
  const noPara = obterNo(para, mapa);
  if (!noDe || !noPara) return 0;
  const dx = noPara.x - noDe.x;
  const dz = noPara.z - noDe.z;
  const comp = Math.hypot(dx, dz);
  if (comp < 1e-6) return 0;
  return ((ponto.x - noDe.x) * dx + (ponto.z - noDe.z) * dz) / comp;
}

function arestaIgual(aresta, de, para) {
  return Array.isArray(aresta)
    && ((aresta[0] === de && aresta[1] === para) || (aresta[0] === para && aresta[1] === de));
}

/** O que impede de passar por uma aresta agora: 'ponte' levantada, 'portao' trancado ou null. */
function bloqueioDaAresta(aresta, brinquedos) {
  if (aresta?.ponte && !brinquedos?.ponte?.baixa) return 'ponte';
  if (aresta?.portao && !brinquedos?.portao?.aberto) return 'portao';
  return null;
}

/** Saídas de um nó que estão abertas agora, e o motivo das que existem mas estão fechadas. */
function saidasLivres(id, brinquedos, mapa) {
  const saidas = saidasDoNo(id, mapa);
  const livres = { ...saidas };
  const bloqueios = {};
  for (const seta of Object.keys(saidas)) {
    const motivo = saidas[seta] ? bloqueioDaAresta(saidas[seta].aresta, brinquedos) : null;
    if (motivo) {
      livres[seta] = null;
      bloqueios[seta] = motivo;
    }
  }
  return { livres, bloqueios };
}

/** Como `proximoNoDeDecisao`, mas a ponte levantada e o portão trancado também param o carro. */
function proximaDecisao(id, seta, brinquedos, mapa) {
  let atual = id;
  for (let passos = 0; passos < 64 && ehNoDePassagem(atual, mapa); passos += 1) {
    const saida = saidasDoNo(atual, mapa)[seta];
    if (!saida || bloqueioDaAresta(saida.aresta, brinquedos)) break;
    atual = saida.no;
  }
  return atual;
}

const LINHAS_POR_MAPA = new WeakMap();

/**
 * Linha de pare do semáforo no eixo da rua: o trecho do grafo onde ela fica, onde o centro
 * do carro para (`distancia`, contada do nó de onde vêm os carros, já com a frente do carro
 * descontada) e o sentido que o semáforo controla. O semáforo olha
 * para quem chega (rotacaoY π = de frente para o norte), então controla quem vai para o sul.
 */
export function linhaDoSemaforo(mapa = MAPA, veiculo = 'carro') {
  let porVeiculo = LINHAS_POR_MAPA.get(mapa);
  if (!porVeiculo) {
    porVeiculo = new Map();
    LINHAS_POR_MAPA.set(mapa, porVeiculo);
  }
  const frente = frenteDoVeiculo(veiculo);
  const chave = `${veiculo}:${frente}`;
  if (porVeiculo.has(chave)) return porVeiculo.get(chave);
  let linha = null;
  const { semaforo } = mapa;
  if (semaforo?.linhaDePare) {
    const frenteX = Math.round(Math.sin(semaforo.rotacaoY || 0));
    const frenteZ = Math.round(Math.cos(semaforo.rotacaoY || 0));
    const sentido = Object.keys(DIRECOES_DA_TELA).find(
      seta => DIRECOES_DA_TELA[seta].dx === -frenteX && DIRECOES_DA_TELA[seta].dz === -frenteZ,
    );
    const vertical = frenteX === 0;
    const eixo = vertical
      ? mapa.ruasX.reduce((m, x) => (Math.abs(x - semaforo.linhaDePare.x) < Math.abs(m - semaforo.linhaDePare.x) ? x : m))
      : mapa.ruasZ.reduce((m, z) => (Math.abs(z - semaforo.linhaDePare.z) < Math.abs(m - semaforo.linhaDePare.z) ? z : m));
    const ponto = vertical ? { x: eixo, z: semaforo.linhaDePare.z } : { x: semaforo.linhaDePare.x, z: eixo };
    const vetor = DIRECOES_DA_TELA[sentido];
    for (const aresta of mapa.arestas) {
      for (const [de, para] of [[aresta.de, aresta.para], [aresta.para, aresta.de]]) {
        const a = mapa.nos[de];
        const b = mapa.nos[para];
        if (Math.sign(b.x - a.x) !== vetor.dx || Math.sign(b.z - a.z) !== vetor.dz) continue;
        const dentro = vertical
          ? Math.abs(a.x - ponto.x) < 1e-6 && ponto.z >= Math.min(a.z, b.z) && ponto.z <= Math.max(a.z, b.z)
          : Math.abs(a.z - ponto.z) < 1e-6 && ponto.x >= Math.min(a.x, b.x) && ponto.x <= Math.max(a.x, b.x);
        if (dentro && !linha) {
          linha = Object.freeze({
            de,
            para,
            direcao: vetor.direcao,
            ponto: Object.freeze(ponto),
            distancia: Math.max(0, Math.hypot(ponto.x - a.x, ponto.z - a.z) - frente),
          });
        }
      }
    }
  }
  porVeiculo.set(chave, linha);
  return linha;
}

/** Distância do carro em movimento até a linha de pare à frente (Infinity se não vai até ela). */
function distanciaAteLinha(carro, linha, mapa) {
  if (!linha || !carro.trecho || carro.direcao !== linha.direcao) return Infinity;
  const { de, para, distancia, comprimento } = carro.trecho;
  if (de === linha.de && para === linha.para) {
    const d = linha.distancia - distancia;
    return d >= -1e-4 ? Math.max(0, d) : Infinity;
  }
  if (para === linha.de && ehNoDePassagem(para, mapa)) {
    return Math.max(0, comprimento - distancia) + linha.distancia;
  }
  return Infinity;
}

function alvoCompativelComMissao(alvo, missao, estado) {
  const def = tipoDaMissao(missao?.tipo);
  return def ? Boolean(def.paraEm(missao, alvo, estado)) : false;
}

function alvoEhCerto(alvo, missao, estado) {
  const def = tipoDaMissao(missao?.tipo);
  return def ? Boolean(def.ehCerto(missao, alvo, estado)) : false;
}

/** Devolve a missão ativa no momento, ou null se o passeio acabou ou é livre. */
export function missaoAtualDe(estado) {
  if (!estado || estado.concluido) return null;
  return estado.missoes?.[estado.indiceMissao] || null;
}

/** Alvo do mapa para onde a missão atual manda ir agora (no “balão para a casa”, a parte certa). */
export function alvoAtualDe(estado, mapa = MAPA) {
  const missao = missaoAtualDe(estado);
  const def = tipoDaMissao(missao?.tipo);
  if (def && !mapa?.alvos?.length) return null;
  if (def && missao?.lugar) {
    return def.alvoAtual(missao, estado, mapa);
  }
  return alvoDaMissao(missao, mapa, {
    baloesNoCarro: estado?.baloesNoCarro || [],
    proximoBloco: estado?.brincadeira?.proximo || estado?.blocos?.proximo || 1,
    estado,
  });
}

/** O carro está parado num nó ao lado da ponte levantada (é quando aparece “Baixar a ponte”). */
export function carroNaCabeceiraDaPonte(estado, mapa = MAPA) {
  if (estado?.direcao === 'livre') {
    if (!mapa?.ponte || !mapa?.alavanca || estado.ponte?.baixa || estado.ponte?.descendo || estado.ponte?.subindo) {
      return false;
    }
    const cx = estado.carro?.x ?? 0;
    const cz = estado.carro?.z ?? 0;
    // Nas duas cabeceiras, como no trilho: do lado do parque também dá para baixar a ponte.
    if (!mapa.rio || Math.abs(cx - mapa.ponte.x) > (mapa.meiaRua ?? 2.2) + 2) return false;
    const naNorte = cz < mapa.rio.norte && cz >= mapa.rio.norte - 6;
    const naSul = cz > mapa.rio.sul && cz <= mapa.rio.sul + 6;
    return naNorte || naSul;
  }
  const no = estado?.carro?.no;
  if (!no || estado.ponte?.baixa || estado.ponte?.descendo || estado.ponte?.subindo) return false;
  return Object.values(saidasDoNo(no, mapa)).some(saida => saida?.aresta?.ponte);
}

/** O carro está andando (ou parado) em cima do trecho da ponte. */
function carroSobreAPonte(estado, mapa) {
  if (estado?.direcao === 'livre') {
    if (!mapa?.ponte || !mapa?.rio) return false;
    const cx = estado.carro?.x ?? 0;
    const cz = estado.carro?.z ?? 0;
    return Math.abs(cx - mapa.ponte.x) <= (mapa.meiaRua ?? 2.2) + 0.3
      && cz >= mapa.rio.norte - 0.5
      && cz <= mapa.rio.sul + 0.5;
  }
  const trecho = estado?.carro?.trecho;
  return Boolean(trecho && obterAresta(trecho.de, trecho.para, mapa)?.ponte);
}

/**
 * A alavanca funciona agora? Com a ponte levantada: na missão da ponte ou no Passeio livre.
 * Com a ponte baixa: só no Passeio livre (levanta de novo, como brinquedo) e nunca com o
 * carro em cima dela. Enquanto a ponte se move, não.
 */
export function alavancaAtiva(estado, mapa = MAPA) {
  if (!estado || estado.concluido || estado.ponte?.descendo || estado.ponte?.subindo) return false;
  // Núcleo P17: ponte
  if (!estado.ponte?.baixa) return missaoAtualDe(estado)?.tipo === 'ponte' || estado.nivel === 'livre';
  return estado.nivel === 'livre' && !carroSobreAPonte(estado, mapa);
}

/** O carro está parado na entrada do parque, ao lado dos blocos. */
export function carroNoParque(estado) {
  return estado?.carro?.no === NO_PARQUE || estado?.modo === 'parque';
}

/**
 * É a vez do dino (a câmera vai para os blocos)? Na missão do parque, depois que o carro
 * estacionou; no modo Parque do Dino, o tempo todo; no Passeio livre, enquanto o carro está parado na entrada do parque.
 */
export function vezDoDino(estado) {
  if (!estado || estado.concluido) return false;
  if (estado.modo === 'parque') return true;
  if (estado.nivel === 'livre') return carroNoParque(estado);
  const missao = missaoAtualDe(estado);
  const ativo = estado.brincadeira ? estado.brincadeira.ativo : estado.blocos?.ativo;
  return Boolean(ativo) && Boolean(tipoDaMissao(missao?.tipo)?.estacionaNoParque);
}

/** Os blocos do parque respondem ao toque agora? Só na vez do dino. */
export function blocosTocaveis(estado, _mapa = MAPA) {
  // Entre duas brincadeiras do modo Parque do Dino (festa e caminhada) nada responde ao toque.
  if (estado?.intervaloParque) return false;
  return vezDoDino(estado);
}

function espelharBlocos(brincadeira, base = {}) {
  if (!brincadeira) return base;
  return {
    ativo: Boolean(brincadeira.ativo),
    proximo: brincadeira.proximo ?? 1,
    emCima: brincadeira.emCima ?? 0,
    pulo: brincadeira.pulo ? { ...brincadeira.pulo } : null,
  };
}

/** Cria o estado inicial do passeio com o carro parado na largada, virado para o sul. */
export function criarEstadoInicial({
  nivel = 'curto',
  modo = 'passeio',
  veiculo = 'carro',
  corDaFamilia = null,
  direcao = 'trilho',
  aceleradorAuto = 'padrao',
  nivelAjudas = null,
  mapa = MAPA,
  missoes = [],
  baloesVisiveis = null,
  baloesLugares = null,
  ponteBaixa = true,
  portaoAberto = true,
  noInicial = NO_LARGADA,
  semente = 0,
  historico = {},
} = {}) {
  const ehLivre = direcao === 'livre';
  return {
    nivel,
    modo,
    veiculo,
    // Só o carro da família tem cor (P20, D1): os outros estados ficam iguais aos de antes.
    ...(veiculo === 'familia' ? { corDaFamilia: corDaFamilia || 'vermelho' } : {}),
    ...(ehLivre ? {
      direcao: 'livre',
      aceleradorAuto,
      nivelAjudas: nivelAjudas || nivel,
    } : {}),
    // Semente das brincadeiras do parque (sortearDaBrincadeira), tirada do sorteio do passeio.
    semente,
    missoes: Array.isArray(missoes) ? missoes.map(m => ({ ...m })) : [],
    indiceMissao: 0,
    tentativas: 0,
    ajudaVisivel: false,
    baloesVisiveis: Array.isArray(baloesVisiveis) ? [...baloesVisiveis] : [...CORES_BALAO],
    baloesLugares: baloesLugares && typeof baloesLugares === 'object' ? { ...baloesLugares } : null,
    carro: {
      no: ehLivre ? null : noInicial,
      trecho: null,
      direcao: 'sul',
      velocidade: 0,
      pedido: null,
      distanciaTotal: 0,
      paradoNoAlvo: null,
      alvoIgnorado: null,
      setaRetidaAoParar: null,
      paradoNoSinal: false,
      // O helicóptero (P20, Fase E) começa pousado no heliporto, com o estado do voo.
      ...(ehLivre ? (ehVeiculoQueVoa(veiculo) ? criarEstadoHelicoptero(mapa) : criarEstadoDirecao(mapa)) : {}),
    },
    // Começa verde: o primeiro toque na largada já passa pelo cruzamento.
    semaforo: { cor: 'verde', tempo: 0, avisado: false, tempoAviso: 0, espera: null },
    ponte: { baixa: ponteBaixa, progresso: ponteBaixa ? 1 : 0, descendo: false, subindo: false },
    portao: { aberto: portaoAberto, comChave: false, progresso: portaoAberto ? 1 : 0, abrindo: false },
    baloesNoCarro: [],
    baloesEntregues: [],
    itens: [],
    passageiro: null,
    sujo: false,
    lavando: false,
    // emCima: bloco onde o dino está (0 = no chão); pulo: { de, para, tempo, duracao, festa }.
    blocos: { ativo: false, proximo: 1, emCima: 0, pulo: null },
    brincadeira: null,
    // Modo Parque do Dino, entre duas brincadeiras: { fase: 'festa' | 'caminhada', tempo }.
    intervaloParque: null,
    acao: null,
    bandido: null,
    bandidoNoBanco: false,
    obra: null,
    obrasFeitas: [],
    socorro: null,
    sirene: 0,
    historico: historico && typeof historico === 'object' ? { ...historico } : {},
    feitos: {
      baloes: 0,
      casas: [],
      ponte: false,
      portao: false,
      pulos: false,
      incendios: 0,
      bandidos: 0,
      obras: 0,
      buracos: 0,
      abastecidos: 0,
      veiculos: ehVeiculoDeTrabalho(veiculo) ? [veiculo] : [],
      lojas: [],
      entregas: 0,
      passageiros: 0,
      estrelas: 0,
      lavagens: 0,
      dinoBrincadeiras: 0,
      lanches: 0,
      esconde: 0,
      ninhos: 0,
      musicas: 0,
      pacientes: 0,
      consultas: 0,
    },
    inativo: 0,
    inatividadeAvisada: false,
    concluido: false,
  };
}

function registrarNoHistorico(historico, tipo, id) {
  if (!tipo || !id) return historico;
  const anterior = Array.isArray(historico?.[tipo]) ? historico[tipo].filter(x => x !== id) : [];
  return {
    ...(historico || {}),
    [tipo]: [...anterior, id].slice(-3),
  };
}

/** Prepara a missão atual quando ela exige sorteio de lugar em tempo real. */
export function prepararMissaoAtual(estado, mapa = MAPA, { lugarForcado = null, sortear = null } = {}) {
  if (!estado || estado.concluido) return { estado, eventos: [] };
  const indice = estado.indiceMissao || 0;
  const missao = estado.missoes?.[indice];
  const def = tipoDaMissao(missao?.tipo);
  if (!def?.sorteiaLugar || missao?.preparada) return { estado, eventos: [] };

  const gerador = sortear || geradorComSemente(((estado.semente || 1) + (indice + 1) * 7919) >>> 0);
  const contextoBase = {
    estado,
    mapa,
    sortear: gerador,
    historico: estado.historico || {},
    lugarForcado,
    ocupados: [],
  };
  let preparada = def.prepararMissao(contextoBase);
  if (!preparada && !lugarForcado) {
    preparada = def.prepararMissao({ ...contextoBase, historico: {} });
  }
  if (!preparada) return { estado, eventos: [] };

  const missoes = estado.missoes.map((m, i) => (i === indice ? { ...m, ...preparada, preparada: true } : m));
  // O lugar principal vai no histórico com o tipo da missão; `outrosLugares` ({ tipo: id }) guarda
  // os sorteios extras da mesma missão (a casa roubada do bandido).
  const registros = [];
  if (preparada.lugar?.id) registros.push([missao.tipo, preparada.lugar.id]);
  for (const [tipo, id] of Object.entries(preparada.outrosLugares || {})) {
    if (id) registros.push([tipo, id]);
  }
  let historico = estado.historico;
  const eventos = [];
  for (const [tipo, id] of registros) {
    historico = registrarNoHistorico(historico, tipo, id);
    eventos.push({ tipo: 'lugarSorteado', missaoTipo: tipo, lugarId: id });
  }
  return {
    estado: { ...estado, missoes, historico },
    eventos,
  };
}

/** Sorteia as missões do nível pedido e devolve o estado inicial pronto para jogar. */
export function criarPasseio({
  nivel = 'curto',
  modo = 'passeio',
  veiculo = 'carro',
  corDaFamilia = null,
  direcao = 'trilho',
  aceleradorAuto = 'padrao',
  nivelAjudas = null,
  sortear = Math.random,
  missoes,
  baloesVisiveis,
  baloesLugares,
  historico = {},
  lugarForcado = null,
  mapa = MAPA,
} = {}) {
  const modoParque = modo === 'parque';
  const veiculoEfetivo = modoParque ? 'carro' : veiculo;
  const plano = missoes
    ? {
        nivel,
        missoes,
        baloesVisiveis: baloesVisiveis ?? null,
        baloesLugares: baloesLugares ?? null,
        ponteBaixa: nivel === 'curto' || nivel === 'livre' || modoParque,
        portaoAberto: nivel !== 'longo' || modoParque,
      }
    : (modoParque
      ? montarModoParque(nivel, sortear)
      : (ehVeiculoDeTrabalho(veiculoEfetivo)
        ? montarPlantao(veiculoEfetivo, nivel, sortear)
        : (veiculoEfetivo === 'familia'
          ? montarDiaDaFamilia(nivel, sortear, { mapa, historico })
          : montarPasseio(nivel, sortear, { mapa, historico }))));
  // Depois de montar o passeio, para não mudar as missões sorteadas com a mesma semente.
  const semente = Math.floor(sortear() * 4294967296) >>> 0;
  let historicoInicial = historico && typeof historico === 'object' ? { ...historico } : {};
  const lugaresBaloes = baloesLugares ?? plano.baloesLugares ?? null;
  if (lugaresBaloes && !missoes) {
    for (const infoBalao of Object.values(lugaresBaloes)) {
      if (infoBalao?.lugarId) {
        historicoInicial = registrarNoHistorico(historicoInicial, 'balao', infoBalao.lugarId);
      }
    }
  }
  if (plano.assinatura && !missoes) {
    historicoInicial = { ...historicoInicial, ultimoPasseio: plano.assinatura };
  }
  const inicial = criarEstadoInicial({
    semente,
    nivel: plano.nivel,
    modo: modoParque ? 'parque' : 'passeio',
    veiculo: veiculoEfetivo,
    corDaFamilia,
    direcao: modoParque ? 'trilho' : direcao,
    aceleradorAuto,
    nivelAjudas,
    mapa,
    missoes: missoes ?? plano.missoes,
    baloesVisiveis: baloesVisiveis ?? plano.baloesVisiveis,
    baloesLugares: missoes ? (baloesLugares ?? null) : lugaresBaloes,
    ponteBaixa: plano.ponteBaixa,
    portaoAberto: plano.portaoAberto,
    noInicial: plano.noInicial || NO_LARGADA,
    historico: historicoInicial,
  });
  let pronto = prepararMissaoAtual(inicial, mapa, { lugarForcado }).estado;
  if (modoParque && pronto.missoes?.length) {
    const primeira = pronto.missoes[0];
    const defBrincadeira = obterBrincadeira(primeira?.brincadeira || 'pulos');
    const brincadeira = defBrincadeira.criar(pronto.nivel, sortearDaBrincadeira(pronto, 0), {
      ativo: true,
      quantidade: primeira?.quantidade,
      // A voz ainda diz “Vamos brincar no parque do dino!” e o pedido.
      espera: ESPERA_MUSICA_LARGADA_PARQUE,
    });
    pronto = {
      ...pronto,
      brincadeira,
      blocos: espelharBlocos(brincadeira, pronto.blocos),
    };
  }
  return pronto;
}

/** Informa quais das 4 setas têm rua disponível no momento (parado ou no próximo nó). */
export function saidasDisponiveis(estado, mapa = MAPA) {
  const { carro } = estado;
  const nenhuma = { cima: false, baixo: false, esquerda: false, direita: false };
  // Esperando o sinal abrir, nenhuma seta faz nada: a criança só espera a contagem.
  if (carro.paradoNoSinal) return nenhuma;
  if (estado?.direcao === 'livre') {
    if (
      estado.concluido
      || carro.encaixe
      || estado.acao
      || socorroTravaOCarro(estado)
      || estado.brincadeira?.ativo
      || estado.blocos?.ativo
      || estado.modo === 'parque'
    ) {
      return nenhuma;
    }
    return { cima: true, baixo: true, esquerda: true, direita: true };
  }
  // Durante uma ação (água, cimento, combustível) ou entrega no hospital, as setas ficam desligadas.
  if (estado.acao || socorroTravaOCarro(estado)) return nenhuma;
  // Estacionado no parque, a vez é do dino: as setas voltam quando os pulos acabam.
  if (estado.brincadeira?.ativo || estado.blocos?.ativo) return nenhuma;
  // Modo Parque do Dino: o carro fica estacionado o tempo todo (também na festa e na caminhada).
  if (estado.modo === 'parque') return nenhuma;
  if (carro.no) {
    const saidas = saidasLivres(carro.no, estado, mapa).livres;
    return {
      cima: Boolean(saidas.cima),
      baixo: Boolean(saidas.baixo),
      esquerda: Boolean(saidas.esquerda),
      direita: Boolean(saidas.direita),
    };
  }
  if (carro.trecho) {
    const setaAtual = SETA_POR_DIRECAO[carro.direcao];
    const oposta = SETA_OPOSTA[setaAtual];
    if (carro.paradoNoAlvo) {
      return {
        cima: setaAtual === 'cima' || oposta === 'cima',
        baixo: setaAtual === 'baixo' || oposta === 'baixo',
        esquerda: setaAtual === 'esquerda' || oposta === 'esquerda',
        direita: setaAtual === 'direita' || oposta === 'direita',
      };
    }
    const saidasProx = saidasLivres(proximaDecisao(carro.trecho.para, setaAtual, estado, mapa), estado, mapa).livres;
    return {
      cima: oposta === 'cima' || Boolean(saidasProx.cima),
      baixo: oposta === 'baixo' || Boolean(saidasProx.baixo),
      esquerda: oposta === 'esquerda' || Boolean(saidasProx.esquerda),
      direita: oposta === 'direita' || Boolean(saidasProx.direita),
    };
  }
  return nenhuma;
}

function posCarroNoEixo(carro, mapa) {
  if (carro.no) {
    const no = obterNo(carro.no, mapa);
    return no ? { x: no.x, z: no.z } : null;
  }
  if (carro.trecho) {
    const a = obterNo(carro.trecho.de, mapa);
    const b = obterNo(carro.trecho.para, mapa);
    if (!a || !b) return null;
    const f = carro.trecho.comprimento > 0
      ? Math.max(0, Math.min(1, carro.trecho.distancia / carro.trecho.comprimento))
      : 0;
    return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f };
  }
  return null;
}

function adicionarPontoSemDuplicata(lista, ponto) {
  const ultimo = lista.at(-1);
  if (ultimo && Math.hypot(ultimo.x - ponto.x, ultimo.z - ponto.z) < 1e-3) return;
  lista.push({ x: ponto.x, z: ponto.z });
}

function setaParaSegmento(de, para) {
  const dx = para.x - de.x;
  const dz = para.z - de.z;
  const sx = Math.abs(dx) >= Math.abs(dz) ? Math.sign(dx) : 0;
  const sz = Math.abs(dz) > Math.abs(dx) ? Math.sign(dz) : 0;
  return Object.keys(DIRECOES_DA_TELA).find(
    chave => DIRECOES_DA_TELA[chave].dx === sx && DIRECOES_DA_TELA[chave].dz === sz,
  ) || null;
}

/**
 * Ponto onde o veículo para no trecho `de → para` (andando em `direcao`), para missões que
 * ajustam a parada (`distanciaDeParada`). Sem ajuste, é a própria parada do alvo.
 */
function pontoDeParadaNaRua(estado, alvo, de, para, direcao, mapa, comprimento = null) {
  const missao = missaoAtualDe(estado);
  const def = tipoDaMissao(missao?.tipo);
  if (typeof def?.distanciaDeParada !== 'function') return alvo.parada;
  const a = obterNo(de, mapa);
  const b = obterNo(para, mapa);
  if (!a || !b) return alvo.parada;
  const comp = comprimento || comprimentoEntreNos(de, para, mapa) || 1;
  const distEixo = distanciaNoTrecho(alvo.parada, de, para, mapa);
  const distAlvo = def.distanciaDeParada(missao, alvo, estado, { distEixo, comprimento: comp, direcao });
  const f = Math.max(0, Math.min(1, distAlvo / comp));
  return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f };
}

/**
 * Calcula a rota mais curta no grafo desde a posição atual do carrinho até a parada
 * do alvo da missão atual. Devolve `{ pontos, proximaSeta, alvo }` ou `null`.
 */
export function rotaAteAlvo(estado, mapa = MAPA) {
  const alvo = alvoAtualDe(estado, mapa);
  if (alvo && estado?.direcao === 'livre' && estado.carro?.fase) {
    // Helicóptero: linha reta até o alvo (minimapa e pista na borda).
    const rota = calcularRotaLivre(estado, alvo, mapa);
    return rota ? { pontos: rota.pontos, proximaSeta: null, alvo } : null;
  }
  if (!alvo || !alvo.aresta || !alvo.parada) return null;

  if (estado?.direcao === 'livre') {
    const rota = calcularRotaLivre(estado, alvo, mapa);
    return rota ? { pontos: rota.pontos, proximaSeta: null, alvo } : null;
  }

  const { carro } = estado;
  const posCarro = posCarroNoEixo(carro, mapa);
  if (!posCarro) return null;

  let pontos = null;
  if (carro.trecho && arestaIgual(alvo.aresta, carro.trecho.de, carro.trecho.para)) {
    const destinoNoTrecho = pontoDeParadaNaRua(
      estado, alvo, carro.trecho.de, carro.trecho.para, carro.direcao, mapa, carro.trecho.comprimento,
    );
    pontos = [];
    adicionarPontoSemDuplicata(pontos, posCarro);
    adicionarPontoSemDuplicata(pontos, destinoNoTrecho);
  } else {
    const origens = carro.no
      ? [{ no: carro.no, dist: 0 }]
      : [
        { no: carro.trecho.de, dist: carro.trecho.distancia },
        { no: carro.trecho.para, dist: Math.max(0, carro.trecho.comprimento - carro.trecho.distancia) },
      ];
    const destinos = alvo.aresta[0] === alvo.aresta[1] ? [alvo.aresta[0]] : [alvo.aresta[0], alvo.aresta[1]];
    let melhorTotal = Infinity;
    let melhorCaminho = null;

    for (const orig of origens) {
      for (const destId of destinos) {
        const caminho = caminhoMaisCurto(orig.no, destId, {
          mapa,
          bloquearPonte: !estado.ponte?.baixa,
          bloquearPortao: !estado.portao?.aberto,
        });
        if (!caminho) continue;
        let comp = orig.dist;
        for (let i = 0; i < caminho.length - 1; i += 1) {
          comp += comprimentoEntreNos(caminho[i], caminho[i + 1], mapa);
        }
        const noDest = obterNo(destId, mapa);
        comp += Math.hypot(noDest.x - alvo.parada.x, noDest.z - alvo.parada.z);
        if (comp < melhorTotal) {
          melhorTotal = comp;
          melhorCaminho = caminho;
        }
      }
    }

    if (!melhorCaminho) return null;
    pontos = [];
    adicionarPontoSemDuplicata(pontos, posCarro);
    for (const idNo of melhorCaminho) {
      const no = obterNo(idNo, mapa);
      if (no) adicionarPontoSemDuplicata(pontos, no);
    }
    // Ao entrar na rua do alvo, o veículo vai do último nó da rota para a outra ponta da aresta:
    // a trilha termina onde ele de fato vai parar (socorro, combustível), sem pular ao entrar.
    const noFinal = melhorCaminho.at(-1);
    const outraPonta = alvo.aresta[0] === noFinal ? alvo.aresta[1] : alvo.aresta[0];
    let destino = alvo.parada;
    if (outraPonta !== noFinal) {
      const seta = setaParaSegmento(obterNo(noFinal, mapa), obterNo(outraPonta, mapa));
      const direcao = seta ? DIRECOES_DA_TELA[seta].direcao : null;
      if (direcao) destino = pontoDeParadaNaRua(estado, alvo, noFinal, outraPonta, direcao, mapa);
    }
    adicionarPontoSemDuplicata(pontos, destino);
  }

  const proximaSeta = pontos.length >= 2 ? setaParaSegmento(pontos[0], pontos[1]) : null;
  return { pontos, proximaSeta, alvo };
}

/** Vira o carro para trás no mesmo trecho, a partir do ponto onde ele está. */
function fazerMeiaVolta(carro, seta, eventos) {
  const ant = carro.trecho;
  const novaDist = Math.max(0, ant.comprimento - ant.distancia);
  const dirAnterior = carro.direcao;
  carro.direcao = DIRECOES_DA_TELA[seta].direcao;
  carro.pedido = null;
  // Meia-volta sai do zero: a curva em U é mais longa que o trecho que ela ocupa.
  carro.velocidade = 0;
  carro.trecho = {
    de: ant.para,
    para: ant.de,
    comprimento: ant.comprimento,
    distancia: novaDist,
    direcaoAnterior: dirAnterior,
    distanciaCurvaInicio: novaDist,
  };
  eventos.push({
    tipo: 'partiu',
    de: carro.trecho.de,
    para: carro.trecho.para,
    direcao: carro.direcao,
    meiaVolta: true,
  });
}

/**
 * Próximo alvo do tipo da missão à frente do carro, onde ele deve parar sozinho (regra 5).
 * Alvo errado só para o carro quando ele está indo para o lado contrário do caminho mais curto
 * até o alvo certo: quem dirige para o lado certo passa pelas casas e balões do caminho sem
 * parar, e assim a parada errada (que conta tentativa) é sempre um erro de verdade.
 */
function distanciaDeParadaDoAlvo(alvo, distEixo, comprimento, missao, estado, carro) {
  return distanciaDeParadaDoAlvoBase(alvo, distEixo, comprimento, missao, estado, carro.direcao);
}

function localizarProximoAlvoNoTrecho(estado, carro, missao, baloesNoCarro, mapa) {
  if (!carro.trecho || !missao) return null;
  const { de, para, comprimento, distancia } = carro.trecho;
  const estadoAlvo = { ...estado, baloesNoCarro };
  const aFrente = [];

  const candidatos = candidatosDoMapaComBaloes(estadoAlvo, mapa);
  const alvoMissao = alvoAtualDe(estadoAlvo, mapa);
  if (alvoMissao?.aresta && alvoMissao?.parada && !candidatos.some(a => a.id === alvoMissao.id)) {
    candidatos.push(alvoMissao);
  }

  for (const alvo of candidatos) {
    if (!arestaIgual(alvo.aresta, de, para)) continue;
    if (!alvoCompativelComMissao(alvo, missao, estadoAlvo)) continue;

    const distEixo = distanciaNoTrecho(alvo.parada, de, para, mapa);
    const distAlvo = distanciaDeParadaDoAlvo(alvo, distEixo, comprimento, missao, estadoAlvo, carro);
    if (distAlvo < distancia - 1e-4 || distAlvo >= comprimento - 1e-4) continue;
    if (alvo.id === carro.alvoIgnorado && Math.abs(distAlvo - distancia) < 0.25) continue;
    aFrente.push({ alvo, distAlvo, certo: alvoEhCerto(alvo, missao, estadoAlvo) });
  }
  if (!aFrente.length) return null;
  aFrente.sort((a, b) => a.distAlvo - b.distAlvo);
  if (aFrente[0].certo) return aFrente[0];

  const rota = rotaAteAlvo({
    ...estado, carro, baloesNoCarro, missoes: [missao], indiceMissao: 0, concluido: false,
  }, mapa);
  const noCaminhoCerto = Boolean(rota) && rota.proximaSeta === SETA_POR_DIRECAO[carro.direcao];
  if (!noCaminhoCerto) return aFrente[0];
  return aFrente.find(item => item.certo) || null;
}

const zerarCamposDeAjuda = () => ({
  tentativas: 0,
  ajudaVisivel: false,
  inativo: 0,
  inatividadeAvisada: false,
});

/**
 * Cumpre a missão atual: eventos `alvoCerto` e `missaoCumprida`, passa para a próxima, zera a
 * ajuda e sorteia o lugar da próxima, se ela sorteia. Única regra de “missão cumprida”, usada pela
 * chegada ao alvo e pelo `cumprirMissao` do `avancarPasseio` (parque, ponte e portão).
 */
function cumprirMissaoNoEstado(estado, missao, alvo, mapa) {
  const indice = estado.indiceMissao || 0;
  const eventos = [
    { tipo: 'alvoCerto', missao, alvo },
    { tipo: 'missaoCumprida', missao, indice },
  ];
  const prep = prepararMissaoAtual({ ...estado, indiceMissao: indice + 1, ...zerarCamposDeAjuda() }, mapa);
  if (prep.eventos?.length) eventos.push(...prep.eventos);
  return { estado: prep.estado, eventos };
}

/**
 * Aplica a chegada do veículo a um alvo ou nó terminal de missão (sem mutar o estado recebido).
 * Reutilizada tanto pelo movimento por trilhos quanto pela direção livre.
 *
 * Só cuida das regras da missão. O carro fica por conta de quem chama: marcar
 * `carro.paradoNoAlvo` e `carro.setaRetidaAoParar` (trilho) ou o encaixe na pose de parada
 * (direção livre), com a posição e a velocidade.
 */
export function aoChegarNoAlvo(estado, alvo, mapa = MAPA, { missao } = {}) {
  const missaoAtual = missao ?? missaoAtualDe(estado);
  const def = tipoDaMissao(missaoAtual?.tipo);
  if (!alvo || !missaoAtual || !def) {
    return { estado, eventos: [] };
  }

  if (def.noDeChegada && alvoEhCerto(alvo, missaoAtual, estado)) {
    const res = def.aoParar(estado, missaoAtual, alvo, mapa);
    return {
      estado: {
        ...estado,
        indiceMissao: res.estado.indiceMissao,
        concluido: res.estado.concluido,
        ...zerarCamposDeAjuda(),
      },
      eventos: [...(res.eventos || [])],
    };
  }

  const eventos = [{ tipo: 'paradaNoAlvo', alvo }];
  if (alvoEhCerto(alvo, missaoAtual, estado)) {
    const res = def.aoParar(estado, missaoAtual, alvo, mapa);
    let proximoEstado = {
      ...estado,
      baloesNoCarro: [...(res.estado.baloesNoCarro || [])],
      baloesEntregues: [...(res.estado.baloesEntregues || [])],
      itens: [...(res.estado.itens || [])],
      passageiro: 'passageiro' in res.estado
        ? (res.estado.passageiro ? { ...res.estado.passageiro } : null)
        : estado.passageiro,
      sujo: typeof res.estado.sujo === 'boolean' ? res.estado.sujo : estado.sujo,
      lavando: typeof res.estado.lavando === 'boolean' ? res.estado.lavando : estado.lavando,
      feitos: { ...(estado.feitos || {}), ...(res.estado.feitos || {}) },
      portao: { ...(estado.portao || {}), ...(res.estado.portao || {}) },
      acao: res.estado.acao ?? estado.acao,
      bandido: res.estado.bandido ?? estado.bandido,
      bandidoNoBanco: res.estado.bandidoNoBanco ?? estado.bandidoNoBanco,
      obra: res.estado.obra ?? estado.obra,
      obrasFeitas: res.estado.obrasFeitas ? [...res.estado.obrasFeitas] : estado.obrasFeitas,
      socorro: 'socorro' in res.estado
        ? (res.estado.socorro ? { ...res.estado.socorro } : null)
        : estado.socorro,
      missoes: res.estado.missoes || estado.missoes,
      sirene: typeof res.estado.sirene === 'number' ? res.estado.sirene : estado.sirene,
    };
    if (res.eventos?.length) eventos.push(...res.eventos);
    if (res.cumprida) {
      const cumprida = cumprirMissaoNoEstado(proximoEstado, missaoAtual, res.alvo ?? alvo, mapa);
      proximoEstado = cumprida.estado;
      eventos.push(...cumprida.eventos);
    } else if (res.zerarAjuda) {
      proximoEstado = {
        ...proximoEstado,
        ...zerarCamposDeAjuda(),
      };
    }
    return { estado: proximoEstado, eventos };
  }

  const tentativas = (estado.tentativas || 0) + 1;
  let ajudaVisivel = Boolean(estado.ajudaVisivel);
  eventos.push({
    tipo: 'alvoErrado',
    missao: missaoAtual,
    alvo,
    tentativas,
  });
  if (tentativas >= 2 && !ajudaVisivel) {
    ajudaVisivel = true;
    eventos.push({
      tipo: 'mostrarAjuda',
      missao: missaoAtual,
      motivo: 'tentativas',
    });
  }
  return {
    estado: {
      ...estado,
      tentativas,
      ajudaVisivel,
      inativo: 0,
      inatividadeAvisada: false,
    },
    eventos,
  };
}

function direcaoCardealDoRumo(rumo = Math.PI) {
  const candidatos = [
    ['norte', 0],
    ['sul', Math.PI],
    ['leste', -Math.PI / 2],
    ['oeste', Math.PI / 2],
  ];
  let melhor = 'sul';
  let menor = Infinity;
  for (const [nome, ang] of candidatos) {
    const d = Math.abs(diferencaAngular(rumo, ang));
    if (d < menor) {
      menor = d;
      melhor = nome;
    }
  }
  return melhor;
}

function avancarPasseioLivre(estado, dtSeguro, entrada = {}, mapa = MAPA) {
  let carro = { ...estado.carro };
  const baloesNoCarro = [...(estado.baloesNoCarro || [])];
  const baloesEntregues = [...(estado.baloesEntregues || [])];
  const itens = [...(estado.itens || [])];
  let passageiro = estado.passageiro ? { ...estado.passageiro } : null;
  let sujo = Boolean(estado.sujo);
  let lavando = Boolean(estado.lavando);
  let missoes = estado.missoes;
  let acao = estado.acao ? { ...estado.acao } : null;
  let bandido = estado.bandido ? { ...estado.bandido } : null;
  let bandidoNoBanco = Boolean(estado.bandidoNoBanco);
  let obra = estado.obra ? { ...estado.obra } : null;
  let obrasFeitas = [...(estado.obrasFeitas || [])];
  let socorro = estado.socorro ? { ...estado.socorro } : null;
  let historico = estado.historico || {};
  const feitos = {
    ...(estado.feitos || { baloes: 0, casas: [], ponte: false, portao: false, pulos: false }),
    casas: [...(estado.feitos?.casas || [])],
    veiculos: [...(estado.feitos?.veiculos || [])],
    lojas: [...(estado.feitos?.lojas || [])],
  };
  const ponte = { baixa: true, progresso: 1, descendo: false, subindo: false, ...(estado.ponte || {}) };
  const portao = { aberto: true, comChave: false, progresso: 1, abrindo: false, ...(estado.portao || {}) };
  const semaforoAnterior = estado.semaforo || { cor: 'verde', tempo: 0 };
  const semaforo = {
    avisado: false,
    tempoAviso: 0,
    ...semaforoAnterior,
    espera: semaforoAnterior.espera ? { ...semaforoAnterior.espera } : null,
  };
  const blocosBase = { ativo: false, proximo: 1, emCima: 0, pulo: null, ...(estado.blocos || {}) };
  if (blocosBase.pulo) blocosBase.pulo = { ...blocosBase.pulo };
  const missaoInicialBrincadeira = estado.concluido ? null : (estado.missoes?.[estado.indiceMissao || 0] || null);
  let brincadeira = estado.brincadeira
    ? { ...estado.brincadeira, pulo: estado.brincadeira.pulo ? { ...estado.brincadeira.pulo } : null }
    : ((blocosBase.ativo || blocosBase.pulo || (estado.nivel === 'livre' && carro.no === NO_PARQUE))
      ? obterBrincadeira(missaoInicialBrincadeira?.brincadeira || 'pulos').criar(estado.nivel, sortearDaBrincadeira(estado), {
        ativo: Boolean(blocosBase.ativo),
        livre: estado.nivel === 'livre',
        quantidade: missaoInicialBrincadeira?.quantidade ?? (estado.nivel === 'livre' ? 5 : 3),
        proximo: blocosBase.proximo,
        emCima: blocosBase.emCima,
        pulo: blocosBase.pulo,
      })
      : null);

  let indiceMissao = estado.indiceMissao || 0;
  let tentativas = estado.tentativas || 0;
  let ajudaVisivel = Boolean(estado.ajudaVisivel);
  let inativo = estado.inativo || 0;
  let inatividadeAvisada = Boolean(estado.inatividadeAvisada);
  let concluido = Boolean(estado.concluido);
  let sirene = Math.max(0, (estado.sirene || 0) - dtSeguro);
  const eventos = [];

  const missaoAgora = () => (concluido ? null : (missoes?.[indiceMissao] || null));
  const alvoDoTipo = tipo => mapa.alvos.find(a => a.tipo === tipo) || { id: tipo, tipo };
  const zerarAjuda = () => {
    tentativas = 0;
    ajudaVisivel = false;
    inativo = 0;
    inatividadeAvisada = false;
  };
  const fotografarEstado = () => ({
    ...estado,
    missoes,
    indiceMissao,
    carro,
    ponte,
    portao,
    baloesNoCarro,
    baloesEntregues,
    itens,
    passageiro,
    sujo,
    lavando,
    acao,
    bandido,
    bandidoNoBanco,
    obra,
    obrasFeitas,
    socorro,
    sirene,
    historico,
    tentativas,
    ajudaVisivel,
    inativo,
    inatividadeAvisada,
    blocos: espelharBlocos(brincadeira, blocosBase),
    brincadeira,
    feitos,
    concluido,
  });
  const absorverEstado = prox => {
    baloesNoCarro.splice(0, baloesNoCarro.length, ...(prox.baloesNoCarro || []));
    baloesEntregues.splice(0, baloesEntregues.length, ...(prox.baloesEntregues || []));
    itens.splice(0, itens.length, ...(prox.itens || []));
    passageiro = prox.passageiro ? { ...prox.passageiro } : null;
    sujo = Boolean(prox.sujo);
    lavando = Boolean(prox.lavando);
    Object.assign(feitos, prox.feitos);
    Object.assign(portao, prox.portao);
    acao = prox.acao ?? null;
    bandido = prox.bandido ?? null;
    bandidoNoBanco = Boolean(prox.bandidoNoBanco);
    obra = prox.obra ?? null;
    obrasFeitas = [...(prox.obrasFeitas || [])];
    socorro = prox.socorro ? { ...prox.socorro } : null;
    missoes = prox.missoes;
    sirene = prox.sirene ?? 0;
    historico = prox.historico || {};
    indiceMissao = prox.indiceMissao;
    concluido = Boolean(prox.concluido);
    tentativas = prox.tentativas;
    ajudaVisivel = Boolean(prox.ajudaVisivel);
    inativo = prox.inativo;
    inatividadeAvisada = Boolean(prox.inatividadeAvisada);
  };
  const cumprirMissao = (missao, alvo) => {
    const res = cumprirMissaoNoEstado(fotografarEstado(), missao, alvo, mapa);
    absorverEstado(res.estado);
    eventos.push(...res.eventos);
  };
  const aplicarChegada = (alvo, missao) => {
    const res = aoChegarNoAlvo(fotografarEstado(), alvo, mapa, { missao });
    absorverEstado(res.estado);
    if (res.eventos?.length) eventos.push(...res.eventos);
  };
  const tentarAbrirPortao = motivo => {
    if (portao.aberto || portao.abrindo) return;
    if (portao.comChave) {
      portao.abrindo = true;
      portao.progresso = 0;
      eventos.push({ tipo: 'portaoAbrindo' });
    } else {
      eventos.push({ tipo: 'portaoTrancado', motivo });
    }
  };

  if (entrada?.sirene) {
    sirene = 3;
    eventos.push({ tipo: 'sireneLigada' });
  }

  if (entrada?.tocou === 'alavanca') {
    if (alavancaAtiva({ ...estado, indiceMissao, ponte, concluido, carro }, mapa)) {
      if (ponte.baixa) {
        ponte.baixa = false;
        ponte.subindo = true;
        ponte.progresso = 1;
        eventos.push({ tipo: 'ponteSubindo' });
      } else {
        ponte.descendo = true;
        ponte.progresso = 0;
        eventos.push({ tipo: 'ponteBaixando' });
      }
    } else {
      eventos.push({ tipo: 'toqueSemEfeito', alvo: 'alavanca' });
    }
  }

  // --- Brincadeira do parque na entrada do Parque do Dino -----------------------------
  const blocoTocado = numeroDoBloco(entrada?.tocou, mapa);
  const tocaveisAgora = blocosTocaveis({
    ...estado,
    indiceMissao,
    concluido,
    carro,
    brincadeira,
    blocos: espelharBlocos(brincadeira, blocosBase),
  }, mapa);
  if (blocoTocado !== null && !tocaveisAgora) {
    eventos.push({ tipo: 'toqueSemEfeito', alvo: 'bloco', numero: blocoTocado });
  }
  const defBrincadeiraAtiva = brincadeira ? obterBrincadeira(brincadeira.nome || 'pulos') : null;
  if (
    brincadeira
    && defBrincadeiraAtiva
    && (brincadeira.ativo || brincadeira.pulo || (estado.nivel === 'livre' && carro.no === NO_PARQUE))
  ) {
    const entradaBrincadeira = (blocoTocado !== null && !tocaveisAgora)
      ? { ...entrada, tocou: null }
      : entrada;
    const resBrincadeira = defBrincadeiraAtiva.avancar(brincadeira, dtSeguro, entradaBrincadeira, mapa);
    brincadeira = resBrincadeira.b;
    const missao = missaoAgora();
    for (const ev of resBrincadeira.eventos) {
      if (ev.tipo === 'puloErrado' || (ev.tipo === 'brincadeiraPasso' && ev.certo === false)) {
        tentativas += 1;
        eventos.push({
          ...ev,
          missao,
          tentativas,
        });
        if (tentativas >= 2 && !ajudaVisivel) {
          ajudaVisivel = true;
          eventos.push({ tipo: 'mostrarAjuda', missao, motivo: 'tentativas' });
        }
      } else if (ev.tipo === 'brincadeiraPasso' && ev.certo === true) {
        zerarAjuda();
        if (ev.nome === 'esconde') feitos.esconde = (feitos.esconde || 0) + 1;
        eventos.push(ev);
      } else {
        eventos.push(ev);
      }
    }
    if (defBrincadeiraAtiva.concluida(brincadeira)) {
      feitos.pulos = true;
      feitos.dinoBrincadeiras = (feitos.dinoBrincadeiras || 0) + 1;
      if (brincadeira.nome === 'lanche') feitos.lanches = (feitos.lanches || 0) + 1;
      else if (brincadeira.nome === 'ninho') feitos.ninhos = (feitos.ninhos || 0) + 1;
      else if (brincadeira.nome === 'musica') feitos.musicas = (feitos.musicas || 0) + 1;

      if (tipoDaMissao(missao?.tipo)?.estacionaNoParque) {
        cumprirMissao(missao, mapa.alvos.find(a => a.id === `bloco-${brincadeira.emCima}`) || alvoDoTipo('bloco'));
        brincadeira = { ...brincadeira, ativo: false };
        carro.no = null;
        carro.anelIgnorado = 'parque';
      }
    }
  }

  // --- Ponte e portão ----------------------------------------------------------------
  if (ponte.subindo && dtSeguro > 0) {
    ponte.progresso = Math.max(0, (ponte.progresso ?? 1) - dtSeguro / DURACAO_PONTE);
    if (ponte.progresso <= 1e-9) {
      ponte.progresso = 0;
      ponte.subindo = false;
      eventos.push({ tipo: 'ponteSubiu' });
    }
  }
  if (ponte.descendo && dtSeguro > 0) {
    ponte.progresso = Math.min(1, (ponte.progresso || 0) + dtSeguro / DURACAO_PONTE);
    if (ponte.progresso >= 1 - 1e-9) {
      ponte.progresso = 1;
      ponte.descendo = false;
      ponte.baixa = true;
      feitos.ponte = true;
      eventos.push({ tipo: 'ponteBaixou' });
      const missao = missaoAgora();
      if (missao?.tipo === 'ponte') cumprirMissao(missao, alvoDoTipo('alavanca'));
    }
  }
  if (portao.abrindo && dtSeguro > 0) {
    portao.progresso = Math.min(1, (portao.progresso || 0) + dtSeguro / DURACAO_PORTAO);
    if (portao.progresso >= 1 - 1e-9) {
      portao.progresso = 1;
      portao.abrindo = false;
      portao.aberto = true;
      feitos.portao = true;
      eventos.push({ tipo: 'portaoAbriu' });
      const missao = missaoAgora();
      if (missao?.tipo === 'portao') cumprirMissao(missao, alvoDoTipo('portao'));
    }
  }

  // --- Semáforo ----------------------------------------------------------------------
  if (semaforo.espera) {
    const espera = semaforo.espera;
    espera.tempo += dtSeguro;
    const passo = (ESPERA_NO_SINAL - espera.inicio) / 3;
    while (espera.contados < 3 && espera.tempo + 1e-6 >= espera.inicio + espera.contados * passo) {
      espera.contados += 1;
      eventos.push({ tipo: 'contagemSinal', numero: espera.contados });
    }
    if (espera.tempo + 1e-6 >= ESPERA_NO_SINAL) {
      semaforo.cor = 'verde';
      semaforo.tempo = 0;
      semaforo.espera = null;
      semaforo.avisado = false;
      semaforo.tempoAviso = 0;
      carro.paradoNoSinal = false;
      eventos.push({ tipo: 'sinalVerde' });
    }
  } else {
    const travado = semaforo.cor !== 'verde' && semaforo.avisado;
    if (semaforo.avisado) semaforo.tempoAviso += dtSeguro;
    if (!travado && dtSeguro > 0) {
      semaforo.tempo += dtSeguro;
      while (semaforo.tempo >= CICLO_SEMAFORO[semaforo.cor]) {
        semaforo.tempo -= CICLO_SEMAFORO[semaforo.cor];
        semaforo.cor = PROXIMA_COR[semaforo.cor];
      }
    }
  }

  const entradaDir = entrada?.direcaoLivre || {
    frente: entrada?.seta === 'cima',
    tras: entrada?.seta === 'baixo',
    esquerda: entrada?.seta === 'esquerda',
    direita: entrada?.seta === 'direita',
    toqueFrente: entrada?.seta === 'cima' && !entrada?.segurando,
    toqueTras: entrada?.seta === 'baixo' && !entrada?.segurando,
    desatolar: Boolean(entrada?.desatolar),
  };

  if (
    estado.nivel === 'livre'
    && carro.no === NO_PARQUE
    && !brincadeira?.pulo
    && (entradaDir.frente || entradaDir.tras || entradaDir.esquerda || entradaDir.direita)
  ) {
    carro.no = null;
    brincadeira = null;
  }

  // Missão que segura o carro sem ação de 3 toques (a escolha do sorvete no drive-thru, P20 D4).
  const missaoTrava = missaoAgora();
  const travadoPelaMissao = Boolean(tipoDaMissao(missaoTrava?.tipo)?.travaOCarro?.(missaoTrava, estado));
  const travadoParaDirigir = Boolean(
    concluido || acao || socorroTravaOCarro({ socorro }) || brincadeira?.ativo || brincadeira?.pulo
    || travadoPelaMissao,
  );

  if (ehVeiculoQueVoa(estado.veiculo)) {
    // Helicóptero (P20, Fase E): voo com altura automática; sem anel nem encaixe. As missões
    // dele olham o voo no `avancar` (pairando sobre o lugar, pousado num H). Com a missão
    // segurando (ação de 3 toques), ele paira no lugar.
    const missaoVoo = missaoAgora();
    const defVoo = tipoDaMissao(missaoVoo?.tipo);
    const pontosBaixos = defVoo?.pontosBaixos?.(missaoVoo, fotografarEstado(), mapa) || [];
    const resVoo = passoDoHelicoptero(carro, {
      ...entradaDir,
      pousar: Boolean(entrada?.pousar),
      subir: Boolean(entrada?.subir),
      descer: Boolean(entrada?.descer),
    }, dtSeguro, {
      mapa,
      nivel: estado.nivel || 'curto',
      pontosBaixos,
      parado: travadoParaDirigir,
    });
    const deltaOdo = Math.abs((resVoo.estado.odometroRoda || 0) - (carro.odometroRoda || 0));
    carro = {
      ...carro,
      ...resVoo.estado,
      distanciaTotal: (carro.distanciaTotal || 0) + deltaOdo,
      direcao: direcaoCardealDoRumo(resVoo.estado.rumo),
    };
    eventos.push(...resVoo.eventos);
  } else if (carro.encaixe) {
    if ((carro.encaixe.missaoIndice ?? indiceMissao) !== indiceMissao) {
      carro.encaixe = null;
    } else {
      const encRes = avancarEncaixe(carro, dtSeguro);
      const deltaOdo = Math.abs((encRes.carro.odometroRoda || 0) - (carro.odometroRoda || 0));
      carro = {
        ...encRes.carro,
        distanciaTotal: (carro.distanciaTotal || 0) + deltaOdo,
        direcao: direcaoCardealDoRumo(encRes.carro.rumo),
      };
      if (encRes.concluido) {
        const enc = encRes.encaixe;
        carro.anelIgnorado = enc.alvo?.id || (enc.tipo === 'parque' ? 'parque' : null);
        if (enc.tipo === 'parque') {
          const missaoParqueAtual = missaoAgora();
          carro.no = NO_PARQUE;
          if (tipoDaMissao(missaoParqueAtual?.tipo)?.estacionaNoParque) {
            const defBrincadeira = obterBrincadeira(missaoParqueAtual?.brincadeira || 'pulos');
            brincadeira = defBrincadeira.criar(estado.nivel, sortearDaBrincadeira(estado, indiceMissao), {
              ativo: true,
              quantidade: missaoParqueAtual?.quantidade,
              emCima: brincadeira?.emCima ?? blocosBase.emCima ?? 0,
            });
            zerarAjuda();
            eventos.push({ tipo: 'chegouNoParque', missao: missaoParqueAtual, brincadeira });
          }
        } else if (enc.tipo === 'bandido') {
          const missaoBand = missaoAgora();
          const resPego = prenderBandido(fotografarEstado(), missaoBand, enc.alvo);
          absorverEstado(resPego.estado);
          eventos.push(...resPego.eventos);
          const resCump = cumprirMissaoNoEstado(fotografarEstado(), missaoBand, resPego.alvo, mapa);
          absorverEstado(resCump.estado);
          eventos.push(...resCump.eventos);
        } else if (enc.alvo) {
          aplicarChegada(enc.alvo, missaoAgora());
        }
      }
    }
  } else if (!travadoParaDirigir) {
    const missaoDir = missaoAgora();
    const linha = linhaDoSemaforo(mapa, estado.veiculo || 'carro');
    const obstaculosVivos = [];
    if (mapa?.dinoInicial) {
      obstaculosVivos.push({ x: mapa.dinoInicial.x, z: mapa.dinoInicial.z, raio: 0.7 });
    }
    // O paciente e o carro sem combustível: a mesma lista dá a zona de chegada junto deles (chegada.js).
    obstaculosVivos.push(...obstaculosVivosDaMissao(missaoDir));
    // Os carros do trânsito (cidade grande, P20): o freio de segurança segura o carro antes deles.
    const transito = Array.isArray(entrada?.transito) ? entrada.transito : [];
    obstaculosVivos.push(...transito);

    const estadoParaVel = { ...estado, carro, sujo, lavando };
    const fatorMissao = tipoDaMissao(missaoDir?.tipo)?.fatorVelocidade?.(missaoDir, estadoParaVel, mapa) ?? 1;
    const fatorLivre = (estado.nivel === 'livre' && ehCarroDePasseio(estado.veiculo || 'carro'))
      ? (tipoDaMissao('lavaRapido')?.fatorVelocidade?.(null, estadoParaVel, mapa) ?? 1)
      : 1;
    const fatorVelocidade = Math.min(fatorMissao, fatorLivre);

    const dirRes = passoDaDirecao(carro, entradaDir, dtSeguro, {
      mapa,
      nivel: estado.nivel || 'curto',
      nivelAjudas: estado.nivelAjudas || estado.nivel || 'curto',
      aceleradorAuto: estado.aceleradorAuto || 'padrao',
      veiculo: estado.veiculo || 'carro',
      ponteBaixa: ponte.baixa,
      portaoAberto: portao.aberto,
      semaforo,
      linhaSemaforo: linha,
      obstaculosVivos,
      circulosDinamicos: transito,
      fatorVelocidade,
    });

    const avisouSinalAgora = dirRes.eventos.some(ev => ev.tipo === 'semaforoAproximando');
    if (!semaforo.espera) {
      if (avisouSinalAgora && !semaforo.avisado && semaforo.cor !== 'verde') {
        semaforo.avisado = true;
        semaforo.tempoAviso = 0;
        if (semaforo.cor === 'amarelo') {
          semaforo.cor = 'vermelho';
          semaforo.tempo = 0;
        }
        eventos.push({ tipo: 'esperandoSinal' });
      } else if (!avisouSinalAgora && semaforo.avisado && !dirRes.estado.paradoNoSinal) {
        semaforo.avisado = false;
        semaforo.tempoAviso = 0;
      }
    }

    const parouVoluntario = dirRes.eventos.some(ev => ev.tipo === 'parouNoSinalVoluntario');
    if (parouVoluntario && !semaforo.espera) {
      semaforo.espera = {
        tempo: 0,
        inicio: 0.9,
        contados: 0,
      };
      semaforo.cor = 'vermelho';
      semaforo.tempo = 0;
      semaforo.avisado = false;
      semaforo.tempoAviso = 0;
      eventos.push({ tipo: 'elogioSemaforo' });
    } else if (dirRes.estado.paradoNoSinal && !carro.paradoNoSinal && !semaforo.espera) {
      semaforo.espera = {
        tempo: 0,
        inicio: Math.max(0, TEMPO_FALA_AVISO - (semaforo.tempoAviso || 0)),
        contados: 0,
      };
      if (!semaforo.avisado) {
        semaforo.avisado = true;
        eventos.push({ tipo: 'esperandoSinal' });
      }
    }

    const deltaOdo = Math.abs((dirRes.estado.odometroRoda || 0) - (carro.odometroRoda || 0));
    carro = {
      ...carro,
      ...dirRes.estado,
      distanciaTotal: (carro.distanciaTotal || 0) + deltaOdo,
      direcao: direcaoCardealDoRumo(dirRes.estado.rumo),
    };

    for (const ev of dirRes.eventos) {
      if (ev.tipo !== 'semaforoAproximando' && ev.tipo !== 'parouNoSinalVoluntario') {
        eventos.push(ev);
      }
    }

    if (dirRes.eventos.some(ev => ev.tipo === 'colisaoMacia' && ev.alvoTipo === 'ponte')) {
      eventos.push({ tipo: 'ponteLevantada', motivo: 'parada', no: 'ponteNorte' });
    }
    if (!portao.aberto && !portao.abrindo && mapa?.portao) {
      const distPortao = Math.hypot(carro.x - mapa.portao.x, carro.z - mapa.portao.z);
      if (portao.comChave && distPortao <= 3.8) {
        tentarAbrirPortao('parada');
      } else if (!portao.comChave && dirRes.eventos.some(ev => ev.tipo === 'colisaoMacia' && ev.alvoTipo === 'portao')) {
        tentarAbrirPortao('parada');
      }
    }

    if (carro.anelIgnorado) {
      const aneisAgora = aneisDaMissao(fotografarEstado(), mapa);
      const anelIgn = aneisAgora.find(a => a.id === carro.anelIgnorado);
      if (!anelIgn) {
        carro.anelIgnorado = null;
      } else {
        const rumo = carro.rumo ?? Math.PI;
        const f = frenteDoVeiculo(estado.veiculo || 'carro');
        const bx = carro.x - Math.sin(rumo) * f;
        const bz = carro.z - Math.cos(rumo) * f;
        const dCentro = Math.hypot(carro.x - anelIgn.x, carro.z - anelIgn.z);
        const dBico = Math.hypot(bx - anelIgn.x, bz - anelIgn.z);
        const d = anelIgn.usarFrente ? Math.min(dBico, dCentro) : dCentro;
        if (d > anelIgn.raio + 0.5) carro.anelIgnorado = null;
      }
    }

    const chegada = detectarChegadaNoAnel(fotografarEstado(), mapa);
    if (chegada?.acao === 'encaixar') {
      const poseAlvo = poseCanonicoDoAlvo(chegada.anel.alvo, missaoAgora(), fotografarEstado(), mapa);
      if (poseAlvo) {
        carro.encaixe = criarEncaixe(carro, poseAlvo, {
          alvo: chegada.anel.alvo,
          tipo: chegada.anel.tipo,
          missaoIndice: indiceMissao,
        });
        carro.velocidade = 0;
        carro.volante = 0;
        carro.taxaGiro = 0;
        carro.marchaAuto = false;
        carro.curvaAssistida = null;
      }
    } else if (chegada?.acao === 'erro') {
      carro.anelIgnorado = chegada.anel.id;
      aplicarChegada(chegada.anel.alvo, missaoAgora());
    }

    const missaoBand = missaoAgora();
    if (!carro.encaixe && missaoBand?.tipo === 'bandido') {
      const bAtual = (bandido && bandido.fase !== 'pego' && bandido.fugaId === missaoBand.fugaId)
        ? bandido
        : missaoBand.bandidoInicial;
      const posBandido = posicaoMundialDoBandido(bAtual, mapa);
      if (posBandido && Math.hypot(carro.x - posBandido.x, carro.z - posBandido.z) <= DISTANCIA_PEGA_BANDIDO_LIVRE) {
        const encBandido = criarEncaixeBandido(fotografarEstado(), bAtual, mapa);
        if (encBandido) {
          carro.encaixe = encBandido;
          carro.velocidade = 0;
          carro.volante = 0;
          carro.taxaGiro = 0;
          carro.marchaAuto = false;
          carro.curvaAssistida = null;
        }
      }
    }
  }

  // --- Lógica por quadro da missão ativa ---------------------------------------------
  const missaoAvancar = missaoAgora();
  const defAvancar = tipoDaMissao(missaoAvancar?.tipo);
  if (defAvancar?.avancar) {
    const resAvancar = defAvancar.avancar(
      fotografarEstado(),
      missaoAvancar,
      dtSeguro,
      entrada,
      mapa,
    );
    if (resAvancar) {
      if (resAvancar.estado) {
        acao = resAvancar.estado.acao !== undefined ? resAvancar.estado.acao : acao;
        bandido = resAvancar.estado.bandido !== undefined ? resAvancar.estado.bandido : bandido;
        bandidoNoBanco = resAvancar.estado.bandidoNoBanco !== undefined
          ? resAvancar.estado.bandidoNoBanco
          : bandidoNoBanco;
        obra = resAvancar.estado.obra !== undefined ? resAvancar.estado.obra : obra;
        if (resAvancar.estado.obrasFeitas) obrasFeitas = [...resAvancar.estado.obrasFeitas];
        if ('socorro' in resAvancar.estado) socorro = resAvancar.estado.socorro ? { ...resAvancar.estado.socorro } : null;
        if (resAvancar.estado.itens) itens.splice(0, itens.length, ...resAvancar.estado.itens);
        if ('passageiro' in resAvancar.estado) {
          passageiro = resAvancar.estado.passageiro ? { ...resAvancar.estado.passageiro } : null;
        }
        if (typeof resAvancar.estado.sujo === 'boolean') sujo = resAvancar.estado.sujo;
        if (typeof resAvancar.estado.lavando === 'boolean') lavando = resAvancar.estado.lavando;
        if (resAvancar.estado.missoes) missoes = resAvancar.estado.missoes;
        if (resAvancar.estado.feitos) Object.assign(feitos, resAvancar.estado.feitos);
        if (typeof resAvancar.estado.sirene === 'number') sirene = resAvancar.estado.sirene;
        if (typeof resAvancar.estado.tentativas === 'number') tentativas = resAvancar.estado.tentativas;
        if (typeof resAvancar.estado.ajudaVisivel === 'boolean') ajudaVisivel = resAvancar.estado.ajudaVisivel;
      }
      if (resAvancar.eventos?.length) eventos.push(...resAvancar.eventos);
      if (resAvancar.cumprida) {
        cumprirMissao(missaoAvancar, resAvancar.alvo ?? alvoDoTipo(missaoAvancar.tipo));
      } else if (resAvancar.concluir) {
        // Última missão que fecha o passeio sozinha (o pouso no heliporto, P20 E2), como a garagem.
        const alvoFim = resAvancar.alvo ?? alvoDoTipo(missaoAvancar.tipo);
        eventos.push(
          { tipo: 'paradaNoAlvo', alvo: alvoFim },
          { tipo: 'alvoCerto', missao: missaoAvancar, alvo: alvoFim },
          { tipo: 'missaoCumprida', missao: missaoAvancar, indice: indiceMissao },
          { tipo: 'passeioConcluido', nivel: estado.nivel },
        );
        indiceMissao = missoes.length;
        concluido = true;
        zerarAjuda();
      }
    }
  } else if (estado.nivel === 'livre' && ehCarroDePasseio(estado.veiculo || 'carro')) {
    for (const tipoAmbiente of ['lama', 'lavaRapido']) {
      const defAmbiente = tipoDaMissao(tipoAmbiente);
      const resAmb = defAmbiente?.avancarLivre?.({
        ...estado,
        carro,
        sujo,
        lavando,
      }, dtSeguro, mapa);
      if (resAmb) {
        if (resAmb.estado) {
          if (typeof resAmb.estado.sujo === 'boolean') sujo = resAmb.estado.sujo;
          if (typeof resAmb.estado.lavando === 'boolean') lavando = resAmb.estado.lavando;
        }
        if (resAmb.eventos?.length) eventos.push(...resAmb.eventos);
      }
    }
  }

  // --- Inatividade (12 s fala, 24 s trilha + seta) ----------------------------------
  const missaoAtual = missaoAgora();
  const emMovimento = Math.abs(carro.velocidade || 0) > 0.2 || Boolean(carro.encaixe)
    || carro.fase === 'decolando' || carro.fase === 'pousando';
  const esperandoBrinquedo = Boolean(
    carro.paradoNoSinal || ponte.descendo || ponte.subindo || portao.abrindo
    || brincadeira?.pulo || defBrincadeiraAtiva?.ocupada?.(brincadeira) || acao
    || socorroTravaOCarro({ socorro })
    || tipoDaMissao(missaoAtual?.tipo)?.travaOCarro?.(missaoAtual, estado),
  );
  const houveAcao = eventos.length > 0 || Boolean(entrada?.tocou) || Boolean(entrada?.acaoToque)
    || Boolean(entrada?.cuidado) || Boolean(entrada?.sorvete) || Boolean(entradaDir?.frente || entradaDir?.tras || entradaDir?.esquerda || entradaDir?.direita);

  if (emMovimento || houveAcao || esperandoBrinquedo) {
    inativo = 0;
    inatividadeAvisada = false;
  } else if (!concluido && missaoAtual && dtSeguro > 0) {
    inativo += dtSeguro;
    if (!inatividadeAvisada && inativo + 1e-6 >= TEMPO_INATIVIDADE_FALA) {
      inatividadeAvisada = true;
      eventos.push({ tipo: 'inatividade', missao: missaoAtual });
    }
    if (!ajudaVisivel && inativo + 1e-6 >= TEMPO_INATIVIDADE_AJUDA) {
      ajudaVisivel = true;
      eventos.push({ tipo: 'mostrarAjuda', missao: missaoAtual, motivo: 'inatividade' });
    }
  }

  return {
    estado: {
      ...estado,
      missoes,
      indiceMissao,
      tentativas,
      ajudaVisivel,
      carro,
      semaforo,
      ponte,
      portao,
      baloesNoCarro,
      baloesEntregues,
      itens,
      passageiro,
      sujo,
      lavando,
      blocos: espelharBlocos(brincadeira, blocosBase),
      brincadeira,
      acao,
      bandido,
      bandidoNoBanco,
      obra,
      obrasFeitas,
      socorro,
      historico,
      sirene,
      feitos,
      inativo,
      inatividadeAvisada,
      concluido,
    },
    eventos,
  };
}

/**
 * Avança o estado do passeio por `dt` segundos com base na entrada do jogador.
 * Devolve `{ estado, eventos }` sem mutar o estado recebido.
 */
export function avancarPasseio(estado, dt, entrada = {}, mapa = MAPA) {
  if (estado.concluido) {
    return { estado, eventos: [] };
  }
  if (estado.direcao === 'livre') {
    const dtSeguro = Math.max(0, Math.min(Number(dt) || 0, 0.1));
    return avancarPasseioLivre(estado, dtSeguro, entrada, mapa);
  }

  const carro = {
    ...estado.carro,
    trecho: estado.carro.trecho ? { ...estado.carro.trecho } : null,
  };
  const baloesNoCarro = [...(estado.baloesNoCarro || [])];
  const baloesEntregues = [...(estado.baloesEntregues || [])];
  const itens = [...(estado.itens || [])];
  let passageiro = estado.passageiro ? { ...estado.passageiro } : null;
  let sujo = Boolean(estado.sujo);
  let lavando = Boolean(estado.lavando);
  let missoes = estado.missoes;
  let acao = estado.acao ? { ...estado.acao } : null;
  let bandido = estado.bandido ? { ...estado.bandido } : null;
  let bandidoNoBanco = Boolean(estado.bandidoNoBanco);
  let obra = estado.obra ? { ...estado.obra } : null;
  let obrasFeitas = [...(estado.obrasFeitas || [])];
  let socorro = estado.socorro ? { ...estado.socorro } : null;
  let historico = estado.historico || {};
  const feitos = {
    ...(estado.feitos || { baloes: 0, casas: [], ponte: false, portao: false, pulos: false }),
    casas: [...(estado.feitos?.casas || [])],
    veiculos: [...(estado.feitos?.veiculos || [])],
    lojas: [...(estado.feitos?.lojas || [])],
  };
  const semaforoAnterior = estado.semaforo || { cor: 'verde', tempo: 0 };
  const semaforo = {
    avisado: false,
    tempoAviso: 0,
    ...semaforoAnterior,
    espera: semaforoAnterior.espera ? { ...semaforoAnterior.espera } : null,
  };
  const ponte = { baixa: true, progresso: 1, descendo: false, subindo: false, ...(estado.ponte || {}) };
  const portao = { aberto: true, comChave: false, progresso: 1, abrindo: false, ...(estado.portao || {}) };
  const brinquedos = { ponte, portao };
  const blocosBase = { ativo: false, proximo: 1, emCima: 0, pulo: null, ...(estado.blocos || {}) };
  if (blocosBase.pulo) blocosBase.pulo = { ...blocosBase.pulo };
  const missaoInicialBrincadeira = estado.concluido ? null : (estado.missoes?.[estado.indiceMissao || 0] || null);
  let brincadeira = estado.brincadeira
    ? { ...estado.brincadeira, pulo: estado.brincadeira.pulo ? { ...estado.brincadeira.pulo } : null }
    : ((blocosBase.ativo || blocosBase.pulo || (estado.nivel === 'livre' && carro.no === NO_PARQUE))
      ? obterBrincadeira(missaoInicialBrincadeira?.brincadeira || 'pulos').criar(estado.nivel, sortearDaBrincadeira(estado), {
        ativo: Boolean(blocosBase.ativo),
        livre: estado.nivel === 'livre',
        quantidade: missaoInicialBrincadeira?.quantidade ?? (estado.nivel === 'livre' ? 5 : 3),
        proximo: blocosBase.proximo,
        emCima: blocosBase.emCima,
        pulo: blocosBase.pulo,
      })
      : null);

  let indiceMissao = estado.indiceMissao || 0;
  let tentativas = estado.tentativas || 0;
  let ajudaVisivel = Boolean(estado.ajudaVisivel);
  let inativo = estado.inativo || 0;
  let inatividadeAvisada = Boolean(estado.inatividadeAvisada);
  let concluido = Boolean(estado.concluido);

  const dtSeguro = Math.max(0, Math.min(Number(dt) || 0, 0.1));
  const seta = entrada?.seta || null;
  const segurando = Boolean(entrada?.segurando);
  const vMax = VELOCIDADE_POR_NIVEL[estado.nivel] ?? VELOCIDADE_POR_NIVEL.curto;
  const aceleracao = vMax / TEMPO_ACELERACAO;
  const eventos = [];
  const linha = linhaDoSemaforo(mapa, estado.veiculo || 'carro');
  let sirene = Math.max(0, (estado.sirene || 0) - dtSeguro);
  if (entrada?.sirene) {
    sirene = 3;
    eventos.push({ tipo: 'sireneLigada' });
  }

  const missaoAgora = () => (concluido ? null : (missoes?.[indiceMissao] || null));
  const alvoDoTipo = tipo => mapa.alvos.find(a => a.tipo === tipo) || { id: tipo, tipo };
  const zerarAjuda = () => {
    tentativas = 0;
    ajudaVisivel = false;
    inativo = 0;
    inatividadeAvisada = false;
  };
  const prepararProximaSePreciso = () => {
    const prep = prepararMissaoAtual({
      ...estado,
      missoes,
      indiceMissao,
      carro,
      ponte,
      portao,
      itens,
      passageiro,
      historico,
      obrasFeitas,
      concluido,
    }, mapa);
    if (prep.estado.missoes !== missoes) missoes = prep.estado.missoes;
    if (prep.estado.historico !== historico) historico = prep.estado.historico;
    if (prep.eventos?.length) eventos.push(...prep.eventos);
  };
  // Fotografa as variáveis do passo num estado, para as regras puras (`aoChegarNoAlvo`,
  // `cumprirMissaoNoEstado`), e depois absorve o estado que elas devolvem.
  const fotografarEstado = () => ({
    ...estado,
    missoes,
    indiceMissao,
    carro,
    ponte,
    portao,
    baloesNoCarro,
    baloesEntregues,
    itens,
    passageiro,
    sujo,
    lavando,
    acao,
    bandido,
    bandidoNoBanco,
    obra,
    obrasFeitas,
    socorro,
    sirene,
    historico,
    tentativas,
    ajudaVisivel,
    inativo,
    inatividadeAvisada,
    blocos: espelharBlocos(brincadeira, blocosBase),
    brincadeira,
    feitos,
    concluido,
  });
  const absorverEstado = prox => {
    baloesNoCarro.splice(0, baloesNoCarro.length, ...(prox.baloesNoCarro || []));
    baloesEntregues.splice(0, baloesEntregues.length, ...(prox.baloesEntregues || []));
    itens.splice(0, itens.length, ...(prox.itens || []));
    passageiro = prox.passageiro ? { ...prox.passageiro } : null;
    sujo = Boolean(prox.sujo);
    lavando = Boolean(prox.lavando);
    Object.assign(feitos, prox.feitos);
    Object.assign(portao, prox.portao);
    acao = prox.acao ?? null;
    bandido = prox.bandido ?? null;
    bandidoNoBanco = Boolean(prox.bandidoNoBanco);
    obra = prox.obra ?? null;
    obrasFeitas = [...(prox.obrasFeitas || [])];
    socorro = prox.socorro ? { ...prox.socorro } : null;
    missoes = prox.missoes;
    sirene = prox.sirene ?? 0;
    historico = prox.historico || {};
    indiceMissao = prox.indiceMissao;
    concluido = Boolean(prox.concluido);
    tentativas = prox.tentativas;
    ajudaVisivel = Boolean(prox.ajudaVisivel);
    inativo = prox.inativo;
    inatividadeAvisada = Boolean(prox.inatividadeAvisada);
  };
  const cumprirMissao = (missao, alvo) => {
    const res = cumprirMissaoNoEstado(fotografarEstado(), missao, alvo, mapa);
    absorverEstado(res.estado);
    eventos.push(...res.eventos);
  };
  const aplicarChegada = (alvo, missao) => {
    const res = aoChegarNoAlvo(fotografarEstado(), alvo, mapa, { missao });
    absorverEstado(res.estado);
    if (res.eventos?.length) eventos.push(...res.eventos);
  };
  const tentarAbrirPortao = motivo => {
    if (portao.aberto || portao.abrindo) return;
    if (portao.comChave) {
      portao.abrindo = true;
      portao.progresso = 0;
      eventos.push({ tipo: 'portaoAbrindo' });
    } else {
      eventos.push({ tipo: 'portaoTrancado', motivo });
    }
  };

  // --- Toque num alvo 3D (alavanca) ---------------------------------------------------
  if (entrada?.tocou === 'alavanca') {
    if (alavancaAtiva({ ...estado, indiceMissao, ponte, concluido, carro }, mapa)) {
      if (ponte.baixa) {
        // Passeio livre: a ponte sobe de novo (a partir daí já não dá para entrar nela).
        ponte.baixa = false;
        ponte.subindo = true;
        ponte.progresso = 1;
        eventos.push({ tipo: 'ponteSubindo' });
      } else {
        ponte.descendo = true;
        ponte.progresso = 0;
        eventos.push({ tipo: 'ponteBaixando' });
      }
    } else {
      eventos.push({ tipo: 'toqueSemEfeito', alvo: 'alavanca' });
    }
  }

  // --- Modo Parque do Dino: festa da brincadeira que acabou e caminhada até a próxima -----
  let intervaloParque = estado.intervaloParque ? { ...estado.intervaloParque } : null;
  if (intervaloParque && !concluido && dtSeguro > 0) {
    intervaloParque.tempo = Math.max(0, intervaloParque.tempo - dtSeguro);
    if (intervaloParque.tempo <= 1e-9) {
      const proxMissao = missaoAgora();
      if (intervaloParque.fase === 'festa') {
        // A brincadeira nova entra parada: a câmera e o dino vão para a estação dela.
        const estacaoAntes = obterBrincadeira(brincadeira?.nome || 'pulos')?.estacao || 'pulos';
        const proxDef = obterBrincadeira(proxMissao?.brincadeira || 'pulos');
        brincadeira = proxDef.criar(estado.nivel, sortearDaBrincadeira(estado, indiceMissao), {
          ativo: false,
          quantidade: proxMissao?.quantidade,
          emCima: 0,
          espera: ESPERA_MUSICA_DEPOIS_DA_CAMINHADA,
        });
        intervaloParque = {
          fase: 'caminhada',
          tempo: duracaoCaminhadaDino(estacaoAntes, proxDef.estacao, mapa),
        };
        // Agora a brincadeira existe (com o pedido sorteado): a tela fala o pedido enquanto o dino anda.
        eventos.push({ tipo: 'brincadeiraAnunciada', nome: brincadeira.nome, missao: proxMissao });
      } else {
        brincadeira = { ...brincadeira, ativo: true };
        intervaloParque = null;
        eventos.push({ tipo: 'brincadeiraComecou', nome: brincadeira.nome, missao: proxMissao });
      }
    }
  }

  // --- Brincadeira do parque (pulos migrados para parque/pulos.js) --------------------
  const blocoTocado = numeroDoBloco(entrada?.tocou, mapa);
  const tocaveisAgora = blocosTocaveis({
    ...estado,
    indiceMissao,
    concluido,
    carro,
    brincadeira,
    intervaloParque,
    blocos: espelharBlocos(brincadeira, blocosBase),
  }, mapa);
  if (blocoTocado !== null && !tocaveisAgora) {
    eventos.push({ tipo: 'toqueSemEfeito', alvo: 'bloco', numero: blocoTocado });
  }
  const defBrincadeiraAtiva = brincadeira ? obterBrincadeira(brincadeira.nome || 'pulos') : null;
  if (
    brincadeira
    && defBrincadeiraAtiva
    && (brincadeira.ativo || brincadeira.pulo || (estado.nivel === 'livre' && carro.no === NO_PARQUE))
  ) {
    const entradaBrincadeira = (blocoTocado !== null && !tocaveisAgora)
      ? { ...entrada, tocou: null }
      : entrada;
    const resBrincadeira = defBrincadeiraAtiva.avancar(brincadeira, dtSeguro, entradaBrincadeira, mapa);
    brincadeira = resBrincadeira.b;
    const missao = missaoAgora();
    for (const ev of resBrincadeira.eventos) {
      if (ev.tipo === 'puloErrado' || (ev.tipo === 'brincadeiraPasso' && ev.certo === false)) {
        tentativas += 1;
        eventos.push({
          ...ev,
          missao,
          tentativas,
        });
        if (tentativas >= 2 && !ajudaVisivel) {
          ajudaVisivel = true;
          eventos.push({ tipo: 'mostrarAjuda', missao, motivo: 'tentativas' });
        }
      } else if (ev.tipo === 'brincadeiraPasso' && ev.certo === true) {
        zerarAjuda();
        if (ev.nome === 'esconde') feitos.esconde = (feitos.esconde || 0) + 1;
        eventos.push(ev);
      } else {
        eventos.push(ev);
      }
    }
    if (defBrincadeiraAtiva.concluida(brincadeira)) {
      feitos.pulos = true;
      feitos.dinoBrincadeiras = (feitos.dinoBrincadeiras || 0) + 1;
      if (brincadeira.nome === 'lanche') feitos.lanches = (feitos.lanches || 0) + 1;
      else if (brincadeira.nome === 'ninho') feitos.ninhos = (feitos.ninhos || 0) + 1;
      else if (brincadeira.nome === 'musica') feitos.musicas = (feitos.musicas || 0) + 1;

      if (estado.modo === 'parque') {
        if (tipoDaMissao(missao?.tipo)?.estacionaNoParque) {
          cumprirMissao(missao, mapa.alvos.find(a => a.id === `bloco-${brincadeira.emCima}`) || alvoDoTipo('bloco'));
        }
        const proxMissao = missaoAgora();
        if (proxMissao && tipoDaMissao(proxMissao.tipo)?.estacionaNoParque) {
          // A brincadeira que acabou continua na tela durante a festa; a próxima vem depois.
          brincadeira = { ...brincadeira, ativo: false };
          intervaloParque = { fase: 'festa', tempo: DURACAO_FESTA_PARQUE };
        } else {
          brincadeira = { ...brincadeira, ativo: false };
          concluido = true;
          eventos.push({ tipo: 'passeioConcluido', nivel: estado.nivel, modo: 'parque' });
        }
      } else if (tipoDaMissao(missao?.tipo)?.estacionaNoParque) {
        cumprirMissao(missao, mapa.alvos.find(a => a.id === `bloco-${brincadeira.emCima}`) || alvoDoTipo('bloco'));
      }
    }
  }

  // --- Ponte descendo e portão abrindo (o carro só passa quando terminam) ------------
  if (ponte.subindo && dtSeguro > 0) {
    ponte.progresso = Math.max(0, (ponte.progresso ?? 1) - dtSeguro / DURACAO_PONTE);
    if (ponte.progresso <= 1e-9) {
      ponte.progresso = 0;
      ponte.subindo = false;
      eventos.push({ tipo: 'ponteSubiu' });
    }
  }
  if (ponte.descendo && dtSeguro > 0) {
    ponte.progresso = Math.min(1, (ponte.progresso || 0) + dtSeguro / DURACAO_PONTE);
    if (ponte.progresso >= 1 - 1e-9) {
      ponte.progresso = 1;
      ponte.descendo = false;
      ponte.baixa = true;
      feitos.ponte = true;
      eventos.push({ tipo: 'ponteBaixou' });
      const missao = missaoAgora();
      // Núcleo P17: ponte
      if (missao?.tipo === 'ponte') cumprirMissao(missao, alvoDoTipo('alavanca'));
    }
  }
  if (portao.abrindo && dtSeguro > 0) {
    portao.progresso = Math.min(1, (portao.progresso || 0) + dtSeguro / DURACAO_PORTAO);
    if (portao.progresso >= 1 - 1e-9) {
      portao.progresso = 1;
      portao.abrindo = false;
      portao.aberto = true;
      feitos.portao = true;
      eventos.push({ tipo: 'portaoAbriu' });
      const missao = missaoAgora();
      // Núcleo P17: portão
      if (missao?.tipo === 'portao') cumprirMissao(missao, alvoDoTipo('portao'));
    }
  }

  // --- Semáforo ------------------------------------------------------------------------
  if (semaforo.espera) {
    // Carro parado na linha: contagem “Um… dois… três…” e verde em exatamente 3 s.
    const espera = semaforo.espera;
    espera.tempo += dtSeguro;
    const passo = (ESPERA_NO_SINAL - espera.inicio) / 3;
    while (espera.contados < 3 && espera.tempo + 1e-6 >= espera.inicio + espera.contados * passo) {
      espera.contados += 1;
      eventos.push({ tipo: 'contagemSinal', numero: espera.contados });
    }
    if (espera.tempo + 1e-6 >= ESPERA_NO_SINAL) {
      semaforo.cor = 'verde';
      semaforo.tempo = 0;
      semaforo.espera = null;
      semaforo.avisado = false;
      semaforo.tempoAviso = 0;
      eventos.push({ tipo: 'sinalVerde' });
      // O carro só parou por causa do sinal: retoma sozinho o trajeto (e o “vire no próximo”).
      if (carro.paradoNoSinal && carro.trecho) {
        carro.paradoNoSinal = false;
        eventos.push({
          tipo: 'partiu',
          de: carro.trecho.de,
          para: carro.trecho.para,
          direcao: carro.direcao,
        });
      }
    }
  } else {
    const andando = Boolean(carro.trecho && !carro.paradoNoAlvo && !carro.paradoNoSinal);
    const dLinha = carro.paradoNoSinal ? 0 : (andando ? distanciaAteLinha(carro, linha, mapa) : Infinity);
    const distFreioAgora = (carro.velocidade * carro.velocidade) / (2 * aceleracao);
    const comprometido = carro.paradoNoSinal
      || (andando && dLinha <= distFreioAgora + FOLGA_COMPROMISSO);

    if (semaforo.avisado && !(andando && Number.isFinite(dLinha))) {
      // Deu meia-volta ou virou: o aviso perde o sentido e o ciclo segue.
      semaforo.avisado = false;
      semaforo.tempoAviso = 0;
    }
    if (!semaforo.avisado && andando && semaforo.cor !== 'verde' && dLinha <= DISTANCIA_AVISO_SINAL) {
      semaforo.avisado = true;
      semaforo.tempoAviso = 0;
      if (semaforo.cor === 'amarelo') {
        semaforo.cor = 'vermelho';
        semaforo.tempo = 0;
      }
      eventos.push({ tipo: 'esperandoSinal' });
    } else if (semaforo.avisado) {
      semaforo.tempoAviso += dtSeguro;
    }

    // O verde não fecha na cara de quem já não consegue frear; o vermelho avisado espera o carro.
    const travado = (semaforo.cor === 'verde' && comprometido)
      || (semaforo.cor !== 'verde' && semaforo.avisado);
    if (!travado && dtSeguro > 0) {
      semaforo.tempo += dtSeguro;
      while (semaforo.tempo >= CICLO_SEMAFORO[semaforo.cor]) {
        semaforo.tempo -= CICLO_SEMAFORO[semaforo.cor];
        semaforo.cor = PROXIMA_COR[semaforo.cor];
      }
    }
  }

  // --- Entrada de setas ----------------------------------------------------------------
  if (carro.setaRetidaAoParar && (!segurando || seta !== carro.setaRetidaAoParar)) {
    carro.setaRetidaAoParar = null;
  }
  const entradaBloqueadaAoParar = Boolean(
    carro.paradoNoAlvo && segurando && seta && seta === carro.setaRetidaAoParar,
  );

  /** Parado no alvo, no meio do trecho: só a seta da frente ou a de trás tiram o carro dali. */
  const partirDoAlvo = () => {
    const setaAtual = SETA_POR_DIRECAO[carro.direcao];
    const liberar = () => {
      carro.alvoIgnorado = carro.paradoNoAlvo;
      carro.paradoNoAlvo = null;
      carro.setaRetidaAoParar = null;
    };
    const partiu = () => eventos.push({
      tipo: 'partiu',
      de: carro.trecho.de,
      para: carro.trecho.para,
      direcao: carro.direcao,
    });
    if (seta === setaAtual) {
      liberar();
      partiu();
    } else if (seta === SETA_OPOSTA[setaAtual]) {
      liberar();
      if (estaNaCurva(carro, mapa)) {
        carro.pedido = seta;
        partiu();
      } else {
        fazerMeiaVolta(carro, seta, eventos);
      }
    } else if (!segurando) {
      eventos.push({ tipo: 'semRua', seta });
    }
  };

  if (brincadeira?.ativo || acao || socorroTravaOCarro({ socorro }) || estado.modo === 'parque') {
    // Estacionado no parque (ou no modo Parque do Dino) ou executando a ação de 3 passos: as setas esperam terminar.
  } else if (carro.no) {
    if (seta && DIRECOES_DA_TELA[seta]) {
      const { livres, bloqueios } = saidasLivres(carro.no, brinquedos, mapa);
      const saida = livres[seta];
      if (saida) {
        const de = carro.no;
        const para = saida.no;
        carro.trecho = {
          de,
          para,
          comprimento: comprimentoEntreNos(de, para, mapa),
          distancia: 0,
          direcaoAnterior: carro.direcao,
          distanciaCurvaInicio: 0,
        };
        carro.direcao = DIRECOES_DA_TELA[seta].direcao;
        carro.no = null;
        carro.pedido = null;
        carro.alvoIgnorado = null;
        eventos.push({ tipo: 'partiu', de, para, direcao: carro.direcao });
      } else if (bloqueios[seta] === 'portao') {
        // Com a chave, encostar no portão já abre; sem ela, só avisa (no toque).
        if (portao.comChave || !segurando) tentarAbrirPortao('seta');
      } else if (bloqueios[seta] === 'ponte') {
        if (!segurando) eventos.push({ tipo: 'ponteLevantada', motivo: 'seta', no: carro.no });
      } else if (!segurando) {
        eventos.push({ tipo: 'semRua', seta });
      }
    }
  } else if (carro.paradoNoSinal && carro.trecho) {
    // Esperando o verde, nenhuma seta faz nada: não existe “furar o sinal”, e a espera é curta.
  } else if (carro.paradoNoAlvo && carro.trecho) {
    if (seta && DIRECOES_DA_TELA[seta] && !entradaBloqueadaAoParar) {
      partirDoAlvo();
    }
  } else if (carro.trecho && seta && DIRECOES_DA_TELA[seta]) {
    const setaAtual = SETA_POR_DIRECAO[carro.direcao];
    if (seta === SETA_OPOSTA[setaAtual]) {
      // No meio de uma curva (esquina ou outra meia-volta) a meia-volta fica guardada e
      // acontece quando a curva termina; virar ali faria o carro pular de faixa.
      if (estaNaCurva(carro, mapa)) carro.pedido = seta;
      else fazerMeiaVolta(carro, seta, eventos);
    } else if (seta === setaAtual) {
      if (!segurando) carro.pedido = null;
    } else {
      const saidasProx = saidasLivres(
        proximaDecisao(carro.trecho.para, setaAtual, brinquedos, mapa),
        brinquedos,
        mapa,
      ).livres;
      if (saidasProx[seta]) {
        carro.pedido = seta;
      } else if (!segurando) {
        eventos.push({ tipo: 'semRua', seta });
      }
    }
  }

  if (
    carro.trecho
    && !carro.paradoNoAlvo
    && !carro.paradoNoSinal
    && carro.pedido === SETA_OPOSTA[SETA_POR_DIRECAO[carro.direcao]]
    && !estaNaCurva(carro, mapa)
  ) {
    fazerMeiaVolta(carro, carro.pedido, eventos);
  }

  const missaoAntesDoPasso = missaoAgora();

  // --- Movimento -----------------------------------------------------------------------
  if (dtSeguro > 0 && carro.trecho && !carro.paradoNoAlvo && !carro.paradoNoSinal && !acao && !socorroTravaOCarro({ socorro })) {
    const setaAtual = SETA_POR_DIRECAO[carro.direcao];
    const { livres: saidasProx, bloqueios: bloqueiosProx } = saidasLivres(carro.trecho.para, brinquedos, mapa);
    // Ponte levantada ou portão trancado à frente: o nó de passagem vira ponto de parada.
    // No Passeio livre a entrada do parque também é parada (só segurando a seta passa direto),
    // senão o carro nunca para ao lado dos blocos.
    const passagem = ehNoDePassagem(carro.trecho.para, mapa) && !bloqueiosProx[setaAtual]
      && !(estado.nivel === 'livre' && carro.trecho.para === NO_PARQUE);
    const seguirReto = (segurando && seta === setaAtual) || passagem;
    // Meia-volta guardada não vira num nó de passagem: a curva continua do outro lado
    // dele e a meia-volta acontece quando ela terminar.
    const pedidoValido = carro.pedido && saidasProx[carro.pedido]
      && !(passagem && carro.pedido === SETA_OPOSTA[setaAtual]);
    // Na missão do parque o carro estaciona na entrada do parque, mesmo segurando a seta.
    const estacionaNoParque = carro.trecho.para === NO_PARQUE
      && Boolean(tipoDaMissao(missaoAntesDoPasso?.tipo)?.estacionaNoParque);
    const proximaSeta = estacionaNoParque
      ? null
      : (pedidoValido
        ? carro.pedido
        : ((seguirReto && saidasProx[setaAtual]) ? setaAtual : null));

    // Na curva em U o caminho desenhado é bem mais longo que o trecho andado: vai devagar.
    const fazendoMeiaVolta = estaNaCurva(carro, mapa)
      && SETA_OPOSTA[SETA_POR_DIRECAO[carro.trecho.direcaoAnterior]] === setaAtual;
    const estadoParaVel = { ...estado, carro, sujo, lavando };
    const fatorMissao = tipoDaMissao(missaoAntesDoPasso?.tipo)?.fatorVelocidade?.(
      missaoAntesDoPasso,
      estadoParaVel,
      mapa,
    ) ?? 1;
    const fatorLivre = (estado.nivel === 'livre' && (estado.veiculo || 'carro') === 'carro')
      ? (tipoDaMissao('lavaRapido')?.fatorVelocidade?.(null, estadoParaVel, mapa) ?? 1)
      : 1;
    const vTeto = (fazendoMeiaVolta ? vMax * FATOR_MEIA_VOLTA : vMax) * Math.min(fatorMissao, fatorLivre);

    const proximoAlvo = localizarProximoAlvoNoTrecho(
      { ...estado, portao },
      carro,
      missaoAntesDoPasso,
      baloesNoCarro,
      mapa,
    );

    // Parada à frente neste trecho: o alvo da missão ou a linha de pare com o sinal fechado.
    let parada = proximoAlvo ? { tipo: 'alvo', dist: proximoAlvo.distAlvo } : null;
    if (
      linha && semaforo.cor !== 'verde' && !semaforo.espera
      && carro.trecho.de === linha.de && carro.trecho.para === linha.para
      && carro.direcao === linha.direcao
      && linha.distancia >= carro.trecho.distancia - 1e-4
      && (!parada || linha.distancia < parada.dist)
    ) {
      parada = { tipo: 'sinal', dist: linha.distancia };
    }

    const restanteNo = Math.max(0, carro.trecho.comprimento - carro.trecho.distancia);
    const restanteParada = parada ? Math.max(0, parada.dist - carro.trecho.distancia) : Infinity;
    const deveFrearNo = !proximaSeta;
    const distanciaFreio = parada
      ? (deveFrearNo ? Math.min(restanteNo, restanteParada) : restanteParada)
      : (deveFrearNo ? restanteNo : Infinity);
    const distFreio = (carro.velocidade * carro.velocidade) / (2 * aceleracao);

    if (distanciaFreio <= distFreio + 0.05) {
      const vFreio = Math.max(0.35, Math.sqrt(2 * aceleracao * distanciaFreio));
      const vDesejada = Math.min(vTeto, vFreio);
      if (carro.velocidade > vDesejada) {
        carro.velocidade = Math.max(vDesejada, carro.velocidade - aceleracao * dtSeguro);
      } else {
        carro.velocidade = Math.min(vDesejada, carro.velocidade + aceleracao * dtSeguro);
      }
    } else {
      carro.velocidade = Math.min(vTeto, carro.velocidade + aceleracao * dtSeguro);
    }

    const distAntes = carro.trecho.distancia;
    const delta = carro.velocidade * dtSeguro;
    carro.trecho.distancia += delta;
    carro.distanciaTotal += delta;

    if (parada && distAntes + delta >= parada.dist) {
      const excesso = carro.trecho.distancia - parada.dist;
      carro.trecho.distancia = parada.dist;
      carro.distanciaTotal = Math.max(0, carro.distanciaTotal - excesso);
      carro.velocidade = 0;
      // No sinal o “vire no próximo” fica guardado: o carro retoma o trajeto no verde.
      if (parada.tipo === 'alvo') carro.pedido = null;
    }

    if (parada?.tipo === 'sinal' && distAntes + delta >= parada.dist) {
      carro.paradoNoSinal = true;
      if (!semaforo.avisado) eventos.push({ tipo: 'esperandoSinal' });
      semaforo.espera = {
        tempo: 0,
        // A frase do aviso precisa de ~2 s antes do “Um…”; se o aviso veio em cima da
        // hora, a contagem fica mais rápida, mas o verde chega em 3 s do mesmo jeito.
        inicio: Math.min(1.2, Math.max(0, TEMPO_FALA_AVISO - (semaforo.avisado ? semaforo.tempoAviso : 0))),
        contados: 0,
      };
      semaforo.cor = 'vermelho';
      semaforo.tempo = 0;
      semaforo.avisado = false;
      semaforo.tempoAviso = 0;
      eventos.push({ tipo: 'paradaNoSinal' });
    } else if (parada?.tipo === 'alvo' && distAntes + delta >= parada.dist) {
      const alvoParado = proximoAlvo.alvo;
      carro.paradoNoAlvo = alvoParado.id;
      carro.setaRetidaAoParar = segurando ? seta : null;
      aplicarChegada(alvoParado, missaoAntesDoPasso);
    } else if (carro.trecho.distancia >= carro.trecho.comprimento) {
      const excesso = carro.trecho.distancia - carro.trecho.comprimento;
      const noChegada = carro.trecho.para;
      eventos.push({ tipo: 'chegouNoCruzamento', no: noChegada });

      const defChegada = tipoDaMissao(missaoAntesDoPasso?.tipo);
      if (defChegada?.noDeChegada && noChegada === defChegada.noDeChegada) {
        carro.distanciaTotal = Math.max(0, carro.distanciaTotal - excesso);
        carro.no = noChegada;
        carro.trecho = null;
        carro.velocidade = 0;
        carro.pedido = null;
        carro.alvoIgnorado = null;

        aplicarChegada(alvoDoTipo(defChegada.tipo), missaoAntesDoPasso);
      } else if (proximaSeta && saidasProx[proximaSeta]) {
        const proxSaida = saidasProx[proximaSeta];
        const novoComp = comprimentoEntreNos(noChegada, proxSaida.no, mapa);
        const dirAnterior = carro.direcao;
        carro.direcao = DIRECOES_DA_TELA[proximaSeta].direcao;
        // Seguindo reto por um nó de passagem, o pedido de virar continua guardado.
        if (proximaSeta === carro.pedido) carro.pedido = null;
        carro.no = null;
        carro.alvoIgnorado = null;
        const reto = proximaSeta === setaAtual;
        const antigo = carro.trecho;
        carro.trecho = {
          de: noChegada,
          para: proxSaida.no,
          comprimento: novoComp,
          distancia: Math.min(excesso, novoComp * 0.5),
          // Seguindo reto, a curva que ainda não terminou (meia-volta perto de um nó de
          // passagem) continua no trecho novo, medida a partir do novo nó de origem.
          direcaoAnterior: reto ? antigo.direcaoAnterior : dirAnterior,
          distanciaCurvaInicio: reto ? (antigo.distanciaCurvaInicio || 0) - antigo.comprimento : 0,
        };
        eventos.push({
          tipo: 'partiu',
          de: noChegada,
          para: proxSaida.no,
          direcao: carro.direcao,
        });
      } else {
        carro.distanciaTotal = Math.max(0, carro.distanciaTotal - excesso);
        carro.no = noChegada;
        carro.trecho = null;
        carro.velocidade = 0;
        carro.pedido = null;
        carro.alvoIgnorado = null;
        // Parou na cabeceira da ponte levantada ou na frente do portão trancado.
        if (bloqueiosProx[setaAtual] === 'ponte') {
          eventos.push({ tipo: 'ponteLevantada', motivo: 'parada', no: noChegada });
        } else if (bloqueiosProx[setaAtual] === 'portao') {
          tentarAbrirPortao('parada');
        }
      }
    }

    if (carro.trecho && carro.alvoIgnorado) {
      const alvoIgn = candidatosDoMapaComBaloes(estado, mapa)
        .find(a => a.id === carro.alvoIgnorado)
        || (() => {
          const atual = alvoAtualDe({ ...estado, missoes, indiceMissao, baloesNoCarro, itens, concluido }, mapa);
          return atual?.id === carro.alvoIgnorado ? atual : null;
        })();
      if (!alvoIgn || !arestaIgual(alvoIgn.aresta, carro.trecho.de, carro.trecho.para)) {
        carro.alvoIgnorado = null;
      } else {
        const distIgn = distanciaNoTrecho(alvoIgn.parada, carro.trecho.de, carro.trecho.para, mapa);
        if (Math.abs(distIgn - carro.trecho.distancia) >= 0.25) {
          carro.alvoIgnorado = null;
        }
      }
    }
  }

  // --- Chegou ao parque na missão do parque: estaciona e a vez é do dino ------------
  const missaoParqueAtual = missaoAgora();
  if (
    carro.no === NO_PARQUE && !brincadeira?.ativo && !brincadeira?.pulo
    && Boolean(tipoDaMissao(missaoParqueAtual?.tipo)?.estacionaNoParque)
  ) {
    const defBrincadeira = obterBrincadeira(missaoParqueAtual?.brincadeira || 'pulos');
    brincadeira = defBrincadeira.criar(estado.nivel, sortearDaBrincadeira(estado, indiceMissao), {
      ativo: true,
      quantidade: missaoParqueAtual?.quantidade,
      emCima: brincadeira?.emCima ?? blocosBase.emCima ?? 0,
    });
    // A trilha até o parque já não serve; a ajuda dos blocos começa do zero.
    zerarAjuda();
    eventos.push({ tipo: 'chegouNoParque', missao: missaoParqueAtual, brincadeira });
  }

  // --- Lógica por quadro da missão ativa (ação de 3 passos, perseguição, etc.) ------
  const missaoAvancar = missaoAgora();
  const defAvancar = tipoDaMissao(missaoAvancar?.tipo);
  if (defAvancar?.avancar) {
    const resAvancar = defAvancar.avancar(
      {
        ...estado,
        missoes,
        indiceMissao,
        carro,
        ponte,
        portao,
        baloesNoCarro,
        baloesEntregues,
        itens,
        passageiro,
        sujo,
        lavando,
        acao,
        bandido,
        bandidoNoBanco,
        obra,
        obrasFeitas,
        socorro,
        sirene,
        tentativas,
        ajudaVisivel,
        feitos,
        concluido,
      },
      missaoAvancar,
      dtSeguro,
      entrada,
      mapa,
    );
    if (resAvancar) {
      if (resAvancar.estado) {
        acao = resAvancar.estado.acao !== undefined ? resAvancar.estado.acao : acao;
        bandido = resAvancar.estado.bandido !== undefined ? resAvancar.estado.bandido : bandido;
        bandidoNoBanco = resAvancar.estado.bandidoNoBanco !== undefined
          ? resAvancar.estado.bandidoNoBanco
          : bandidoNoBanco;
        obra = resAvancar.estado.obra !== undefined ? resAvancar.estado.obra : obra;
        if (resAvancar.estado.obrasFeitas) obrasFeitas = [...resAvancar.estado.obrasFeitas];
        if ('socorro' in resAvancar.estado) socorro = resAvancar.estado.socorro ? { ...resAvancar.estado.socorro } : null;
        if (resAvancar.estado.itens) itens.splice(0, itens.length, ...resAvancar.estado.itens);
        if ('passageiro' in resAvancar.estado) {
          passageiro = resAvancar.estado.passageiro ? { ...resAvancar.estado.passageiro } : null;
        }
        if (typeof resAvancar.estado.sujo === 'boolean') sujo = resAvancar.estado.sujo;
        if (typeof resAvancar.estado.lavando === 'boolean') lavando = resAvancar.estado.lavando;
        if (resAvancar.estado.missoes) missoes = resAvancar.estado.missoes;
        if (resAvancar.estado.feitos) Object.assign(feitos, resAvancar.estado.feitos);
        if (typeof resAvancar.estado.sirene === 'number') sirene = resAvancar.estado.sirene;
        if (typeof resAvancar.estado.tentativas === 'number') tentativas = resAvancar.estado.tentativas;
        if (typeof resAvancar.estado.ajudaVisivel === 'boolean') ajudaVisivel = resAvancar.estado.ajudaVisivel;
      }
      if (resAvancar.eventos?.length) eventos.push(...resAvancar.eventos);
      if (resAvancar.cumprida) {
        eventos.push({ tipo: 'alvoCerto', missao: missaoAvancar, alvo: resAvancar.alvo ?? alvoDoTipo(missaoAvancar.tipo) });
        eventos.push({ tipo: 'missaoCumprida', missao: missaoAvancar, indice: indiceMissao });
        indiceMissao += 1;
        zerarAjuda();
        prepararProximaSePreciso();
      }
    }
  } else if (estado.nivel === 'livre' && (estado.veiculo || 'carro') === 'carro') {
    for (const tipoAmbiente of ['lama', 'lavaRapido']) {
      const defAmbiente = tipoDaMissao(tipoAmbiente);
      const resAmb = defAmbiente?.avancarLivre?.({ ...estado, carro, sujo, lavando }, dtSeguro, mapa);
      if (resAmb) {
        if (resAmb.estado) {
          if (typeof resAmb.estado.sujo === 'boolean') sujo = resAmb.estado.sujo;
          if (typeof resAmb.estado.lavando === 'boolean') lavando = resAmb.estado.lavando;
        }
        if (resAmb.eventos?.length) eventos.push(...resAmb.eventos);
      }
    }
  }

  // --- Inatividade ---------------------------------------------------------------------
  const missaoAtual = missaoAgora();
  const emMovimento = Boolean(carro.trecho && !carro.paradoNoAlvo && !carro.paradoNoSinal);
  // Esperando o sinal, a ponte descer, o portão abrir ou a ação de 3 passos (ela tem lembrete próprio).
  const esperandoBrinquedo = Boolean(
    carro.paradoNoSinal || ponte.descendo || ponte.subindo || portao.abrindo
    || brincadeira?.pulo || defBrincadeiraAtiva?.ocupada?.(brincadeira) || acao
    || socorroTravaOCarro({ socorro }) || intervaloParque,
  );
  const houveAcao = eventos.length > 0 || Boolean(entrada?.tocou) || Boolean(entrada?.acaoToque)
    || Boolean(entrada?.cuidado) || (Boolean(seta) && !entradaBloqueadaAoParar);

  if (emMovimento || houveAcao || esperandoBrinquedo) {
    inativo = 0;
    inatividadeAvisada = false;
  } else if (!concluido && missaoAtual && dtSeguro > 0) {
    inativo += dtSeguro;
    if (!inatividadeAvisada && inativo + 1e-6 >= TEMPO_INATIVIDADE_FALA) {
      inatividadeAvisada = true;
      eventos.push({ tipo: 'inatividade', missao: missaoAtual });
    }
    if (!ajudaVisivel && inativo + 1e-6 >= TEMPO_INATIVIDADE_AJUDA) {
      ajudaVisivel = true;
      eventos.push({ tipo: 'mostrarAjuda', missao: missaoAtual, motivo: 'inatividade' });
    }
  }

  return {
    estado: {
      ...estado,
      missoes,
      indiceMissao,
      tentativas,
      ajudaVisivel,
      carro,
      semaforo,
      ponte,
      portao,
      baloesNoCarro,
      baloesEntregues,
      itens,
      passageiro,
      sujo,
      lavando,
      blocos: espelharBlocos(brincadeira, blocosBase),
      brincadeira,
      intervaloParque,
      acao,
      bandido,
      bandidoNoBanco,
      obra,
      obrasFeitas,
      socorro,
      historico,
      sirene,
      feitos,
      inativo,
      inatividadeAvisada,
      concluido,
    },
    eventos,
  };
}

/**
 * Só para inspeção em DEV (`?missao=`): pula as missões anteriores à pedida, aplicando o
 * efeito de cada uma (balões no carro, chave, ponte baixa…), e põe o carro perto do alvo.
 * Devolve o estado sem mudança se o passeio não tem aquela missão.
 */
export function pularParaMissao(estado, tipo, mapa = MAPA, { lugarForcado = null } = {}) {
  let indice = (estado.missoes || []).findIndex(m => ehMesmoTipoDeMissao(m.tipo, tipo));
  const defPedido = tipoDaMissao(tipo);
  if (indice < 0 && defPedido && (defPedido.familia === 'trabalho' || defPedido.veiculos?.includes(estado.veiculo || 'carro'))) {
    let missaoInjetada = null;
    let extraEstado = {};
    if (tipo === 'balao') {
      const cor = estado.baloesVisiveis?.[0] || 'vermelho';
      missaoInjetada = { tipo: 'balao', cor };
      if (!(estado.baloesVisiveis || []).includes(cor)) {
        extraEstado.baloesVisiveis = [...(estado.baloesVisiveis || []), cor];
      }
    } else if (tipo === 'casa') {
      missaoInjetada = { tipo: 'casa', numero: 1 };
    } else if (tipo === 'balaoParaCasa') {
      const cor = estado.baloesVisiveis?.[0] || 'azul';
      missaoInjetada = { tipo: 'levar', item: 'balao', cor, numero: 1 };
      if (!(estado.baloesVisiveis || []).includes(cor)) {
        extraEstado.baloesVisiveis = [...(estado.baloesVisiveis || []), cor];
      }
    } else if (tipo === 'levar') {
      missaoInjetada = { tipo: 'levar', origem: 'loja', item: 'pizza' };
    } else {
      missaoInjetada = defPedido.prepararMissao({ estado, mapa, lugarForcado }) || { tipo };
      if (tipo === 'ponte') extraEstado.ponte = { baixa: false, progresso: 0, descendo: false, subindo: false };
      if (tipo === 'chave') extraEstado.portao = { aberto: false, comChave: false, progresso: 0, abrindo: false };
      if (tipo === 'portao') extraEstado.portao = { aberto: false, comChave: true, progresso: 0, abrindo: false };
    }
    const extras = [missaoInjetada, { tipo: ehVeiculoQueVoa(estado.veiculo) ? 'heliporto' : 'garagem' }];
    const estadoComMissao = { ...estado, ...extraEstado, missoes: extras, indiceMissao: 0 };
    const prep = prepararMissaoAtual(estadoComMissao, mapa, { lugarForcado });
    return pularParaMissao(prep.estado, tipo, mapa, { lugarForcado });
  }
  if (indice < 0) return estado;
  let proximoEstado = {
    ...estado,
    baloesNoCarro: [],
    baloesEntregues: [],
    itens: [],
    passageiro: null,
    sujo: false,
    lavando: false,
    ponte: { ...estado.ponte },
    portao: { ...estado.portao },
  };
  for (const missao of estado.missoes.slice(0, indice)) {
    const def = tipoDaMissao(missao.tipo);
    if (def?.aplicarPuloAnterior) {
      proximoEstado = def.aplicarPuloAnterior(proximoEstado, missao);
    }
  }
  const missaoAlvo = estado.missoes[indice];
  const defAlvo = tipoDaMissao(missaoAlvo?.tipo);
  const pertoDoAlvo = defAlvo?.noPertoDoAlvo
    || missaoAlvo?.lugar?.aresta?.[0]
    || 'x0z0';
  const no = mapa.nos[pertoDoAlvo] ? pertoDoAlvo : proximoEstado.carro.no;
  const pulado = {
    ...proximoEstado,
    indiceMissao: indice,
    carro: {
      ...proximoEstado.carro,
      no,
      trecho: null,
      direcao: 'sul',
      velocidade: 0,
      pedido: null,
      paradoNoAlvo: null,
      paradoNoSinal: false,
    },
  };
  const forca = lugarForcado || (tipo === 'pulos' && !missaoAlvo?.brincadeira ? 'pulos' : null);
  let preparado = prepararMissaoAtual(pulado, mapa, { lugarForcado: forca }).estado;
  const missaoFinal = preparado.missoes?.[indice];
  if (defAlvo?.aoPularPara && missaoFinal) {
    preparado = defAlvo.aoPularPara(preparado, missaoFinal);
  }
  const finalizarPulo = est => {
    if (est.direcao !== 'livre') return est;
    const noId = est.carro?.no;
    const noObj = noId ? obterNo(noId, mapa) : null;
    const ehParqueAtivo = Boolean(est.brincadeira?.ativo && noId === NO_PARQUE);
    let ponto;
    if (noObj) {
      ponto = pontoDeRuaMaisPerto(noObj.x, noObj.z, Math.PI, mapa, {
        ponteBaixa: est.ponte?.baixa ?? true,
        portaoAberto: est.portao?.aberto ?? true,
      });
    } else {
      ponto = {
        x: mapa.carroInicial?.x ?? -1.1,
        z: mapa.carroInicial?.z ?? -7.5,
        rumo: mapa.carroInicial?.rotacaoY ?? Math.PI,
      };
    }
    return {
      ...est,
      carro: {
        ...est.carro,
        no: ehParqueAtivo ? NO_PARQUE : null,
        trecho: null,
        x: ponto.x,
        z: ponto.z,
        rumo: ehParqueAtivo ? Math.PI : ponto.rumo,
        direcao: ehParqueAtivo ? 'sul' : direcaoCardealDoRumo(ponto.rumo),
        velocidade: 0,
        volante: 0,
        taxaGiro: 0,
        marchaAuto: false,
        curvaAssistida: null,
        encaixe: null,
        anelIgnorado: null,
      },
    };
  };

  if (missaoFinal?.tipo === 'bandido' && missaoFinal.bandidoInicial) {
    const casaAresta = missaoFinal.casa?.aresta;
    const noCasa = casaAresta?.[0];
    return finalizarPulo({
      ...preparado,
      bandido: { ...missaoFinal.bandidoInicial },
      sirene: 3,
      carro: {
        ...preparado.carro,
        no: noCasa && mapa.nos[noCasa] ? noCasa : preparado.carro.no,
      },
    });
  }
  if (!defAlvo?.noPertoDoAlvo && missaoFinal?.lugar?.aresta?.[0] && mapa.nos[missaoFinal.lugar.aresta[0]]) {
    return finalizarPulo({
      ...preparado,
      carro: {
        ...preparado.carro,
        no: missaoFinal.lugar.aresta[0],
      },
    });
  }
  return finalizarPulo(preparado);
}
