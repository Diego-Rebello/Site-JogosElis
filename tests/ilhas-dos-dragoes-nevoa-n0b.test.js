// “Além da névoa”, Etapa N0B: as duas folhas do mapa.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import {
  FOLHAS, distanciaAoCentroDaFolha, folhaDe, metrosEntre,
} from '../Games/ilhas-dos-dragoes/folhas.js';
import { criarEstado } from '../Games/ilhas-dos-dragoes/jogo.js';
import { PODERES_IDS } from '../Games/ilhas-dos-dragoes/ilha-nova-base.js';
import { doMapa, noMapa } from '../Games/ilhas-dos-dragoes/mapa-tela.js';
import {
  LIMITE_DO_MUNDO, alturaDoTerreno, centroDoQuadrado, criarSorteio, definirIlhasExtras, ilhasDaFolha, quadradoDe, todasAsIlhas,
} from '../Games/ilhas-dos-dragoes/mundo.js';
import { passoDoVoo } from '../Games/ilhas-dos-dragoes/voo.js';

const ler = caminho => readFileSync(new URL(caminho, import.meta.url), 'utf8');

/** Voa com teclas sorteadas a partir de um ponto e devolve os extremos do caminho. */
function voarAEsmo({ x, z, direcao, semente, passos }) {
  const sorteio = criarSorteio(semente);
  let s = { ...criarEstado({ etapa: 'jogando', idade: 'adulto' }).posicao, x, y: 40, z, direcao, modo: 'voo', velocidade: 12 };
  let entrada = {};
  const r = { maxDist: 0, minX: Infinity, maxX: -Infinity, noLimite: 0 };
  for (let i = 0; i < passos; i += 1) {
    if (i % 25 === 0) {
      const t = sorteio();
      entrada = { frente: true, rajada: sorteio() < 0.5, esquerda: t < 0.2, direita: t > 0.8, subir: sorteio() < 0.4 };
    }
    const p = passoDoVoo(s, entrada, 1 / 20, { altura: alturaDoTerreno, idade: 'adulto', poderes: [...PODERES_IDS] });
    s = p.estadoDoVoo;
    if (p.eventos.some(e => e.tipo === 'limite' && e.motivo === 'mundo')) r.noLimite += 1;
    r.maxDist = Math.max(r.maxDist, distanciaAoCentroDaFolha(s.x, s.z));
    r.minX = Math.min(r.minX, s.x);
    r.maxX = Math.max(r.maxX, s.x);
  }
  return r;
}

describe('Ilhas dos Dragões — névoa, Etapa N0B (as duas folhas)', () => {
  afterEach(() => definirIlhasExtras([]));

  it('folhas.js é a cópia exata do da R4', () => {
    expect(ler('../Games/ilhas-dos-dragoes/folhas.js')).toBe(ler('../docs/planos/j16-nevoa-r4/folhas.js'));
    expect(ler('../docs/planos/j16-dragoes-referencia/folhas.js')).toBe(ler('../Games/ilhas-dos-dragoes/folhas.js'));
  });

  it('os 128 quadrados, de A1 a P8, vão e voltam', () => {
    const nomes = [...'ABCDEFGHIJKLMNOP'].flatMap(c => [1, 2, 3, 4, 5, 6, 7, 8].map(l => `${c}${l}`));
    expect(nomes).toHaveLength(128);
    for (const q of nomes) {
      const c = centroDoQuadrado(q);
      expect(quadradoDe(c.x, c.z)).toBe(q);
      expect(folhaDe(c.x)).toBe(q[0] <= 'H' ? 1 : 2);
    }
    expect(centroDoQuadrado('Q1')).toBeNull();
    expect(centroDoQuadrado('A9')).toBeNull();
    expect(centroDoQuadrado('')).toBeNull();
  });

  it('os lugares da folha 2 caem no quadrado certo, e os da folha 1 não mudam na beira', () => {
    expect(quadradoDe(2110, 20)).toBe('O5');
    expect(quadradoDe(1235, 20)).toBe('K5');
    expect(quadradoDe(780, 0)).toBe('H5');
    expect(quadradoDe(799.9, -900)).toBe('H1');
    expect(quadradoDe(800, 0)).toBe('I5');
    expect(quadradoDe(5000, 5000)).toBe('P8');
    expect(metrosEntre('I5', 'K5')).toBe(400);
  });

  it('2.000 passos na folha 2, com Rajada: nunca passa de 780 m do centro nem volta para x < 800', () => {
    let noLimite = 0;
    for (const [i, direcao] of [270, 90, 0, 180].entries()) {
      const r = voarAEsmo({ x: FOLHAS[2].x, z: 0, direcao, semente: 7001 + i * 977, passos: 2000 });
      expect(r.maxDist).toBeLessThanOrEqual(LIMITE_DO_MUNDO + 1e-6);
      expect(r.minX).toBeGreaterThanOrEqual(FOLHAS[2].x - LIMITE_DO_MUNDO - 1e-6);
      noLimite += r.noLimite;
    }
    expect(noLimite).toBeGreaterThan(50); // senão o teste não chegou à beira
  });

  it('o vento da folha 2 vira o dragão de volta para o centro dela, na beira oeste', () => {
    let s = { ...criarEstado({ etapa: 'jogando', idade: 'adulto' }).posicao, x: 850, y: 40, z: 0, direcao: 250, modo: 'voo', velocidade: 14 };
    for (let i = 0; i < 400; i += 1) {
      s = passoDoVoo(s, { frente: true }, 1 / 20, { altura: alturaDoTerreno, idade: 'adulto', poderes: [] }).estadoDoVoo;
    }
    expect(s.x).toBeGreaterThan(900);
  });

  it('ilhasDaFolha separa as ilhas pelo centro, sem mexer em todasAsIlhas', () => {
    const extra = (id, x) => ({ id, x, z: 0, raio: 100, altura: () => -Infinity, cor: () => 0 });
    definirIlhasExtras([extra('misteriosa', -300), extra('pegadas', 1235)]);
    expect(todasAsIlhas()).toHaveLength(8);
    expect(ilhasDaFolha(1).map(i => i.id)).toEqual(['ninho', 'floresta', 'vulcao', 'gelo', 'lagoa', 'canion', 'misteriosa']);
    expect(ilhasDaFolha(2).map(i => i.id)).toEqual(['pegadas']);
  });

  it('noMapa e doMapa: a folha 1 como sempre, e cada ponto volta ao mesmo lugar nas duas', () => {
    expect(noMapa(0, 0)).toEqual({ left: '50%', top: '50%' });
    expect(noMapa(-800, 800)).toEqual({ left: '0%', top: '100%' });
    expect(noMapa(1600, 0, 2)).toEqual({ left: '50%', top: '50%' });
    expect(doMapa(0.25, 0.75)).toEqual({ x: -400, z: 400 });
    expect(doMapa(0.25, 0.75, 2)).toEqual({ x: 1200, z: 400 });
  });
});
