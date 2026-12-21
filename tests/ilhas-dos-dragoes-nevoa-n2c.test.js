// N2C — os 9 bichos do vale: 2.000 passos seguros, roubo da régua, estátua > 40 m.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import { alturaDoTerreno, definirIlhasExtras, inclinacao } from '../Games/ilhas-dos-dragoes/mundo.js';
import { criarAlem, criarFixtureAlem } from './apoio/ilhas-alem.js';

const {
  criarBichosPegadas, atualizarBichosPegadas, modeloPescocudo,
  LUGARES_PEGADAS, ilhaDasPegadas,
} = pedacoAlem;

beforeEach(() => {
  definirAlem(pedacoAlem);
  definirIlhasExtras([ilhaDasPegadas()]);
});
afterEach(() => {
  definirIlhasExtras([]);
  definirAlem(null);
});

describe('N2C — os bichos do vale', () => {
  it('2.000 passos: ninguém atravessa chão, rio fundo, paredão nem outro bicho', () => {
    const bichos = criarBichosPegadas();
    expect(bichos).toHaveLength(9);
    let estado = criarFixtureAlem({ alem: criarAlem('pegadas'), posicao: { x: 1235, y: 8, z: 20, modo: 'chao' } });
    definirIlhasExtras([ilhaDasPegadas()]);
    for (let i = 0; i < 2000; i += 1) {
      estado = atualizarBichosPegadas(bichos, estado, 0.05).estado;
    }
    const terrestres = bichos.filter(b => b.tipo !== 'pterossauro');
    for (const b of terrestres) {
      expect(alturaDoTerreno(b.x, b.z), b.id).toBeGreaterThan(-1.0);
      expect(inclinacao(b.x, b.z), b.id).toBeLessThanOrEqual(0.56);
    }
    for (let i = 0; i < terrestres.length; i += 1) {
      for (let j = i + 1; j < terrestres.length; j += 1) {
        const a = terrestres[i];
        const b = terrestres[j];
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(a.raio + b.raio - 0.1);
      }
    }
  });

  it('caçador rouba a régua quando ela chega perto e devolve sozinho em 5 s', () => {
    const bichos = criarBichosPegadas();
    const cac = bichos.find(b => b.tipo === 'cacador');
    const estado = criarFixtureAlem({
      alem: criarAlem('pegadas', { ilhas: { pegadas: { etapa: 'trilhas', feitos: [], dados: {} } } }),
      posicao: { x: LUGARES_PEGADAS.trilhaFina.donoX + 2, y: 7, z: LUGARES_PEGADAS.trilhaFina.donoZ, modo: 'chao' },
    });
    const r1 = atualizarBichosPegadas(bichos, estado, 0.1);
    expect(cac.temRegua).toBe(true);
    expect(r1.eventos.some(e => e.tipo === 'falaIlha' && e.texto === 'Ei! A régua!')).toBe(true);
    for (let i = 0; i < 60; i += 1) {
      atualizarBichosPegadas(bichos, estado, 0.1);
    }
    expect(cac.temRegua).toBe(false);
  });

  it('troca para estátua acima de 40 m mantém posição e tamanho', () => {
    const m = modeloPescocudo();
    m.raiz.position.set(1330, 6.6, 42);
    const antesPos = m.raiz.position.clone();
    const antesEsc = m.raiz.scale.clone();
    m.definirLonge(true);
    expect(m.vivo.visible).toBe(false);
    expect(m.estatua.visible).toBe(true);
    expect(m.raiz.position.equals(antesPos)).toBe(true);
    expect(m.raiz.scale.equals(antesEsc)).toBe(true);
  });
});
