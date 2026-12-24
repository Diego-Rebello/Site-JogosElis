// cena/lente.js — desenha a água na lente: um vidro que guarda as contas miúdas e, por cima, as gotas que andam.
import * as THREE from 'three';

const LOTE = 512;
export function criarLente(gotas) {
  const alvo = () => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), vidro = alvo(), grossas = alvo(), cam = new THREE.Camera(), cena = new THREE.Scene(), asp = { value: 1 };
  const lote = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const n of ['aG', 'aE']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(LOTE * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); } return g; };
  const VERT = 'attribute vec4 aG, aE; uniform float uAsp; varying vec2 vQ; varying vec4 vE; varying float vS; void main() { vQ = position.xy * 1.25; vE = aE; vS = aG.w; vec2 q = vQ * vec2(1. + aE.z, 1.) * aG.z; q = aE.xy * q.x + vec2(-aE.y, aE.x) * q.y; vec2 p = aG.xy + q; gl_Position = vec4(p.x / uAsp * 2. - 1., p.y * 2. - 1., 0., 1.); }';
  // cada gota: para onde ela entorta a luz (rg), a que distância está da borda (b) e a altura da água (a)
  const FORMA = `varying vec2 vQ; varying vec4 vE; varying float vS; void main() { vec2 q = vQ; float t = vE.z; q.y *= 1. + t * .5 * (.5 - q.x * .5); q.x += t * .12; float a = atan(q.y, q.x), s = vS * 40.; float r = length(q) * (1. + (.07 * sin(a * 2. + s) + .055 * sin(a * 3. + s * 1.7) + .03 * sin(a * 5. + s * .6)) * vE.w); if (r > 1.) discard; vec2 n = normalize(q + 1e-5) * r * mix(.55, 1., r * r); n = vE.xy * n.x + vec2(-vE.y, vE.x) * n.y; gl_FragColor = vec4(n * .5 + .5, r, sqrt(1. - r * r)); }`;
  const mat = (fragmentShader, extra) => new THREE.ShaderMaterial({ uniforms: { uAsp: asp }, vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending, ...extra });
  const mForma = mat(FORMA), mLimpa = mat('varying vec2 vQ; void main() { float r = length(vQ); if (r > 1.) discard; gl_FragColor = vec4(0., 0., 0., smoothstep(1., .75, r)); }', { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  // o fio de água atrás da gota: baixo, só entorta a luz para os lados
  const mFio = mat('varying vec2 vQ; varying vec4 vE; void main() { vec2 q = vQ; if (abs(q.y) > 1. || abs(q.x) > 1.1) discard; vec2 n = vec2(-vE.y, vE.x) * q.y * .8; gl_FragColor = vec4(n * .5 + .5, abs(q.y) * .8, .3 * sqrt(1. - q.y * q.y)); }');
  // secar: a altura da água baixa um tiquinho por vez, e a conta encolhe
  const mSeca = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.ReverseSubtractEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'void main() { gl_FragColor = vec4(0., 0., 0., 1. / 255.); }' });
  const malha = new THREE.Mesh(lote(), mForma), folha = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mSeca); for (const m of [malha, folha]) { m.frustumCulled = false; m.visible = false; cena.add(m); }
  let seca = 0, novo = true; const [G, E] = ['aG', 'aE'].map(n => malha.geometry.attributes[n]);
  const mostrar = (renderer, m) => { malha.visible = m === malha; folha.visible = m === folha; renderer.render(cena, cam); };
  const soltar = (renderer, material, n) => { if (!n) return; malha.material = material; malha.geometry.instanceCount = n; for (const a of [G, E]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } mostrar(renderer, malha); };
  const lista = (renderer, material, l, fio = false) => { for (let i = 0; i < l.length;) { let n = 0; for (; n < LOTE && i < l.length; n += 1, i += 4) { G.setXYZW(n, l[i], l[i + 1], l[i + 2], l[i + 3]); if (fio) E.setXYZW(n, Math.cos(l[i + 3]), Math.sin(l[i + 3]), 0.5, 1); else E.setXYZW(n, 1, 0, 0.12 * l[i + 3], 1); } soltar(renderer, material, n); } l.length = 0; };
  return {
    vidro: vidro.texture, grossas: grossas.texture,
    tamanho(l, a) { const h = Math.min(a, 1100), w = Math.round(l / a * h); if (vidro.width === w && vidro.height === h) return; vidro.setSize(w, h); grossas.setSize(w, h); asp.value = gotas.aspecto = l / a; novo = true; },
    /** Atualiza o vidro. Devolve quanto de água há (0: não precisa desenhar). */
    desenhar(renderer, tempo) {
      if (gotas.molhada <= 0) return 0; const auto = renderer.autoClear, cor = new THREE.Color(), alfa = renderer.getClearAlpha(); renderer.getClearColor(cor); renderer.autoClear = false; renderer.setClearColor(0, 0);
      renderer.setRenderTarget(vidro); if (novo) { renderer.clear(); novo = false; }
      if (tempo - seca > 0.075 || tempo < seca) { seca = tempo; mostrar(renderer, folha); } // 255 passos: uma conta seca em uns 19 s
      lista(renderer, mLimpa, gotas.limpa); lista(renderer, mFio, gotas.filetes, true); lista(renderer, mForma, gotas.miudas);
      renderer.setRenderTarget(grossas); renderer.clear(); let n = 0;
      for (const o of gotas.vivas) { const v = Math.hypot(o.vx, o.vy), anda = Math.min(1, v * 3), e = Math.min(1.1, v * 2.6); G.setXYZW(n, o.x, o.y, o.r * Math.min(1, 0.3 + o.nasce * 7), o.semente); E.setXYZW(n, v > 0.004 ? o.vx / v : 0, v > 0.004 ? o.vy / v : -1, e, 1.25 - anda * 0.7); n += 1; }
      soltar(renderer, mForma, n); renderer.autoClear = auto; renderer.setClearColor(cor, alfa); return Math.min(1, gotas.molhada * 4);
    },
  };
}
/** Trecho para o passe final: o que se vê através da água. Usa `uNitida` (imagem) e `uMacia` (a mesma, menor). */
export const NA_LENTE = /* glsl */`
vec3 naLente(vec3 c, vec2 v) { vec4 g = texture2D(uGrossas, v), m = texture2D(uVidro, v); bool grande = g.a > .02; if (!grande) g = m; if (g.a < .03) return c;
  vec2 n = g.rg * 2. - 1.; float r = g.b, b = smoothstep(.03, grande ? .34 : .5, g.a); vec2 q = clamp(v - n * vec2(.17, .24) * (grande ? 1. : .8), .003, .997);
  vec3 w = mix(texture2D(uMacia, q).rgb, texture2D(uJunto, q).rgb, grande ? .5 : .15); // a gota mostra o céu de cabeça para baixo
  float cima = dot(n, uSolNaTela); w *= 1.08 - .5 * smoothstep(.55, 1., r) * (.62 + .38 * cima);                       // beirada escura, mais do lado do sol
  w += uBrilhoNaTela * (smoothstep(.2, .02, length(n - uSolNaTela * .52)) * .9 + .16 * smoothstep(.45, .85, -cima) * smoothstep(.98, .8, r)); // o ponto do sol e o arco de luz do outro lado
  return mix(c, w, b); }`;
