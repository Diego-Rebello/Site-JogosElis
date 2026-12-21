import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  DINOS,
  avancarPasso,
  criarDino,
  descartarDino,
  posar,
} from '../rael/vale-dos-dinos/cena/dinos.js';

const ESPECIES = Object.keys(DINOS);
const TRIANGULOS_CHEIO = {
  rex: 11352,
  tri: 12840,
  braq: 12200,
  ptero: 9192,
};

function comDino(especie, opcoes, fn) {
  const dino = criarDino(especie, opcoes);
  try {
    fn(dino);
  } finally {
    descartarDino(dino);
  }
}

describe('Vale dos Dinos — Etapa 0C: os dinos', () => {
  it('cada dino é uma única SkinnedMesh (cheio, leve e bebê)', () => {
    for (const especie of ESPECIES) {
      for (const opcoes of [{ detalhe: 'cheio' }, { detalhe: 'leve' }, { bebe: true }]) {
        comDino(especie, opcoes, (dino) => {
          const malhas = [];
          dino.raiz.traverse((obj) => {
            if (obj.isMesh) malhas.push(obj);
          });
          expect(malhas).toHaveLength(1);
          expect(malhas[0]).toBe(dino.malha);
          expect(dino.malha.isSkinnedMesh).toBe(true);
        });
      }
    }
  });

  it('pesos de skin de cada vértice somam 1 e índices apontam para ossos válidos', () => {
    for (const especie of ESPECIES) {
      for (const detalhe of ['cheio', 'leve']) {
        comDino(especie, { detalhe }, (dino) => {
          const geo = dino.malha.geometry;
          const weights = geo.attributes.skinWeight;
          const indices = geo.attributes.skinIndex;
          const totalOssos = dino.malha.skeleton.bones.length;

          for (let i = 0; i < weights.count; i += 1) {
            const w0 = weights.getX(i);
            const w1 = weights.getY(i);
            const w2 = weights.getZ(i);
            const w3 = weights.getW(i);
            const soma = w0 + w1 + w2 + w3;
            expect(Number.isFinite(soma)).toBe(true);
            expect(w0).toBeGreaterThanOrEqual(0);
            expect(w1).toBeGreaterThanOrEqual(0);
            expect(w2).toBeGreaterThanOrEqual(0);
            expect(w3).toBeGreaterThanOrEqual(0);
            expect(Math.abs(soma - 1)).toBeLessThan(1e-4);

            for (const idx of [indices.getX(i), indices.getY(i), indices.getZ(i), indices.getW(i)]) {
              expect(idx).toBeGreaterThanOrEqual(0);
              expect(idx).toBeLessThan(totalOssos);
            }
          }
        });
      }
    }
  });

  it('pés ficam em y = 0 (± 5 cm) na pose parada', () => {
    const v = new THREE.Vector3();
    for (const especie of ESPECIES) {
      for (const opcoes of [{ detalhe: 'cheio' }, { detalhe: 'leve' }, { bebe: true }]) {
        comDino(especie, opcoes, (dino) => {
          posar(dino, { modo: 'parado', t: 0 });
          dino.raiz.updateMatrixWorld(true);
          const pos = dino.malha.geometry.attributes.position;
          let minY = Infinity;
          for (let i = 0; i < pos.count; i += 1) {
            v.fromBufferAttribute(pos, i);
            dino.malha.applyBoneTransform(i, v);
            v.applyMatrix4(dino.malha.matrixWorld);
            if (v.y < minY) minY = v.y;
          }
          expect(Math.abs(minY), `${especie} ${JSON.stringify(opcoes)} minY=${minY.toFixed(4)}`).toBeLessThanOrEqual(0.05);
        });
      }
    }
  });

  it('detalhe cheio mantém a referência e detalhe leve/bebê fica com até 5 mil triângulos', () => {
    for (const especie of ESPECIES) {
      comDino(especie, { detalhe: 'cheio' }, (dino) => {
        expect(dino.detalhe).toBe('cheio');
        expect(dino.triangulos).toBe(TRIANGULOS_CHEIO[especie]);
      });
      comDino(especie, { detalhe: 'leve' }, (dino) => {
        expect(dino.detalhe).toBe('leve');
        expect(dino.triangulos).toBeGreaterThan(1000);
        expect(dino.triangulos).toBeLessThanOrEqual(5000);
      });
      comDino(especie, { bebe: true }, (dino) => {
        expect(dino.detalhe).toBe('leve');
        expect(dino.triangulos).toBeLessThanOrEqual(5000);
      });
    }
  });

  it('descartarDino libera a textura de ossos (trocar de dino não acumula memória)', () => {
    const dino = criarDino('rex');
    dino.malha.skeleton.computeBoneTexture();
    let liberou = false;
    dino.malha.skeleton.boneTexture.addEventListener('dispose', () => { liberou = true; });
    descartarDino(dino);
    expect(liberou).toBe(true);
  });

  it('fase da passada vem da distância e gira as pernas em oposição', () => {
    for (const especie of ESPECIES) {
      expect(avancarPasso(0, especie, 0)).toBe(0);
      const adulto4 = avancarPasso(0, especie, 4);
      const adulto8 = avancarPasso(0, especie, 8);
      const bebe4 = avancarPasso(0, especie, 4, { bebe: true });

      expect(adulto4).toBeGreaterThan(0);
      expect(adulto8).toBeCloseTo(adulto4 * 2, 6);
      expect(bebe4).toBeGreaterThan(adulto4);

      comDino(especie, { detalhe: 'leve' }, (dino) => {
        posar(dino, { modo: 'andar', passo: Math.PI / 2, forca: 1 });
        expect(dino.ossos.pernaE.rotation.x).toBeGreaterThan(0.5);
        expect(dino.ossos.pernaD.rotation.x).toBeCloseTo(-dino.ossos.pernaE.rotation.x, 6);
      });
    }
  });
});
