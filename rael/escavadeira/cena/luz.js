// luz.js — o sol da tarde, o céu que se reflete nas coisas e a sombra das folhas que balança por cima de tudo.
import * as THREE from 'three';

export const SOL = new THREE.Vector3(-0.72, 0.62, -0.3).normalize();
export const COR_DO_SOL = new THREE.Color(1.0, 0.83, 0.6);

/** Valores que vários materiais dividem: mudou aqui, mudou em todos. */
export const comuns = {
  uTempo: { value: 0 },
  uSol: { value: SOL },
  uFolhas: { value: null },
  uAreia: { value: null },
  uAgua: { value: null },
  uGrao: { value: null },
};

const sorteio = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

/** A sombra de uma copa de árvore fora da foto: claro = sol, escuro = folha. */
function texturaDeFolhas() {
  const T = 512, c = document.createElement('canvas');
  c.width = T; c.height = T;
  const g = c.getContext('2d'), r = sorteio(41);
  g.fillStyle = '#fff';
  g.fillRect(0, 0, T, T);
  g.filter = 'blur(5px)';
  for (let i = 0; i < 620; i += 1) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 215;
    const x = T / 2 + Math.cos(a) * d, y = T / 2 + Math.sin(a) * d * 0.9;
    g.save();
    g.translate(x, y);
    g.rotate(r() * 6.3);
    g.fillStyle = `rgba(0,0,0,${0.55 + r() * 0.4})`;
    g.beginPath();
    g.ellipse(0, 0, 9 + r() * 11, 4 + r() * 5, 0, 0, 7);
    g.fill();
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

/** Grãos: normal em xy, claro/escuro em z e um número da sorte em w. */
function texturaDeGrao() {
  const T = 512, r = sorteio(97), alt = new Float32Array(T * T), px = new Uint8Array(T * T * 4);
  for (let i = 0; i < 52000; i += 1) {
    const x = (r() * T) | 0, y = (r() * T) | 0, raio = 1 + r() * 1.7, v = 0.4 + r() * 0.6, R = Math.ceil(raio);
    for (let b = -R; b <= R; b += 1) {
      for (let a = -R; a <= R; a += 1) {
        const q = 1 - (a * a + b * b) / (raio * raio);
        if (q <= 0) continue;
        const k = ((y + b + T) % T) * T + ((x + a + T) % T);
        alt[k] = Math.max(alt[k], Math.sqrt(q) * v);
      }
    }
  }
  for (let y = 0; y < T; y += 1) {
    for (let x = 0; x < T; x += 1) {
      const k = y * T + x;
      const dx = alt[y * T + ((x + 1) % T)] - alt[y * T + ((x + T - 1) % T)];
      const dy = alt[((y + 1) % T) * T + x] - alt[((y + T - 1) % T) * T + x];
      px[k * 4] = 128 - dx * 100;
      px[k * 4 + 1] = 128 - dy * 100;
      px[k * 4 + 2] = 60 + alt[k] * 150 + (r() - 0.5) * 80;
      px[k * 4 + 3] = r() * 255;
    }
  }
  const t = new THREE.DataTexture(px, T, T, THREE.RGBAFormat);
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

export const GLSL_FOLHAS = /* glsl */`
uniform sampler2D uFolhas; uniform float uTempo; uniform vec3 uSol;
float solEntreFolhas(vec3 p) {
  vec2 q = p.xz - uSol.xz / uSol.y * p.y;
  vec2 vento = vec2(sin(uTempo * .7) + .5 * sin(uTempo * 1.9 + q.y), cos(uTempo * .53) + .4 * sin(uTempo * 1.5 + q.x)) * .045;
  vec2 a = (q + vento - vec2(-3.2, -3.6)) / 7.2 + .5;
  vec2 b = (vec2(q.y, -q.x) + vento.yx * 1.2 - vec2(4.2, -5.6)) / 6.4 + .5;
  float s = texture2D(uFolhas, clamp(a, 0., 1.), 1.).r * texture2D(uFolhas, clamp(b, 0., 1.), 1.5).r;
  return mix(.16, 1., s);
}`;

/** Põe num material comum a sombra das folhas e, se pedido, a poeira de areia que sobe do chão. */
export function comSol(material, { poeira = 0 } = {}) {
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uFolhas: comuns.uFolhas, uTempo: comuns.uTempo, uSol: comuns.uSol, uGrao: comuns.uGrao });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 mp = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          mp = instanceMatrix * mp;
        #endif
        vMundo = (modelMatrix * mp).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vMundo; uniform sampler2D uGrao; ${GLSL_FOLHAS}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        ${poeira ? `{ float g = texture2D(uGrao, vMundo.xz * .9 + vMundo.y * .7).b * .6 + texture2D(uGrao, vMundo.zy * .23 + vMundo.x * .31).b * .7;
          vec3 cima = inverseTransformDirection(normalize(vNormal), viewMatrix);
          float p = smoothstep(.62, 1.2, g + ${poeira.toFixed(2)} * (1.15 - smoothstep(.75, 1.5, vMundo.y)) + max(0., cima.y) * .16 - .22);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.46, .30, .155), p * .7);
          roughnessFactor = mix(roughnessFactor, .95, p); }` : ''}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { float sf = solEntreFolhas(vMundo); reflectedLight.directDiffuse *= sf; reflectedLight.directSpecular *= sf; }`);
  };
  material.customProgramCacheKey = () => `sol-${poeira}`;
  return material;
}

export function criarLuz(renderer, cena, tamanhoDaSombra) {
  comuns.uFolhas.value = texturaDeFolhas();
  comuns.uGrao.value = texturaDeGrao();

  const sol = new THREE.DirectionalLight(COR_DO_SOL, 5.2);
  sol.position.copy(SOL).multiplyScalar(12);
  sol.castShadow = true;
  sol.shadow.mapSize.set(tamanhoDaSombra, tamanhoDaSombra);
  const cam = sol.shadow.camera;
  cam.left = -6.5; cam.right = 6.5; cam.top = 5.6; cam.bottom = -5.6; cam.near = 2; cam.far = 24;
  sol.shadow.bias = -0.0006;
  sol.shadow.normalBias = 0.012;
  sol.shadow.radius = 2.5;
  cena.add(sol, sol.target);

  // O céu e o jardim em volta, só para os reflexos e a luz da sombra.
  const ceu = new THREE.Scene();
  ceu.add(new THREE.Mesh(new THREE.SphereGeometry(20, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uSol: { value: SOL } },
    vertexShader: 'varying vec3 v; void main() { v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 v; uniform vec3 uSol;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main() {
        vec3 d = normalize(v);
        vec3 c = mix(vec3(.95, .82, .62), vec3(.2, .42, .85), smoothstep(-.02, .75, d.y));
        float a = atan(d.z, d.x);
        float nuvem = smoothstep(.5, .85, n(d.xz / (abs(d.y) + .25) * 2.2) * .6 + n(d.xz / (abs(d.y) + .25) * 5.) * .4);
        c = mix(c, vec3(1.25, 1.18, 1.1), nuvem * smoothstep(.05, .4, d.y) * .8);
        float copa = .16 + .2 * n(vec2(a * 3., 1.)) + .07 * n(vec2(a * 14., 4.));
        c = mix(vec3(.07, .13, .035) * (.6 + n(vec2(a * 20., d.y * 20.))), c, smoothstep(copa - .02, copa + .02, d.y));
        c = mix(vec3(.3, .22, .12), c, smoothstep(-.12, .0, d.y));
        c += vec3(1., .75, .45) * (pow(max(dot(d, uSol), 0.), 24.) * 2.2 + pow(max(dot(d, uSol), 0.), 700.) * 30.);
        gl_FragColor = vec4(c, 1.);
      }`,
  })));
  const pm = new THREE.PMREMGenerator(renderer);
  cena.environment = pm.fromScene(ceu, 0.015).texture;
  cena.environmentIntensity = 0.62;
  pm.dispose();
  return sol;
}
