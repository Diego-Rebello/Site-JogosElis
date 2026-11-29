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
import { estaNaCurva } from './animacoes.js';
import { CORES_BALAO, alvoDaMissao, balaoJaNoCarro, montarPasseio } from './missoes.js';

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
/** Pulo fofinho do dino de um bloco para o próximo (Etapa 6). */
export const DURACAO_PULO_DINO = 0.9;
/** Pulo duplo de festa no último bloco, antes de a missão terminar. */
export const DURACAO_FESTA_DINO = 1.2;

const PROXIMA_COR = Object.freeze({ verde: 'amarelo', amarelo: 'vermelho', vermelho: 'verde' });
// Folga além da distância de freio: perto assim da linha, o verde não troca (não dá para frear).
const FOLGA_COMPROMISSO = 0.6;
// Do centro do carro ao para-choque da frente (2,35 m × escala 1,2, Apêndice B) e uma folga:
// no sinal o carro para com a frente na linha de pare, não com o meio.
export const FRENTE_DO_CARRO = (2.35 * 1.2) / 2 + 0.15;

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
  return Math.hypot(ponto.x - noDe.x, ponto.z - noDe.z);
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
export function linhaDoSemaforo(mapa = MAPA) {
  if (LINHAS_POR_MAPA.has(mapa)) return LINHAS_POR_MAPA.get(mapa);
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
            distancia: Math.max(0, Math.hypot(ponto.x - a.x, ponto.z - a.z) - FRENTE_DO_CARRO),
          });
        }
      }
    }
  }
  LINHAS_POR_MAPA.set(mapa, linha);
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

function alvoCompativelComMissao(alvo, missao, baloesVisiveis, baloesNoCarro, portao) {
  if (!missao) return false;
  const procuraBalao = missao.tipo === 'balao'
    || (missao.tipo === 'balaoParaCasa' && !balaoJaNoCarro(missao, baloesNoCarro));
  if (procuraBalao) {
    return alvo.tipo === 'balao'
      && baloesVisiveis.includes(alvo.cor)
      && !baloesNoCarro.includes(alvo.cor);
  }
  if (missao.tipo === 'casa' || missao.tipo === 'balaoParaCasa') {
    return alvo.tipo === 'casa';
  }
  if (missao.tipo === 'chave') {
    return alvo.tipo === 'chave' && !portao?.comChave && !portao?.aberto;
  }
  return false;
}

function alvoEhCerto(alvo, missao, baloesNoCarro = []) {
  if (!missao || !alvo) return false;
  if (missao.tipo === 'balao') return alvo.tipo === 'balao' && alvo.cor === missao.cor;
  if (missao.tipo === 'casa') return alvo.tipo === 'casa' && alvo.numero === missao.numero;
  if (missao.tipo === 'balaoParaCasa') {
    return balaoJaNoCarro(missao, baloesNoCarro)
      ? alvo.tipo === 'casa' && alvo.numero === missao.numero
      : alvo.tipo === 'balao' && alvo.cor === missao.cor;
  }
  if (missao.tipo === 'chave') return alvo.tipo === 'chave';
  if (missao.tipo === 'garagem') return alvo.tipo === 'garagem';
  return false;
}

/** Devolve a missão ativa no momento, ou null se o passeio acabou ou é livre. */
export function missaoAtualDe(estado) {
  if (!estado || estado.concluido) return null;
  return estado.missoes?.[estado.indiceMissao] || null;
}

/** Alvo do mapa para onde a missão atual manda ir agora (no “balão para a casa”, a parte certa). */
export function alvoAtualDe(estado, mapa = MAPA) {
  return alvoDaMissao(missaoAtualDe(estado), mapa, {
    baloesNoCarro: estado?.baloesNoCarro || [],
    proximoBloco: estado?.blocos?.proximo || 1,
  });
}

/** O carro está parado num nó ao lado da ponte levantada (é quando aparece “Baixar a ponte”). */
export function carroNaCabeceiraDaPonte(estado, mapa = MAPA) {
  const no = estado?.carro?.no;
  if (!no || estado.ponte?.baixa || estado.ponte?.descendo || estado.ponte?.subindo) return false;
  return Object.values(saidasDoNo(no, mapa)).some(saida => saida?.aresta?.ponte);
}

/** O carro está andando (ou parado) em cima do trecho da ponte. */
function carroSobreAPonte(estado, mapa) {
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
  if (!estado.ponte?.baixa) return missaoAtualDe(estado)?.tipo === 'ponte' || estado.nivel === 'livre';
  return estado.nivel === 'livre' && !carroSobreAPonte(estado, mapa);
}

/** O carro está parado na entrada do parque, ao lado dos blocos. */
export function carroNoParque(estado) {
  return estado?.carro?.no === NO_PARQUE;
}

/**
 * É a vez do dino (a câmera vai para os blocos)? Na missão dos pulos, depois que o carro
 * estacionou; no Passeio livre, enquanto o carro está parado na entrada do parque.
 */
export function vezDoDino(estado) {
  if (!estado || estado.concluido) return false;
  if (estado.nivel === 'livre') return carroNoParque(estado);
  return Boolean(estado.blocos?.ativo) && missaoAtualDe(estado)?.tipo === 'pulos';
}

/** Os blocos do parque respondem ao toque agora? Só na vez do dino. */
export function blocosTocaveis(estado, _mapa = MAPA) {
  return vezDoDino(estado);
}

/** Número do bloco num id de toque (`bloco-3` → 3), ou null. */
function numeroDoBloco(toque, mapa) {
  const m = /^bloco-(\d+)$/.exec(String(toque || ''));
  if (!m) return null;
  const numero = Number(m[1]);
  return mapa.blocos?.some(b => b.numero === numero) ? numero : null;
}

/** Cria o estado inicial do passeio com o carro parado na largada, virado para o sul. */
export function criarEstadoInicial({
  nivel = 'curto',
  missoes = [],
  baloesVisiveis = null,
  ponteBaixa = true,
  portaoAberto = true,
  noInicial = NO_LARGADA,
} = {}) {
  return {
    nivel,
    missoes: Array.isArray(missoes) ? missoes.map(m => ({ ...m })) : [],
    indiceMissao: 0,
    tentativas: 0,
    ajudaVisivel: false,
    baloesVisiveis: Array.isArray(baloesVisiveis) ? [...baloesVisiveis] : [...CORES_BALAO],
    carro: {
      no: noInicial,
      trecho: null,
      direcao: 'sul',
      velocidade: 0,
      pedido: null,
      distanciaTotal: 0,
      paradoNoAlvo: null,
      alvoIgnorado: null,
      setaRetidaAoParar: null,
      paradoNoSinal: false,
    },
    // Começa verde: o primeiro toque na largada já passa pelo cruzamento.
    semaforo: { cor: 'verde', tempo: 0, avisado: false, tempoAviso: 0, espera: null },
    ponte: { baixa: ponteBaixa, progresso: ponteBaixa ? 1 : 0, descendo: false, subindo: false },
    portao: { aberto: portaoAberto, comChave: false, progresso: portaoAberto ? 1 : 0, abrindo: false },
    baloesNoCarro: [],
    baloesEntregues: [],
    // emCima: bloco onde o dino está (0 = no chão); pulo: { de, para, tempo, duracao, festa }.
    blocos: { ativo: false, proximo: 1, emCima: 0, pulo: null },
    feitos: { baloes: 0, casas: [], ponte: false, portao: false, pulos: false },
    inativo: 0,
    inatividadeAvisada: false,
    concluido: false,
  };
}

/** Sorteia as missões do nível pedido e devolve o estado inicial pronto para jogar. */
export function criarPasseio({
  nivel = 'curto',
  sortear = Math.random,
  missoes,
  baloesVisiveis,
} = {}) {
  const plano = montarPasseio(nivel, sortear);
  return criarEstadoInicial({
    nivel: plano.nivel,
    missoes: missoes ?? plano.missoes,
    baloesVisiveis: baloesVisiveis ?? plano.baloesVisiveis,
    ponteBaixa: plano.ponteBaixa,
    portaoAberto: plano.portaoAberto,
  });
}

/** Informa quais das 4 setas têm rua disponível no momento (parado ou no próximo nó). */
export function saidasDisponiveis(estado, mapa = MAPA) {
  const { carro } = estado;
  const nenhuma = { cima: false, baixo: false, esquerda: false, direita: false };
  // Esperando o sinal abrir, nenhuma seta faz nada: a criança só espera a contagem.
  if (carro.paradoNoSinal) return nenhuma;
  // Estacionado no parque, a vez é do dino: as setas voltam quando os pulos acabam.
  if (estado.blocos?.ativo) return nenhuma;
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
 * Calcula a rota mais curta no grafo desde a posição atual do carrinho até a parada
 * do alvo da missão atual. Devolve `{ pontos, proximaSeta, alvo }` ou `null`.
 */
export function rotaAteAlvo(estado, mapa = MAPA) {
  const alvo = alvoAtualDe(estado, mapa);
  if (!alvo || !alvo.aresta || !alvo.parada) return null;

  const { carro } = estado;
  const posCarro = posCarroNoEixo(carro, mapa);
  if (!posCarro) return null;

  let pontos = null;
  if (carro.trecho && arestaIgual(alvo.aresta, carro.trecho.de, carro.trecho.para)) {
    pontos = [];
    adicionarPontoSemDuplicata(pontos, posCarro);
    adicionarPontoSemDuplicata(pontos, alvo.parada);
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
    adicionarPontoSemDuplicata(pontos, alvo.parada);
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
function localizarProximoAlvoNoTrecho(estado, carro, missao, baloesNoCarro, mapa) {
  if (!carro.trecho || !missao) return null;
  const { de, para, comprimento, distancia } = carro.trecho;
  const baloesVisiveis = estado.baloesVisiveis || CORES_BALAO;
  const aFrente = [];

  for (const alvo of mapa.alvos) {
    if (!arestaIgual(alvo.aresta, de, para)) continue;
    if (!alvoCompativelComMissao(alvo, missao, baloesVisiveis, baloesNoCarro, estado.portao)) continue;

    const distAlvo = distanciaNoTrecho(alvo.parada, de, para, mapa);
    if (distAlvo < distancia - 1e-4 || distAlvo >= comprimento - 1e-4) continue;
    if (alvo.id === carro.alvoIgnorado && Math.abs(distAlvo - distancia) < 0.25) continue;
    aFrente.push({ alvo, distAlvo, certo: alvoEhCerto(alvo, missao, baloesNoCarro) });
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

/**
 * Avança o estado do passeio por `dt` segundos com base na entrada do jogador.
 * Devolve `{ estado, eventos }` sem mutar o estado recebido.
 */
export function avancarPasseio(estado, dt, entrada = {}, mapa = MAPA) {
  if (estado.concluido) {
    return { estado, eventos: [] };
  }

  const carro = {
    ...estado.carro,
    trecho: estado.carro.trecho ? { ...estado.carro.trecho } : null,
  };
  const baloesNoCarro = [...(estado.baloesNoCarro || [])];
  const baloesEntregues = [...(estado.baloesEntregues || [])];
  const feitos = {
    ...(estado.feitos || { baloes: 0, casas: [], ponte: false, portao: false, pulos: false }),
    casas: [...(estado.feitos?.casas || [])],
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
  const blocos = { ativo: false, proximo: 1, emCima: 0, pulo: null, ...(estado.blocos || {}) };
  if (blocos.pulo) blocos.pulo = { ...blocos.pulo };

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
  const linha = linhaDoSemaforo(mapa);

  const missaoAgora = () => (concluido ? null : (estado.missoes?.[indiceMissao] || null));
  const alvoDoTipo = tipo => mapa.alvos.find(a => a.tipo === tipo) || { id: tipo, tipo };
  const zerarAjuda = () => {
    tentativas = 0;
    ajudaVisivel = false;
    inativo = 0;
    inatividadeAvisada = false;
  };
  const cumprirMissao = (missao, alvo) => {
    eventos.push({ tipo: 'alvoCerto', missao, alvo });
    eventos.push({ tipo: 'missaoCumprida', missao, indice: indiceMissao });
    indiceMissao += 1;
    zerarAjuda();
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

  // --- Pulos do dino (Etapa 6) ---------------------------------------------------------
  if (blocos.pulo && dtSeguro > 0) {
    const pulo = blocos.pulo;
    pulo.tempo += dtSeguro;
    if (pulo.tempo + 1e-9 >= pulo.duracao) {
      const missao = missaoAgora();
      if (pulo.festa) {
        // Fim do pulo duplo no último bloco: missão cumprida, a câmera volta e as setas também.
        blocos.pulo = null;
        blocos.ativo = false;
        feitos.pulos = true;
        eventos.push({ tipo: 'pulosCompletos', quantidade: missao?.quantidade || blocos.emCima });
        if (missao?.tipo === 'pulos') {
          cumprirMissao(missao, mapa.alvos.find(a => a.id === `bloco-${blocos.emCima}`) || alvoDoTipo('bloco'));
        }
      } else {
        blocos.emCima = pulo.para;
        eventos.push({ tipo: 'puloCerto', numero: pulo.para });
        if (missao?.tipo === 'pulos' && blocos.ativo) {
          blocos.proximo = pulo.para + 1;
          blocos.pulo = pulo.para >= (missao.quantidade || 3)
            ? { de: pulo.para, para: pulo.para, tempo: 0, duracao: DURACAO_FESTA_DINO, festa: true }
            : null;
        } else {
          blocos.pulo = null;
        }
      }
    }
  }

  const blocoTocado = numeroDoBloco(entrada?.tocou, mapa);
  if (blocoTocado !== null) {
    const tocaveis = blocosTocaveis({ ...estado, indiceMissao, concluido, carro, blocos }, mapa);
    if (!tocaveis) {
      eventos.push({ tipo: 'toqueSemEfeito', alvo: 'bloco', numero: blocoTocado });
    } else if (blocos.pulo) {
      // No meio de um pulo o toque não vale nada (nem conta tentativa): o dino está no ar.
    } else if (estado.nivel === 'livre') {
      // Passeio livre: o dino pula para qualquer bloco tocado (no mesmo bloco, um pulinho).
      blocos.pulo = { de: blocos.emCima, para: blocoTocado, tempo: 0, duracao: DURACAO_PULO_DINO, festa: false };
      eventos.push({ tipo: 'puloComecou', numero: blocoTocado });
    } else if (blocoTocado === blocos.proximo) {
      blocos.pulo = { de: blocos.emCima, para: blocoTocado, tempo: 0, duracao: DURACAO_PULO_DINO, festa: false };
      eventos.push({ tipo: 'puloComecou', numero: blocoTocado });
    } else {
      tentativas += 1;
      eventos.push({
        tipo: 'puloErrado',
        numero: blocoTocado,
        esperado: blocos.proximo,
        missao: missaoAgora(),
        tentativas,
      });
      if (tentativas >= 2 && !ajudaVisivel) {
        ajudaVisivel = true;
        eventos.push({ tipo: 'mostrarAjuda', missao: missaoAgora(), motivo: 'tentativas' });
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

  if (blocos.ativo) {
    // Estacionado no parque durante os pulos: as setas esperam o dino terminar.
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
  if (dtSeguro > 0 && carro.trecho && !carro.paradoNoAlvo && !carro.paradoNoSinal) {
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
    // Na missão dos pulos o carro estaciona na entrada do parque, mesmo segurando a seta.
    const estacionaNoParque = carro.trecho.para === NO_PARQUE && missaoAntesDoPasso?.tipo === 'pulos';
    const proximaSeta = estacionaNoParque
      ? null
      : (pedidoValido
        ? carro.pedido
        : ((seguirReto && saidasProx[setaAtual]) ? setaAtual : null));

    // Na curva em U o caminho desenhado é bem mais longo que o trecho andado: vai devagar.
    const fazendoMeiaVolta = estaNaCurva(carro, mapa)
      && SETA_OPOSTA[SETA_POR_DIRECAO[carro.trecho.direcaoAnterior]] === setaAtual;
    const vTeto = fazendoMeiaVolta ? vMax * FATOR_MEIA_VOLTA : vMax;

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
      eventos.push({ tipo: 'paradaNoAlvo', alvo: alvoParado });

      if (alvoEhCerto(alvoParado, missaoAntesDoPasso, baloesNoCarro)) {
        const missao = missaoAntesDoPasso;
        if (missao.tipo === 'balao') {
          if (!baloesNoCarro.includes(missao.cor)) baloesNoCarro.push(missao.cor);
          feitos.baloes += 1;
          cumprirMissao(missao, alvoParado);
        } else if (missao.tipo === 'casa') {
          if (!feitos.casas.includes(missao.numero)) feitos.casas.push(missao.numero);
          cumprirMissao(missao, alvoParado);
        } else if (missao.tipo === 'balaoParaCasa' && alvoParado.tipo === 'balao') {
          // Primeira parte: o balão vai para a antena; a missão continua até a casa.
          baloesNoCarro.push(missao.cor);
          feitos.baloes += 1;
          eventos.push({ tipo: 'alvoCerto', missao, alvo: alvoParado, parcial: true });
          zerarAjuda();
        } else if (missao.tipo === 'balaoParaCasa') {
          baloesNoCarro.splice(baloesNoCarro.indexOf(missao.cor), 1);
          baloesEntregues.push({ cor: missao.cor, numero: missao.numero });
          if (!feitos.casas.includes(missao.numero)) feitos.casas.push(missao.numero);
          cumprirMissao(missao, alvoParado);
        } else if (missao.tipo === 'chave') {
          portao.comChave = true;
          eventos.push({ tipo: 'pegouChave' });
          cumprirMissao(missao, alvoParado);
        }
      } else {
        tentativas += 1;
        inativo = 0;
        inatividadeAvisada = false;
        eventos.push({
          tipo: 'alvoErrado',
          missao: missaoAntesDoPasso,
          alvo: alvoParado,
          tentativas,
        });
        if (tentativas >= 2 && !ajudaVisivel) {
          ajudaVisivel = true;
          eventos.push({
            tipo: 'mostrarAjuda',
            missao: missaoAntesDoPasso,
            motivo: 'tentativas',
          });
        }
      }
    } else if (carro.trecho.distancia >= carro.trecho.comprimento) {
      const excesso = carro.trecho.distancia - carro.trecho.comprimento;
      const noChegada = carro.trecho.para;
      eventos.push({ tipo: 'chegouNoCruzamento', no: noChegada });

      if (noChegada === NO_GARAGEM && missaoAntesDoPasso?.tipo === 'garagem') {
        carro.distanciaTotal = Math.max(0, carro.distanciaTotal - excesso);
        carro.no = noChegada;
        carro.trecho = null;
        carro.velocidade = 0;
        carro.pedido = null;
        carro.alvoIgnorado = null;

        const alvoGaragem = alvoDoTipo('garagem');
        eventos.push({ tipo: 'paradaNoAlvo', alvo: alvoGaragem });
        eventos.push({ tipo: 'alvoCerto', missao: missaoAntesDoPasso, alvo: alvoGaragem });
        eventos.push({ tipo: 'missaoCumprida', missao: missaoAntesDoPasso, indice: indiceMissao });
        eventos.push({ tipo: 'passeioConcluido', nivel: estado.nivel });

        indiceMissao = estado.missoes.length;
        zerarAjuda();
        concluido = true;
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
      const alvoIgn = mapa.alvos.find(a => a.id === carro.alvoIgnorado);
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

  // --- Chegou ao parque na missão dos pulos: estaciona e a vez é do dino ---------------
  if (
    carro.no === NO_PARQUE && !blocos.ativo && !blocos.pulo
    && missaoAgora()?.tipo === 'pulos'
  ) {
    blocos.ativo = true;
    blocos.proximo = Math.max(1, blocos.proximo || 1);
    // A trilha até o parque já não serve; a ajuda dos blocos começa do zero.
    zerarAjuda();
    eventos.push({ tipo: 'chegouNoParque', missao: missaoAgora() });
  }

  // --- Inatividade ---------------------------------------------------------------------
  const missaoAtual = missaoAgora();
  const emMovimento = Boolean(carro.trecho && !carro.paradoNoAlvo && !carro.paradoNoSinal);
  // Esperando o sinal, a ponte descer ou o portão abrir, a criança não precisa fazer nada.
  const esperandoBrinquedo = Boolean(
    carro.paradoNoSinal || ponte.descendo || ponte.subindo || portao.abrindo || blocos.pulo,
  );
  const houveAcao = eventos.length > 0 || Boolean(entrada?.tocou)
    || (Boolean(seta) && !entradaBloqueadaAoParar);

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
      indiceMissao,
      tentativas,
      ajudaVisivel,
      carro,
      semaforo,
      ponte,
      portao,
      baloesNoCarro,
      baloesEntregues,
      blocos,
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
export function pularParaMissao(estado, tipo, mapa = MAPA) {
  const indice = (estado.missoes || []).findIndex(m => m.tipo === tipo);
  if (indice < 0) return estado;
  const baloesNoCarro = [];
  const baloesEntregues = [];
  const ponte = { ...estado.ponte };
  const portao = { ...estado.portao };
  for (const missao of estado.missoes.slice(0, indice)) {
    if (missao.tipo === 'balao') baloesNoCarro.push(missao.cor);
    if (missao.tipo === 'balaoParaCasa') baloesEntregues.push({ cor: missao.cor, numero: missao.numero });
    if (missao.tipo === 'chave') portao.comChave = true;
    if (missao.tipo === 'ponte') Object.assign(ponte, { baixa: true, progresso: 1, descendo: false });
    if (missao.tipo === 'portao') Object.assign(portao, { aberto: true, progresso: 1, abrindo: false });
    if (missao.tipo === 'pulos') estado = { ...estado, feitos: { ...estado.feitos, pulos: true } };
  }
  const pertoDoAlvo = {
    ponte: 'x0z0',
    portao: 'ponteNorte',
    // Nos pulos o carro já começa estacionado no parque, com a vez do dino.
    pulos: NO_PARQUE,
    garagem: 'ponteNorte',
  }[tipo] || 'x0z0';
  const no = mapa.nos[pertoDoAlvo] ? pertoDoAlvo : estado.carro.no;
  const blocos = tipo === 'pulos'
    ? { ativo: true, proximo: 1, emCima: 0, pulo: null }
    : { ...estado.blocos };
  return {
    ...estado,
    indiceMissao: indice,
    baloesNoCarro,
    baloesEntregues,
    ponte,
    portao,
    blocos,
    carro: {
      ...estado.carro,
      no,
      trecho: null,
      direcao: 'sul',
      velocidade: 0,
      pedido: null,
      paradoNoAlvo: null,
      paradoNoSinal: false,
    },
  };
}
