// longe.js — outros dragões, bem ao longe.
import * as THREE from 'three';
import { LADO, caminho } from '../nuvem.js';

/** Dragõezinhos de silhueta: poucos triângulos, asas batendo no próprio desenho da placa de vídeo. */
export function criarBando(fundo, u) {
  const pos = [], idx = [], b = []; // b = distância ao ombro: o quanto a batida mexe aquele ponto
  const v = (x, y, z, w) => { pos.push(x, y, z); b.push(w); return pos.length / 3 - 1; };
  const corpo = [[-11, -0.3, 0.03], [-8, -0.28, 0.14], [-5, -0.1, 0.3], [-2.2, 0.1, 0.56], [0.8, 0.2, 0.85], [2.2, 0.5, 0.62], [3.4, 1, 0.4], [4.8, 1.5, 0.33], [5.6, 1.5, 0.36], [7, 1.2, 0.12]], L = 6;
  corpo.forEach(([z, y, r]) => { for (let i = 0; i < L; i += 1) v(Math.cos(i / L * 6.283) * r, y + Math.sin(i / L * 6.283) * r, z, 0); });
  for (let i = 0; i < corpo.length - 1; i += 1) for (let j = 0; j < L; j += 1) { const a = i * L + j, c = i * L + (j + 1) % L; idx.push(a, a + L, c, c, a + L, c + L); }
  for (const k of [1, -1]) {
    const p = (x, y, z) => v(x * k, y, z, k * Math.max(0, x - 0.5)), o = p(0.5, 0.6, 1.4), e = p(2.1, 1, 0.9), w = p(4.4, 1.3, 1.9), h = p(0.5, 0.3, -2.1), t = [p(10.4, 1.1, -1), p(8.6, 1, -4), p(6.3, 1, -5), p(3.9, 0.9, -4.8)], m = [p(8.4, 1.1, -2), p(6.6, 1.1, -3.4), p(4.8, 1, -3.8), p(2.2, 0.7, -2.6)];
    idx.push(w, t[0], m[0], w, m[0], t[1], w, t[1], m[1], w, m[1], t[2], w, t[2], m[2], w, m[2], t[3], w, t[3], m[3], w, m[3], e, e, m[3], h, e, h, o);
  }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aBate', new THREE.Float32BufferAttribute(b, 1)); g.setIndex(idx);
  const N = 9, onde = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), rumo = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); g.setAttribute('aOnde', onde); g.setAttribute('aRumo', rumo); g.instanceCount = N;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: /* glsl */`attribute float aBate; attribute vec4 aOnde; attribute vec2 aRumo; uniform float uTempo; varying vec3 vP;
    void main() { vec3 p = position; float f = uTempo * aRumo.y + aOnde.w * 7., d = abs(aBate), s = d / 10.; float a = .16 + .62 * cos(f - s * 1.3) ; p.y += sin(a) * d; p.x -= sign(aBate) * (1. - cos(a)) * d; p.y -= .35 * cos(f - .5);
      float r = aRumo.x, c = cos(r), n = sin(r); p = vec3(p.x * c + p.z * n, p.y, p.z * c - p.x * n) * 1.15 + aOnde.xyz; vP = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
  fragmentShader: /* glsl */`precision highp sampler3D; varying vec3 vP; uniform vec3 uSol, uCorSol, uOlho; void main() { vec3 n = normalize(cross(dFdx(vP), dFdy(vP))), V = vP - uOlho; float L = length(V); float k = abs(dot(n, uSol)); vec3 c = vec3(.05, .04, .04) + uCorSol * vec3(.022, .014, .011) * k; gl_FragColor = vec4(mix(c, vec3(.4, .3, .22), (1. - exp(-L / 2600.)) * .8), 1.); }` }));
  m.frustumCulled = false; fundo.add(m);
  // três grupinhos que dão a mesma volta, adiantados no caminho
  const quem = Array.from({ length: N }, (_, i) => { const g3 = Math.floor(i / 3); return { t: [0.075, 0.34, 0.62][g3] + (i % 3) * 0.004, x: [-55, 60, -40][g3] + [0, 26, -30][i % 3], y: [48, 20, 60][g3] + [0, 9, -7][i % 3], bate: 3.4 + (i % 4) * 0.35 }; });
  return (t, x = 0, z = 0) => { quem.forEach((q, i) => { const a = (t + q.t) % 1, p = caminho(a), n = caminho(a + 0.004), g0 = Math.atan2(n[0] - p[0], n[2] - p[2]); let X = p[0] + Math.cos(g0) * q.x, Z = p[2] - Math.sin(g0) * q.x; X -= LADO * Math.round((X - x) / LADO); Z -= LADO * Math.round((Z - z) / LADO); onde.setXYZW(i, X, p[1] + q.y, Z, i * 0.37); rumo.setXY(i, g0, q.bate); }); onde.needsUpdate = true; rumo.needsUpdate = true; };
}
