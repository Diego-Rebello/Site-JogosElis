import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { aplicarPose } from '../Games/ilhas-dos-dragoes/cena/dragao.js';
import {
  definirLuzDoDia, descartarDragao, estatuaDoDragao, montarDragao,
} from '../Games/ilhas-dos-dragoes/cena/dragao-pele.js';

/** Roda o onBeforeCompile de um material sobre o shader de verdade do MeshStandardMaterial. */
function compilar(material) {
  const shader = {
    uniforms: {},
    vertexShader: THREE.ShaderLib.standard.vertexShader,
    fragmentShader: THREE.ShaderLib.standard.fragmentShader,
  };
  material.onBeforeCompile(shader, null);
  return shader;
}

describe('Ilhas dos Dragões — luz própria do dragão segue o dia (revisão da B1)', () => {
  afterEach(() => definirLuzDoDia(1));

  it('a pele e a malha junta usam o mesmo uLuzDoDia, declarado uma vez', () => {
    const a = montarDragao({ especie: 'elis', idade: 1 });
    const b = montarDragao({ especie: 'brasa', idade: 0.75 });
    const shaders = [a, b].flatMap(d => [compilar(d.partes.pele.material), compilar(d.partes.meshesJuntadas[0].material)]);
    const u = shaders[0].uniforms.uLuzDoDia;
    expect(u).toBeTruthy();
    for (const s of shaders) {
      expect(s.uniforms.uLuzDoDia).toBe(u);
      expect(s.fragmentShader.match(/uniform float uLuzDoDia;/g)).toHaveLength(1);
      expect(s.fragmentShader).toMatch(/contorno \* 0\.6\) \* uLuzDoDia/);
    }
    // a Lua, a barriga acesa e as pintas não apagam à noite
    expect(shaders[0].fragmentShader).toMatch(/\+ diffuseColor\.rgb \* uBrilhoLua\n/);
    expect(shaders[2].fragmentShader).toMatch(/\+ uBarriga \* \(uBrilhoBarriga \* naBarrigaEm\)/);
    descartarDragao(a);
    descartarDragao(b);
  });

  it('definirLuzDoDia: 1 de dia, 0,2 à noite, e devolve o valor de antes', () => {
    const d = montarDragao({ especie: 'elis', idade: 0.5 });
    const u = compilar(d.partes.pele.material).uniforms.uLuzDoDia;
    expect(definirLuzDoDia(0)).toBe(1);
    expect(u.value).toBeCloseTo(0.2);
    expect(definirLuzDoDia(0.5)).toBe(0);
    expect(u.value).toBeCloseTo(0.6);
    expect(definirLuzDoDia(7)).toBe(0.5);
    expect(u.value).toBe(1);
    descartarDragao(d);
  });

  it('a estátua do Santuário tem a pele lisa: o mesmo ponto da pele tem uma normal só', () => {
    const d = montarDragao({ especie: 'elis', idade: 0.75 });
    aplicarPose(d, 'sentado', 2);
    const pele = d.partes.pele;
    const estatua = estatuaDoDragao(d);
    const g = estatua.children[0].geometry;
    // a pele entra por último na junção (é posta no fim de `escala`): são os últimos vértices
    const nPele = pele.geometry.index.count;
    const pos = g.attributes.position;
    const nrm = g.attributes.normal;
    const porPonto = new Map();
    let normaisDiferentes = 0;
    const n = new THREE.Vector3();
    for (let i = pos.count - nPele; i < pos.count; i += 1) {
      const k = `${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`;
      n.fromBufferAttribute(nrm, i);
      const antes = porPonto.get(k);
      if (!antes) porPonto.set(k, n.clone());
      else if (antes.dot(n) < 0.999) normaisDiferentes += 1;
    }
    expect(porPonto.size).toBeGreaterThan(500);
    expect(normaisDiferentes).toBe(0);
    estatua.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    descartarDragao(d);
  });
});
