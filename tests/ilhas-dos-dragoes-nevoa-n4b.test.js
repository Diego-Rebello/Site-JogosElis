// N4B — As cores que somem e a lanterna.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import { anotarCorAzul, lanternaAcesaAzul } from '../Games/ilhas-dos-dragoes/alem-fase4.js';
import {
  CORES_ABSORCAO, POCO_AZUL, corAbsorvidaHex, fatorCorNaProfundidade,
} from '../Games/ilhas-dos-dragoes/buraco-azul.js';
import { criarFixtureFase4 } from './apoio/ilhas-alem.js';

beforeEach(() => definirAlem(pedacoAlem));
afterEach(() => definirAlem(null));

describe('N4B — ordem das cores, lanterna e anotações', () => {
  it('as cores somem na ordem vermelho, laranja, amarelo, verde, azul', () => {
    expect(CORES_ABSORCAO.map(c => c.id)).toEqual(['vermelho', 'laranja', 'amarelo', 'verde', 'azul']);
    expect(CORES_ABSORCAO.map(c => c.someEm)).toEqual([12, 20, 28, 40, 999]);
  });

  it('a lanterna devolve a cor viva em todas as profundidades', () => {
    for (const prof of [0, 12, 26, 40, 58]) {
      for (const c of CORES_ABSORCAO) {
        expect(fatorCorNaProfundidade(c.id, prof, true)).toBe(1);
        expect(corAbsorvidaHex(c.hex, prof, true)).toBe(c.hex);
      }
    }
    expect(fatorCorNaProfundidade('vermelho', 12, false)).toBe(0);
    expect(fatorCorNaProfundidade('azul', 58, false)).toBe(1);
  });

  it('a lanterna acende sozinha abaixo de 8 m no mergulho', () => {
    expect(lanternaAcesaAzul(criarFixtureFase4('cores', { posicao: { x: POCO_AZUL.x, y: -5, z: POCO_AZUL.z, modo: 'mergulho' } }))).toBe(false);
    expect(lanternaAcesaAzul(criarFixtureFase4('cores', { posicao: { x: POCO_AZUL.x, y: -12, z: POCO_AZUL.z, modo: 'mergulho' } }))).toBe(true);
  });

  it('Desafio anota metros inteiros das 3 cores e avança para caverna', () => {
    let e = criarFixtureFase4('cores', { nivel: 'desafio', posicao: { x: POCO_AZUL.x, y: -6, z: POCO_AZUL.z, modo: 'mergulho' } });
    const d1 = anotarCorAzul(e, 'vermelho', { tentativa: 0 });
    const d2 = anotarCorAzul(e, 'vermelho', { tentativa: 1 });
    expect(d1.acertou).toBe(false);
    expect(d2.dica).not.toBe(d1.dica);

    e = { ...e, posicao: { ...e.posicao, y: -13.4 } };
    e = anotarCorAzul(e, 'vermelho').estado;
    expect(e.alem.ilhas.azul.dados.anotacoes.vermelho).toBe(13);

    e = { ...e, posicao: { ...e.posicao, y: -29.2 } };
    e = anotarCorAzul(e, 'amarelo').estado;
    e = { ...e, posicao: { ...e.posicao, y: -42.6 } };
    const fim = anotarCorAzul(e, 'verde');
    expect(fim.pronto).toBe(true);
    expect(fim.estado.alem.ilhas.azul.etapa).toBe('caverna');
    expect(fim.estado.caderno['cores-que-somem']).toBeTruthy();
  });
});
