// luz.js — a luz do fim da tarde, escrita uma vez só e usada por céu, mar, pedra e nuvem.
import * as THREE from 'three';
import { ALTO, BASE, LADO } from '../nuvem.js';

export const SOL = new THREE.Vector3(0.62, 0.235, -0.78).normalize();
export const COR_DO_SOL = new THREE.Color(5.2, 3.35, 1.85);
export const NEBLINA = 5200;
export const CEU = /* glsl */`
uniform vec3 uSol, uCorSol, uOlho; uniform highp sampler3D uCouve;
vec3 ceuBase(vec3 d) {
  float h = max(d.y, 0.), s = max(dot(d, uSol), 0.), lado = .5 + .5 * dot(normalize(d.xz + 1e-5), normalize(uSol.xz));
  vec3 alto = mix(vec3(.035, .095, .235), vec3(.075, .19, .4), exp(-h * 1.6)), perto = mix(vec3(.4, .4, .5), vec3(.9, .47, .2), lado * lado);
  vec3 c = mix(alto, perto, exp(-h * mix(6., 4.6, lado)) * .94);
  c += vec3(1., .47, .16) * pow(s, 6.) * .26 + vec3(1., .62, .28) * pow(s, 34.) * .62 + vec3(1., .78, .46) * pow(s, 260.) * 2.4; return c;
}
vec3 ceuInteiro(vec3 d) {
  vec3 c = ceuBase(d); float h = d.y;
  if (h > .015) { // cirros: riscos finos bem altos, acesos por baixo
    vec2 p = d.xz / (h + .16); vec2 q = vec2(p.x * .8 + p.y * .6, p.y * .8 - p.x * .6); q += (texture(uCouve, vec3(p * .12, .7)).r - .5) * .5;
    float f = texture(uCouve, vec3(q * vec2(.1, .34), .2)).r * .55 + texture(uCouve, vec3(q * vec2(.27, .95), .5)).r * .3 + texture(uCouve, vec3(q * vec2(.7, 2.6), .9)).r * .15;
    float m = smoothstep(.4, .68, texture(uCouve, vec3(p * .055, .05)).r), k = smoothstep(.42, .8, f) * m * smoothstep(.015, .2, h) * .75, s = max(dot(d, uSol), 0.);
    c = mix(c, mix(vec3(.62, .5, .52), vec3(1.15, .68, .38), .2 + .75 * pow(s, 2.5)), k);
  }
  float s = dot(d, uSol); c += vec3(30., 21., 11.) * smoothstep(.99985, .99996, s); return c;
}`;
/** Quanto sol passa pelas nuvens até o ponto. */
export const SOL_NA_NUVEM = /* glsl */`
uniform highp sampler3D uGrade; const vec3 GO = vec3(${(-LADO / 2).toFixed(1)}, ${BASE.toFixed(1)}, ${(-LADO / 2).toFixed(1)}), GT = vec3(${LADO.toFixed(1)}, ${ALTO.toFixed(1)}, ${LADO.toFixed(1)});
float solAli(vec3 p) { if (p.y < GO.y) p += uSol * ((GO.y + 9. - p.y) / uSol.y); return texture(uGrade, (p - GO) / GT).g; }`;
/** A cor de longe se perde no ar. */
export const AR = /* glsl */`vec3 comAr(vec3 c, vec3 d, float L) { float k = 1. - exp(-max(L - 250., 0.) / ${NEBLINA.toFixed(1)}); vec3 h = ceuBase(normalize(vec3(d.x, .035, d.z))) * vec3(.6, .66, .76); return mix(c, h, k * .92); }`;
