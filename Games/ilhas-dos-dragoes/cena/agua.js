import * as THREE from 'three';
import { alturaDoTerreno } from '../mundo.js';
import { CEU } from './ceu.js';
import { QUALIDADES } from './renderizador.js';

/**
 * Cria o mar em um plano de 1400×1400 m (140×140 segmentos) que segue o foco em passos de 10 m,
 * com o mesmo shader de profundidade e ondas da referência, mais uma saia de mar profundo ao redor.
 */
export function criarAgua(cena, { hora = 'dia', qualidade = 'normal' } = {}) {
  const faixa = CEU[hora] ? hora : 'dia';
  const q = QUALIDADES[qualidade] ?? QUALIDADES.normal;

  const tempoAgua = { value: 0 };
  const uOrigem = { value: new THREE.Vector2(0, 0) };
  const uOndas = { value: q.ondas ? 1 : 0 };

  const RASO_DIA = new THREE.Color(0x5fd3df);
  const FUNDO_DIA = new THREE.Color(0x1f74b8);
  const RASO_NOITE = new THREE.Color(0x2a6aa0);
  const FUNDO_NOITE = new THREE.Color(0x0f2f5c);

  const raso = new THREE.Color(faixa === 'noite' ? 0x2a6aa0 : 0x5fd3df);
  const fundo = new THREE.Color(faixa === 'noite' ? 0x0f2f5c : 0x1f74b8);

  const materialAgua = new THREE.MeshStandardMaterial({
    color: CEU[faixa].agua,
    transparent: true,
    opacity: 1,
    roughness: 0.38,
    metalness: 0,
    flatShading: true,
    side: THREE.DoubleSide,
  });

  materialAgua.onBeforeCompile = (shader) => {
    shader.uniforms.uTempo = tempoAgua;
    shader.uniforms.uOrigem = uOrigem;
    shader.uniforms.uOndas = uOndas;
    shader.uniforms.uRaso = { value: raso };
    shader.uniforms.uFundo = { value: fundo };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float uTempo;\nuniform vec2 uOrigem;\nuniform float uOndas;\nattribute float aProf;\nvarying float vProf;',
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vProf = aProf;
        float wx = position.x + uOrigem.x;
        float wy = position.y - uOrigem.y;
        transformed.z += uOndas * (sin(wx * 0.09 + uTempo * 1.3) * 0.28 + cos(wy * 0.07 + uTempo * 1.1) * 0.24);`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uRaso;\nuniform vec3 uFundo;\nvarying float vProf;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float tProf = smoothstep(0.3, 7.5, vProf);
        diffuseColor.rgb = mix(uRaso, uFundo, tProf);
        diffuseColor.a = mix(0.45, 0.97, tProf);`,
      );
  };

  const geoMar = new THREE.PlaneGeometry(1400, 1400, 140, 140);
  const posAttr = geoMar.attributes.position;
  const prof = new Float32Array(posAttr.count);
  geoMar.setAttribute('aProf', new THREE.BufferAttribute(prof, 1));

  const mar = new THREE.Mesh(geoMar, materialAgua);
  mar.rotation.x = -Math.PI / 2;
  mar.renderOrder = 2;
  cena.add(mar);

  // Saia plana de mar profundo de 700 m até 2500 m (1 draw call) para o horizonte nunca mostrar corte
  const matSaia = new THREE.MeshStandardMaterial({
    color: fundo.clone(),
    roughness: 0.38,
    metalness: 0,
    transparent: true,
    opacity: 0.97,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  const sA = 700;
  const sB = 2500;
  const saiaPos = new Float32Array([
    // Norte (-z)
    -sB, 0, -sB, -sB, 0, -sA, sB, 0, -sA,
    -sB, 0, -sB, sB, 0, -sA, sB, 0, -sB,
    // Sul (+z)
    -sB, 0, sA, -sB, 0, sB, sB, 0, sB,
    -sB, 0, sA, sB, 0, sB, sB, 0, sA,
    // Oeste (-x)
    -sB, 0, -sA, -sB, 0, sA, -sA, 0, sA,
    -sB, 0, -sA, -sA, 0, sA, -sA, 0, -sA,
    // Leste (+x)
    sA, 0, -sA, sA, 0, sA, sB, 0, sA,
    sA, 0, -sA, sB, 0, sA, sB, 0, -sA,
  ]);
  const geoSaia = new THREE.BufferGeometry();
  geoSaia.setAttribute('position', new THREE.BufferAttribute(saiaPos, 3));
  geoSaia.computeVertexNormals();
  const saia = new THREE.Mesh(geoSaia, matSaia);
  saia.renderOrder = 2;
  cena.add(saia);

  let ultimoOx = Infinity;
  let ultimoOz = Infinity;

  function recalcularProfundidade(ox, oz) {
    for (let i = 0; i < posAttr.count; i += 1) {
      const wx = ox + posAttr.getX(i);
      const wz = oz - posAttr.getY(i);
      prof[i] = Math.max(0, -alturaDoTerreno(wx, wz));
    }
    geoMar.attributes.aProf.needsUpdate = true;
  }

  function atualizar(t, focoX = 0, focoZ = 0) {
    tempoAgua.value = t;
    const ox = Math.round(focoX / 10) * 10;
    const oz = Math.round(focoZ / 10) * 10;
    if (ox !== ultimoOx || oz !== ultimoOz) {
      ultimoOx = ox;
      ultimoOz = oz;
      mar.position.set(ox, 0, oz);
      saia.position.set(ox, 0, oz);
      uOrigem.value.set(ox, oz);
      recalcularProfundidade(ox, oz);
    }
  }

  function atualizarNoite(fatorNoite) {
    const f = Math.min(1, Math.max(0, fatorNoite));
    raso.copy(RASO_DIA).lerp(RASO_NOITE, f);
    fundo.copy(FUNDO_DIA).lerp(FUNDO_NOITE, f);
    matSaia.color.copy(fundo);
    materialAgua.color.setHex(0x3bb3d3).lerp(new THREE.Color(0x1d4f84), f);
  }

  function aplicarQualidade(modo) {
    const qNovo = QUALIDADES[modo] ?? QUALIDADES.normal;
    uOndas.value = qNovo.ondas ? 1 : 0;
  }

  atualizar(0, 0, 0);

  return {
    mar,
    saia,
    atualizar,
    atualizarNoite,
    aplicarQualidade,
  };
}
