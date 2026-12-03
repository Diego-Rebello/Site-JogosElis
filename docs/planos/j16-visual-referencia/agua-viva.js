// agua-viva.js — o mar de hoje com espuma na margem, brilho do sol e o céu refletido de longe.
// A profundidade vem de uma textura feita uma vez só: não recalcula 19.881 alturas a cada 10 m de voo.

import * as THREE from 'three';
import { alturaDoTerreno } from '../../../Games/ilhas-dos-dragoes/mundo.js';

const LADO = 1600;

export function texturaDoRelevo(n = 512) {
  const dados = new Uint16Array(n * n);
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      const h = alturaDoTerreno(((j + 0.5) / n - 0.5) * LADO, ((i + 0.5) / n - 0.5) * LADO);
      dados[i * n + j] = THREE.DataUtils.toHalfFloat(Math.max(-14, Math.min(6, h)));
    }
  }
  const t = new THREE.DataTexture(dados, n, n, THREE.RedFormat, THREE.HalfFloatType);
  t.minFilter = THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

export function criarAguaViva(cena, { horizonte = 0xcdebff, raso = 0x5fe0dc, fundo = 0x0f6cc0 } = {}) {
  const u = {
    uTempo: { value: 0 },
    uRelevo: { value: texturaDoRelevo() },
    uRaso: { value: new THREE.Color(raso) },
    uFundo: { value: new THREE.Color(fundo) },
    uHorizonte: { value: new THREE.Color(horizonte) },
  };
  const material = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.22, metalness: 0, side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTempo;\nvarying vec3 vMundo;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 mundo = modelMatrix * vec4(position, 1.0);
        float onda = sin(mundo.x * 0.09 + uTempo * 1.3) * 0.28 + cos(mundo.z * 0.07 - uTempo * 1.1) * 0.24;
        transformed.z += onda * smoothstep(690.0, 600.0, max(abs(position.x), abs(position.y)));
        vMundo = mundo.xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uTempo; uniform sampler2D uRelevo; uniform vec3 uRaso; uniform vec3 uFundo; uniform vec3 uHorizonte;
        varying vec3 vMundo;
        float acaso(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float manchas(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(acaso(i), acaso(i + vec2(1, 0)), f.x), mix(acaso(i + vec2(0, 1)), acaso(i + vec2(1, 1)), f.x), f.y);
        }
        vec2 marola(vec2 p, vec2 dir, float freq, float vel) { return dir * freq * cos(dot(p, dir) * freq + uTempo * vel); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float prof = max(0.0, -texture2D(uRelevo, vMundo.xz / ${LADO}.0 + 0.5).r);
        float tProf = smoothstep(0.2, 7.5, prof);
        float bolhas = manchas(vMundo.xz * 0.9 + vec2(uTempo * 0.22, -uTempo * 0.13));
        float grandes = manchas(vMundo.xz * 0.13 + uTempo * 0.03);
        diffuseColor.rgb = mix(uRaso, uFundo, tProf) * (0.94 + 0.14 * grandes);
        // a espuma encosta na areia, vai e volta, e solta duas ondinhas para dentro do mar
        float vaivem = 0.42 + 0.2 * sin(uTempo * 0.9 + grandes * 9.0);
        float beira = 1.0 - smoothstep(vaivem - 0.22, vaivem + 0.06, prof + (bolhas - 0.5) * 0.5);
        float ondinhas = smoothstep(0.72, 0.98, sin(prof * 4.2 + uTempo * 1.15 + grandes * 7.0)) * smoothstep(3.0, 0.7, prof) * smoothstep(0.35, 0.62, bolhas);
        float espuma = clamp(beira + ondinhas * 0.7, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), espuma * 0.92);
        diffuseColor.a = max(mix(0.42, 0.96, tProf), espuma * 0.9);`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        vec2 p = vMundo.xz;
        float dist = length(vViewPosition);
        vec2 g = marola(p, vec2(0.8, 0.6), 0.55, 1.5) * 0.10 + marola(p, vec2(-0.5, 0.87), 0.9, 1.9) * 0.07
          + (marola(p, vec2(0.2, -0.98), 1.9, 2.6) * 0.035 + marola(p, vec2(-0.95, -0.3), 2.9, 3.3) * 0.022) * smoothstep(160.0, 30.0, dist);
        g *= mix(1.0, 0.18, smoothstep(40.0, 320.0, dist));
        normal = normalize((viewMatrix * vec4(normalize(vec3(-g.x, 1.0, -g.y)), 0.0)).xyz) * (gl_FrontFacing ? 1.0 : 1.0);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.9, espuma);')
      .replace('#include <opaque_fragment>', `
        float raso2 = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 4.0);
        outgoingLight = mix(outgoingLight, uHorizonte, raso2 * 0.24 * (1.0 - espuma));
        #include <opaque_fragment>`);
  };
  const mar = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400, 140, 140), material);
  mar.rotation.x = -Math.PI / 2;
  mar.renderOrder = 2;
  const [a, b] = [700, 2500];
  const faixa = (x0, y0, x1, y1) => [x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y0, 0, x1, y1, 0, x0, y1, 0];
  const geoSaia = new THREE.BufferGeometry();
  geoSaia.setAttribute('position', new THREE.Float32BufferAttribute([
    ...faixa(-b, a, b, b), ...faixa(-b, -b, b, -a), ...faixa(-b, -a, -a, a), ...faixa(a, -a, b, a),
  ], 3));
  geoSaia.computeVertexNormals();
  const saia = new THREE.Mesh(geoSaia, material);
  saia.rotation.x = -Math.PI / 2;
  saia.renderOrder = 2;
  cena.add(mar, saia);
  return {
    mar,
    atualizar(t, x, z) {
      u.uTempo.value = t;
      for (const m of [mar, saia]) m.position.set(Math.round(x / 10) * 10, 0, Math.round(z / 10) * 10);
    },
  };
}
