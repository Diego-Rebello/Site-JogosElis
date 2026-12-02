import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  LUGARES, alturaDoTerreno, quadradoDe, rumoDe,
} from '../Games/ilhas-dos-dragoes/mundo.js';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');

describe('Ilhas dos Dragões — mundo.js (Etapa A1, seção 1.2 e 0.3)', () => {
  it('tem texto idêntico ao mundo.js da referência', () => {
    const ref = readFileSync(resolve(RAIZ, 'docs/planos/j16-dragoes-referencia/mundo.js'), 'utf8');
    const jogo = readFileSync(resolve(RAIZ, 'Games/ilhas-dos-dragoes/mundo.js'), 'utf8');
    expect(jogo).toBe(ref);
  });

  it('converte coordenadas em quadrados A–H × 1–8 corretamente', () => {
    expect(quadradoDe(-6, 175)).toBe('D5');
    expect(quadradoDe(-355, 145)).toBe('C5');
    expect(quadradoDe(0, 250)).toBe('E6');
  });

  it('converte ângulos em rumos da bússola (0 = norte, horário)', () => {
    expect(rumoDe(0)).toBe('N');
    expect(rumoDe(90)).toBe('L');
    expect(rumoDe(225)).toBe('SO');
    expect(rumoDe(359)).toBe('N');
  });

  it('mantém todos os LUGARES em terra firme (y > 0), menos o recife, que fica na água rasa', () => {
    expect(LUGARES.filter(l => l.submerso).map(l => l.id)).toEqual(['recife']);
    for (const lugar of LUGARES) {
      if (lugar.submerso) {
        const fundo = alturaDoTerreno(lugar.x, lugar.z);
        expect(fundo).toBeLessThan(-1.5);
        expect(fundo).toBeGreaterThan(-5);
        continue;
      }
      expect(alturaDoTerreno(lugar.x, lugar.z), lugar.id).toBeGreaterThan(0);
    }
  });

  it('mantém os platôs dos lugares com plano nivelados a 3 m do centro (< 0,5 m)', () => {
    for (const lugar of LUGARES) {
      if (!lugar.plano) continue;
      const hCentro = alturaDoTerreno(lugar.x, lugar.z);
      for (const [dx, dz] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) {
        const hBorda = alturaDoTerreno(lugar.x + dx, lugar.z + dz);
        expect(Math.abs(hBorda - hCentro), `${lugar.id} (${dx},${dz})`).toBeLessThan(0.5);
      }
    }
  });
});
