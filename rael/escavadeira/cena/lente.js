// lente.js — a "câmera de verdade": foco na concha, o resto desfocado como foto de perto, e a cor final.
import * as THREE from 'three';

const TELA = /* glsl */'varying vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';

export function criarLente(renderer, { amostras, desfoque }) {
  const alvo = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: amostras, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
  const meio = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  const metade = meio(), borrado = meio();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const tela = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)));
  tela.frustumCulled = false;
  const cena = new THREE.Scene();
  cena.add(tela);
  const u = {
    uCor: { value: alvo.texture }, uFundo: { value: alvo.depthTexture }, uMetade: { value: metade.texture }, uBorrado: { value: borrado.texture },
    uPerto: { value: 0.1 }, uLonge: { value: 60 }, uFoco: { value: 8 }, uPasso: { value: new THREE.Vector2() }, uAspecto: { value: 1 }, uTempo: { value: 0 }, uLigado: { value: desfoque ? 1 : 0 }, uMole: { value: 0.1 },
  };
  const COC = /* glsl */`
    uniform sampler2D uFundo; uniform float uPerto, uLonge, uFoco, uMole;
    float distancia(vec2 p) { float z = texture2D(uFundo, p).r; return uPerto * uLonge / (uLonge - z * (uLonge - uPerto)); }
    float circulo(float d) { float s = (d - uFoco); float a = max(0., abs(s) - .85); return clamp(a * (s < 0. ? 1.6 : 1.) * uMole , 0., 1.); }`;
  const material = (fragmentShader, extra = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: TELA, fragmentShader, depthTest: false, depthWrite: false, ...extra });
  const mMetade = material(`varying vec2 vUv; uniform sampler2D uCor; uniform vec2 uPasso; ${COC}
    void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += min(texture2D(uCor, vUv + (vec2(i % 2, i / 2) - .5) * uPasso).rgb, vec3(2.6));
      gl_FragColor = vec4(c * .25, circulo(distancia(vUv))); }`);
  const mBorra = material(`varying vec2 vUv; uniform sampler2D uMetade; uniform float uAspecto;
    void main() {
      vec4 eu = texture2D(uMetade, vUv); vec3 soma = eu.rgb; float peso = 1.;
      float giro = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5) * .5;
      for (int i = 1; i < 44; i++) {
        float r = sqrt(float(i) / 44.); float a = float(i) * 2.39996 + giro;
        vec2 d = vec2(cos(a), sin(a) * uAspecto) * r * .0135;
        vec4 c = texture2D(uMetade, vUv + d);
        // Quem está em foco não vaza para o borrado; brilhos viram bolinhas.
        float w = smoothstep(r - .25, r + .05, max(c.a, eu.a * .0 + min(c.a + .02, eu.a))) * (1. + dot(c.rgb, vec3(.25)) * .5);
        soma += c.rgb * w; peso += w;
      }
      gl_FragColor = vec4(soma / peso, eu.a);
    }`);
  const mFinal = material(`varying vec2 vUv; uniform sampler2D uCor, uBorrado; uniform vec2 uPasso; uniform float uTempo, uLigado; ${COC}
    void main() {
      vec3 c = texture2D(uCor, vUv).rgb;
      if (uLigado > .5) { vec4 b = texture2D(uBorrado, vUv) * .28; for (int i = 0; i < 8; i++) { float a = float(i) * .785; b += texture2D(uBorrado, vUv + vec2(cos(a), sin(a)) * uPasso * (i % 2 == 0 ? 2.2 : 4.)) * .09; } c = mix(c, b.rgb, smoothstep(.06, .32, max(b.a * .9, circulo(distancia(vUv))))); }
      vec2 q = vUv - .5;
      c *= 1. - dot(q, q) * .62;
      c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, 1.1);
      gl_FragColor = vec4(max(c, 0.), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy + fract(uTempo) * 61., vec2(12.9898, 78.233))) * 43758.5453) - .5) * .014;
    }`, { toneMapped: true });

  const passar = (mat, para) => { tela.material = mat; renderer.setRenderTarget(para); renderer.render(cena, cam); };
  return {
    tamanho(w, h) {
      alvo.setSize(w, h);
      metade.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); borrado.setSize(Math.ceil(w / 2), Math.ceil(h / 2));
      u.uPasso.value.set(1 / w, 1 / h); u.uAspecto.value = w / h;
    },
    /** Quanto o fundo amolece: pouco, para ele reconhecer de longe o que quer visitar. */
    fundo(quanto) { u.uMole.value = quanto; },
    ligarDesfoque(sim) { u.uLigado.value = sim ? 1 : 0; },
    desenhar(mundo, camera, foco, tempo) {
      u.uPerto.value = camera.near; u.uLonge.value = camera.far; u.uFoco.value = foco; u.uTempo.value = tempo;
      renderer.setRenderTarget(alvo);
      renderer.render(mundo, camera);
      const sombras = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      if (u.uLigado.value) { passar(mMetade, metade); passar(mBorra, borrado); }
      passar(mFinal, null);
      renderer.shadowMap.autoUpdate = sombras;
    },
  };
}
