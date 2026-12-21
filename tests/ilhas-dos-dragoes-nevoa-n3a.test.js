// N3A — Jardim Gigante: relevo, lugares secos/planos, caules >= 10 m, voo entre caules, Mesa M3/800 m e W2.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import { definirIlhasExtras, inclinacao } from '../Games/ilhas-dos-dragoes/mundo.js';
import { passoDoVoo } from '../Games/ilhas-dos-dragoes/voo.js';
import { obstaculosPerto } from '../Games/ilhas-dos-dragoes/obstaculos.js';
import { criarAlem, criarFixtureAlem } from './apoio/ilhas-alem.js';

const {
  ILHAS_PRONTAS, ilhaPronta, ilhasDoAlemProntas,
  JARDIM_GIGANTE, LUGARES_JARDIM, FLORES_DO_JARDIM,
  alturaDoJardimGigante, lugaresDaMesaPara, quadradoDoLugar,
  contaDoLugar, respostasDaConta, tentarQuadradoNaMesa, tentarContaNaMesa,
} = pedacoAlem;

beforeEach(() => {
  definirAlem(pedacoAlem);
  definirIlhasExtras(ilhasDoAlemProntas());
});
afterEach(() => {
  definirIlhasExtras([]);
  definirAlem(null);
});

describe('N3A — ilha fechada, relevo e caules', () => {
  it('ILHAS_PRONTAS inclui pegadas e jardim', () => {
    expect(ILHAS_PRONTAS).toEqual(['pegadas', 'jardim', 'azul', 'nevoa']);
    expect(ilhaPronta('jardim')).toBe(true);
    expect(ilhaPronta('azul')).toBe(true);
  });

  it('todos os lugares de missão e flores ficam no seco e quase planos', () => {
    for (const l of Object.values(LUGARES_JARDIM)) {
      const h = alturaDoJardimGigante(l.x, l.z);
      expect(h).toBeGreaterThan(2.5);
      expect(inclinacao(l.x, l.z)).toBeLessThan(0.35);
    }
    for (const f of FLORES_DO_JARDIM) {
      expect(alturaDoJardimGigante(f.x, f.z)).toBeGreaterThan(2.5);
    }
  });

  it('entre quaisquer dois caules cabem 10 m ou mais', () => {
    for (let i = 0; i < FLORES_DO_JARDIM.length; i += 1) {
      for (let j = i + 1; j < FLORES_DO_JARDIM.length; j += 1) {
        const a = FLORES_DO_JARDIM[i];
        const b = FLORES_DO_JARDIM[j];
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(10);
      }
    }
  });

  it('voo de 3.000 passos entre os caules não prende nem gera NaN', () => {
    let p = { x: JARDIM_GIGANTE.x - 50, y: 12, z: JARDIM_GIGANTE.z - 20, direcao: 90, modo: 'voo', velocidade: 14, vy: 0, inclinacao: 0, subida: 0 };
    const obst = (x, z) => obstaculosPerto(x, z);
    for (let i = 0; i < 3000; i += 1) {
      const entrada = { frente: true, tras: false, esquerda: i % 190 < 25, direita: i % 240 > 215, subir: i % 300 < 20, descer: false, rajada: false };
      p = passoDoVoo(p, entrada, 1 / 60, { alturaDoChao: Math.max(0, alturaDoJardimGigante(p.x, p.z)), idade: 'adulto', obstaculos: obst }).estadoDoVoo;
      expect(Number.isFinite(p.x)).toBe(true);
      expect(Number.isFinite(p.y)).toBe(true);
      expect(Number.isFinite(p.z)).toBe(true);
    }
  });

  it('Mesa aceita só M3 para o Jardim Gigante com a conta de 800 m', () => {
    expect(quadradoDoLugar('jardim')).toBe('M3');
    expect(lugaresDaMesaPara('duas-ilhas', ILHAS_PRONTAS).map(l => l.id)).toContain('jardim');
    const c = contaDoLugar('jardim');
    expect(c.metros).toBe(800);
    expect(respostasDaConta('jardim')).toEqual([400, 800, 1000]);

    const est = criarFixtureAlem({
      nivel: 'desafio',
      alem: criarAlem('duas-ilhas', {
        mesa: ['passagem', 'acampamento', 'pegadas'],
        farois: ['pegadas'],
        ilhas: { pegadas: { etapa: 'fim', feitos: [], dados: {} } },
      }),
    });
    expect(tentarQuadradoNaMesa(est, 'M4').acertou).toBe(false);
    const ok = tentarQuadradoNaMesa(est, 'M3');
    expect(ok.acertou).toBe(true);
    expect(ok.pedirConta).toBe(true);
    const fim = tentarContaNaMesa(est, 'jardim', 800);
    expect(fim.acertou).toBe(true);
    expect(fim.estado.alem.mesa).toContain('jardim');
    expect(fim.estado.alem.ilhas.jardim.etapa).toBe('amigo');
    expect(fim.estado.alem.daVez).toBe('jardim');
  });
});
