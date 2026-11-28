/**
 * jogo.js — estado e regras puras do movimento do carrinho no grafo de ruas.
 *
 * Não importa three nem toca no DOM.
 */
import { DIRECOES_DA_TELA, MAPA, NO_LARGADA, obterNo, saidasDoNo } from './mapa.js';

export const VELOCIDADE_POR_NIVEL = Object.freeze({
  curto: 4.0,
  medio: 4.5,
  longo: 5.0,
  livre: 4.5,
});

export const TEMPO_ACELERACAO = 0.4;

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

/** Cria o estado inicial do passeio com o carro parado na largada, virado para o sul. */
export function criarEstadoInicial({ nivel = 'curto' } = {}) {
  return {
    nivel,
    missoes: [],
    indiceMissao: 0,
    tentativas: 0,
    ajudaVisivel: false,
    carro: {
      no: NO_LARGADA,
      trecho: null,
      direcao: 'sul',
      velocidade: 0,
      pedido: null,
      distanciaTotal: 0,
    },
    semaforo: { cor: 'vermelho', tempo: 0 },
    ponte: { baixa: true, progresso: 1 },
    portao: { aberto: true, comChave: false },
    baloesNoCarro: [],
    blocos: { proximo: 1 },
    feitos: { baloes: 0, casas: [], ponte: false, portao: false, pulos: false },
    inativo: 0,
    concluido: false,
  };
}

/** Informa quais das 4 setas têm rua disponível no momento (parado ou no próximo nó). */
export function saidasDisponiveis(estado, mapa = MAPA) {
  const { carro } = estado;
  if (carro.no) {
    const saidas = saidasDoNo(carro.no, mapa);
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
    const saidasProx = saidasDoNo(carro.trecho.para, mapa);
    return {
      cima: oposta === 'cima' || Boolean(saidasProx.cima),
      baixo: oposta === 'baixo' || Boolean(saidasProx.baixo),
      esquerda: oposta === 'esquerda' || Boolean(saidasProx.esquerda),
      direita: oposta === 'direita' || Boolean(saidasProx.direita),
    };
  }
  return { cima: false, baixo: false, esquerda: false, direita: false };
}

/**
 * Avança o estado do passeio por `dt` segundos com base na entrada do jogador.
 * Devolve `{ estado, eventos }` sem mutar o estado recebido.
 */
export function avancarPasseio(estado, dt, entrada = {}, mapa = MAPA) {
  const carro = {
    ...estado.carro,
    trecho: estado.carro.trecho ? { ...estado.carro.trecho } : null,
  };
  const dtSeguro = Math.max(0, Math.min(Number(dt) || 0, 0.1));
  const seta = entrada?.seta || null;
  const segurando = Boolean(entrada?.segurando);
  const vMax = VELOCIDADE_POR_NIVEL[estado.nivel] ?? VELOCIDADE_POR_NIVEL.curto;
  const aceleracao = vMax / TEMPO_ACELERACAO;
  const eventos = [];

  if (carro.no) {
    if (seta && DIRECOES_DA_TELA[seta]) {
      const saida = saidasDoNo(carro.no, mapa)[seta];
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
        eventos.push({ tipo: 'partiu', de, para, direcao: carro.direcao });
      } else if (!segurando) {
        eventos.push({ tipo: 'semRua', seta });
      }
    }
  } else if (carro.trecho && seta && DIRECOES_DA_TELA[seta]) {
    const setaAtual = SETA_POR_DIRECAO[carro.direcao];
    if (seta === SETA_OPOSTA[setaAtual]) {
      const ant = carro.trecho;
      const novaDist = Math.max(0, ant.comprimento - ant.distancia);
      const dirAnterior = carro.direcao;
      carro.direcao = DIRECOES_DA_TELA[seta].direcao;
      carro.pedido = null;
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
    } else if (seta === setaAtual) {
      if (!segurando) carro.pedido = null;
    } else {
      const saidasProx = saidasDoNo(carro.trecho.para, mapa);
      if (saidasProx[seta]) {
        carro.pedido = seta;
      } else if (!segurando) {
        eventos.push({ tipo: 'semRua', seta });
      }
    }
  }

  if (dtSeguro > 0 && carro.trecho) {
    const saidasProx = saidasDoNo(carro.trecho.para, mapa);
    const setaAtual = SETA_POR_DIRECAO[carro.direcao];
    const proximaSeta = (carro.pedido && saidasProx[carro.pedido])
      ? carro.pedido
      : ((segurando && seta === setaAtual && saidasProx[setaAtual]) ? setaAtual : null);

    const restante = Math.max(0, carro.trecho.comprimento - carro.trecho.distancia);
    const distFreio = (carro.velocidade * carro.velocidade) / (2 * aceleracao);

    if (!proximaSeta && restante <= distFreio + 0.05) {
      const vFreio = Math.max(0.35, Math.sqrt(2 * aceleracao * restante));
      const vDesejada = Math.min(vMax, vFreio);
      if (carro.velocidade > vDesejada) {
        carro.velocidade = Math.max(vDesejada, carro.velocidade - aceleracao * dtSeguro);
      } else {
        carro.velocidade = Math.min(vDesejada, carro.velocidade + aceleracao * dtSeguro);
      }
    } else {
      carro.velocidade = Math.min(vMax, carro.velocidade + aceleracao * dtSeguro);
    }

    const delta = carro.velocidade * dtSeguro;
    carro.trecho.distancia += delta;
    carro.distanciaTotal += delta;

    if (carro.trecho.distancia >= carro.trecho.comprimento) {
      const excesso = carro.trecho.distancia - carro.trecho.comprimento;
      const noChegada = carro.trecho.para;
      eventos.push({ tipo: 'chegouNoCruzamento', no: noChegada });

      if (proximaSeta && saidasProx[proximaSeta]) {
        const proxSaida = saidasProx[proximaSeta];
        const novoComp = comprimentoEntreNos(noChegada, proxSaida.no, mapa);
        const dirAnterior = carro.direcao;
        carro.direcao = DIRECOES_DA_TELA[proximaSeta].direcao;
        carro.pedido = null;
        carro.no = null;
        carro.trecho = {
          de: noChegada,
          para: proxSaida.no,
          comprimento: novoComp,
          distancia: Math.min(excesso, novoComp * 0.5),
          direcaoAnterior: dirAnterior,
          distanciaCurvaInicio: 0,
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
      }
    }
  }

  return {
    estado: { ...estado, carro },
    eventos,
  };
}
