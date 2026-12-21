// N5A — Os três rumos (512 combinações, O5, distâncias dos faróis, persistência e transição).
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import {
  RUMOS_CERTOS, RUMOS_POSSIVEIS, avaliarTresRumos, definirRumoNaMesa,
  promoverParaTresRumosSePronto, quadradoDaIlhaNevoa, tentarQuadradoTresRumos,
} from '../Games/ilhas-dos-dragoes/alem-fase5.js';
import { FAROIS_ALEM, rumoDoFarol } from '../Games/ilhas-dos-dragoes/alem-ilhas.js';
import { ILHA_DA_NEVOA, ilhaDaNevoa } from '../Games/ilhas-dos-dragoes/ilha-da-nevoa.js';
import { centroDoQuadradoDasFolhas, quadradoDasFolhas } from '../Games/ilhas-dos-dragoes/folhas.js';
import { definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { criarFixtureFase4 } from './apoio/ilhas-alem.js';

const { ilhaDasPegadas, jardimGigante, buracoAzul } = pedacoAlem;

beforeEach(() => {
  definirAlem(pedacoAlem);
  definirIlhasExtras([ilhaDasPegadas(), jardimGigante(), buracoAzul(), ilhaDaNevoa()]);
});
afterEach(() => {
  definirIlhasExtras([]);
  definirAlem(null);
});

describe('N5A — Os três rumos', () => {
  it('O5 vem de quadradoDasFolhas e os 3 faróis dão os rumos e distâncias esperados', () => {
    expect(quadradoDasFolhas(ILHA_DA_NEVOA.x, ILHA_DA_NEVOA.z)).toBe('O5');
    expect(quadradoDaIlhaNevoa()).toBe('O5');
    expect(rumoDoFarol('pegadas')).toBeCloseTo(90, 1);
    expect(rumoDoFarol('jardim')).toBeCloseTo(135, 1);
    expect(rumoDoFarol('azul')).toBeCloseTo(45, 1);
    expect(Math.hypot(ILHA_DA_NEVOA.x - FAROIS_ALEM.pegadas.x, ILHA_DA_NEVOA.z - FAROIS_ALEM.pegadas.z)).toBeCloseTo(875, 0);
    expect(Math.hypot(ILHA_DA_NEVOA.x - FAROIS_ALEM.jardim.x, ILHA_DA_NEVOA.z - FAROIS_ALEM.jardim.z)).toBeCloseTo(587, 0);
    expect(Math.hypot(ILHA_DA_NEVOA.x - FAROIS_ALEM.azul.x, ILHA_DA_NEVOA.z - FAROIS_ALEM.azul.z)).toBeCloseTo(580, 0);
  });

  it('todas as 512 combinações têm resposta, nunca dizem errado e só uma abre a ilha', () => {
    let okCount = 0;
    for (const p of RUMOS_POSSIVEIS) {
      for (const j of RUMOS_POSSIVEIS) {
        for (const a of RUMOS_POSSIVEIS) {
          const av = avaliarTresRumos({ pegadas: p, jardim: j, azul: a });
          expect(av.dica.length).toBeGreaterThan(5);
          expect(av.dica.toLowerCase()).not.toContain('errad');
          if (av.ok) {
            okCount += 1;
            expect({ p, j, a }).toEqual({ p: 90, j: 135, a: 45 });
          }
        }
      }
    }
    expect(okCount).toBe(1);
  });

  it('dicas específicas para cruzamento ao contrário e para 2 certas + 1 torta', () => {
    const rev = avaliarTresRumos({ pegadas: 90, jardim: 225, azul: 315 });
    expect(rev.ok).toBe(false);
    expect(rev.tipo).toBe('reverso');
    expect(rev.dica).toMatch(/já conhece/i);

    const duas = avaliarTresRumos({ pegadas: 90, jardim: 135, azul: 90 });
    expect(duas.ok).toBe(false);
    expect(duas.errado).toBe('azul');
    expect(duas.dica).toMatch(/Buraco Azul/);
  });

  it('rumos persistem ao salvar/carregar e clicar em O5 abre a ilha escondida', () => {
    let e = criarFixtureFase4('fim', { farois: ['pegadas', 'jardim', 'azul'], jardimEtapa: 'fim' });
    e = promoverParaTresRumosSePronto(e);
    expect(e.alem.etapa).toBe('tres-rumos');

    e = definirRumoNaMesa(e, 'pegadas', 90);
    e = definirRumoNaMesa(e, 'jardim', 135);
    e = definirRumoNaMesa(e, 'azul', 45);
    e = carregar(serializar(e)).estado;
    expect(e.alem.rumos).toEqual(RUMOS_CERTOS);

    const falhou = tentarQuadradoTresRumos(e, 'N5');
    expect(falhou.acertou).toBe(false);

    const res = tentarQuadradoTresRumos(e, 'O5');
    expect(res.acertou).toBe(true);
    expect(res.estado.alem.etapa).toBe('morro');
    expect(res.estado.alem.mesa).toContain('nevoa');
    expect(res.estado.caderno['ilha-escondida']).toBeTruthy();
  });

  it('todos os quadrados de mar livre do morro ficam a >= 90 m de qualquer ilha', () => {
    const ilhas = [ilhaDasPegadas(), jardimGigante(), buracoAzul(), ilhaDaNevoa()];
    for (const q of pedacoAlem.QUADRADOS_MORRO_MAR) {
      const c = centroDoQuadradoDasFolhas(q);
      for (const ilha of ilhas) {
        const distBorda = Math.hypot(c.x - ilha.x, c.z - ilha.z) - ilha.raio;
        expect(distBorda, `${q} vs ${ilha.id}`).toBeGreaterThanOrEqual(90);
      }
    }
  });
});
