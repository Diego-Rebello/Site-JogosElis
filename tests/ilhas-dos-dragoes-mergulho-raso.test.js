import { describe, expect, it } from 'vitest';
import { PROFUNDIDADE_MINIMA_MERGULHO, criarEstadoDoVoo, passoDoVoo } from '../Games/ilhas-dos-dragoes/voo.js';
import { criarEstado, passo } from '../Games/ilhas-dos-dragoes/jogo.js';
import { alturaDoTerreno, definirIlhasExtras, todasAsIlhas } from '../Games/ilhas-dos-dragoes/mundo.js';

const PODERES = ['faro', 'brasa', 'gelo', 'mergulho', 'canto', 'rajada', 'lua'];
// Uma praia em rampa: fundo de 6 m em z = 0, areia seca a partir de z = 60 (o dragão vai para o norte, z menor → maior).
const rampa = (_x, z) => -6 + z * 0.1;

describe('Ilhas dos Dragões — sair do mar segurando Shift (a tela piscava, 2026-12-18)', () => {
  it('no raso não começa a mergulhar; no fundo, começa', () => {
    const raso = passoDoVoo(criarEstadoDoVoo({ x: 0, y: 0.2, z: 0, modo: 'nadando' }), { descer: true }, 1 / 60, {
      alturaDoChao: -(PROFUNDIDADE_MINIMA_MERGULHO - 0.3), idade: 'adulto', poderes: PODERES,
    });
    expect(raso.estadoDoVoo.modo).toBe('nadando');
    const fundo = passoDoVoo(criarEstadoDoVoo({ x: 0, y: 0.2, z: 0, modo: 'nadando' }), { descer: true }, 1 / 60, {
      alturaDoChao: -(PROFUNDIDADE_MINIMA_MERGULHO + 0.3), idade: 'adulto', poderes: PODERES,
    });
    expect(fundo.estadoDoVoo.modo).toBe('mergulho');
  });

  it('mergulhando até a praia com Shift (e com W+Shift), não fica trocando entre nadar e mergulhar', () => {
    for (const entrada of [{ descer: true }, { descer: true, frente: true }]) {
      let s = criarEstadoDoVoo({ x: 0, y: -2, z: 5, direcao: 180, modo: 'mergulho' });
      const modos = [s.modo];
      for (let i = 0; i < 60 * 40; i += 1) {
        s = passoDoVoo(s, entrada, 1 / 60, { alturaDoChao: rampa, idade: 'adulto', poderes: PODERES }).estadoDoVoo;
        if (s.modo !== modos[modos.length - 1]) modos.push(s.modo);
      }
      // mergulho → nadando (o fundo sobe) e, com W, → chão. Nada de vai e volta.
      expect(modos.length).toBeLessThanOrEqual(3);
      if (entrada.frente) expect(modos[modos.length - 1]).toBe('chao');
    }
  });

  it('em todas as praias do mundo, nadando para a ilha com Shift, no máximo 6 trocas de modo em 30 s', () => {
    definirIlhasExtras([]);
    let piores = 0;
    for (const il of todasAsIlhas()) {
      const raio = il.raio ?? 60;
      for (let g = 0; g < 360; g += 30) {
        const a = (g * Math.PI) / 180;
        const x = il.x + Math.sin(a) * raio * 1.4;
        const z = il.z - Math.cos(a) * raio * 1.4;
        if (alturaDoTerreno(x, z) > -3) continue;
        let est = criarEstado({ etapa: 'jogando', idade: 'adulto', x, z, modo: 'nadando', direcao: (g + 180) % 360, poderes: PODERES });
        let ult = est.posicao.modo;
        let trocas = 0;
        for (let i = 0; i < 20 * 30; i += 1) {
          est = passo(est, { descer: true, frente: true }, 0.05, { temposMira: new Map() }).estado;
          if (est.posicao.modo !== ult) {
            trocas += 1;
            ult = est.posicao.modo;
          }
        }
        piores = Math.max(piores, trocas);
      }
    }
    // Antes da correção: centenas de trocas (uma por quadro) em todas as praias.
    expect(piores).toBeLessThanOrEqual(6);
  });
});
