import * as THREE from 'three';
import { FOLHAS, TAMANHO_DA_FOLHA } from '../folhas.js';
import { alturaDoTerreno, ilhasDaFolha } from '../mundo.js';
import { QUALIDADES } from './renderizador.js';

// Mapa da profundidade: uma textura da folha inteira, calculada uma vez só em blocos.
const LADO = TAMANHO_DA_FOLHA;
const PONTOS = 512;
const BLOCO = 32;
const METROS_DO_BLOCO = (LADO / PONTOS) * BLOCO;
const MAR_FUNDO = -14;
const PERTO = 320; // m: estes blocos ficam prontos antes do primeiro quadro
const MS_POR_QUADRO = 3;

/**
 * A altura do chão (cortada entre −14 e 6 m) numa textura de 512×512 pontos. Além de 1,25 × o raio de
 * uma ilha o mar é sempre fundo, e essa parte (dois terços) nem é calculada.
 */
export function criarRelevoDoMar(foco = { x: 0, z: 0 }, folha = 1) {
  const centro = FOLHAS[folha];
  const ilhas = ilhasDaFolha(folha);
  const pisoMin = folha === 2 ? -62 : MAR_FUNDO;
  const dados = new Uint16Array(PONTOS * PONTOS).fill(THREE.DataUtils.toHalfFloat(MAR_FUNDO));
  const textura = new THREE.DataTexture(dados, PONTOS, PONTOS, THREE.RedFormat, THREE.HalfFloatType);
  textura.minFilter = THREE.LinearFilter;
  textura.magFilter = THREE.LinearFilter;
  textura.needsUpdate = true;

  const fila = [];
  for (let bi = 0; bi < PONTOS; bi += BLOCO) {
    for (let bj = 0; bj < PONTOS; bj += BLOCO) {
      const x = centro.x + (bj / PONTOS - 0.5) * LADO + METROS_DO_BLOCO / 2;
      const z = centro.z + (bi / PONTOS - 0.5) * LADO + METROS_DO_BLOCO / 2;
      const temIlha = ilhas.some(i => Math.hypot(x - i.x, z - i.z) < i.raio * 1.25 + METROS_DO_BLOCO * 0.71);
      if (temIlha) fila.push({ bi, bj, dist: Math.hypot(x - foco.x, z - foco.z) });
    }
  }
  fila.sort((a, b) => a.dist - b.dist);

  function calcularBloco({ bi, bj }) {
    for (let i = bi; i < bi + BLOCO; i += 1) {
      const z = centro.z + ((i + 0.5) / PONTOS - 0.5) * LADO;
      for (let j = bj; j < bj + BLOCO; j += 1) {
        const h = alturaDoTerreno(centro.x + ((j + 0.5) / PONTOS - 0.5) * LADO, z);
        dados[i * PONTOS + j] = THREE.DataUtils.toHalfFloat(Math.max(pisoMin, Math.min(6, h)));
      }
    }
  }

  /** Calcula blocos enquanto `continua(bloco)` deixar; devolve se ainda falta algum. */
  function avancar(continua) {
    if (!fila.length) return false;
    let mudou = false;
    while (fila.length && continua(fila[0])) {
      calcularBloco(fila.shift());
      mudou = true;
    }
    if (mudou) textura.needsUpdate = true;
    return fila.length > 0;
  }

  return {
    textura,
    avancar,
    get faltam() {
      return fila.length;
    },
  };
}

/**
 * O mar: um plano de 1400×1400 m (140×140 segmentos) que segue o foco em passos de 10 m, e uma saia lisa
 * até 2500 m com o mesmo material, para o horizonte nunca mostrar corte. Espuma na margem, marolas e o
 * brilho do Sol saem do shader; a cor do raso e do fundo, do mapa da profundidade.
 */
export function criarAgua(cena, {
  hora = 'dia', qualidade = 'normal', foco = { x: 0, z: 0 }, imediato = false, folha = 1, tons = {},
} = {}) {
  // `atualizarNoite` repinta o mar a cada quadro: quem quer outro mar passa os `tons` aqui.
  const RASO_DIA = new THREE.Color(tons.raso ?? 0x5fe0dc);
  const FUNDO_DIA = new THREE.Color(tons.fundo ?? 0x0f6cc0);
  const ABISMO_DIA = new THREE.Color(tons.abismo ?? 0x04122b);
  const RASO_NOITE = new THREE.Color(tons.rasoNoite ?? 0x2a6aa0);
  const FUNDO_NOITE = new THREE.Color(tons.fundoNoite ?? 0x0f2f5c);
  const ABISMO_NOITE = new THREE.Color(tons.abismoNoite ?? 0x020816);

  const relevo = criarRelevoDoMar(foco, folha);
  const { x: cx, z: cz } = FOLHAS[folha];
  const naFolha = folha === 1 ? 'vMundo.xz' : `(vMundo.xz - vec2(${cx.toFixed(1)}, ${cz.toFixed(1)}))`;
  relevo.avancar(bloco => imediato || bloco.dist < PERTO);

  const u = {
    uTempo: { value: 0 },
    uOndas: { value: (QUALIDADES[qualidade] ?? QUALIDADES.normal).ondas ? 1 : 0 },
    uRelevo: { value: relevo.textura },
    uRaso: { value: new THREE.Color() },
    uFundo: { value: new THREE.Color() },
    uAbismo: { value: new THREE.Color() },
    uTemAbismo: { value: folha === 2 ? 1 : 0 },
    // a própria cor da névoa: de longe, o mar reflete o céu que está no horizonte naquela hora
    uHorizonte: { value: cena.fog?.color ?? new THREE.Color(0xc6e9ff) },
  };

  const material = new THREE.MeshStandardMaterial({
    transparent: true, roughness: 0.22, metalness: 0, side: THREE.DoubleSide,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTempo;\nuniform float uOndas;\nvarying vec3 vMundo;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 mundo = modelMatrix * vec4(position, 1.0);
        float onda = sin(mundo.x * 0.09 + uTempo * 1.3) * 0.28 + cos(mundo.z * 0.07 - uTempo * 1.1) * 0.24;
        // some na beira do plano, para encostar na saia sem degrau
        transformed.z += uOndas * onda * (1.0 - smoothstep(600.0, 690.0, max(abs(position.x), abs(position.y))));
        vMundo = mundo.xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uTempo; uniform float uOndas; uniform sampler2D uRelevo;
        uniform vec3 uRaso; uniform vec3 uFundo; uniform vec3 uAbismo; uniform float uTemAbismo; uniform vec3 uHorizonte;
        varying vec3 vMundo;
        float acaso(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float manchas(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(acaso(i), acaso(i + vec2(1, 0)), f.x), mix(acaso(i + vec2(0, 1)), acaso(i + vec2(1, 1)), f.x), f.y);
        }
        vec2 marola(vec2 p, vec2 dir, float freq, float vel) { return dir * freq * cos(dot(p, dir) * freq + uTempo * vel); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float prof = max(0.0, -texture2D(uRelevo, ${naFolha} / ${LADO}.0 + 0.5).r);
        float tProf = smoothstep(0.2, 7.5, prof);
        float grandes = uOndas > 0.5 ? manchas(vMundo.xz * 0.13 + uTempo * 0.03) : 0.5;
        diffuseColor.rgb = mix(uRaso, uFundo, tProf) * (0.94 + 0.14 * grandes);
        if (uTemAbismo > 0.5) {
          float tAbismo = smoothstep(14.0, 56.0, prof);
          diffuseColor.rgb = mix(diffuseColor.rgb, uAbismo, tAbismo);
        }
        // a espuma encosta na areia, vai e volta, e solta duas ondinhas para dentro do mar
        float espuma = 0.0;
        if (prof < 3.0) {
          float bolhas = manchas(vMundo.xz * 0.9 + vec2(uTempo * 0.22, -uTempo * 0.13));
          float vaivem = 0.42 + 0.2 * sin(uTempo * 0.9 + grandes * 9.0);
          float beira = 1.0 - smoothstep(vaivem - 0.22, vaivem + 0.06, prof + (bolhas - 0.5) * 0.5);
          float ondinhas = uOndas * smoothstep(0.72, 0.98, sin(prof * 4.2 + uTempo * 1.15 + grandes * 7.0))
            * (1.0 - smoothstep(0.7, 3.0, prof)) * smoothstep(0.35, 0.62, bolhas);
          espuma = clamp(beira + ondinhas * 0.7, 0.0, 1.0);
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), espuma * 0.92);
        diffuseColor.a = max(mix(0.42, 0.96, tProf), espuma * 0.9);`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        if (uOndas > 0.5) {
          // as manchas entortam as marolas: sem isso elas viram listras retas contra o Sol
          float outras = manchas(vMundo.zx * 0.09 - uTempo * 0.02);
          vec2 p = vMundo.xz + vec2(grandes, outras) * 4.0;
          float longe = length(vViewPosition);
          vec2 g = marola(p, vec2(0.8, 0.6), 0.55, 1.5) * 0.10 + marola(p, vec2(-0.5, 0.87), 0.9, 1.9) * 0.07
            + (marola(p, vec2(0.2, -0.98), 1.9, 2.6) * 0.035 + marola(p, vec2(-0.95, -0.3), 2.9, 3.3) * 0.022) * (1.0 - smoothstep(30.0, 160.0, longe));
          g *= mix(1.0, 0.18, smoothstep(40.0, 320.0, longe)) * (0.45 + 1.1 * outras);
          // vista do fundo, no mergulho, a superfície aponta para baixo
          normal = normalize((viewMatrix * vec4(normalize(vec3(-g.x, 1.0, -g.y)), 0.0)).xyz) * faceDirection;
        }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(uOndas > 0.5 ? roughnessFactor : 0.38, 0.9, espuma);`)
      .replace('#include <opaque_fragment>', `
        float rasante = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 4.0);
        outgoingLight = mix(outgoingLight, uHorizonte, rasante * 0.14 * (1.0 - espuma));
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

  function atualizar(t, focoX = 0, focoZ = 0) {
    u.uTempo.value = t;
    const x = Math.round(focoX / 10) * 10;
    const z = Math.round(focoZ / 10) * 10;
    mar.position.set(x, 0, z);
    saia.position.set(x, 0, z);
    if (relevo.faltam) {
      const fim = performance.now() + MS_POR_QUADRO;
      relevo.avancar(() => performance.now() < fim);
    }
  }

  function atualizarNoite(fatorNoite) {
    const f = Math.min(1, Math.max(0, fatorNoite));
    u.uRaso.value.copy(RASO_DIA).lerp(RASO_NOITE, f);
    u.uFundo.value.copy(FUNDO_DIA).lerp(FUNDO_NOITE, f);
    u.uAbismo.value.copy(ABISMO_DIA).lerp(ABISMO_NOITE, f);
  }

  function aplicarQualidade(modo) {
    u.uOndas.value = (QUALIDADES[modo] ?? QUALIDADES.normal).ondas ? 1 : 0;
  }

  atualizarNoite(hora === 'noite' ? 1 : 0);
  atualizar(0, foco.x, foco.z);

  return {
    mar,
    saia,
    atualizar,
    atualizarNoite,
    aplicarQualidade,
  };
}
