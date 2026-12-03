// relva.js — tufos de capim e florzinhas em volta do dragão (2 chamadas de desenho), com vento.

import * as THREE from 'three';
import { alturaDoTerreno, corDoChao, criarSorteio, inclinacao, ruido } from '../../../Games/ilhas-dos-dragoes/mundo.js';
import { alturaDaMalha } from '../../../Games/ilhas-dos-dragoes/cena/rios.js';

const CASA = 1.15;
export const RAIO_DA_RELVA = 42;
const MAX_TUFOS = 4600;
const MAX_FLORES = 420;
const CORES_FLOR = [0xffffff, 0xffd84d, 0xff8fb8, 0xb79bff];

function tufo() {
  const pos = [];
  const alto = [];
  const folhas = 6;
  for (let i = 0; i < folhas; i += 1) {
    const a = (i / folhas) * Math.PI * 2 + 0.4 * (i % 2);
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const [r, h, larg, cai] = [0.1 + (i % 3) * 0.05, 0.42 + (i % 3) * 0.14, 0.055, 0.2 + (i % 2) * 0.1];
    const p = (lado, y, fora) => [c * (r + fora) - s * lado, y, s * (r + fora) + c * lado];
    const b0 = p(-larg, -0.08, 0);
    const b1 = p(larg, -0.08, 0);
    const m0 = p(-larg * 0.75, h * 0.6, cai * 0.4);
    const m1 = p(larg * 0.75, h * 0.6, cai * 0.4);
    const t = p(0, h, cai);
    pos.push(...b0, ...b1, ...m1, ...b0, ...m1, ...m0, ...m0, ...m1, ...t);
    alto.push(0, 0, 0.6, 0, 0.6, 0.6, 0.6, 0.6, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  // a luz do capim é a do chão: normal para cima, sem folhas pretas
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length / 3).fill([0, 1, 0]).flat(), 3));
  g.setAttribute('aAlto', new THREE.Float32BufferAttribute(alto, 1));
  return g;
}

function flor() {
  const pos = [];
  const alto = [];
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    const b = a + 0.62;
    const c = a - 0.62;
    pos.push(0, 0.46, 0, Math.cos(b) * 0.1, 0.5, Math.sin(b) * 0.1, Math.cos(a) * 0.19, 0.5, Math.sin(a) * 0.19);
    pos.push(0, 0.46, 0, Math.cos(a) * 0.19, 0.5, Math.sin(a) * 0.19, Math.cos(c) * 0.1, 0.5, Math.sin(c) * 0.1);
    alto.push(1, 1, 1, 1, 1, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length / 3).fill([0, 1, 0]).flat(), 3));
  g.setAttribute('aAlto', new THREE.Float32BufferAttribute(alto, 1));
  return g;
}

export function criarRelva(cena) {
  const uTempo = { value: 0 };
  const uFoco = { value: new THREE.Vector3() };
  const uCorpo = { value: new THREE.Vector3(0, -1000, 0) };
  const material = (clarear) => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide });
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { uTempo, uFoco, uCorpo });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aAlto;\nuniform float uTempo;\nuniform vec3 uFoco;\nuniform vec3 uCorpo;\nvarying float vAlto;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vAlto = aAlto;
          vec3 pe = instanceMatrix[3].xyz;
          transformed *= 1.0 - smoothstep(${(RAIO_DA_RELVA * 0.7).toFixed(1)}, ${RAIO_DA_RELVA.toFixed(1)}, distance(pe.xz, uFoco.xz));
          float brisa = sin(uTempo * 1.7 + pe.x * 0.22 + pe.z * 0.16) * 0.10 + sin(uTempo * 3.9 + pe.x * 1.3) * 0.035;
          transformed.xz += vec2(brisa, brisa * 0.6) * aAlto;
          // o capim abre onde o dragão pisa ou passa rente
          vec2 fuga = pe.xz - uCorpo.xz;
          float pisa = (1.0 - smoothstep(0.4, 2.4, length(fuga))) * (1.0 - smoothstep(0.5, 4.0, abs(pe.y - uCorpo.y)));
          transformed.y *= 1.0 - 0.65 * pisa;`)
        // a normal é sempre "para cima": sem isto a folha de costas fica preta
        .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalMatrix * vec3(0.0, 1.0, 0.0);');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vAlto;')
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
        .replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb *= ${clarear ? 'mix(0.82, 1.35, vAlto)' : '1.0'};`);
    };
    return m;
  };
  const capim = new THREE.InstancedMesh(tufo(), material(true), MAX_TUFOS);
  const flores = new THREE.InstancedMesh(flor(), material(false), MAX_FLORES);
  for (const inst of [capim, flores]) {
    inst.frustumCulled = false;
    inst.receiveShadow = true;
    inst.count = 0;
    cena.add(inst);
  }
  const mtx = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const eixoY = new THREE.Vector3(0, 1, 0);
  const p = new THREE.Vector3();
  const e = new THREE.Vector3();
  const cor = new THREE.Color();
  let ultimoX = Infinity;
  let ultimoZ = Infinity;

  function refazer(fx, fz) {
    let nt = 0;
    let nf = 0;
    const r = RAIO_DA_RELVA + 5;
    for (let i = Math.floor((fx - r) / CASA); i <= (fx + r) / CASA; i += 1) {
      for (let j = Math.floor((fz - r) / CASA); j <= (fz + r) / CASA; j += 1) {
        const sorte = criarSorteio((i * 73856093) ^ (j * 19349663));
        sorte();
        const x = (i + sorte()) * CASA;
        const z = (j + sorte()) * CASA;
        if (Math.hypot(x - fx, z - fz) > r) continue;
        // manchas: capim cheio aqui, ralo ali
        const mancha = ruido(x / 11, z / 11, 91);
        if (sorte() > 0.72 + mancha * 0.5) continue;
        const h = alturaDoTerreno(x, z);
        if (h < 2.6) continue;
        const n = ruido(x / 9, z / 9, 5);
        const hex = corDoChao(x, h, z, inclinacao(x, z), n);
        cor.setHex(hex);
        if (cor.g < cor.r * 1.25 || cor.g < cor.b * 1.6) continue; // só onde o chão é verde
        const y = alturaDaMalha(alturaDoTerreno, x, z);
        q.setFromAxisAngle(eixoY, sorte() * Math.PI * 2);
        if (nt < MAX_TUFOS) {
          const t = 0.6 + sorte() * 0.5 + Math.max(0, mancha) * 0.35;
          capim.setMatrixAt(nt, mtx.compose(p.set(x, y, z), q, e.set(t, t * (0.8 + sorte() * 0.5), t)));
          capim.setColorAt(nt, cor);
          nt += 1;
        }
        if (nf < MAX_FLORES && ruido(x / 6, z / 6, 37) > 0.2 && sorte() < 0.5) {
          const t = 0.62 + sorte() * 0.35;
          flores.setMatrixAt(nf, mtx.compose(p.set(x + 0.3, y, z), q, e.set(t, t, t)));
          flores.setColorAt(nf, cor.setHex(CORES_FLOR[Math.floor(sorte() * 4)]));
          nf += 1;
        }
      }
    }
    capim.count = nt;
    flores.count = nf;
    for (const inst of [capim, flores]) {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    }
  }

  return {
    capim,
    flores,
    /** `foco` é o dragão. Muito alto, o capim some: não dá para ver. */
    atualizar(t, foco) {
      uTempo.value = t;
      uFoco.value.copy(foco);
      uCorpo.value.copy(foco);
      const alto = foco.y - Math.max(0, alturaDoTerreno(foco.x, foco.z)) > 34;
      capim.visible = !alto;
      flores.visible = !alto;
      if (alto || Math.hypot(foco.x - ultimoX, foco.z - ultimoZ) < 4.5) return;
      ultimoX = foco.x;
      ultimoZ = foco.z;
      refazer(foco.x, foco.z);
    },
  };
}
