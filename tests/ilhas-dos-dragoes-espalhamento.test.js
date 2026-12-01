import { describe, expect, it } from 'vitest';
import { LUGARES, alturaDoTerreno } from '../Games/ilhas-dos-dragoes/mundo.js';
import { espalharCorais, espalharMundo } from '../Games/ilhas-dos-dragoes/espalhamento.js';

describe('Ilhas dos Dragões — espalhamento.js (Etapa A2, seção 0.3 e 4.A2)', () => {
  it('devolve exatamente a mesma lista em duas execuções (determinístico)', () => {
    const a = espalharMundo();
    const b = espalharMundo();
    expect(a).toEqual(b);
  });

  it('não coloca nenhum item a menos de 12 m de um lugar fixo', () => {
    const { porIlha } = espalharMundo();
    for (const [ilhaId, lista] of Object.entries(porIlha)) {
      for (const item of lista) {
        for (const lugar of LUGARES) {
          const dist = Math.hypot(item.x - lugar.x, item.z - lugar.z);
          expect(dist, `${ilhaId}/${item.tipo} perto de ${lugar.id}`).toBeGreaterThanOrEqual(12 - 1e-9);
        }
      }
    }
  });

  it('não coloca nenhum item de ilha abaixo de 2,6 m de altura do terreno', () => {
    const { porIlha } = espalharMundo();
    for (const [ilhaId, lista] of Object.entries(porIlha)) {
      for (const item of lista) {
        const yChao = alturaDoTerreno(item.x, item.z);
        expect(yChao, `${ilhaId}/${item.tipo}`).toBeGreaterThanOrEqual(2.6);
      }
    }
  });

  it('coloca todos os corais entre -7 e -0,9 m de profundidade', () => {
    const corais = espalharCorais();
    expect(corais.length).toBeGreaterThan(20);
    for (const c of corais) {
      expect(c.y).toBeGreaterThanOrEqual(-7);
      expect(c.y).toBeLessThanOrEqual(-0.9);
    }
  });
});
