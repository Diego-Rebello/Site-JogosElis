import { describe, expect, it } from 'vitest';
import {
  ILHAS, LIMITE_DO_MUNDO, alturaDoTerreno, criarSorteio,
} from '../Games/ilhas-dos-dragoes/mundo.js';
import {
  DADOS_IDADE, criarEstadoDoVoo, passoDoVoo,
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
});
