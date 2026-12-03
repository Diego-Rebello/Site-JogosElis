import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ILHAS, alturaDoTerreno } from '../Games/ilhas-dos-dragoes/mundo.js';
import { criarAgua, criarRelevoDoMar } from '../Games/ilhas-dos-dragoes/cena/agua.js';

const ler = (textura, x, z) => {
  const { data, width } = textura.image;
  const ponto = v => Math.min(width - 1, Math.max(0, Math.floor((v / 1600 + 0.5) * width)));
  const centro = p => ((p + 0.5) / width - 0.5) * 1600;
  const [j, i] = [ponto(x), ponto(z)];
  return { lida: THREE.DataUtils.fromHalfFloat(data[i * width + j]), x: centro(j), z: centro(i) };
};

describe('Ilhas dos Dragões — mapa da profundidade do mar (PLANO-J16-VISUAL, Etapa A3)', () => {
  it('guarda a altura do chão em todo o arquipélago; onde nem calcula, o mar é fundo', () => {
    const relevo = criarRelevoDoMar();
    expect(relevo.avancar(() => true)).toBe(false);
    for (let x = -795; x < 800; x += 23) {
      for (let z = -795; z < 800; z += 23) {
        const p = ler(relevo.textura, x, z);
        const real = Math.max(-14, Math.min(6, alturaDoTerreno(p.x, p.z)));
        // abaixo de 7,5 m de fundura a cor já é a mesma: ali a conta pode ser pulada
        if (real > -8) expect(Math.abs(p.lida - real), `${x},${z}`).toBeLessThan(0.02);
        else expect(p.lida).toBeLessThan(-7.9);
      }
    }
  });

  it('começa pelos blocos perto do foco e termina o resto aos poucos', () => {
    const lagoa = ILHAS.find(i => i.id === 'lagoa');
    const relevo = criarRelevoDoMar({ x: lagoa.x, z: lagoa.z });
    const total = relevo.faltam;
    relevo.avancar(b => b.dist < 200);
    expect(relevo.faltam).toBeGreaterThan(0);
    expect(relevo.faltam).toBeLessThan(total);
    const p = ler(relevo.textura, lagoa.x + 60, lagoa.z);
    expect(p.lida).toBeCloseTo(Math.max(-14, Math.min(6, alturaDoTerreno(p.x, p.z))), 1);
    let voltas = 0;
    while (relevo.faltam && voltas < 500) {
      let um = true;
      relevo.avancar(() => { const pode = um; um = false; return pode; });
      voltas += 1;
    }
    expect(relevo.faltam).toBe(0);
    expect(voltas).toBeGreaterThan(5);
  });

  it('segue o foco em passos de 10 m, com o mar e a saia juntos', () => {
    const agua = criarAgua(new THREE.Scene(), { foco: { x: 0, z: 250 } });
    agua.atualizar(1, 123, -47);
    expect(agua.mar.position.toArray()).toEqual([120, 0, -50]);
    expect(agua.saia.position.toArray()).toEqual([120, 0, -50]);
  });
});
