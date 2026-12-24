// cena/ninho.js — pedra que flutua dentro da nuvem, com um ninho de galhos e um ovo que brilha.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dado } from '../nuvem.js';
import { AR, CEU, SOL_NA_NUVEM } from './luz.js';

const ruido = (x, y, z, s) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = [x - i, y - j, z - k].map(t => t * t * (3 - 2 * t)); let v = 0; for (let e = 0; e < 8; e += 1) { const a = e & 1, b = e >> 1 & 1, c = e >> 2; v += (a ? f[0] : 1 - f[0]) * (b ? f[1] : 1 - f[1]) * (c ? f[2] : 1 - f[2]) * dado(i + a + s, j + b, k + c); } return v; };
const tipo = (g, t) => { const n = g.attributes.position.count; g.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(n).fill(t), 1)); if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); return g; };
function pedra() {
  const g = new THREE.IcosahedronGeometry(1, 24), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 1) { v.fromBufferAttribute(p, i).normalize(); const cima = v.y > 0, r = 1 + 0.35 * (ruido(v.x * 2 + 9, v.y * 2 + 9, v.z * 2 + 9, 3) - 0.5) + 0.2 * (ruido(v.x * 5 + 9, v.y * 3 + 9, v.z * 5 + 9, 7) - 0.5), h = Math.hypot(v.x, v.z); p.setXYZ(i, v.x * 7.4 * r, cima ? v.y * 1.7 * r - 0.6 * (1 - h) : v.y * (4 + 7 * (1 - h) ** 1.3) * (0.8 + 0.5 * ruido(v.x * 6 + 20, 4, v.z * 6 + 20, 5)) - 0.05, v.z * 7.4 * r); }
  g.computeVertexNormals(); return g;
}
function galhos() {
  const l = []; for (let i = 0; i < 240; i += 1) { const a = dado(i, 1, 31) * 6.283, f = dado(i, 2, 31), r = 2.7 + 1 * f + 0.35 * (dado(i, 3, 31) - 0.5), y = 1 + 1.55 * f * (0.5 + 0.6 * dado(i, 4, 31)), c = 1.7 + 1.6 * dado(i, 5, 31), g = new THREE.CylinderGeometry(0.035, 0.085, c, 5, 3); { const p = g.attributes.position; for (let k = 0; k < p.count; k += 1) { const q = p.getY(k) / c; p.setX(k, p.getX(k) + 0.28 * q * q * c * 0.6); } } g.computeVertexNormals();
    g.rotateZ(Math.PI / 2 + (dado(i, 6, 31) - 0.5) * 0.6); g.rotateY((dado(i, 7, 31) - 0.5) * 0.7); g.translate(0, 0, r); g.rotateY(a); g.translate(0, y, 0); l.push(tipo(g, 1 + dado(i, 8, 31) * 0.9)); }
  for (let i = 0; i < 90; i += 1) { const a = dado(i, 11, 31) * 6.283, r = Math.sqrt(dado(i, 12, 31)) * 2.6, g = new THREE.CylinderGeometry(0.02, 0.05, 1.5, 4, 1); g.rotateZ(Math.PI / 2); g.rotateY(dado(i, 13, 31) * 6.283); g.translate(Math.cos(a) * r, 1.05 + 0.15 * dado(i, 14, 31), Math.sin(a) * r); l.push(tipo(g, 1.95)); } return mergeGeometries(l);
}
/** Meia casca funda, de beirada quebrada em dentes desiguais, e três cacos caídos em volta. */
function fazerCasca() {
  const forma = (x, y, z) => { const k = 1 - 0.16 * y; return [x * k * 1.25, y * 1.7, z * k * 1.25]; }, dente = a => { const u = ((a / 6.28319 + 1) % 1) * 13, i = Math.floor(u), f = u - i, d = q => dado(q % 13, 5, 44); return 1.5 + (d(i) * (1 - f) + d(i + 1) * f - 0.5) * 0.75; };
  const g = new THREE.SphereGeometry(1, 78, 18, 0, 6.28319, 0, Math.PI), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i += 1) { const a = uv.getX(i) * 6.28319, b = dente(a) + (Math.PI - dente(a)) * (1 - uv.getY(i)); p.setXYZ(i, ...forma(-Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b))); }
  const l = [g]; for (let k = 0; k < 4; k += 1) { const c = new THREE.SphereGeometry(1, 9, 7, 0, 0.9 + 0.3 * dado(k, 1, 45), 0.5, 0.8), q = c.attributes.position; for (let i = 0; i < q.count; i += 1) q.setXYZ(i, ...forma(q.getX(i), q.getY(i), q.getZ(i))); c.translate(0.6, -0.9, -0.5); c.rotateX(1 + 2 * dado(k, 2, 45)); c.rotateZ(dado(k, 3, 45) * 3); const a = k * 1.7 + 0.6; c.translate(Math.cos(a) * 2.3, -0.75 + 0.4 * dado(k, 4, 45), Math.sin(a) * 2.3); l.push(c); }
  const j = mergeGeometries(l.map((o) => { const n = o.toNonIndexed(); n.deleteAttribute('uv'); return n; })); j.computeVertexNormals(); return j;
}
export function criarNinhos(fundo, u, ninhos, cores) {
  const casa = mergeGeometries([tipo(pedra(), 0), galhos()]), ovo = new THREE.SphereGeometry(1, 48, 32), casca = fazerCasca();
  { const p = ovo.attributes.position; for (let i = 0; i < p.count; i += 1) { const y = p.getY(i), k = 1 - 0.16 * y; p.setXYZ(i, p.getX(i) * k * 1.25, y * 1.7, p.getZ(i) * k * 1.25); } ovo.computeVertexNormals(); }
  const VERT = 'attribute float aT; varying vec3 vP, vN, vL; varying float vT; void main() { vL = position; vT = aT; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
  const LUZ = 'vec3 n = normalize(vN), V = vP - uOlho; float L = length(V); V /= L; if (dot(n, V) > 0.) n = -n; float s = solAli(vP), nl = max(dot(n, uSol), 0.); vec3 amb = mix(vec3(.2, .18, .18), vec3(.42, .46, .56), .5 + .5 * n.y);';
  return ninhos.map((ninho, i) => {
    const g = new THREE.Group(), U = { ...u, uAceso: { value: 1 }, uCorOvo: { value: new THREE.Color(cores[i].lado) }, uCorBrilho: { value: new THREE.Color(cores[i].brilho) } };
    const m = new THREE.Mesh(casa, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: VERT, fragmentShader: `precision highp sampler3D; varying vec3 vP, vN, vL; varying float vT; uniform float uAceso; uniform vec3 uCorBrilho; ${CEU} ${SOL_NA_NUVEM} ${AR} void main() { ${LUZ} float a = texture(uCouve, vL / 7.).r, b = texture(uCouve, vL / 1.9 + .4).r, e = texture(uCouve, vec3(vL.x / 5., vL.y / 1.1, vL.z / 5.)).r; vec3 c;
      if (vT < .5) { c = mix(vec3(.13, .115, .1), vec3(.33, .29, .24), a) * (.55 + .8 * e) * (.7 + .6 * b); c = mix(c, mix(vec3(.13, .165, .05), vec3(.27, .29, .1), b), smoothstep(.45, .7, n.y + (a - .5) * .5)); c *= .7 + .6 * texture(uCouve, vL / .8).r; if (n.y > .6) { vec2 h = floor(vL.xz * 1.6); float w = fract(sin(dot(h, vec2(12.99, 78.2))) * 43758.5), o = length(fract(vL.xz * 1.6) - .5); if (w > .86) c = mix(c, w > .93 ? vec3(.85, .55, .7) : vec3(.9, .78, .35), smoothstep(.26, .16, o)); } n = normalize(n + (vec3(a, e, b) - .5) * .5); nl = max(dot(n, uSol), 0.); } else c = mix(vec3(.1, .065, .04), vec3(.32, .22, .12), fract(vT * 7.3)) * (.7 + .6 * texture(uCouve, vL * vec3(1., 1., 1.) / .6).r) * (vT > 1.93 ? 1.5 : 1.);
      vec3 q = vec3(0., 2.4, 0.) - vL; float d2 = dot(q, q); c = c * (uCorSol * .3 * nl * s + amb * (vT > .5 ? .8 : 1.)) + c * uCorBrilho * uAceso * 26. / (2. + d2) * (.35 + .65 * max(0., dot(n, normalize(q)))); gl_FragColor = vec4(comAr(c, V, L), 1.); }` }));
    const mo = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: VERT.replace('attribute float aT; ', '').replace('vT = aT; ', 'vT = 0.; '), fragmentShader: `precision highp sampler3D; varying vec3 vP, vN, vL; varying float vT; uniform float uAceso, uTempo; uniform vec3 uCorOvo, uCorBrilho; ${CEU} ${SOL_NA_NUVEM} ${AR} void main() { ${LUZ} float a = texture(uCouve, vL / 2.2).r, b = texture(uCouve, vL / .8 + .2).r; float dentro = gl_FrontFacing ? 0. : 1.; vec3 c = mix(uCorOvo * 1.15 + .06, vec3(.8, .74, .64), .35 + .3 * smoothstep(-1., 1.6, vL.y)); c = mix(c, uCorOvo * .35, smoothstep(.56, .66, b) * .8); c = mix(c, vec3(.85, .62, .42) * (.45 + .55 * smoothstep(-1.7, .4, vL.y)), dentro);
      float F = .04 + .4 * pow(1. - max(dot(-V, n), 0.), 4.); vec3 r = reflect(V, n); c = c * (uCorSol * .3 * nl * s + amb) + ceuBase(normalize(vec3(r.x, abs(r.y), r.z))) * F; c += uCorBrilho * uAceso * (.25 + 1.5 * pow(max(dot(-V, n), 0.), 2.) * smoothstep(.25, .75, a)) * (1. - .6 * smoothstep(.56, .66, b)); gl_FragColor = vec4(comAr(c, V, L), 1.); }` });
    const o = new THREE.Mesh(ovo, mo), k = new THREE.Mesh(casca, mo); o.position.y = k.position.y = 2.55; g.add(m, o, k); g.scale.setScalar(1.45); for (const x of [m, o, k]) x.frustumCulled = false; fundo.add(g);
    return (x, z, tempo) => { g.position.set(x, ninho.y + 0.5 * Math.sin(tempo * 0.5 + i), z); g.rotation.y = i * 2 + tempo * 0.02; o.visible = !ninho.aberto; k.visible = ninho.aberto; const c = ninho.choca; o.rotation.set(0.1 + 0.16 * c * Math.sin(tempo * 23), 0, 0.12 + 0.16 * c * Math.sin(tempo * 29)); U.uAceso.value = ninho.aberto ? 0.12 : 0.55 + 0.25 * Math.sin(tempo * 1.7 + i) + 2.2 * c; };
  });
}
