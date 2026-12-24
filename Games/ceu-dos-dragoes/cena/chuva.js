// cena/chuva.js — as cortinas de chuva: tiras altas que caem da nuvem escura até o mar.
import * as THREE from 'three';
import { LADO, dado } from '../nuvem.js';
import { SOL_NA_NUVEM } from './luz.js';

const TIRAS = 84;
export function criarCortinas(u) {
  const g = new THREE.InstancedBufferGeometry(), P = [], I = []; for (let j = 0; j <= 6; j += 1) for (const x of [-1, 1]) P.push(x, j / 6, 0); for (let j = 0; j < 6; j += 1) { const a = j * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const L = []; for (let c = 0; c < 4; c += 1) for (let i = 0; i < TIRAS; i += 1) { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / TIRAS); L.push(Math.cos(a) * r, Math.sin(a) * r, c, dado(i, c, 21)); }
  g.setAttribute('aL', new THREE.InstancedBufferAttribute(new Float32Array(L), 4)); g.instanceCount = TIRAS * 4;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */`precision highp sampler3D; attribute vec4 aL; uniform vec4 uChuvas[4]; uniform float uChuvaY[4]; uniform vec3 uSol, uOlho; varying vec3 vP; varying vec4 vI; ${SOL_NA_NUVEM}
      void main() { int c = int(aL.z + .5); vec4 k = uChuvas[c]; if (k.w < .01) { gl_Position = vec4(0., 0., -9., 1.); return; } float topo = uChuvaY[c] + 34.; vec2 o = k.xy + aL.xy * k.z * .7; o -= ${LADO.toFixed(1)} * floor((o - uOlho.xz) / ${LADO.toFixed(1)} + .5);
        vec2 d = normalize(o - uOlho.xz + 1e-4), l = vec2(-d.y, d.x); float y = position.y * topo; vec2 q = o + l * position.x * 34. + vec2(.18, -.1) * (y - topo); vP = vec3(q.x, y, q.y); float D = distance(vP, uOlho);
        float e = 0.; for (int i = 1; i < 6; i++) { vec3 p = mix(uOlho, vP, float(i) * .165); e += smoothstep(.12, .7, texture(uGrade, (p - GO) / GT).r) * D * .165; } // a nuvem na frente esconde
        vI = vec4(position.x, k.w * exp(-e * .014) * smoothstep(14., 60., D), aL.w, solAli(vP)); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); vI.y *= smoothstep(1., .82, position.y) * (1. - .92 * dot(aL.xy, aL.xy)); }`,
    fragmentShader: /* glsl */`precision highp sampler3D; uniform sampler3D uCouve; uniform sampler2D uZ; uniform vec3 uCorSol; uniform float uTempo; varying vec3 vP; varying vec4 vI;
      void main() { if (texture2D(uZ, gl_FragCoord.xy / vec2(textureSize(uZ, 0))).r < gl_FragCoord.z) discard; float x = vI.x * 34. + vI.z * 90., rajada = texture(uCouve, vec3(vP.xz / 95. + uTempo * .05, .3)).r;
        float n = texture(uCouve, vec3(x / 9., vP.y / 190. + uTempo * 1.05 + vI.z, vI.z)).r * .6 + texture(uCouve, vec3(x / 3.1, vP.y / 90. + uTempo * 1.9, vI.z + .4)).r * .4, a = (.25 + smoothstep(.35, .8, n)) * smoothstep(1., .25, abs(vI.x)) * vI.y * .12; a *= smoothstep(.15, .6, rajada) * 1.25 * smoothstep(0., 70. + 60. * vI.z, vP.y);
        gl_FragColor = vec4((vec3(.2, .25, .35) + uCorSol * .1 * vI.w) * a, a); }`,
  })); m.frustumCulled = false; m.renderOrder = 18; return m;
}
