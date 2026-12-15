/**
 * animacoes.js — curvas puras de animação e cálculo contínuo da pose do carrinho
 * (faixa da direita e arco suave nas esquinas).
 *
 * Não importa three nem toca no DOM.
 */
import { DIRECOES_DA_TELA, MAPA, obterNo, proximoNoDeDecisao } from './mapa.js';

export const RAIO_CURVA = 1.5;
export const INCLINACAO_MAXIMA = (6 * Math.PI) / 180;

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

/**
 * Calcula posição XZ, rotação Y e inclinação lateral do carro a partir do estado.
 * Mantém a faixa da direita e faz arco suave nas esquinas e meias-voltas.
 */
export function poseDoCarro(estado, mapa = MAPA) {
  const { carro } = estado;
  if (estado?.direcao === 'livre' && typeof carro?.x === 'number' && typeof carro?.z === 'number') {
    const taxa = Number(carro.taxaGiro) || 0;
    const inclinacao = Math.max(-INCLINACAO_MAXIMA, Math.min(INCLINACAO_MAXIMA, -taxa * 0.06));
    return {
      x: carro.x,
      z: carro.z,
      rotacaoY: carro.rumo ?? Math.PI,
      inclinacao,
    };
  }
  const faixa = mapa.faixaDireita;
  const u2 = VETOR_POR_DIRECAO[carro.direcao] || VETOR_POR_DIRECAO.sul;
  const r2 = ladoDireito(u2.dx, u2.dz, faixa);

  if (!carro.trecho) {
    const no = obterNo(carro.no, mapa);
    return {
      x: no.x + r2.x,
      z: no.z + r2.z,
      rotacaoY: rotacaoParaDirecao(u2.dx, u2.dz),
      inclinacao: 0,
    };
  }

  const { trecho } = carro;
  const noDe = obterNo(trecho.de, mapa);
  const dirAnt = trecho.direcaoAnterior || carro.direcao;
  const u1 = VETOR_POR_DIRECAO[dirAnt] || u2;

  if (dirAnt === carro.direcao) {
    return {
      x: noDe.x + u2.dx * trecho.distancia + r2.x,
      z: noDe.z + u2.dz * trecho.distancia + r2.z,
      rotacaoY: rotacaoParaDirecao(u2.dx, u2.dz),
      inclinacao: 0,
    };
  }

  const r1 = ladoDireito(u1.dx, u1.dz, faixa);
  const dotU = u1.dx * u2.dx + u1.dz * u2.dz;
  const dotR = u2.dx * r1.x + u2.dz * r1.z;
  const { inicio: s0, comprimento: comprimentoCurva } = curvaDoTrecho(carro, mapa);

  if (trecho.distancia >= s0 + comprimentoCurva) {
    return {
      x: noDe.x + u2.dx * trecho.distancia + r2.x,
      z: noDe.z + u2.dz * trecho.distancia + r2.z,
      rotacaoY: rotacaoParaDirecao(u2.dx, u2.dz),
      inclinacao: 0,
    };
  }

  const t = Math.min(1, Math.max(0, (trecho.distancia - s0) / comprimentoCurva));
  const p0 = { x: noDe.x + u2.dx * s0 + r1.x, z: noDe.z + u2.dz * s0 + r1.z };
  const p1 = {
    x: noDe.x + u2.dx * (s0 + comprimentoCurva) + r2.x,
    z: noDe.z + u2.dz * (s0 + comprimentoCurva) + r2.z,
  };

  let h1;
  let h2;
  if (dotU < -0.5) {
    h1 = Math.min(RAIO_CURVA * 2, comprimentoCurva * 0.9);
    h2 = h1;
  } else if (dotR < 0) {
    h1 = Math.min(faixa, comprimentoCurva * 0.35);
    h2 = Math.min(RAIO_CURVA * 1.5, comprimentoCurva * 0.5);
  } else {
    h1 = Math.min(RAIO_CURVA * 0.8, comprimentoCurva * 0.35);
    h2 = Math.min(1.0, comprimentoCurva * 0.25);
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

/**
 * Rotação 3/4 padrão do dino parado em cada estação (seção 1.5 e lugares.js):
 * sempre olhando para a frente (+0,5 ou −0,5 rad; na música sobre o bloco 3, 0 rad).
 */
export const ROTACAO_DINO_ESTACAO = Object.freeze({
  pulos: 0.5,
  lanche: -0.5,
  esconde: 0.5,
  ninho: 0.5,
  musica: 0,
});

/**
 * Pose pura do Dino 2.0 (Etapa D1):
 * - parado: sempre 3/4 de frente (nunca de costas), respirando (±2 %), rabo (±0,15 rad) e piscando a cada 3 s por 0,16 s;
 * - pulando: curvas de `puloFofinho`, vira para o destino só durante o pulo;
 * - festa: pulo duplo com a boca aberta, de frente para a câmera.
 */
export function calcularPoseDino({
  parado = true,
  de = { x: 0, y: 0.2, z: 0 },
  para = de,
  tPulo = 0,
  festa = false,
  estacao = 'pulos',
  tempo = 0,
  reduzirMovimento = false,
  imediato = false,
  alturaPulo = 1.3,
  alturaFesta = 0.8,
  bocaAberta = 0,
} = {}) {
  const rotacaoPadrao = ROTACAO_DINO_ESTACAO[estacao] ?? 0.5;
  const fasePiscar = ((tempo % 3) + 3) % 3;
  const olhoScaleY = (!reduzirMovimento && fasePiscar < 0.16)
    ? 1 - 0.85 * Math.sin((fasePiscar / 0.16) * Math.PI)
    : 1;
  const raboY = (reduzirMovimento || imediato) ? 0 : Math.sin(tempo * 2) * 0.15;

  if (parado) {
    const escalaY = (reduzirMovimento || imediato) ? 1 : 1 + Math.sin(tempo * 2.6) * 0.02;
    return {
      x: para.x,
      y: para.y,
      z: para.z,
      alturaSalto: 0,
      escalaY,
      rotacaoY: rotacaoPadrao,
      raboY,
      olhoScaleY,
      boca: Math.max(0, Math.min(1, Number(bocaAberta) || 0)),
    };
  }

  const tp = Math.max(0, Math.min(1, tPulo));
  if (festa) {
    const p = puloFofinho((tp * 2) % 1, alturaFesta * (reduzirMovimento ? 0.3 : 1));
    return {
      x: para.x,
      y: para.y + p.altura,
      z: para.z,
      alturaSalto: p.altura,
      escalaY: p.escalaY,
      rotacaoY: rotacaoPadrao,
      raboY,
      olhoScaleY,
      boca: 1,
    };
  }

  const p = puloFofinho(tp, alturaPulo * (reduzirMovimento ? 0.3 : 1));
  const k = Math.max(0, Math.min(1, (tp - 0.15) / 0.6));
  const mudouDeLugar = Math.abs(de.x - para.x) > 1e-4 || Math.abs(de.z - para.z) > 1e-4;
  const rotacaoY = (mudouDeLugar && tp < 0.8)
    ? Math.atan2(de.x - para.x, de.z - para.z)
    : rotacaoPadrao;

  return {
    x: de.x + (para.x - de.x) * k,
    y: de.y + (para.y - de.y) * k + p.altura,
    z: de.z + (para.z - de.z) * k,
    alturaSalto: p.altura,
    escalaY: p.escalaY,
    rotacaoY,
    raboY,
    olhoScaleY,
    boca: Math.max(0, Math.min(1, Number(bocaAberta) || 0)),
  };
}

/**
 * Pontos seguros no parque para o dino caminhar entre estações sem atravessar blocos,
 * árvore de frutas, esconderijos ou garagem (Etapa D2).
 */
const PASSAGEM_PARQUE_LESTE_NORTE = Object.freeze({ x: 14.4, z: 25.0 });
const PASSAGEM_PARQUE_GARAGEM_FRENTE = Object.freeze({ x: 2.2, z: 25.4 });
const PASSAGEM_PARQUE_OESTE_FRENTE = Object.freeze({ x: -10.5, z: 23.6 });

function posicaoDinoDaEstacao(estacao, mapa) {
  const est = mapa?.parqueDoDino?.estacoes?.[estacao];
  if (est?.dino) return { x: est.dino.x, z: est.dino.z };
  return { x: mapa?.dinoInicial?.x ?? 14.4, z: mapa?.dinoInicial?.z ?? 21.8 };
}

/**
 * Devolve a lista ordenada de pontos `{ x, z }` para o dino andar entre duas estações
 * (1,5 m/s com pulinhos), contornando obstáculos do parque.
 */
export function rotaDoDinoNoParque(estacaoDe, estacaoPara, mapa) {
  const origem = posicaoDinoDaEstacao(estacaoDe, mapa);
  const destino = posicaoDinoDaEstacao(estacaoPara, mapa);
  if (estacaoDe === estacaoPara) return [origem];

  const lado = e => (e === 'lanche' || e === 'esconde' ? 'oeste' : 'leste');
  const pontos = [origem];
  const adicionar = p => {
    const ult = pontos.at(-1);
    if (!ult || Math.hypot(p.x - ult.x, p.z - ult.z) > 0.2) {
      pontos.push({ x: p.x, z: p.z });
    }
  };

  if (estacaoDe === 'pulos' || estacaoDe === 'musica') {
    if (estacaoPara === 'ninho') {
      adicionar(PASSAGEM_PARQUE_LESTE_NORTE);
    } else if (lado(estacaoPara) === 'oeste') {
      adicionar({ x: 7.1, z: 26.8 });
      adicionar(PASSAGEM_PARQUE_GARAGEM_FRENTE);
      if (estacaoPara === 'esconde') adicionar(PASSAGEM_PARQUE_OESTE_FRENTE);
    }
  } else if (estacaoDe === 'ninho') {
    if (lado(estacaoPara) === 'oeste') {
      adicionar(PASSAGEM_PARQUE_LESTE_NORTE);
      adicionar(PASSAGEM_PARQUE_GARAGEM_FRENTE);
      if (estacaoPara === 'esconde') adicionar(PASSAGEM_PARQUE_OESTE_FRENTE);
    } else if (estacaoPara === 'pulos' || estacaoPara === 'musica') {
      adicionar(PASSAGEM_PARQUE_LESTE_NORTE);
    }
  } else if (lado(estacaoDe) === 'oeste') {
    if (lado(estacaoPara) === 'leste') {
      if (estacaoDe === 'esconde') adicionar(PASSAGEM_PARQUE_OESTE_FRENTE);
      adicionar(PASSAGEM_PARQUE_GARAGEM_FRENTE);
      if (estacaoPara === 'ninho') adicionar(PASSAGEM_PARQUE_LESTE_NORTE);
      else adicionar({ x: 7.1, z: 26.8 });
    }
  }

  adicionar(destino);
  return pontos;
}

/** Velocidade do dino andando entre estações (Apêndice B: 1,5 m/s). */
export const VELOCIDADE_DINO_PARQUE = 1.5;
/**
 * Teto da caminhada entre estações (revisão da Fase D, 2026-11-30): a 1,5 m/s, ir do ninho ao
 * esconde (38 m) levava 25 s parado olhando o dino. Rota longa = o dino corre e chega em 4,5 s.
 */
export const DURACAO_MAX_CAMINHADA_DINO = 4.5;

/** Comprimento (m) de uma lista de pontos `{ x, z }`. */
export function comprimentoDaRota(rota = []) {
  let total = 0;
  for (let i = 1; i < rota.length; i += 1) {
    total += Math.hypot(rota[i].x - rota[i - 1].x, rota[i].z - rota[i - 1].z);
  }
  return total;
}

/**
 * Quanto tempo (s) o dino leva de uma estação a outra: 1,5 m/s, no máximo 4,5 s.
 * O jogo espera esse tempo antes de começar a brincadeira seguinte (modo Parque do Dino),
 * e o desenho usa o mesmo número, para o dino chegar junto com a brincadeira.
 */
export function duracaoCaminhadaDino(estacaoDe, estacaoPara, mapa) {
  if (!estacaoDe || !estacaoPara || estacaoDe === estacaoPara) return 0;
  const distancia = comprimentoDaRota(rotaDoDinoNoParque(estacaoDe, estacaoPara, mapa));
  return Math.min(distancia / VELOCIDADE_DINO_PARQUE, DURACAO_MAX_CAMINHADA_DINO);
}
