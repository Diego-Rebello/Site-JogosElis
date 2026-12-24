// dragao.js — carrega o dragão esculpido (forja/), veste a pele e bate as asas. Um esqueleto só para tudo.
import * as THREE from 'three';
import { escamas, placas, veias } from './texturas.js';

const TIPOS = { q16: Int16Array, s8: Int8Array, u8: Uint8Array, f32: Float32Array, u32: Uint32Array };
export const CORES = {
  safira: { dorso: 0x1a2f55, lado: 0x3a5c88, barriga: 0xa38c73, asa: 0x855d4c, brilho: 0xffa262, olho: 0xffb02e },
  esmeralda: { dorso: 0x123f33, lado: 0x2f7d5a, barriga: 0xb3a878, asa: 0x5f8a55, brilho: 0xd8ff7a, olho: 0xffd23a },
  rubi: { dorso: 0x4d1218, lado: 0x9a3328, barriga: 0xc09a70, asa: 0x9c4a30, brilho: 0xff8a3c, olho: 0x9fe8ff },
  coral: { dorso: 0x8a3b2c, lado: 0xd98055, barriga: 0xf0d2a4, asa: 0xd28a63, brilho: 0xffc07a, olho: 0x4fc3d9 },
  lua: { dorso: 0x8c93ad, lado: 0xc9cfe0, barriga: 0xf2e9dc, asa: 0xa9a3c4, brilho: 0xffd6e8, olho: 0x7fb2ff },
  ametista: { dorso: 0x38215c, lado: 0x7550a3, barriga: 0xc9a9b4, asa: 0x9a5f94, brilho: 0xff9ad0, olho: 0xffe36b },
};

function abrirArquivo(buf) {
  const t = new DataView(buf).getUint32(0, true), cab = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, t))), ini = 4 + t, geos = {};
  for (const [nome, m] of Object.entries(cab.malhas)) {
    const g = new THREE.BufferGeometry(), a = k => new TIPOS[m[k].t](buf, ini + m[k].de, m[k].n);
    const p = a('pos'), n = p.length / 4, f = new Float32Array(n * 3); for (let i = 0; i < n; i += 1) for (let e = 0; e < 3; e += 1) f[i * 3 + e] = p[i * 4 + e] / 32767 * cab.lim;
    g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setAttribute('normal', new THREE.BufferAttribute(a('nor'), 4, true));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(a('oss'), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(a('pes'), 4, true)); g.setIndex(new THREE.BufferAttribute(a('idx'), 1));
    if (m.uv) g.setAttribute('uv', new THREE.BufferAttribute(a('uv'), 2));
    for (const [k, novo] of [['info', 'aInfo'], ['tom', 'aTom'], ['cor', 'aCor'], ['ao', 'aAo']]) if (m[k]) g.setAttribute(novo, new THREE.BufferAttribute(a(k), 4, true));
    if (m.infla) g.setAttribute('aInfla', new THREE.BufferAttribute(a('infla'), 4));
    geos[nome] = g;
  }
  return { ossos: cab.ossos, geos };
}

const RUIDO = /* glsl */`
float dado3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float ruido3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(dado3(i), dado3(i + vec3(1,0,0)), f.x), mix(dado3(i + vec3(0,1,0)), dado3(i + vec3(1,1,0)), f.x), f.y), mix(mix(dado3(i + vec3(0,0,1)), dado3(i + vec3(1,0,1)), f.x), mix(dado3(i + vec3(0,1,1)), dado3(i + vec3(1,1,1)), f.x), f.y), f.z); }
/** Relevo a partir da inclinação guardada na textura, sem precisar de tangente na malha. */
vec3 comRelevo(vec3 n, vec2 uv, vec2 g) { vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(uv), s1 = dFdy(uv); vec3 a = cross(q1, n), b = cross(n, q0); vec3 T = a * s0.x + b * s1.x, B = a * s0.y + b * s1.y; float d = max(dot(T, T), dot(B, B)); float k = d == 0. ? 0. : inversesqrt(d); return normalize(T * (g.x * k) + B * (g.y * k) + n); }`;
/** Fio de luz na beirada, do lado do sol: solta o bicho do fundo. Vale o quanto de sol chega nele (uLuz). */
const CONTORNO = /* glsl */`
        #if NUM_DIR_LIGHTS > 0
        { vec3 v = normalize(vViewPosition); float b = pow(1. - saturate(dot(normal, v)), 3.2), s = saturate(.42 + .58 * dot(normal, directionalLights[0].direction)) * saturate(.75 - .5 * dot(v, directionalLights[0].direction));
          reflectedLight.directDiffuse += directionalLights[0].color * (diffuseColor.rgb * .55 + .035) * b * s * uBorda; }
        #endif`;
const base = extra => ({ metalness: 0, roughness: 0.6, envMapIntensity: 1, ...extra });

function materialDaPele(u) {
  const m = new THREE.MeshStandardMaterial(base({ roughness: 0.55 }));
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aInfo, aTom; varying vec4 vInfo, vTom; varying vec2 vE; varying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvInfo = aInfo; vTom = aTom; vE = uv; vR = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D uEscamas, uPlacas; uniform vec3 uDorso, uLado, uBarriga; varying vec4 vInfo, vTom; varying vec2 vE; varying vec3 vR; float altura, ventre, molhado; vec4 esc, pla, det;`)
      .replace('#include <normal_pars_fragment>', `#include <normal_pars_fragment>\n${RUIDO}`)
      .replace('#include <map_fragment>', /* glsl */`
        ventre = vInfo.z; float forca = vInfo.y;
        esc = texture2D(uEscamas, vE / 8.); pla = texture2D(uPlacas, vec2(vE.x / 9., vE.y / 14.)); det = texture2D(uEscamas, vE / 2.35 + .37);
        altura = mix(mix(.6, esc.a, forca), pla.a, ventre);
        float n1 = ruido3(vR * 1.3), n2 = ruido3(vR * 5.1 + 7.), n3 = ruido3(vR * 19.);
        float baixo = smoothstep(.34, .78, vTom.r + (n1 - .5) * .22 + (n2 - .5) * .1);
        vec3 c = mix(uDorso, uLado, smoothstep(.08, .5, vTom.r + (n1 - .5) * .3));
        c = mix(c, uBarriga, max(baixo * .85, ventre));
        c *= .72 + .5 * n1 + .22 * (n2 - .5);                                      // manchas largas
        c *= mix(1., .7 + .6 * esc.b, forca * (1. - ventre) * .8);                  // cada escama com seu tom
        float faixa = smoothstep(.62, .8, sin(vR.z * 3.1 + n1 * 5.) * .5 + .5) * (1. - baixo) * (1. - vTom.b); c *= 1. - .34 * faixa;
        c = mix(c * .32, c, smoothstep(.02, .5, altura));                           // o fundo entre as escamas é escuro
        c += uLado * .55 * smoothstep(.72, .98, altura) * (1. - ventre) * forca;    // a quilha gasta é mais clara
        float quina = vInfo.w - .5; c *= 1. + clamp(quina * 1.7, -.5, .55);
        diffuseColor.rgb = c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.66, .47, smoothstep(.35, .85, altura)) + .12 * (ruido3(vR * 7.) - .5); roughnessFactor = mix(roughnessFactor, .5, ventre); { vec3 dn = fwidth(vNormal); roughnessFactor = min(1., sqrt(roughnessFactor * roughnessFactor + min(.18, dot(dn, dn) * .5))); }')
      .replace('#include <normal_fragment_maps>', /* glsl */`{
        vec2 g = (esc.rg * 2. - 1.) * 1.5 * vInfo.y * (1. - ventre) + (pla.rg * 2. - 1.) * 1.25 * ventre * smoothstep(.3, .8, vInfo.y) + (det.rg * 2. - 1.) * .22;
        normal = comRelevo(normal, vE, g); }`)
      .replace('#include <aomap_fragment>', /* glsl */`{ float ao = vInfo.x * mix(.62, 1., smoothstep(0., .55, altura)); reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao * ao; reflectedLight.directSpecular *= mix(.35, 1., ao) * .42; reflectedLight.directDiffuse *= mix(.7, 1., smoothstep(0., .4, vInfo.x)); }${CONTORNO}`.replace('uBorda', '(.35 + .65 * vInfo.x)'));
  };
  return m;
}

function materialDaAsa(u) {
  const m = new THREE.MeshStandardMaterial(base({ side: THREE.DoubleSide, roughness: 0.6 }));
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aInfo, aInfla; uniform float uBojo; varying vec4 vInfo; varying vec2 vE; varying vec3 vR;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(normal + aInfla.xyz * uBojo);')
      .replace('#include <begin_vertex>', 'vec3 transformed = position + vec3(0., aInfla.w * uBojo, 0.); vInfo = aInfo; vE = uv; vR = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uVeias; uniform vec3 uAsa, uBrilho; varying vec4 vInfo; varying vec2 vE; varying vec3 vR; vec4 vei; float osso, fino;')
      .replace('#include <normal_pars_fragment>', `#include <normal_pars_fragment>\n${RUIDO}`)
      .replace('#include <map_fragment>', /* glsl */`
        vei = texture2D(uVeias, vE); osso = exp(-vInfo.x * 9.) ; float ponta = smoothstep(.93, 1., vInfo.y);
        float n1 = ruido3(vR * 1.6), n2 = ruido3(vR * 6.);
        fino = clamp((1. - vei.b * .75) * (1. - osso * .85) * smoothstep(.0, .09, vInfo.x) * (.55 + .6 * vei.a) * (1. - ponta * .5) * (.75 + .4 * n1), 0., 1.);
        float meio = smoothstep(.04, .55, vInfo.x) ; vec3 c = uAsa * (.45 + .6 * vei.a) * (.55 + .8 * n1) * mix(.38, 1.22, meio) * mix(1.12, .8, vInfo.y * .7); c = mix(c, uAsa * vec3(1.35, 1.3, 1.2), smoothstep(.72, .93, vInfo.y) * (1. - vei.b) * .45); c = mix(c, c * vec3(1.25, .82, .62), smoothstep(.35, .8, n2) * .5);
        c = mix(c, uAsa * vec3(.3, .3, .46), clamp(osso * .95 + vei.b * .34 + ponta * .4 + .22 * n2 * (1. - vInfo.y), 0., 1.));
        diffuseColor.rgb = c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = .72 + .15 * vei.a;')
      .replace('#include <normal_fragment_maps>', 'normal = comRelevo(normal, vE, (vei.rg * 2. - 1.) * .62);')
      .replace('#include <lights_fragment_end>', /* glsl */`#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        { // luz que atravessa a pele da asa: acende em laranja quando o sol está do outro lado
          vec3 L = directionalLights[0].direction; float atras = max(0., dot(-normal, L)); float s = 1.;
          #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
          DirectionalLightShadow ds = directionalLightShadows[0]; s = getShadow(directionalShadowMap[0], ds.shadowMapSize, 1., ds.shadowBias - .014, 2.5, vDirectionalShadowCoord[0]);
          #endif
          reflectedLight.directSpecular *= .4; float halo = pow(max(0., dot(normalize(-vViewPosition), L)), 3.);
          vec3 passa = mix(uBrilho * .16, uBrilho * vec3(1.05, 1.12, 1.25), fino) * fino * fino; reflectedLight.directDiffuse += directionalLights[0].color * passa * (atras * .3 + halo * .16) * s;
        }
        #endif`)
      .replace('#include <aomap_fragment>', '{ float ao = mix(.6, 1., smoothstep(0., .35, vInfo.x)); reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectDiffuse += uBrilho * diffuseColor.rgb * fino * fino * .6; /* céu do outro lado */ reflectedLight.indirectSpecular *= ao * .7; }');
  };
  return m;
}
function materialDuro() {
  const m = new THREE.MeshStandardMaterial(base({}));
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aCor, aAo; varying vec4 vCor; varying float vAo; varying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCor = aCor; vAo = aAo.x; vR = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vCor; varying float vAo; varying vec3 vR;').replace('#include <normal_pars_fragment>', `#include <normal_pars_fragment>\n${RUIDO}`)
      .replace('#include <map_fragment>', 'float grao = ruido3(vR * vec3(60., 60., 26.)), grao2 = ruido3(vR * 13.); diffuseColor.rgb = vCor.rgb * (.72 + .36 * grao2 + .22 * grao);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vCor.a + .2 * (grao - .5), .12, 1.);')
      .replace('#include <normal_fragment_maps>', '{ vec3 q = dFdx(-vViewPosition), r = dFdy(-vViewPosition), a = cross(r, normal), b = cross(normal, q); float d = dot(q, a), h = grao * .0035; normal = normalize(abs(d) * normal - sign(d) * (dFdx(h) * a + dFdy(h) * b)); }')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vAo; reflectedLight.indirectSpecular *= vAo * vAo; reflectedLight.directDiffuse *= mix(.65, 1., smoothstep(0., .5, vAo));' + CONTORNO.replace('uBorda', 'vAo'));
  };
  return m;
}
function materialDoOlho(u) {
  const m = new THREE.MeshStandardMaterial(base({ roughness: 0.06, envMapIntensity: 1.6 }));
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uOlho; varying vec2 vE;')
      .replace('#include <map_fragment>', /* glsl */`float r = length(vE) / .86, a = atan(vE.y, vE.x);
        float fio = .5 + .5 * sin(a * 37. + sin(a * 11.) * 3.); vec3 iris = mix(uOlho * vec3(1.15, 1.2, 1.1), uOlho * vec3(.75, .32, .12), smoothstep(.25, .85, r + .12 * (fio - .5)));
        iris *= .75 + .4 * fio; float pupila = smoothstep(1.15, .85, length(vec2(vE.x / .17, vE.y / .5)));
        vec3 c = mix(iris, vec3(.004), pupila); c = mix(c, vec3(.02, .015, .012), smoothstep(.82, .97, r)); diffuseColor.rgb = c;`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * .07;');
  };
  return m;
}

let pinturas = null;
// os .bin estão comprimidos (gzip): o Netlify só comprime sozinho os tipos que conhece, e assim o jogo baixa um terço
const pegar = async (url) => { const b = await (await fetch(url)).arrayBuffer(), v = new Uint8Array(b, 0, 2); return abrirArquivo(v[0] === 31 && v[1] === 139 ? await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b); };
export const carregarDragao = async () => vestir(await pegar(new URL('./dragao.bin', import.meta.url)), 'safira');
/** O molde leve dos dragões amigos. Devolve uma função: cor → dragão novo. A malha e as pinturas são as mesmas para todos. */
export async function carregarAmigos() { const molde = await pegar(new URL('./amigo.bin', import.meta.url)); return cor => vestir(molde, cor, false); }
function vestir({ ossos: lista, geos }, cor, sombra = true) {
  const ossos = lista.map((o) => { const b = new THREE.Bone(); b.name = o.nome; return b; }), raiz = new THREE.Group(), o = {}, repouso = {};
  lista.forEach((d, i) => { const p = d.pai < 0 ? [0, 0, 0] : lista[d.pai].p; ossos[i].position.set(d.p[0] - p[0], d.p[1] - p[1], d.p[2] - p[2]); (d.pai < 0 ? raiz : ossos[d.pai]).add(ossos[i]); o[d.nome] = ossos[i]; repouso[d.nome] = ossos[i].position.clone(); });
  raiz.updateMatrixWorld(true);
  const esq = new THREE.Skeleton(ossos), c = CORES[cor]; pinturas ??= [escamas(), placas(), veias()];
  const u = { uEscamas: { value: pinturas[0] }, uPlacas: { value: pinturas[1] }, uVeias: { value: pinturas[2] }, uBojo: { value: 0 }, uDorso: { value: new THREE.Color(c.dorso) }, uLado: { value: new THREE.Color(c.lado) }, uBarriga: { value: new THREE.Color(c.barriga) }, uAsa: { value: new THREE.Color(c.asa) }, uBrilho: { value: new THREE.Color(c.brilho) }, uOlho: { value: new THREE.Color(c.olho) } };
  const mats = { pele: materialDaPele(u), membrana: materialDaAsa(u), duro: materialDuro(), olhos: materialDoOlho(u) };
  for (const [nome, g] of Object.entries(geos)) { const m = new THREE.SkinnedMesh(g, mats[nome]); m.name = nome; m.frustumCulled = false; m.castShadow = sombra && nome !== 'olhos'; m.receiveShadow = sombra; raiz.add(m); m.bind(esq, new THREE.Matrix4()); }
  return { raiz, ossos: o, repouso, u, pose: criarPose(o, repouso, u) };
}

/**
 * O voo em ossos. `e` = { fase (radianos da batida), forca 0..1 (0 = plana), curva −1..1, sobe −1..1, tempo; recolhe 0..1 (fecha as asas), boca 0..1, olhaX e olhaY (radianos: para onde a cabeça aponta) }.
 * Descer a asa é rápido e com a asa aberta; subir é mais devagar e dobrada. A ponta sempre chega depois do ombro.
 */
function criarPose(o, repouso, u) {
  const { sin, cos } = Math;
  // cada dedo da asa dobra no eixo dele (atravessado ao osso): a pele faz concha, sem vinco
  const eixo = {}; for (const L of ['E', 'D']) for (let i = 0; i < 4; i += 1) { const d = repouso[`dedo${i}b${L}`], t = Math.hypot(d.x, d.z); eixo[L + i] = [-d.z / t, d.x / t]; }
  return (e) => {
    const { forca: f, curva: c, sobe, tempo: t, recolhe: rec = 0, boca = 0, olhaX = 0, olhaY = 0 } = e, F = e.fase + 0.42 * sin(e.fase); // a descida gasta menos tempo que a subida
    const onda = atraso => cos(F - atraso), mole = atraso => { const x = onda(atraso); return x * (0.74 + 0.26 * x); }, subindo = Math.max(0, -sin(F - 0.35)) * f; // cos: +1 asa em cima, −1 embaixo
    for (const [L, k] of [['E', 1], ['D', -1]]) {
      const lado = c * k; // na curva, a asa de dentro recolhe um pouco e desce
      const om = o[`ombro${L}`], co = o[`cotovelo${L}`], pu = o[`pulso${L}`];
      om.rotation.set(-0.1 * f * sin(F) - 0.05 * sobe, k * (-0.1 * subindo + 0.05 * f * sin(F) - 0.35 * rec), k * (0.1 + 0.2 * (1 - f) + 0.56 * f * (onda(0) * 0.6 + mole(0) * 0.4) + 0.1 * f - 0.1 * lado + 0.02 * sin(t * 1.3)));
      co.rotation.set(0, k * (0.3 * subindo + 0.08 * Math.max(0, lado) + 0.75 * rec), k * (-0.05 - 0.06 * (1 - f) + 0.17 * f * mole(0.7) - 0.2 * subindo));
      pu.rotation.set(0, k * (-0.42 * subindo - 0.1 * Math.max(0, lado) - 0.95 * rec), k * (-0.02 - 0.05 * (1 - f) + 0.17 * f * mole(1.05) + 0.06 * subindo + 0.015 * sin(t * 2.1 + k)));
      for (let i = 0; i < 4; i += 1) {
        const [ex, ez] = eixo[L + i], fecha = (i - 1.2) * 0.075 * subindo, dobra = (q, p, a, b, c) => { const v = a * f * mole(p) + b + c; o[`dedo${i}${q}${L}`].rotation.set(ex * v, 0, ez * v); };
        dobra('a', 1.3, 0.1, 0, 0); o[`dedo${i}a${L}`].rotation.y = k * fecha; dobra('b', 1.7, 0.13, -0.03, 0.01 * sin(t * 3.1 + i)); dobra('c', 2.2, 0.16, -0.05, 0.016 * sin(t * 3.7 + i * 1.3));
      }
      o[`coxa${L}`].rotation.set(0.1 * sin(F - 1) * f + 0.06 * sin(t * 0.9 + k) + 0.2, 0, k * 0.05); o[`joelho${L}`].rotation.x = 0.08 * sin(F - 1.5) * f + 0.12 + 0.05 * sin(t * 1.1 + k); o[`tornozelo${L}`].rotation.x = 0.1 * sin(F - 2) * f + 0.06 * sin(t * 1.4 + k * 2); o[`pe${L}`].rotation.x = 0.35 + 0.12 * sin(F - 2.5) * f;
      o[`braco${L}`].rotation.set(0.07 * sin(F - 0.8) * f, 0, 0); o[`antebraco${L}`].rotation.x = 0.06 * sin(F - 1.3) * f - 0.05; o[`mao${L}`].rotation.x = 0.4 + 0.08 * sin(F - 1.8) * f;
    }
    // o corpo sobe quando a asa desce; pescoço compensa para a cabeça ficar firme; a cauda vem atrás em onda
    const p = o.peito; p.position.copy(repouso.peito); p.position.y += -0.3 * f * onda(0.55); p.rotation.set(0.05 * f * sin(F - 0.4) - 0.1 * sobe, 0, 0);
    o.quadril.rotation.set(-0.05 * f * sin(F - 0.9), -0.07 * c, 0);
    for (let i = 0; i < 5; i += 1) o[`pescoco${i}`].rotation.set((i < 2 ? -1 : 0.7) * 0.022 * f * sin(F - 0.5) - 0.03 * sobe - olhaY * 0.13 + 0.012 * sin(t * 0.8 + i * 0.6), 0.085 * c + olhaX * 0.13 + 0.012 * sin(t * 0.55 + i * 0.5), 0);
    o.cabeca.rotation.set(0.05 - olhaY * 0.35 - 0.16 * boca + 0.03 * f * sin(F - 1) + 0.03 * sin(t * 0.7), 0.12 * c + olhaX * 0.35 + 0.04 * sin(t * 0.43), -0.12 * c); o.queixo.rotation.x = 0.02 + 0.5 * boca + 0.015 * sin(t * 1.2);
    for (let i = 0; i < 9; i += 1) o[`cauda${i}`].rotation.set(0.045 * f * sin(F - 1.4 - i * 0.42) * (0.6 + i * 0.09) + 0.025 * sin(t * 0.9 - i * 0.5) + 0.012, -0.075 * c * (0.5 + i * 0.12) + 0.035 * sin(t * 1.05 - i * 0.55), 0);
    // a cavaleira amortece o balanço e o cabelo voa
    o.cavaleira.rotation.set(-0.04 * f * sin(F - 0.6), 0, -0.05 * c); o.tronco.rotation.set(0.06 * f * sin(F - 1.1) + 0.02 * sin(t * 1.1), 0.05 * c, -0.1 * c); o.rosto.rotation.set(-0.12 - 0.04 * f * sin(F - 1.3), 0.22 * c + 0.06 * sin(t * 0.4), 0);
    for (let i = 0; i < 3; i += 1) o[`cabelo${i}`].rotation.set(0.12 * sin(t * 6.3 - i * 1.1) + 0.05 * sin(t * 11 - i), 0.14 * sin(t * 4.7 - i * 0.9) - 0.12 * c, 0);
    u.uBojo.value = (0.45 + 0.2 * (1 - f)) + 0.5 * f * sin(F - 0.25) + 0.03 * sin(t * 9) ; // na descida o ar empurra a pele para cima
  };
}
