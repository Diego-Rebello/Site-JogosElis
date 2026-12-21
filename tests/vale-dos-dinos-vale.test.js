import { describe, expect, it } from 'vitest';
import * as V from '../rael/vale-dos-dinos/vale.js';
import * as Ref from '../docs/planos/p21-referencia/vale.js';

describe('Vale dos Dinos — Etapa 0B: o vale (contas de conferir.mjs)', () => {
  it('tem 60 estrelas (10 por região), com ids únicos e contagem correta por jeito', () => {
    expect(V.ESTRELAS).toHaveLength(60);
    expect(new Set(V.ESTRELAS.map(e => e.id)).size).toBe(60);

    const porRegiao = {};
    const porComo = {};
    for (const e of V.ESTRELAS) {
      porRegiao[e.regiao] = (porRegiao[e.regiao] ?? 0) + 1;
      porComo[e.como] = (porComo[e.como] ?? 0) + 1;
    }

    expect(porRegiao).toEqual({
      clareira: 10,
      samambaias: 10,
      pedras: 10,
      ossos: 10,
      lago: 10,
      vulcao: 10,
    });
    expect(porComo).toEqual({
      chao: 39,
      rugido: 3,
      cabecada: 6,
      agua: 3,
      pescoco: 4,
      voo: 5,
    });
  });

  it('todas as estrelas respeitam limites do vale, inclinação, água e espaçamento', () => {
    for (const e of V.ESTRELAS) {
      const h = V.alturaDoChao(e.x, e.z);
      expect(Math.hypot(e.x, e.z), `${e.id} fora do vale`).toBeLessThanOrEqual(V.RAIO_DO_VALE - 4);
      if (e.como !== 'voo') {
        expect(V.inclinacao(e.x, e.z), `${e.id} em ladeira`).toBeLessThanOrEqual(0.55);
      }
      if (e.como === 'chao' && e.regiao !== 'lago') {
        expect(h, `${e.id} na água`).toBeGreaterThanOrEqual(0.6);
      }
      if (e.como === 'agua') {
        expect(h, `${e.id} devia estar na água funda`).toBeLessThanOrEqual(-1);
      }
      for (const o of V.ESTRELAS) {
        if (o.id > e.id) {
          expect(Math.hypot(o.x - e.x, o.z - e.z), `${e.id} colada em ${o.id}`).toBeGreaterThanOrEqual(2.9);
        }
      }
    }
  });

  it('estrelas do chão/especiais a pé e os 42 pontos das missões são alcançáveis a pé', () => {
    const itens = V.espalhar();
    const N = V.RAIO_DO_VALE;
    const chave = (i, j) => (i + N) * 1000 + (j + N);
    const bloqueios = itens.filter(i => i.r > 0);
    const livre = (x, z) => (
      Math.hypot(x, z) < N - 2
      && V.alturaDoChao(x, z) > -0.9
      && V.inclinacao(x, z) < 0.7
      && !bloqueios.some(b => Math.hypot(b.x - x, b.z - z) < b.r * b.escala + 0.9)
    );

    const visto = new Set([chave(V.LARGADA.x, V.LARGADA.z)]);
    const fila = [[V.LARGADA.x, V.LARGADA.z]];
    while (fila.length) {
      const [i, j] = fila.pop();
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = chave(i + a, j + b);
        if (visto.has(k) || !livre(i + a, j + b)) continue;
        visto.add(k);
        fila.push([i + a, j + b]);
      }
    }

    const alcanca = (x, z, r) => {
      for (let i = Math.floor(x - r); i <= x + r; i += 1) {
        for (let j = Math.floor(z - r); j <= z + r; j += 1) {
          if (Math.hypot(i - x, j - z) <= r && visto.has(chave(i, j))) return true;
        }
      }
      return false;
    };

    for (const e of V.ESTRELAS) {
      if (!['voo', 'agua'].includes(e.como)) {
        expect(alcanca(e.x, e.z, 1.6), `${e.id} (${e.regiao}) não dá para chegar a pé`).toBe(true);
      }
    }

    expect(V.PONTOS_LIVRES).toHaveLength(42);
    for (const p of V.PONTOS_LIVRES) {
      expect(alcanca(p.x, p.z, 1.5), `${p.id} não dá para chegar a pé`).toBe(true);
      expect(V.inclinacao(p.x, p.z), `${p.id} em ladeira`).toBeLessThanOrEqual(0.45);
      for (const e of V.ESTRELAS) {
        if (e.como === 'chao') {
          expect(Math.hypot(p.x - e.x, p.z - e.z), `${p.id} em cima da estrela ${e.id}`).toBeGreaterThanOrEqual(2);
        }
      }
    }
  });

  it('as 5 argolas da missão 10 ficam a pelo menos 7 m do chão', () => {
    expect(V.ARGOLAS).toHaveLength(5);
    for (const [x, y, z] of V.ARGOLAS) {
      expect(y - V.alturaDoChao(x, z), `argola em ${x},${z}`).toBeGreaterThanOrEqual(7);
    }
  });

  it('a cratera é um buraco com a lava dentro, e a borda é um anel plano', () => {
    const { x, z, borda, beirada, fundo } = V.CRATERA;
    for (let a = 0; a < Math.PI * 2; a += 0.2) {
      const em = r => V.alturaDoChao(x + Math.sin(a) * r, z + Math.cos(a) * r);
      expect(em(beirada) - V.NIVEL_DA_LAVA).toBeGreaterThan(1.8);
      expect(em(fundo)).toBeLessThan(V.NIVEL_DA_LAVA - 1.5);
      expect(Math.abs(em(borda) - em(beirada))).toBeLessThan(0.3);
      expect(em(borda + 2)).toBeLessThan(em(borda) - 1);
    }
  });

  it('mesma semente, mesmo vale (determinismo e paridade com a referência)', () => {
    const a = V.espalhar();
    const b = V.espalhar();
    expect(a).toEqual(b);

    const tipos = {};
    for (const item of a) tipos[item.tipo] = (tipos[item.tipo] ?? 0) + 1;
    expect(tipos.samambaiacu).toBeGreaterThan(0);
    expect(tipos.araucaria).toBeGreaterThan(0);
    expect(tipos.cicadea).toBeGreaterThan(0);
    expect(tipos.pedra).toBeGreaterThan(0);

    expect(a).toEqual(Ref.espalhar());
    const amostras = [
      [0, 6],
      [0, 34],
      [0, -60], // a encosta; a cratera é só do jogo
      [70, -2],
      [-68, 0],
      [-46, 66],
      [46, 66],
      [120, 90],
    ];
    for (const [x, z] of amostras) {
      const h = V.alturaDoChao(x, z);
      expect(h).toBe(Ref.alturaDoChao(x, z));
      expect(V.corDoChao(x, h, z, V.inclinacao(x, z), 0.1)).toBe(Ref.corDoChao(x, h, z, Ref.inclinacao(x, z), 0.1));
    }
  });
});
