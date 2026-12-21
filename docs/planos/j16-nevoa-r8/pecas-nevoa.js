// pecas-nevoa.js — o Dragão-Névoa (82 m), presentes no chão, nuvens limpas e névoa puxada (R8 / N5A–N5D).
//
// O jogo copia este arquivo para Games/ilhas-dos-dragoes/cena/pecas-nevoa.js trocando só o import por
// `from './pecas.js'`.

import * as THREE from 'three';
import { juntarComCores, mat } from '../../../Games/ilhas-dos-dragoes/cena/pecas.js';

function elipse(cor, r, seg, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, seg), mat(cor, { flatShading: true }));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.rotation.set(rx, ry, rz);
  return m;
}

function cone(cor, r, a, seg, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, a, seg), mat(cor, { flatShading: true }));
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  return m;
}

/**
 * O Dragão-Névoa (~82 m, 11× o adulto, rabo de ~40 m, decisão W5).
 * O corpo deitado + patas + musgo + árvores no dorso vão mesclados numa malha única (1 chamada).
 * Só 3 subgrupos se mexem: `cabeca`, `palpebra` e `pontaRabo`.
 * Frente local (cabeça) em `+z`; cauda em `-z`.
 */
export function modeloDragaoNevoa() {
  const raiz = new THREE.Group();
  raiz.name = 'dragao-nevoa-82m';

  const corpo = new THREE.Group();
  const AZUL_NEVOA = 0x5c7c8f;
  const PEDRA_DORSO = 0x6f8187;
  const BARRIGA = 0x9cb4bf;
  const MUSGO = 0x4f7f63;
  const MUSGO_CLARO = 0x699e77;
  const TRONCO = 0x6a4f38;
  const COPA = 0x3f7a58;

  // Corpo deitado como um morro
  corpo.add(elipse(AZUL_NEVOA, 14, 2, 0, 7.5, -2, 1.15, 0.72, 1.55));
  corpo.add(elipse(PEDRA_DORSO, 12.5, 2, 0, 11.2, -4, 1.05, 0.62, 1.38));
  corpo.add(elipse(BARRIGA, 11, 1, 0, 4.2, 6, 1.02, 0.48, 1.3));
  // Patas enormes dobradas ao lado do corpo
  corpo.add(elipse(AZUL_NEVOA, 6.2, 1, 12.5, 3.4, 8, 1.15, 0.55, 1.65, 0, -0.25, 0));
  corpo.add(elipse(AZUL_NEVOA, 6.2, 1, -12.5, 3.4, 8, 1.15, 0.55, 1.65, 0, 0.25, 0));
  corpo.add(elipse(PEDRA_DORSO, 6.8, 1, 13.0, 3.8, -14, 1.1, 0.55, 1.5, 0, 0.35, 0));
  corpo.add(elipse(PEDRA_DORSO, 6.8, 1, -13.0, 3.8, -14, 1.1, 0.55, 1.5, 0, -0.35, 0));
  // Asas recolhidas sobre as costas (como duas encostas verdes)
  corpo.add(elipse(MUSGO, 10, 1, 10.5, 10.5, -6, 0.62, 0.62, 1.85, 0.12, -0.18, -0.45));
  corpo.add(elipse(MUSGO, 10, 1, -10.5, 10.5, -6, 0.62, 0.62, 1.85, 0.12, 0.18, 0.45));
  // Base e meio do rabo comprido (~40 m ao todo)
  corpo.add(elipse(AZUL_NEVOA, 7.5, 1, 2.5, 5.2, -24, 0.95, 0.62, 1.6, 0, 0.18, 0));
  corpo.add(elipse(MUSGO, 6.2, 1, 6.8, 3.9, -34, 0.85, 0.52, 1.55, 0, 0.42, 0));
  // Mantos de musgo e pequenas árvores sobre o morro
  const musgos = [
    [0, 16.5, -3, 7.5, 0.28, 1.4],
    [6.5, 14.2, -10, 5.2, 0.3, 1.2],
    [-6.2, 14.5, -1, 5.0, 0.28, 1.25],
    [2.0, 15.0, 9, 4.8, 0.25, 1.1],
  ];
  for (const [mx, my, mz, r, sy, sz] of musgos) {
    corpo.add(elipse(MUSGO_CLARO, r, 1, mx, my, mz, 1, sy, sz));
  }
  const arvores = [
    [-4.5, 16.8, -4, 1.0],
    [3.8, 16.2, -9, 0.85],
    [1.2, 17.6, -2, 1.15],
    [-6.8, 13.8, 4, 0.72],
    [8.2, 13.2, -5, 0.78],
  ];
  for (const [ax, ay, az, e] of arvores) {
    corpo.add(new THREE.Mesh(new THREE.CylinderGeometry(0.35 * e, 0.55 * e, 2.8 * e, 5), mat(TRONCO, { flatShading: true })).translateX(ax).translateY(ay + 1.0 * e).translateZ(az));
    corpo.add(cone(COPA, 2.1 * e, 4.8 * e, 6, ax, ay + 4.0 * e, az));
    corpo.add(cone(MUSGO_CLARO, 1.4 * e, 3.2 * e, 6, ax, ay + 5.7 * e, az));
  }

  const malhaCorpo = juntarComCores(corpo);
  malhaCorpo.castShadow = true;
  malhaCorpo.receiveShadow = true;
  raiz.add(malhaCorpo);

  // Subgrupo 1: ponta do rabo (balança devagar)
  const pontaRabo = new THREE.Group();
  pontaRabo.position.set(9.5, 3.2, -39);
  const raboGeo = new THREE.Group();
  raboGeo.add(elipse(AZUL_NEVOA, 4.2, 1, 3.5, 0.2, -5, 0.72, 0.52, 1.7, 0, 0.55, 0));
  raboGeo.add(cone(MUSGO_CLARO, 2.4, 7.5, 6, 8.2, 0.3, -10.5, -Math.PI / 2, 0.55, 0));
  pontaRabo.add(juntarComCores(raboGeo));
  raiz.add(pontaRabo);

  // Subgrupo 2: cabeça grande voltada para +z (sobe/abaixa no aviso, susto e conversa)
  const cabeca = new THREE.Group();
  cabeca.position.set(0, 7.2, 16);
  const cabParts = new THREE.Group();
  // Pescoço curto e grosso
  cabParts.add(elipse(AZUL_NEVOA, 7.5, 1, 0, 0.5, 5.5, 0.92, 0.72, 1.35));
  // Crânio + focinho simpático
  cabParts.add(elipse(AZUL_NEVOA, 6.8, 1, 0, 1.8, 13.5, 1.05, 0.78, 1.25));
  cabParts.add(elipse(BARRIGA, 5.0, 1, 0, 0.6, 19.2, 0.92, 0.55, 1.15));
  // Chifres curvos suaves cobertos de musgo
  cabParts.add(cone(0xd9ceb8, 1.2, 6.8, 6, 4.2, 6.4, 10.5, -0.55, 0, -0.35));
  cabParts.add(cone(0xd9ceb8, 1.2, 6.8, 6, -4.2, 6.4, 10.5, -0.55, 0, 0.35));
  // Coroa de musgo na testa
  cabParts.add(elipse(MUSGO_CLARO, 4.2, 1, 0, 5.4, 11.8, 1.35, 0.35, 0.9));
  cabeca.add(juntarComCores(cabParts));

  // Olhos brilhantes suaves (os dois lados)
  const matOlho = new THREE.MeshBasicMaterial({ color: 0xfff3b8 });
  const olhoD = new THREE.Mesh(new THREE.SphereGeometry(1.45, 10, 8), matOlho);
  olhoD.position.set(4.9, 2.7, 16.0);
  const olhoE = olhoD.clone();
  olhoE.position.x = -4.9;
  cabeca.add(olhoD, olhoE);

  // Subgrupo 3: pálpebras que abrem/fecham os olhos
  const palpebra = new THREE.Group();
  const matPalp = mat(0x4c6878, { flatShading: true });
  const pD = new THREE.Mesh(new THREE.SphereGeometry(1.62, 10, 8), matPalp);
  pD.position.set(4.9, 2.7, 16.05);
  pD.scale.set(1.05, 1.05, 1.05);
  const pE = pD.clone();
  pE.position.x = -4.9;
  palpebra.add(pD, pE);
  cabeca.add(palpebra);
  raiz.add(cabeca);

  const baseCorpoY = malhaCorpo.position.y;
  const baseCabecaY = cabeca.position.y;

  raiz.userData.partes = { corpo: malhaCorpo, cabeca, palpebra, pontaRabo };
  raiz.userData.atualizar = (t = 0, {
    respirar = true,
    olhoAberto = 0,
    cabecaErguida = 0,
    musgoEscorregando = false,
    levantando = 0,
    noMar = false,
  } = {}) => {
    const resp = respirar ? Math.sin(t * 0.72) * 0.5 : 0; // amplitude total de 1 m
    const avisoTremor = musgoEscorregando ? Math.sin(t * 28) * 0.16 : 0;
    const baseY = noMar ? -2.4 : 0;
    malhaCorpo.position.y = baseCorpoY + baseY + resp * 0.8 + levantando * 2.5;
    // Ao se levantar, a cabeça sobe junto com o corpo e gira para cima: subindo 10 m a mais que ele, o pescoço
    // (que é da cabeça) descolava, e a cabeça ficava solta no ar na cena final (revisão da N5C).
    cabeca.position.y = baseCabecaY + baseY + resp * 0.5 + cabecaErguida * 7.8 + levantando * 2.5;
    cabeca.position.x = avisoTremor;
    cabeca.rotation.x = -cabecaErguida * 0.24 - levantando * 0.22;
    // pálpebra: 1 = fechada, 0.12 = aberta
    const fecha = 1 - Math.max(0, Math.min(1, olhoAberto)) * 0.88;
    palpebra.scale.y = fecha;
    palpebra.position.y = (1 - fecha) * 3.1;
    pontaRabo.rotation.y = Math.sin(t * 0.55) * 0.14;
    pontaRabo.position.y = 3.2 + baseY + resp * 0.35;
  };
  raiz.userData.atualizar(0);
  return raiz;
}

/** Duas nuvens baixas fofas que substituem a parede de névoa depois do `fim` (W14). */
export function nuvensDaPassagem({ lado = -1 } = {}) {
  const g = new THREE.Group();
  g.name = 'nuvens-da-passagem';
  const matNuvem = mat(0xf4f8fa, { flatShading: true });
  for (const dz of [-110, 110]) {
    const nuv = new THREE.Group();
    nuv.add(elipse(0xf4f8fa, 18, 1, 0, 8, dz, 1.3, 0.62, 1.6));
    nuv.add(elipse(0xe3edf2, 13, 1, lado * -8, 11, dz + 14, 1.1, 0.58, 1.2));
    nuv.add(elipse(0xffffff, 12, 1, lado * 6, 10, dz - 12, 1.0, 0.55, 1.1));
    nuv.traverse((o) => {
      if (o.isMesh) {
        o.material = matNuvem;
        o.castShadow = false;
        o.receiveShadow = false;
      }
    });
    g.add(juntarComCores(nuv));
  }
  return g;
}

/** Presente deixado no chão nas marcas de aproximação (45 m, 25 m e 12 m). */
export function presenteNoChao(tipo = 'ramo') {
  const g = new THREE.Group();
  g.name = `presente-${tipo}`;
  if (tipo === 'ramo') {
    const r = new THREE.Group();
    r.add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 1.8, 5), mat(0x7c5331)).rotateZ(1.1).translateY(0.25));
    r.add(elipse(0x4eb35d, 0.55, 0, 0.45, 0.45, 0.25, 1.2, 0.6, 0.8));
    r.add(elipse(0x6bd175, 0.45, 0, -0.35, 0.4, -0.2, 1.1, 0.55, 0.8));
    g.add(juntarComCores(r));
  } else if (tipo === 'flor') {
    const f = new THREE.Group();
    f.add(elipse(0xffe066, 0.35, 0, 0, 0.42, 0));
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      f.add(elipse(0xff80b5, 0.42, 0, Math.cos(a) * 0.6, 0.36, Math.sin(a) * 0.6, 1.2, 0.38, 0.8, 0, -a, 0));
    }
    g.add(juntarComCores(f));
  } else {
    const c = new THREE.Group();
    c.add(elipse(0x9cefff, 0.55, 1, 0, 0.42, 0, 1.15, 0.65, 0.95));
    c.add(cone(0xdcfaff, 0.32, 0.9, 6, 0.5, 0.38, 0, 0, 0, -1.35));
    g.add(juntarComCores(c));
  }
  const brilho = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1.25, 16),
    new THREE.MeshBasicMaterial({ color: tipo === 'ramo' ? 0x8ef096 : (tipo === 'flor' ? 0xffb3d6 : 0x8ff4ff), side: THREE.DoubleSide, transparent: true, opacity: 0.72 }),
  );
  brilho.rotation.x = -Math.PI / 2;
  brilho.position.y = 0.08;
  g.add(brilho);
  return g;
}

/** Anéis e fiapos leves sugados para dentro do Dragão-Névoa durante a cena final (40 s). */
export function nevoaPuxada() {
  const g = new THREE.Group();
  g.name = 'nevoa-puxada';
  const matAnel = new THREE.MeshBasicMaterial({
    color: 0xeef6fa, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false,
  });
  const aneis = [];
  for (let i = 0; i < 6; i += 1) {
    const m = new THREE.Mesh(new THREE.RingGeometry(1.8, 3.0, 24), matAnel);
    m.rotation.x = -Math.PI / 2;
    g.add(m);
    aneis.push(m);
  }
  g.userData.atualizar = (t, forca = 0) => {
    g.visible = forca > 0.02;
    aneis.forEach((m, i) => {
      const fase = ((t * 0.45 + i / aneis.length) % 1);
      const raio = (1 - fase) * 46 + 3;
      m.scale.set(raio / 2.4, raio / 2.4, 1);
      m.position.y = 10 + Math.sin(fase * Math.PI) * 8;
      m.material.opacity = Math.sin(fase * Math.PI) * 0.42 * forca;
    });
  };
  g.userData.atualizar(0, 0);
  return g;
}
