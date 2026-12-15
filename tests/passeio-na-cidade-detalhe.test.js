import { describe, expect, it } from 'vitest';
import {
  LIMIAR_DO_DETALHE,
  atualizarNiveisDeDetalhe,
  distanciaAoRetangulo,
  retanguloQueCobre,
} from '../rael/passeio-na-cidade/cena/detalhe.js';

// P20, Etapa C5: a versão simples das quadras longe da câmera.
const nivel = ret => {
  const visiveis = new Map();
  return {
    cheio: { visible: true },
    simples: { visible: false },
    ret,
    lote: { setVisibleAt: (id, v) => visiveis.set(id, v) },
    instancia: 7,
    visiveis,
  };
};

describe('Versão simples das quadras longe (P20, C5)', () => {
  it('mede a distância no chão até a beira do retângulo (zero dentro)', () => {
    const r = { x0: 0, x1: 10, z0: 0, z1: 10 };
    expect(distanciaAoRetangulo(5, 5, r)).toBe(0);
    expect(distanciaAoRetangulo(-3, 5, r)).toBe(3);
    expect(distanciaAoRetangulo(13, 14, r)).toBe(5);
  });

  it('cobre construções, pisos e árvores de uma área fora da grade', () => {
    expect(retanguloQueCobre([{ x0: 0, x1: 2, z0: 0, z1: 1 }, { x: -4, z: 9 }])).toEqual({ x0: -4, x1: 2, z0: 0, z1: 9 });
  });

  it('troca para a simples só depois do limiar, e volta ao chegar perto', () => {
    const perto = nivel({ x0: 0, x1: 40, z0: 0, z1: 40 });
    const longe = nivel({ x0: 200, x1: 240, z0: 0, z1: 40 });
    expect(atualizarNiveisDeDetalhe([perto, longe], { x: 20, z: 20 })).toBe(1);
    expect(perto.cheio.visible).toBe(true);
    expect(perto.simples.visible).toBe(false);
    expect(longe.cheio.visible).toBe(false);
    expect(longe.simples.visible).toBe(true);
    expect(longe.visiveis.get(7)).toBe(true);
    // A névoa da câmera de trás começa aos 55 m: a troca acontece antes de a quadra sumir nela.
    expect(LIMIAR_DO_DETALHE).toBeLessThan(55);
    atualizarNiveisDeDetalhe([perto, longe], { x: 200 - LIMIAR_DO_DETALHE + 1, z: 20 });
    expect(longe.cheio.visible).toBe(true);
    expect(longe.visiveis.get(7)).toBe(false);
  });

  it('não mexe no lote de novo se nada mudou (sem trabalho a cada quadro)', () => {
    const n = nivel({ x0: 200, x1: 240, z0: 0, z1: 40 });
    let chamadas = 0;
    n.lote = { setVisibleAt: () => { chamadas += 1; } };
    atualizarNiveisDeDetalhe([n], { x: 0, z: 0 });
    atualizarNiveisDeDetalhe([n], { x: 1, z: 0 });
    expect(chamadas).toBe(1);
  });
});
