// lago.js — o Lago Azul com ondinhas, espuma na beira e peixinho que pula (Etapa 3A).
// Adaptado de Games/ilhas-dos-dragoes/cena/agua.js para o lago do Vale dos Dinos.
import * as THREE from 'three';
import * as P from '../../../Games/ilhas-dos-dragoes/cena/pecas.js';
import { NIVEL_DA_AGUA, REGIAO_POR_ID, alturaDoChao } from '../vale.js';

const RAIO_LAGO = 34;
const LADO_MAPA = RAIO_LAGO * 2; // 68 m
const PONTOS_MAPA = 128;
const H_MIN = -3.6;
const H_MAX = 0.8;

const PONTOS_PEIXE = Object.freeze([
  Object.freeze({ x: 65, z: -7, rumo: 0.45 }),
  Object.freeze({ x: 75, z: -5, rumo: -1.1 }),
  Object.freeze({ x: 70, z: 6, rumo: 2.3 }),
]);
const CICLO_PEIXE_S = 5.5;
const DURACAO_SALTO_S = 1.25;

function criarMapaProfundidade(cx, cz) {
  const dados = new Uint8Array(PONTOS_MAPA * PONTOS_MAPA);
  for (let i = 0; i < PONTOS_MAPA; i += 1) {
    const z = cz + ((i + 0.5) / PONTOS_MAPA - 0.5) * LADO_MAPA;
    for (let j = 0; j < PONTOS_MAPA; j += 1) {
      const x = cx + ((j + 0.5) / PONTOS_MAPA - 0.5) * LADO_MAPA;
      const h = alturaDoChao(x, z);
      const u = Math.max(0, Math.min(1, (h - H_MIN) / (H_MAX - H_MIN)));
      dados[i * PONTOS_MAPA + j] = Math.round(u * 255);
    }
  }
  const tex = new THREE.DataTexture(dados, PONTOS_MAPA, PONTOS_MAPA, THREE.RedFormat, THREE.UnsignedByteType);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Disco radial de anéis no plano XZ para ondas mais densas sem desperdiçar triângulos fora do lago. */
function criarGeoDisco(raio = RAIO_LAGO, aneis = 14, segmentos = 48) {
  const pos = [];
  const tri = [];

  for (let a = 0; a <= aneis; a += 1) {
    const r = (a / aneis) * raio;
    for (let s = 0; s <= segmentos; s += 1) {
      const ang = (s / segmentos) * Math.PI * 2;
      pos.push(Math.cos(ang) * r, 0, Math.sin(ang) * r);
    }
  }

  const passo = segmentos + 1;
  for (let a = 0; a < aneis; a += 1) {
    for (let s = 0; s < segmentos; s += 1) {
      const i0 = a * passo + s;
      const i1 = i0 + 1;
      const i2 = i0 + passo;
      const i3 = i2 + 1;
      if (a > 0) tri.push(i0, i1, i2);
      tri.push(i1, i3, i2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(tri);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/** Peixinho laranja-dourado (só enfeite): uma única malha com cores por vértice (~200 triângulos). */
function criarPeixinho() {
  const g = new THREE.Group();
  const matCorpo = P.mat(0xff8b3d, { roughness: 0.35 });
  const matBarriga = P.mat(0xffe4a8, { roughness: 0.45 });
  const matNadadeira = P.mat(0xffb84d, { roughness: 0.4 });
  const matOlho = P.mat(0x1f2329, { roughness: 0.25 });

  const corpo = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), matCorpo);
  corpo.scale.set(0.55, 0.72, 1.55);
  g.add(corpo);

  const barriga = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), matBarriga);
  barriga.position.set(0, -0.09, 0.02);
  barriga.scale.set(0.52, 0.5, 1.25);
  g.add(barriga);

  const cauda = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.42, 4), matNadadeira);
  cauda.position.set(0, 0, -0.58);
  cauda.rotation.x = Math.PI / 2;
  cauda.scale.set(0.35, 1, 1.15);
  g.add(cauda);

  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 4), matNadadeira);
  dorsal.position.set(0, 0.23, -0.04);
  dorsal.rotation.x = -0.55;
  dorsal.scale.set(0.32, 1, 1.1);
  g.add(dorsal);

  for (const lado of [-1, 1]) {
    const olho = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), matOlho);
    olho.position.set(lado * 0.14, 0.06, 0.32);
    g.add(olho);
  }

  const peixe = P.juntarComCores(g);
  peixe.name = 'peixinho-lago';
  peixe.traverse((m) => {
    m.castShadow = false;
    m.receiveShadow = false;
    m.frustumCulled = true;
  });
  peixe.visible = false;
  return peixe;
}

export function criarLago({ qualidade = 'normal' } = {}) {
  const lago = REGIAO_POR_ID.lago;
  const cx = lago.x + 2; // 70
  const cz = lago.z;     // -2
  const mapaProf = criarMapaProfundidade(cx, cz);

  const grupo = new THREE.Group();
  grupo.name = 'lago-azul';

  const u = {
    uTempo: { value: 0 },
    uOndas: { value: qualidade === 'leve' ? 0 : 1 },
    uRelevo: { value: mapaProf },
    uCentro: { value: new THREE.Vector2(cx, cz) },
    uRaso: { value: new THREE.Color(0x62dde4) },
    uFundo: { value: new THREE.Color(0x249cc7) },
    uHorizonte: { value: new THREE.Color(0xcfeeff) },
  };

  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.22,
    metalness: 0,
    transparent: true,
    depthWrite: false,
  });
  material.customProgramCacheKey = () => 'lago-vale-dinos-v1';
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTempo;
        uniform float uOndas;
        varying vec3 vMundo;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 mundo = modelMatrix * vec4(position, 1.0);
        float dBorda = length(position.xz);
        float onda = sin(mundo.x * 0.34 + uTempo * 1.45) * 0.032 + cos(mundo.z * 0.29 - uTempo * 1.15) * 0.026;
        transformed.y += uOndas * onda * (1.0 - smoothstep(${(RAIO_LAGO - 4).toFixed(1)}, ${RAIO_LAGO.toFixed(1)}, dBorda));
        vMundo = mundo.xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTempo;
        uniform float uOndas;
        uniform sampler2D uRelevo;
        uniform vec2 uCentro;
        uniform vec3 uRaso;
        uniform vec3 uFundo;
        uniform vec3 uHorizonte;
        varying vec3 vMundo;
        float acasoLago(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }
        float manchasLago(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(acasoLago(i), acasoLago(i + vec2(1.0, 0.0)), f.x),
            mix(acasoLago(i + vec2(0.0, 1.0)), acasoLago(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }
        vec2 marolaLago(vec2 p, vec2 dir, float freq, float vel) {
          return dir * freq * cos(dot(p, dir) * freq + uTempo * vel);
        }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec2 uvMapa = (vMundo.xz - uCentro) / ${LADO_MAPA.toFixed(1)} + 0.5;
        float hChao = mix(${H_MIN.toFixed(2)}, ${H_MAX.toFixed(2)}, texture2D(uRelevo, clamp(uvMapa, 0.0, 1.0)).r);
        float prof = max(0.0, -hChao);
        float tProf = smoothstep(0.12, 2.8, prof);
        float grandes = uOndas > 0.5 ? manchasLago(vMundo.xz * 0.16 + uTempo * 0.04) : 0.5;
        diffuseColor.rgb = mix(uRaso, uFundo, tProf) * (0.94 + 0.12 * grandes);
        float espuma = 0.0;
        if (hChao < 0.18 && prof < 1.25) {
          float bolhas = manchasLago(vMundo.xz * 0.95 + vec2(uTempo * 0.24, -uTempo * 0.16));
          float vaivem = 0.24 + 0.11 * sin(uTempo * 1.1 + grandes * 8.0);
          float beira = 1.0 - smoothstep(vaivem - 0.16, vaivem + 0.08, prof + (bolhas - 0.5) * 0.28);
          float ondinhas = uOndas * smoothstep(0.72, 0.98, sin(prof * 7.2 + uTempo * 1.35 + grandes * 6.0))
            * (1.0 - smoothstep(0.28, 1.25, prof)) * smoothstep(0.32, 0.62, bolhas);
          espuma = clamp(beira + ondinhas * 0.72, 0.0, 1.0);
        }
        float bordaSeca = 1.0 - smoothstep(0.0, 0.16, hChao);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), espuma * 0.9);
        diffuseColor.a = max(mix(0.46, 0.84, tProf), espuma * 0.86) * bordaSeca;`,
      )
      .replace(
        '#include <normal_fragment_begin>',
        `#include <normal_fragment_begin>
        if (uOndas > 0.5) {
          float outras = manchasLago(vMundo.zx * 0.11 - uTempo * 0.03);
          vec2 p = vMundo.xz + vec2(grandes, outras) * 3.0;
          vec2 g = marolaLago(p, vec2(0.8, 0.6), 0.75, 1.65) * 0.075
            + marolaLago(p, vec2(-0.55, 0.83), 1.15, 2.0) * 0.055
            + marolaLago(p, vec2(0.25, -0.96), 2.1, 2.65) * 0.025;
          normal = normalize((viewMatrix * vec4(normalize(vec3(-g.x, 1.0, -g.y)), 0.0)).xyz);
        }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(uOndas > 0.5 ? roughnessFactor : 0.34, 0.88, espuma);`,
      )
      .replace(
        '#include <opaque_fragment>',
        `float rasante = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.5);
        outgoingLight = mix(outgoingLight, uHorizonte, rasante * 0.16 * (1.0 - espuma));
        #include <opaque_fragment>`,
      );
  };

  const agua = new THREE.Mesh(criarGeoDisco(), material);
  agua.position.set(cx, NIVEL_DA_AGUA, cz);
  agua.renderOrder = 2;
  agua.receiveShadow = true;
  grupo.add(agua);

  const peixe = criarPeixinho();
  grupo.add(peixe);

  let peixeVisivelAntes = false;
  let ultimoRespingoCiclo = -1;

  function posicionarPeixeEm(ponto, fase, tAnim) {
    const s = Math.sin(fase * Math.PI);
    const avanco = (fase - 0.5) * 3.2;
    const dx = Math.sin(ponto.rumo);
    const dz = Math.cos(ponto.rumo);
    const y = NIVEL_DA_AGUA - 0.2 + s * 2.35;
    peixe.position.set(ponto.x + dx * avanco, y, ponto.z + dz * avanco);
    peixe.rotation.set(
      (0.5 - fase) * 1.65,
      ponto.rumo + Math.sin(tAnim * 12) * 0.14,
      0,
    );
    peixe.visible = y > NIVEL_DA_AGUA - 0.18;
    return {
      x: peixe.position.x,
      z: peixe.position.z,
      visivel: peixe.visible,
    };
  }

  function atualizar(t = 0, { parado = false } = {}) {
    if (parado) {
      u.uTempo.value = 1.2;
      posicionarPeixeEm(PONTOS_PEIXE[0], 0.44, 1.2);
      return { respingoPeixe: null };
    }

    u.uTempo.value = t;
    const tNorm = Math.max(0, t);
    const ciclo = Math.floor(tNorm / CICLO_PEIXE_S);
    const dentro = tNorm - ciclo * CICLO_PEIXE_S;
    const ponto = PONTOS_PEIXE[ciclo % PONTOS_PEIXE.length];
    let respingoPeixe = null;

    if (dentro <= DURACAO_SALTO_S) {
      const fase = dentro / DURACAO_SALTO_S;
      const st = posicionarPeixeEm(ponto, fase, tNorm);
      if (st.visivel && !peixeVisivelAntes && ultimoRespingoCiclo !== ciclo * 2) {
        ultimoRespingoCiclo = ciclo * 2;
        respingoPeixe = { x: st.x, z: st.z };
      }
      peixeVisivelAntes = st.visivel;
    } else {
      if (peixeVisivelAntes && ultimoRespingoCiclo !== ciclo * 2 + 1) {
        ultimoRespingoCiclo = ciclo * 2 + 1;
        respingoPeixe = {
          x: ponto.x + Math.sin(ponto.rumo) * 1.6,
          z: ponto.z + Math.cos(ponto.rumo) * 1.6,
        };
      }
      peixe.visible = false;
      peixeVisivelAntes = false;
    }

    return { respingoPeixe };
  }

  return {
    grupo,
    agua,
    peixe,
    atualizar,
  };
}
