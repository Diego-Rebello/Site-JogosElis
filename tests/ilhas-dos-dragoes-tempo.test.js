import { describe, expect, it } from 'vitest';
import {
  DURACAO_DIA_COMPLETO,
  NOMES_FASES_LUA,
  avancar,
  direcaoDaLua,
  direcaoDoSol,
  dormir,
  faixa,
  faseDaLua,
  pesosDoCeu,
} from '../Games/ilhas-dos-dragoes/tempo.js';

describe('Ilhas dos Dragões — relógio do jogo, Sol, Lua e dormir (Etapa A7)', () => {
  it('posiciona o Sol no Leste às 6h, Norte e alto ao meio-dia e Oeste às 18h', () => {
    const s6 = direcaoDoSol(6);
    expect(s6.x).toBeGreaterThan(0.99);

    const s12 = direcaoDoSol(12);
    expect(s12.y).toBeGreaterThan(0.8);
    expect(s12.z).toBeLessThan(0);

    const s18 = direcaoDoSol(18);
    expect(s18.x).toBeLessThan(-0.99);

    const l21 = direcaoDaLua(21);
    expect(l21.y).toBeGreaterThan(0.5);
  });

  it('um dia completo dura exatamente 18 minutos (1.080 s) de dtReal', () => {
    expect(DURACAO_DIA_COMPLETO).toBe(1080);

    const r0 = { dia: 1, hora: 9 };
    const rDia = avancar(r0, 1080);
    expect(rDia.dia).toBe(2);
    expect(rDia.hora).toBeCloseTo(9, 6);

    // 6h até 18h são 12 * 60 = 720 s
    const r18 = avancar({ dia: 1, hora: 6 }, 720);
    expect(r18.dia).toBe(1);
    expect(r18.hora).toBeCloseTo(18, 6);

    // 18h até 6h do dia seguinte são 12 * 30 = 360 s
    const r6 = avancar(r18, 360);
    expect(r6.dia).toBe(2);
    expect(r6.hora).toBeCloseTo(6, 6);
  });

  it('fases da Lua nos dias 1 a 8 seguem cheia, cheia, minguante, minguante, nova, nova, crescente, crescente', () => {
    const nomes = Array.from({ length: 8 }, (_, i) => NOMES_FASES_LUA[faseDaLua(i + 1)]);
    expect(nomes).toEqual([
      'cheia',
      'cheia',
      'quarto minguante',
      'quarto minguante',
      'nova',
      'nova',
      'quarto crescente',
      'quarto crescente',
    ]);
  });

  it('dormir de dia vai para as 19h do mesmo dia e de noite vai para as 6h do dia seguinte', () => {
    expect(dormir({ dia: 3, hora: 10 })).toEqual({ dia: 3, hora: 19, ate: 'noite' });
    expect(dormir({ dia: 3, hora: 21 })).toEqual({ dia: 4, hora: 6, ate: 'manha' });
    expect(dormir({ dia: 4, hora: 2 })).toEqual({ dia: 4, hora: 6, ate: 'manha' });

    expect(faixa(6)).toBe('amanhecer');
    expect(faixa(12)).toBe('dia');
    expect(faixa(17.5)).toBe('tarde');
    expect(faixa(21)).toBe('noite');
    expect(pesosDoCeu(17.5).tarde).toBe(1);
  });
});
