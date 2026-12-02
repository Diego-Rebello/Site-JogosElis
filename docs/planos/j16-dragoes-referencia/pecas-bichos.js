// pecas-bichos.js — os 18 bichos, as 12 plantas novas e os lugares novos (Etapa B1, D12).
// Mesmo estilo de pecas.js: primitivas do three.js, flatShading, cores chapadas, olhos grandes
// e simpáticos, sem esqueleto (1 ou 2 animações por código).

import * as THREE from 'three';
import { COR, cogumeloGigante, coral, mat } from './pecas.js';

const geos = new Map();
function geo(chave, fazer) {
  if (!geos.has(chave)) geos.set(chave, fazer());
  return geos.get(chave);
}

const G = {
  ico: () => geo('b-ico', () => new THREE.IcosahedronGeometry(1, 0)),
  ico1: () => geo('b-ico1', () => new THREE.IcosahedronGeometry(1, 1)),
  dodeca: () => geo('b-dodeca', () => new THREE.DodecahedronGeometry(1, 0)),
  cil: () => geo('b-cil', () => new THREE.CylinderGeometry(1, 1, 1, 8)),
  tronco: () => geo('b-tronco', () => new THREE.CylinderGeometry(0.7, 1, 1, 8)),
  cone: () => geo('b-cone', () => new THREE.ConeGeometry(1, 1, 8)),
  cone6: () => geo('b-cone6', () => new THREE.ConeGeometry(1, 1, 6)),
  octa: () => geo('b-octa', () => new THREE.OctahedronGeometry(1, 0)),
  esfera: () => geo('b-esfera', () => new THREE.SphereGeometry(1, 14, 10)),
  meiaEsfera: () => geo('b-meia', () => new THREE.SphereGeometry(1, 14, 9, 0, Math.PI * 2, 0, Math.PI / 2)),
  caixa: () => geo('b-caixa', () => new THREE.BoxGeometry(1, 1, 1)),
  toro: () => geo('b-toro', () => new THREE.TorusGeometry(1, 0.25, 6, 14)),
  arco: () => geo('b-arco', () => new THREE.TorusGeometry(1, 0.07, 6, 14, Math.PI)),
};

const plano = (cor, extra = {}) => mat(cor, { flatShading: true, ...extra });

function parte(g, material, { pos = [0, 0, 0], esc = [1, 1, 1], rot = [0, 0, 0], sombra = true } = {}) {
  const m = new THREE.Mesh(g, material);
  m.position.set(...pos);
  m.scale.set(...esc);
  m.rotation.set(...rot);
  m.castShadow = sombra;
  m.receiveShadow = true;
  return m;
}

/** Cilindro fino entre dois pontos (braços, dedos, ossos da asa). */
function haste(de, ate, raio, material) {
  const a = new THREE.Vector3(...de);
  const b = new THREE.Vector3(...ate);
  const m = parte(G.cil(), material, { esc: [raio, a.distanceTo(b), raio] });
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return m;
}

/** Asa chata recortada: contorno [x para fora, z para a frente] da asa esquerda; `lado` −1 espelha. */
function asaRecortada(contorno, lado, material, y = 0) {
  const pts = contorno.map(([x, z]) => new THREE.Vector2(x * lado, z));
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts));
  g.rotateX(Math.PI / 2);
  const doisLados = material.clone();
  doisLados.side = THREE.DoubleSide;
  const m = new THREE.Mesh(g, doisLados);
  m.position.y = y;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function adicionarOlhos(grupo, x, y, z, raio = 0.12, { corIris = 0x1a1d26, separacaoX = null } = {}) {
  const mBranco = mat(0xffffff, { roughness: 0.25 });
  const mPupila = mat(corIris, { roughness: 0.2 });
  const mBrilho = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const sx = separacaoX ?? x;
  for (const lado of [1, -1]) {
    const o = new THREE.Group();
    o.position.set(lado * sx, y, z);
    o.add(parte(G.esfera(), mBranco, { esc: [raio, raio * 1.05, raio * 0.72], sombra: false }));
    o.add(parte(G.esfera(), mPupila, { pos: [0, 0, raio * 0.45], esc: [raio * 0.56, raio * 0.6, raio * 0.45], sombra: false }));
    o.add(parte(G.esfera(), mBrilho, { pos: [lado * -raio * 0.18, raio * 0.22, raio * 0.78], esc: [raio * 0.22, raio * 0.22, raio * 0.12], sombra: false }));
    grupo.add(o);
  }
}

// =============================================================================================
// 18 Bichos (Apêndice B.3) — altura >= 0,85 m para terem >= 60 px a 10 m
// =============================================================================================

function bichoBeijaFlor() {
  const raiz = new THREE.Group();
  const corpo = new THREE.Group();
  raiz.add(corpo);

  const verde = plano(0x28b573);
  const rubi = plano(0xe83f6f, { emissive: 0x501020, emissiveIntensity: 0.25 });
  const claro = plano(0xd8f5d0);
  const bicoMat = plano(0x2c2c38);

  corpo.add(parte(G.esfera(), verde, { pos: [0, 0.48, 0], esc: [0.22, 0.24, 0.36], rot: [-0.25, 0, 0] }));
  corpo.add(parte(G.esfera(), claro, { pos: [0, 0.44, 0.08], esc: [0.16, 0.18, 0.24] }));
  corpo.add(parte(G.esfera(), verde, { pos: [0, 0.72, 0.2], esc: [0.2, 0.19, 0.2] }));
  corpo.add(parte(G.esfera(), rubi, { pos: [0, 0.58, 0.26], esc: [0.14, 0.11, 0.12] }));
  corpo.add(parte(G.cone(), bicoMat, { pos: [0, 0.71, 0.56], esc: [0.035, 0.42, 0.035], rot: [Math.PI / 2, 0, 0] }));
  // Cauda aberta
  corpo.add(parte(G.cone(), plano(0x1b7a5e), { pos: [0, 0.25, -0.44], esc: [0.18, 0.46, 0.06], rot: [-1.15, 0, 0] }));
  adicionarOlhos(corpo, 0.13, 0.76, 0.31, 0.075);

  const asaE = new THREE.Group();
  asaE.position.set(0.18, 0.58, 0.04);
  asaE.add(parte(G.cone(), plano(0x52d69a, { side: THREE.DoubleSide }), { pos: [0.28, 0.16, -0.04], esc: [0.14, 0.58, 0.05], rot: [0.1, 0, -1.05] }));
  const asaD = new THREE.Group();
  asaD.position.set(-0.18, 0.58, 0.04);
  asaD.add(parte(G.cone(), plano(0x52d69a, { side: THREE.DoubleSide }), { pos: [-0.28, 0.16, -0.04], esc: [0.14, 0.58, 0.05], rot: [0.1, 0, 1.05] }));
  corpo.add(asaE, asaD);

  return { raiz, partes: { corpo, asaE, asaD } };
}

function bichoJoaninha() {
  const raiz = new THREE.Group();
  const corpo = new THREE.Group();
  raiz.add(corpo);

  const vermelho = plano(0xe8483c);
  const preto = plano(0x23252f);
  const pataMat = plano(0x2c2f3b);

  // Casco arredondado e alto
  corpo.add(parte(G.meiaEsfera(), vermelho, { pos: [0, 0.22, 0], esc: [0.44, 0.48, 0.5] }));
  corpo.add(parte(G.cil(), preto, { pos: [0, 0.2, 0], esc: [0.43, 0.08, 0.49] }));
  // Linha central e pintinhas pretas
  corpo.add(parte(G.caixa(), preto, { pos: [0, 0.48, -0.04], esc: [0.04, 0.42, 0.72] }));
  for (const [px, py, pz] of [[0.22, 0.54, 0.1], [-0.22, 0.54, 0.1], [0.26, 0.44, -0.18], [-0.26, 0.44, -0.18], [0.15, 0.64, -0.06], [-0.15, 0.64, -0.06]]) {
    corpo.add(parte(G.esfera(), preto, { pos: [px, py, pz], esc: [0.085, 0.05, 0.085], sombra: false }));
  }
  // Cabeça + anteninhas erguidas (chega a ~0,88 m de altura!)
  corpo.add(parte(G.esfera(), preto, { pos: [0, 0.36, 0.48], esc: [0.24, 0.22, 0.22] }));
  adicionarOlhos(corpo, 0.14, 0.43, 0.62, 0.095);

  const antenas = [];
  for (const l of [1, -1]) {
    const ant = new THREE.Group();
    ant.position.set(l * 0.11, 0.54, 0.52);
    ant.add(parte(G.cil(), preto, { pos: [l * 0.06, 0.16, 0.06], esc: [0.025, 0.34, 0.025], rot: [0.3, 0, l * -0.3] }));
    ant.add(parte(G.esfera(), plano(0xffcf4d), { pos: [l * 0.11, 0.32, 0.11], esc: [0.065, 0.065, 0.065] }));
    corpo.add(ant);
    antenas.push(ant);
  }

  const patas = [];
  for (const l of [1, -1]) {
    for (const pz of [0.22, 0, -0.22]) {
      const p = parte(G.cil(), pataMat, { pos: [l * 0.42, 0.14, pz], esc: [0.04, 0.28, 0.04], rot: [0, 0, l * 0.55] });
      corpo.add(p);
      patas.push(p);
    }
  }

  return { raiz, partes: { corpo, antenas, patas } };
}

function bichoMariaFarinha() {
  const raiz = new THREE.Group();
  const corpo = new THREE.Group();
  raiz.add(corpo);
  const areia = plano(0xf7e7be);
  const coral = plano(0xf2b591);
  corpo.add(parte(G.esfera(), areia, { pos: [0, 0.3, 0], esc: [0.46, 0.24, 0.36] }));
  for (const l of [1, -1]) {
    corpo.add(parte(G.cil(), coral, { pos: [l * 0.16, 0.62, 0.18], esc: [0.04, 0.36, 0.04] }));
  }
  adicionarOlhos(corpo, 0.16, 0.8, 0.19, 0.095);
  const pincas = [];
  for (const l of [1, -1]) {
    // braço preso no corpo e, na ponta, a pinça de dois dedos
    const p = new THREE.Group();
    p.position.set(l * 0.34, 0.3, 0.2);
    p.add(haste([0, 0, 0], [l * 0.2, 0.06, 0.14], 0.055, coral));
    p.add(haste([l * 0.2, 0.06, 0.14], [l * 0.2, 0.2, 0.26], 0.05, coral));
    p.add(parte(G.esfera(), coral, { pos: [l * 0.2, 0.25, 0.3], esc: [0.12, 0.11, 0.13] }));
    p.add(parte(G.cone(), areia, { pos: [l * 0.27, 0.36, 0.37], esc: [0.06, 0.24, 0.06], rot: [0.55, 0, l * -0.35] }));
    p.add(parte(G.cone(), areia, { pos: [l * 0.13, 0.35, 0.37], esc: [0.045, 0.2, 0.045], rot: [0.55, 0, l * 0.35] }));
    corpo.add(p);
    pincas.push(p);
    for (const pz of [0.14, -0.02, -0.18]) {
      corpo.add(parte(G.cil(), coral, { pos: [l * 0.52, 0.18, pz], esc: [0.045, 0.36, 0.045], rot: [0, 0, l * 0.7] }));
    }
  }
  return { raiz, partes: { corpo, pincas } };
}

function bichoPau() {
  const raiz = new THREE.Group();
  const corpo = new THREE.Group();
  raiz.add(corpo);

  const graveto = plano(0x7c5838);
  const gravetoClaro = plano(0x9a724a);
  const folha = plano(0x5eb854);

  // Corpo inclinado como um galho em pé (~0,95 m de altura)
  corpo.add(parte(G.cil(), graveto, { pos: [0, 0.48, 0], esc: [0.085, 0.85, 0.085], rot: [0.55, 0, 0] }));
  corpo.add(parte(G.esfera(), gravetoClaro, { pos: [0, 0.82, 0.24], esc: [0.12, 0.11, 0.13] }));
  corpo.add(parte(G.cone(), folha, { pos: [0.12, 0.56, -0.04], esc: [0.1, 0.28, 0.03], rot: [0.2, 0.3, -0.8] }));
  adicionarOlhos(corpo, 0.08, 0.86, 0.32, 0.06);
  for (const l of [1, -1]) {
    corpo.add(parte(G.cil(), gravetoClaro, { pos: [l * 0.09, 0.98, 0.28], esc: [0.015, 0.28, 0.015], rot: [0.3, 0, l * -0.35] }));
    for (const [py, pz, rz] of [[0.42, 0.18, 0.65], [0.35, 0, 0.75], [0.28, -0.2, 0.6]]) {
      corpo.add(parte(G.cil(), graveto, { pos: [l * 0.24, py, pz], esc: [0.025, 0.5, 0.025], rot: [0, 0, l * rz] }));
    }
  }
  return { raiz, partes: { corpo } };
}

function bichoVagaLume() {
  const raiz = new THREE.Group();
  const corpo = new THREE.Group();
  raiz.add(corpo);

  const escuro = plano(0x323b4e);
  const barrigaLuz = new THREE.MeshStandardMaterial({
    color: 0xfff078,
    emissive: 0xffe438,
    emissiveIntensity: 1.5,
    roughness: 0.3,
    flatShading: true,
  });
  const asaMat = mat(0xdff7ff, { transparent: true, opacity: 0.7, side: THREE.DoubleSide });

  corpo.add(parte(G.esfera(), escuro, { pos: [0, 0.42, 0.14], esc: [0.22, 0.2, 0.26] }));
  const lanterna = parte(G.esfera(), barrigaLuz, { pos: [0, 0.36, -0.2], esc: [0.24, 0.22, 0.32], sombra: false });
  corpo.add(lanterna);
  corpo.add(parte(G.esfera(), escuro, { pos: [0, 0.56, 0.34], esc: [0.18, 0.17, 0.18] }));
  adicionarOlhos(corpo, 0.12, 0.6, 0.45, 0.085);

  const asaE = new THREE.Group();
  asaE.position.set(0.14, 0.56, 0.12);
  asaE.add(parte(G.esfera(), asaMat, { pos: [0.24, 0.2, -0.06], esc: [0.28, 0.04, 0.14], rot: [0, -0.3, 0.55], sombra: false }));
  const asaD = new THREE.Group();
  asaD.position.set(-0.14, 0.56, 0.12);
  asaD.add(parte(G.esfera(), asaMat, { pos: [-0.24, 0.2, -0.06], esc: [0.28, 0.04, 0.14], rot: [0, 0.3, -0.55], sombra: false }));
  corpo.add(asaE, asaD);
  raiz.scale.setScalar(1.25);

  return { raiz, partes: { corpo, lanterna, asaE, asaD } };
}

function bichoTucano() {
  const raiz = new THREE.Group();
  const corpo = new THREE.Group();
  raiz.add(corpo);

  const preto = plano(0x1f222b);
  const papo = plano(0xffe042);
  const bico = plano(0xff8c24);
  const pontaBico = plano(0x2a1f24);
  const pata = plano(0x5596c4);

  corpo.add(parte(G.esfera(), preto, { pos: [0, 0.56, 0], esc: [0.3, 0.36, 0.38], rot: [-0.35, 0, 0] }));
  corpo.add(parte(G.esfera(), papo, { pos: [0, 0.72, 0.18], esc: [0.24, 0.26, 0.22] }));
  corpo.add(parte(G.esfera(), preto, { pos: [0, 0.96, 0.16], esc: [0.23, 0.22, 0.24] }));
  // Bico enorme e leve
  corpo.add(parte(G.cone(), bico, { pos: [0, 0.95, 0.62], esc: [0.16, 0.58, 0.2], rot: [Math.PI / 2, 0, 0] }));
  corpo.add(parte(G.cone(), pontaBico, { pos: [0, 0.95, 0.89], esc: [0.07, 0.14, 0.09], rot: [Math.PI / 2, 0, 0] }));
  // Cauda e patinhas
  corpo.add(parte(G.caixa(), preto, { pos: [0, 0.35, -0.45], esc: [0.18, 0.08, 0.42], rot: [0.4, 0, 0] }));
  for (const l of [1, -1]) {
    corpo.add(parte(G.cil(), pata, { pos: [l * 0.14, 0.15, 0], esc: [0.04, 0.3, 0.04] }));
  }
  adicionarOlhos(corpo, 0.17, 1.0, 0.27, 0.085, { corIris: 0x2b8fb9 });

  const asaE = parte(G.esfera(), preto, { pos: [0.3, 0.58, -0.02], esc: [0.08, 0.28, 0.32] });
  const asaD = parte(G.esfera(), preto, { pos: [-0.3, 0.58, -0.02], esc: [0.08, 0.28, 0.32] });
  corpo.add(asaE, asaD);
  return { raiz, partes: { corpo, asaE, asaD } };
}

function bichoSalamandra() {
  const raiz = new THREE.Group();
  const corpo = new THREE.Group();
  raiz.add(corpo);

  const azulEsc = plano(0x28344c);
  const pintaAm = plano(0xffd23f);

  corpo.add(parte(G.esfera(), azulEsc, { pos: [0, 0.28, 0], esc: [0.24, 0.2, 0.55] }));
  corpo.add(parte(G.esfera(), azulEsc, { pos: [0, 0.52, 0.46], esc: [0.22, 0.2, 0.24] }));
  corpo.add(parte(G.cil(), azulEsc, { pos: [0, 0.4, 0.35], esc: [0.16, 0.22, 0.16], rot: [0.6, 0, 0] }));
  for (const [x, y, z] of [[0.1, 0.44, 0.15], [-0.11, 0.44, -0.08], [0.08, 0.42, -0.28], [0, 0.68, 0.44]]) {
    corpo.add(parte(G.esfera(), pintaAm, { pos: [x, y, z], esc: [0.07, 0.05, 0.07], sombra: false }));
  }
  adicionarOlhos(corpo, 0.16, 0.58, 0.58, 0.085);

  const cauda = new THREE.Group();
  cauda.position.set(0, 0.26, -0.45);
  cauda.add(parte(G.cone(), azulEsc, { pos: [0, 0.08, -0.38], esc: [0.16, 0.78, 0.16], rot: [-1.35, 0, 0] }));
  corpo.add(cauda);

  const patas = [];
  for (const l of [1, -1]) {
    for (const pz of [0.28, -0.22]) {
      const p = parte(G.cil(), azulEsc, { pos: [l * 0.26, 0.14, pz], esc: [0.065, 0.26, 0.065], rot: [0, 0, l * 0.45] });
      corpo.add(p);
      patas.push(p);
    }
  }
  return { raiz, partes: { corpo, cauda, patas } };
}

function bichoGaviao() {
  const raiz = new THREE.Group();
  const corpo = new THREE.Group();
  raiz.add(corpo);
  const marrom = plano(0x8e5d3b);
  const escuro = plano(0x5f3b25);
  const peito = plano(0xf7ebd2);
  const bico = plano(0xffc93c);
  corpo.add(parte(G.esfera(), marrom, { pos: [0, 0.56, 0], esc: [0.3, 0.34, 0.42], rot: [-0.45, 0, 0] }));
  corpo.add(parte(G.esfera(), peito, { pos: [0, 0.54, 0.16], esc: [0.24, 0.28, 0.26] }));
  corpo.add(parte(G.esfera(), marrom, { pos: [0, 0.92, 0.18], esc: [0.23, 0.22, 0.24] }));
  corpo.add(parte(G.cone(), bico, { pos: [0, 0.9, 0.44], esc: [0.09, 0.22, 0.11], rot: [Math.PI / 2 + 0.35, 0, 0] }));
  corpo.add(parte(G.cone(), marrom, { pos: [0, 0.34, -0.52], esc: [0.26, 0.55, 0.06], rot: [-1.15, 0, 0] }));
  adicionarOlhos(corpo, 0.16, 0.96, 0.28, 0.085, { corIris: 0x3b2a1e });
  // Asas largas que terminam em penas abertas, como dedos: é por elas que se reconhece um gavião planando.
  const contorno = [[0, 0.24], [0.5, 0.32], [1.0, 0.24], [1.5, 0.04], [1.24, 0], [1.42, -0.18], [1.14, -0.14], [1.22, -0.36], [0.92, -0.26], [0.5, -0.38], [0, -0.34]];
  const pontas = [[0.95, 0.2], [1.5, 0.04], [1.24, 0], [1.42, -0.18], [1.14, -0.14], [1.22, -0.36], [0.92, -0.26]];
  const asas = [1, -1].map((l) => {
    const asa = new THREE.Group();
    asa.position.set(l * 0.22, 0.72, 0.02);
    const pena = new THREE.Group();
    pena.rotation.set(0.22, 0, l * 0.14);
    pena.add(asaRecortada(contorno, l, marrom), asaRecortada(pontas, l, escuro, 0.012), asaRecortada(pontas, l, escuro, -0.012));
    pena.add(haste([0, 0, 0.2], [l * 1.0, 0.01, 0.19], 0.045, marrom));
    asa.add(pena);
    return asa;
  });
  corpo.add(...asas);
  for (const l of [1, -1]) {
    corpo.add(parte(G.cil(), bico, { pos: [l * 0.14, 0.16, 0.02], esc: [0.045, 0.32, 0.045] }));
  }
  return { raiz, partes: { corpo, asaE: asas[0], asaD: asas[1] } };
}

function bichoBesouroBombardeiro() {
  const raiz = new THREE.Group();
  const corpo = new THREE.Group();
  raiz.add(corpo);

  const laranja = plano(0xf07830);
  const azulEsc = plano(0x28436e);
  const escuro = plano(0x20242e);

  // Abdômen azulado erguido + cabeça laranja com antenas (~0,88 m de altura)
  corpo.add(parte(G.esfera(), azulEsc, { pos: [0, 0.34, -0.14], esc: [0.36, 0.32, 0.46], rot: [-0.2, 0, 0] }));
  corpo.add(parte(G.esfera(), laranja, { pos: [0, 0.4, 0.32], esc: [0.24, 0.22, 0.26] }));
  corpo.add(parte(G.esfera(), laranja, { pos: [0, 0.44, 0.56], esc: [0.18, 0.16, 0.18] }));
  adicionarOlhos(corpo, 0.13, 0.5, 0.64, 0.08);
  for (const l of [1, -1]) {
    corpo.add(parte(G.cil(), escuro, { pos: [l * 0.12, 0.72, 0.62], esc: [0.022, 0.34, 0.022], rot: [0.3, 0, l * -0.4] }));
    for (const pz of [0.24, 0, -0.22]) {
      corpo.add(parte(G.cil(), laranja, { pos: [l * 0.34, 0.14, pz], esc: [0.04, 0.28, 0.04], rot: [0, 0, l * 0.5] }));
    }
  }
  return { raiz, partes: { corpo } };
}

function bichoPinguim() {
  const raiz = new THREE.Group();
  const corpo = new THREE.Group();
  raiz.add(corpo);

  const preto = plano(0x232a36);
  const branco = plano(0xf8fbff);
  const laranja = plano(0xff9b35);

  corpo.add(parte(G.esfera(), preto, { pos: [0, 0.58, 0], esc: [0.38, 0.52, 0.35] }));
  corpo.add(parte(G.esfera(), branco, { pos: [0, 0.56, 0.14], esc: [0.29, 0.42, 0.26] }));
  corpo.add(parte(G.esfera(), preto, { pos: [0, 1.12, 0.02], esc: [0.28, 0.26, 0.28] }));
  corpo.add(parte(G.cone(), laranja, { pos: [0, 1.08, 0.34], esc: [0.11, 0.22, 0.09], rot: [Math.PI / 2 + 0.15, 0, 0] }));
  for (const l of [1, -1]) {
    corpo.add(parte(G.caixa(), laranja, { pos: [l * 0.18, 0.05, 0.14], esc: [0.16, 0.08, 0.28] }));
  }
  adicionarOlhos(corpo, 0.15, 1.16, 0.22, 0.09);

  const asaE = new THREE.Group();
  asaE.position.set(0.36, 0.82, 0);
  asaE.add(parte(G.esfera(), preto, { pos: [0.08, -0.24, 0], esc: [0.07, 0.32, 0.16], rot: [0, 0, -0.2] }));
  const asaD = new THREE.Group();
  asaD.position.set(-0.36, 0.82, 0);
  asaD.add(parte(G.esfera(), preto, { pos: [-0.08, -0.24, 0], esc: [0.07, 0.32, 0.16], rot: [0, 0, 0.2] }));
  corpo.add(asaE, asaD);

  return { raiz, partes: { corpo, asaE, asaD } };
}

function bichoRaposaDoArtico() {
  const raiz = new THREE.Group();
  const corpo = new THREE.Group();
  raiz.add(corpo);

  const neve = plano(0xf7fbff);
  const sombraFria = plano(0xdde8f5);
  const nariz = plano(0x232834);

  corpo.add(parte(G.esfera(), neve, { pos: [0, 0.46, 0], esc: [0.3, 0.28, 0.52] }));
  corpo.add(parte(G.esfera(), neve, { pos: [0, 0.78, 0.44], esc: [0.28, 0.26, 0.28] }));
  corpo.add(parte(G.cone(), neve, { pos: [0, 0.72, 0.7], esc: [0.14, 0.24, 0.14], rot: [Math.PI / 2, 0, 0] }));
  corpo.add(parte(G.esfera(), nariz, { pos: [0, 0.74, 0.82], esc: [0.055, 0.05, 0.055], sombra: false }));
  for (const l of [1, -1]) {
    corpo.add(parte(G.cone(), neve, { pos: [l * 0.18, 1.04, 0.4], esc: [0.09, 0.22, 0.08], rot: [0, 0, l * -0.25] }));
    for (const pz of [0.28, -0.26]) {
      corpo.add(parte(G.cil(), sombraFria, { pos: [l * 0.16, 0.18, pz], esc: [0.075, 0.36, 0.075] }));
    }
  }
  adicionarOlhos(corpo, 0.16, 0.82, 0.64, 0.085);

  const cauda = new THREE.Group();
  cauda.position.set(0, 0.48, -0.45);
  cauda.add(parte(G.esfera(), neve, { pos: [0, 0.12, -0.34], esc: [0.22, 0.22, 0.42], rot: [0.45, 0, 0] }));
  corpo.add(cauda);

  return { raiz, partes: { corpo, cauda } };
}

function bichoFoca() {
  const raiz = new THREE.Group();
  const corpo = new THREE.Group();
  raiz.add(corpo);

  const cinza = plano(0x9fb0c2);
  const claro = plano(0xdbe4ed);
  const nariz = plano(0x222630);

  corpo.add(parte(G.esfera(), cinza, { pos: [0, 0.34, 0], esc: [0.44, 0.34, 0.68] }));
  corpo.add(parte(G.esfera(), claro, { pos: [0, 0.28, 0.12], esc: [0.34, 0.26, 0.48] }));
  // Cabeça erguida (~1,08 m)
  corpo.add(parte(G.esfera(), cinza, { pos: [0, 0.78, 0.48], esc: [0.3, 0.28, 0.3] }));
  corpo.add(parte(G.esfera(), claro, { pos: [0, 0.72, 0.68], esc: [0.16, 0.12, 0.14] }));
  corpo.add(parte(G.esfera(), nariz, { pos: [0, 0.76, 0.79], esc: [0.06, 0.05, 0.05], sombra: false }));
  adicionarOlhos(corpo, 0.17, 0.84, 0.68, 0.095);

  for (const l of [1, -1]) {
    corpo.add(parte(G.caixa(), cinza, { pos: [l * 0.48, 0.12, 0.22], esc: [0.36, 0.08, 0.22], rot: [0, l * -0.3, l * 0.2] }));
  }
  const cauda = new THREE.Group();
  cauda.position.set(0, 0.24, -0.64);
  cauda.add(parte(G.caixa(), cinza, { pos: [0.12, 0.06, -0.22], esc: [0.22, 0.07, 0.34], rot: [0.25, -0.35, 0] }));
  cauda.add(parte(G.caixa(), cinza, { pos: [-0.12, 0.06, -0.22], esc: [0.22, 0.07, 0.34], rot: [0.25, 0.35, 0] }));
  corpo.add(cauda);

  return { raiz, partes: { corpo, cauda } };
}

function bichoTartarugaMarinha() {
  const raiz = new THREE.Group();
  const corpo = new THREE.Group();
  raiz.add(corpo);

  const casco = plano(0x3f8a5b);
  const borda = plano(0xd8c37e);
  const pele = plano(0x6ec27b);

  corpo.add(parte(G.meiaEsfera(), casco, { pos: [0, 0.26, 0], esc: [0.58, 0.44, 0.68] }));
  corpo.add(parte(G.cil(), borda, { pos: [0, 0.24, 0], esc: [0.6, 0.12, 0.7] }));
  corpo.add(parte(G.esfera(), pele, { pos: [0, 0.56, 0.72], esc: [0.22, 0.2, 0.26] }));
  adicionarOlhos(corpo, 0.14, 0.62, 0.88, 0.085);

  const nadadeiras = [];
  for (const l of [1, -1]) {
    const nf = parte(G.caixa(), pele, { pos: [l * 0.68, 0.26, 0.36], esc: [0.54, 0.08, 0.26], rot: [0, l * 0.35, l * -0.15] });
    const nt = parte(G.caixa(), pele, { pos: [l * 0.44, 0.22, -0.52], esc: [0.32, 0.07, 0.2], rot: [0, l * -0.45, 0] });
    corpo.add(nf, nt);
    nadadeiras.push(nf, nt);
  }
  return { raiz, partes: { corpo, nadadeiras } };
}

function bichoPeixePalhaco() {
  const raiz = new THREE.Group();
  const corpo = new THREE.Group();
  raiz.add(corpo);

  const laranja = plano(0xff6b26);
  const branco = plano(0xffffff);
  const escuro = plano(0x21242c);

  corpo.add(parte(G.esfera(), laranja, { pos: [0, 0.48, 0], esc: [0.28, 0.36, 0.58] }));
  // Faixas brancas
  corpo.add(parte(G.cil(), branco, { pos: [0, 0.48, 0.16], esc: [0.27, 0.58, 0.11], rot: [Math.PI / 2, 0, 0] }));
  corpo.add(parte(G.cil(), branco, { pos: [0, 0.48, -0.14], esc: [0.25, 0.52, 0.1], rot: [Math.PI / 2, 0, 0] }));
  // Barbatanas no topo (chega a ~0,96 m)
  corpo.add(parte(G.cone(), laranja, { pos: [0, 0.84, 0.02], esc: [0.06, 0.28, 0.24], rot: [-0.2, 0, 0] }));
  corpo.add(parte(G.cone(), escuro, { pos: [0, 0.94, 0.02], esc: [0.04, 0.12, 0.16], rot: [-0.2, 0, 0] }));
  adicionarOlhos(corpo, 0.17, 0.54, 0.38, 0.095);

  const cauda = new THREE.Group();
  cauda.position.set(0, 0.48, -0.54);
  cauda.add(parte(G.cone(), laranja, { pos: [0, 0, -0.18], esc: [0.07, 0.38, 0.34], rot: [Math.PI / 2, 0, 0] }));
  corpo.add(cauda);

  return { raiz, partes: { corpo, cauda } };
}

function bichoCoral() {
  const raiz = new THREE.Group();
  const corpo = new THREE.Group();
  raiz.add(corpo);

  const base = plano(0xf78fa7);
  const ramo = plano(0xffa652);
  const polipo = plano(0xffe066, { emissive: 0xffb830, emissiveIntensity: 0.25 });

  corpo.add(parte(G.ico1(), base, { pos: [0, 0.34, 0], esc: [0.48, 0.34, 0.44] }));
  const cabecas = [];
  for (const [x, y, z, s] of [[0, 0.72, 0, 1], [0.28, 0.6, 0.16, 0.8], [-0.26, 0.62, -0.12, 0.85], [0.16, 0.56, -0.26, 0.75]]) {
    corpo.add(parte(G.cil(), ramo, { pos: [x, y * 0.65, z], esc: [0.12 * s, y * 0.8, 0.12 * s] }));
    const p = parte(G.esfera(), polipo, { pos: [x, y + 0.16 * s, z], esc: [0.16 * s, 0.14 * s, 0.16 * s] });
    corpo.add(p);
    cabecas.push(p);
  }
  adicionarOlhos(corpo, 0.15, 0.44, 0.38, 0.085);
  return { raiz, partes: { corpo, cabecas } };
}

function bichoMorcego() {
  const raiz = new THREE.Group();
  const corpo = new THREE.Group();
  raiz.add(corpo);
  const roxo = plano(0x6a4f8c);
  const orelha = plano(0x9a77c2);
  const asaMat = plano(0x4d3a6b);
  corpo.add(parte(G.esfera(), roxo, { pos: [0, 0.52, 0], esc: [0.26, 0.32, 0.24] }));
  corpo.add(parte(G.esfera(), roxo, { pos: [0, 0.84, 0.06], esc: [0.22, 0.21, 0.21] }));
  for (const l of [1, -1]) {
    corpo.add(parte(G.cone(), orelha, { pos: [l * 0.15, 1.08, 0.04], esc: [0.09, 0.24, 0.07], rot: [0, 0, l * -0.25] }));
  }
  adicionarOlhos(corpo, 0.11, 0.86, 0.22, 0.085, { corIris: 0xffd24d });
  // A asa é a mão do morcego: uma pele esticada entre os dedos, com a barra em meia-lua.
  const contorno = [[0, 0.12], [0.42, 0.34], [1.2, 0.08], [0.96, -0.08], [0.86, -0.36], [0.62, -0.17], [0.46, -0.44], [0.28, -0.2], [0, -0.34]];
  const asas = [1, -1].map((l) => {
    const asa = new THREE.Group();
    asa.position.set(l * 0.2, 0.64, 0);
    const pele = new THREE.Group();
    pele.rotation.set(0.75, 0, l * 0.18);
    pele.add(asaRecortada(contorno, l, asaMat));
    for (const [x, z] of [[1.2, 0.08], [0.86, -0.36], [0.46, -0.44]]) {
      pele.add(haste([l * 0.42, 0, 0.33], [l * x, 0, z], 0.022, orelha));
    }
    pele.add(haste([0, 0, 0.1], [l * 0.42, 0, 0.33], 0.035, orelha));
    asa.add(pele);
    return asa;
  });
  corpo.add(...asas);
  return { raiz, partes: { corpo, asaE: asas[0], asaD: asas[1] } };
}

function bichoTatuBola() {
  const raiz = new THREE.Group();
  const corpo = new THREE.Group();
  raiz.add(corpo);
  const casco = plano(0xc79558);
  const faixa = plano(0x8e6334);
  const claro = plano(0xefd0a3);
  corpo.add(parte(G.esfera(), claro, { pos: [0, 0.22, 0], esc: [0.4, 0.13, 0.5] }));
  corpo.add(parte(G.meiaEsfera(), casco, { pos: [0, 0.18, -0.02], esc: [0.47, 0.5, 0.58] }));
  // As três cintas do meio do casco: meias argolas que acompanham a curva e acabam na barriga.
  for (const pz of [-0.2, -0.02, 0.16]) {
    const f = Math.sqrt(1 - ((pz + 0.02) / 0.58) ** 2);
    corpo.add(parte(G.arco(), faixa, { pos: [0, 0.18, pz], esc: [0.47 * f, 0.5 * f, 0.5] }));
  }
  corpo.add(parte(G.esfera(), claro, { pos: [0, 0.38, 0.52], esc: [0.22, 0.22, 0.26] }));
  corpo.add(parte(G.cone(), claro, { pos: [0, 0.34, 0.8], esc: [0.1, 0.26, 0.1], rot: [Math.PI / 2, 0, 0] }));
  corpo.add(parte(G.cone(), faixa, { pos: [0, 0.2, -0.68], esc: [0.08, 0.34, 0.08], rot: [-1.75, 0, 0] }));
  for (const l of [1, -1]) {
    corpo.add(parte(G.cone(), claro, { pos: [l * 0.14, 0.66, 0.48], esc: [0.08, 0.24, 0.06], rot: [0, 0, l * -0.25] }));
    for (const pz of [0.24, -0.24]) {
      corpo.add(parte(G.cil(), faixa, { pos: [l * 0.26, 0.1, pz], esc: [0.08, 0.2, 0.08] }));
    }
  }
  adicionarOlhos(corpo, 0.14, 0.46, 0.67, 0.085);
  return { raiz, partes: { corpo } };
}

function bichoCalango() {
  const raiz = new THREE.Group();
  const corpo = new THREE.Group();
  raiz.add(corpo);

  const verde = plano(0x62b84c);
  const listra = plano(0xf5d67b);

  corpo.add(parte(G.esfera(), verde, { pos: [0, 0.28, 0], esc: [0.24, 0.2, 0.52] }));
  corpo.add(parte(G.esfera(), listra, { pos: [0, 0.38, 0], esc: [0.1, 0.14, 0.42] }));

  // Pescoço e cabeça erguidos tomando sol (~0,86 m)
  const cabeca = new THREE.Group();
  cabeca.position.set(0, 0.38, 0.36);
  cabeca.add(parte(G.cil(), verde, { pos: [0, 0.16, 0.08], esc: [0.14, 0.3, 0.14], rot: [0.55, 0, 0] }));
  cabeca.add(parte(G.esfera(), verde, { pos: [0, 0.32, 0.2], esc: [0.2, 0.18, 0.24] }));
  cabeca.add(parte(G.cone(), listra, { pos: [0, 0.48, 0.18], esc: [0.07, 0.16, 0.08] }));
  adicionarOlhos(cabeca, 0.14, 0.37, 0.3, 0.085);
  corpo.add(cabeca);

  const cauda = new THREE.Group();
  cauda.position.set(0, 0.26, -0.45);
  cauda.add(parte(G.cone(), verde, { pos: [0, 0.08, -0.42], esc: [0.14, 0.88, 0.14], rot: [-1.35, 0, 0] }));
  corpo.add(cauda);

  for (const l of [1, -1]) {
    for (const pz of [0.24, -0.22]) {
      corpo.add(parte(G.cil(), verde, { pos: [l * 0.26, 0.14, pz], esc: [0.06, 0.26, 0.06], rot: [0, 0, l * 0.45] }));
    }
  }
  return { raiz, partes: { corpo, cabeca, cauda } };
}

export const MODELOS_BICHOS = Object.freeze({
  'beija-flor': { nome: 'Beija-flor', criar: bichoBeijaFlor },
  joaninha: { nome: 'Joaninha', criar: bichoJoaninha },
  'maria-farinha': { nome: 'Maria-farinha', criar: bichoMariaFarinha },
  'bicho-pau': { nome: 'Bicho-pau', criar: bichoPau },
  'vaga-lume': { nome: 'Vaga-lume', criar: bichoVagaLume },
  tucano: { nome: 'Tucano', criar: bichoTucano },
  salamandra: { nome: 'Salamandra', criar: bichoSalamandra },
  gaviao: { nome: 'Gavião', criar: bichoGaviao },
  'besouro-bombardeiro': { nome: 'Besouro-bombardeiro', criar: bichoBesouroBombardeiro },
  pinguim: { nome: 'Pinguim', criar: bichoPinguim },
  'raposa-do-artico': { nome: 'Raposa-do-ártico', criar: bichoRaposaDoArtico },
  foca: { nome: 'Foca', criar: bichoFoca },
  'tartaruga-marinha': { nome: 'Tartaruga-marinha', criar: bichoTartarugaMarinha },
  'peixe-palhaco': { nome: 'Peixe-palhaço', criar: bichoPeixePalhaco },
  coral: { nome: 'Coral', criar: bichoCoral },
  morcego: { nome: 'Morcego', criar: bichoMorcego },
  'tatu-bola': { nome: 'Tatu-bola', criar: bichoTatuBola },
  calango: { nome: 'Calango', criar: bichoCalango },
});

export function criarBicho(id) {
  const def = MODELOS_BICHOS[id];
  if (!def) return null;
  const obj = def.criar();
  obj.raiz.name = `bicho-${id}`;
  return obj;
}

export function animarBicho(id, bicho, t) {
  const p = bicho?.partes;
  if (!p) return;
  switch (id) {
    case 'beija-flor':
    case 'vaga-lume': {
      const f = id === 'beija-flor' ? 28 : 18;
      if (p.asaE) p.asaE.rotation.z = Math.sin(t * f) * 0.7;
      if (p.asaD) p.asaD.rotation.z = -Math.sin(t * f) * 0.7;
      if (p.corpo) p.corpo.position.y = Math.sin(t * 4) * 0.08;
      if (p.lanterna) p.lanterna.material.emissiveIntensity = 0.8 + Math.sin(t * 5) * 0.7;
      break;
    }
    case 'gaviao':
    case 'morcego':
    case 'tucano': {
      const f = id === 'morcego' ? 11 : (id === 'tucano' ? 8 : 5);
      if (p.asaE) p.asaE.rotation.z = Math.sin(t * f) * 0.45;
      if (p.asaD) p.asaD.rotation.z = -Math.sin(t * f) * 0.45;
      break;
    }
    case 'pinguim':
      if (p.corpo) p.corpo.rotation.z = Math.sin(t * 4) * 0.1;
      if (p.asaE) p.asaE.rotation.z = 0.25 + Math.sin(t * 6) * 0.3;
      if (p.asaD) p.asaD.rotation.z = -0.25 - Math.sin(t * 6) * 0.3;
      break;
    case 'raposa-do-artico':
    case 'foca':
    case 'salamandra':
    case 'peixe-palhaco':
      if (p.cauda) p.cauda.rotation.y = Math.sin(t * 4.5) * 0.32;
      break;
    case 'calango':
      if (p.cabeca) p.cabeca.rotation.x = Math.sin(t * 5) * 0.22;
      if (p.cauda) p.cauda.rotation.y = Math.sin(t * 3.5) * 0.25;
      break;
    case 'tartaruga-marinha':
      (p.nadadeiras ?? []).forEach((n, i) => {
        n.rotation.x = Math.sin(t * 3 + i) * 0.25;
      });
      break;
    case 'maria-farinha':
      (p.pincas ?? []).forEach((pc, i) => {
        pc.rotation.x = Math.sin(t * 4 + i * Math.PI) * 0.25;
      });
      break;
    case 'coral':
      (p.cabecas ?? []).forEach((cb, i) => {
        const s = 1 + Math.sin(t * 3 + i) * 0.1;
        cb.scale.setScalar(0.15 * s);
      });
      break;
    default:
      if (p.corpo) p.corpo.rotation.y = Math.sin(t * 1.6) * 0.08;
      break;
  }
}

// =============================================================================================
// 12 Plantas novas (Apêndice B.4)
// =============================================================================================

export function denteDeLeao() {
  const g = new THREE.Group();
  const folha = plano(COR.copa1);
  const fofo = plano(0xfffdf5);
  const flor = plano(0xffd83b);
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    g.add(parte(G.cone(), folha, { pos: [Math.cos(a) * 0.3, 0.14, Math.sin(a) * 0.3], esc: [0.16, 0.48, 0.06], rot: [Math.sin(a) * 1.1, -a, -Math.cos(a) * 1.1] }));
  }
  g.add(parte(G.cil(), plano(0x6bb84f), { pos: [0, 0.52, 0], esc: [0.04, 1.0, 0.04] }));
  g.add(parte(G.ico1(), fofo, { pos: [0, 1.08, 0], esc: [0.36, 0.36, 0.36] }));
  g.add(parte(G.cil(), plano(0x6bb84f), { pos: [0.3, 0.35, 0.15], esc: [0.035, 0.7, 0.035], rot: [0.1, 0, -0.2] }));
  g.add(parte(G.esfera(), flor, { pos: [0.36, 0.72, 0.18], esc: [0.2, 0.12, 0.2] }));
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
    fr.add(parte(G.cone(), i % 2 ? verde : claro, { pos: [0, 0.48, 0.55], esc: [0.24, 1.35, 0.05], rot: [0.95, 0, 0] }));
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
  // Sapopemas na base
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2;
    g.add(parte(G.cone(), tronco, { pos: [Math.cos(a) * 1.1, 1.4, Math.sin(a) * 1.1], esc: [0.45, 2.8, 0.9], rot: [0, -a, 0] }));
  }
  for (const [x, y, z, r, c] of [[0, 11.4, 0, 4.6, copa1], [2.4, 10.4, 1.5, 3.0, copa2], [-2.5, 10.8, -1.2, 3.1, copa2], [0.5, 12.8, -1.4, 2.8, copa1]]) {
    g.add(parte(G.ico(), c, { pos: [x, y, z], esc: [r, r * 0.72, r] }));
  }
  for (const [x, y, z] of [[1.8, 12.2, 1.4], [-1.9, 12.4, 0.8], [0.2, 13.8, -0.8]]) {
    g.add(parte(G.esfera(), flor, { pos: [x, y, z], esc: [0.55, 0.4, 0.55] }));
  }
  return g;
}

export function liquen() {
  const g = new THREE.Group();
  const pedra = plano(COR.basalto);
  const verdeLimao = plano(0xa6cf46);
  const laranja = plano(0xe89438);
  g.add(parte(G.dodeca(), pedra, { pos: [0, 0.45, 0], esc: [1.1, 0.65, 0.95], rot: [0.2, 0.5, 0.1] }));
  for (const [x, y, z, matCor] of [[0.2, 0.95, 0.15, verdeLimao], [-0.35, 0.88, -0.1, laranja], [0.48, 0.72, -0.22, verdeLimao], [-0.1, 0.92, 0.42, laranja]]) {
    g.add(parte(G.cil(), matCor, { pos: [x, y, z], esc: [0.26, 0.08, 0.24], rot: [0.2, 0.4, 0.1] }));
  }
  return g;
}

export function musgo() {
  const g = new THREE.Group();
  const verde1 = plano(0x479e43);
  const verde2 = plano(0x6cc24a);
  const pedra = plano(0x6e7872);
  g.add(parte(G.dodeca(), pedra, { pos: [0.4, 0.2, -0.1], esc: [0.6, 0.35, 0.5] }));
  for (const [x, y, z, r, c] of [[0, 0.15, 0, 0.72, verde1], [-0.45, 0.12, 0.32, 0.45, verde2], [0.35, 0.36, -0.08, 0.42, verde2], [-0.2, 0.14, -0.38, 0.4, verde1]]) {
    g.add(parte(G.meiaEsfera(), c, { pos: [x, y, z], esc: [r, r * 0.52, r] }));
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
  g.add(parte(G.dodeca(), neve, { pos: [0, 0.22, 0], esc: [0.65, 0.32, 0.6] }));
  for (const [fx, fy, fz, sc] of [[0, 0.58, 0, 1], [-0.26, 0.48, 0.18, 0.75], [0.24, 0.48, -0.14, 0.75]]) {
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      g.add(parte(G.cone(), petala, { pos: [fx + Math.cos(a) * 0.16 * sc, fy, fz + Math.sin(a) * 0.16 * sc], esc: [0.09 * sc, 0.26 * sc, 0.04 * sc], rot: [Math.sin(a) * 1.4, -a, -Math.cos(a) * 1.4] }));
    }
    g.add(parte(G.esfera(), miolo, { pos: [fx, fy + 0.04, fz], esc: [0.09 * sc, 0.07 * sc, 0.09 * sc] }));
  }
  return g;
}

export function alga() {
  const g = new THREE.Group();
  const verde = plano(0x36b575, { side: THREE.DoubleSide });
  const claro = plano(0x63d68a, { side: THREE.DoubleSide });
  const pedra = plano(0xb8af9f);
  g.add(parte(G.dodeca(), pedra, { pos: [0, 0.15, 0], esc: [0.5, 0.22, 0.45] }));
  for (const [x, z, h, rz, m] of [[0, 0, 2.2, 0.12, verde], [0.22, 0.12, 1.7, -0.18, claro], [-0.2, -0.1, 1.9, 0.2, claro], [0.1, -0.22, 1.4, -0.1, verde]]) {
    g.add(parte(G.caixa(), m, { pos: [x, h * 0.5, z], esc: [0.24, h, 0.05], rot: [0.1, x * 2, rz] }));
  }
  return g;
}

export function mandacaru() {
  const g = new THREE.Group();
  const cacto = plano(0x4ea346);
  const flor = plano(0xfffaf0);
  g.add(parte(G.cil(), cacto, { pos: [0, 2.2, 0], esc: [0.34, 4.4, 0.34] }));
  g.add(parte(G.esfera(), cacto, { pos: [0, 4.4, 0], esc: [0.34, 0.3, 0.34] }));
  // Braços
  g.add(parte(G.cil(), cacto, { pos: [0.45, 2.4, 0], esc: [0.24, 0.9, 0.24], rot: [0, 0, Math.PI / 2] }));
  g.add(parte(G.cil(), cacto, { pos: [0.78, 3.1, 0], esc: [0.24, 1.5, 0.24] }));
  g.add(parte(G.cil(), cacto, { pos: [-0.4, 1.9, 0.1], esc: [0.22, 0.8, 0.22], rot: [0, 0, Math.PI / 2] }));
  g.add(parte(G.cil(), cacto, { pos: [-0.7, 2.5, 0.1], esc: [0.22, 1.2, 0.22] }));
  g.add(parte(G.esfera(), flor, { pos: [0, 4.72, 0], esc: [0.18, 0.16, 0.18] }));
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

// =============================================================================================
// Lugares novos (Etapa B1)
// =============================================================================================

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
  // Tronco largo em arco (porta oca de verdade na frente +z)
  g.add(parte(G.tronco(), tronco, { pos: [-1.15, 2.5, 0], esc: [0.75, 5.0, 1.4] }));
  g.add(parte(G.tronco(), tronco, { pos: [1.15, 2.5, 0], esc: [0.75, 5.0, 1.4] }));
  g.add(parte(G.tronco(), tronco, { pos: [0, 2.5, -1.1], esc: [1.5, 5.0, 0.7] }));
  g.add(parte(G.cil(), tronco, { pos: [0, 5.3, 0], esc: [1.6, 2.2, 1.6] }));
  g.add(parte(G.caixa(), escuro, { pos: [0, 1.8, -0.35], esc: [1.4, 3.6, 0.8] }));
  // Copa exuberante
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
  // Arco de rocha voltado para o sul (+z)
  g.add(parte(G.dodeca(), rocha, { pos: [-2.8, 1.8, 0], esc: [1.8, 2.4, 2.6], rot: [0.1, 0.2, 0.15] }));
  g.add(parte(G.dodeca(), rocha, { pos: [2.8, 1.8, 0], esc: [1.8, 2.4, 2.6], rot: [-0.1, -0.2, -0.15] }));
  g.add(parte(G.dodeca(), rocha, { pos: [0, 3.8, -0.4], esc: [3.8, 1.5, 2.8], rot: [0.05, 0.1, 0] }));
  g.add(parte(G.caixa(), sombra, { pos: [0, 1.6, -1.6], esc: [4.2, 3.2, 1.2] }));
  // Estalactites de gelo na entrada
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

/** Pequeno letreiro em madeira para as vistas de catálogo da referência. */
export function placaNome(texto) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(4, 4, 248, 56);
  ctx.strokeStyle = '#2b6f8a';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = '#23405a';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(texto, 128, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  g.add(parte(G.cil(), plano(0x8a5a3b), { pos: [0, 0.22, 0], esc: [0.05, 0.44, 0.05] }));
  const placa = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 0.42),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }),
  );
  placa.position.set(0, 0.5, 0.04);
  placa.rotation.x = -0.25;
  g.add(placa);
  return g;
}
