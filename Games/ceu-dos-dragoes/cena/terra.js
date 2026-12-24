// terra.js — ilhas de pedra e capim, e o mar em volta.
import * as THREE from 'three';
import { LADO, caminho, dado, suave } from '../nuvem.js';
import { AR, CEU, SOL, SOL_NA_NUVEM } from './luz.js';
import { capim, folhagem, rocha } from './texturas.js';

const mix = (a, b, t) => a + (b - a) * t;
const ruido = (x, z, s = 0) => { const i = Math.floor(x), k = Math.floor(z), a = suave(0, 1, x - i), b = suave(0, 1, z - k); return mix(mix(dado(i, k, s), dado(i + 1, k, s), a), mix(dado(i, k + 1, s), dado(i + 1, k + 1, s), a), b); };
export const ILHAS = [[0.955, -60, 330, 215], [0.885, 90, 250, 150], [0.8, -150, 200, 185], [0.62, 40, 300, 170], [0.45, -90, 260, 230], [0.27, 70, 310, 190], [0.12, -110, 210, 140]].map(([t, lado, raio, alto], i) => { const [x, , z] = caminho(t), [a, , b] = caminho(t + 0.003), l = Math.hypot(a - x, b - z); return { x: x + (b - z) / l * lado, z: z - (a - x) / l * lado, raio, alto, i }; }).concat([{ x: -235, z: -1215, raio: 215, alto: 190, i: 11 }, { x: 60, z: -1330, raio: 130, alto: 120, i: 12 }]);
/** Altura do chão: ilhas com penhasco na beira e cristas de pedra. Negativo é fundo do mar. */
const perto1 = (v, c) => v - LADO * Math.round((v - c) / LADO); // o mundo se repete: a cópia de v mais perto de c
export function altura(ax, az) {
  let h = -40, x, z; const perto = ILHAS.filter(s => (perto1(ax, s.x) - s.x) ** 2 + (perto1(az, s.z) - s.z) ** 2 < (s.raio * 1.75 + 60) ** 2); if (perto.length === 0) return h;
  for (const s of perto) {
    const x = perto1(ax, s.x), z = perto1(az, s.z);
    const wx = x + (ruido(x / 95, z / 95, 1) - 0.5) * 150 + (ruido(x / 33, z / 33, 2) - 0.5) * 46, wz = z + (ruido(x / 95, z / 95, 3) - 0.5) * 150 + (ruido(x / 33, z / 33, 4) - 0.5) * 46, d = Math.hypot(wx - s.x, wz - s.z) / s.raio; if (d > 1.35) continue;
    let r = 0, a = 1, p = 1, soma = 0; for (let o = 0, f = 1 / 150; o < 6; o += 1, f *= 2.07, a *= 0.57) { const v = (1 - Math.abs(ruido(x * f + o * 17 + s.i * 9, z * f + o * 5, 7) * 2 - 1)) ** 2 * p; r += v * a; soma += a; p = Math.min(1, v * 1.5); }
    const pico = suave(0.95, 0, d) ** 1.25, beira = 0.93 + (ruido(x / 21, z / 21, 12) - 0.5) * 0.12, bruto = suave(beira, beira - 0.09, d) * (22 + 30 * ruido(x / 120, z / 120, 13)) + pico * s.alto * (0.2 + 1.3 * r / soma) - suave(0.97, 1.3, d) * 40, deg = 23, b0 = Math.floor(bruto / deg), fr = bruto / deg - b0, v = bruto > 0 ? mix(bruto, (b0 + suave(0.45, 0.95, fr)) * deg, 0.62) : bruto; h = Math.max(h, v);
  }
  // pedras soltas no mar, em volta das ilhas
  const c = 90, W = LADO / c, i = Math.floor(ax / c), k = Math.floor(az / c), gira = v => ((v % W) + W) % W; x = ax; z = az; // 32 quadrados por mundo: as pedras também se repetem
  for (let a = i - 1; a <= i + 1; a += 1) for (let b = k - 1; b <= k + 1; b += 1) { const A = gira(a), B = gira(b); if (dado(A, B, 30) > 0.3) continue; const px = (a + dado(A, B, 31)) * c, pz = (b + dado(A, B, 32)) * c; if (!perto.some((s) => { const d = Math.hypot(perto1(px, s.x) - s.x, perto1(pz, s.z) - s.z) / s.raio; return d > 0.9 && d < 1.7; })) continue; const r = mix(9, 26, dado(A, B, 33) ** 2), ux = x - px, uz = z - pz, d = Math.hypot(ux + (ruido(ux / 7 + A * 9, uz / 7, 9) - 0.5) * 9, uz + (ruido(ux / 7 + A * 9, uz / 7, 10) - 0.5) * 9) / r; if (d < 1.4) h = Math.max(h, mix(1, 2.6, dado(A, B, 34)) * r * suave(1, 0.25, d) - 8 * suave(0.8, 1.4, d)); }
  return h;
}
function ondas(N = 512) { // relevo do mar que se repete: soma de muitas ondas com direções parecidas (vento)
  const gx = new Float32Array(N * N), gz = new Float32Array(N * N);
  for (let i = 0; i < 44; i += 1) {
    const k = 2 + Math.floor(1 + 46 * dado(i, 1) ** 1.9), a = 0.7 + (dado(i, 2) - 0.5) * 2.3, kx = Math.round(Math.cos(a) * k), kz = Math.round(Math.sin(a) * k), m = Math.hypot(kx, kz) || 1, f = dado(i, 3) * 6.283, amp = 1 / m ** 0.42, cx = new Float32Array(N), cz = new Float32Array(N), sx = new Float32Array(N), sz = new Float32Array(N);
    for (let q = 0; q < N; q += 1) { const u = q / N * 6.28318; cx[q] = Math.cos(kx * u + f); sx[q] = Math.sin(kx * u + f); cz[q] = Math.cos(kz * u); sz[q] = Math.sin(kz * u); }
    for (let z = 0, q = 0; z < N; z += 1) for (let x = 0; x < N; x += 1, q += 1) { const c = cx[x] * cz[z] - sx[x] * sz[z], v = amp * (c + 0.35 * c * Math.abs(c)); gx[q] += v * kx / m; gz[q] += v * kz / m; }
  }
  const d = new Uint8Array(N * N * 4); for (let q = 0; q < N * N; q += 1) { d[q * 4] = 127.5 + gx[q] * 20; d[q * 4 + 1] = 127.5 + gz[q] * 20; d[q * 4 + 2] = Math.min(255, Math.max(0, 127 + (gx[q] + gz[q]) * 14)); d[q * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 16; t.needsUpdate = true; return t;
}

// O chão é uma grade só para o mundo inteiro, cortada em blocos que se encaixam. A emenda do mundo passa onde só há mar.
const N = 800, PASSO = LADO / N, BLOCO = 80, X0 = -1320, Z0 = -1536, volta = v => (v + N * 8) % N;
function criarGrade() { const H = new Float32Array(N * N); for (let k = 0, q = 0; k < N; k += 1) for (let i = 0; i < N; i += 1, q += 1) H[q] = altura(X0 + i * PASSO, Z0 + k * PASSO); return H; }
const naGrade = (G, x, z) => { const X = (x - X0) / PASSO, Z = (z - Z0) / PASSO, i = Math.floor(X), k = Math.floor(Z), a = X - i, b = Z - k, i0 = volta(i), i1 = volta(i + 1), k0 = volta(k) * N, k1 = volta(k + 1) * N; return (G[k0 + i0] * (1 - a) + G[k0 + i1] * a) * (1 - b) + (G[k1 + i0] * (1 - a) + G[k1 + i1] * a) * b; };
/** Luz guardada em cada ponto do chão: x = sol (sombra comprida dos picos e das árvores), y = céu aberto (escuro nos vãos e no pé das árvores). */
function assar(H, plantas) {
  const T = new Float32Array(N * N), d = new Float32Array(N * N * 2).fill(1), lx = Math.hypot(SOL.x, SOL.z), dx = SOL.x / lx * PASSO, dz = SOL.z / lx * PASSO, sobe = SOL.y / lx * PASSO;
  for (const [x, , z, r] of plantas) { const cx = (x - X0) / PASSO, cz = (z - Z0) / PASSO, m = r * 1.5 / PASSO + 0.8; for (let k = Math.ceil(cz - m); k <= cz + m; k += 1) for (let i = Math.ceil(cx - m); i <= cx + m; i += 1) { const f = 1 - Math.hypot(i - cx, k - cz) / m, q = volta(k) * N + volta(i); if (f > 0) T[q] = Math.max(T[q], Math.min(1, f * 1.7) * r); } }
  let B = H; for (let v = 0; v < 2; v += 1) { const C = new Float32Array(N * N); for (let k = 0; k < N; k += 1) { let t = 0; const em = e => Math.max(0, v ? B[volta(e) * N + k] : B[k * N + volta(e)]); for (let e = -5; e < 4; e += 1) t += em(e); for (let i = 0; i < N; i += 1) { t += em(i + 4) - (i ? em(i - 5) : em(-5)); C[v ? i * N + k : k * N + i] = t / 9; } } B = C; }
  for (let k = 0, q = 0; k < N; k += 1) for (let i = 0; i < N; i += 1, q += 1) {
    if (H[q] < -3) continue; let claro = 1; const x = X0 + i * PASSO, z = Z0 + k * PASSO, h0 = Math.max(0, H[q]) + 1.5;
    for (let a = 1.2; a < 110 && claro > 0; a *= 1.13) { const y = h0 + a * sobe; if (y > 330) break; claro = Math.min(claro, 1 - (Math.max(0, naGrade(H, x + dx * a, z + dz * a)) + naGrade(T, x + dx * a, z + dz * a) * 1.5 - y) / (1.5 + a * PASSO * 0.05)); }
    d[q * 2] = Math.max(0, claro); d[q * 2 + 1] = Math.min(1.15, Math.max(0.35, 1 - (B[q] - Math.max(0, H[q])) / PASSO * 0.13)) * (1 - 0.5 * Math.min(1, T[q] / 3));
  }
  return d;
}

/** Mapa da costa, para a espuma e a água rasa. */
function mapaDaCosta(H) {
  const N = 512, h = new Uint8Array(N * N * 4);
  for (let k = 0, q = 0; k < N; k += 1) for (let i = 0; i < N; i += 1, q += 4) { const v = naGrade(H, (i + 0.5) / N * LADO - LADO / 2, (k + 0.5) / N * LADO - LADO / 2); h[q] = Math.min(255, Math.max(0, (v + 40) * 4)); h[q + 3] = 255; }
  for (let v = 0; v < 2; v += 1) { const c = h.slice(); for (let k = 2; k < N - 2; k += 1) for (let i = 2; i < N - 2; i += 1) { let s = 0; for (let e = -2; e <= 2; e += 1) s += v ? c[((k + e) * N + i) * 4] : c[(k * N + i + e) * 4]; h[(k * N + i) * 4] = s / 5; } } // espalha a costa: a espuma fica larga até em volta da pedra a pique
  const costa = new THREE.DataTexture(h, N, N); costa.wrapS = costa.wrapT = THREE.RepeatWrapping; costa.magFilter = costa.minFilter = THREE.LinearFilter; costa.needsUpdate = true;
  return costa;
}

export function criarTerra(u) {
  const grupo = new THREE.Scene();
  const H = criarGrade(), costa = mapaDaCosta(H);
  Object.assign(u, { uCosta: { value: costa }, uOndas: { value: ondas() } });
  const VERT = 'varying vec3 vP, vN, vL; void main() { vP = (modelMatrix * vec4(position, 1.)).xyz; vL = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }', SOME = 'uniform vec3 uOlho; float some(float y, vec2 p) { return mix(y, min(y, -25.), smoothstep(2300., 2850., distance(p, uOlho.xz))); } '; // longe demais, a terra abaixa até sumir atrás do horizonte
  Object.assign(u, { uRocha: { value: rocha() }, uCapim: { value: capim() }, uFolha: { value: folhagem() } });
  const pedra = new THREE.ShaderMaterial({ uniforms: u, vertexShader: SOME + 'attribute vec2 aLuz; varying vec2 vS; ' + VERT.replace('vL = position;', 'vP.y = some(vP.y, vP.xz); vL = position; vS = aLuz;'), fragmentShader: /* glsl */`precision highp sampler3D; varying vec3 vP, vN, vL; varying vec2 vS; uniform sampler2D uRocha, uCapim, uVida; uniform float uTempo; ${CEU} ${SOL_NA_NUVEM} ${AR}
    vec3 empurra; // soma da inclinação dos três lados
    vec2 lados(vec3 p, vec3 w, float forca) { // a mesma pedra vista dos três lados; as camadas ficam deitadas. Devolve (abrigo, altura)
      vec4 x = texture2D(uRocha, p.zy), y = texture2D(uRocha, p.xz + .37), z = texture2D(uRocha, p.xy + .61);
      vec2 a = (x.rg * 2. - 1.) * w.x, b = (y.rg * 2. - 1.) * w.y, c = (z.rg * 2. - 1.) * w.z; empurra += vec3(b.x + c.x, a.y + c.y, a.x + b.y) * forca; return x.ba * w.x + y.ba * w.y + z.ba * w.z; }
    void main() {
      if (vP.y < .12) discard; // o fundo raso não disputa o lugar com o mar: era isso que piscava na beira
      vec3 V = vP - uOlho; float L = length(V); V /= L; vec3 n = normalize(vN), w = pow(abs(n), vec3(4.)); w /= w.x + w.y + w.z;
      float m = texture(uCouve, vL / 210. + .2).r, m1 = texture(uCouve, vL / 67. + .5).r; vec3 q = vL + (vec3(m1, m * .4 + .3, m1) - .5) * 7.; empurra = vec3(0.);
      float rac = (.45 + .55 * smoothstep(.3, .65, m1)) * (1. - .35 * smoothstep(.35, .75, n.y)); // onde a pedra é rachada e onde é lisa
      vec2 g = lados(q * vec3(1., 1.5, 1.) / 118., w, 1.35), r = lados(q / 31. + .17, w, mix(.25, 1.15, rac)), f = lados(vL / 7.7 + .43, w, (.95 + .25 * rac) * smoothstep(620., 120., L)); float pe = smoothstep(620., 120., L);
      float alto = g.y * .5 + r.y * .3 + mix(.5, f.y, pe) * .2, abrigo = mix(.45, 1.1, g.x) * mix(1., mix(.55, 1.14, r.x), rac) * mix(.86, mix(.86, mix(.6, 1.12, f.x), .6 + .4 * rac), pe);
      vec4 k0 = texture2D(uCapim, vL.xz / 13.), k1 = texture2D(uCapim, vL.zx / 47. + .3); float tufo = mix(.5, k0.a, smoothstep(700., 200., L)) * .6 + k1.a * .4;
      float verde = n.y + (m - .5) * .3 + (m1 - .5) * .18 - .67 + (mix(.5, tufo, smoothstep(.62, .85, n.y)) - alto) * .24 + (texture(uCouve, vL / 9.).r - .5) * .12; verde = smoothstep(-.035, .05, verde) * smoothstep(4., 9., vP.y + m1 * 5.);
      float areia = smoothstep(.72, .86, n.y + (.5 - alto) * .12) * smoothstep(8., 4., vP.y + m1 * 5.);
      float faixa = mix(texture(uCouve, vec3(.3, q.y / 46., .7)).r, texture(uCouve, q / 19.).r, smoothstep(.45, .8, n.y)); // camadas largas, de cor diferente
      vec3 rocha = mix(vec3(.12, .11, .108), vec3(.29, .25, .215), smoothstep(.25, .8, faixa * .55 + m1 * .45)); rocha = mix(rocha, vec3(.25, .17, .115), smoothstep(.55, .75, m) * .5);
      float mancha = texture(uCouve, vec3(q.x / 24., q.y / 190., q.z / 24.)).r, musgo = texture(uCouve, q / 41. + .7).r; rocha *= mix(mix(.6, .85, smoothstep(.4, .8, n.y)), 1.1, smoothstep(.25, .6, mancha)); // escorridos de chuva, de cima para baixo
      rocha = mix(rocha, vec3(.105, .125, .045), smoothstep(.46, .66, musgo + n.y * .4 - .16 + (r.y - .5) * .3) * .62 * texture2D(uVida, vP.xz / ${LADO.toFixed(1)} + .5).r); rocha *= abrigo; // musgo nas dobras e nos degraus
      vec3 mato = mix(vec3(.05, .085, .018), vec3(.2, .205, .05), smoothstep(.2, .85, k1.b * .3 + mix(.5, k0.b, pe) * .3 + m1 * .45)) * mix(.45, 1.25, tufo); mato = mix(mato, vec3(.24, .185, .07), smoothstep(.5, .72, m) * .55);
      vec2 vi = texture2D(uVida, vP.xz / ${LADO.toFixed(1)} + .5).rg; mato = mix(mix(vec3(.17, .115, .055), vec3(.4, .3, .15), k1.b * .4 + tufo * .5) * mix(.6, 1.15, tufo), mato, vi.r); // capim seco até chover
      if (vi.g > .01) { vec2 fp = vL.xz / 2.3, fi = floor(fp), fj = vec2(fract(sin(dot(fi, vec2(127.1, 311.7))) * 4375.5), fract(sin(dot(fi, vec2(269.5, 183.3))) * 4375.5)); float canteiro = texture(uCouve, vL / 53. + .4).r, cor = texture(uCouve, vL / 131. + .1).r + fj.x * .12, flor = smoothstep(.34, .2, length(fract(fp) - .25 - fj * .5)) * step(fj.y, .75); flor = mix(.3 * smoothstep(.35, .6, texture(uCouve, vL / 5.).r), flor, smoothstep(520., 200., L)) * smoothstep(.36, .7, canteiro + vi.g * .16) * vi.g; cor += (fj.y - .5) * .25; mato = mix(mato, cor < .42 ? vec3(.8, .18, .36) : cor < .56 ? vec3(.85, .78, .72) : vec3(.86, .56, .07), flor * .85); } // flores depois da chuva
      vec3 c = mix(rocha, mato, verde); c = mix(c, vec3(.3, .245, .18) * mix(.75, 1.1, f.y), areia * .85); c *= mix(.27, 1., smoothstep(1., 4.6, vP.y + m1 * 2.4)); // molhado na beira
      float onda = texture(uCouve, vec3(vL.xz / 23., uTempo * .035)).r, lava = smoothstep(.7 + 2.6 * onda + .5 * sin(uTempo * .9 + (vL.x + vL.z) * .05), .15, vP.y); // a água sobe na pedra e deixa espuma
      vec2 t0 = k0.rg * 2. - 1., t1 = k1.gr * 2. - 1.; vec3 e = mix(empurra, vec3(t0.x, 0., t0.y) * .8 * pe + vec3(t1.x, 0., t1.y) * .5, verde) * (1. - .75 * areia); e -= n * dot(e, n); vec3 nr = normalize(n + e * mix(.95, 1.15, verde));
      float s = mix(.3, 1., solAli(vP + vec3(0., 4., 0.))) * vS.x, dif = max(dot(nr, uSol), 0.); dif = mix(dif, .5 * dif + .22, verde); float ao = vS.y * mix(.55 + .45 * abrigo, 1., verde * .7);
      vec3 luz = uCorSol * 1.15 * dif * s + mix(vec3(.4, .3, .22), vec3(.55, .58, .68), nr.y * .5 + .5) * ao * 1.35 + uCorSol * .07 * max(dot(nr, normalize(vec3(-uSol.x, .25, -uSol.z))), 0.) * ao; // sol, céu e a volta das nuvens acesas
      c *= luz; c = mix(c, vec3(.6, .62, .64) * (.5 + uCorSol * .24 * s), lava * smoothstep(.2, .5, onda + .12) * .9); gl_FragColor = vec4(comAr(c, V, L), 1.);
    }` });
  // árvores: só onde o chão é quase plano; dão o tamanho das ilhas
  const plantas = ILHAS.flatMap((s) => { const lugares = []; for (let i = 0; i < 1500; i += 1) { const a = dado(i, s.i, 71) * 6.283, d = Math.sqrt(dado(i, s.i, 72)) * s.raio, x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d; if (ruido(x / 42, z / 42, 74) < 0.42) continue; const y = altura(x, z); if (y < 12 || Math.hypot(altura(x + 3, z) - y, altura(x, z + 3) - y) > 1.7) continue; lugares.push([x, y, z, mix(2.8, 7, dado(i, s.i, 73) ** 1.6)]); }
    for (let i = 0, k = 0; i < 2600 && k < 420; i += 1) { const a = dado(i, s.i, 81) * 6.283, d = Math.sqrt(dado(i, s.i, 82)) * s.raio, x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d; if (ruido(x / 27, z / 27, 84) < 0.45) continue; const y = altura(x, z); if (y < 7) continue; const t = Math.hypot(altura(x + 3, z) - y, altura(x, z + 3) - y); if (t > 3.4) continue; k += 1; const r = mix(0.8, 2, dado(i, s.i, 83) ** 1.5); lugares.push([x, y - r * 0.75, z, r]); } // moitas: enterradas até a copa, também na beira das pedras
    return lugares; });
  const luz = assar(H, plantas), blocos = [];
  for (let bk = 0; bk < N / BLOCO; bk += 1) for (let bi = 0; bi < N / BLOCO; bi += 1) {
    const W = BLOCO + 1, borda = [], P = [], O = [], L = [], perto = [], longe = [], ponto = (i, k, desce) => { const q = volta(bk * BLOCO + k) * N + volta(bi * BLOCO + i), I = bi * BLOCO + i, K = bk * BLOCO + k, a = H[volta(K) * N + volta(I - 1)] - H[volta(K) * N + volta(I + 1)], b = H[volta(K - 1) * N + volta(I)] - H[volta(K + 1) * N + volta(I)], l = Math.hypot(a, b, 2 * PASSO); P.push(X0 + I * PASSO, H[q] - desce, Z0 + K * PASSO); O.push(a / l, 2 * PASSO / l, b / l); L.push(luz[q * 2], luz[q * 2 + 1]); };
    for (let k = 0; k < W; k += 1) for (let i = 0; i < W; i += 1) ponto(i, k, 0);
    for (const [e, lista] of [[1, perto], [2, longe]]) for (let k = 0; k < BLOCO; k += e) for (let i = 0; i < BLOCO; i += e) { const a = k * W + i, b = a + e, c = a + e * W, d = c + e; if (Math.max(P[a * 3 + 1], P[b * 3 + 1], P[c * 3 + 1], P[d * 3 + 1]) > -3) lista.push(a, c, b, b, c, d); } // de longe, um quarto dos triângulos
    if (perto.length === 0) continue;
    // saia em volta do bloco: tapa a fresta entre um bloco detalhado e um simples
    for (let i = 0; i < BLOCO; i += 1) borda.push([i, 0]); for (let i = 0; i < BLOCO; i += 1) borda.push([BLOCO, i]); for (let i = BLOCO; i > 0; i -= 1) borda.push([i, BLOCO]); for (let i = BLOCO; i > 0; i -= 1) borda.push([0, i]);
    const base = P.length / 3; for (const [i, k] of borda) ponto(i, k, 14); borda.forEach(([i, k], n) => { const m = (n + 1) % borda.length, [i2, k2] = borda[m], a = k * W + i, b = k2 * W + i2; if (Math.max(P[a * 3 + 1], P[b * 3 + 1]) > -3) longe.push(a, b, base + n, b, base + m, base + n); });
    const [g, gl] = [perto, longe].map((l) => { const x = new THREE.BufferGeometry(); x.setIndex(l); return x; }), at = { position: new THREE.Float32BufferAttribute(P, 3), normal: new THREE.Float32BufferAttribute(O, 3), aLuz: new THREE.Float32BufferAttribute(L, 2) };
    for (const x of [g, gl]) { for (const n of Object.keys(at)) x.setAttribute(n, at[n]); x.computeBoundingSphere(); }
    const meio = BLOCO * PASSO / 2, b = { x: X0 + bi * BLOCO * PASSO + meio, z: Z0 + bk * BLOCO * PASSO + meio, meio, plantas: [], bi, bk }; b.copias = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(g, pedra); m.userData.perto = g; m.userData.longe = gl; grupo.add(m); return m; }); blocos.push(b);
  }
  const mar = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000, 40, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: u, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 6, vertexShader: VERT, fragmentShader: /* glsl */`precision highp sampler3D; varying vec3 vP, vN, vL; uniform sampler2D uOndas, uCosta; uniform float uTempo; ${CEU} ${SOL_NA_NUVEM} ${AR}
    void main() {
      vec3 V = vP - uOlho; float L = length(V); V /= L; vec2 p = vP.xz; float t = uTempo;
      vec4 a = texture2D(uOndas, p / 210. + t * vec2(.004, .003)), b = texture2D(uOndas, p.yx / 61. - t * vec2(.011, .006)), c0 = texture2D(uOndas, p / 1300. + t * .0008), d0 = texture2D(uOndas, p / 19. + t * vec2(.02, -.013));
      vec2 g = (a.rg - .5) * .34 + (b.rg - .5) * .26 * smoothstep(3000., 300., L) + (c0.rg - .5) * .2 + (d0.rg - .5) * .2 * smoothstep(900., 100., L); g *= mix(.7, 1.25, c0.b);
      vec3 n = normalize(vec3(-g.x, 1., -g.y)); vec3 R = reflect(V, n); R.y = abs(R.y) + .02; R = normalize(R);
      float F = .02 + .98 * pow(1. - max(dot(-V, n), 0.), 5.); F = min(F, .72);
      float s = solAli(vec3(p.x, 84., p.y));
      vec2 uvc = p / ${LADO.toFixed(1)} + .5; float h = texture2D(uCosta, uvc).r * 63.75 - 40.;
      vec3 agua = mix(vec3(.004, .021, .032), vec3(.012, .06, .07), .35 + .5 * a.b * s); agua += vec3(.02, .13, .12) * smoothstep(-16., 0., h) * (.35 + .65 * s);
      vec3 refl = ceuBase(R) * mix(.42, .8, s); refl = mix(refl, vec3(.36, .33, .33) * mix(.45, 1., s), .35 * smoothstep(.6, .1, R.y)); // as nuvens também se refletem
      vec3 c = mix(agua, refl, F);
      vec3 H = normalize(uSol - V); float bri = pow(max(dot(n, H), 0.), mix(900., 160., smoothstep(200., 3500., L))); c += uCorSol * bri * s * mix(1.4, .5, smoothstep(200., 3500., L));
      float esp = smoothstep(-7. - 3. * sin(t * .6 + p.x * .05), 1., h + (b.b - .5) * 9.) * smoothstep(.32, .62, b.b * .6 + d0.b * .4 + .12 * smoothstep(-3., 1., h)); esp *= mix(.12, 1., smoothstep(.42, .6, texture2D(uOndas, p / 37. - t * .004).b * .5 + b.b * .5)); float junto = smoothstep(-13., -.5, h + (a.b - .5) * 12. + 2. * sin(t * .8 + p.x * .06 + p.y * .04)), graos = texture2D(uOndas, p / 43. + t * .006).b * .5 + d0.b * .3 + texture2D(uOndas, p.yx / 6.7).b * .2 * smoothstep(700., 200., L) + .1 * smoothstep(200., 700., L); esp = max(esp, smoothstep(.0, .13, graos - mix(.86, .4, junto)) * smoothstep(0., .25, junto) * .85); esp = max(esp, smoothstep(.72, .8, a.b * .55 + b.b * .5) * .35); if (L < 500.) esp *= mix(1., smoothstep(.36, .62, texture2D(uOndas, p / 7.3 + t * .03).b * .6 + texture2D(uOndas, p.yx / 3.1).b * .4), smoothstep(500., 60., L));
      c = mix(c, vec3(.6, .62, .64) * (.55 + uCorSol * .28 * s), esp * .85);
      gl_FragColor = vec4(mix(comAr(c, V, L), ceuBase(normalize(vec3(V.x, .004, V.z))), smoothstep(3500., 15000., L)), 1.); // o mar se perde no céu, sem risco no horizonte
    }` }));
  // a copa são cinco lóbulos. De longe, bolas tortas; de perto, miolo escuro, tronco e tufos de folha recortados
  const LOB = [[0, 0.3, 0, 0.6], [0.52, 0, 0.12, 0.48], [-0.2, -0.05, 0.55, 0.5], [-0.5, 0.08, -0.22, 0.46], [0.18, -0.12, -0.55, 0.44]], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  const montar = (partes) => { const P = [], K = [], Q = [], O = []; for (const [pos, nor, tipo, uv] of partes) { P.push(...pos); O.push(...nor); for (let i = 0; i < pos.length / 3; i += 1) { K.push(tipo); Q.push(...(uv ? uv.slice(i * 2, i * 2 + 2) : [0.5, 0.5])); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(O, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Q, 2)); g.setAttribute('aTipo', new THREE.Float32BufferAttribute(K, 1)); return g; };
  const bolas = (det, tam) => { const P = [], O = []; LOB.forEach(([x, y, z, r], l) => { const p = new THREE.IcosahedronGeometry(1, det).attributes.position; for (let i = 0; i < p.count; i += 1) { A.fromBufferAttribute(p, i); const k = r * tam * (0.85 + 0.3 * dado(Math.round(A.x * 9) + l * 40, Math.round(A.y * 9), Math.round(A.z * 9))); B.set(x, y, z).multiplyScalar(0.9).addScaledVector(A, 0.8).normalize(); P.push(x + A.x * k, y + A.y * k * 0.9, z + A.z * k); O.push(B.x, B.y, B.z); } }); return [P, O]; };
  const tufos = [], uvs = [], nos = [];
  LOB.forEach(([lx, ly, lz, lr], l) => { const Q = l ? 10 : 13; for (let i = 0; i < Q; i += 1) { // espalhados em cada lóbulo, cada um virado para um lado
    const o = l * 20 + i, y = 1 - 1.6 * (i + 0.5) / Q, a = i * 2.39996 + l, r = Math.sqrt(1 - y * y), k = lr * (0.72 + 0.4 * dado(o, 91)); C.set(Math.cos(a) * r, y, Math.sin(a) * r); const n = C.clone().add(A.set(dado(o, 92) - 0.5, dado(o, 93) - 0.35, dado(o, 94) - 0.5).multiplyScalar(1.6)).normalize(), nn = new THREE.Vector3(lx, ly, lz).multiplyScalar(0.8).addScaledVector(C, 0.8).normalize(); C.multiplyScalar(k); C.x += lx; C.y = C.y * 0.9 + ly; C.z += lz;
    A.set(dado(o, 95) - 0.5, dado(o, 96) - 0.5, dado(o, 97) - 0.5).cross(n).normalize(); B.crossVectors(n, A); const t = 0.34 + 0.16 * dado(o, 98), v = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (const j of [0, 1, 2, 0, 2, 3]) { const [e, f] = v[j]; tufos.push(C.x + (A.x * e + B.x * f) * t, C.y + (A.y * e + B.y * f) * t, C.z + (A.z * e + B.z * f) * t); nos.push(nn.x, nn.y, nn.z); uvs.push(e * 0.5 + 0.5, f * 0.5 + 0.5); }
  } });
  const tr = new THREE.CylinderGeometry(0.06, 0.12, 1.5, 6, 1, true).translate(0, -0.95, 0).toNonIndexed(), copa = montar([[...bolas(0, 1.12), -1]]), copaPerto = montar([[...bolas(0, 0.8), 0], [[...tr.attributes.position.array], [...tr.attributes.normal.array], 2], [tufos, nos, 1, uvs]]);
  const folha = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: 'uniform sampler2D uVida; varying vec2 vVi; ' + SOME + 'attribute float aTipo; varying vec3 vP, vN; varying vec2 vUv; varying vec3 vT; varying float vK; void main() { vec4 pe = modelMatrix * instanceMatrix[3]; vVi = texture2D(uVida, pe.xz / ' + LADO.toFixed(1) + ' + .5).rg; float cresce = mix(.36, 1., vVi.r) + .12 * vVi.g; vec4 p = modelMatrix * instanceMatrix * vec4(position * cresce - vec3(0., (1. - cresce) * 1.1, 0.), 1.); p.y += some(pe.y, pe.xz) - pe.y; vP = p.xyz; vN = normalize(mat3(instanceMatrix) * normal); vK = aTipo; vUv = uv; vec2 i = instanceMatrix[3].xz; vT = vec3(position.y, fract(sin(dot(i, vec2(12.99, 78.23))) * 4375.5), length(position)); gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: `precision highp sampler3D; varying vec3 vP, vN, vT; varying vec2 vUv; varying float vK; varying vec2 vVi; uniform sampler2D uFolha; ${CEU} ${SOL_NA_NUVEM} ${AR}
    void main() { vec3 V = vP - uOlho; float L = length(V); V /= L; vec3 n = normalize(vN); float tom = texture(uCouve, vP / 9.).r, fundo = .75; vec4 f = texture2D(uFolha, vUv);
      if (vK > .5 && vK < 1.5) { if (f.a < mix(.5, .3, smoothstep(60., 400., L))) discard; tom = f.r; fundo = mix(.4, 1.15, f.g) * mix(.6, 1.1, smoothstep(.55, 1.15, vT.z)); } else if (vK < .5 && vK > -.5) fundo = mix(.3, .62, smoothstep(-.2, .5, vT.x));
      vec3 c = mix(mix(vec3(.02, .042, .012), vec3(.034, .048, .012), vT.y), mix(vec3(.066, .086, .024), vec3(.13, .102, .03), vT.y * vT.y * vT.y), tom); c = mix(mix(vec3(.05, .034, .016), vec3(.17, .115, .05), tom), c, vVi.r); if (vVi.g > .01 && fract(vT.y * 7.3) < .55) c = mix(c, mix(vec3(.3, .05, .12), vT.y < .5 ? vec3(.85, .34, .5) : vec3(.8, .66, .7), tom), vVi.g * .9); if (vK > 1.5) { c = vec3(.09, .06, .04); fundo = .8; }
      float s = mix(.3, 1., solAli(vP + vec3(0., 4., 0.))), so = dot(n, uSol), alto = smoothstep(-.9, .7, vT.x); fundo *= mix(.45, 1.1, alto);
      c *= uCorSol * 1.15 * (max(so * .75 + .25, 0.) + .55 * pow(max(dot(V, uSol), 0.), 2.)) * s * fundo + mix(vec3(.3, .25, .18), vec3(.55, .6, .7), n.y * .5 + .5) * 1.3 * fundo; gl_FragColor = vec4(comAr(c, V, L), 1.); }` }), M = new THREE.Matrix4(), QT = new THREE.Quaternion(), EY = new THREE.Vector3(0, 1, 0);
  for (const [x, y, z, r] of plantas) { const i = volta(Math.floor((x - X0) / PASSO)), k = volta(Math.floor((z - Z0) / PASSO)), b = blocos.find(o => o.bi === Math.floor(i / BLOCO) && o.bk === Math.floor(k / BLOCO)); if (b) b.plantas.push([perto1(x, b.x), y, perto1(z, b.z), r]); }
  blocos.forEach((s, q) => {
    const l = s.plantas; if (l.length === 0) return; let um = null;
    for (const bloco of s.copias) { const m = new THREE.InstancedMesh(copa, folha, um ? 1 : l.length); if (um) { m.instanceMatrix = um.instanceMatrix; m.count = l.length; m.boundingSphere = um.boundingSphere; } else { l.forEach(([x, y, z, r], i) => m.setMatrixAt(i, M.compose(A.set(x, y + r * 1.15, z), QT.setFromAxisAngle(EY, dado(i, q, 99) * 6.283), B.set(r, r * mix(0.9, 1.45, dado(i, q, 98)), r)))); m.computeBoundingSphere(); um = m; } bloco.userData.mata = m; bloco.add(m); }
  });
  mar.renderOrder = 5; mar.frustumCulled = false; grupo.add(mar);
  // o mundo se repete: cada bloco aparece nas quatro cópias mais próximas
  grupo.userData.seguir = (x, z) => {
    mar.position.set(x, 0, z);
    for (const s of blocos) { const a = perto1(s.x, x), b = perto1(s.z, z), a2 = a + (a > x ? -LADO : LADO), b2 = b + (b > z ? -LADO : LADO); s.copias.forEach((m, i) => { const X = i & 1 ? a2 : a, Z = i & 2 ? b2 : b, d = Math.hypot(Math.max(0, Math.abs(X - x) - s.meio), Math.max(0, Math.abs(Z - z) - s.meio)); m.visible = d < 2850; if (!m.visible) return; m.position.set(X - s.x, 0, Z - s.z); m.geometry = d > 1000 ? m.userData.longe : m.userData.perto; const t = m.userData.mata; if (t) { t.visible = d < 1950; t.geometry = d < 300 ? copaPerto : copa; } }); }
  };
  return grupo;
}
