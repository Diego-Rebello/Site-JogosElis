// chao.js — a areia e a água na tela. A forma vem das grades de areia.js e agua.js; o grão, o molhado e o brilho, daqui.
import * as THREE from 'three';
import { CEL, LARGURA, NX, NZ, PROFUNDIDADE } from '../areia.js';
import { AX, AZ, L } from '../agua.js';
import { GLSL_FOLHAS, comuns } from './luz.js';

const linear = (t) => { t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
const GLSL_CHAO = /* glsl */`
uniform sampler2D uAreia, uAgua, uGrao; uniform vec4 uMira;
vec2 uvChao(vec2 p) { return p / vec2(${LARGURA.toFixed(1)}, ${PROFUNDIDADE.toFixed(1)}) + .5; }
float alturaChao(vec2 p) { return texture2D(uAreia, uvChao(p)).r; }
`;

export function criarChao(cena, areia, agua) {
  const dadosAreia = new Float32Array(NX * NZ * 2), dadosAgua = new Float32Array(AX * AZ * 4);
  const tAreia = linear(new THREE.DataTexture(dadosAreia, NX, NZ, THREE.RGFormat, THREE.FloatType));
  const tAgua = linear(new THREE.DataTexture(dadosAgua, AX, AZ, THREE.RGBAFormat, THREE.FloatType));
  comuns.uAreia.value = tAreia;
  comuns.uAgua.value = tAgua;
  const uMira = { value: new THREE.Vector4(0, 0, 0.2, 0) };

  const gAreia = new THREE.PlaneGeometry(LARGURA, PROFUNDIDADE, NX * 0.75, NZ * 0.75).rotateX(-Math.PI / 2);
  const mAreia = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  mAreia.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, comuns, { uMira });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vMundo; ${GLSL_CHAO}`)
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position.x, alturaChao(position.xz), position.z); vMundo = transformed;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vMundo; ${GLSL_CHAO} ${GLSL_FOLHAS}
      vec3 nMundo; float gFundo, gUmido, gOclui, gSorte; vec3 gGrao;
      // O sol visto de cada grão: anda pela areia na direção dele e vê se algum monte tapa.
      float solNaAreia(vec3 p) {
        float luz = 1.;
        float t = ${(CEL * 0.8).toFixed(4)} * (1. + gSorte * .2);
        for (int i = 0; i < 11; i++) {
          vec3 q = p + uSol * t;
          float folga = q.y - alturaChao(q.xz);
          luz = min(luz, .5 + folga / (t * .09 + .006));
          if (luz <= 0.) return 0.;
          t *= 1.42;
        }
        return smoothstep(0., 1., clamp(luz, 0., 1.));
      }
      float causticas(vec2 p, float t) {
        float a = 0.;
        for (int i = 0; i < 2; i++) {
          float k = float(i);
          vec2 q = p * (5. + k * 3.) + vec2(t * .35, -t * .27) * (1. - k * 1.7);
          q += vec2(sin(q.y * 1.7 + t), cos(q.x * 1.9 - t * .8)) * .55;
          a += pow(1. - abs(sin(q.x) * .5 + sin(q.y * 1.1 + q.x * .6) * .5), 7.);
        }
        return a;
      }`)
      .replace('#include <map_fragment>', `
        vec2 xz = vMundo.xz;
        vec2 aqui = texture2D(uAreia, uvChao(xz)).rg;
        float e = ${CEL.toFixed(4)};
        float hx = alturaChao(xz + vec2(e, 0.)) - alturaChao(xz - vec2(e, 0.));
        float hz = alturaChao(xz + vec2(0., e)) - alturaChao(xz - vec2(0., e));
        nMundo = normalize(vec3(-hx, 2. * e, -hz));
        vec4 agua = texture2D(uAgua, uvChao(xz));
        gFundo = agua.g > .0015 ? max(0., agua.r - vMundo.y) : 0.;
        gUmido = max(clamp(aqui.g, 0., 1.), smoothstep(0., .01, gFundo));
        // Cavidades escurecem.
        float oc = 0.;
        for (int i = 0; i < 6; i++) {
          float an = float(i) * 1.047 + .4; float r = i % 2 == 0 ? .07 : .2;
          oc += max(0., alturaChao(xz + vec2(cos(an), sin(an)) * r) - vMundo.y - .012) / r;
        }
        gOclui = 1. / (1. + oc * .37);
        // O grão vem de cima no plano e de lado no barranco, senão estica na ladeira.
        vec3 liso = nMundo; vec3 pesoLado = pow(abs(liso), vec3(4.));
        float deLado = smoothstep(.35, .75, max(pesoLado.x, pesoLado.z) / (pesoLado.y + max(pesoLado.x, pesoLado.z)));
        bool emX = pesoLado.x > pesoLado.z;
        vec2 ul = emX ? vMundo.zy : vMundo.xy;
        vec4 g1 = mix(texture2D(uGrao, xz * .42), texture2D(uGrao, ul * .42), deLado);
        vec4 g2 = mix(texture2D(uGrao, xz.yx * 1.03 + .37), texture2D(uGrao, ul.yx * 1.03 + .37), deLado), g3 = texture2D(uGrao, xz * .057);
        gSorte = g2.a;
        vec2 gd = ((g1.xy - .5) * 1.3 + (g2.yx - .5) * 1.0) * mix(1., .45, gUmido);
        gGrao = mix(vec3(gd.x, 0., gd.y), emX ? vec3(0., gd.y, gd.x) : vec3(gd.x, gd.y, 0.), deLado);
        nMundo = normalize(liso + gGrao);
        float v = (g1.b - .45) * .75 + (g2.b - .45) * .7;
        vec3 seca = mix(vec3(.58, .37, .19), vec3(.68, .47, .26), g3.b);
        vec3 molhada = vec3(.25, .135, .06);
        vec3 cor = mix(seca, molhada, smoothstep(.02, .85, gUmido)) * (1. + v * mix(.75, .55, gUmido));
        cor = mix(cor, cor * vec3(.42, .34, .30), smoothstep(.93, .97, g1.a) * .7);        // grãozinhos escuros
        cor = mix(cor, vec3(.95, .88, .76), smoothstep(.95, .99, g2.a) * .55 * (1. - gUmido)); // e claros
        if (gFundo > 0.) {
          cor *= 1. + causticas(xz + nMundo.xz * gFundo, uTempo * 1.6) * .75 * smoothstep(.0, .06, gFundo);
          cor = cor * exp(-gFundo * vec3(6.5, 2.0, 1.5)) + vec3(.02, .17, .19) * (1. - exp(-gFundo * 4.2));
        }
        float anel = abs(length(xz - uMira.xy) - uMira.z);
        cor += vec3(1., .86, .45) * uMira.w * (smoothstep(.026, .0, anel) * .9 + smoothstep(uMira.z, 0., length(xz - uMira.xy)) * .05);
        diffuseColor.rgb = cor;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(1., .42, smoothstep(.75, 1., gUmido));')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(nMundo, 0.)).xyz);')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { float sf = solNaAreia(vMundo) * solEntreFolhas(vMundo);
          vec3 paraOlho = normalize(cameraPosition - vMundo);
          vec3 nb = normalize(nMundo + vec3(g1.a - .5, 0., g2.a - .5) * 1.7);
          float brilho = pow(max(dot(nb, normalize(paraOlho + uSol)), 0.), 90.) * step(.82, g2.a) * (1. - gUmido);
          reflectedLight.directDiffuse *= sf;
          reflectedLight.directSpecular *= sf;
          reflectedLight.directSpecular += vec3(1., .9, .7) * brilho * sf * 2.4;
          reflectedLight.indirectDiffuse *= gOclui;
          // O sol que bate na areia clara volta e esquenta as sombras.
          reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.16, .10, .05) * gOclui;
          reflectedLight.indirectSpecular *= gOclui * gUmido; }`);
  };
  const malhaAreia = new THREE.Mesh(gAreia, mAreia);
  malhaAreia.receiveShadow = true;
  malhaAreia.frustumCulled = false;
  cena.add(malhaAreia);

  const gAgua = new THREE.PlaneGeometry(LARGURA - L, PROFUNDIDADE - L, AX - 1, AZ - 1).rotateX(-Math.PI / 2);
  const mAgua = new THREE.MeshStandardMaterial({
    color: 0x000000, roughness: 0.045, metalness: 0, transparent: true, depthWrite: false, envMapIntensity: 1.5,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  mAgua.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, comuns, { uMira });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vMundo; ${GLSL_CHAO}`)
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position.x, texture2D(uAgua, uvChao(position.xz)).r, position.z); vMundo = transformed;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vMundo; ${GLSL_CHAO} ${GLSL_FOLHAS} float gFundura, gEspuma, gCorpo;
      vec2 ondinha(vec2 p) { return texture2D(uGrao, p, 2.5).xy - .5; }`)
      .replace('#include <map_fragment>', `
        gFundura = vMundo.y - alturaChao(vMundo.xz);
        if (gFundura < .0006) discard;
        vec4 ag = texture2D(uAgua, uvChao(vMundo.xz)); vec2 vel = ag.ba; gCorpo = smoothstep(.003, .035, min(gFundura, ag.g * 1.6)); float corre = min(length(vel), 1.);`)
      .replace('#include <normal_fragment_maps>', `{
        float e = ${L.toFixed(3)};
        float dx = texture2D(uAgua, uvChao(vMundo.xz + vec2(e, 0.))).r - texture2D(uAgua, uvChao(vMundo.xz - vec2(e, 0.))).r;
        float dz = texture2D(uAgua, uvChao(vMundo.xz + vec2(0., e))).r - texture2D(uAgua, uvChao(vMundo.xz - vec2(0., e))).r;
        float mole = smoothstep(.0, .05, gFundura);
        vec2 g = clamp(vec2(dx, dz) / (2. * e), -.6, .6) * mole;
        // As ondinhas descem com a correnteza, em duas camadas que se revezam.
        float f1 = fract(uTempo * .5), f2 = fract(uTempo * .5 + .5);
        vec2 p = vMundo.xz * .16;
        vec2 o = mix(ondinha(p - vel * f1 * .3) + ondinha(p.yx * 2.3 - vel.yx * f1 * .6), ondinha(p + .4 - vel * f2 * .3) + ondinha(p.yx * 2.3 + .7 - vel.yx * f2 * .6), abs(f1 * 2. - 1.));
        o += (ondinha(p * .7 + uTempo * .006) + ondinha(p * .9 - uTempo * .008)) * .8;
        g += o * (.22 + corre * 1.1);
        normal = normalize((viewMatrix * vec4(normalize(vec3(-g.x, 1., -g.y)), 0.)).xyz);
        gEspuma = smoothstep(.35, .85, corre + mix(texture2D(uGrao, vMundo.xz * .3 - vel * f1 * .3, 2.).b, texture2D(uGrao, vMundo.xz * .3 + .5 - vel * f2 * .3, 2.).b, abs(f1 * 2. - 1.)) * .9 - .42) * .38;
        gEspuma = max(gEspuma, smoothstep(.02, .004, gFundura) * .10); }`)
      .replace('#include <opaque_fragment>', `
        float sf = solEntreFolhas(vMundo);
        float fres = .03 + .97 * pow(1. - max(dot(normal, normalize(vViewPosition)), 0.), 5.);
        vec3 saida = reflectedLight.indirectSpecular + reflectedLight.directSpecular * sf * 1.4;
        saida *= gCorpo; fres *= gCorpo; float espuma = gEspuma * mix(.25, 1., gCorpo);
        float alfa = clamp(fres + espuma, 0., 1.) * smoothstep(.0, .006, gFundura);
        gl_FragColor = vec4(saida * smoothstep(.0, .006, gFundura) + vec3(1.1, 1.05, .95) * espuma * (.35 + sf), alfa);`);
  };
  const malhaAgua = new THREE.Mesh(gAgua, mAgua);
  malhaAgua.receiveShadow = true;
  malhaAgua.frustumCulled = false;
  malhaAgua.renderOrder = 5;
  cena.add(malhaAgua);

  function atualizar() {
    if (areia.mudou) {
      for (let k = 0, q = 0; k < areia.h.length; k += 1) { dadosAreia[q++] = areia.h[k]; dadosAreia[q++] = areia.umidade[k]; }
      tAreia.needsUpdate = true;
      areia.mudou = false;
    }
    for (let k = 0, q = 0; k < agua.d.length; k += 1) {
      dadosAgua[q++] = agua.nivel[k]; dadosAgua[q++] = agua.d[k]; dadosAgua[q++] = agua.vx[k]; dadosAgua[q++] = agua.vz[k];
    }
    tAgua.needsUpdate = true;
  }
  atualizar();
  return { atualizar, mira: uMira.value, malhaAreia };
}
