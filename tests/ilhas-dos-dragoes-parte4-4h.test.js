// Parte 4, Etapa 4H: a casa do cristal (“O caminho da luz”) e o periscópio.
import { describe, expect, it } from 'vitest';
import {
  DICAS_CRISTAL, FALAS_CRISTAL, IDS_RUMOS_CRISTAL, TABULEIROS_CRISTAL, definirRumoCristal, dicaDoCristal,
  escolherCristal, gerarTabuleiroLivre, guardarBrinquedoCristal, lerBrinquedoCristal, resolveuTabuleiro,
  tracarRaio,
} from '../Games/ilhas-dos-dragoes/casa-cristal.js';
import { CASAS, CASAS_PRONTAS, PECAS } from '../Games/ilhas-dos-dragoes/casas-lugares.js';
import { ENTRADA_POR_ID } from '../Games/ilhas-dos-dragoes/dados.js';

describe('4H — os 3 tabuleiros da luz (força bruta)', () => {
  it.each([
    ['passeio', 64, ['S', 'L']],
    ['aventura', 512, ['S', 'NE', 'N']],
    ['desafio', 4096, ['N', 'SE', 'S', 'O']],
  ])('%s: entre %d combinações, há exatamente 1 solução e ela usa todos os cristais', (nivel, totalEsperado, solEsperada) => {
    const tab = TABULEIROS_CRISTAL[nivel];
    const n = tab.cristais.length;
    expect(8 ** n).toBe(totalEsperado);
    const solucoes = [];
    const rec = (i, r) => {
      if (i === n) {
        const traco = tracarRaio(tab, r);
        expect(['borda', 'pedra', 'volta', 'porta']).toContain(traco.motivo);
        if (resolveuTabuleiro(tab, r)) solucoes.push([...r]);
        return;
      }
      for (const id of IDS_RUMOS_CRISTAL) {
        r[i] = id;
        rec(i + 1, r);
      }
    };
    rec(0, []);
    expect(solucoes).toEqual([solEsperada]);
  });

  it('o raio nunca entra em volta infinita mesmo com cristais apontando um para o outro', () => {
    const tab = TABULEIROS_CRISTAL.aventura;
    const traco = tracarRaio(tab, ['S', 'N', 'O']);
    expect(traco.iluminou).toBe(false);
    expect(traco.motivo).toBe('volta');
  });

  it('30 tabuleiros livres sempre têm solução válida e usam todos os cristais', () => {
    for (let s = 0; s < 30; s += 1) {
      const tab = gerarTabuleiroLivre(s);
      expect(tab.cristais).toHaveLength(3);
      expect(resolveuTabuleiro(tab, tab.solucao)).toBe(true);
    }
  });
});

describe('4H — brinquedo, lugar, caderno e regra do 4.º ano', () => {
  it('salvar e recarregar o estado do brinquedo cabe em 180 letras', () => {
    const tab = TABULEIROS_CRISTAL.desafio;
    let b = lerBrinquedoCristal({}, 'desafio');
    b = escolherCristal(b, 0, tab);
    b = definirRumoCristal(b, 0, 'N', tab);
    const json = JSON.stringify(guardarBrinquedoCristal(b));
    expect(json.length).toBeLessThanOrEqual(180);
    const volta = lerBrinquedoCristal(JSON.parse(json), 'desafio');
    expect(volta.r[0]).toBe('N');
  });

  it('dicas nunca dizem “errado”, não ficam vazias e não repetem', () => {
    const tab = TABULEIROS_CRISTAL.aventura;
    const b1 = definirRumoCristal(lerBrinquedoCristal({}, 'aventura'), 0, 'O', tab);
    const t1 = tracarRaio(tab, b1.r);
    const d1 = dicaDoCristal(b1, t1, 'aventura');
    const b2 = definirRumoCristal(b1, 0, 'O', tab);
    const d2 = dicaDoCristal(b2, t1, 'aventura');
    expect(d1.length).toBeGreaterThan(0);
    expect(d2).not.toBe(d1);
    const textos = JSON.stringify([FALAS_CRISTAL, DICAS_CRISTAL, ENTRADA_POR_ID['casa-do-cristal'], ENTRADA_POR_ID['cristal-jovem'], ENTRADA_POR_ID.periscopio]);
    expect(textos).not.toMatch(/%|por cento|volume|45°|errad[oa]/i);
  });

  it('a casa do cristal está registrada com pedestais e periscópio', () => {
    expect(CASAS_PRONTAS).toContain('cristal');
    expect(CASAS.cristal.piso).toBeGreaterThan(26);
    expect(PECAS.cristal.pedestais).toBeTruthy();
    expect(PECAS.cristal.periscopio).toBeTruthy();
  });
});
