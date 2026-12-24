// ceu.js — desenha o mundo: fundo (céu, mar, ilhas), nuvens com volume, dragão, brilho e cor final.
import * as THREE from 'three';
import { LADO, NX, NY, NZ, dado } from '../nuvem.js';
import { LADO_VIDA, RAIO } from '../chuva.js';
import { AR, CEU, COR_DO_SOL, SOL, SOL_NA_NUVEM } from './luz.js';
import { criarTerra } from './terra.js';
import { criarBando } from './longe.js';
import { criarCortinas } from './chuva.js';
import { NA_LENTE, criarLente } from './lente.js';
import { criarBaleia } from './baleia.js';
import { criarNinhos } from './ninho.js';
import { criarRisco } from './raio.js';
import { CORES } from './dragao.js';
import { TURMA } from '../amigos.js';

const TELA = 'varying vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
function couveFlor(N = 64) { // bolinhas dentro de bolinhas (Worley), que se repetem nos três eixos
  const d = new Uint8Array(N ** 3), alt = new Float32Array(N ** 3);
  for (const [F, peso, s] of [[4, 0.58, 1], [8, 0.28, 2], [16, 0.14, 3]]) {
    const px = new Float32Array(F ** 3 * 3); for (let i = 0; i < F ** 3 * 3; i += 1) px[i] = dado(i, s, 9);
    const c = N / F;
    for (let k = 0, q = 0; k < N; k += 1) for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1, q += 1) {
      const x = i / c, y = j / c, z = k / c, X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let m = 9;
      for (let e = -1; e < 2; e += 1) for (let f = -1; f < 2; f += 1) for (let g = -1; g < 2; g += 1) { const o = ((X + e + F) % F + F * ((Y + f + F) % F + F * ((Z + g + F) % F))) * 3, a = X + e + px[o] - x, b = Y + f + px[o + 1] - y, h = Z + g + px[o + 2] - z, v = a * a + b * b + h * h; if (v < m) m = v; }
      alt[q] += peso * (1 - Math.min(1, Math.sqrt(m)));
    }
  }
  for (let q = 0; q < d.length; q += 1) d[q] = Math.min(255, Math.max(0, (alt[q] - 0.12) / 0.76 * 255));
  return textura3D(d, N, N, N, THREE.RedFormat, true);
}
function textura3D(d, x, y, z, formato, repeteY) {
  const t = new THREE.Data3DTexture(d, x, y, z); t.format = formato; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapR = THREE.RepeatWrapping; t.wrapT = repeteY ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

export function criarCena(renderer, ceu, chuva, gotas, ninhos) {
  const grade = textura3D(ceu.dados, NX, NY, NZ, THREE.RGBAFormat, false), HF = THREE.HalfFloatType;
  const fogos = Array.from({ length: 8 }, () => new THREE.Vector4());
  const vida = new THREE.DataTexture(chuva.vida, LADO_VIDA, LADO_VIDA); vida.wrapS = vida.wrapT = THREE.RepeatWrapping; vida.magFilter = vida.minFilter = THREE.LinearFilter;
  const u = { uRaio: { value: new THREE.Vector4() }, uNinhos: { value: ninhos.map(() => new THREE.Vector4()) }, uVida: { value: vida }, uChuvas: { value: chuva.chuvas.map(() => new THREE.Vector4()) }, uChuvaY: { value: [0, 0, 0, 0] }, uArco: { value: 0 }, uFogos: { value: fogos }, uGrade: { value: grade }, uCouve: { value: couveFlor() }, uSol: { value: SOL }, uCorSol: { value: COR_DO_SOL }, uOlho: { value: new THREE.Vector3() }, uTempo: { value: 0 }, uInv: { value: new THREE.Matrix4() }, uAntes: { value: new THREE.Matrix4() }, uOlhoAntes: { value: new THREE.Vector3() }, uQuadro: { value: 0 }, uLongeD: { value: 30 }, uPerto: { value: 1 }, uFim: { value: 20000 } };
  const alvo = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false, ...o });
  const leve = o => alvo({ type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, ...o }); // metade do peso, sem transparência
  const mundo = leve({ depthBuffer: true, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }), bicho = alvo({ depthBuffer: true, samples: 4 }), cru = alvo({ count: 3 }), hist = [alvo({ count: 2 }), alvo({ count: 2 })], junto = leve(), brilho = Array.from({ length: 6 }, () => leve()), volta = Array.from({ length: 5 }, () => leve());
  for (const t of cru.textures) { t.minFilter = t.magFilter = THREE.NearestFilter; }
  Object.assign(u, { uMundo: { value: mundo.texture }, uZ: { value: mundo.depthTexture }, uBicho: { value: bicho.texture }, uCru0: { value: cru.textures[0] }, uCru1: { value: cru.textures[1] }, uCru2: { value: cru.textures[2] }, uHist0: { value: null }, uHist1: { value: null }, uNuv0: { value: null }, uNuv1: { value: null }, uJunto: { value: junto.texture }, uFonte: { value: null }, uMais: { value: null }, uPx: { value: new THREE.Vector2() }, uBrilho: { value: volta[0].texture } });
  const lente = criarLente(gotas); Object.assign(u, { uVidro: { value: lente.vidro }, uGrossas: { value: lente.grossas }, uMacia: { value: brilho[1].texture }, uAgua: { value: 0 }, uSolNaTela: { value: new THREE.Vector2(0, 1) }, uBrilhoNaTela: { value: new THREE.Vector3() } }); const solTela = new THREE.Vector3();

  const fundo = criarTerra(u), tri = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const cortinas = criarCortinas(u), RAIO_DA_TELA = 'uniform mat4 uInv; vec3 raio(vec2 v) { vec4 a = uInv * vec4(v * 2. - 1., 1., 1.); return normalize(a.xyz / a.w - uOlho); }';
  const mCeu = new THREE.ShaderMaterial({ uniforms: u, depthWrite: false, vertexShader: TELA.replace('0., 1.)', '1., 1.)'), fragmentShader: `precision highp sampler3D; varying vec2 vUv; ${CEU} ${RAIO_DA_TELA} void main() { gl_FragColor = vec4(ceuInteiro(raio(vUv)), 1.); }` });
  const domo = new THREE.Mesh(tri, mCeu); domo.frustumCulled = false; domo.renderOrder = 10; fundo.add(domo); const bando = criarBando(fundo, u), baleia = criarBaleia(fundo, u), casas = criarNinhos(fundo, u, ninhos, ninhos.map((_, i) => CORES[TURMA.find(a => a.ninho === i).cor])), risco = criarRisco(u);

  const passe = (fragmentShader, extra = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: extra.glslVersion ? TELA.replace('varying', 'out') : TELA, fragmentShader, depthTest: false, depthWrite: false, ...extra });
  const mNuvem = passe(/* glsl */`precision highp sampler3D; in vec2 vUv; layout(location = 0) out vec4 oLonge; layout(location = 1) out vec4 oPerto; layout(location = 2) out vec4 oFundo;
    uniform sampler2D uZ; uniform float uQuadro, uLongeD, uTempo, uPerto, uFim; uniform vec4 uFogos[8], uChuvas[4], uNinhos[3], uRaio; uniform float uChuvaY[4]; ${CEU} ${SOL_NA_NUVEM} ${AR} ${RAIO_DA_TELA}
    vec4 celula(vec3 p) { return texture(uGrade, (p - GO) / GT); }
    float detalhe(vec3 p, float g, float t) { // o relevo de couve-flor come a borda da nuvem
      vec3 w = p + vec3(uTempo * 1.6, -uTempo * .5, 0.); float n = texture(uCouve, w / 330.).r * .55 + texture(uCouve, w / 104. + .31).r * .3; n += t < 1100. ? texture(uCouve, w / 33. + .7).r * .15 : .075; if (t < 320.) n += (texture(uCouve, w / 11.5 + .2).r - .5) * .13 * smoothstep(340., 90., t); n = smoothstep(.12, .86, n);
      return clamp((g - (1. - n) * .95) / (.05 + .1 * smoothstep(200., 2500., t)), 0., 1.) * smoothstep(.1, .3, g); }
    float fase(float c, float g) { return (1. - g * g) / pow(1. + g * g - 2. * g * c, 1.5); }
    void main() {
      vec3 d = raio(vUv); vec2 z = vec2(texture(uZ, vUv).r); float zz = z.x * 2. - 1.; vec4 q = uInv * vec4(vUv * 2. - 1., zz, 1.); float Lf = z.x >= .999999 ? 9000. : length(q.xyz / q.w - uOlho);
      float a = (GO.y - uOlho.y) / d.y, b = (GO.y + GT.y - uOlho.y) / d.y, t0 = max(min(a, b), 0.), t1 = min(max(a, b), min(Lf, 7600.)); if (uOlho.y > GO.y && uOlho.y < GO.y + GT.y) t0 = 0.;
      oLonge = vec4(0., 0., 0., 1.); oPerto = vec4(0., 0., 0., 1.); oFundo = vec4(3000.); if (t1 <= t0) return;
      float c = dot(d, uSol), j = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * mod(uQuadro, 64.), vec2(.06711056, .00583715))));
      float f0 = mix(fase(c, .8), fase(c, -.25), .5), f1 = mix(fase(c, .45), fase(c, -.12), .5), f2 = 1.;
      float T = 1., t = t0, somaD = 0., somaP = 0., passo = 6.; vec3 S = vec3(0.); bool passou = false; bool comeco = true;
      for (int i = 0; i < 132; i++) {
        if (t >= t1 || T < .012) break;
        if (!passou && t > uLongeD) { oPerto = vec4(S, T); S = vec3(0.); T = 1.; passou = true; }
        vec3 p = uOlho + d * t; vec4 g = celula(p); float minimo = 5.5 + t * .0105;
        if (g.r < .015) { float pula = max(minimo * 1.3, (g.b * 63.75 - 1.6) * 10.4); pula = min(pula, 110. + t * .05) * (.68 + .32 * fract(j + float(i) * .618)); if (comeco) { pula *= .35 + .65 * j; comeco = false; }
          S += T * uCorSol * g.g * pula * (.000005 + .0000022 * f0) ; t += pula; continue; } // o ar também acende: são os raios de sol
        passo = minimo; if (comeco) { t += passo * j; comeco = false; continue; }
        float x = detalhe(p, g.r, t);
        if (x > .003) {
          float perto = detalhe(p + uSol * 9., celula(p + uSol * 9.).r, max(t, 320.)) * 14. + (T < .3 ? x * 22. : detalhe(p + uSol * 26., celula(p + uSol * 26.).r, 1e4) * 22.) + (T < .3 ? celula(p + uSol * 62.).r * 32. : detalhe(p + uSol * 62., celula(p + uSol * 62.).r, 1e4) * 40.); // lá no fundo da nuvem a conta é mais simples: quase não se vê
          float tau = perto * .06 + -log(max(g.g, .003)) * 1.0;
          float luz = exp(-tau) * (.5 + min(f0, 4.) * .42), difusa = .13 * exp(-tau * .32) * f1 + .035 * exp(-tau * .1) * f2;
          luz *= mix(.6, 1., 1. - exp(-x * 3.5 - perto * .05));
          float h = clamp((p.y - 130.) / 520., 0., 1.); float acima = detalhe(p + vec3(0., 17., 0.), celula(p + vec3(0., 17., 0.)).r, max(t, 320.)); float cova = 1.32 - .85 * acima; vec3 amb = mix(vec3(.075, .075, .095), vec3(.17, .235, .37), sqrt(g.a) * (.35 + .65 * h)) * (.35 + .65 * g.a) * mix(1., .55, clamp(perto / 60., 0., 1.)) * cova + vec3(.05, .033, .02);
          vec3 cor = (uCorSol * vec3(1.07, .91, .74) * luz + mix(uCorSol, vec3(2.9, 3., 3.7), .55) * difusa) * .31 + amb * vec3(.8, .96, 1.36);
          for (int r = 0; r < 4; r++) { float F = uChuvas[r].w; if (F < .01) continue; vec2 e = p.xz - uChuvas[r].xy; e -= ${LADO.toFixed(1)} * floor(e / ${LADO.toFixed(1)} + .5); F *= smoothstep(1.3, .6, length(e) / uChuvas[r].z) * smoothstep(420., 120., p.y - uChuvaY[r]); cor *= mix(vec3(1.), vec3(.3, .33, .42), F); } // nuvem de chuva: escura e azulada
          if (uRaio.w > .01) { vec3 v = p - uRaio.xyz; float r2 = dot(v * vec3(1., 1.3, 1.), v); cor += vec3(3.4, 3.9, 6.2) * uRaio.w * (exp(-r2 / 4200.) * 1.7 + exp(-r2 / 30000.) * .34) * cova * cova * (.4 + .6 * exp(-x * 2.)); } // relâmpago por dentro
          for (int k = 0; k < 3; k++) { if (uNinhos[k].w < .01) continue; vec3 v = p - uNinhos[k].xyz; float r2 = dot(v, v); if (r2 < 90000.) cor += vec3(4.6, 1.75, .3) * uNinhos[k].w * (exp(-r2 / 22000.) * 2.1 + exp(-r2 / 3000.)) * (1. - r2 / 90000.) * cova * (.5 + .7 * exp(-x * 1.6)) * mix(1., .35, clamp((t - 300.) / 1300., 0., 1.)); } // o ninho brilha lá dentro
          for (int f = 0; f < 8; f++) { float F = uFogos[f].w; if (F < .01) continue; vec3 v = uFogos[f].xyz - p; float d2 = dot(v, v); if (d2 > 34000.) continue; float e = exp(-d2 / 1900.); if (f > 0) { float r = sqrt(d2) + (cova - .9) * 15.; e = 1. - smoothstep(38., 64., r); e *= .1 + .9 * smoothstep(.7, .25, g.r); } float q = F * e, quente = min(1., q * 1.25); cor = mix(cor, dot(cor, vec3(.33)) * vec3(.8, .52, .36), min(.95, q * 2.6)); cor *= 1. - min(.8, q * 1.2); cor += (mix(mix(vec3(1.5, .1, .05), vec3(4.6, .8, .07), smoothstep(0., .5, quente)), vec3(10., 4.2, .7), smoothstep(.45, 1., quente)) + vec3(5., 3.4, 1.2) * max(0., q - .95)) * q * (.4 + .6 * exp(-x * 2.5)) * cova * cova * 1.25; } // fogo por dentro da nuvem
          float ext = x * .11, k = exp(-ext * passo); S += T * cor * (1. - k); somaD += T * (1. - k) * t; somaP += T * (1. - k); T *= k;
        }
        t += passo * mix(1.5, 1., step(.003, x)) * (.8 + .4 * fract(j + float(i) * .618));
      }
      if (!passou) { oPerto = vec4(S, T); if (t1 <= uLongeD || T < .012) { oFundo = vec4(max(somaD / max(somaP, 1e-3), 1.)); return; } S = vec3(0.); T = 1.; }
      float D = somaP > .001 ? somaD / somaP : 1800.; float ar = (1. - exp(-max(D - 250., 0.) / 5200.)) * .92; vec3 hz = ceuBase(normalize(vec3(d.x, .035, d.z))) * vec3(.6, .66, .76); S = mix(S, hz * (1. - T), ar * step(.001, somaP));
      if (T < .012) T = 0.; oLonge = vec4(S, T); oFundo = vec4(D);
    }`, { glslVersion: THREE.GLSL3 });
  const mTempo = passe(/* glsl */`in vec2 vUv; layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; uniform sampler2D uCru0, uCru1, uCru2, uHist0, uHist1, uZ; float lado[9]; uniform mat4 uAntes; uniform vec2 uPx; uniform float uQuadro; uniform vec3 uOlho; ${RAIO_DA_TELA}
    vec4 calma(sampler2D c, sampler2D h, vec2 ant, bool vale) { ivec2 p = ivec2(gl_FragCoord.xy), M = textureSize(c, 0) - 1; vec4 m1 = vec4(0.), m2 = vec4(0.), eu = texelFetch(c, p, 0), bl = vec4(0.); float n = 0., nb = 0.;
      for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) { vec4 v = texelFetch(c, clamp(p + ivec2(i, j), ivec2(0), M), 0); float w = lado[(i + 1) * 3 + j + 1], b = w * (i == 0 ? 2. : 1.) * (j == 0 ? 2. : 1.); m1 += v * w; m2 += v * v * w; n += w; bl += v * b; nb += b; }
      bl /= nb; m2 /= n;
      m1 /= n; vec4 s = sqrt(max(m2 - m1 * m1, 0.)) * 1.5 + .004; if (!vale) return bl; return mix(clamp(texture(h, ant), m1 - s, m1 + s), mix(eu, bl, .5), .075); }
    void main() { vec2 S = vec2(textureSize(uCru0, 0)); float z0 = min(1. / max(1. - texture(uZ, gl_FragCoord.xy / S).r, 1e-7), 4000.); for (int i = 0; i < 9; i++) lado[i] = abs(min(1. / max(1. - texture(uZ, (gl_FragCoord.xy + vec2(i / 3 - 1, i % 3 - 1)) / S).r, 1e-7), 4000.) - z0) < z0 * .3 ? 1. : 0.; // só mistura vizinhos do mesmo lado da silhueta
      float D = 0., nD = 0.; for (int i = -2; i < 3; i++) for (int j = -2; j < 3; j++) { float w = float((3 - abs(i)) * (3 - abs(j))); D += w / max(texelFetch(uCru2, clamp(ivec2(gl_FragCoord.xy) + ivec2(i, j), ivec2(0), textureSize(uCru2, 0) - 1), 0).r, 1.); nD += w; } D = nD / D; // média macia: com a distância do mais perto, a borda da nuvem nova saía quadriculada
      vec3 p = uOlho + raio(vUv) * D; vec4 a = uAntes * vec4(p, 1.); vec2 v = a.xy / a.w * .5 + .5; bool vale = uQuadro > .5 && a.w > 0. && all(greaterThan(v, vec2(0.))) && all(lessThan(v, vec2(1.)));
      o0 = calma(uCru0, uHist0, v, vale); o1 = calma(uCru1, uHist1, v, vale); }`, { glslVersion: THREE.GLSL3 });
  const BIC = /* glsl */`vec4 fina(sampler2D t, vec2 v) { vec2 s = vec2(textureSize(t, 0)), p = v * s - .5, f = fract(p); p -= f; vec4 n = vec4(1., 2., 3., 4.) - f.xxxx, q = n * n * n; float a = q.x, b = q.y - 4. * q.x, c = q.z - 4. * q.y + 6. * q.x; vec4 X = vec4(a, b, c, 6. - a - b - c) / 6.; n = vec4(1., 2., 3., 4.) - f.yyyy; q = n * n * n; a = q.x; b = q.y - 4. * q.x; c = q.z - 4. * q.y + 6. * q.x; vec4 Y = vec4(a, b, c, 6. - a - b - c) / 6.;
      vec4 o = p.xxyy + vec4(-.5, 1.5, -.5, 1.5), w = vec4(X.xz + X.yw, Y.xz + Y.yw); o += vec4(X.yw, Y.yw) / w; o *= vec4(1. / s.x, 1. / s.x, 1. / s.y, 1. / s.y); float sx = w.x / (w.x + w.y), sy = w.z / (w.z + w.w);
      vec4 suave = mix(mix(texture2D(t, o.yw), texture2D(t, o.xw), sx), mix(texture2D(t, o.yz), texture2D(t, o.xz), sx), sy), seca = texture2D(t, v); return max(seca + (seca - suave) * .55, 0.); }`;
  const mJunta = passe(`precision highp sampler3D; varying vec2 vUv; uniform sampler2D uMundo, uNuv0, uNuv1, uBicho, uZ; uniform vec3 uOlho, uSol; uniform float uArco, uTempo; uniform vec4 uRaio, uNinhos[3]; uniform sampler3D uCouve; ${BIC} ${RAIO_DA_TELA} float fundura(vec2 v) { return min(1. / max(1. - texture2D(uZ, v).r, 1e-7), 4000.); }
    vec4 naBeirada(sampler2D t, vec2 v) { // na silhueta da pedra, usa a nuvem calculada do mesmo lado dela: sem contorno claro
      vec2 s = vec2(textureSize(t, 0)), b = floor(v * s - .5); float z = fundura(v), menor = 1e9, maior = 0.; vec4 c = vec4(0.);
      for (int i = 0; i < 4; i++) { vec2 q = (b + vec2(i % 2, i / 2) + .5) / s; float d = abs(fundura(q) - z) / z; maior = max(maior, d); if (d < menor) { menor = d; c = texture2D(t, q); } }
      return maior > .25 ? c : fina(t, v); }
    void main() { vec4 l = naBeirada(uNuv0, vUv), p = texture2D(uNuv1, vUv), b = texture2D(uBicho, vUv); l.a = min(l.a, 1.); vec3 m = texture2D(uMundo, vUv).rgb; m *= mix(min(1., 2.5 / max(max(m.r, m.g), 1e-3)), 1., l.a * l.a); vec3 c = m * l.a + l.rgb; if (uArco > .01) { // arco-íris: de costas para o sol, a 42 graus; o de fora é fraco e ao contrário
        vec3 d = raio(vUv); float g = degrees(acos(clamp(dot(d, -uSol), -1., 1.))), k = (g - 39.6) / 3.2, k2 = (54.5 - g) / 4.4; vec3 f = vec3(0.); if (k > 0. && k < 1.) f = clamp(1.5 - abs(4. * (1. - k) - vec3(.55, 1.7, 3.)), 0., 1.) * smoothstep(0., .16, k) * smoothstep(1., .84, k); if (k2 > 0. && k2 < 1.) f = clamp(1.5 - abs(4. * (1. - k2) - vec3(.55, 1.7, 3.)), 0., 1.) * .3 * smoothstep(0., .2, k2) * smoothstep(1., .8, k2);
        c += (f * vec3(1.05, .78, .95) * .42 + .025 * smoothstep(39.6, 36., g)) * uArco * smoothstep(-.12, .03, d.y); }
      c = c * (1. - b.a) + b.rgb; c = c * min(p.a, 1.) + p.rgb; c *= 1. + uRaio.w * vec3(.28, .32, .46);
      { vec3 d = raio(vUv); for (int k = 0; k < 3; k++) { if (uNinhos[k].w < .01) continue; vec3 v = uNinhos[k].xyz - uOlho; float D = length(v), o = dot(d, v) / D; if (o < .8 || fundura(vUv) * 2. < D * .8) continue; vec3 q = d * D / max(o, .1) - v; float r = length(q); vec3 e = q / max(r, 1.); // farol do ninho: miolo dourado e raios que giram devagar
        float raios = texture(uCouve, e * .42 + vec3(0., uTempo * .02, float(k) * .3)).r, f = uNinhos[k].w * smoothstep(1500., 500., D) * smoothstep(70., 190., D); c += vec3(2.1, 1.02, .24) * f * (exp(-r / 15.) * 1.9 + exp(-r / 46.) * (.22 + 1.1 * smoothstep(.36, .74, raios))) * (1. - b.a) * min(p.a, 1.); } } gl_FragColor = vec4(c, 1.); }`);
  const mDesce = passe('varying vec2 vUv; uniform sampler2D uFonte; uniform vec2 uPx; void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec3 v = min(texture2D(uFonte, vUv + (vec2(i % 2, i / 2) * 2. - 1.) * uPx).rgb, vec3(40.)); c += v / (1. + .12 * max(v.r, max(v.g, v.b))); } gl_FragColor = vec4(c * .25, 1.); }');
  const mSobe = passe('varying vec2 vUv; uniform sampler2D uFonte, uMais; uniform vec2 uPx; void main() { vec3 c = texture2D(uFonte, vUv).rgb * 4.; for (int i = 0; i < 4; i++) { vec2 e = vec2(i % 2, i / 2) * 2. - 1.; c += texture2D(uFonte, vUv + e * uPx).rgb + texture2D(uFonte, vUv + vec2(i < 2 ? e.x : 0., i < 2 ? 0. : e.y) * uPx * 1.).rgb * 2.; } gl_FragColor = vec4(c / 16. * .82 + texture2D(uMais, vUv).rgb, 1.); }');
  const mFinal = passe(/* glsl */`varying vec2 vUv; uniform sampler2D uJunto, uBrilho, uMacia, uVidro, uGrossas; uniform float uTempo, uAgua; uniform vec2 uSolNaTela; uniform vec3 uBrilhoNaTela; ${NA_LENTE}
    void main() { vec3 c = texture2D(uJunto, vUv).rgb; if (uAgua > 0.) c = naLente(c, vUv); c = mix(c, texture2D(uBrilho, vUv).rgb / 5.2, .13); vec2 q = vUv - .5; c *= 1. - dot(q, q) * .55;
      float l = dot(c, vec3(.2126, .7152, .0722)); c = max(mix(vec3(l), c, 1.05), 0.); c *= mix(vec3(.93, .98, 1.1), vec3(1.03, 1., .96), smoothstep(.0, .55, l)); gl_FragColor = vec4(c * .98, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * gl_FragColor.rgb * (3. - 2. * gl_FragColor.rgb), .22);
      gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy + fract(uTempo) * 61., vec2(12.9898, 78.233))) * 43758.5453) - .5) * .012; }`, { toneMapped: true });

  const camera0 = new THREE.PerspectiveCamera(), cam2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), folha = new THREE.Mesh(tri), cena2 = new THREE.Scene(); folha.frustumCulled = false; cena2.add(folha);
  const passar = (m, para) => { folha.material = m; renderer.setRenderTarget(para); renderer.render(cena2, cam2); };
  const VP = new THREE.Matrix4(); let q = 0, limpar = true, aquece = 3;

  // a luz que rodeia o dragão: céu em cima, mar embaixo e paredes de nuvem dos lados
  const forno = new THREE.PMREMGenerator(renderer), cenaLuz = new THREE.Scene();
  cenaLuz.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), new THREE.ShaderMaterial({ uniforms: { ...u, uOlho: { value: new THREE.Vector3() } }, side: THREE.BackSide, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `precision highp sampler3D; varying vec3 vD; ${CEU} void main() { vec3 d = normalize(vD); vec3 c = ceuBase(vec3(d.x, max(d.y, .0), d.z)); float s = max(dot(d, uSol), 0.); c = mix(c, vec3(.03, .055, .075) + vec3(.2, .12, .06) * s, smoothstep(.0, -.3, d.y)); float n = texture(uCouve, d * .35 + .2).r; float p = smoothstep(.35, .6, n + .1) * smoothstep(.75, .35, d.y) * smoothstep(-.55, -.1, d.y); c = mix(c, mix(vec3(.27, .27, .32), vec3(1.5, 1.05, .7), .35 * n + .4 * s * s), p * .8); gl_FragColor = vec4(c, 1.); }` })));
  const ambiente = forno.fromScene(cenaLuz, 0, 0.1, 100).texture; forno.dispose();

  // só as fatias da nuvem que mudaram vão para a placa de vídeo
  function subir() {
    const t = renderer.properties.get(grade).__webglTexture; if (!t) return; const gl = renderer.getContext(), st = renderer.state, m = ceu.mudou, n = NX * NY * 4; let ligado = false;
    for (let k = 0; k < NZ; k += 1) {
      if (!m[k]) continue; let f = k; while (f < NZ && m[f]) { m[f] = 0; f += 1; }
      if (!ligado) { ligado = true; st.activeTexture(gl.TEXTURE0); st.bindTexture(gl.TEXTURE_3D, t); const p = (a, b) => (st.pixelStorei ? st.pixelStorei(a, b) : gl.pixelStorei(a, b)); p(gl.UNPACK_FLIP_Y_WEBGL, false); p(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); p(gl.UNPACK_ALIGNMENT, 1); }
      gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, k, NX, NY, f - k, gl.RGBA, gl.UNSIGNED_BYTE, ceu.dados.subarray(k * n, f * n)); k = f - 1;
    }
  }

  return {
    u, cortinas, grade, ambiente, bando, baleia, casas, risco, fundo, fogos,
    tamanho(l, a, nuvens) { // nuvens: fração da altura da tela em que elas são calculadas
      for (const t of [mundo, bicho, junto]) t.setSize(l, a); const nl = Math.ceil(l * nuvens), na = Math.ceil(a * nuvens); cru.setSize(nl, na); hist.forEach(h => h.setSize(nl, na));
      let w = l, h = a; brilho.forEach((b, i) => { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); b.setSize(w, h); volta[i]?.setSize(w, h); }); limpar = true;
    },
    /** Compila o desenho de um bicho novo sem travar o jogo. */
    async aquecer(o) { const t = renderer.getRenderTarget(); renderer.setRenderTarget(mundo); const p = renderer.compileAsync(o, camera0, fundo); renderer.setRenderTarget(t); await p; },
    vidro(l, a) { lente.tamanho(l, a); }, // tamanho próprio: a água não some quando a nitidez muda
    desenhar(camera, cenaBicho, distancia, tempo) {
      camera.updateMatrixWorld(); subir(); chuva.chuvas.forEach((c, i) => { u.uChuvas.value[i].set(c.x, c.z, RAIO, c.f); u.uChuvaY.value[i] = c.y; }); u.uArco.value = chuva.arco; cortinas.visible = aquece > 0 || chuva.chuvas.some(c => c.f > 0.01); aquece -= 1; // nos primeiros quadros ela é desenhada vazia, para não travar na primeira chuva
      if (chuva.mudou) { chuva.mudou = false; vida.needsUpdate = true; } fundo.userData.seguir(camera.position.x, camera.position.z); VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); u.uInv.value.copy(VP).invert(); u.uOlho.value.copy(camera.position); u.uTempo.value = tempo; u.uLongeD.value = distancia; u.uQuadro.value = limpar ? 0 : u.uQuadro.value % 4096 + 1; limpar = false;
      renderer.setRenderTarget(mundo); renderer.render(fundo, camera);
      renderer.setRenderTarget(bicho); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(cenaBicho, camera);
      const sombras = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
      passar(mNuvem, cru); const antes = hist[q], agora = hist[1 - q]; q = 1 - q; u.uHist0.value = antes.textures[0]; u.uHist1.value = antes.textures[1]; passar(mTempo, agora); u.uNuv0.value = agora.textures[0]; u.uNuv1.value = agora.textures[1]; u.uAntes.value.copy(VP);
      passar(mJunta, junto);
      let f = junto; for (const b of brilho) { u.uFonte.value = f.texture; u.uPx.value.set(0.5 / b.width, 0.5 / b.height); passar(mDesce, b); f = b; }
      for (let i = 4; i >= 0; i -= 1) { u.uFonte.value = f.texture; u.uMais.value = brilho[i].texture; u.uPx.value.set(1 / f.width, 1 / f.height); passar(mSobe, volta[i]); f = volta[i]; }
      u.uAgua.value = lente.desenhar(renderer, tempo); solTela.copy(SOL).transformDirection(camera.matrixWorldInverse); u.uSolNaTela.value.set(solTela.x, Math.max(solTela.y, 0.12)).normalize(); { const l = 0.25 + 0.75 * Math.max(0, -solTela.z); u.uBrilhoNaTela.value.set(2.6, 2.1, 1.6).multiplyScalar(l); }
      passar(mFinal, null); renderer.shadowMap.autoUpdate = sombras;
    },
  };
}
