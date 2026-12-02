import { describe, expect, it } from 'vitest';
import { alturaDoTerreno } from '../Games/ilhas-dos-dragoes/mundo.js';
import {
  BICHOS_DADOS, bichoAtivoNaHora, posicaoDoBicho,
} from '../Games/ilhas-dos-dragoes/bichos.js';

describe('Ilhas dos Dragões — bichos.js (Etapa B2, seção 4.B2)', () => {
  it('define os 18 bichos do Apêndice B.3', () => {
    expect(BICHOS_DADOS).toHaveLength(18);
    expect(new Set(BICHOS_DADOS.map(b => b.id)).size).toBe(18);
  });

  it('bichos de terra nunca entram na água e bichos de água nunca saem dela em 1.000 instantes', () => {
    const terrestres = BICHOS_DADOS.filter(b => b.jeito === 'andar');
    const aquaticos = BICHOS_DADOS.filter(b => b.jeito === 'nadar');
    expect(terrestres.length).toBeGreaterThan(5);
    expect(aquaticos.length).toBe(2);

    for (let t = 0; t < 1000; t += 1) {
      for (const b of terrestres) {
        const p = posicaoDoBicho(b, t * 0.7);
        expect(alturaDoTerreno(p.x, p.z), `${b.id} t=${t}`).toBeGreaterThan(0);
      }
      for (const b of aquaticos) {
        const p = posicaoDoBicho(b, t * 0.7);
        expect(alturaDoTerreno(p.x, p.z), `${b.id} t=${t}`).toBeLessThan(0);
        expect(p.y).toBeLessThan(0.5);
      }
    }
  });

  it('respeita os horários dia (6h–18h), noite (19h–5h) e sempre', () => {
    const beija = BICHOS_DADOS.find(b => b.id === 'beija-flor');
    const vagalume = BICHOS_DADOS.find(b => b.id === 'vaga-lume');
    const pinguim = BICHOS_DADOS.find(b => b.id === 'pinguim');

    expect(bichoAtivoNaHora(beija, 10)).toBe(true);
    expect(bichoAtivoNaHora(beija, 21)).toBe(false);
    expect(bichoAtivoNaHora(vagalume, 22)).toBe(true);
    expect(bichoAtivoNaHora(vagalume, 12)).toBe(false);
    expect(bichoAtivoNaHora(pinguim, 3)).toBe(true);
    expect(bichoAtivoNaHora(pinguim, 14)).toBe(true);
  });

  it('é 100% determinístico para o mesmo tempo', () => {
    for (const b of BICHOS_DADOS) {
      expect(posicaoDoBicho(b, 42.5)).toEqual(posicaoDoBicho(b, 42.5));
    }
  });

  it('não foge do dragão e vira para olhar quando ele chega a <= 6 m', () => {
    const raposa = BICHOS_DADOS.find(b => b.id === 'raposa-do-artico');
    const semDragao = posicaoDoBicho(raposa, 10);
    const perto = posicaoDoBicho(raposa, 10, { posDragao: { x: semDragao.x + 3, z: semDragao.z } });
    expect(perto.x).toBe(semDragao.x);
    expect(perto.z).toBe(semDragao.z);
    expect(perto.olhandoJogador).toBe(true);
    expect(perto.direcao).toBeCloseTo(Math.PI / 2, 3);
  });
});
