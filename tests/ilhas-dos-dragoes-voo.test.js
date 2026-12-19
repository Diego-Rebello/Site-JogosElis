import { describe, expect, it } from 'vitest';
import {
  CORRENTE_DE_AR, ILHAS, ILHAS_DO_CEU, LIMITE_DO_MUNDO, alturaDoTerreno, criarSorteio,
  topoDaIlhaDoCeu,
} from '../Games/ilhas-dos-dragoes/mundo.js';
import {
  ALTURA_APROXIMACAO, ALTURA_FREIO_POUSO, DADOS_IDADE, DESCIDA_MINIMA_POUSO, FATOR_CORRIDA, VELOCIDADE_POUSO,
  criarEstadoDoVoo, passoDoVoo,
} from '../Games/ilhas-dos-dragoes/voo.js';

describe('Ilhas dos Dragões — voo.js (Etapa A3, seção 1.3 e C.1)', () => {
  it('seção 1.3 item 1: em 2.000 passos aleatórios sobre as 6 ilhas, nunca fica abaixo do chão + folga', () => {
    const sortear = criarSorteio(20261201);
    const folga = 1.2 * DADOS_IDADE.jovem.escala;

    for (const ilha of ILHAS) {
      let s = criarEstadoDoVoo({
        x: ilha.x,
        y: Math.max(0, alturaDoTerreno(ilha.x, ilha.z)) + 15,
        z: ilha.z,
        direcao: 0,
        modo: 'voo',
      });
      for (let i = 0; i < 350; i += 1) {
        const entrada = {
          frente: sortear() < 0.5,
          freio: sortear() < 0.15,
          esquerda: sortear() < 0.3,
          direita: sortear() < 0.3,
          subir: sortear() < 0.3,
          descer: sortear() < 0.45,
        };
        const res = passoDoVoo(s, entrada, 0.05, {
          alturaDoChao: alturaDoTerreno,
          idade: 'jovem',
        });
        s = res.estadoDoVoo;
        const chao = alturaDoTerreno(s.x, s.z);
        if (s.modo === 'voo' && chao > 0) {
          expect(s.y, `${ilha.id} passo ${i}`).toBeGreaterThanOrEqual(chao + folga - 1e-6);
        } else if (s.modo === 'chao') {
          expect(s.y, `${ilha.id} passo ${i}`).toBeGreaterThanOrEqual(Math.max(0, chao) - 1e-6);
        }
      }
    }
  });

  it('seção 1.3 item 2: respeita o teto de cada idade', () => {
    for (const idade of ['filhote', 'jovem', 'adulto']) {
      const teto = DADOS_IDADE[idade].teto;
      let s = criarEstadoDoVoo({ x: 0, y: teto + 15, z: 250, modo: 'voo' });
      const res = passoDoVoo(s, { subir: true }, 1, {
        alturaDoChao: 10,
        idade,
      });
      expect(res.estadoDoVoo.y).toBeLessThan(s.y);
      expect(res.eventos.some(e => e.tipo === 'teto')).toBe(true);
    }
  });

  it('seção 1.3 item 3: filhote não passa de 200 m do centro da Ilha do Ninho', () => {
    const ninho = ILHAS.find(i => i.id === 'ninho');
    let s = criarEstadoDoVoo({
      x: ninho.x,
      y: 35,
      z: ninho.z - 190,
      direcao: 0,
      modo: 'voo',
    });
    let viuLimite = false;
    for (let i = 0; i < 200; i += 1) {
      const res = passoDoVoo(s, { frente: true }, 0.05, {
        alturaDoChao: alturaDoTerreno,
        idade: 'filhote',
      });
      s = res.estadoDoVoo;
      if (res.eventos.some(e => e.tipo === 'limite')) viuLimite = true;
      expect(Math.hypot(s.x - ninho.x, s.z - ninho.z)).toBeLessThanOrEqual(200 + 1e-6);
    }
    expect(viuLimite).toBe(true);
  });

  it('seção 1.3 item 1: pousar só acontece devagar (< 6 m/s) com Shift ou S; rápido desliza', () => {
    const folga = 1.2 * DADOS_IDADE.jovem.escala;
    const chao = 10;

    // Rápido + Shift -> não pousa, desliza no ar
    const rapido = criarEstadoDoVoo({ x: 0, y: chao + folga + 0.05, z: 250, modo: 'voo' });
    rapido.velocidade = 16;
    rapido.vy = -2;
    const resRapido = passoDoVoo(rapido, { descer: true }, 0.05, {
      alturaDoChao: chao,
      idade: 'jovem',
    });
    expect(resRapido.estadoDoVoo.modo).toBe('voo');
    expect(resRapido.estadoDoVoo.y).toBeGreaterThanOrEqual(chao + folga);

    // Devagar + Shift -> pousa
    const devagar = criarEstadoDoVoo({ x: 0, y: chao + folga + 0.05, z: 250, modo: 'voo' });
    devagar.velocidade = 2;
    devagar.vy = -2;
    const resDevagar = passoDoVoo(devagar, { descer: true }, 0.05, {
      alturaDoChao: chao,
      idade: 'jovem',
    });
    expect(resDevagar.estadoDoVoo.modo).toBe('chao');
    expect(resDevagar.estadoDoVoo.y).toBe(chao);
  });

  it('seção 1.3 tabela: Espaço no chão decola', () => {
    const s = criarEstadoDoVoo({ x: -48, y: 12, z: 238, modo: 'chao' });
    const res = passoDoVoo(s, { subir: true }, 0.05, { alturaDoChao: 12, idade: 'filhote' });
    expect(res.estadoDoVoo.modo).toBe('voo');
    expect(res.estadoDoVoo.velocidade).toBeGreaterThanOrEqual(6);
  });

  it('seção 1.3 item 4: cair no mar sem Mergulho dá respingo e entra no modo nadando', () => {
    const s = criarEstadoDoVoo({ x: 0, y: 0.35, z: 0, modo: 'voo' });
    s.vy = -2;
    const res = passoDoVoo(s, {}, 0.05, { alturaDoChao: -14, idade: 'jovem', poderes: [] });
    expect(res.estadoDoVoo.modo).toBe('nadando');
    expect(res.estadoDoVoo.y).toBe(0.2);
    expect(res.eventos.some(e => e.tipo === 'respingo')).toBe(true);
  });

  it('seção 1.3 limite do mundo: vira para dentro depois de 720 m e nunca passa de 780 m', () => {
    let s = criarEstadoDoVoo({ x: 0, y: 40, z: -760, direcao: 0, modo: 'voo' });
    s.velocidade = 24;
    let viuLimite = false;
    for (let i = 0; i < 120; i += 1) {
      const res = passoDoVoo(s, { frente: true }, 0.05, {
        alturaDoChao: -14,
        idade: 'jovem',
      });
      s = res.estadoDoVoo;
      if (res.eventos.some(e => e.tipo === 'limite')) viuLimite = true;
      expect(Math.hypot(s.x, s.z)).toBeLessThanOrEqual(LIMITE_DO_MUNDO + 1e-6);
    }
    expect(viuLimite).toBe(true);
    expect(s.direcao).not.toBe(0);
  });

  it('seção 1.3 item 7: é determinístico com a mesma entrada e dt', () => {
    const a0 = criarEstadoDoVoo({ x: -10, y: 20, z: 200, direcao: 45, modo: 'voo' });
    const b0 = criarEstadoDoVoo({ x: -10, y: 20, z: 200, direcao: 45, modo: 'voo' });
    const entradas = [
      { frente: true, direita: true, subir: true },
      { freio: true, esquerda: true },
      { descer: true },
    ];
    let a = a0;
    let b = b0;
    for (const ent of entradas) {
      a = passoDoVoo(a, ent, 0.13, { alturaDoChao: alturaDoTerreno, idade: 'jovem' }).estadoDoVoo;
      b = passoDoVoo(b, ent, 0.13, { alturaDoChao: alturaDoTerreno, idade: 'jovem' }).estadoDoVoo;
    }
    expect(a).toEqual(b);
  });

  it('Etapa B3: corrente de ar sobe o jovem até y = 175, libera teto 185 na zona do céu e desce fora dela', () => {
    let s = criarEstadoDoVoo({
      x: CORRENTE_DE_AR.x,
      y: 25,
      z: CORRENTE_DE_AR.z,
      direcao: 0,
      modo: 'voo',
    });
    let viuCorrente = false;
    for (let i = 0; i < 400; i += 1) {
      const res = passoDoVoo(s, { freio: true }, 0.05, {
        alturaDoChao: alturaDoTerreno,
        idade: 'jovem',
      });
      s = res.estadoDoVoo;
      if (res.eventos.some(e => e.tipo === 'corrente')) viuCorrente = true;
    }
    expect(viuCorrente).toBe(true);
    expect(s.naZonaDoCeu).toBe(true);
    expect(s.y).toBeGreaterThanOrEqual(170);
    expect(s.y).toBeLessThanOrEqual(185);

    // Dentro da zona do céu (-90, -95, raio 140 m), o teto sobe para 185
    let noCeu = criarEstadoDoVoo({ x: -90, y: 165, z: -95, modo: 'voo', direcao: 0 });
    noCeu.naZonaDoCeu = true;
    for (let i = 0; i < 100; i += 1) {
      noCeu = passoDoVoo(noCeu, { subir: true, freio: true }, 0.05, {
        alturaDoChao: -14,
        idade: 'jovem',
      }).estadoDoVoo;
    }
    expect(noCeu.y).toBeGreaterThan(175);
    expect(noCeu.y).toBeLessThanOrEqual(186);

    // Fora da zona do céu, o teto volta a 120 e o dragão desce suavemente
    let fora = criarEstadoDoVoo({ x: -300, y: 170, z: -300, modo: 'voo', direcao: 0 });
    fora.naZonaDoCeu = true;
    const resFora = passoDoVoo(fora, { freio: true }, 0.05, {
      alturaDoChao: -14,
      idade: 'jovem',
    });
    expect(resFora.estadoDoVoo.naZonaDoCeu).toBe(false);
    expect(resFora.estadoDoVoo.vy).toBeLessThan(0);

    // Consegue pousar em uma Ilha do Céu
    const ilhCeu = ILHAS_DO_CEU[0];
    const pouso = passoDoVoo(
      { ...criarEstadoDoVoo({ x: ilhCeu.x, y: ilhCeu.y + 1.1, z: ilhCeu.z, modo: 'voo' }), velocidade: 2, vy: -2 },
      { descer: true },
      0.05,
      { alturaDoChao: -14, idade: 'jovem' },
    );
    expect(pouso.estadoDoVoo.modo).toBe('chao');
    expect(pouso.estadoDoVoo.y).toBeCloseTo(topoDaIlhaDoCeu(ilhCeu, ilhCeu.x, ilhCeu.z), 1);
  });

  it('Etapa C3: carregar bloco reduz a velocidade máxima em 15%', () => {
    let normal = criarEstadoDoVoo({ x: 0, y: 40, z: 250, direcao: 0, modo: 'voo' });
    let carregando = criarEstadoDoVoo({ x: 0, y: 40, z: 250, direcao: 0, modo: 'voo' });
    for (let i = 0; i < 80; i += 1) {
      normal = passoDoVoo(normal, { frente: true }, 0.05, { alturaDoChao: -14, idade: 'jovem', carregando: false }).estadoDoVoo;
      carregando = passoDoVoo(carregando, { frente: true }, 0.05, { alturaDoChao: -14, idade: 'jovem', carregando: true }).estadoDoVoo;
    }
    expect(carregando.velocidade).toBeCloseTo(normal.velocidade * 0.85, 2);
  });

  it('Etapa C4: mergulho respeita fundo + 1,5 m e Espaço sempre sai da água', () => {
    let s = criarEstadoDoVoo({ x: 445, y: 0.2, z: 215, direcao: 0, modo: 'nadando' });
    // Inicia mergulho com Shift
    const inicio = passoDoVoo(s, { descer: true }, 0.05, {
      alturaDoChao: -4.9,
      idade: 'jovem',
      poderes: ['mergulho'],
    });
    s = inicio.estadoDoVoo;
    expect(s.modo).toBe('mergulho');

    for (let i = 0; i < 80; i += 1) {
      s = passoDoVoo(s, { descer: true }, 0.05, {
        alturaDoChao: -4.9,
        idade: 'jovem',
        poderes: ['mergulho'],
      }).estadoDoVoo;
      expect(s.y).toBeGreaterThanOrEqual(-4.9 + 1.5 - 1e-6);
    }

    // Segurar Espaço sobe até a superfície e volta a nadando / voo
    for (let i = 0; i < 60 && s.modo === 'mergulho'; i += 1) {
      s = passoDoVoo(s, { subir: true }, 0.05, {
        alturaDoChao: -4.9,
        idade: 'jovem',
        poderes: ['mergulho'],
      }).estadoDoVoo;
    }
    expect(s.modo).toBe('nadando');
    s = passoDoVoo(s, { subir: true }, 0.05, {
      alturaDoChao: -4.9,
      idade: 'jovem',
      poderes: ['mergulho'],
    }).estadoDoVoo;
    expect(s.modo).toBe('voo');
  });

  it('Etapa C6: Rajada atinge 48 m/s no adulto e nunca atravessa o chão ao mergulhar em direção ao terreno', () => {
    let s = criarEstadoDoVoo({ x: 0, y: 38, z: 250, direcao: 0, modo: 'voo' });
    for (let i = 0; i < 80; i += 1) {
      s = passoDoVoo(s, { frente: true, rajada: true }, 0.05, {
        alturaDoChao: -14,
        idade: 'adulto',
        poderes: ['rajada'],
      }).estadoDoVoo;
    }
    expect(s.velocidade).toBeCloseTo(48, 0);

    // Mergulho rápido em Rajada sobre a ilha nunca fica abaixo da altura do terreno
    for (let i = 0; i < 120; i += 1) {
      s = passoDoVoo(s, { frente: true, rajada: true, descer: true }, 0.05, {
        alturaDoChao: alturaDoTerreno,
        idade: 'adulto',
        poderes: ['rajada'],
      }).estadoDoVoo;
      expect(s.y).toBeGreaterThanOrEqual(alturaDoTerreno(s.x, s.z) - 1e-4);
    }
  });

  it('no chão, andar segurando a Rajada corre 2,2× mais rápido; sem a Rajada, parado ou de ré, não muda', () => {
    const chao = criarEstadoDoVoo({ x: -48, y: 12, z: 238, direcao: 0, modo: 'chao' });
    const ctx = { alturaDoChao: 12, idade: 'adulto', poderes: ['rajada'] };
    const vel = (entrada, contexto = ctx) => passoDoVoo(chao, entrada, 0.05, contexto).estadoDoVoo.velocidade;
    const andar = DADOS_IDADE.adulto.andar;

    expect(vel({ frente: true })).toBeCloseTo(andar, 5);
    expect(vel({ frente: true, rajada: true })).toBeCloseTo(andar * FATOR_CORRIDA, 5);
    expect(vel({ frente: true, rajada: true }, { ...ctx, poderes: [] })).toBeCloseTo(andar, 5);
    expect(vel({ frente: true, rajada: true }, { ...ctx, idade: 'filhote' })).toBeCloseTo(DADOS_IDADE.filhote.andar, 5);
    expect(vel({ rajada: true })).toBe(0);
    expect(vel({ freio: true, rajada: true })).toBeCloseTo(-andar * 0.45, 5);

    // Correndo, continua no chão e anda a distância da corrida
    let s = chao;
    for (let i = 0; i < 20; i += 1) s = passoDoVoo(s, { frente: true, rajada: true }, 0.05, ctx).estadoDoVoo;
    expect(s.modo).toBe('chao');
    expect(238 - s.z).toBeCloseTo(andar * FATOR_CORRIDA, 1);
  });

  it('pouso suave: com Shift, freia aos poucos desde 25 m e desce devagar nos últimos metros', () => {
    const chao = 10;
    let s = criarEstadoDoVoo({ x: 0, y: chao + 60, z: 0, direcao: 0, modo: 'voo' });
    s.velocidade = DADOS_IDADE.adulto.cruzeiro;
    const ctx = { alturaDoChao: chao, idade: 'adulto' };
    let z25 = null;
    let z8 = null;
    let velEm25 = null;
    let menorDescida = Infinity;
    for (let i = 0; i < 60 * 20 && s.modo === 'voo'; i += 1) {
      s = passoDoVoo(s, { descer: true }, 1 / 60, ctx).estadoDoVoo;
      const alt = s.y - chao;
      if (z25 === null && alt <= ALTURA_APROXIMACAO) { z25 = s.z; velEm25 = s.velocidade; }
      if (z8 === null && alt <= ALTURA_FREIO_POUSO) z8 = s.z;
      if (alt <= 3 && s.modo === 'voo') menorDescida = Math.min(menorDescida, -s.vy);
    }
    expect(s.modo).toBe('chao');
    // lá em cima ainda vinha na de cruzeiro; daí até o chão anda bem menos que os 34 m de antes
    expect(velEm25).toBeGreaterThan(DADOS_IDADE.adulto.cruzeiro - 1);
    expect(z25 - s.z).toBeLessThan(26);
    expect(z8 - s.z).toBeLessThan(5);
    // perto do chão desce devagar, mas não para no ar
    expect(menorDescida).toBeLessThan(DADOS_IDADE.adulto.descer / 2);
    expect(menorDescida).toBeGreaterThanOrEqual(DESCIDA_MINIMA_POUSO - 0.5);

    // Com W junto, não freia: continua valendo passar rente ao chão
    let rasante = criarEstadoDoVoo({ x: 0, y: chao + 15, z: 0, direcao: 0, modo: 'voo' });
    rasante.velocidade = DADOS_IDADE.adulto.cruzeiro;
    rasante = passoDoVoo(rasante, { descer: true, frente: true }, 0.5, ctx).estadoDoVoo;
    expect(rasante.velocidade).toBeGreaterThan(VELOCIDADE_POUSO + 10);
  });
});
