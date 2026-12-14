// cena/bichos.js — modelos 3D dos 18 bichos, juntados para baixo número de chamadas (2.4 / B2).

import * as THREE from 'three';
import { BICHOS_DADOS, bichoAtivoNaHora, posicaoDoBicho } from '../bichos.js';
import { FASE_ATIVA, faseAtiva } from '../caderno.js';
import { alturaDoTerreno } from '../mundo.js';
import * as P from './pecas.js';

const geos = new Map();
function geo(chave, fazer) {
  if (!geos.has(chave)) geos.set(chave, fazer());
  return geos.get(chave);
}

const G = {
  ico1: () => geo('cb-ico1', () => new THREE.IcosahedronGeometry(1, 1)),
  cil: () => geo('cb-cil', () => new THREE.CylinderGeometry(1, 1, 1, 8)),
  cone: () => geo('cb-cone', () => new THREE.ConeGeometry(1, 1, 8)),
  esfera: () => geo('cb-esfera', () => new THREE.SphereGeometry(1, 14, 10)),
  meiaEsfera: () => geo('cb-meia', () => new THREE.SphereGeometry(1, 14, 9, 0, Math.PI * 2, 0, Math.PI / 2)),
  caixa: () => geo('cb-caixa', () => new THREE.BoxGeometry(1, 1, 1)),
  toro: () => geo('cb-toro', () => new THREE.TorusGeometry(1, 0.25, 6, 14)),
  arco: () => geo('b-arco', () => new THREE.TorusGeometry(1, 0.07, 6, 14, Math.PI)),
};

const plano = (cor, extra = {}) => P.mat(cor, { flatShading: true, ...extra });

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
  const mBranco = P.mat(0xffffff, { roughness: 0.25 });
  const mPupila = P.mat(corIris, { roughness: 0.2 });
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
  corpo.add(parte(G.meiaEsfera(), vermelho, { pos: [0, 0.22, 0], esc: [0.44, 0.48, 0.5] }));
  corpo.add(parte(G.cil(), preto, { pos: [0, 0.2, 0], esc: [0.43, 0.08, 0.49] }));
  corpo.add(parte(G.caixa(), preto, { pos: [0, 0.48, -0.04], esc: [0.04, 0.42, 0.72] }));
  for (const [px, py, pz] of [[0.22, 0.54, 0.1], [-0.22, 0.54, 0.1], [0.26, 0.44, -0.18], [-0.26, 0.44, -0.18], [0.15, 0.64, -0.06], [-0.15, 0.64, -0.06]]) {
    corpo.add(parte(G.esfera(), preto, { pos: [px, py, pz], esc: [0.085, 0.05, 0.085], sombra: false }));
  }
  corpo.add(parte(G.esfera(), preto, { pos: [0, 0.36, 0.48], esc: [0.24, 0.22, 0.22] }));
  adicionarOlhos(corpo, 0.14, 0.43, 0.62, 0.095);
  for (const l of [1, -1]) {
    corpo.add(parte(G.cil(), preto, { pos: [l * 0.17, 0.7, 0.58], esc: [0.025, 0.34, 0.025], rot: [0.3, 0, l * -0.3] }));
    corpo.add(parte(G.esfera(), plano(0xffcf4d), { pos: [l * 0.22, 0.86, 0.63], esc: [0.065, 0.065, 0.065] }));
    for (const pz of [0.22, 0, -0.22]) {
      corpo.add(parte(G.cil(), pataMat, { pos: [l * 0.42, 0.14, pz], esc: [0.04, 0.28, 0.04], rot: [0, 0, l * 0.55] }));
    }
  }
  return { raiz, partes: { corpo } };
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
  const asaMat = P.mat(0xdff7ff, { transparent: true, opacity: 0.7, side: THREE.DoubleSide });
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
  corpo.add(parte(G.cone(), bico, { pos: [0, 0.95, 0.62], esc: [0.16, 0.58, 0.2], rot: [Math.PI / 2, 0, 0] }));
  corpo.add(parte(G.cone(), pontaBico, { pos: [0, 0.95, 0.89], esc: [0.07, 0.14, 0.09], rot: [Math.PI / 2, 0, 0] }));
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
  for (const l of [1, -1]) {
    for (const pz of [0.28, -0.22]) {
      corpo.add(parte(G.cil(), azulEsc, { pos: [l * 0.26, 0.14, pz], esc: [0.065, 0.26, 0.065], rot: [0, 0, l * 0.45] }));
    }
  }
  return { raiz, partes: { corpo, cauda } };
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
  corpo.add(parte(G.cil(), branco, { pos: [0, 0.48, 0.16], esc: [0.27, 0.58, 0.11], rot: [Math.PI / 2, 0, 0] }));
  corpo.add(parte(G.cil(), branco, { pos: [0, 0.48, -0.14], esc: [0.25, 0.52, 0.1], rot: [Math.PI / 2, 0, 0] }));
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
  'beija-flor': bichoBeijaFlor,
  joaninha: bichoJoaninha,
  'maria-farinha': bichoMariaFarinha,
  'bicho-pau': bichoPau,
  'vaga-lume': bichoVagaLume,
  tucano: bichoTucano,
  salamandra: bichoSalamandra,
  gaviao: bichoGaviao,
  'besouro-bombardeiro': bichoBesouroBombardeiro,
  pinguim: bichoPinguim,
  'raposa-do-artico': bichoRaposaDoArtico,
  foca: bichoFoca,
  'tartaruga-marinha': bichoTartarugaMarinha,
  'peixe-palhaco': bichoPeixePalhaco,
  coral: bichoCoral,
  morcego: bichoMorcego,
  'tatu-bola': bichoTatuBola,
  calango: bichoCalango,
});

function juntarBicho(bicho) {
  const { partes } = bicho;
  if (!partes?.corpo) return bicho;
  const protegidos = new Set();
  for (const val of Object.values(partes)) {
    if (val === partes.corpo) continue;
    if (Array.isArray(val)) {
      val.forEach(v => protegidos.add(v));
    } else if (val && typeof val === 'object') {
      protegidos.add(val);
    }
  }
  // Uma malha só por parte que se mexe (corpo, cada asa, cauda…), com as cores nos vértices: cada
  // bicho passou de 10–20 chamadas de desenho para 1–4.
  const juntarFilhos = (no, ficam) => {
    const grupo = new THREE.Group();
    for (const filho of [...no.children]) {
      if (ficam.has(filho)) continue;
      no.remove(filho);
      grupo.add(filho);
    }
    if (grupo.children.length > 0) no.add(...P.juntarComCores(grupo).children);
  };
  juntarFilhos(partes.corpo, protegidos);
  for (const no of protegidos) {
    if (!no.isMesh && no.isObject3D) juntarFilhos(no, new Set());
  }
  return bicho;
}

export function criarBicho(id) {
  const fn = MODELOS_BICHOS[id];
  if (!fn) return null;
  const b = fn();
  b.raiz.name = `bicho-${id}`;
  return juntarBicho(b);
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

/**
 * Instancia os 18 bichos no mundo.
 * Regra 2.4 item 6: só anima a até 150 m e some além de 250 m da câmera.
 */
export function criarBichos(cena) {
  const grupo = new THREE.Group();
  grupo.name = 'bichos-mundo';
  cena.add(grupo);

  const lista = BICHOS_DADOS.map((dados) => {
    const modelo = criarBicho(dados.id);
    if (modelo) {
      modelo.raiz.visible = false;
      grupo.add(modelo.raiz);
    }
    return { dados, modelo };
  });

  const posicoesAtuais = {};

  function posicaoComCap3(dados, t, estado, posDragao) {
    if (dados.id === 'tucano') {
      const dIlha = estado?.ilhaNova?.dados;
      if (dIlha?.tucanoSeguindo && posDragao) {
        const rad = ((posDragao.direcao ?? 0) * Math.PI) / 180;
        const fx = Math.sin(rad);
        const fz = -Math.cos(rad);
        const tx = posDragao.x - fx * 3;
        const tz = posDragao.z - fz * 3;
        const chao = Math.max(0, alturaDoTerreno(tx, tz));
        return {
          x: tx,
          y: Math.max(chao + 1.5, (posDragao.y ?? chao) + 2),
          z: tz,
          direcao: Math.atan2(fx, fz),
          olhandoJogador: false,
        };
      }
      if ((dIlha?.tucanoComendo ?? 0) > 0 && dIlha?.tucanoAlvo) {
        const { x, z } = dIlha.tucanoAlvo;
        const fx = x - 0.3;
        const fz = z + 1.2;
        return {
          x: fx + 0.6,
          y: Math.max(0, alturaDoTerreno(fx + 0.6, fz)) + Math.abs(Math.sin(t * 7)) * 0.25,
          z: fz,
          direcao: Math.atan2(-0.6, 0),
          olhandoJogador: false,
        };
      }
    }
    return null;
  }

  function obterPosicoes(t, estado, faseAtual = FASE_ATIVA) {
    const hora = estado?.relogio?.hora ?? 9;
    const posDragao = estado?.posicao ?? null;
    for (const { dados } of lista) {
      if (dados.fase && !faseAtiva(dados.fase, faseAtual)) {
        delete posicoesAtuais[dados.id];
        continue;
      }
      const cap3 = posicaoComCap3(dados, t, estado, posDragao);
      if (cap3) {
        posicoesAtuais[dados.id] = cap3;
        continue;
      }
      if (!bichoAtivoNaHora(dados, hora)) {
        delete posicoesAtuais[dados.id];
        continue;
      }
      posicoesAtuais[dados.id] = posicaoDoBicho(dados, t, { posDragao });
    }
    return posicoesAtuais;
  }

  function atualizar(t, estado, posCam, faseAtual = FASE_ATIVA) {
    const hora = estado?.relogio?.hora ?? 9;
    const posDragao = estado?.posicao ?? null;
    const refCam = posCam ?? posDragao ?? { x: 0, z: 250 };

    for (const { dados, modelo } of lista) {
      if (!modelo) continue;
      if (dados.fase && !faseAtiva(dados.fase, faseAtual)) {
        modelo.raiz.visible = false;
        delete posicoesAtuais[dados.id];
        continue;
      }
      const cap3 = posicaoComCap3(dados, t, estado, posDragao);
      if (!cap3 && !bichoAtivoNaHora(dados, hora)) {
        modelo.raiz.visible = false;
        delete posicoesAtuais[dados.id];
        continue;
      }
      const p = cap3 ?? posicaoDoBicho(dados, t, { posDragao });
      posicoesAtuais[dados.id] = p;
      const distCam = Math.hypot(p.x - refCam.x, p.z - refCam.z);
      const visivel = distCam <= 250;
      modelo.raiz.visible = visivel;
      if (!visivel) continue;

      modelo.raiz.position.set(p.x, p.y, p.z);
      // Vira aos poucos: a direção de quem anda muda de repente a cada trecho do passeio.
      // A maria-farinha corre de lado, e só fica de frente quando para para olhar o dragão.
      const alvoGiro = p.direcao + (dados.id === 'maria-farinha' && !p.olhandoJogador ? Math.PI / 2 : 0);
      const dtGiro = t - (modelo.tempoGiro ?? -Infinity);
      modelo.tempoGiro = t;
      if (dtGiro >= 0 && dtGiro < 0.5) {
        const falta = Math.atan2(Math.sin(alvoGiro - modelo.raiz.rotation.y), Math.cos(alvoGiro - modelo.raiz.rotation.y));
        modelo.raiz.rotation.y += falta * (1 - Math.exp(-5 * dtGiro));
      } else {
        modelo.raiz.rotation.y = alvoGiro;
      }
      if (distCam <= 150) {
        animarBicho(dados.id, modelo, t);
      }
    }
    return posicoesAtuais;
  }

  return {
    grupo,
    lista,
    atualizar,
    obterPosicoes,
  };
}
