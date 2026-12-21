// plantas.js — plantas do vale com cor por vértice, prontas para InstancedMesh.
// Copiado da referência P21 (docs/planos/p21-referencia/plantas.js), Etapa 0B.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const cor = hex => new THREE.Color(hex);

function pintada(g, hexDe, hexAte, t) {
  const p = g.attributes.position;
  const [a, b, c] = [cor(hexDe), cor(hexAte), new THREE.Color()];
  const cores = [];
  for (let i = 0; i < p.count; i += 1) { c.copy(a).lerp(b, t(p.getX(i), p.getY(i), p.getZ(i))); cores.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3));
  g.deleteAttribute('uv');
  return g;
}

/** Uma folha de samambaia: nervura em arco e folíolos dos dois lados. Nasce na origem e sai para +z. */
function fronde(comprimento, largura, caida, subida = 0.35, pares = 9) {
  const pos = [];
  const nivel = [];
  const eixo = t => [t * comprimento, Math.sin(t * Math.PI * 0.55) * comprimento * subida - t * t * comprimento * caida];
  for (let i = 0; i < pares; i += 1) {
    const t0 = 0.1 + (i / pares) * 0.86;
    const [z0, y0] = eixo(t0);
    const [z1, y1] = eixo(Math.min(1, t0 + 0.105));
    const larg = largura * Math.sin(Math.min(1, 0.22 + t0 * 0.95) * Math.PI) ** 0.7;
    for (const l of [1, -1]) {
      const [px, py, pz] = [l * larg, y1 - larg * 0.28, z1 + larg * 0.35];
      pos.push(0, y0, z0, px, py, pz, 0, y1, z1);
      nivel.push(t0, 1, t0);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  // luz de copa: normais puxadas para cima, para a folha não virar um recorte preto
  const n = g.attributes.normal;
  const v = new THREE.Vector3();
  for (let i = 0; i < n.count; i += 1) { v.fromBufferAttribute(n, i); if (v.y < 0) v.negate(); v.y += 0.9; v.normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  g.userData.nivel = nivel;
  return g;
}

function coroa(quantas, altura, args, hexDe, hexAte, { inclina = 0, desce = 0 } = {}) {
  return Array.from({ length: quantas }, (_, i) => {
    const g = fronde(...args);
    const { nivel } = g.userData;
    let i0 = 0;
    pintada(g, hexDe, hexAte, () => nivel[i0++] * 0.9);
    g.rotateX(-inclina);
    g.rotateY((i / quantas) * Math.PI * 2 + desce);
    g.translate(0, altura, 0);
    return g;
  });
}

/** Samambaiaçu: tronco peludo e a copa de folhas em arco, 5 a 6 m. É a árvore do vale. */
export function geoSamambaiacu() {
  const tronco = new THREE.CylinderGeometry(0.2, 0.34, 4.3, 9, 8).toNonIndexed();
  const p = tronco.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const y = p.getY(i) + 2.15;
    const anel = 1 + 0.13 * Math.sin(y * 9);
    p.setXYZ(i, p.getX(i) * anel + Math.sin(y * 0.42) * 0.42, y, p.getZ(i) * anel);
  }
  tronco.computeVertexNormals();
  pintada(tronco, 0x6b4a33, 0x9a7048, (x, y) => (Math.sin(y * 9) * 0.5 + 0.5) * 0.8);
  const copa = [...coroa(10, 4.2, [3.1, 0.62, 0.62, 0.42, 10], 0x3f9a3c, 0x9bdc58), ...coroa(7, 4.3, [2.1, 0.48, 0.2, 0.62, 8], 0x57b548, 0xb9ec6e, { desce: 0.3 })];
  copa.forEach(g => g.translate(Math.sin(4.2 * 0.42) * 0.42, 0, 0));
  return mergeGeometries([tronco, ...copa], false);
}

/** Cicadácea: a moita de folhas do chão. Não tem colisão. */
export function geoCicadea() {
  const bulbo = new THREE.SphereGeometry(0.3, 8, 6).toNonIndexed().translate(0, 0.15, 0);
  pintada(bulbo, 0x7a5638, 0xa87c4c, (x, y) => y * 2);
  return mergeGeometries([bulbo, ...coroa(9, 0.22, [1.35, 0.3, 0.42, 0.72, 7], 0x3c8f45, 0x8fd65a), ...coroa(5, 0.3, [0.9, 0.24, 0.1, 0.95, 6], 0x58b54e, 0xc2ef78, { desce: 0.35 })], false);
}

/** Tufo de grama: 5 lâminas curvas. */
export function geoTufo() {
  const laminas = [];
  for (let i = 0; i < 5; i += 1) {
    const a = i * 1.257 + 0.3;
    const h = 0.34 + (i % 3) * 0.09;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.035, 0, 0, 0.035, 0, 0, 0.0, h, 0.16], 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0.2], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2));
    pintada(g, 0x5fae48, 0xc4ea78, (x, y) => y / h);
    g.rotateY(a); g.translate(Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1);
    laminas.push(g);
  }
  return mergeGeometries(laminas, false);
}

/** Folha é uma lâmina só: a luz é a mesma dos dois lados (sem isto, metade das folhas fica preta). */
export function materialDePlanta() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
  m.customProgramCacheKey = () => 'planta-do-vale';
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;');
  };
  return m;
}
