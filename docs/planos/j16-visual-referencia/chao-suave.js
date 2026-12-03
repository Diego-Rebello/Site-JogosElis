// chao-suave.js — o mesmo relevo, com a cor e a luz por ponto em vez de por triângulo.
// A grama e a areia ficam macias, sem zigue-zague; a rocha inclinada continua facetada.

import * as THREE from 'three';
import { alturaDoTerreno, corDoChao, ruido } from '../../../Games/ilhas-dos-dragoes/mundo.js';
import { ALTURA_SAIA, TAM_PEDACO, gradeDoPedaco, hexParaLinear } from '../../../Games/ilhas-dos-dragoes/cena/terreno-dados.js';

const FUNDO = hexParaLinear(0x2c77a8);

/** Posições, normais, cores e índices de um pedaço de 100 m, com saia; null no mar fundo. */
export function dadosDoPedacoSuave(x0, z0, passo = 4) {
  const offs = gradeDoPedaco(passo);
  const m = offs.length;
  const pos = [];
  const nrm = [];
  const cor = [];
  const idx = [];
  let max = -Infinity;
  const D = 2;
  for (let i = 0; i < m; i += 1) {
    for (let j = 0; j < m; j += 1) {
      const [x, z] = [x0 + offs[j], z0 + offs[i]];
      const y = alturaDoTerreno(x, z);
      max = Math.max(max, y);
      const dx = (alturaDoTerreno(x + D, z) - alturaDoTerreno(x - D, z)) / (2 * D);
      const dz = (alturaDoTerreno(x, z + D) - alturaDoTerreno(x, z - D)) / (2 * D);
      const k = 1 / Math.hypot(dx, 1, dz);
      pos.push(x, y, z);
      nrm.push(-dx * k, k, -dz * k);
      const c = hexParaLinear(corDoChao(x, y, z, Math.hypot(dx, dz), ruido(x / 9, z / 9, 5)));
      const t = y < -0.6 ? Math.min(1, (-y - 0.6) / 9) : 0;
      cor.push(...c.map((v, q) => v + (FUNDO[q] - v) * t));
      if (!i || !j) continue;
      const d = i * m + j;
      const [a, b, e] = [d - m - 1, d - m, d - 1];
      // a mesma diagonal de terreno-dados.js: alturaDaMalha (rios, capim) depende dela
      if ((i + j) % 2) idx.push(a, e, d, a, d, b);
      else idx.push(a, e, b, b, e, d);
    }
  }
  if (max < -9.5) return null;
  // saia nas 4 bordas, para esconder a fresta entre níveis de detalhe
  const borda = [];
  for (let j = 0; j < m; j += 1) borda.push(j);
  for (let i = 1; i < m; i += 1) borda.push(i * m + m - 1);
  for (let j = m - 2; j >= 0; j -= 1) borda.push((m - 1) * m + j);
  for (let i = m - 2; i >= 0; i -= 1) borda.push(i * m);
  const base = pos.length / 3;
  borda.forEach((v, k) => {
    pos.push(pos[v * 3], pos[v * 3 + 1] - ALTURA_SAIA, pos[v * 3 + 2]);
    nrm.push(nrm[v * 3], nrm[v * 3 + 1], nrm[v * 3 + 2]);
    cor.push(cor[v * 3], cor[v * 3 + 1], cor[v * 3 + 2]);
    if (k) idx.push(borda[k - 1], v, base + k - 1, v, base + k, base + k - 1);
  });
  return { pos, nrm, cor, idx };
}

export function materialDoChao() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMundo;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMundo = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vMundo;
        float acaso(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float manchas(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(acaso(i), acaso(i + vec2(1, 0)), f.x), mix(acaso(i + vec2(0, 1)), acaso(i + vec2(1, 1)), f.x), f.y);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float longe = length(vViewPosition);
        float fino = manchas(vMundo.xz * 1.9) * (1.0 - smoothstep(25.0, 90.0, longe));
        float medio = manchas(vMundo.xz * 0.23) + 0.5 * manchas(vMundo.xz * 0.61);
        diffuseColor.rgb *= 0.86 + 0.17 * medio + 0.12 * (fino - 0.5);
        // areia molhada: mais escura rente ao mar
        diffuseColor.rgb *= mix(0.74, 1.0, smoothstep(0.15, 0.95, vMundo.y + 0.4 * manchas(vMundo.xz * 0.4)) + step(vMundo.y, -0.6));`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        vec3 faceta = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
        float ladeira = 1.0 - abs(dot(faceta, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)));
        normal = normalize(mix(normal, faceta, smoothstep(0.14, 0.34, ladeira)));`);
  };
  return m;
}

/** Versão da referência: pedaços parados, um nível de detalhe por distância do foco. No jogo, o LOD é o de terreno.js. */
export function criarChaoSuave(cena, foco) {
  const material = materialDoChao();
  for (let x0 = -800; x0 < 800; x0 += TAM_PEDACO) {
    for (let z0 = -800; z0 < 800; z0 += TAM_PEDACO) {
      const dist = Math.hypot(x0 + 50 - foco.x, z0 + 50 - foco.z);
      const d = dadosDoPedacoSuave(x0, z0, dist <= 250 ? 4 : (dist <= 600 ? 8 : 16));
      if (!d) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(d.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(d.nrm, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(d.cor, 3));
      g.setIndex(d.idx);
      const malha = new THREE.Mesh(g, material);
      malha.receiveShadow = true;
      cena.add(malha);
    }
  }
  const fundo = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), new THREE.MeshStandardMaterial({ color: 0x2c77a8, roughness: 0.95 }));
  fundo.rotation.x = -Math.PI / 2;
  fundo.position.y = -12.5;
  cena.add(fundo);
}
