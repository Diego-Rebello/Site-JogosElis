// ceu-e-copas.js — acertos em cima do que já existe: céu da mesma cor da névoa, nuvens e copas macias, vento.

import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { COR } from '../../../Games/ilhas-dos-dragoes/cena/pecas.js';

/**
 * O domo escrevia a cor linear direto na tela, sem o tom e o sRGB que a névoa recebe: o mesmo
 * 0xcdebff saía azul no céu e quase branco no mar, e aparecia uma faixa dura no horizonte.
 */
export function melhorarCeu(ceu) {
  const m = ceu.domo.material;
  m.uniforms.topo.value.set(0x1f7fee);
  m.uniforms.horizonte.value.set(0xc6e9ff);
  m.uniforms.uSol = { value: ceu.dirSol.clone() };
  m.uniforms.uCorSol = { value: new THREE.Color(0xfff0cf) };
  m.fragmentShader = `uniform vec3 topo; uniform vec3 horizonte; uniform vec3 baixo; uniform vec3 uSol; uniform vec3 uCorSol; varying vec3 vDir;
    void main() {
      vec3 d = normalize(vDir);
      vec3 c = d.y > 0.0 ? mix(horizonte, topo, pow(smoothstep(0.0, 0.58, d.y), 0.62)) : mix(horizonte, baixo, smoothstep(0.0, -0.2, d.y));
      float s = max(0.0, dot(d, uSol));
      c += uCorSol * (pow(s, 700.0) * 0.9 + pow(s, 24.0) * 0.16 + pow(s, 5.0) * 0.07);
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  m.toneMapped = true;
  m.needsUpdate = true;
}

export function melhorarNuvens(cena) {
  cena.traverse((o) => {
    if (!o.isInstancedMesh || o.material.emissiveIntensity !== 0.12 || o.material.roughness !== 1) return;
    let g = o.geometry.clone();
    g.deleteAttribute('normal');
    g = mergeVertices(g, 0.01);
    g.computeVertexNormals();
    o.geometry = g;
    if (!o.material.flatShading) return;
    o.material.flatShading = false;
    o.material.emissive.set(0xdcecff);
    o.material.emissiveIntensity = 0.34;
    o.material.needsUpdate = true;
  });
}

const FOLHAS = new Set([COR.copa1, COR.copa2, COR.copa3, COR.copaFloresta, COR.copaFloresta2, COR.pinho, COR.palmeira]);

/** Copa com luz de bola (não de faceta), mais escura embaixo, balançando com o vento. Nenhum triângulo a mais. */
export function melhorarCopas(instancias) {
  const uTempo = { value: 0 };
  const prontas = new Set();
  for (const inst of instancias) {
    const m = inst.material;
    if (!FOLHAS.has(m.color.getHex())) continue;
    const g = inst.geometry;
    if (!prontas.has(g)) {
      prontas.add(g);
      g.computeBoundingBox();
      const meio = g.boundingBox.getCenter(new THREE.Vector3());
      meio.y = THREE.MathUtils.lerp(g.boundingBox.min.y, g.boundingBox.max.y, 0.3);
      const [pos, nrm] = [g.attributes.position, g.attributes.normal];
      const [v, n] = [new THREE.Vector3(), new THREE.Vector3()];
      for (let i = 0; i < pos.count; i += 1) {
        v.fromBufferAttribute(pos, i).sub(meio).normalize();
        n.fromBufferAttribute(nrm, i).multiplyScalar(0.45).addScaledVector(v, 0.75).normalize();
        nrm.setXYZ(i, n.x, n.y, n.z);
      }
      nrm.needsUpdate = true;
    }
    if (prontas.has(m)) continue;
    prontas.add(m);
    m.flatShading = false;
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uTempo = uTempo;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTempo;\nvarying float vCima;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vCima = normal.y * 0.5 + 0.5;
          #ifdef USE_INSTANCING
            vec3 pe = instanceMatrix[3].xyz;
            float forca = 0.035 * max(0.0, position.y - 1.0);
            transformed.x += forca * (sin(uTempo * 1.5 + pe.x * 0.11 + pe.z * 0.07) + 0.4 * sin(uTempo * 3.7 + pe.z + position.x));
            transformed.z += forca * 0.6 * sin(uTempo * 1.2 + pe.z * 0.13);
          #endif`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vCima;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(vec3(0.62, 0.72, 0.78), vec3(1.2, 1.16, 0.94), smoothstep(0.05, 0.95, vCima));');
    };
    m.needsUpdate = true;
  }
  return { atualizar(t) { uTempo.value = t; } };
}
