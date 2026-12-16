import { describe, expect, it } from 'vitest';
import { MAPA } from '../rael/passeio-na-cidade/mapa.js';
import { obterMapaGrande } from '../rael/passeio-na-cidade/bairros.js';
import {
  RAIO_DO_MINIMAPA_EM_METROS,
  desenharMinimapa,
  minimapaVisivel,
  pontoNoMinimapa,
  prenderNoCirculo,
} from '../rael/passeio-na-cidade/minimapa.js';

// P20, Etapa C7: minimapa redondo, com a frente do veículo sempre para cima.
describe('Minimapa (P20, C7)', () => {
  it('põe a frente do veículo para cima e a direita dele à direita, em qualquer rumo', () => {
    const casos = [
      { rumo: 0, frente: [0, -1], direita: [1, 0] }, // para o norte
      { rumo: Math.PI, frente: [0, 1], direita: [-1, 0] }, // para o sul
      { rumo: Math.PI / 2, frente: [-1, 0], direita: [0, -1] }, // para o oeste
    ];
    for (const { rumo, frente, direita } of casos) {
      const carro = { x: 10, z: -20, rumo };
      const naFrente = pontoNoMinimapa(carro.x + frente[0] * 10, carro.z + frente[1] * 10, carro, 75);
      expect(naFrente.x).toBeCloseTo(0);
      expect(naFrente.y).toBeLessThan(0);
      const aDireita = pontoNoMinimapa(carro.x + direita[0] * 10, carro.z + direita[1] * 10, carro, 75);
      expect(aDireita.x).toBeGreaterThan(0);
      expect(aDireita.y).toBeCloseTo(0);
    }
  });

  it('usa a escala do raio: a borda fica a RAIO_DO_MINIMAPA_EM_METROS do carro', () => {
    const p = pontoNoMinimapa(0, -RAIO_DO_MINIMAPA_EM_METROS, { x: 0, z: 0, rumo: 0 }, 75);
    expect(p.y).toBeCloseTo(-75);
  });

  it('alvo longe fica na borda, na direção certa', () => {
    const dentro = prenderNoCirculo({ x: 10, y: 0 }, 75);
    expect(dentro.naBorda).toBe(false);
    const fora = prenderNoCirculo({ x: 300, y: -400 }, 75, 10);
    expect(fora.naBorda).toBe(true);
    expect(Math.hypot(fora.x, fora.y)).toBeCloseTo(65);
    expect(fora.x / fora.y).toBeCloseTo(300 / -400);
  });

  it('aparece só na direção livre da cidade grande, durante o passeio', () => {
    const GRANDE = obterMapaGrande();
    expect(minimapaVisivel({ mapa: GRANDE, direcao: 'livre', fase: 'passeio' })).toBe(true);
    expect(minimapaVisivel({ mapa: GRANDE, direcao: 'trilho', fase: 'passeio' })).toBe(false);
    expect(minimapaVisivel({ mapa: MAPA, direcao: 'livre', fase: 'passeio' })).toBe(false);
    expect(minimapaVisivel({ mapa: GRANDE, direcao: 'livre', fase: 'fim' })).toBe(false);
  });

  it('desenha sem erro num canvas de mentira (ruas, rota, alvo e o carro)', () => {
    const chamadas = [];
    const ctx = new Proxy({}, {
      get: (_alvo, nome) => (nome in ctx_ ? ctx_[nome] : (...args) => chamadas.push([nome, args])),
      set: (_alvo, nome, valor) => { ctx_[nome] = valor; return true; },
    });
    const ctx_ = {};
    const GRANDE = obterMapaGrande();
    desenharMinimapa(ctx, {
      lado: 300,
      mapa: GRANDE,
      carro: { x: -1.1, z: -7.5, rumo: Math.PI },
      alvo: { x: -60, z: 0 },
      rota: [{ x: -1.1, z: -7.5 }, { x: -1.1, z: 0 }, { x: -60, z: 0 }],
      marcos: [{ x: -113, z: -11, cor: '#ff6fa8' }],
      tempo: 1,
    });
    const nomes = chamadas.map(c => c[0]);
    expect(nomes.filter(n => n === 'stroke').length).toBeGreaterThan(GRANDE.arestas.length - 5);
    expect(nomes).toContain('closePath');
    expect(nomes.at(-1)).toBe('restore');
  });
});
