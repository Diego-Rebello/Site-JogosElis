// cena/baleia.js — a baleia-jubarte: o corpo inteiro segue a curva do salto, e ela gira mostrando a barriga clara.
import * as THREE from 'three';
import { dado } from '../nuvem.js';
import { SALTO } from '../surpresas.js';
import { AR, CEU, SOL_NA_NUVEM } from './luz.js';

const mix = (a, b, t) => a + (b - a) * t, suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// de trás para a frente: [z, altura do meio, meia largura, para cima, para baixo]
const CORPO = [[-10.6, 0.05, 0.16, 0.36, 0.36], [-9.6, 0.05, 0.36, 0.64, 0.64], [-8, 0, 0.7, 0.92, 0.95], [-6, -0.02, 1.12, 1.18, 1.25], [-3.6, -0.05, 1.6, 1.46, 1.68], [-1, -0.1, 2.02, 1.72, 2.02], [1.8, -0.12, 2.3, 1.8, 2.28], [4.6, -0.05, 2.3, 1.62, 2.3], [7, 0.12, 2.02, 1.18, 2.02], [9, 0.28, 1.5, 0.72, 1.45], [10.4, 0.36, 0.9, 0.4, 0.8], [11.2, 0.4, 0.3, 0.16, 0.26]];
function perfil(z) { let i = 0; while (i < CORPO.length - 2 && CORPO[i + 1][0] < z) i += 1; const a = CORPO[Math.max(0, i - 1)], b = CORPO[i], c = CORPO[i + 1], d = CORPO[Math.min(CORPO.length - 1, i + 2)], t = (z - b[0]) / (c[0] - b[0]); return b.map((_, e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3)); }
function malha() {
  const pos = [], dad = [], idx = [], v = (x, y, z, tipo, u = 0, w = 0) => { pos.push(x, y, z); dad.push(tipo, u, w); return pos.length / 3 - 1; };
  const N = 88, M = 56;
  for (let i = 0; i <= N; i += 1) { const z = mix(-10.6, 11.2, i / N), [, cy, rx, cima, baixo] = perfil(z); for (let j = 0; j <= M; j += 1) {
    const a = j / M * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); let k = 1; // a: 0 em cima, π embaixo
    const sulco = suave(2.05, 2.5, Math.abs(a > Math.PI ? 2 * Math.PI - a : a)) * suave(-1, 2.5, z) * suave(11, 9.5, z); k -= 0.028 * sulco * (0.5 + 0.5 * Math.cos(a * 46)); // pregas da garganta
    k += 0.05 * suave(5, 7, z) * Math.exp(-(((Math.abs(Math.sin(a)) - 0.93) / 0.12) ** 2)) * (c > -0.3 ? 1 : 0); // beiço
    v(s * rx * k, cy + (c > 0 ? cima : baixo) * c * k, z, 0, a / 6.28319, sulco); } }
  for (let i = 0; i < N; i += 1) for (let j = 0; j < M; j += 1) { const q = i * (M + 1) + j; idx.push(q, q + M + 1, q + 1, q + 1, q + M + 1, q + M + 2); }
  // barbatanas: uma folha grossa ao longo de uma linha. `linha` = [x, y, z, corda, grossura]
  const folha = (linha, tipo, dente = 0) => { const n = 26, m = 14, base = pos.length / 3; for (let i = 0; i <= n; i += 1) { const f = i / n * (linha.length - 1), k = Math.min(linha.length - 2, Math.floor(f)), t = f - k, p = linha[k].map((e, q) => mix(e, linha[k + 1][q], t * t * (3 - 2 * t) * 0.35 + t * 0.65)); for (let j = 0; j <= m; j += 1) { const a = j / m * 6.28319, c = Math.cos(a), frente = c > 0 ? 1 + dente * Math.sin(i * 1.9) : 1; v(p[0], p[1] + Math.sin(a) * p[4] * (1 - 0.55 * Math.abs(c) ** 2), p[2] + c * p[3] * 0.5 * frente, tipo, i / n, Math.sin(a)); } } for (let i = 0; i < n; i += 1) for (let j = 0; j < m; j += 1) { const q = base + i * (m + 1) + j; idx.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); } };
  for (const k of [1, -1]) {
    folha([[1.6, -0.95, 4.4, 2.3, 0.34], [3.1, -1.5, 4, 2.3, 0.28], [4.6, -1.75, 2.9, 2.05, 0.21], [5.9, -1.55, 1.3, 1.6, 0.14], [6.7, -1.2, -0.3, 0.55, 0.05]].map(([x, ...r]) => [x * k, ...r]), 1, 0.07);
    folha([[0, 0.05, -10.5, 1.9, 0.34], [1.3, 0.08, -10.9, 2.6, 0.25], [2.8, 0.12, -11.6, 2.3, 0.17], [4.1, 0.2, -12.5, 1.5, 0.1], [5, 0.32, -13.6, 0.2, 0.03]].map(([x, ...r]) => [x * k, ...r]), 2, 0.03);
  }
  { const base = pos.length / 3; for (let i = 0; i <= 8; i += 1) for (let j = 0; j <= 8; j += 1) { const h = i / 8, a = j / 8 * 6.28319, l = 0.95 * (1 - h) ** 0.8; v(Math.sin(a) * 0.17 * (1 - h), 1.35 + h * 0.62, -3.1 - h * 0.75 + Math.cos(a) * l, 3, h, 0); } for (let i = 0; i < 8; i += 1) for (let j = 0; j < 8; j += 1) { const q = base + i * 9 + j; idx.push(q, q + 9, q + 1, q + 1, q + 9, q + 10); } }
  // calombos da cabeça e olhos
  const bola = (x, y, z, r, tipo) => { const base = pos.length / 3; for (let i = 0; i <= 7; i += 1) for (let j = 0; j <= 9; j += 1) { const b = i / 7 * Math.PI, a = j / 9 * 6.28319; v(x + Math.sin(b) * Math.cos(a) * r, y + Math.cos(b) * r, z + Math.sin(b) * Math.sin(a) * r, tipo, 0, 0); } for (let i = 0; i < 7; i += 1) for (let j = 0; j < 9; j += 1) { const q = base + i * 10 + j; idx.push(q, q + 1, q + 10, q + 1, q + 11, q + 10); } };
  for (let i = 0; i < 30; i += 1) { const z = 6.6 + 4 * dado(i, 1, 8), [, cy, rx, cima] = perfil(z), a = (i % 3 - 1) * 0.72 + (dado(i, 2, 8) - 0.5) * 0.3; bola(Math.sin(a) * rx, cy + Math.cos(a) * cima, z, 0.09 + 0.07 * dado(i, 3, 8), 0); }
  for (const k of [1, -1]) { const [, cy, rx] = perfil(6.1); bola(k * rx * 0.97, cy - 0.42, 6.1, 0.15, 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(dad, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export function criarBaleia(fundo, u) {
  const U = { ...u, uT: { value: 0 }, uIda: { value: new THREE.Vector4() }, uGira: { value: 1 } };
  const m = new THREE.Mesh(malha(), new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide,
    vertexShader: /* glsl */`attribute vec3 aD; uniform float uT, uGira; uniform vec4 uIda; varying vec3 vP, vN, vL, vD;
      vec3 onde(float t) { return vec3(uIda.x + uIda.z * ${SALTO.frente.toFixed(1)} * t, ${SALTO.fundo.toFixed(1)} + ${SALTO.sobe.toFixed(1)} * t - ${(SALTO.cai / 2).toFixed(1)} * t * t, uIda.y + uIda.w * ${SALTO.frente.toFixed(1)} * t); }
      vec3 anda(float t) { return vec3(uIda.z * ${SALTO.frente.toFixed(1)}, ${SALTO.sobe.toFixed(1)} - ${SALTO.cai.toFixed(1)} * t, uIda.w * ${SALTO.frente.toFixed(1)}); }
      void main() { vec3 p = position, n = normal; float batida = sin(uT * 3.4 + 1.), rabo = smoothstep(-3., -12.5, p.z); p.y += rabo * rabo * batida * 1.5;
        if (aD.x > .5 && aD.x < 1.5) { float q = aD.y, a = (.35 + .5 * sin(uT * 2. - .6 - q)) * sign(p.x), c = cos(a * q), s = sin(a * q); vec2 r = vec2(p.x - 1.7 * sign(p.x), p.y + .95); r = vec2(r.x * c - r.y * s, r.x * s + r.y * c); p.xy = r + vec2(1.7 * sign(p.x), -.95); n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c); }
        float gira = -uGira * (.15 + .75 * smoothstep(1.2, 3.8, uT)) + .1 * p.z * .1, c = cos(gira), s = sin(gira); p.xy = vec2(p.x * c - p.y * s, p.x * s + p.y * c); n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c);
        p *= ${SALTO.porte.toFixed(2)}; float t = uT + p.z / length(anda(uT)); vec3 T = normalize(anda(t)), R = normalize(cross(vec3(0., 1., 0.), T)), V = cross(T, R); vP = onde(t) + R * p.x + V * p.y; vN = normalize(R * n.x + V * n.y + T * n.z); vL = position; vD = aD; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
    fragmentShader: /* glsl */`precision highp sampler3D; varying vec3 vP, vN, vL, vD; uniform float uTempo; ${CEU} ${SOL_NA_NUVEM} ${AR}
      void main() { if (vP.y < -2.5) discard; vec3 n = normalize(vN), V = vP - uOlho; float L = length(V); V /= L; if (dot(n, V) > 0.) n = -n;
        float m1 = texture(uCouve, vL / 9.).r, m2 = texture(uCouve, vL / 2.6 + .3).r, m3 = texture(uCouve, vL / .7 + .6).r;
        float baixo = vD.x < .5 ? smoothstep(.27, .36, abs(vD.y - .5) < .5 ? .5 - abs(vD.y - .5) : 0.) : 0.; if (vD.x < .5) baixo = clamp(smoothstep(.29, .38, .5 - abs(vD.y - .5) + (m1 - .5) * .13) * smoothstep(-9., -3., vL.z), 0., 1.);
        vec3 c = mix(vec3(.028, .04, .055), vec3(.055, .075, .095), m1); c *= .75 + .5 * m2; vec3 claro = vec3(.6, .61, .6) * (.82 + .3 * m2); c = mix(c, claro, baixo * .95);
        if (vD.x > .5 && vD.x < 1.5) c = mix(claro, c, smoothstep(-.2, .5, vD.z) * smoothstep(.95, .2, vD.y + m1 * .5)); if (vD.x > 1.5 && vD.x < 2.5) c = mix(c, claro, smoothstep(.0, -.6, vD.z) * smoothstep(.35, .6, m1 + vD.y * .3));
        c *= 1. - .5 * vD.z * (vD.x < .5 ? .5 + .5 * cos(vD.y * 6.28319 * 46. + 3.1416) : 0.); // o fundo das pregas é escuro
        float craca = smoothstep(.66, .78, m3) * smoothstep(3., 9., vL.z) * smoothstep(.45, .7, m1); if (vD.x < .5) c = mix(c, vec3(.5, .47, .42), craca * .7);
        if (vD.x > 3.5) c = vec3(.006); n = normalize(n + (vec3(m3, m2, texture(uCouve, vL / .7 + .1).r) - .5) * .22);
        float s = solAli(vP + vec3(0., 4., 0.)), nl = dot(n, uSol), luz = max(nl, 0.) * .32 + .05 * max(0., nl + .5); vec3 amb = mix(vec3(.07, .12, .15), vec3(.3, .36, .5), .5 + .5 * n.y);
        vec3 r = reflect(V, n); float F = .03 + .55 * pow(1. - max(dot(-V, n), 0.), 5.); c = c * (uCorSol * luz * s + amb) + ceuBase(normalize(vec3(r.x, abs(r.y), r.z))) * F * .8; float h = max(dot(normalize(uSol - V), n), 0.); c += uCorSol * (pow(h, 190.) * 1.5 + pow(h, 28.) * .07) * s;
        float fio = texture(uCouve, vec3(vL.x * .5, vL.z * .5, uTempo * .4)).r; c = mix(c, vec3(.62, .66, .7) * (.45 + uCorSol * .13 * s), smoothstep(.62, .85, fio) * .3 * smoothstep(8., 0., vP.y)); // água que escorre
        c = mix(c, vec3(.6, .64, .68) * (.4 + uCorSol * .16 * s), smoothstep(1.4, .1, vP.y) * (.5 + .5 * m2)); gl_FragColor = vec4(comAr(c, V, L), 1.); }` }));
  m.frustumCulled = false; fundo.add(m); let quadros = 0;
  return (b) => { quadros += 1; m.visible = b.salta || quadros < 4; U.uT.value = b.salta ? b.t : -20; U.uIda.value.set(b.x, b.z, b.dx, b.dz); U.uGira.value = b.lado; };
}
