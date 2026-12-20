// pecas.js — as peças do cenário (só primitivas). Cada fábrica devolve um THREE.Group com a
// base em y = 0. As que se repetem muito (árvores, pedras, cogumelos) viram InstancedMesh com
// instanciar(); as únicas (mirante, ninho, coruja) entram como Group, com juntar() por material.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const COR = Object.freeze({
  tronco: 0x8a5a3b, troncoClaro: 0xa8754d,
  copa1: 0x5cb85a, copa2: 0x78c95b, copa3: 0x3f9a4a, copaFloresta: 0x2f8a46, copaFloresta2: 0x46a04f,
  pinho: 0x2f7d55, pinhoNeve: 0xf3f8ff,
  palmeira: 0x5cbf5a,
  cogumeloCaule: 0xfff1da, cogumeloChapeu1: 0xe8504a, cogumeloChapeu2: 0x9a63d8, cogumeloChapeu3: 0x3fa7d6, pinta: 0xfffaf0,
  pedra: 0xa39c92, pedraEscura: 0x6f6863, basalto: 0x4b403e,
  cristalRosa: 0xff8fd0, cristalAzul: 0x7fd3ff, cristalLilas: 0xb79bff,
  gelo: 0xcdeeff,
  coral1: 0xff7a8a, coral2: 0xffa64d, coral3: 0xb56bff,
  flor1: 0xff6fa8, flor2: 0xffd84d, flor3: 0xffffff, flor4: 0x9b7bff,
  palha: 0xd9b56a, palhaEscura: 0xb48a45,
  pedraMirante: 0xd8d0c2, pedraMiranteEscura: 0xa99f8f, telhado: 0x4f7fd9, bandeira: 0xff5d5d,
  lava: 0xff6a1a, ouro: 0xffcf4d, nuvem: 0xffffff,
  coruja: 0xb78a5c, corujaBarriga: 0xf3dfb8, corujaOculos: 0x3a3a48,
});

const geos = new Map();
function geo(chave, fazer) {
  if (!geos.has(chave)) geos.set(chave, fazer());
  return geos.get(chave);
}
const mats = new Map();
export function mat(cor, extra = {}) {
  const chave = `${cor}|${JSON.stringify(extra)}`;
  if (!mats.has(chave)) {
    mats.set(chave, new THREE.MeshStandardMaterial({ color: cor, roughness: 0.85, metalness: 0, ...extra }));
  }
  return mats.get(chave);
}

function parte(g, material, { pos = [0, 0, 0], esc = [1, 1, 1], rot = [0, 0, 0], sombra = true } = {}) {
  // Bolinhas pequenas (pintas de cogumelo, flores) repetem centenas de vezes: com a esfera cheia elas
  // eram metade dos triângulos da Floresta. De perto a diferença não aparece.
  const pequena = g === G.esfera() && Math.max(...esc) <= 0.35;
  const m = new THREE.Mesh(pequena ? G.esferaBaixa() : g, material);
  m.position.set(...pos);
  m.scale.set(...esc);
  m.rotation.set(...rot);
  m.castShadow = sombra && !pequena;
  m.receiveShadow = true;
  return m;
}

const G = {
  ico: () => geo('ico', () => new THREE.IcosahedronGeometry(1, 0)),
  ico1: () => geo('ico1', () => new THREE.IcosahedronGeometry(1, 1)),
  dodeca: () => geo('dodeca', () => new THREE.DodecahedronGeometry(1, 0)),
  cil: () => geo('cil', () => new THREE.CylinderGeometry(1, 1, 1, 8)),
  tronco: () => geo('tronco', () => new THREE.CylinderGeometry(0.7, 1, 1, 7)),
  cone: () => geo('cone', () => new THREE.ConeGeometry(1, 1, 8)),
  cone6: () => geo('cone6', () => new THREE.ConeGeometry(1, 1, 6)),
  octa: () => geo('octa', () => new THREE.OctahedronGeometry(1, 0)),
  esfera: () => geo('esfera', () => new THREE.SphereGeometry(1, 16, 12)),
  esferaBaixa: () => geo('esferaBaixa', () => new THREE.SphereGeometry(1, 9, 6)),
  meiaEsfera: () => geo('meiaEsfera', () => new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
  toro: () => geo('toro', () => new THREE.TorusGeometry(1, 0.32, 8, 20)),
  caixa: () => geo('caixa', () => new THREE.BoxGeometry(1, 1, 1)),
};

const plano = (cor, extra = {}) => mat(cor, { flatShading: true, ...extra });

// ---------------------------------------------------------------------------------------------
// Vegetação
// ---------------------------------------------------------------------------------------------

export function arvoreRedonda(cor = COR.copa1) {
  const g = new THREE.Group();
  g.add(parte(G.tronco(), plano(COR.tronco), { pos: [0, 1.6, 0], esc: [0.38, 3.2, 0.38] }));
  g.add(parte(G.ico(), plano(cor), { pos: [0, 4.4, 0], esc: [2.4, 2.1, 2.4] }));
  g.add(parte(G.ico(), plano(cor), { pos: [0.9, 3.6, 0.5], esc: [1.5, 1.3, 1.5], rot: [0.4, 0.8, 0] }));
  g.add(parte(G.ico(), plano(cor), { pos: [-0.8, 3.8, -0.4], esc: [1.4, 1.3, 1.4], rot: [0.2, 0.3, 0.5] }));
  return g;
}

export function pinheiro(comNeve = false) {
  const g = new THREE.Group();
  g.add(parte(G.tronco(), plano(COR.tronco), { pos: [0, 0.8, 0], esc: [0.3, 1.6, 0.3] }));
  const andares = [[1.9, 2.4, 1.9], [1.5, 2.1, 3.3], [1.05, 1.8, 4.6]];
  for (const [r, h, y] of andares) {
    g.add(parte(G.cone6(), plano(COR.pinho), { pos: [0, y, 0], esc: [r, h, r] }));
    if (comNeve) g.add(parte(G.cone6(), plano(COR.pinhoNeve), { pos: [0, y + h * 0.28, 0], esc: [r * 0.62, h * 0.46, r * 0.62] }));
  }
  return g;
}

export function palmeira() {
  const g = new THREE.Group();
  const curva = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.4, 2.5, 0), new THREE.Vector3(1.2, 5.2, 0)]);
  const t = new THREE.Mesh(new THREE.TubeGeometry(curva, 8, 0.22, 6), plano(COR.troncoClaro));
  t.castShadow = true;
  t.receiveShadow = true;
  g.add(t);
  const topo = new THREE.Vector3(1.2, 5.2, 0);
  for (let i = 0; i < 7; i += 1) {
    const folha = parte(G.cone(), plano(COR.palmeira), { pos: [topo.x, topo.y, topo.z], esc: [0.55, 3.0, 0.12] });
    folha.rotation.set(0, (i / 7) * Math.PI * 2, 0);
    folha.rotateZ(1.95);
    folha.translateY(1.3);
    g.add(folha);
  }
  g.add(parte(G.esfera(), plano(0x8a5a2b), { pos: [topo.x, topo.y - 0.25, 0.15], esc: [0.25, 0.25, 0.25] }));
  return g;
}

export function cogumeloGigante(corChapeu = COR.cogumeloChapeu1, altura = 5) {
  const g = new THREE.Group();
  g.add(parte(G.cil(), mat(COR.cogumeloCaule), { pos: [0, altura / 2, 0], esc: [0.55, altura, 0.55] }));
  g.add(parte(G.cil(), mat(COR.cogumeloCaule), { pos: [0, altura * 0.62, 0], esc: [0.9, 0.18, 0.9] }));
  const chapeu = parte(G.meiaEsfera(), mat(corChapeu, { roughness: 0.55 }), { pos: [0, altura - 0.2, 0], esc: [2.6, 1.6, 2.6] });
  g.add(chapeu);
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    const r = i % 2 ? 1.7 : 1.15;
    const y = altura - 0.2 + Math.sqrt(Math.max(0, 1 - (r / 2.6) ** 2)) * 1.6;
    g.add(parte(G.esfera(), mat(COR.pinta), { pos: [Math.cos(a) * r, y, Math.sin(a) * r], esc: [0.28, 0.12, 0.28] }));
  }
  return g;
}

export function arbustoComFlores(corFlor = COR.flor1) {
  const g = new THREE.Group();
  g.add(parte(G.ico(), plano(COR.copa2), { pos: [0, 0.55, 0], esc: [1.0, 0.75, 1.0] }));
  g.add(parte(G.ico(), plano(COR.copa1), { pos: [0.7, 0.4, 0.3], esc: [0.7, 0.55, 0.7] }));
  for (const [x, y, z] of [[0.3, 1.15, 0.4], [-0.5, 1.0, 0.2], [0.1, 1.05, -0.55], [0.95, 0.85, 0.55], [-0.2, 0.8, 0.8]]) {
    g.add(parte(G.esfera(), mat(corFlor), { pos: [x, y, z], esc: [0.16, 0.16, 0.16] }));
  }
  return g;
}

export function rocha(cor = COR.pedra) {
  const g = new THREE.Group();
  g.add(parte(G.dodeca(), plano(cor), { pos: [0, 0.6, 0], esc: [1.6, 1.1, 1.3], rot: [0.3, 0.5, 0.1] }));
  g.add(parte(G.dodeca(), plano(cor), { pos: [1.2, 0.3, 0.6], esc: [0.8, 0.6, 0.7], rot: [0.8, 0.2, 0.4] }));
  return g;
}

export function cristais(cor = COR.cristalRosa) {
  const g = new THREE.Group();
  const m = mat(cor, { emissive: cor, emissiveIntensity: 0.45, roughness: 0.2, flatShading: true });
  for (const [x, z, h, inc] of [[0, 0, 3.2, 0], [0.8, 0.3, 2.0, 0.35], [-0.7, 0.4, 2.3, -0.3], [0.2, -0.8, 1.6, 0.25], [-0.4, -0.5, 1.2, -0.4]]) {
    const c = parte(G.octa(), m, { pos: [x, h * 0.45, z], esc: [0.42, h * 0.55, 0.42], rot: [inc * 0.6, 0.4, inc] });
    g.add(c);
  }
  return g;
}

export function espinhosDeGelo() {
  const g = new THREE.Group();
  const m = mat(COR.gelo, { roughness: 0.15, flatShading: true, emissive: 0x9fd8ff, emissiveIntensity: 0.15 });
  for (const [x, z, h] of [[0, 0, 4.5], [1.1, 0.4, 3], [-0.9, 0.6, 2.6], [0.3, -1, 2.2]]) {
    g.add(parte(G.cone6(), m, { pos: [x, h / 2, z], esc: [0.55, h, 0.55], rot: [x * 0.08, 0, -x * 0.1] }));
  }
  return g;
}

/** Corais: 0 = cérebro (bola enrugada), 1 = tubos, 2 = leque. Nada que pareça gente. */
export function coral(cor = COR.coral1, tipo = 0) {
  const g = new THREE.Group();
  const m = mat(cor, { roughness: 0.7, flatShading: true });
  if (tipo === 0) {
    g.add(parte(G.ico1(), m, { pos: [0, 0.45, 0], esc: [0.95, 0.65, 0.9] }));
    g.add(parte(G.ico1(), m, { pos: [0.8, 0.3, 0.3], esc: [0.5, 0.38, 0.5] }));
  } else if (tipo === 1) {
    const claro = mat(0xfff0d8, { roughness: 0.6 });
    for (const [x, z, h] of [[0, 0, 1.1], [0.35, 0.15, 0.8], [-0.3, 0.2, 0.9], [0.1, -0.35, 0.7], [-0.25, -0.25, 0.55]]) {
      g.add(parte(G.cil(), m, { pos: [x, h / 2, z], esc: [0.16, h, 0.16] }));
      g.add(parte(G.cil(), claro, { pos: [x, h, z], esc: [0.17, 0.05, 0.17] }));
    }
  } else {
    const leque = new THREE.Mesh(new THREE.CircleGeometry(1, 9, 0, Math.PI), mat(cor, { side: THREE.DoubleSide, flatShading: true }));
    leque.scale.set(1.1, 1.3, 1);
    leque.position.y = 0.05;
    leque.castShadow = true;
    leque.receiveShadow = true;
    g.add(leque);
    g.add(parte(G.cil(), m, { pos: [0, 0.2, 0], esc: [0.1, 0.4, 0.1] }));
  }
  return g;
}

export function arvoreSeca() {
  const g = new THREE.Group();
  g.add(parte(G.tronco(), plano(0x5a4636), { pos: [0, 1.4, 0], esc: [0.28, 2.8, 0.28] }));
  g.add(parte(G.cil(), plano(0x5a4636), { pos: [0.5, 2.6, 0], esc: [0.12, 1.4, 0.12], rot: [0, 0, -0.8] }));
  g.add(parte(G.cil(), plano(0x5a4636), { pos: [-0.4, 2.3, 0.2], esc: [0.1, 1.1, 0.1], rot: [0.3, 0, 0.7] }));
  return g;
}

// ---------------------------------------------------------------------------------------------
// Lugares
// ---------------------------------------------------------------------------------------------

export function ovo(corBase = 0xfff3dc, corPinta = 0x3fb7b0, tamanho = 1) {
  const g = new THREE.Group();
  g.name = 'ovo';
  g.add(parte(G.esfera(), mat(corBase, { roughness: 0.4 }), { pos: [0, 0.62 * tamanho, 0], esc: [0.5 * tamanho, 0.66 * tamanho, 0.5 * tamanho] }));
  for (const [a, y, r] of [[0.2, 0.75, 0.12], [1.9, 0.5, 0.1], [3.4, 0.85, 0.09], [4.6, 0.4, 0.11], [5.6, 0.95, 0.08], [2.7, 1.05, 0.07]]) {
    const raio = 0.5 * Math.sqrt(Math.max(0.05, 1 - ((y - 0.62) / 0.66) ** 2)) * tamanho;
    g.add(parte(G.esfera(), mat(corPinta, { roughness: 0.5 }), { pos: [Math.cos(a) * raio, y * tamanho, Math.sin(a) * raio], esc: [r * tamanho, r * tamanho, r * 0.5 * tamanho], rot: [0, -a + Math.PI / 2, 0] }));
  }
  return g;
}

export function ninho({ comOvo = true } = {}) {
  const g = new THREE.Group();
  g.add(parte(G.cil(), plano(COR.palhaEscura), { pos: [0, 0.25, 0], esc: [2.1, 0.5, 2.1] }));
  const graveto = plano(COR.palha);
  const gravetoEsc = plano(COR.palhaEscura);
  for (let volta = 0; volta < 3; volta += 1) {
    const n = 16;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2 + volta * 0.35;
      const r = 2.25 - volta * 0.12;
      const gr = parte(G.cil(), (i + volta) % 3 ? graveto : gravetoEsc, {
        pos: [Math.cos(a) * r, 0.35 + volta * 0.32, Math.sin(a) * r],
        esc: [0.13, 1.25, 0.13],
      });
      gr.rotation.set(Math.PI / 2, 0, 0);
      gr.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), -a + 0.2 * (volta - 1));
      gr.rotateOnWorldAxis(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), 0.25 * ((i % 2) - 0.5));
      g.add(gr);
    }
  }
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 + 0.15;
    g.add(parte(G.cil(), gravetoEsc, { pos: [Math.cos(a) * 2.55, 0.7, Math.sin(a) * 2.55], esc: [0.06, 1.4, 0.06], rot: [Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2] }));
  }
  if (comOvo) {
    const o = ovo();
    o.position.y = 0.45;
    o.scale.setScalar(1.35);
    o.rotation.z = 0.12;
    g.add(o);
  }
  return g;
}

export function mirante() {
  const g = new THREE.Group();
  const pedra = mat(COR.pedraMirante, { flatShading: true });
  const escura = mat(COR.pedraMiranteEscura, { flatShading: true });
  g.add(parte(G.cil(), escura, { pos: [0, 0.6, 0], esc: [3.4, 1.2, 3.4] }));
  g.add(parte(new THREE.CylinderGeometry(2.1, 2.7, 1, 8), pedra, { pos: [0, 6.5, 0], esc: [1, 11, 1] }));
  for (const y of [3.5, 7.5, 11.5]) g.add(parte(G.cil(), escura, { pos: [0, y, 0], esc: [2.6 - y * 0.03, 0.5, 2.6 - y * 0.03] }));
  g.add(parte(G.cil(), escura, { pos: [0, 12.4, 0], esc: [3.0, 0.6, 3.0] }));
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    g.add(parte(G.cil(), pedra, { pos: [Math.cos(a) * 2.6, 13.2, Math.sin(a) * 2.6], esc: [0.22, 1.2, 0.22] }));
  }
  g.add(parte(G.cone(), mat(COR.telhado, { flatShading: true }), { pos: [0, 15.3, 0], esc: [3.4, 2.8, 3.4] }));
  g.add(parte(G.cil(), mat(0x6b4a33), { pos: [0, 17.6, 0], esc: [0.08, 2.4, 0.08] }));
  const band = parte(new THREE.PlaneGeometry(1.6, 0.9), mat(COR.bandeira, { side: THREE.DoubleSide }), { pos: [0.82, 18.3, 0] });
  g.add(band);
  const cristalFarol = parte(G.octa(), mat(COR.cristalAzul, { emissive: COR.cristalAzul, emissiveIntensity: 0.8, flatShading: true }), { pos: [0, 13.8, 0], esc: [0.7, 1.1, 0.7] });
  cristalFarol.name = 'cristal-farol';
  g.add(cristalFarol);
  return g;
}

export function coruja() {
  const g = new THREE.Group();
  const corpo = mat(COR.coruja, { roughness: 0.8 });
  g.add(parte(G.esfera(), corpo, { pos: [0, 0.8, 0], esc: [0.62, 0.8, 0.55] }));
  g.add(parte(G.esfera(), mat(COR.corujaBarriga), { pos: [0, 0.7, 0.22], esc: [0.45, 0.6, 0.38] }));
  g.add(parte(G.esfera(), corpo, { pos: [0, 1.62, 0], esc: [0.58, 0.5, 0.5] }));
  for (const l of [1, -1]) {
    g.add(parte(G.cone(), corpo, { pos: [l * 0.38, 2.05, -0.02], esc: [0.12, 0.32, 0.12], rot: [0, 0, l * -0.4] }));
    g.add(parte(G.esfera(), mat(0xffffff, { roughness: 0.3 }), { pos: [l * 0.22, 1.66, 0.38], esc: [0.2, 0.2, 0.1] }));
    g.add(parte(G.esfera(), mat(0x1d1d26), { pos: [l * 0.22, 1.66, 0.46], esc: [0.1, 0.11, 0.05] }));
    g.add(parte(G.toro(), mat(COR.corujaOculos), { pos: [l * 0.22, 1.66, 0.47], esc: [0.2, 0.2, 0.2] }));
    g.add(parte(G.esfera(), corpo, { pos: [l * 0.6, 0.85, -0.05], esc: [0.16, 0.55, 0.38], rot: [0, 0, l * 0.15] }));
  }
  g.add(parte(G.cone(), mat(0xffb23d), { pos: [0, 1.5, 0.5], esc: [0.09, 0.22, 0.09], rot: [Math.PI / 2 + 0.4, 0, 0] }));
  g.add(parte(G.cil(), mat(0xf6e7c1), { pos: [0.62, 0.55, 0.25], esc: [0.12, 0.9, 0.12], rot: [0, 0, 1.2] }));
  return g;
}

export function casaDaCoruja() {
  const g = new THREE.Group();
  g.add(parte(G.tronco(), plano(COR.tronco), { pos: [0, 5.5, 0], esc: [2.1, 11, 2.1] }));
  g.add(parte(G.ico(), plano(COR.copa3), { pos: [0, 13.5, 0], esc: [5.6, 4.4, 5.6] }));
  g.add(parte(G.ico(), plano(COR.copa1), { pos: [2.6, 12.3, 1.6], esc: [3.4, 2.8, 3.4], rot: [0.3, 0.7, 0] }));
  g.add(parte(G.ico(), plano(COR.copa2), { pos: [-2.7, 12.6, -1.2], esc: [3.2, 2.7, 3.2] }));
  g.add(parte(G.cil(), mat(0x5b3a24), { pos: [0, 1.25, 1.62], esc: [0.85, 0.15, 0.85], rot: [Math.PI / 2, 0, 0] }));
  g.add(parte(G.cil(), mat(0xffe9a0, { emissive: 0xffd56a, emissiveIntensity: 0.6 }), { pos: [0.4, 5.2, 1.4], esc: [0.5, 0.12, 0.5], rot: [Math.PI / 2, 0, 0] }));
  g.add(parte(G.cil(), plano(COR.troncoClaro), { pos: [0, 6.6, 1.9], esc: [1.6, 0.25, 1.1] }));
  const c = coruja();
  c.position.set(0, 6.75, 2.05);
  g.add(c);
  return g;
}

/** Relógio de sol: disco de pedra com vara (gnômon) e as 8 direções gravadas. */
export function relogioDeSol() {
  const g = new THREE.Group();
  g.add(parte(G.cil(), mat(0xd9d2c3, { flatShading: true }), { pos: [0, 0.2, 0], esc: [5, 0.4, 5] }));
  g.add(parte(G.cil(), mat(0xc4bba8, { flatShading: true }), { pos: [0, 0.45, 0], esc: [4.3, 0.12, 4.3] }));
  g.add(parte(G.cil(), mat(0x6b4a33), { pos: [0, 2.3, 0], esc: [0.16, 3.8, 0.16] }));
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const norte = i === 0;
    const x = Math.sin(a) * 3.8;
    const z = -Math.cos(a) * 3.8;
    g.add(parte(G.cil(), mat(norte ? 0xe8504a : 0x8f8676), { pos: [x, 0.75, z], esc: [norte ? 0.45 : 0.3, norte ? 0.7 : 0.45, norte ? 0.45 : 0.3] }));
  }
  return g;
}

export function braseiro(aceso = false) {
  const g = new THREE.Group();
  g.add(parte(G.cil(), mat(0x6c635e, { flatShading: true }), { pos: [0, 0.9, 0], esc: [0.55, 1.8, 0.55] }));
  g.add(parte(new THREE.CylinderGeometry(1.2, 0.7, 0.7, 8), mat(0x4b403e, { flatShading: true }), { pos: [0, 2.1, 0] }));
  if (aceso) g.add(fogo(1));
  return g;
}

/** Fogo estilizado: línguas de chama sem luz (MeshBasicMaterial), do vermelho ao amarelo. */
export function fogo(tamanho = 1) {
  const g = new THREE.Group();
  g.name = 'fogo';
  const linguas = [
    [0, 0, 2.3, 0.42, 0xffd84a], [0.42, 0, 1.5, 0.3, 0xff6a1f], [-0.36, 0.22, 1.8, 0.3, 0xff9a24],
    [0.1, 0.42, 1.3, 0.28, 0xff5a1f], [-0.12, -0.42, 1.6, 0.3, 0xffb42e], [0.3, -0.3, 1.1, 0.24, 0xff7a1f],
  ];
  for (const [x, z, h, r, cor] of linguas) {
    const m = new THREE.Mesh(G.cone6(), mat(cor, { emissive: cor, emissiveIntensity: 1.0, roughness: 1 }));
    m.position.set(x * tamanho, (2.45 + h * 0.5) * tamanho, z * tamanho);
    m.scale.set(r * tamanho, h * tamanho, r * tamanho);
    m.rotation.set(z * 0.5, 0, -x * 0.5);
    m.castShadow = false;
    m.receiveShadow = false;
    g.add(m);
  }
  return g;
}

/** Estrela-do-céu: o colecionável (gira e brilha). */
export function estrelaDoCeu() {
  const forma = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 ? 0.45 : 1.0;
    const a = (i / 10) * Math.PI * 2;
    const p = [Math.sin(a) * r, Math.cos(a) * r];
    if (i === 0) forma.moveTo(...p); else forma.lineTo(...p);
  }
  const g = new THREE.Group();
  const m = new THREE.Mesh(
    new THREE.ExtrudeGeometry(forma, { depth: 0.3, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 1 }),
    mat(COR.ouro, { emissive: 0xffb020, emissiveIntensity: 0.7, roughness: 0.3, flatShading: true }),
  );
  m.geometry.center();
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  return g;
}

/** Corrente de ar: coluna que leva o dragão para cima (folhinhas girando + anel no chão). */
export function correnteDeAr(altura = 60) {
  const g = new THREE.Group();
  const folha = mat(0xffffff, { emissive: 0xc8f2ff, emissiveIntensity: 0.7, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
  const folhaVerde = mat(0xb8f07a, { emissive: 0x9fe060, emissiveIntensity: 0.5, side: THREE.DoubleSide });
  const n = Math.floor(altura * 2.4);
  for (let i = 0; i < n; i += 1) {
    const y = (i / n) * altura;
    const a = i * 0.62;
    const r = 3.6 + Math.sin(i * 0.37) * 0.9;
    const p = parte(geo('folhinha', () => new THREE.PlaneGeometry(1.1, 0.42)), i % 3 ? folha : folhaVerde, { pos: [Math.cos(a) * r, y, Math.sin(a) * r], rot: [0.4, -a, 0.3] });
    p.castShadow = false;
    p.receiveShadow = false;
    g.add(p);
  }
  const anel = parte(G.toro(), mat(0xe6f7ff, { transparent: true, opacity: 0.5, emissive: 0xbfefff, emissiveIntensity: 0.4 }), { pos: [0, 0.4, 0], esc: [4.2, 4.2, 0.4], rot: [Math.PI / 2, 0, 0] });
  anel.castShadow = false;
  anel.receiveShadow = false;
  g.add(anel);
  return g;
}

export function anelDeVento(raio = 5.5, aceso = false) {
  const g = new THREE.Group();
  const corAro = aceso ? 0xffe478 : 0xe6f7ff;
  const corEmissiva = aceso ? 0xffc83d : 0xbfefff;
  const aro = parte(
    geo(`anelVento-${raio}`, () => new THREE.TorusGeometry(raio, 0.22, 8, 28)),
    mat(corAro, {
      transparent: true,
      opacity: aceso ? 0.8 : 0.55,
      emissive: corEmissiva,
      emissiveIntensity: aceso ? 0.95 : 0.5,
    }),
  );
  aro.castShadow = false;
  aro.receiveShadow = false;
  g.add(aro);

  const fita = mat(0xffffff, {
    emissive: aceso ? 0xffe478 : 0xc8f2ff,
    emissiveIntensity: 0.7,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  });
  const folhaVerde = mat(0xb8f07a, {
    emissive: 0x9fe060,
    emissiveIntensity: 0.5,
    side: THREE.DoubleSide,
  });
  const n = 16;
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    const r = raio + Math.sin(i * 1.7) * 0.45;
    const z = (i % 3 - 1) * 0.45;
    const p = parte(
      geo('folhinha', () => new THREE.PlaneGeometry(1.1, 0.42)),
      i % 3 ? fita : folhaVerde,
      {
        pos: [Math.cos(a) * r, Math.sin(a) * r, z],
        rot: [0.35, 0.4, a + Math.PI / 2],
      },
    );
    p.castShadow = false;
    p.receiveShadow = false;
    g.add(p);
  }
  return g;
}

export function nuvem(semente = 1) {
  const g = new THREE.Group();
  const m = mat(COR.nuvem, { flatShading: true, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.12 });
  const pedacos = [[0, 0, 0, 7], [6, -1, 1, 5], [-6, -1.5, 0, 5.5], [2, 2.5, -1, 4.5], [-3, 1.5, 2, 4], [9, -2, -1, 3.5]];
  pedacos.forEach(([x, y, z, r], i) => {
    const p = parte(G.ico1(), m, { pos: [x, y, z], esc: [r, r * 0.62, r * 0.8], rot: [0, semente + i, 0] });
    p.castShadow = false;
    p.receiveShadow = false;
    g.add(p);
  });
  return g;
}

/** Ilha flutuante: rocha em cone virado para baixo, grama em cima. */
export function ilhaFlutuante(raio = 20) {
  const g = new THREE.Group();
  const pedra = mat(0xc9b49a, { flatShading: true, emissive: 0x5a4632, emissiveIntensity: 0.45 });
  const pedraEsc = mat(0xa8927a, { flatShading: true, emissive: 0x4a3828, emissiveIntensity: 0.4 });
  const perfil = [[0, -1.45], [0.1, -1.38], [0.3, -1.12], [0.52, -0.82], [0.78, -0.5], [0.94, -0.22], [1.0, 0]]
    .map(([r, y]) => new THREE.Vector2(r * raio, y * raio));
  g.add(parte(new THREE.LatheGeometry(perfil, 10), pedra, { pos: [0, 0, 0] }));
  g.add(parte(G.dodeca(), pedraEsc, { pos: [raio * 0.45, -raio * 0.55, raio * 0.2], esc: [raio * 0.32, raio * 0.4, raio * 0.3], rot: [0.4, 0.2, 0.3] }));
  g.add(parte(G.dodeca(), pedraEsc, { pos: [-raio * 0.35, -raio * 0.75, -raio * 0.25], esc: [raio * 0.25, raio * 0.35, raio * 0.25], rot: [0.1, 0.8, 0.2] }));
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    const comp = raio * (0.25 + (i % 3) * 0.12);
    g.add(parte(G.cil(), mat(0x4f9a46), { pos: [Math.cos(a) * raio * 0.97, -comp / 2, Math.sin(a) * raio * 0.97], esc: [0.18, comp, 0.18] }));
  }
  g.add(parte(new THREE.CylinderGeometry(raio * 1.0, raio * 1.0, 1.2, 14), mat(0x6fb54e, { flatShading: true }), { pos: [0, -0.4, 0] }));
  g.add(parte(new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x86cc5c, { flatShading: true }), { pos: [0, 0.1, 0], esc: [raio * 0.99, raio * 0.12, raio * 0.99] }));
  const k = raio / 20;
  const coisas = [
    [arvoreRedonda(COR.copa2), -0.35, 0.15, 1.1], [arvoreRedonda(COR.copa1), 0.15, -0.45, 0.9], [pinheiro(), -0.55, -0.3, 0.8],
    [arbustoComFlores(COR.flor4), 0.4, -0.15, 1], [arbustoComFlores(COR.flor1), -0.1, 0.55, 1], [arbustoComFlores(COR.flor2), 0.55, 0.35, 0.9],
    [rocha(), 0.62, 0.05, 0.7], [rocha(), -0.7, 0.45, 0.6],
  ];
  for (const [obj, fx, fz, e] of coisas) {
    const d = Math.hypot(fx, fz);
    const escala = e * Math.max(0.6, k);
    // O pé entra um pouco na grama: o morrinho é inclinado e os arbustos ficavam no ar
    const ladeira = (0.12 * d) / Math.sqrt(1 - d * d);
    const afunda = (0.3 + 1.6 * ladeira) * escala;
    obj.position.set(fx * raio, raio * 0.12 * Math.sqrt(1 - d * d) + 0.1 - afunda, fz * raio);
    obj.scale.setScalar(escala);
    g.add(obj);
  }
  const agua = mat(0xdff6ff, { emissive: 0xbfefff, emissiveIntensity: 0.35, transparent: true, opacity: 0.85 });
  const cach = parte(new THREE.PlaneGeometry(2.6, raio * 1.9), agua, { pos: [raio * 1.0, -raio * 0.85, 0], rot: [0, Math.PI / 2, 0] });
  cach.castShadow = false;
  g.add(cach);
  return g;
}

// ---------------------------------------------------------------------------------------------
// Plantas novas e lugares novos (Etapa B2, copiados da referência B1)
// ---------------------------------------------------------------------------------------------

export function denteDeLeao() {
  const g = new THREE.Group();
  const folha = plano(COR.copa1);
  const fofo = plano(0xfffdf5);
  const flor = plano(0xffd83b);
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    g.add(parte(G.cone6(), folha, { pos: [Math.cos(a) * 0.3, 0.14, Math.sin(a) * 0.3], esc: [0.16, 0.48, 0.06], rot: [Math.sin(a) * 1.1, -a, -Math.cos(a) * 1.1], sombra: false }));
  }
  g.add(parte(G.cil(), plano(0x6bb84f), { pos: [0, 0.52, 0], esc: [0.04, 1.0, 0.04], sombra: false }));
  g.add(parte(G.ico1(), fofo, { pos: [0, 1.08, 0], esc: [0.36, 0.36, 0.36], sombra: false }));
  g.add(parte(G.cil(), plano(0x6bb84f), { pos: [0.3, 0.35, 0.15], esc: [0.035, 0.7, 0.035], rot: [0.1, 0, -0.2], sombra: false }));
  g.add(parte(G.ico(), flor, { pos: [0.36, 0.72, 0.18], esc: [0.2, 0.12, 0.2], sombra: false }));
  return g;
}

export function samambaia() {
  const g = new THREE.Group();
  const verde = plano(0x369e4a);
  const claro = plano(0x52bd5c);
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const fr = new THREE.Group();
    fr.rotation.y = a;
    fr.add(parte(G.cone6(), i % 2 ? verde : claro, { pos: [0, 0.48, 0.55], esc: [0.24, 1.35, 0.05], rot: [0.95, 0, 0], sombra: false }));
    g.add(fr);
  }
  return g;
}

export function jequitiba() {
  const g = new THREE.Group();
  const tronco = plano(0x7c5338);
  const copa1 = plano(0x3a8f49);
  const copa2 = plano(0x55aa56);
  const flor = plano(0xf49ac1);
  g.add(parte(G.tronco(), tronco, { pos: [0, 5.2, 0], esc: [1.15, 10.4, 1.15] }));
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2;
    g.add(parte(G.cone6(), tronco, { pos: [Math.cos(a) * 1.1, 1.4, Math.sin(a) * 1.1], esc: [0.45, 2.8, 0.9], rot: [0, -a, 0] }));
  }
  for (const [x, y, z, r, c] of [[0, 11.4, 0, 4.6, copa1], [2.4, 10.4, 1.5, 3.0, copa2], [-2.5, 10.8, -1.2, 3.1, copa2], [0.5, 12.8, -1.4, 2.8, copa1]]) {
    g.add(parte(G.ico(), c, { pos: [x, y, z], esc: [r, r * 0.72, r] }));
  }
  for (const [x, y, z] of [[1.8, 12.2, 1.4], [-1.9, 12.4, 0.8], [0.2, 13.8, -0.8]]) {
    g.add(parte(G.ico(), flor, { pos: [x, y, z], esc: [0.55, 0.4, 0.55], sombra: false }));
  }
  return g;
}

export function liquen() {
  const g = new THREE.Group();
  const pedra = plano(COR.basalto);
  const verdeLimao = plano(0xa6cf46);
  const laranja = plano(0xe89438);
  g.add(parte(G.dodeca(), pedra, { pos: [0, 0.45, 0], esc: [1.1, 0.65, 0.95], rot: [0.2, 0.5, 0.1], sombra: false }));
  for (const [x, y, z, matCor] of [[0.2, 0.95, 0.15, verdeLimao], [-0.35, 0.88, -0.1, laranja], [0.48, 0.72, -0.22, verdeLimao], [-0.1, 0.92, 0.42, laranja]]) {
    g.add(parte(G.cil(), matCor, { pos: [x, y, z], esc: [0.26, 0.08, 0.24], rot: [0.2, 0.4, 0.1], sombra: false }));
  }
  return g;
}

export function musgo() {
  const g = new THREE.Group();
  const verde1 = plano(0x479e43);
  const verde2 = plano(0x6cc24a);
  const pedra = plano(0x6e7872);
  g.add(parte(G.dodeca(), pedra, { pos: [0.4, 0.2, -0.1], esc: [0.6, 0.35, 0.5], sombra: false }));
  for (const [x, y, z, r, c] of [[0, 0.18, 0, 0.72, verde1], [-0.45, 0.14, 0.32, 0.45, verde2], [0.35, 0.34, -0.08, 0.42, verde2], [-0.2, 0.14, -0.38, 0.4, verde1]]) {
    g.add(parte(G.ico(), c, { pos: [x, y, z], esc: [r, r * 0.45, r], sombra: false }));
  }
  return g;
}

export function araucaria() {
  const g = new THREE.Group();
  const tronco = plano(0x7c5035);
  const copa = plano(0x286e48);
  g.add(parte(G.tronco(), tronco, { pos: [0, 3.8, 0], esc: [0.42, 7.6, 0.42] }));
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const gx = Math.cos(a) * 2.1;
    const gz = Math.sin(a) * 2.1;
    g.add(parte(G.cil(), tronco, { pos: [gx * 0.55, 6.7, gz * 0.55], esc: [0.1, 2.3, 0.1], rot: [Math.sin(a) * 1.0, 0, -Math.cos(a) * 1.0] }));
    g.add(parte(G.cil(), copa, { pos: [gx, 7.4, gz], esc: [1.05, 0.32, 1.05] }));
  }
  g.add(parte(G.cil(), copa, { pos: [0, 7.9, 0], esc: [1.45, 0.36, 1.45] }));
  return g;
}

export function edelvais() {
  const g = new THREE.Group();
  const neve = plano(0xdbe8f5);
  const petala = plano(0xfbfcff);
  const miolo = plano(0xffcf4d);
  g.add(parte(G.dodeca(), neve, { pos: [0, 0.22, 0], esc: [0.65, 0.32, 0.6], sombra: false }));
  for (const [fx, fy, fz, sc] of [[0, 0.58, 0, 1], [-0.26, 0.48, 0.18, 0.75], [0.24, 0.48, -0.14, 0.75]]) {
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      g.add(parte(G.cone6(), petala, { pos: [fx + Math.cos(a) * 0.16 * sc, fy, fz + Math.sin(a) * 0.16 * sc], esc: [0.09 * sc, 0.26 * sc, 0.04 * sc], rot: [Math.sin(a) * 1.4, -a, -Math.cos(a) * 1.4], sombra: false }));
    }
    g.add(parte(G.ico(), miolo, { pos: [fx, fy + 0.04, fz], esc: [0.09 * sc, 0.07 * sc, 0.09 * sc], sombra: false }));
  }
  return g;
}

export function alga() {
  const g = new THREE.Group();
  const verde = plano(0x36b575, { side: THREE.DoubleSide });
  const claro = plano(0x63d68a, { side: THREE.DoubleSide });
  const pedra = plano(0xb8af9f);
  g.add(parte(G.dodeca(), pedra, { pos: [0, 0.15, 0], esc: [0.5, 0.22, 0.45], sombra: false }));
  for (const [x, z, h, rz, m] of [[0, 0, 2.2, 0.12, verde], [0.22, 0.12, 1.7, -0.18, claro], [-0.2, -0.1, 1.9, 0.2, claro], [0.1, -0.22, 1.4, -0.1, verde]]) {
    g.add(parte(G.caixa(), m, { pos: [x, h * 0.5, z], esc: [0.24, h, 0.05], rot: [0.1, x * 2, rz], sombra: false }));
  }
  return g;
}

export function mandacaru() {
  const g = new THREE.Group();
  const cacto = plano(0x4ea346);
  const flor = plano(0xfffaf0);
  g.add(parte(G.cil(), cacto, { pos: [0, 2.2, 0], esc: [0.34, 4.4, 0.34] }));
  g.add(parte(G.ico(), cacto, { pos: [0, 4.4, 0], esc: [0.34, 0.3, 0.34] }));
  g.add(parte(G.cil(), cacto, { pos: [0.45, 2.4, 0], esc: [0.24, 0.9, 0.24], rot: [0, 0, Math.PI / 2] }));
  g.add(parte(G.cil(), cacto, { pos: [0.78, 3.1, 0], esc: [0.24, 1.5, 0.24] }));
  g.add(parte(G.cil(), cacto, { pos: [-0.4, 1.9, 0.1], esc: [0.22, 0.8, 0.22], rot: [0, 0, Math.PI / 2] }));
  g.add(parte(G.cil(), cacto, { pos: [-0.7, 2.5, 0.1], esc: [0.22, 1.2, 0.22] }));
  g.add(parte(G.ico(), flor, { pos: [0, 4.72, 0], esc: [0.18, 0.16, 0.18], sombra: false }));
  return g;
}

export function barriguda() {
  const g = new THREE.Group();
  const tronco = plano(0x9a7b58);
  const copa = plano(0x63ae4b);
  const flor = plano(0xff8ec2);
  g.add(parte(G.tronco(), tronco, { pos: [0, 1.2, 0], esc: [0.65, 2.4, 0.65] }));
  g.add(parte(G.esfera(), tronco, { pos: [0, 2.8, 0], esc: [1.35, 1.75, 1.35] }));
  g.add(parte(G.cil(), tronco, { pos: [0, 4.8, 0], esc: [0.55, 1.8, 0.55] }));
  for (const [x, y, z, r] of [[0, 6.2, 0, 2.4], [1.4, 5.7, 0.9, 1.5], [-1.3, 5.8, -0.8, 1.6]]) {
    g.add(parte(G.ico(), copa, { pos: [x, y, z], esc: [r, r * 0.72, r] }));
  }
  for (const [x, y, z] of [[1.0, 6.7, 0.9], [-0.9, 6.8, -0.5], [0.2, 7.2, 0.2]]) {
    g.add(parte(G.esfera(), flor, { pos: [x, y, z], esc: [0.35, 0.28, 0.35] }));
  }
  return g;
}

export function orquidea() {
  const g = new THREE.Group();
  const folha = plano(0x459e48);
  const flor = plano(0xd86ce6);
  const miolo = plano(0xffd24d);
  g.add(parte(G.cil(), plano(0x7c5338), { pos: [0, 0.18, 0], esc: [0.24, 0.36, 0.24], rot: [0.2, 0, 0.2] }));
  for (const l of [1, -1]) {
    g.add(parte(G.caixa(), folha, { pos: [l * 0.22, 0.38, 0.08], esc: [0.38, 0.06, 0.18], rot: [0.2, 0, l * 0.4] }));
  }
  g.add(parte(G.cil(), plano(0x52ad50), { pos: [0, 0.68, 0], esc: [0.035, 0.72, 0.035], rot: [0.25, 0, 0] }));
  for (const [fx, fy, fz] of [[0, 0.98, 0.12], [0.16, 0.84, 0.16], [-0.14, 0.74, 0.14]]) {
    g.add(parte(G.ico(), flor, { pos: [fx, fy, fz], esc: [0.17, 0.17, 0.1] }));
    g.add(parte(G.esfera(), miolo, { pos: [fx, fy, fz + 0.06], esc: [0.06, 0.06, 0.06] }));
  }
  return g;
}

export function bromelia() {
  const g = new THREE.Group();
  const folha = plano(0x55b84f);
  const centro = plano(0xf0483a);
  const agua = mat(0x7fd8ff, { roughness: 0.15 });
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    g.add(parte(G.cone(), folha, { pos: [Math.cos(a) * 0.35, 0.32, Math.sin(a) * 0.35], esc: [0.18, 0.72, 0.06], rot: [Math.sin(a) * 0.85, -a, -Math.cos(a) * 0.85] }));
  }
  g.add(parte(G.cone(), centro, { pos: [0, 0.42, 0], esc: [0.22, 0.48, 0.22] }));
  g.add(parte(G.cil(), agua, { pos: [0, 0.38, 0], esc: [0.18, 0.05, 0.18] }));
  return g;
}

export function circuloDeCogumelos() {
  const g = new THREE.Group();
  const cores = [COR.cogumeloChapeu1, COR.cogumeloChapeu2, COR.cogumeloChapeu3];
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    const c = cogumeloGigante(cores[i % 3], 3.8 + (i % 2) * 1.1);
    c.position.set(Math.cos(a) * 7.2, 0, Math.sin(a) * 7.2);
    c.rotation.y = a;
    g.add(c);
  }
  g.add(parte(G.cil(), plano(0x56a34a), { pos: [0, 0.05, 0], esc: [4.8, 0.1, 4.8] }));
  return g;
}

export function arvoreOca() {
  const g = new THREE.Group();
  const tronco = plano(0x7a4e32);
  const escuro = plano(0x281c16);
  const copa1 = plano(COR.copaFloresta);
  const copa2 = plano(COR.copaFloresta2);
  g.add(parte(G.tronco(), tronco, { pos: [-1.15, 2.5, 0], esc: [0.75, 5.0, 1.4] }));
  g.add(parte(G.tronco(), tronco, { pos: [1.15, 2.5, 0], esc: [0.75, 5.0, 1.4] }));
  g.add(parte(G.tronco(), tronco, { pos: [0, 2.5, -1.1], esc: [1.5, 5.0, 0.7] }));
  g.add(parte(G.cil(), tronco, { pos: [0, 5.3, 0], esc: [1.6, 2.2, 1.6] }));
  g.add(parte(G.caixa(), escuro, { pos: [0, 1.8, -0.35], esc: [1.4, 3.6, 0.8] }));
  for (const [x, y, z, r, c] of [[0, 8.2, 0, 4.2, copa1], [2.2, 7.3, 1.2, 2.6, copa2], [-2.1, 7.6, -1.0, 2.8, copa2]]) {
    g.add(parte(G.ico(), c, { pos: [x, y, z], esc: [r, r * 0.78, r] }));
  }
  return g;
}

export function lagoCongelado() {
  const g = new THREE.Group();
  const gelo = mat(0xbce8ff, { roughness: 0.12, metalness: 0.1, flatShading: true, emissive: 0x7bc8f5, emissiveIntensity: 0.18 });
  const neve = plano(0xf5f9ff);
  const rocha = plano(0x7f8c9c);
  g.add(parte(G.cil(), gelo, { pos: [0, 0.18, 0], esc: [9.5, 0.35, 9.5] }));
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    const r = 9.8;
    g.add(parte(G.dodeca(), i % 3 ? neve : rocha, { pos: [Math.cos(a) * r, 0.45, Math.sin(a) * r], esc: [1.5, 0.75, 1.3], rot: [0.2, a, 0.1] }));
  }
  return g;
}

export function grutaFria() {
  const g = new THREE.Group();
  const rocha = plano(0x6e7d8f);
  const sombra = plano(0x2d3a4b);
  const gelo = mat(0xbce8ff, { roughness: 0.18, flatShading: true });
  g.add(parte(G.dodeca(), rocha, { pos: [-2.8, 1.8, 0], esc: [1.8, 2.4, 2.6], rot: [0.1, 0.2, 0.15] }));
  g.add(parte(G.dodeca(), rocha, { pos: [2.8, 1.8, 0], esc: [1.8, 2.4, 2.6], rot: [-0.1, -0.2, -0.15] }));
  g.add(parte(G.dodeca(), rocha, { pos: [0, 3.8, -0.4], esc: [3.8, 1.5, 2.8], rot: [0.05, 0.1, 0] }));
  g.add(parte(G.caixa(), sombra, { pos: [0, 1.6, -1.6], esc: [4.2, 3.2, 1.2] }));
  for (const px of [-1.4, -0.4, 0.7, 1.6]) {
    g.add(parte(G.cone6(), gelo, { pos: [px, 2.75, 1.1], esc: [0.24, 0.95, 0.24], rot: [Math.PI, 0, 0] }));
  }
  return g;
}

/**
 * Jardim de corais no fundo raso da lagoa. `alturaLocal(x, z)` dá a altura do fundo em relação ao
 * centro do recife, para cada coral nascer do chão e não flutuar; `mar` é a altura da superfície
 * nessa mesma medida. O miolo sobe num morrinho de pedra e as pontas saem um palmo da água, como
 * um recife na maré baixa: é assim que as cores aparecem de longe.
 */
export function recifeMarco(alturaLocal = () => 0, mar = 2.9) {
  const g = new THREE.Group();
  const pedra = plano(0xcdbfa6);
  const cores = [COR.coral1, COR.coral2, COR.coral3, 0xffd84d, 0xff5fa8];
  const por = (obj, x, z, esc, giro) => {
    obj.position.set(x, Math.max(alturaLocal(x, z), morrinho(Math.hypot(x, z))), z);
    obj.scale.setScalar(esc);
    obj.rotation.y = giro;
    g.add(obj);
  };
  /** Altura do morrinho de pedra acima do fundo, para o coral nascer em cima dele. */
  const morrinho = raio => Math.max(0, (mar - 0.5) * Math.sqrt(Math.max(0, 1 - (raio / 5.5) ** 2)) - 0.15);
  for (const [x, z, r] of [[-7.6, 3.4, 1.3], [7.2, -4.2, 1.5], [2.6, 8.2, 1.1]]) {
    g.add(parte(G.dodeca(), pedra, { pos: [x, alturaLocal(x, z) + 0.15, z], esc: [r * 1.3, r * 0.5, r], rot: [0.1, x, 0.05] }));
  }
  g.add(parte(G.ico1(), pedra, { pos: [0, -0.4, 0], esc: [5.6, mar - 0.5, 5.4] }));
  let i = 0;
  for (const [raio, n, desvio] of [[1.7, 4, 0.4], [4.4, 7, 0.1], [7.2, 9, 0.6]]) {
    for (let k = 0; k < n; k += 1) {
      const a = (k / n) * Math.PI * 2 + desvio;
      const tipo = i % 3;
      const esc = [1.45, 1.7, 1.35][tipo] * (0.85 + ((i * 5) % 4) * 0.09);
      const c = coral(cores[i % cores.length], tipo);
      // a água clara lava as cores: um brilho próprio devolve o rosa, o laranja e o amarelo
      c.traverse((o) => {
        if (!o.isMesh) return;
        const cor = o.material.color.getHex();
        o.material = plano(cor, { side: o.material.side, emissive: cor, emissiveIntensity: 0.75 });
      });
      por(c, Math.cos(a) * raio, Math.sin(a) * raio, esc * 1.15, a * 2.1);
      i += 1;
    }
  }
  return g;
}

export function ilhotaFarol() {
  const g = new THREE.Group();
  const pedra = plano(0xf5ecd8);
  const faixa = plano(0x4f7fd9);
  const concha = plano(0xff9eb5);
  const lanterna = mat(0xd8e8f5, { roughness: 0.2, flatShading: true });
  g.add(parte(G.cil(), pedra, { pos: [0, 0.5, 0], esc: [1.8, 1.0, 1.8] }));
  g.add(parte(new THREE.CylinderGeometry(0.95, 1.35, 3.2, 8), pedra, { pos: [0, 2.5, 0] }));
  g.add(parte(G.cil(), faixa, { pos: [0, 2.6, 0], esc: [1.18, 0.65, 1.18] }));
  g.add(parte(G.cil(), lanterna, { pos: [0, 4.5, 0], esc: [0.75, 0.85, 0.75] }));
  g.add(parte(G.cone(), concha, { pos: [0, 5.45, 0], esc: [1.2, 1.1, 1.2] }));
  return g;
}

// ---------------------------------------------------------------------------------------------
// Juntar e instanciar
// ---------------------------------------------------------------------------------------------

function inverterWinding(geoNaoIndexada) {
  const pos = geoNaoIndexada.attributes.position;
  const nrm = geoNaoIndexada.attributes.normal;
  for (let i = 0; i < pos.count; i += 3) {
    const x1 = pos.getX(i + 1); const y1 = pos.getY(i + 1); const z1 = pos.getZ(i + 1);
    const x2 = pos.getX(i + 2); const y2 = pos.getY(i + 2); const z2 = pos.getZ(i + 2);
    pos.setXYZ(i + 1, x2, y2, z2);
    pos.setXYZ(i + 2, x1, y1, z1);
    if (nrm) {
      const nx1 = nrm.getX(i + 1); const ny1 = nrm.getY(i + 1); const nz1 = nrm.getZ(i + 1);
      const nx2 = nrm.getX(i + 2); const ny2 = nrm.getY(i + 2); const nz2 = nrm.getZ(i + 2);
      nrm.setXYZ(i + 1, nx2, ny2, nz2);
      nrm.setXYZ(i + 2, nx1, ny1, nz1);
    }
  }
}

/**
 * Junta as geometrias de um Group por material (aplicando as matrizes locais), devolvendo um
 * novo Group com uma única Mesh por combinação de (material, castShadow, receiveShadow).
 */
export function juntar(grupo) {
  grupo.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(grupo.matrixWorld).invert();
  const grupos = new Map();

  grupo.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const local = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const nome of Object.keys(g.attributes)) {
      if (nome !== 'position' && nome !== 'normal') {
        g.deleteAttribute(nome);
      }
    }
    g.applyMatrix4(local);
    if (local.determinant() < 0) inverterWinding(g);
    if (!g.attributes.normal) g.computeVertexNormals();

    const chave = `${o.material.uuid}|${o.castShadow ? 1 : 0}|${o.receiveShadow ? 1 : 0}`;
    if (!grupos.has(chave)) {
      grupos.set(chave, {
        material: o.material,
        castShadow: Boolean(o.castShadow),
        receiveShadow: Boolean(o.receiveShadow),
        geometrias: [],
      });
    }
    grupos.get(chave).geometrias.push(g);
  });

  const saida = new THREE.Group();
  for (const item of grupos.values()) {
    const mesclada = item.geometrias.length === 1
      ? item.geometrias[0]
      : mergeGeometries(item.geometrias, false);
    if (item.geometrias.length > 1) {
      for (const g of item.geometrias) g.dispose();
    }
    mesclada.computeBoundingSphere();
    const mesh = new THREE.Mesh(mesclada, item.material);
    mesh.castShadow = item.castShadow;
    mesh.receiveShadow = item.receiveShadow;
    saida.add(mesh);
  }
  return saida;
}

/**
 * Junta tudo o que for opaco numa malha só, levando a cor (e o brilho próprio) de cada material
 * para os vértices. Para peças pequenas com muitas cores: bichos, enfeites, riacho. Materiais
 * transparentes, ou com `userData.separado`, continuam separados.
 */
export function juntarComCores(grupo, { sombra = true } = {}) {
  grupo.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(grupo.matrixWorld).invert();
  const geometrias = [];
  const saida = new THREE.Group();
  grupo.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const local = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    if (o.material.transparent || o.material.userData?.separado) {
      const m = new THREE.Mesh(o.geometry, o.material);
      local.decompose(m.position, m.quaternion, m.scale);
      saida.add(m);
      return;
    }
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    const n = g.attributes.position.count;
    const corMat = o.material.color ?? new THREE.Color(1, 1, 1);
    const cores = new Float32Array(n * 3);
    const base = o.material.vertexColors ? g.attributes.color : null;
    for (let i = 0; i < n; i += 1) {
      cores[i * 3] = corMat.r * (base ? base.getX(i) : 1);
      cores[i * 3 + 1] = corMat.g * (base ? base.getY(i) : 1);
      cores[i * 3 + 2] = corMat.b * (base ? base.getZ(i) : 1);
    }
    // MeshBasicMaterial (olhinhos, brilhos) não depende da luz: vira brilho próprio.
    // Dragão já junto traz o brilho por vértice.
    const em = new Float32Array(g.attributes.aEmissive?.array ?? n * 3);
    const emCor = o.material.isMeshBasicMaterial ? corMat : o.material.emissive;
    const emInt = o.material.isMeshBasicMaterial ? 0.55 : (o.material.emissiveIntensity ?? 0);
    if (emCor && emInt) {
      for (let i = 0; i < n; i += 1) {
        em[i * 3] = emCor.r * emInt;
        em[i * 3 + 1] = emCor.g * emInt;
        em[i * 3 + 2] = emCor.b * emInt;
      }
    }
    for (const nome of Object.keys(g.attributes)) {
      if (nome !== 'position' && nome !== 'normal') g.deleteAttribute(nome);
    }
    g.applyMatrix4(local);
    if (local.determinant() < 0) inverterWinding(g);
    if (!g.attributes.normal) g.computeVertexNormals();
    g.setAttribute('color', new THREE.BufferAttribute(cores, 3));
    g.setAttribute('aBrilho', new THREE.BufferAttribute(em, 3));
    if (o.material.flatShading) {
      // a malha junta usa o material liso: as facetas passam a vir da normal de cada triângulo
      g.computeVertexNormals();
    }
    geometrias.push(g);
  });
  if (geometrias.length > 0) {
    const mesclada = mergeGeometries(geometrias, false);
    for (const g of geometrias) g.dispose();
    mesclada.computeBoundingSphere();
    const mesh = new THREE.Mesh(mesclada, materialColorido());
    mesh.castShadow = sombra;
    mesh.receiveShadow = true;
    saida.add(mesh);
  }
  return saida;
}

let matColorido = null;
function materialColorido() {
  if (matColorido) return matColorido;
  matColorido = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide });
  matColorido.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aBrilho;\nvarying vec3 vBrilho;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBrilho = aBrilho;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBrilho;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vBrilho;');
  };
  return matColorido;
}

/** Pedra chata de costa: o topo fica em `altura`. */
export function rochaChata(raio = 1.5, altura = 0.7) {
  const g = new THREE.Group();
  const alto = altura + 2.4; // o pé entra na encosta
  g.add(parte(G.tronco(), plano(0x8793a1), { pos: [0, altura - alto / 2, 0], esc: [raio * 1.25, alto, raio] }));
  return g;
}

export function instanciar(modelo, matrizes) {
  const juntado = juntar(modelo);
  const saida = new THREE.Group();
  for (const o of juntado.children) {
    if (!o.isMesh) continue;
    const inst = new THREE.InstancedMesh(o.geometry, o.material, matrizes.length);
    for (let i = 0; i < matrizes.length; i += 1) {
      inst.setMatrixAt(i, matrizes[i]);
    }
    inst.castShadow = o.castShadow;
    inst.receiveShadow = true;
    inst.computeBoundingSphere();
    inst.userData.totalInstancias = matrizes.length;
    saida.add(inst);
  }
  return saida;
}
