// graos.js — a areia no ar. Cada grão leva um pedacinho do volume e só vira chão quando cai.
import * as THREE from 'three';
import { LARGURA, PROFUNDIDADE, alturaEm, depositar, limitar } from '../areia.js';
import { aguaEm, ondular } from '../agua.js';
import { receber } from '../caminhao.js';
import { COR_DO_SOL } from './luz.js';

const N = 7000;

export function criarGraos(cena, areia, agua, caminhao) {
  const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), vol = new Float32Array(N), viva = new Uint8Array(N), tam = new Float32Array(N), tom = new Float32Array(N);
  let proximo = 0, resto = 0;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('tamanho', new THREE.BufferAttribute(tam, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('tom', new THREE.BufferAttribute(tom, 1).setUsage(THREE.DynamicDrawUsage));
  const uEscala = { value: 1 };
  const pontos = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: { uEscala, uSolCor: { value: COR_DO_SOL } },
    vertexShader: `attribute float tamanho, tom; uniform float uEscala; varying float vTom;
      void main() { vTom = tom; vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = tamanho * uEscala / -mv.z;
        if (tamanho <= 0.) gl_Position = vec4(2., 2., 2., 1.); /* já pousou: tamanho 0 ainda pintaria 1 pixel */ }`,
    fragmentShader: `varying float vTom; uniform vec3 uSolCor;
      void main() { vec2 p = gl_PointCoord * 2. - 1.; float r = dot(p, p); if (r > 1.) discard;
        vec3 n = vec3(p.x, -p.y, sqrt(1. - r));
        vec3 cor = mix(vec3(.27, .16, .08), vec3(.74, .53, .31), vTom);
        gl_FragColor = vec4(cor * (.22 + 1.45 * uSolCor * max(dot(n, normalize(vec3(-.7, .62, .3))), 0.)), 1.); }`,
  }));
  pontos.frustumCulled = false;
  cena.add(pontos);

  function nascer(x, y, z, vx, vy, vz, volume, tamanho, molhado) {
    const k = proximo;
    proximo = (proximo + 1) % N;
    if (viva[k]) pousar(k); // reaproveitou um grão no ar: o volume dele não se perde
    viva[k] = 1; vol[k] = volume; tam[k] = tamanho;
    tom[k] = limitar(0.25 + Math.random() * 0.75 - molhado * 0.55, 0, 1);
    pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
    vel[k * 3] = vx; vel[k * 3 + 1] = vy; vel[k * 3 + 2] = vz;
  }
  function pousar(k) {
    const x = limitar(pos[k * 3], -LARGURA / 2 + 0.03, LARGURA / 2 - 0.03), z = limitar(pos[k * 3 + 2], -PROFUNDIDADE / 2 + 0.03, PROFUNDIDADE / 2 - 0.03);
    if (vol[k] > 0) {
      depositar(areia, x, z, vol[k], 0.05, 0.25);
      if (aguaEm(agua, x, z).fundura > 0.03) ondular(agua, x, z, 0.004);
    }
    viva[k] = 0; tam[k] = 0; vol[k] = 0;
  }

  return {
    escala(v) { uEscala.value = v; },
    /** Despeja `volume` por uma boca { x, y, z, rumo, largura, umidade, joga }: a da concha ou a traseira do caminhão. */
    despejar(b, volume) {
      resto += volume;
      const n = Math.min(130, Math.ceil(volume / 0.0000042));
      const s = Math.sin(b.rumo), c = Math.cos(b.rumo);
      for (let i = 0; i < n; i += 1) {
        const lado = (Math.random() - 0.5) * b.largura, r = (Math.random() - 0.2) * 0.13;
        nascer(b.x + c * lado + s * r, b.y + Math.random() * 0.07, b.z - s * lado + c * r,
          (Math.random() - 0.5) * 0.16 + s * b.joga, -0.3 - Math.random() * 0.5, (Math.random() - 0.5) * 0.16 + c * b.joga, resto / n, 0.009 + Math.random() * 0.009, b.umidade);
      }
      resto = 0;
    },
    /** Tudo o que está no ar cai já (a página vai fechar). */
    pousarTodos() { for (let k = 0; k < N; k += 1) if (viva[k]) pousar(k); },
    /** Uns grãos pulam enquanto os dentes rasgam a areia (só enfeite, sem volume). */
    rasgar(m, forca) {
      const n = Math.min(10, Math.floor(forca * 9 + Math.random()));
      const s = Math.sin(m.giro), c = Math.cos(m.giro);
      for (let i = 0; i < n; i += 1) {
        const lado = (Math.random() - 0.5) * 0.4, x = m.concha.x + c * lado - s * 0.13, z = m.concha.z - s * lado - c * 0.13;
        nascer(x, alturaEm(areia, x, z) + 0.02, z, (Math.random() - 0.5) * 0.7, 0.4 + Math.random() * 0.8, (Math.random() - 0.5) * 0.7, 0, 0.008 + Math.random() * 0.009, 0.4);
      }
    },
    mover(dt) {
      let noAr = 0;
      for (let k = 0; k < N; k += 1) {
        if (!viva[k]) continue;
        const q = k * 3;
        vel[q + 1] -= 7.5 * dt;
        pos[q] += vel[q] * dt; pos[q + 1] += vel[q + 1] * dt; pos[q + 2] += vel[q + 2] * dt;
        if (receber(caminhao, pos[q], pos[q + 1], pos[q + 2], vol[k])) { viva[k] = 0; tam[k] = 0; vol[k] = 0; continue; }
        const w = aguaEm(agua, pos[q], pos[q + 2]);
        if (pos[q + 1] <= Math.max(alturaEm(areia, pos[q], pos[q + 2]), w.fundura > 0.01 ? w.nivel : 0)) pousar(k); else noAr += 1;
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.tamanho.needsUpdate = true; geo.attributes.tom.needsUpdate = true;
      return noAr;
    },
    volumeNoAr() { let s = 0; for (let k = 0; k < N; k += 1) if (viva[k]) s += vol[k]; return s; },
  };
}
