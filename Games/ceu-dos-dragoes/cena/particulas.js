// particulas.js — fogo, névoa e água que voam soltos. Tudo num desenho só; a placa de vídeo esconde o que a nuvem cobre.
import * as THREE from 'three';
import { SOL_NA_NUVEM } from './luz.js';

export const FOGO = 0, NEVOA = 1, AGUA = 2, ESPUMA = 3; // brilho (fagulha) é um FOGO bem pequeno
const MAX = 2200;

export function criarParticulas(u) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = ['aP', 'aV', 'aC', 'aD'].map((n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; });
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide,
    vertexShader: /* glsl */`precision highp sampler3D; attribute vec4 aP, aV, aC, aD; varying vec2 vQ; varying vec4 vC, vD; varying float vS; uniform vec3 uSol, uOlho; ${SOL_NA_NUVEM}
      void main() { vec4 c = viewMatrix * vec4(aP.xyz, 1.); vec2 q = position.xy; vQ = q; vC = aC; vD = aD; float a = aD.w, tipo = aD.x;
        if (tipo > 2.5) { vec3 w = aP.xyz + vec3(q.x * cos(a) - q.y * sin(a), 0., q.x * sin(a) + q.y * cos(a)) * aP.w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }
        else { vec3 v = (viewMatrix * vec4(aV.xyz, 0.)).xyz; float l = length(v.xy); vec2 e = l > .001 ? v.xy / l : vec2(cos(a), sin(a)); if (tipo > .5 && tipo < 1.5) e = vec2(cos(a), sin(a)); vec2 s = vec2(1. + aV.w * min(1., l / max(length(v), .001) * 1.4), 1.) * aP.w; q *= s; c.xy += e * q.x + vec2(-e.y, e.x) * q.y; gl_Position = projectionMatrix * c; }
        float d = 0.; if (tipo < 2.5) for (int i = 0; i < 5; i++) { vec3 p = mix(uOlho, aP.xyz, 1. - float(i) * .11); d += smoothstep(.12, .7, texture(uGrade, (p - GO) / GT).r) * distance(uOlho, aP.xyz) * .11; } // a nuvem na frente esconde
        vC.a *= exp(-d * (tipo < .5 ? .035 : .012)) * (tipo < .5 ? 1. : smoothstep(3., 16., -c.z)); vS = solAli(aP.xyz); if (vC.a < .004) gl_Position = vec4(0., 0., -9., 1.); }`,
    fragmentShader: /* glsl */`precision highp sampler3D; uniform sampler3D uCouve; uniform vec3 uCorSol, uSol; varying vec2 vQ; varying vec4 vC, vD; varying float vS;
      void main() { float r = length(vQ), k = vD.z, s = vD.y; if (r > 1.) discard;
        if (vD.x < .5) { // fogo: miolo claro que se desmancha em línguas
          vec2 q = vQ * .23 + s; float n = texture(uCouve, vec3(q - vec2(k * .5, 0.), s + k * .35)).r * .6 + texture(uCouve, vec3(q * 2.7 - vec2(k * .9, 0.), s * 3. + k * .5)).r * .4;
          float h = (1. - r) * 1.55 + (n - .5) * (2.2 + k * 1.6) - k * 1.0 - .1; if (vC.b > 1.5) h = (1. - r) * 1.4; if (h < .01) discard; h = min(h, 1.25) * (1. - k * .45);
          vec3 c = mix(vec3(1.1, .09, .01), vec3(5., 1.05, .08), smoothstep(.05, .55, h)); c = mix(c, vec3(13., 5.4, 1.1), smoothstep(.55, 1.2, h) * (1. - k * .75)); c *= mix(vec3(1.), vec3(.62, .3, .16), smoothstep(.5, 1., k)); float a = smoothstep(.0, .3, h) * vC.a; gl_FragColor = vec4(c * a * .46 * (vC.b > 1.5 ? 1.3 : 1.), a * .5); return; }
        if (vD.x > 2.5) { float n = texture(uCouve, vec3(vQ * .35 + s, s + k * .1)).r; float a = smoothstep(1., .35, r) * smoothstep(.38 + k * .22, .72 + k * .15, n) * vC.a; gl_FragColor = vec4(vC.rgb * (vec3(.2, .23, .3) + uCorSol * .22 * vS) * a, a); return; }
        if (vD.x > 1.5) { float a = smoothstep(1., .2, r) * vC.a; gl_FragColor = vec4((vec3(.34, .4, .5) + uCorSol * .42 * vS) * a, a); return; }
        float n = texture(uCouve, vec3(vQ * .3 + s, s * 2. + k * .22)).r * .62 + texture(uCouve, vec3(vQ * .85 + s, s + k * .4)).r * .38; float a = smoothstep(1., .1, r) * smoothstep(.3 + k * .12, .75 + k * .1, n + (1. - r) * .25) * vC.a; if (a < .003) discard;
        vec3 luz = vec3(.2, .23, .33) + uCorSol * (.12 + .22 * n) * vS; gl_FragColor = vec4(vC.rgb * luz * a, a); }`,
  })); m.frustumCulled = false; m.renderOrder = 20;
  const vivas = []; let volta = 0;
  return {
    malha: m, vivas,
    /** { p, v, tipo, vida, r0, r1, alfa, cor, freio, peso, estica } — r0 e r1: tamanho ao nascer e ao morrer. */
    nascer(o) { if (vivas.length >= MAX) { vivas[volta % MAX] = null; vivas.splice(volta % MAX, 1); volta += 97; } vivas.push({ freio: 0, peso: 0, estica: 0, alfa: 1, cor: [1, 1, 1], idade: 0, semente: Math.random() * 7, giro: Math.random() * 6.283, roda: (Math.random() - 0.5) * 0.7, ...o }); },
    andar(dt, apaga = 1) {
      let n = 0;
      for (let i = 0; i < vivas.length; i += 1) {
        const o = vivas[i]; o.idade += o.tipo === FOGO ? dt * apaga : dt; if (o.idade >= o.vida || (o.tipo === AGUA && o.p[1] < -0.5 && o.v[1] < 0)) continue; vivas[n] = o; const f = Math.exp(-dt * o.freio);
        o.v[0] *= f; o.v[1] = o.v[1] * f - o.peso * dt; o.v[2] *= f; for (let e = 0; e < 3; e += 1) o.p[e] += o.v[e] * dt; o.giro += o.roda * dt;
        const k = o.idade / o.vida, r = o.r0 + (o.r1 - o.r0) * (o.tipo === FOGO ? k ** 0.9 * (1 - 0.55 * k ** 5) : 1 - (1 - k) ** 1.8), a = o.alfa * Math.min(1, k * (o.tipo === FOGO ? 30 : 7)) * (o.tipo === FOGO ? Math.min(1, (1 - k) * 4) : (1 - k) ** 1.3);
        A[0].setXYZW(n, o.p[0], o.p[1], o.p[2], r); A[1].setXYZW(n, o.v[0], o.v[1], o.v[2], o.estica); A[2].setXYZW(n, o.cor[0], o.cor[1], o.cor[2], a); A[3].setXYZW(n, o.tipo, o.semente, k, o.giro); n += 1;
      }
      vivas.length = n; g.instanceCount = n; m.visible = n > 0; for (const a of A) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
    },
  };
}

/** Fitas de vapor que saem das pontas das asas quando ele corre ou faz curva fechada. */
export function criarFitas(u, N = 54) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(N * 4 * 3), dad = new Float32Array(N * 4 * 2), idx = []; for (let k = 0; k < 2; k += 1) for (let i = 0; i < N - 1; i += 1) { const a = (k * N + i) * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aD', new THREE.BufferAttribute(dad, 2).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `precision highp sampler3D; attribute vec2 aD; varying vec2 vD; varying float vS; uniform vec3 uSol; ${SOL_NA_NUVEM} void main() { vD = aD; vS = solAli(position); vec4 c = viewMatrix * vec4(position, 1.); vD.y *= smoothstep(9., 26., -c.z); gl_Position = projectionMatrix * c; }`,
    fragmentShader: 'varying vec2 vD; varying float vS; uniform vec3 uCorSol; void main() { float a = pow(max(0., 1. - abs(vD.x)), 1.6) * vD.y; gl_FragColor = vec4((vec3(.24, .27, .36) + uCorSol * .3 * vS) * a, a); }' })); m.frustumCulled = false; m.renderOrder = 19;
  const fio = [[], []], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  return { malha: m, andar(dt, pontas, forca, olho) {
    pontas.forEach((p, k) => {
      const f = fio[k]; for (const q of f) q.idade += dt; if (f.length > 1 && f[1].p.distanceToSquared(p) < 1.2) { f[0].p.copy(p); f[0].forca = forca; } else f.unshift({ p: p.clone(), forca, idade: 0 }); if (f.length > N) f.length = N;
      for (let i = 0; i < N; i += 1) { const q = f[Math.min(i, f.length - 1)], ant = f[Math.max(0, Math.min(i, f.length - 1) - 1)], prox = f[Math.min(f.length - 1, i + 1)], w = Math.min(0.9, 0.1 + q.idade * 0.8), e = (k * N + i) * 2; a.subVectors(ant.p, prox.p); b.subVectors(olho, q.p); c.crossVectors(a, b); if (c.lengthSq() > 1e-9) c.normalize(); const al = q.forca * Math.exp(-q.idade * 1.7) * Math.min(1, i / 2) * (1 - i / N) * 0.3;
        for (const s of [0, 1]) { const o = (e + s) * 3, d = s ? w : -w; pos[o] = q.p.x + c.x * d; pos[o + 1] = q.p.y + c.y * d; pos[o + 2] = q.p.z + c.z * d; dad[(e + s) * 2] = s ? 1 : -1; dad[(e + s) * 2 + 1] = al; } }
    }); g.attributes.position.needsUpdate = true; g.attributes.aD.needsUpdate = true;
  } };
}
