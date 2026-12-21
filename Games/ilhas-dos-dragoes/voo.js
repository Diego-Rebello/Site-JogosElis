// voo.js — física arcade de chão, voo, nado e mergulho (PURO: sem three e sem DOM).
// Segue a seção 1.3 e o Apêndice C.1 do plano J16.

import { FOLHAS, folhaDe } from './folhas.js';
import { ILHAS, ILHAS_DO_CEU, CORRENTE_DE_AR, LIMITE_DO_MUNDO, limitar, topoDaIlhaDoCeu } from './mundo.js';
import { circuloNaFaixa } from './obstaculos.js';

const NINHO_ILHA = ILHAS.find(i => i.id === 'ninho');
const VULCAO_ILHA = ILHAS.find(i => i.id === 'vulcao');
const RAIO_LAVA = VULCAO_ILHA.raio * 0.12;
const ALCANCE_FILHOTE = 200;
const RAIO_VENTO_LIMITE = 720;
const ZONA_DO_CEU = Object.freeze({ x: -90, z: -95, raio: 140 });
const RAIO_CORRENTE = 18;
const TETO_ZONA_DO_CEU = 185;
const ALTURA_CORRENTE = 175;
const VELOCIDADE_CORRENTE = 12;
const RAD_PARA_GRAUS = 180 / Math.PI;
const GRAUS_PARA_RAD = Math.PI / 180;
/** Abaixo desta altura sobre o chão, Shift freia até a velocidade de pouso. */
export const ALTURA_FREIO_POUSO = 8;
/** Velocidade a que o Shift perto do chão leva o dragão (menor que os 6 m/s do pouso). */
export const VELOCIDADE_POUSO = 4;
/**
 * Aproximação do pouso: descendo com Shift (sem W), abaixo desta altura a velocidade para a frente
 * já vai caindo aos poucos, da de cruzeiro (aqui) até a de pouso (em ALTURA_FREIO_POUSO). Antes ela
 * chegava a 20 m/s até os 8 m e passava do lugar que queria.
 */
export const ALTURA_APROXIMACAO = 25;
/** Nos últimos metros, com Shift, a descida diminui até este mínimo (m/s): dá tempo de acertar o lugar. */
export const DESCIDA_MINIMA_POUSO = 3;

/** Está na região das Ilhas do Céu, onde o teto de voo é mais alto para quem subiu pela corrente? */
export function dentroDaZonaDoCeu(x, z) {
  return Math.hypot(x - ZONA_DO_CEU.x, z - ZONA_DO_CEU.z) <= ZONA_DO_CEU.raio;
}

export const DADOS_IDADE = Object.freeze({
  filhote: Object.freeze({
    idadeNum: 0,
    escala: 0.78,
    cruzeiro: 10,
    rapida: 15,
    rajada: 15,
    subir: 5,
    descer: 8,
    giroAr: 1.7,
    giroChao: 2.6,
    andar: 3,
    teto: 55,
    alcanceNinho: ALCANCE_FILHOTE,
  }),
  jovem: Object.freeze({
    idadeNum: 0.5,
    escala: 1.065,
    cruzeiro: 16,
    rapida: 24,
    rajada: 38,
    subir: 7,
    descer: 11,
    giroAr: 1.5,
    giroChao: 2.6,
    andar: 4,
    teto: 120,
    alcanceNinho: Infinity,
  }),
  adulto: Object.freeze({
    idadeNum: 1,
    escala: 1.35,
    cruzeiro: 20,
    rapida: 30,
    rajada: 48,
    subir: 9,
    descer: 13,
    giroAr: 1.3,
    giroChao: 2.6,
    andar: 4.5,
    teto: 180,
    alcanceNinho: Infinity,
  }),
});

/** No chão, segurar a Rajada (R) andando para a frente faz o dragão correr (2,2× o andar). */
export const FATOR_CORRIDA = 2.2;

/**
 * Profundidade mínima (m) para começar a mergulhar. Mergulhando, o dragão fica 1,5 m acima do fundo e
 * volta a nadar quando chega a 0,2 m da superfície: com o fundo mais raso que 1,7 m, ele subia na hora.
 * Com o Shift seguro, entrava de novo no quadro seguinte, e a tela piscava entre a vista de dentro e a
 * de fora d'água (2026-12-18). Com 2,2 m, sobra 0,5 m de folga entre entrar e sair.
 */
export const PROFUNDIDADE_MINIMA_MERGULHO = 2.2;

export function criarEstadoDoVoo({
  x = -48,
  y = 0,
  z = 238,
  direcao = 0,
  modo = 'chao',
} = {}) {
  return {
    x,
    y,
    z,
    direcao,
    modo,
    velocidade: 0,
    vy: 0,
    giro: 0,
    tempoGirando: 0,
    inclinacao: 0,
    subida: 0,
    tempoSemSubir: 0,
    tempoParado: 0,
    avisoTetoFeito: false,
    tempoDesdeLava: 60,
    naZonaDoCeu: false,
  };
}

function normalizarAngulo(graus) {
  return ((graus % 360) + 360) % 360;
}

function deltaAngular(deGraus, paraGraus) {
  return ((paraGraus - deGraus + 540) % 360) - 180;
}

function virarEmDirecao(atualGraus, alvoGraus, maxPassoGraus) {
  const delta = deltaAngular(atualGraus, alvoGraus);
  if (Math.abs(delta) <= maxPassoGraus) return normalizarAngulo(alvoGraus);
  return normalizarAngulo(atualGraus + Math.sign(delta) * maxPassoGraus);
}

/**
 * A curva em três tempos. Um toque rápido na seta vira só um pouco (para acertar a mira numa
 * estrela), segurar vai fechando a curva, e soltar endireita quase na hora (devagar ele passaria do
 * ponto). `entra` e `sai` em 1/s; `toque` e `segurando` em × o giro da idade.
 */
const CURVA = Object.freeze({
  chao: Object.freeze({ toque: 0.6, segurando: 1, entra: 12, sai: 22 }),
  ar: Object.freeze({ toque: 0.6, segurando: 1.35, entra: 7, sai: 16 }),
});
/** Segundos segurando a seta até a curva mais fechada. */
const TEMPO_PARA_FECHAR = 0.7;
/** O corpo deita na curva mais devagar do que ela: é só o desenho, não muda para onde ele vai. */
const RAPIDEZ_DA_INCLINACAO = 5;

/** Leva `s.giro` (× o giro da idade) até o que a tecla pede e vira o dragão. */
function virarSuave(s, giroEntrada, giroDaIdade, curva, h) {
  const giro = s.giro ?? 0;
  const mesmoLado = giroEntrada !== 0 && giroEntrada * giro >= 0;
  s.tempoGirando = mesmoLado ? (s.tempoGirando ?? 0) + h : 0;
  const fechou = Math.min(1, s.tempoGirando / TEMPO_PARA_FECHAR);
  const alvo = giroEntrada * (curva.toque + (curva.segurando - curva.toque) * fechou);
  s.giro = giro + (alvo - giro) * (1 - Math.exp(-(mesmoLado ? curva.entra : curva.sai) * h));
  if (giroEntrada === 0 && Math.abs(s.giro) < 1e-3) s.giro = 0;
  s.direcao = normalizarAngulo(s.direcao + s.giro * giroDaIdade * RAD_PARA_GRAUS * h);
}

function inclinarNaCurva(s, h) {
  const alvo = limitar(-0.45 * s.giro, -0.5, 0.5);
  s.inclinacao += (alvo - s.inclinacao) * (1 - Math.exp(-RAPIDEZ_DA_INCLINACAO * h));
}

function lerChao(alturaDoChao, x, z) {
  return typeof alturaDoChao === 'function' ? alturaDoChao(x, z) : alturaDoChao;
}

/** O chão embaixo do dragão: o terreno ou, para quem está na altura dela, a grama de uma Ilha do Céu. */
export function alturaDoSuporte(alturaDoChao, x, z, yAtual) {
  let base = lerChao(alturaDoChao, x, z);
  for (const ic of ILHAS_DO_CEU) {
    if (yAtual < ic.y - 3) continue;
    base = Math.max(base, topoDaIlhaDoCeu(ic, x, z));
  }
  return base;
}

/**
 * O corpo visto de cima, do quadril à cabeça: `[à frente do meio, raio]` em metros, com o raio
 * mudando aos poucos de um ponto ao outro. Asas e cauda ficam de fora para ele caber entre as
 * árvores da floresta.
 */
export const CORPO_DO_DRAGAO = Object.freeze({
  filhote: Object.freeze([[-0.5, 0.4], [0, 0.55], [0.6, 0.5]]),
  jovem: Object.freeze([[-0.8, 0.6], [0, 0.75], [1.3, 0.6]]),
  adulto: Object.freeze([[-1.2, 0.8], [0, 0.95], [1.9, 0.7]]),
});
const VOLTAS_DO_EMPURRAO = 8;

function raioDoCorpo(corpo, frente) {
  const i = frente <= corpo[1][0] ? 1 : 2;
  const [f0, r0] = corpo[i - 1];
  const [f1, r1] = corpo[i];
  return r0 + ((r1 - r0) * (frente - f0)) / (f1 - f0);
}

/**
 * Quanto o círculo `c` entra no corpo do dragão (≤ 0: não encosta) e para que lado sair.
 * `(fx, fz)` é para onde ele olha.
 */
export function contatoComCirculo(s, corpo, fx, fz, c) {
  const frente = limitar((c.x - s.x) * fx + (c.z - s.z) * fz, corpo[0][0], corpo[2][0]);
  const dx = s.x + fx * frente - c.x;
  const dz = s.z + fz * frente - c.z;
  const dist = Math.hypot(dx, dz);
  const dentro = c.raio + raioDoCorpo(corpo, frente) * (c.fator ?? 1) - dist;
  // bem no meio do corpo não há lado certo: sai para a direita
  return dist > 1e-3
    ? { dentro, nx: dx / dist, nz: dz / dist }
    : { dentro, nx: -fz, nz: fx };
}

/** Enfiado mais que isto depois de todos os empurrões, ele está entalado entre dois obstáculos. */
const ENTALO = 0.08;
const VELOCIDADE_DO_ENTALO = 5;
/** Graus por segundo que ele vira sozinho quando voa para dentro de um vão sem saída. */
const GIRO_NO_VAO = 120;
/** Graus por segundo que ele vira sozinho para voar ao longo de um paredão. */
const GIRO_NO_PAREDAO = 80;

function maisEnfiado(p, corpo, fx, fz, circulos) {
  return circulos.reduce((m, c) => Math.max(m, contatoComCirculo(p, corpo, fx, fz, c).dentro), 0);
}

/** Entre duas coisas coladas os empurrões se anulam: anda até o lugar livre mais perto. */
function sairDoEntalo(s, corpo, fx, fz, circulos, h) {
  for (let r = 0.5; r <= 6; r += 0.5) {
    for (let k = 0; k < 16; k += 1) {
      const a = (k / 16) * Math.PI * 2;
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      if (maisEnfiado({ x: s.x + dx * r, z: s.z + dz * r }, corpo, fx, fz, circulos) > 0) continue;
      const anda = Math.min(r, VELOCIDADE_DO_ENTALO * h);
      s.x += dx * anda;
      s.z += dz * anda;
      return;
    }
  }
}

/** Altura do corpo que encosta nas coisas, em × escala acima do pé. */
const PE = 0.3;
const PEITO = 0.9;
/** O empurrão mais rápido (m/s), para ele escorregar e não pular para o lado. */
const EMPURRAO_MAXIMO = 18;

/** A faixa de altura `[yBaixo, yAlto]` em que o corpo encosta nas coisas. */
export function faixaDoCorpo(s, escala) {
  // No ar também vale a altura em que o corpo fica depois do pouso (1,2 × escala mais baixo): sem
  // isso, ele descia por cima de uma pedra ou árvore baixa e caía dentro dela.
  return [s.y + (s.modo === 'voo' ? PE - 1.2 : PE) * escala, s.y + PEITO * escala];
}

/**
 * Tira o dragão de dentro das árvores, pedras e construções, só para o lado. Quem vem de frente
 * escorrega em volta em vez de ficar parado; num vão estreito demais ele para quieto (a pé) ou vira
 * sozinho (voando). `(x0, z0)` é onde ele estava antes de andar neste passo. Muda `s.x`, `s.z` e,
 * voando num vão ou contra um paredão, `s.direcao`. `giroEntrada` é para onde ela está virando: ele
 * nunca vira sozinho para o lado contrário.
 */
function contornarObstaculos(s, idade, escala, obstaculos, h, x0, z0, giroEntrada = 0) {
  const perto = obstaculos(s.x, s.z);
  if (!perto.length) return;
  const corpo = CORPO_DO_DRAGAO[idade] ?? CORPO_DO_DRAGAO.filhote;
  const rad = s.direcao * GRAUS_PARA_RAD;
  const fx = Math.sin(rad);
  const fz = -Math.cos(rad);
  const [yBaixo, yAlto] = faixaDoCorpo(s, escala);
  const circulos = [];
  for (const o of perto) {
    const c = circuloNaFaixa(o, yBaixo, yAlto);
    if (c) circulos.push(c);
  }
  if (!circulos.length) return;
  const { x, z } = s;
  const paredao = circulos.find(c => c.paredao && contatoComCirculo(s, corpo, fx, fz, c).dentro > 0);
  empurrar(s, corpo, fx, fz, circulos);
  if (paredao && giroEntrada === 0 && s.modo === 'voo' && s.velocidade > 2) virarAoLongo(s, paredao, fx, fz, h);
  // Escorregar em volta de uma coisa nunca leva para trás: parado ou de volta é um vão sem saída
  const passo = Math.abs(s.velocidade) * h;
  const avanco = ((s.x - x0) * fx + (s.z - z0) * fz) * Math.sign(s.velocidade);
  const semSaida = Math.hypot(s.x - x0, s.z - z0) < 0.15 * passo || avanco < -0.02 * passo;
  if (semSaida || maisEnfiado(s, corpo, fx, fz, circulos) > ENTALO) {
    // Voando ele não pode ficar parado no vão: vira sozinho, sempre para o mesmo lado, até achar saída
    if (s.modo === 'voo' && s.velocidade > 2 && !paredao) {
      s.direcao = normalizarAngulo(s.direcao + (Math.sign(giroEntrada) || 1) * GIRO_NO_VAO * h);
    }
    if (maisEnfiado({ x: x0, z: z0 }, corpo, fx, fz, circulos) <= ENTALO) {
      s.x = x0;
      s.z = z0;
      return;
    }
    sairDoEntalo(s, corpo, fx, fz, circulos, h);
  }
  const andou = Math.hypot(s.x - x, s.z - z);
  const maximo = Math.max(EMPURRAO_MAXIMO, Math.abs(s.velocidade) * 1.5) * h;
  if (andou > maximo) {
    s.x = x + ((s.x - x) * maximo) / andou;
    s.z = z + ((s.z - z) * maximo) / andou;
  }
}

/** De frente para um paredão, vira para o lado mais perto até voar rente a ele. */
function virarAoLongo(s, c, fx, fz, h) {
  const dist = Math.hypot(s.x - c.x, s.z - c.z) || 1;
  const nx = (s.x - c.x) / dist;
  const nz = (s.z - c.z) / dist;
  if (nx * fx + nz * fz >= 0) return;
  const lado = nx * -fz + nz * fx >= 0 ? 1 : -1;
  s.direcao = normalizarAngulo(s.direcao + lado * GIRO_NO_PAREDAO * h);
}

/**
 * Quem chega numa Ilha do Céu um pouco mais baixo que a grama sobe na beirada sozinho, em vez de
 * bater na rocha: era o que fazia errar o pouso por um palmo.
 */
const DEGRAU_DA_ILHA = 3.5;
const SUBIDA_NA_BEIRADA = 11;

function vaiSubirNaBeirada(s, folga, teto) {
  if (s.velocidade < 3) return false;
  const rad = s.direcao * GRAUS_PARA_RAD;
  return ILHAS_DO_CEU.some((ic) => {
    const acima = s.y - ic.y;
    if (acima < -DEGRAU_DA_ILHA || acima > folga + 0.2 || ic.y + folga > teto) return false;
    const dx = ic.x - s.x;
    const dz = ic.z - s.z;
    const dist = Math.hypot(dx, dz);
    if (dist < ic.raio * 0.98 || dist > ic.raio + 4 + s.velocidade * 0.45) return false;
    return dx * Math.sin(rad) - dz * Math.cos(rad) > 0.5 * dist;
  });
}

function empurrar(s, corpo, fx, fz, circulos) {
  let primeiro = null;
  for (let volta = 0; volta < VOLTAS_DO_EMPURRAO; volta += 1) {
    let encostou = false;
    for (const c of circulos) {
      const { dentro, nx, nz } = contatoComCirculo(s, corpo, fx, fz, c);
      if (dentro <= 1e-4) continue;
      encostou = true;
      s.x += nx * dentro;
      s.z += nz * dentro;
      // só encostado numa coisa sozinha: entre duas, o escorregão de uma brigaria com o da outra
      if (volta === 0 && !primeiro && Math.abs(s.velocidade) > 0.5) {
        const lado = nx * -fz + nz * fx >= 0 ? 1 : -1;
        const desliza = Math.min(dentro, 0.2) * 0.35 * lado;
        s.x += -fz * desliza;
        s.z += fx * desliza;
      }
      primeiro ??= c;
    }
    if (!encostou) return;
  }
}

/**
 * Avança um passo determinístico do voo/chão/nado.
 * `dt` maior que 0,05 s é dividido em subpassos de no máximo 0,05 s.
 */
export function passoDoVoo(estadoDoVoo, entrada = {}, dt = 1 / 60, contexto = {}) {
  const {
    alturaDoChao = 0,
    idade = 'filhote',
    poderes = [],
    zonaDoCeu = false,
    carregando = false,
    obstaculos = null,
    velocidadeMaxima = null,
    parede = false,
    fundoMaximo = null,
    caverna = null,
    poco = null,
  } = contexto;
  // Limite de quem decide fora daqui (o grande voo da Parte 3): no ar ela não passa dele, e a Rajada
  // não acelera. Sem o campo, nada muda.
  const limiteNoAr = Number.isFinite(velocidadeMaxima) ? velocidadeMaxima : Infinity;

  const dados = DADOS_IDADE[idade] ?? DADOS_IDADE.filhote;
  const folga = 1.2 * dados.escala;
  const fatorCarga = carregando ? 0.85 : 1;

  const passos = Math.max(1, Math.ceil(Math.max(0, dt) / 0.05));
  const h = Math.max(0, dt) / passos;

  const s = { ...estadoDoVoo };
  const eventos = [];
  const emitidos = new Set();
  const emitir = (ev) => {
    if (emitidos.has(ev.tipo)) return;
    emitidos.add(ev.tipo);
    eventos.push(ev);
  };

  for (let p = 0; p < passos; p += 1) {
    s.tempoDesdeLava += h;

    const giroEntrada = limitar(
      ((entrada.direita ? 1 : 0) - (entrada.esquerda ? 1 : 0)) + (entrada.giro ?? 0),
      -1,
      1,
    );
    const impulso = limitar(entrada.impulso ?? 0, -1, 1);
    const querFrente = Boolean(entrada.frente) || impulso > 0.1;
    const querFreio = Boolean(entrada.freio) || impulso < -0.1;
    const querSubir = Boolean(entrada.subir);
    const querDescer = Boolean(entrada.descer);
    const querRajada = Boolean(entrada.rajada) && poderes.includes('rajada') && idade !== 'filhote';

    if (s.modo === 'chao') {
      virarSuave(s, giroEntrada, dados.giroChao, CURVA.chao, h);
      if (querFrente) {
        const fator = impulso > 0.1 ? impulso : 1;
        // Na hora de decolar (Espaço) não corre: o salto sai do mesmo lugar de sempre.
        const corrida = querRajada && !querSubir ? FATOR_CORRIDA : 1;
        s.velocidade = dados.andar * fator * fatorCarga * corrida;
        s.tempoParado = 0;
      } else if (querFreio) {
        s.velocidade = -dados.andar * 0.45 * fatorCarga;
        s.tempoParado = 0;
      } else {
        s.velocidade = 0;
        s.tempoParado += h;
      }

      const rad = s.direcao * GRAUS_PARA_RAD;
      const { x: x0, z: z0 } = s;
      s.x += Math.sin(rad) * s.velocidade * h;
      s.z -= Math.cos(rad) * s.velocidade * h;
      if (obstaculos) contornarObstaculos(s, idade, dados.escala, obstaculos, h, x0, z0);
      const chao = alturaDoSuporte(alturaDoChao, s.x, s.z, s.y);
      if (s.y > 5 && chao < s.y - 4) {
        s.modo = 'voo';
        s.vy = -1;
        s.velocidade = Math.max(dados.cruzeiro * 0.6, s.velocidade);
        s.tempoSemSubir = 0;
        s.tempoParado = 0;
      } else {
        s.y = Math.max(0, chao);
        s.vy = 0;
        s.inclinacao = 0;
        s.subida = 0;

        if (chao < -0.2) {
          s.modo = 'nadando';
          s.y = 0.2;
          s.velocidade = Math.min(3, Math.abs(s.velocidade));
          emitir({ tipo: 'respingo' });
        } else if (querSubir) {
          s.modo = 'voo';
          s.vy = 3;
          s.velocidade = 6;
          s.y = chao + folga + 0.1;
          s.tempoSemSubir = 0;
          s.tempoParado = 0;
        }
      }
    } else if (s.modo === 'nadando') {
      virarSuave(s, giroEntrada, dados.giroAr, CURVA.ar, h);
      const alvo = querFrente ? 3 * fatorCarga : 0;
      s.velocidade += (alvo - s.velocidade) * (1 - Math.exp(-3 * h));

      const rad = s.direcao * GRAUS_PARA_RAD;
      s.x += Math.sin(rad) * s.velocidade * h;
      s.z -= Math.cos(rad) * s.velocidade * h;
      const chao = lerChao(alturaDoChao, s.x, s.z);
      s.y = 0.2;
      s.vy = 0;
      s.inclinacao = 0;
      s.subida = 0;

      const distCorrNado = Math.hypot(s.x - CORRENTE_DE_AR.x, s.z - CORRENTE_DE_AR.z);
      if (idade !== 'filhote' && distCorrNado <= RAIO_CORRENTE) {
        s.modo = 'voo';
        s.vy = VELOCIDADE_CORRENTE;
        s.velocidade = Math.max(6, s.velocidade);
        s.y = 1.0;
        s.naZonaDoCeu = true;
        s.tempoSemSubir = 0;
        emitir({ tipo: 'corrente' });
      } else if (chao > 0.35 && querFrente) {
        s.modo = 'chao';
        s.y = chao;
      } else if (querSubir) {
        s.modo = 'voo';
        s.vy = 3;
        s.velocidade = 6;
        s.y = Math.max(0.5, chao + folga);
        s.tempoSemSubir = 0;
      } else if (querDescer && poderes.includes('mergulho') && chao <= -PROFUNDIDADE_MINIMA_MERGULHO) {
        s.modo = 'mergulho';
        s.vy = -3;
        s.y = Math.max(chao + 1.5, -0.5);
      }
    } else if (s.modo === 'mergulho') {
      virarSuave(s, giroEntrada, dados.giroAr, CURVA.ar, h);
      const alvo = querFreio ? 0 : 6 * fatorCarga;
      s.velocidade += (alvo - s.velocidade) * (1 - Math.exp(-2.5 * h));
      let vyAlvo = querSubir ? 4.5 : (querDescer ? -4.5 : 0);
      // W9: no Passeio, a correnteza morna segura a 30 m e freia nos últimos 3 m
      const limiteFundo = Number.isFinite(fundoMaximo) ? -Math.abs(fundoMaximo) : -Infinity;
      if (parede && Number.isFinite(limiteFundo) && querDescer && s.y <= limiteFundo + 3) {
        const fatorFreio = limitar((s.y - limiteFundo) / 3, 0, 1);
        vyAlvo *= fatorFreio;
      }
      s.vy += (vyAlvo - s.vy) * (1 - Math.exp(-5 * h));

      const rad = s.direcao * GRAUS_PARA_RAD;
      const dx = Math.sin(rad) * s.velocidade * h;
      const dz = -Math.cos(rad) * s.velocidade * h;
      const x0 = s.x;
      const z0 = s.z;
      const y0 = s.y;
      let nx = x0 + dx;
      let nz = z0 + dz;
      const naCaverna = (px, py, pz) => Boolean(caverna)
        && px >= caverna.x - 4
        && px <= caverna.fundoX - 0.8
        && Math.abs(pz - caverna.z) <= caverna.meiaLargura - 0.8
        && py >= caverna.yMin + 0.8
        && py <= caverna.yMax - 0.8;

      if (parede && poco) {
        const yAlvo = y0 + s.vy * h;
        const dentroBocaCaverna = Boolean(caverna)
          && yAlvo >= caverna.yMin + 0.8 && yAlvo <= caverna.yMax - 0.8
          && Math.abs(nz - caverna.z) <= caverna.meiaLargura - 0.8
          && nx >= caverna.x - 10;
        const dentroDaCamaraAntes = naCaverna(x0, y0, z0) && x0 >= caverna.x - 1;
        if (dentroDaCamaraAntes) {
          // Dentro da caverna: prende nas paredes, teto e piso, deixando a boca oeste livre
          nx = Math.min(caverna.fundoX - 1.0, nx);
          nz = limitar(nz, caverna.z - (caverna.meiaLargura - 1.0), caverna.z + (caverna.meiaLargura - 1.0));
          s.y = limitar(yAlvo, caverna.yMin + 1.0, caverna.yMax - 1.0);
          s.x = nx;
          s.z = nz;
        } else {
          // Parede do poço (W7): não muda s.y pelo movimento lateral; bloqueia/escorrega na parede
          const chaoNovo = lerChao(alturaDoChao, nx, nz);
          const chaoAntes = lerChao(alturaDoChao, x0, z0);
          const rx = nx - poco.x;
          const rz = nz - poco.z;
          const dist = Math.hypot(rx, rz);
          const rLivre = typeof poco.raioLivre === 'function' ? poco.raioLivre(y0) : poco.raio - 2.0;
          const bateuRaio = y0 < -12 && dist > rLivre && !dentroBocaCaverna;
          const subiuDemais = y0 < -10 && (chaoNovo - chaoAntes > 1.2 || y0 < chaoNovo + 0.5) && !dentroBocaCaverna;
          if (bateuRaio) {
            // Escorrega ao longo da tangente do poço mantendo a profundidade y0
            const inv = 1 / (dist || 1);
            s.x = poco.x + rx * inv * rLivre;
            s.z = poco.z + rz * inv * rLivre;
          } else if (subiuDemais) {
            // Tenta escorregar só em X ou só em Z; se ambos sobem, fica onde está
            const chaoX = lerChao(alturaDoChao, nx, z0);
            const chaoZ = lerChao(alturaDoChao, x0, nz);
            if (chaoX - chaoAntes <= 1.2 && y0 >= chaoX + 0.5) {
              s.x = nx;
              s.z = z0;
            } else if (chaoZ - chaoAntes <= 1.2 && y0 >= chaoZ + 0.5) {
              s.x = x0;
              s.z = nz;
            } else {
              s.x = x0;
              s.z = z0;
            }
          } else {
            s.x = nx;
            s.z = nz;
          }
          s.y = yAlvo;
          const chaoSob = lerChao(alturaDoChao, s.x, s.z);
          if (s.y < chaoSob + 1.5 && !dentroBocaCaverna) {
            const maxSub = Math.max(0.02, 0.12 * (h / (1 / 60)));
            s.y = Math.min(chaoSob + 1.5, s.y + maxSub);
            s.vy = Math.max(0, s.vy);
          }
        }
        if (Number.isFinite(limiteFundo) && s.y <= limiteFundo) {
          s.y = limiteFundo;
          if (querDescer && s.vy < 0) emitir({ tipo: 'correntezaFundo' });
          s.vy = Math.max(0, s.vy);
        }
      } else {
        s.x = nx;
        s.z = nz;
        s.y += s.vy * h;
        const chao = lerChao(alturaDoChao, s.x, s.z);
        if (s.y < chao + 1.5) {
          s.y = chao + 1.5;
          s.vy = Math.max(0, s.vy);
        }
      }
      if (s.y >= 0.2) {
        s.modo = 'nadando';
        s.y = 0.2;
        s.vy = 0;
      }
      inclinarNaCurva(s, h);
      s.subida = limitar(s.vy / 6, -1, 1) * 0.25;
    } else {
      // modo === 'voo'
      virarSuave(s, giroEntrada, dados.giroAr, CURVA.ar, h);

      const rajadaVale = querRajada && limiteNoAr === Infinity;
      let velAlvo = dados.cruzeiro * fatorCarga;
      let fatorVel = 1 - Math.exp(-2.5 * h);
      // Shift perto do chão (até 8 m) também freia até a velocidade de pouso, para que a pista
      // “chegue devagar perto do chão e segure Shift” funcione só com o Shift (1.3, regra 1).
      const chaoAqui = alturaDoSuporte(alturaDoChao, s.x, s.z, s.y);
      const alturaSobreChao = s.y - chaoAqui;
      const pertoDoChao = chaoAqui > 0 && alturaSobreChao <= ALTURA_FREIO_POUSO;
      const pousando = querDescer && !querFrente && chaoAqui > 0 && alturaSobreChao <= ALTURA_APROXIMACAO;
      if (rajadaVale) {
        velAlvo = dados.rajada * fatorCarga;
      } else if (querFreio) {
        velAlvo = 0;
        fatorVel = 1 - Math.exp(-3 * h);
      } else if (pousando) {
        const k = limitar((alturaSobreChao - ALTURA_FREIO_POUSO) / (ALTURA_APROXIMACAO - ALTURA_FREIO_POUSO), 0, 1);
        velAlvo = Math.min(velAlvo, VELOCIDADE_POUSO + (velAlvo - VELOCIDADE_POUSO) * k);
        fatorVel = 1 - Math.exp(-3 * h);
      } else if (querFrente) {
        const razao = impulso > 0.1 ? impulso : 1;
        velAlvo = (dados.cruzeiro + (dados.rapida - dados.cruzeiro) * razao) * fatorCarga;
      }
      s.velocidade += (Math.min(velAlvo, limiteNoAr) - s.velocidade) * fatorVel;
      s.velocidade = Math.min(s.velocidade, limiteNoAr);

      const distCorrente = Math.hypot(s.x - CORRENTE_DE_AR.x, s.z - CORRENTE_DE_AR.z);
      const naCorrente = idade !== 'filhote' && distCorrente <= RAIO_CORRENTE && s.y < ALTURA_CORRENTE;
      if (naCorrente) {
        s.naZonaDoCeu = true;
        emitir({ tipo: 'corrente' });
      }
      const distZonaCeu = Math.hypot(s.x - ZONA_DO_CEU.x, s.z - ZONA_DO_CEU.z);
      if (distZonaCeu > ZONA_DO_CEU.raio && distCorrente > RAIO_CORRENTE) {
        s.naZonaDoCeu = false;
      }

      let vyAlvo = 0;
      if (naCorrente) {
        vyAlvo = VELOCIDADE_CORRENTE;
        s.vy = Math.max(s.vy, VELOCIDADE_CORRENTE);
        s.tempoSemSubir = 0;
      } else if (querSubir) {
        vyAlvo = dados.subir;
        s.tempoSemSubir = 0;
      } else {
        s.tempoSemSubir += h;
        if (querDescer) vyAlvo = -dados.descer;
        // Pousando, nos últimos metros desce cada vez mais devagar
        if (querDescer && pertoDoChao && !querFrente && !rajadaVale) {
          vyAlvo = -Math.max(DESCIDA_MINIMA_POUSO, dados.descer * (alturaSobreChao / ALTURA_FREIO_POUSO));
        }
      }
      if (!naCorrente) {
        s.vy += (vyAlvo - s.vy) * (1 - Math.exp(-6 * h));
      }

      const zonaAtiva = (zonaDoCeu || s.naZonaDoCeu) && idade !== 'filhote';
      const teto = zonaAtiva ? TETO_ZONA_DO_CEU : dados.teto;
      if (s.y > teto) {
        s.vy = Math.min(s.vy, -3);
        if (!s.avisoTetoFeito) {
          emitir({ tipo: 'teto' });
          s.avisoTetoFeito = true;
        }
      } else if (s.y <= teto - 3) {
        s.avisoTetoFeito = false;
      }

      if (!querDescer && vaiSubirNaBeirada(s, folga, teto)) s.vy = Math.max(s.vy, SUBIDA_NA_BEIRADA);

      const rad = s.direcao * GRAUS_PARA_RAD;
      const { x: x0, z: z0 } = s;
      s.x += Math.sin(rad) * s.velocidade * h;
      s.z -= Math.cos(rad) * s.velocidade * h;
      s.y += s.vy * h;
      if (obstaculos) contornarObstaculos(s, idade, dados.escala, obstaculos, h, x0, z0, giroEntrada);

      const chao = alturaDoSuporte(alturaDoChao, s.x, s.z, s.y);

      // Lava na cratera do Monte Brasa
      const distLava = Math.hypot(s.x - VULCAO_ILHA.x, s.z - VULCAO_ILHA.z);
      if (distLava < RAIO_LAVA && s.y <= chao + 6) {
        s.vy = 9;
        s.y = Math.max(s.y, chao + folga + 0.5);
        if (s.tempoDesdeLava >= 60) {
          emitir({ tipo: 'lava' });
          s.tempoDesdeLava = 0;
        }
      }

      if (chao <= 0 && s.y <= 0.4) {
        s.modo = 'nadando';
        s.y = 0.2;
        s.vy = 0;
        s.velocidade = Math.min(3, s.velocidade);
        emitir({ tipo: 'respingo' });
      } else if (chao > 0 && s.y <= chao + folga) {
        if (s.velocidade < 6 && (querDescer || querFreio)) {
          s.modo = 'chao';
          s.y = chao;
          s.vy = 0;
          s.velocidade = 0;
          s.tempoParado = 0;
        } else {
          // Chegou rápido: desliza ao longo do chão, subindo 1 m, sem dano
          s.y = chao + folga + (s.velocidade >= 6 && s.vy < -0.5 ? 1 : 0);
          s.vy = Math.max(0, s.vy);
        }
      }

      inclinarNaCurva(s, h);
      s.subida = limitar(s.vy / dados.subir, -1, 1) * 0.25;
    }

    // Limite do filhote: 200 m do centro da Ilha do Ninho
    if (dados.alcanceNinho < Infinity) {
      const dxN = s.x - NINHO_ILHA.x;
      const dzN = s.z - NINHO_ILHA.z;
      const distN = Math.hypot(dxN, dzN);
      if (distN > dados.alcanceNinho) {
        const voltaGraus = Math.atan2(-dxN, dzN) * RAD_PARA_GRAUS;
        s.direcao = virarEmDirecao(s.direcao, voltaGraus, 120 * h);
        const k = dados.alcanceNinho / distN;
        s.x = NINHO_ILHA.x + dxN * k;
        s.z = NINHO_ILHA.z + dzN * k;
        emitir({ tipo: 'limite', motivo: 'filhote' });
      }
    }

    // Limite do mundo: vira suavemente a 1 rad/s além de 720 m, máximo 780 m
    // (do centro da folha do mapa em que ela está: ninguém cruza a divisa voando)
    const folha = FOLHAS[folhaDe(s.x)];
    const dxM = s.x - folha.x;
    const dzM = s.z - folha.z;
    const distMundo = Math.hypot(dxM, dzM);
    if (distMundo > RAIO_VENTO_LIMITE) {
      const voltaGraus = Math.atan2(-dxM, dzM) * RAD_PARA_GRAUS;
      s.direcao = virarEmDirecao(s.direcao, voltaGraus, 1 * RAD_PARA_GRAUS * h);
      emitir({ tipo: 'limite', motivo: 'mundo' });
      if (distMundo > LIMITE_DO_MUNDO) {
        const k = LIMITE_DO_MUNDO / distMundo;
        s.x = folha.x + dxM * k;
        s.z = folha.z + dzM * k;
      }
    }
  }

  return { estadoDoVoo: s, eventos };
}

/** Escolhe a pose visual do dragão conforme a seção 1.3. */
export function poseDoVoo(estadoDoVoo, idade = 'filhote') {
  if (estadoDoVoo.modo === 'voo' || estadoDoVoo.modo === 'mergulho') {
    const dados = DADOS_IDADE[idade] ?? DADOS_IDADE.filhote;
    if (
      estadoDoVoo.velocidade > dados.cruzeiro * 1.15
      && estadoDoVoo.tempoSemSubir > 1.5
    ) {
      return 'planando';
    }
    return 'voando';
  }
  if (estadoDoVoo.modo === 'nadando') {
    return Math.abs(estadoDoVoo.velocidade) > 0.3 ? 'andando' : 'parado';
  }
  if (Math.abs(estadoDoVoo.velocidade) > 0.25) return 'andando';
  if (estadoDoVoo.tempoParado >= 8) return 'sentado';
  return 'parado';
}
