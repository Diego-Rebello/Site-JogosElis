import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  ESPECIES, aplicarPose, criarDragao, juntarDragao,
} from '../Games/ilhas-dos-dragoes/cena/dragao.js';

function contarMalhasETriangulos(raiz) {
  let malhas = 0;
  let triangulos = 0;
  raiz.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    malhas += 1;
    const g = o.geometry;
    triangulos += g.index ? g.index.count / 3 : g.attributes.position.count / 3;
  });
  return { malhas, triangulos };
}

function estaLigadoARaiz(no, raiz) {
  let atual = no;
  while (atual) {
    if (atual === raiz) return true;
    atual = atual.parent;
  }
  return false;
}

describe('Ilhas dos Dragões — dragao.js (Etapa A3, seção 2.4 item 1)', () => {
  it('juntarDragao mantém <= 30 malhas e <= 20 mil triângulos nas 8 espécies e 3 idades', () => {
    const especies = Object.keys(ESPECIES);
    expect(especies).toHaveLength(8);
    const idades = [0, 0.5, 1];

    for (const especie of especies) {
      for (const idade of idades) {
        const d = juntarDragao(criarDragao({ especie, idade }));
        const { malhas, triangulos } = contarMalhasETriangulos(d.raiz);
        expect(malhas, `${especie} idade=${idade}`).toBeLessThanOrEqual(30);
        expect(triangulos, `${especie} idade=${idade}`).toBeLessThanOrEqual(20000);
        expect(estaLigadoARaiz(d.partes.cabeca, d.raiz), `${especie} cabeca`).toBe(true);
        expect(estaLigadoARaiz(d.partes.boca, d.raiz), `${especie} boca`).toBe(true);
        for (const o of d.partes.olhos) expect(estaLigadoARaiz(o, d.raiz)).toBe(true);
        for (const c of d.partes.elosDaCauda) expect(estaLigadoARaiz(c, d.raiz)).toBe(true);
        for (const a of d.partes.asas) {
          expect(estaLigadoARaiz(a.ombro, d.raiz)).toBe(true);
          expect(estaLigadoARaiz(a.antebraco, d.raiz)).toBe(true);
        }
      }
    }
  });

  it('juntarDragao preserva o tamanho da caixa envolvente na pose voando (t = 0,97)', () => {
    const bruto = criarDragao({ especie: 'elis', idade: 0.5 });
    const juntado = juntarDragao(criarDragao({ especie: 'elis', idade: 0.5 }));
    aplicarPose(bruto, 'voando', 0.97, { inclinacao: -0.12 });
    aplicarPose(juntado, 'voando', 0.97, { inclinacao: -0.12 });
    bruto.raiz.updateMatrixWorld(true);
    juntado.raiz.updateMatrixWorld(true);

    const caixaDosVertices = (raiz) => {
      const box = new THREE.Box3();
      const v = new THREE.Vector3();
      raiz.traverse((o) => {
        if (!o.isMesh || !o.geometry?.attributes?.position) return;
        const p = o.geometry.attributes.position;
        for (let i = 0; i < p.count; i += 1) {
          v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
          box.expandByPoint(v);
        }
      });
      return box;
    };

    const tamB = caixaDosVertices(bruto.raiz).getSize(new THREE.Vector3());
    const tamJ = caixaDosVertices(juntado.raiz).getSize(new THREE.Vector3());
    expect(Math.abs(tamB.x - tamJ.x)).toBeLessThan(0.05);
    expect(Math.abs(tamB.y - tamJ.y)).toBeLessThan(0.05);
    expect(Math.abs(tamB.z - tamJ.z)).toBeLessThan(0.05);
  });

  it('aplicarPose roda nas 8 poses sem erro após juntarDragao', () => {
    const d = juntarDragao(criarDragao({ especie: 'elis', idade: 0.5 }));
    const poses = ['parado', 'voando', 'planando', 'andando', 'sentado', 'soprando', 'carregando', 'feliz'];
    for (const pose of poses) {
      expect(() => aplicarPose(d, pose, 0.97, { inclinacao: -0.12, subida: 0.1 })).not.toThrow();
    }
  });
});
