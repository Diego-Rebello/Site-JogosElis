/**
 * animacoes.js — curvas puras de animação e cálculo contínuo da pose do carrinho
 * (faixa da direita e arco suave nas esquinas).
 *
 * Não importa three nem toca no DOM.
 */
import { DIRECOES_DA_TELA, MAPA, obterNo, proximoNoDeDecisao, saidasDoNo } from './mapa.js';

export const RAIO_CURVA = 1.5;
export const INCLINACAO_MAXIMA = (6 * Math.PI) / 180;
const K_ARCO = 0.5522847498;

export const VETOR_POR_DIRECAO = Object.freeze({
  sul: Object.freeze({ dx: 0, dz: 1 }),
  norte: Object.freeze({ dx: 0, dz: -1 }),
  leste: Object.freeze({ dx: 1, dz: 0 }),
  oeste: Object.freeze({ dx: -1, dz: 0 }),
});

/** Sobe e desce rápido, desacelera no fim e quica uma vez (ponte, portão). */
export function moleDeChegada(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const c4 = (2 * Math.PI) / 3;
  return 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
}

/**
 * Pulo fofinho: agacha (amassa), sobe em arco, estica no ar, pousa e balança.
 * Devolve `{ altura, escalaY }` para `t` de 0 a 1 do pulo.
 */
export function puloFofinho(t, alturaMaxima = 1.4) {
  if (t <= 0 || t >= 1) return { altura: 0, escalaY: 1 };
  if (t < 0.15) {
    const k = t / 0.15;
    return { altura: 0, escalaY: 1 - 0.25 * Math.sin((k * Math.PI) / 2) };
  }
  if (t < 0.75) {
    const k = (t - 0.15) / 0.6;
    return {
      altura: alturaMaxima * 4 * k * (1 - k),
      escalaY: 1 + 0.18 * Math.sin(k * Math.PI),
    };
  }
  const k = (t - 0.75) / 0.25;
  return {
    altura: 0,
    escalaY: 1 - 0.22 * Math.exp(-4 * k) * Math.cos(k * Math.PI * 3),
  };
}

/** Aproximação exponencial independente da taxa de quadros. */
export function suavizar(atual, alvo, dt, k) {
  if (dt <= 0 || k <= 0) return atual;
  return atual + (alvo - atual) * (1 - Math.exp(-k * dt));
}

/** Lado direito no plano XZ (`frente × cima = (-dz, dx)`). */
export function ladoDireito(dx, dz, deslocamento = 1.1) {
  return { x: -dz * deslocamento || 0, z: dx * deslocamento || 0 };
}

/** Rotação Y do modelo do carro (frente do modelo em `-z`). */
export function rotacaoParaDirecao(dx, dz) {
  return Math.atan2(-dx || 0, -dz || 0) || 0;
}

/**
 * Onde começa e quanto mede a curva do trecho atual (esquina ou meia-volta), em metros
 * contados a partir do nó de origem do trecho. Sem curva, devolve comprimento 0.
 * A curva cabe até o próximo nó onde se pode virar: nós de passagem (seguir reto) não a
 * cortam, e assim ela continua igual quando o carro passa de um trecho para o seguinte.
 */
export function curvaDoTrecho(carro, mapa = MAPA) {
  const { trecho } = carro;
  if (!trecho || !trecho.direcaoAnterior || trecho.direcaoAnterior === carro.direcao) {
    return { inicio: 0, comprimento: 0 };
  }
  const u1 = VETOR_POR_DIRECAO[trecho.direcaoAnterior];
  const u2 = VETOR_POR_DIRECAO[carro.direcao];
  const noDe = obterNo(trecho.de, mapa);
  const seta = Object.keys(DIRECOES_DA_TELA)
    .find(chave => DIRECOES_DA_TELA[chave].dx === u2.dx && DIRECOES_DA_TELA[chave].dz === u2.dz);
  const noLimite = obterNo(proximoNoDeDecisao(trecho.para, seta, mapa), mapa);
  const alcance = Math.abs(noLimite.x - noDe.x) + Math.abs(noLimite.z - noDe.z);
  const inicio = trecho.distanciaCurvaInicio || 0;
  const restante = Math.max(0.01, alcance - inicio);
  const meiaVolta = u1.dx * u2.dx + u1.dz * u2.dz < -0.5;
  return { inicio, comprimento: Math.min(meiaVolta ? 3.5 : RAIO_CURVA * 3, restante) };
}

/** O carro ainda está fazendo a curva do trecho (esquina ou meia-volta)? */
export function estaNaCurva(carro, mapa = MAPA) {
  const { inicio, comprimento } = curvaDoTrecho(carro, mapa);
  return comprimento > 0 && carro.trecho.distancia < inicio + comprimento;
}

/** Um nó é cruzamento quando tem saída tanto na vertical quanto na horizontal. */
function ehCruzamento(id, mapa) {
  const s = saidasDoNo(id, mapa);
  return Boolean((s.cima || s.baixo) && (s.esquerda || s.direita));
}

/**
 * Até quantos metros antes e depois de um cruzamento o recuo se espalha (revisão da Fase A).
 * Com 4,5 m e rampa reta o carro andava a 0,5× antes de todo cruzamento e a 1,5× depois,
 * com saltos de velocidade, mesmo seguindo reto. Com 8 m e rampa suave a velocidade muda
 * sem saltos, e o alvo mais perto de um cruzamento (5,5 m) fica a no máximo 0,6 m do lugar.
 */
export const ZONA_MAXIMA_RECUO = 8;

/** Rampa de 0 a 1 com derivada zero nas duas pontas (smoothstep). */
function rampaSuave(x) {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}

/**
 * Deslocamento longitudinal nas pontas de um trecho junto a cruzamentos, para a curva
 * de 90° entrar na borda do cruzamento sem nunca cruzar o eixo da faixa de saída (sem "S").
 * No nó o recuo é inteiro (`meiaRua`); ele some aos poucos até `ZONA_MAXIMA_RECUO` metros.
 */
function deslocamentoReto(s, comprimento, recuoDe, recuoPara) {
  if (comprimento <= 0) return 0;
  const doisLados = recuoDe > 0 && recuoPara > 0;
  const zona = Math.min(ZONA_MAXIMA_RECUO, doisLados ? comprimento / 2 : comprimento);
  let delta = 0;
  if (recuoDe > 0 && s < zona) {
    delta -= recuoDe * rampaSuave(1 - s / zona);
  }
  if (recuoPara > 0 && s > comprimento - zona) {
    delta -= recuoPara * rampaSuave((s - (comprimento - zona)) / zona);
  }
  return delta;
}

/**
 * Calcula posição XZ, rotação Y e inclinação lateral do carro a partir do estado.
 * Mantém a faixa da direita e faz arco suave nas esquinas e meias-voltas.
 */
export function poseDoCarro(estado, mapa = MAPA) {
  const { carro } = estado;
  const faixa = mapa.faixaDireita;
  const recuo = mapa.meiaRua;
  const u2 = VETOR_POR_DIRECAO[carro.direcao] || VETOR_POR_DIRECAO.sul;
  const r2 = ladoDireito(u2.dx, u2.dz, faixa);

  if (!carro.trecho) {
    const no = obterNo(carro.no, mapa);
    const recuoNo = ehCruzamento(carro.no, mapa) ? recuo : 0;
    return {
      x: no.x + r2.x - u2.dx * recuoNo,
      z: no.z + r2.z - u2.dz * recuoNo,
      rotacaoY: rotacaoParaDirecao(u2.dx, u2.dz),
      inclinacao: 0,
    };
  }

  const { trecho } = carro;
  const noDe = obterNo(trecho.de, mapa);
  const dirAnt = trecho.direcaoAnterior || carro.direcao;
  const u1 = VETOR_POR_DIRECAO[dirAnt] || u2;
  const recuoDe = ehCruzamento(trecho.de, mapa) ? recuo : 0;
  const recuoPara = ehCruzamento(trecho.para, mapa) ? recuo : 0;

  if (dirAnt === carro.direcao) {
    const sVis = trecho.distancia + deslocamentoReto(trecho.distancia, trecho.comprimento, recuoDe, recuoPara);
    return {
      x: noDe.x + u2.dx * sVis + r2.x,
      z: noDe.z + u2.dz * sVis + r2.z,
      rotacaoY: rotacaoParaDirecao(u2.dx, u2.dz),
      inclinacao: 0,
    };
  }

  const r1 = ladoDireito(u1.dx, u1.dz, faixa);
  const dotU = u1.dx * u2.dx + u1.dz * u2.dz;
  const dotR = u2.dx * r1.x + u2.dz * r1.z;
  const { inicio: s0, comprimento: comprimentoCurva } = curvaDoTrecho(carro, mapa);

  if (trecho.distancia >= s0 + comprimentoCurva) {
    const sVis = trecho.distancia + deslocamentoReto(trecho.distancia, trecho.comprimento, recuoDe, recuoPara);
    return {
      x: noDe.x + u2.dx * sVis + r2.x,
      z: noDe.z + u2.dz * sVis + r2.z,
      rotacaoY: rotacaoParaDirecao(u2.dx, u2.dz),
      inclinacao: 0,
    };
  }

  const t = Math.min(1, Math.max(0, (trecho.distancia - s0) / comprimentoCurva));
  const sEndRaw = s0 + comprimentoCurva;
  const sEnd = sEndRaw <= trecho.comprimento
    ? sEndRaw + deslocamentoReto(sEndRaw, trecho.comprimento, recuoDe, recuoPara)
    : sEndRaw;
  const p1 = {
    x: noDe.x + u2.dx * sEnd + r2.x,
    z: noDe.z + u2.dz * sEnd + r2.z,
  };

  let p0;
  let h1;
  let h2;
  if (dotU < -0.5) {
    const s0Vis = s0 >= 0
      ? s0 - deslocamentoReto(s0, trecho.comprimento, recuoDe, recuoPara)
      : s0;
    p0 = { x: noDe.x + u2.dx * s0Vis + r1.x, z: noDe.z + u2.dz * s0Vis + r1.z };
    h1 = Math.min(RAIO_CURVA * 2, comprimentoCurva * 0.9);
    h2 = h1;
  } else {
    p0 = { x: noDe.x + r1.x - u1.dx * recuoDe, z: noDe.z + r1.z - u1.dz * recuoDe };
    const d1 = recuoDe - dotR;
    const d2 = sEnd - dotR;
    h1 = Math.max(0.1, d1 * K_ARCO);
    h2 = Math.max(0.1, Math.min(d2 * K_ARCO, d1 * 1.2));
  }

  const c1 = { x: p0.x + u1.dx * h1, z: p0.z + u1.dz * h1 };
  const c2 = { x: p1.x - u2.dx * h2, z: p1.z - u2.dz * h2 };

  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  const x = mt2 * mt * p0.x + 3 * mt2 * t * c1.x + 3 * mt * t2 * c2.x + t2 * t * p1.x;
  const z = mt2 * mt * p0.z + 3 * mt2 * t * c1.z + 3 * mt * t2 * c2.z + t2 * t * p1.z;

  const tx = 3 * mt2 * (c1.x - p0.x) + 6 * mt * t * (c2.x - c1.x) + 3 * t2 * (p1.x - c2.x);
  const tz = 3 * mt2 * (c1.z - p0.z) + 6 * mt * t * (c2.z - c1.z) + 3 * t2 * (p1.z - c2.z);
  const rotacaoY = Math.hypot(tx, tz) > 1e-6
    ? rotacaoParaDirecao(tx, tz)
    : rotacaoParaDirecao(u2.dx, u2.dz);

  const cruzY = u1.dx * u2.dz - u1.dz * u2.dx;
  const sinalCurva = Math.abs(cruzY) > 0.1 ? Math.sign(cruzY) : -0.7;
  const inclinacao = sinalCurva * Math.sin(Math.PI * t) * INCLINACAO_MAXIMA;

  return { x, z, rotacaoY, inclinacao };
}
