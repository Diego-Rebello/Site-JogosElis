import { describe, expect, it } from 'vitest';
import {
  LIMIAR_DO_DETALHE,
  atualizarNiveisDeDetalhe,
  corNaVersaoSimples,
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

describe('Cores da versão simples (P20, E6)', () => {
  it('guarda-sol e barraca guardam o número da listra: a caixa simples não fica preta', () => {
    expect(corNaVersaoSimples({ tipo: 'guardaSol', cor: 0 })).toBe(0xe8333a);
    expect(corNaVersaoSimples({ tipo: 'guardaSol', cor: 1 })).toBe(0x2f80ed);
    expect(corNaVersaoSimples({ tipo: 'guardaSol', cor: 2 })).toBe(0xffcc1f);
    expect(corNaVersaoSimples({ tipo: 'barraca', cor: 3 })).toBe(0x2fbf5a);
    expect(corNaVersaoSimples({ tipo: 'barraca' })).toBe(0xe8333a);
    expect(corNaVersaoSimples({ tipo: 'predio', cor: 0x123456 })).toBe(0x123456);
  });

  it('nenhuma construção da cidade grande sai preta (ou quase) na versão simples', async () => {
    const { obterMapaGrande } = await import('../rael/passeio-na-cidade/bairros.js');
    const mapa = obterMapaGrande();
    const todas = [
      ...(mapa.quadras || []).flatMap(q => q.construcoes || []),
      ...(mapa.extras || []).flatMap(e => e.construcoes || []),
    ];
    expect(todas.length).toBeGreaterThan(50);
    const escuras = todas.filter(c => {
      if (c.tipo === 'helipontoNoChao' || c.tipo === 'pista') return false;
      const cor = corNaVersaoSimples(c);
      const r = (cor >> 16) & 255; const g = (cor >> 8) & 255; const b = cor & 255;
      return r + g + b < 60;
    }).map(c => `${c.tipo} ${c.x},${c.z}`);
    expect(escuras).toEqual([]);
  });
});
