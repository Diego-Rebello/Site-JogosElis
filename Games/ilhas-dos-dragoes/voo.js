// voo.js — física arcade de chão, voo, nado e mergulho (PURO: sem three e sem DOM).
// Segue a seção 1.3 e o Apêndice C.1 do plano J16.

import { ILHAS, ILHAS_DO_CEU, CORRENTE_DE_AR, LIMITE_DO_MUNDO, limitar, topoDaIlhaDoCeu } from './mundo.js';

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
  } = contexto;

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
      s.direcao = normalizarAngulo(s.direcao + giroEntrada * dados.giroChao * RAD_PARA_GRAUS * h);
      if (querFrente) {
        const fator = impulso > 0.1 ? impulso : 1;
        s.velocidade = dados.andar * fator * fatorCarga;
        s.tempoParado = 0;
      } else if (querFreio) {
        s.velocidade = -dados.andar * 0.45 * fatorCarga;
        s.tempoParado = 0;
      } else {
        s.velocidade = 0;
        s.tempoParado += h;
      }

      const rad = s.direcao * GRAUS_PARA_RAD;
      s.x += Math.sin(rad) * s.velocidade * h;
      s.z -= Math.cos(rad) * s.velocidade * h;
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
      s.direcao = normalizarAngulo(s.direcao + giroEntrada * dados.giroAr * RAD_PARA_GRAUS * h);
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
      } else if (querDescer && poderes.includes('mergulho')) {
        s.modo = 'mergulho';
        s.vy = -3;
        s.y = Math.max(chao + 1.5, -0.5);
      }
    } else if (s.modo === 'mergulho') {
      s.direcao = normalizarAngulo(s.direcao + giroEntrada * dados.giroAr * RAD_PARA_GRAUS * h);
      const alvo = querFreio ? 0 : 6 * fatorCarga;
      s.velocidade += (alvo - s.velocidade) * (1 - Math.exp(-2.5 * h));
      const vyAlvo = querSubir ? 4.5 : (querDescer ? -4.5 : 0);
      s.vy += (vyAlvo - s.vy) * (1 - Math.exp(-5 * h));

      const rad = s.direcao * GRAUS_PARA_RAD;
      s.x += Math.sin(rad) * s.velocidade * h;
      s.z -= Math.cos(rad) * s.velocidade * h;
      s.y += s.vy * h;

      const chao = lerChao(alturaDoChao, s.x, s.z);
      if (s.y < chao + 1.5) {
        s.y = chao + 1.5;
        s.vy = Math.max(0, s.vy);
      }
      if (s.y >= 0.2) {
        s.modo = 'nadando';
        s.y = 0.2;
        s.vy = 0;
      }
      s.inclinacao = limitar(-0.45 * giroEntrada, -0.5, 0.5);
      s.subida = limitar(s.vy / 6, -1, 1) * 0.25;
    } else {
      // modo === 'voo'
      s.direcao = normalizarAngulo(s.direcao + giroEntrada * dados.giroAr * RAD_PARA_GRAUS * h);

      let velAlvo = dados.cruzeiro * fatorCarga;
      let fatorVel = 1 - Math.exp(-2.5 * h);
      // Shift perto do chão (até 8 m) também freia até a velocidade de pouso, para que a pista
      // “chegue devagar perto do chão e segure Shift” funcione só com o Shift (1.3, regra 1).
      const chaoAqui = alturaDoSuporte(alturaDoChao, s.x, s.z, s.y);
      const pertoDoChao = chaoAqui > 0 && s.y - chaoAqui <= ALTURA_FREIO_POUSO;
      if (querRajada) {
        velAlvo = dados.rajada * fatorCarga;
      } else if (querFreio) {
        velAlvo = 0;
        fatorVel = 1 - Math.exp(-3 * h);
      } else if (querDescer && pertoDoChao && !querFrente) {
        velAlvo = VELOCIDADE_POUSO;
        fatorVel = 1 - Math.exp(-3 * h);
      } else if (querFrente) {
        const razao = impulso > 0.1 ? impulso : 1;
        velAlvo = (dados.cruzeiro + (dados.rapida - dados.cruzeiro) * razao) * fatorCarga;
      }
      s.velocidade += (velAlvo - s.velocidade) * fatorVel;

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

      const rad = s.direcao * GRAUS_PARA_RAD;
      s.x += Math.sin(rad) * s.velocidade * h;
      s.z -= Math.cos(rad) * s.velocidade * h;
      s.y += s.vy * h;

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

      s.inclinacao = limitar(-0.45 * giroEntrada, -0.5, 0.5);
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
    const distMundo = Math.hypot(s.x, s.z);
    if (distMundo > RAIO_VENTO_LIMITE) {
      const voltaGraus = Math.atan2(-s.x, s.z) * RAD_PARA_GRAUS;
      s.direcao = virarEmDirecao(s.direcao, voltaGraus, 1 * RAD_PARA_GRAUS * h);
      emitir({ tipo: 'limite', motivo: 'mundo' });
      if (distMundo > LIMITE_DO_MUNDO) {
        const k = LIMITE_DO_MUNDO / distMundo;
        s.x *= k;
        s.z *= k;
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
