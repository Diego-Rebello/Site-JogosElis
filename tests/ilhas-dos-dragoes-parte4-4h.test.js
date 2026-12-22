// Parte 4, Etapa 4H: a casa do cristal (“O caminho da luz”) e o periscópio.
import { describe, expect, it } from 'vitest';
import {
  DICAS_CRISTAL, FALAS_CRISTAL, IDS_RUMOS_CRISTAL, PERISCOPIO_ALTURA, PERISCOPIO_ANGULO_MAX, TABULEIROS_CRISTAL,
  contarSolucoes, definirRumoCristal, dicaDoCristal, escolherCristal, gerarTabuleiroLivre, girarCristal, guardarBrinquedoCristal, lerBrinquedoCristal, resolveuTabuleiro,
  tracarRaio,
} from '../Games/ilhas-dos-dragoes/casa-cristal.js';
import { CASAS, CASAS_PRONTAS, PECAS, pontoDaCasa } from '../Games/ilhas-dos-dragoes/casas-lugares.js';
import { ENTRADA_POR_ID } from '../Games/ilhas-dos-dragoes/dados.js';
import { alturaDoTerreno } from '../Games/ilhas-dos-dragoes/mundo.js';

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

  it('60 caminhos livres: 1 solução só, nunca o mesmo duas vezes seguidas, e quase todos diferentes', () => {
    const vistos = new Set();
    let anterior = null;
    for (let s = 0; s < 60; s += 1) {
      const tab = gerarTabuleiroLivre(s, anterior);
      expect(tab.cristais).toHaveLength(3);
      expect(resolveuTabuleiro(tab, tab.solucao)).toBe(true);
      expect(contarSolucoes(tab)).toBe(1);
      expect(tab).not.toEqual(anterior);
      vistos.add(JSON.stringify(tab));
      anterior = tab;
    }
    // Eram só 2 quadros: os outros tinham uma pedra no próprio caminho e caíam no quadro reserva.
    expect(vistos.size).toBeGreaterThan(50);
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

  it('as setas giram o cristal escolhido pelos 8 rumos e dão a volta', () => {
    const tab = TABULEIROS_CRISTAL.aventura;
    let b = lerBrinquedoCristal({}, 'aventura');
    expect(b.r[0]).toBe('L');
    expect(girarCristal(b, 1, tab).r[0]).toBe('SE');
    expect(girarCristal(b, -1, tab).r[0]).toBe('NE');
    for (let i = 0; i < 8; i += 1) b = girarCristal(b, 1, tab);
    expect(b.r[0]).toBe('L');
  });

  it('o periscópio olha por cima do paredão em toda a abertura, e a mesa fica alinhada à bússola', () => {
    const p = pontoDaCasa('cristal', PECAS.cristal.periscopio.x, PECAS.cristal.periscopio.z);
    const olho = CASAS.cristal.piso + PERISCOPIO_ALTURA;
    for (let a = -PERISCOPIO_ANGULO_MAX; a <= PERISCOPIO_ANGULO_MAX; a += 0.25) {
      for (let d = 2; d < 140; d += 2) {
        expect(alturaDoTerreno(p.x + Math.sin(a) * d, p.z + Math.cos(a) * d), `${a.toFixed(2)} a ${d} m`).toBeLessThan(olho);
      }
    }
    expect(CASAS.cristal.giro).toBe(0);
  });

  it('a casa do cristal está registrada com pedestais e periscópio', () => {
    expect(CASAS_PRONTAS).toContain('cristal');
    expect(CASAS.cristal.piso).toBeGreaterThan(26);
    expect(PECAS.cristal.pedestais).toBeTruthy();
    expect(PECAS.cristal.periscopio).toBeTruthy();
  });
});
