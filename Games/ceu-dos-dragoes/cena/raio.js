// cena/raio.js — o risco do raio, da nuvem até o mar. O clarão por dentro da nuvem é feito em ceu.js.
import * as THREE from 'three';
import { dado } from '../nuvem.js';

const PASSOS = 34, GALHOS = 6, PG = 9;
export function criarRisco(u) {
  const N = (PASSOS + GALHOS * PG) * 6, pos = new Float32Array(N * 3), lad = new Float32Array(N * 2), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aL', new THREE.BufferAttribute(lad, 2));
  const U = { ...u, uForca: { value: 0 } }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `precision highp sampler3D; attribute vec2 aL; uniform sampler3D uGrade; uniform vec3 uOlho; varying vec2 vL; varying float vA; void main() { vL = aL; float e = 0., D = distance(position, uOlho); for (int i = 1; i < 6; i++) { vec3 p = mix(uOlho, position, float(i) * .165); e += smoothstep(.12, .7, texture(uGrade, (p + vec3(1440., -70., 1440.)) / vec3(2880., 792., 2880.)).r) * D * .165; } vA = exp(-e * .017); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: 'uniform sampler2D uZ; uniform float uForca; varying vec2 vL; varying float vA; void main() { if (texture2D(uZ, gl_FragCoord.xy / vec2(textureSize(uZ, 0))).r < gl_FragCoord.z) discard; float r = abs(vL.x), k = smoothstep(.1, .025, r) * 1.7 + .13 * pow(1. - r, 3.); gl_FragColor = vec4(vec3(15., 17., 25.) * k * vL.y * uForca * vA, 0.); }' }));
  m.frustumCulled = false; m.renderOrder = 21; m.visible = false; let conta = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), c = new THREE.Vector3(), l = new THREE.Vector3();
  function trecho(q, p0, p1, w, f, olho) { d.subVectors(p1, p0); c.addVectors(p0, p1).multiplyScalar(0.5).sub(olho); l.crossVectors(d, c).normalize().multiplyScalar(w); const v = [[p0, -1], [p1, -1], [p0, 1], [p0, 1], [p1, -1], [p1, 1]]; v.forEach(([p, s], i) => { const o = q * 18 + i * 3; pos[o] = p.x + l.x * s; pos[o + 1] = p.y + l.y * s; pos[o + 2] = p.z + l.z * s; lad[q * 12 + i * 2] = s; lad[q * 12 + i * 2 + 1] = f; }); return q + 1; }
  return { malha: m, andar(r, chao, olho) {
    m.visible = r.f > 0.015; U.uForca.value = Math.min(1, r.f * 1.4); if (!m.visible || conta === r.conta) return; conta = r.conta; let q = 0; const fim = Math.max(0, chao(r.x + 20, r.z - 12)), s = Math.floor(r.semente * 1000), w = Math.max(3.4, Math.hypot(r.x - olho.x, r.z - olho.z) * 0.014), linha = [];
    for (let i = 0; i <= PASSOS; i += 1) { const t = i / PASSOS, z = 24 * Math.sin(Math.PI * Math.min(1, t * 1.2 + 0.1)); const u1 = i / 5, a0 = Math.floor(u1), g = u1 - a0, torto = e => ((dado(s, a0, e) - 0.5) * (1 - g) + (dado(s, a0 + 1, e) - 0.5) * g) * 58 * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.02)); linha.push(new THREE.Vector3(r.x + 20 * t + torto(8) + (dado(s, i, 1) - 0.5) * z * 0.55, r.y + (fim - r.y) * (t + (dado(s, i, 9) - 0.5) * 0.02 * (i && i < PASSOS ? 1 : 0)), r.z - 12 * t + torto(11) + (dado(s, i, 2) - 0.5) * z * 0.55)); }
    for (let i = 0; i < PASSOS; i += 1) q = trecho(q, linha[i], linha[i + 1], w, 1, olho);
    for (let k = 0; k < GALHOS; k += 1) { const i0 = 4 + Math.floor(dado(s, k, 3) * 15), an = dado(s, k, 4) * 6.283; a.copy(linha[i0]); for (let i = 0; i < PG; i += 1) { b.copy(a); b.x += Math.cos(an) * 7 + (dado(s, k * 20 + i, 5) - 0.5) * 12; b.y -= 5 + dado(s, k * 20 + i, 6) * 7; b.z += Math.sin(an) * 7 + (dado(s, k * 20 + i, 7) - 0.5) * 12; q = trecho(q, a, b, w * 0.6 * (1 - i / PG * 0.7), 0.55 * (1 - i / PG), olho); a.copy(b); } }
    g.attributes.position.needsUpdate = true; g.attributes.aL.needsUpdate = true;
  } };
}
