// pecas-casas-c.js — as peças da Fase C (Cristal, Lua e os arcos das estrelas).
// Só primitivas, base em y = 0, porta para +z. Nenhuma Light do Three.js é criada aqui.

import * as THREE from 'three';
import { criarSorteio } from '../mundo.js';
import {
  PALITOS_DO_SUL, anguloDosArcos, pontoDoPalito,
} from '../casa-lua.js';
import { juntarComCores, mat } from './pecas.js';

const geos = {
  caixa: new THREE.BoxGeometry(1, 1, 1),
  cil: new THREE.CylinderGeometry(1, 1, 1, 12),
  cil6: new THREE.CylinderGeometry(1, 1, 1, 6),
  cone: new THREE.ConeGeometry(1, 1, 6),
  octa: new THREE.OctahedronGeometry(1, 0),
  esfera: new THREE.SphereGeometry(1, 12, 8),
  anel: new THREE.TorusGeometry(1, 0.08, 6, 32),
};

function malha(g, material, { pos = [0, 0, 0], esc = [1, 1, 1], rot = [0, 0, 0], sombra = true } = {}) {
  const m = new THREE.Mesh(g, material);
  m.position.set(...pos);
  m.scale.set(...esc);
  m.rotation.set(...rot);
  m.castShadow = sombra;
  m.receiveShadow = true;
  return m;
}
const faceta = (cor, extra = {}) => mat(cor, { flatShading: true, ...extra });

// ------------------------------------------------------------------------------------- 4H — casa do cristal

/** A casa do cristal: gruta de rocha violeta com cristais. Escura quando `!pronta`, iluminada quando `pronta`. */
export function casaDoCristal({ pronta = false } = {}) {
  const g = new THREE.Group();
  g.name = 'casa-do-cristal';
  const rocha = faceta(pronta ? 0x7b6a8a : 0x4b4256);
  const rochaClara = faceta(pronta ? 0x9b86ad : 0x5d5368);
  const cristalA = faceta(pronta ? 0xd99aff : 0x6f5585, pronta ? { emissive: 0x9e5cd6, emissiveIntensity: 0.45 } : {});
  const cristalB = faceta(pronta ? 0x86d5ff : 0x4a6c82, pronta ? { emissive: 0x4aa3d6, emissiveIntensity: 0.38 } : {});
  const cristalC = faceta(pronta ? 0xffa6df : 0x7b5670, pronta ? { emissive: 0xc96ca8, emissiveIntensity: 0.35 } : {});
  const R = 3.2;

  // Paredes da gruta com vão na frente (+z)
  for (let i = 0; i < 11; i += 1) {
    const a = ((i + 0.5) / 11) * Math.PI * 2;
    const x = Math.sin(a) * R;
    const z = Math.cos(a) * R;
    if (z > 0 && Math.abs(x) < 1.45) continue;
    g.add(malha(geos.cil6, i % 2 ? rocha : rochaClara, {
      pos: [x, 1.85 + (i % 3) * 0.2, z],
      esc: [1.05, 3.8 + (i % 2) * 0.5, 0.85],
      rot: [0, a, (i % 2 ? 0.08 : -0.06)],
    }));
  }
  // Teto em arco de rocha
  g.add(malha(geos.esfera, rocha, { pos: [0, 3.2, -0.35], esc: [3.4, 2.0, 3.2] }));
  // Arco da entrada
  for (const l of [-1, 1]) {
    g.add(malha(geos.cil6, rochaClara, { pos: [l * 1.5, 1.55, R - 0.1], esc: [0.42, 3.1, 0.42] }));
  }
  g.add(malha(geos.caixa, rochaClara, { pos: [0, 3.1, R - 0.1], esc: [3.5, 0.52, 0.6] }));

  // Espigões de cristal saindo do teto e dos lados
  const espigoes = [
    [0, 5.2, -0.4, 0.58, 2.4, 0.06, -0.04, cristalA],
    [-1.4, 4.5, -1.2, 0.45, 1.9, -0.25, 0.2, cristalB],
    [1.5, 4.6, -1.1, 0.48, 2.0, 0.22, -0.18, cristalC],
    [-2.7, 2.1, 1.5, 0.36, 1.6, 0.15, 0.32, cristalB],
    [2.7, 2.0, 1.6, 0.34, 1.5, -0.14, -0.28, cristalA],
  ];
  for (const [x, y, z, r, h, rx, rz, m] of espigoes) {
    g.add(malha(geos.cone, m, { pos: [x, y, z], esc: [r, h, r], rot: [rx, 0, rz] }));
  }

  // Miolo luminoso quando pronta (sem Light real!)
  if (pronta) {
    g.add(malha(geos.octa, faceta(0xfff4c2, { emissive: 0xffe07d, emissiveIntensity: 0.9 }), {
      pos: [0, 1.35, -0.8], esc: [0.55, 0.72, 0.55], sombra: false,
    }));
  } else {
    g.add(malha(geos.cil, faceta(0x282130), { pos: [0, 0.05, 0.4], esc: [2.3, 0.1, 2.0], sombra: false }));
  }
  return g;
}

/** Pedestais com cristais orientáveis e o raio dourado ao vivo. */
export function mesaDeCristais() {
  const g = new THREE.Group();
  g.name = 'mesa-de-cristais';
  const base = malha(geos.caixa, faceta(0x5f556e), { pos: [0, 0.22, 0], esc: [3.2, 0.44, 3.2] });
  g.add(base);

  const pedMat = faceta(0x7c708e);
  const crisMat = faceta(0xd8a8ff, { emissive: 0x9b5de5, emissiveIntensity: 0.4 });
  const cristaisMesh = [];
  for (let i = 0; i < 4; i += 1) {
    const ped = new THREE.Group();
    ped.add(malha(geos.cil6, pedMat, { pos: [0, 0.56, 0], esc: [0.22, 0.48, 0.22], sombra: false }));
    ped.add(malha(geos.octa, crisMat, { pos: [0, 0.95, 0], esc: [0.18, 0.3, 0.18], sombra: false }));
    ped.visible = false;
    g.add(ped);
    cristaisMesh.push(ped);
  }

  const maxSegs = 64;
  const posRaio = new Float32Array(maxSegs * 6);
  const geoRaio = new THREE.BufferGeometry();
  geoRaio.setAttribute('position', new THREE.BufferAttribute(posRaio, 3));
  geoRaio.setDrawRange(0, 0);
  const matRaio = new THREE.LineBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.95 });
  const linha = new THREE.LineSegments(geoRaio, matRaio);
  linha.frustumCulled = false;
  g.add(linha);

  g.userData.atualizar = ({ tabuleiro = null, segmentos = [], iluminou = false } = {}) => {
    if (!tabuleiro) {
      for (const m of cristaisMesh) m.visible = false;
      geoRaio.setDrawRange(0, 0);
      return;
    }
    const n = tabuleiro.tamanho;
    const conv = (col, lin) => [((col + 0.5) / n - 0.5) * 2.7, ((lin + 0.5) / n - 0.5) * 2.7];
    tabuleiro.cristais.forEach(([col, lin], i) => {
      const m = cristaisMesh[i];
      if (!m) return;
      const [px, pz] = conv(col, lin);
      m.position.set(px, 0, pz);
      m.visible = true;
    });
    for (let i = tabuleiro.cristais.length; i < cristaisMesh.length; i += 1) {
      cristaisMesh[i].visible = false;
    }
    const qtd = Math.min(maxSegs, segmentos.length);
    for (let i = 0; i < qtd; i += 1) {
      const [[c0, l0], [c1, l1]] = segmentos[i];
      const [x0, z0] = conv(c0, l0);
      const [x1, z1] = conv(c1, l1);
      posRaio.set([x0, 0.95, z0, x1, 0.95, z1], i * 6);
    }
    geoRaio.attributes.position.needsUpdate = true;
    geoRaio.setDrawRange(0, qtd * 2);
    matRaio.color.setHex(iluminou ? 0xfff5a8 : 0xffc845);
  };
  return g;
}

/** O periscópio ao lado da gruta, com dois espelhos inclinados à vista. */
export function periscopioDaGruta() {
  const g = new THREE.Group();
  g.name = 'periscopio-da-gruta';
  const latao = faceta(0xd9a441);
  const lataoClaro = faceta(0xf0c869);
  const espelho = faceta(0xb8efff, { emissive: 0x5ab9e6, emissiveIntensity: 0.35 });

  // Tubo vertical e visores
  g.add(malha(geos.caixa, latao, { pos: [0, 1.45, 0], esc: [0.42, 2.9, 0.42] }));
  g.add(malha(geos.caixa, lataoClaro, { pos: [0, 2.75, 0.25], esc: [0.48, 0.48, 0.65] }));
  g.add(malha(geos.caixa, lataoClaro, { pos: [0, 0.85, -0.22], esc: [0.48, 0.48, 0.65] }));
  // Espelho de cima e de baixo, inclinados de frente um para o outro
  g.add(malha(geos.caixa, espelho, { pos: [0, 2.72, 0.14], esc: [0.36, 0.42, 0.06], rot: [Math.PI / 4, 0, 0], sombra: false }));
  g.add(malha(geos.caixa, espelho, { pos: [0, 0.88, -0.1], esc: [0.36, 0.42, 0.06], rot: [Math.PI / 4, 0, 0], sombra: false }));
  // Base firme
  g.add(malha(geos.cil, faceta(0x6b5d7a), { pos: [0, 0.14, 0], esc: [0.6, 0.28, 0.6] }));
  return juntarComCores(g);
}

// ------------------------------------------------------------------------------------- 4I — casa da lua

/** O observatório na Ilha do Ninho: base clara redonda com cúpula azul-noite e fenda para a luneta. */
export function casaDaLua({ pronta = false } = {}) {
  const g = new THREE.Group();
  g.name = 'casa-da-lua';
  const pedra = faceta(0xebe5f5);
  const pedraEscura = faceta(0xcec4e3);
  const cupula = faceta(pronta ? 0x3b4d91 : 0x5c6482);
  const aro = faceta(0xe5c158);
  const R = 3.05;

  // Parede cilíndrica com recorte da porta
  g.add(malha(new THREE.CylinderGeometry(R, R * 1.04, 2.6, 16), pedra, { pos: [0, 1.3, 0] }));
  g.add(malha(new THREE.CylinderGeometry(R * 1.06, R * 1.06, 0.28, 16), aro, { pos: [0, 2.62, 0] }));
  // Porta (+z)
  g.add(malha(geos.caixa, faceta(0x5a4678), { pos: [0, 1.05, R - 0.05], esc: [1.5, 2.1, 0.32] }));
  g.add(malha(geos.caixa, pedraEscura, { pos: [0, 2.18, R + 0.05], esc: [1.9, 0.34, 0.45] }));
  // Cúpula em meia-esfera
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(R * 0.96, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    cupula,
  );
  dome.position.set(0, 2.62, 0);
  dome.castShadow = true;
  dome.receiveShadow = true;
  g.add(dome);
  // Fenda da luneta
  g.add(malha(geos.caixa, faceta(0x182040), { pos: [0, 4.1, 1.65], esc: [0.68, 2.4, 0.35], rot: [0.42, 0, 0], sombra: false }));
  if (pronta) {
    // Janelinhas acesas e estrela dourada no topo
    for (const a of [-1.2, 1.2, 2.5, -2.5]) {
      g.add(malha(geos.caixa, faceta(0xffe680, { emissive: 0xffc845, emissiveIntensity: 0.7 }), {
        pos: [Math.sin(a) * (R + 0.02), 1.45, Math.cos(a) * (R + 0.02)],
        esc: [0.55, 0.72, 0.12],
        rot: [0, a, 0],
        sombra: false,
      }));
    }
    g.add(malha(geos.octa, faceta(0xfff0a8, { emissive: 0xffd23f, emissiveIntensity: 0.8 }), {
      pos: [0, 5.75, 0], esc: [0.34, 0.34, 0.34], sombra: false,
    }));
  }
  return g;
}

/** Luneta de latão sobre tripé, no terraço do observatório. */
export function lunetaDaLua() {
  const g = new THREE.Group();
  g.name = 'luneta-da-lua';
  const madeira = faceta(0x7a5134);
  const latao = faceta(0xe0b44c);
  const lente = faceta(0xa9e4ff, { emissive: 0x67b8e8, emissiveIntensity: 0.45 });

  // Tripé
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2;
    g.add(malha(geos.cil6, madeira, {
      pos: [Math.sin(a) * 0.42, 0.72, Math.cos(a) * 0.42],
      esc: [0.07, 1.55, 0.07],
      rot: [Math.cos(a) * 0.28, 0, -Math.sin(a) * 0.28],
    }));
  }
  // Tubo apontado para o sul alto
  const tubo = new THREE.Group();
  tubo.position.set(0, 1.48, 0);
  tubo.rotation.x = -0.35;
  tubo.add(malha(geos.cil, latao, { pos: [0, 0, 0], esc: [0.16, 1.75, 0.16], rot: [Math.PI / 2, 0, 0] }));
  tubo.add(malha(geos.cil, latao, { pos: [0, 0, 0.78], esc: [0.22, 0.28, 0.22], rot: [Math.PI / 2, 0, 0] }));
  tubo.add(malha(geos.cil, lente, { pos: [0, 0, 0.92], esc: [0.19, 0.06, 0.19], rot: [Math.PI / 2, 0, 0], sombra: false }));
  g.add(tubo);
  return juntarComCores(g);
}

/**
 * Os arcos das estrelas da foto longa (EXATAMENTE 2 chamadas de desenho!):
 * 1 `LineSegments` com 40 arcos concêntricos centrados em `pontoDoPalito(4.5)` + 1 anel marcando o polo celeste.
 */
export function arcosDasEstrelas() {
  const g = new THREE.Group();
  g.name = 'arcos-das-estrelas';

  const poloRaw = pontoDoPalito(PALITOS_DO_SUL);
  const poloDir = new THREE.Vector3(poloRaw.x, poloRaw.y, poloRaw.z).normalize();
  const base = poloDir.clone().multiplyScalar(2050);

  // Base ortonormal (u, v) perpendicular a poloDir
  const ref = new THREE.Vector3(0, 1, 0);
  const u = new THREE.Vector3().crossVectors(ref, poloDir).normalize();
  const v = new THREE.Vector3().crossVectors(poloDir, u).normalize();

  const numArcos = 36;
  const passosPorArco = 28;
  const totalSegs = numArcos * passosPorArco;
  const posicoes = new Float32Array(totalSegs * 6);
  const cores = new Float32Array(totalSegs * 6);
  const sorteio = criarSorteio(40901);

  const infoArcos = [];
  for (let i = 0; i < numArcos; i += 1) {
    infoArcos.push({
      raio: 110 + i * 24 + sorteio() * 14,
      ang0: sorteio() * Math.PI * 2,
      tom: 0.72 + sorteio() * 0.28,
    });
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(posicoes, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  geo.setDrawRange(0, 0);
  const matLinhas = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, fog: false });
  const linhas = new THREE.LineSegments(geo, matLinhas);
  linhas.frustumCulled = false;

  const poloMarca = new THREE.Mesh(
    geos.anel,
    new THREE.MeshBasicMaterial({ color: 0xffe680, transparent: true, opacity: 0.95, fog: false }),
  );
  poloMarca.position.copy(base);
  poloMarca.scale.setScalar(26);
  poloMarca.lookAt(0, 0, 0);

  g.add(linhas, poloMarca);

  const p0 = new THREE.Vector3();
  const p1 = new THREE.Vector3();
  let ultimaAssinatura = '';

  g.userData.atualizar = ({ duracaoHoras = 12, progresso = 1, centro = null } = {}) => {
    if (centro) g.position.set(centro.x, 0, centro.z);
    const prog = Math.max(0, Math.min(1, progresso));
    const sig = `${duracaoHoras}:${Math.round(prog * 100)}`;
    if (sig === ultimaAssinatura) return;
    ultimaAssinatura = sig;

    const abertura = anguloDosArcos(duracaoHoras) * prog;
    if (abertura < 0.005) {
      geo.setDrawRange(0, 0);
      return;
    }
    let idx = 0;
    for (let i = 0; i < numArcos; i += 1) {
      const { raio, ang0, tom } = infoArcos[i];
      for (let s = 0; s < passosPorArco; s += 1) {
        const a0 = ang0 + (s / passosPorArco) * abertura;
        const a1 = ang0 + ((s + 1) / passosPorArco) * abertura;
        p0.copy(base).addScaledVector(u, Math.cos(a0) * raio).addScaledVector(v, Math.sin(a0) * raio);
        p1.copy(base).addScaledVector(u, Math.cos(a1) * raio).addScaledVector(v, Math.sin(a1) * raio);
        posicoes.set([p0.x, p0.y, p0.z, p1.x, p1.y, p1.z], idx * 6);
        cores.set([tom, tom * 0.96, tom * 0.85, tom, tom * 0.96, tom * 0.85], idx * 6);
        idx += 1;
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
    geo.setDrawRange(0, idx * 2);
  };

  return g;
}
