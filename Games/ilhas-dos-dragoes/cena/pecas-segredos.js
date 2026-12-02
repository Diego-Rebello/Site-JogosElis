// pecas-segredos.js — os objetos dos 24 segredos (Etapa D1, Apêndice B.6), antes e depois do poder.
//
// Este arquivo é igual na referência e no jogo (Games/ilhas-dos-dragoes/cena/pecas-segredos.js).
// O eco não tem objeto, só o lugar. A frente de cada um olha para +z. Os grupos com
// `userData.anima` ('gira' ou 'sobe') se mexem no jogo; o resto é parado e vira uma malha só.

import * as THREE from 'three';
import { COR, mat } from './pecas.js';

const geos = new Map();
const geo = (chave, fazer) => () => {
  if (!geos.has(chave)) geos.set(chave, fazer());
  return geos.get(chave);
};

const ICO = geo('ico', () => new THREE.IcosahedronGeometry(1, 0));
const PEDRA = geo('dodeca', () => new THREE.DodecahedronGeometry(1, 0));
const CIL = geo('cil', () => new THREE.CylinderGeometry(1, 1, 1, 8));
const TRONCO = geo('tronco', () => new THREE.CylinderGeometry(0.7, 1, 1, 7));
const CONE = geo('cone', () => new THREE.ConeGeometry(1, 1, 7));
const OCTA = geo('octa', () => new THREE.OctahedronGeometry(1, 0));
const BOLA = geo('esfera', () => new THREE.SphereGeometry(1, 11, 8));
const MEIA = geo('meia', () => new THREE.SphereGeometry(1, 11, 6, 0, Math.PI * 2, 0, Math.PI / 2));
const CAIXA = geo('caixa', () => new THREE.BoxGeometry(1, 1, 1));
const ANEL = geo('toro', () => new THREE.TorusGeometry(1, 0.2, 6, 14));

const { PI } = Math;
/** Cor lisa; com `brilho`, a peça tem luz própria da mesma cor. */
const cor = (c, brilho = 0) => mat(c, brilho ? { flatShading: true, emissive: c, emissiveIntensity: brilho } : { flatShading: true });

function por(g, forma, material, pos, esc, rot = [0, 0, 0]) {
  const m = new THREE.Mesh(forma(), material);
  m.position.set(...pos);
  if (typeof esc === 'number') m.scale.setScalar(esc);
  else m.scale.set(...esc);
  m.rotation.set(...rot);
  m.receiveShadow = true;
  g.add(m);
  return m;
}

function animado(g, anima, pos = [0, 0, 0]) {
  const a = new THREE.Group();
  a.userData.anima = anima;
  a.position.set(...pos);
  g.add(a);
  return a;
}

/** Boca de gruta: dois pés, o arco e o fundo escuro, com 2,6 m de vão para ver o que há dentro. */
function gruta(g, pedra, fundo, luz) {
  const p = cor(pedra);
  for (const l of [-1, 1]) {
    por(g, PEDRA, p, [l * 2.35, 0.9, -0.2], [1.15, 2.5, 1.7], [0.1, l * 0.5, l * -0.12]);
    por(g, PEDRA, p, [l * 1.75, 3.1, -0.3], [1.2, 1.1, 1.6], [0.2, l, 0.3]);
    por(g, PEDRA, p, [l * 3.3, 0.1, 0.5], [0.8, 0.8, 0.9], [l, 0.4, 0]);
  }
  por(g, PEDRA, p, [0, 3.75, -0.3], [2, 1, 1.7], [0.1, 0.3, 0]);
  por(g, CAIXA, fundo, [0, 1.2, -1.25], [4, 5.2, 0.5]);
  // o chão da gruta fica iluminado quando ela acende
  if (luz) por(g, CIL, luz, [0, 0.12, -0.1], [1.35, 0.12, 1]);
}

/** Um dragãozinho pintado na parede, como desenho de gente antiga. */
function desenhoDeDragao(g, tinta, x, y, e = 1) {
  const z = -0.96;
  por(g, BOLA, tinta, [x, y, z], [0.5 * e, 0.2 * e, 0.05]);
  por(g, CAIXA, tinta, [x + 0.55 * e, y + 0.28 * e, z], [0.12 * e, 0.55 * e, 0.06], [0, 0, -0.5]);
  por(g, CONE, tinta, [x + 0.82 * e, y + 0.5 * e, z], [0.14 * e, 0.4 * e, 0.06], [0, 0, -PI / 2]);
  por(g, CONE, tinta, [x - 0.1 * e, y + 0.45 * e, z], [0.3 * e, 0.8 * e, 0.05], [0, 0, 0.35]);
  por(g, CONE, tinta, [x - 0.75 * e, y - 0.05 * e, z], [0.12 * e, 0.8 * e, 0.06], [0, 0, 1.4]);
  for (const dx of [-0.25, 0.25]) por(g, CAIXA, tinta, [x + dx * e, y - 0.3 * e, z], [0.09 * e, 0.32 * e, 0.06]);
}

const MODELOS = {
  'ovo-dourado': (g, feito) => {
    for (let i = 0; i < 5; i += 1) {
      const a = i * 1.257 + 0.3;
      por(g, TRONCO, cor(0x6e472c), [Math.cos(a) * 0.95, 0.3, Math.sin(a) * 0.95], [0.24, 1.7, 0.24], [Math.sin(a) * 0.95, a, -Math.cos(a) * 0.95]);
    }
    // Depois de achado, o ovo vai enfeitar o Ninho e aqui ficam só as raízes
    if (!feito) por(g, BOLA, cor(0xffc933, 0.35), [0, 0.8, 0], [0.62, 0.86, 0.62]);
  },
  'trevo-de-quatro-folhas': (g, feito) => {
    for (let i = 0; i < 9; i += 1) {
      const a = i * 2.4;
      const r = 0.6 + i * 0.1;
      for (let k = 0; k < 3; k += 1) {
        const b = a + k * 2.094;
        por(g, BOLA, cor(0x3f9e48), [Math.cos(a) * r + Math.cos(b) * 0.13, 0.2, Math.sin(a) * r + Math.sin(b) * 0.13], [0.13, 0.04, 0.13]);
      }
    }
    por(g, CIL, cor(0x2f8a42), [0, 0.35, 0], [0.05, 0.7, 0.05]);
    for (let i = 0; i < 4; i += 1) {
      const a = i * (PI / 2) + PI / 4;
      por(g, BOLA, cor(0x7af57a, feito ? 0.6 : 0.3), [Math.cos(a) * 0.36, 0.72, Math.sin(a) * 0.36], [0.33, 0.08, 0.33]);
    }
  },
  'toca-sob-o-ninho': (g, feito) => {
    const tinta = feito ? cor(0xffa02e, 1.1) : cor(0x4a3626);
    gruta(g, 0x7a746c, cor(feito ? 0x5a3a22 : 0x1f1a17), feito && cor(0xff9a3c, 0.5));
    desenhoDeDragao(g, tinta, -0.1, 1.15);
    desenhoDeDragao(g, tinta, -0.55, 2.25, 0.6);
    por(g, CIL, tinta, [0.75, 2.4, -0.96], [0.24, 0.06, 0.24], [PI / 2, 0, 0]);
  },
  'garrafa-com-mensagem': (g) => {
    por(g, PEDRA, cor(0xd9c99b), [0, 0, 0], [1.7, 0.35, 1.4]);
    const b = new THREE.Group();
    b.position.set(0, 0.75, 0);
    b.rotation.set(0.25, 0.35, 1.15);
    const vidro = mat(0x9be7dc, { transparent: true, opacity: 0.6, roughness: 0.15 });
    por(b, CIL, cor(0xfff0c2, 0.3), [0, -0.05, 0], [0.2, 0.95, 0.2], [0.1, 0, 0.12]);
    por(b, CIL, vidro, [0, 0, 0], [0.5, 1.4, 0.5]);
    por(b, CIL, vidro, [0, 0.95, 0], [0.2, 0.55, 0.2]);
    por(b, CIL, cor(0xb07c4a), [0, 1.3, 0], [0.18, 0.26, 0.18]);
    g.add(b);
  },
  'cogumelos-que-brilham': (g, feito) => {
    const chapeu = cor(0x35c0ff, feito ? 1.1 : 0.22);
    for (const [x, z, h, r] of [
      [0, 0, 2, 1.1], [-1.4, 0.7, 1.4, 0.8], [1.3, 0.5, 1.6, 0.9], [-0.6, -1.3, 1.3, 0.7],
      [1, -1.2, 1.1, 0.6], [2.5, 1.6, 0.8, 0.45], [-2.5, -0.5, 0.9, 0.5], [0.3, 1.9, 0.7, 0.4],
    ]) {
      por(g, CIL, cor(0xd9e8f5, feito ? 0.25 : 0), [x, h * 0.45, z], [r * 0.24, h * 0.9, r * 0.24]);
      por(g, MEIA, chapeu, [x, h * 0.85, z], [r, r * 0.65, r]);
    }
  },
  'cogumelo-cantor': (g, feito) => {
    por(g, CIL, cor(0xfff1da), [0, 0.85, 0], [0.35, 1.7, 0.35]);
    por(g, MEIA, cor(0xff7ec8, feito ? 0.7 : 0.12), [0, 1.6, 0], [1.35, 0.85, 1.35]);
    por(g, ANEL, cor(0xffdf70, feito ? 0.8 : 0.1), [0, 1.62, 0], [1.25, 1.25, 0.5], [PI / 2, 0, 0]);
    // o rostinho: olhos e a boca aberta, cantando
    for (const x of [-0.13, 0.13]) por(g, BOLA, cor(0x2d2a26), [x, 1.2, 0.33], 0.055);
    por(g, BOLA, cor(0xc2476b), [0, 0.95, 0.33], [0.1, feito ? 0.15 : 0.04, 0.05]);
  },
  'ninho-do-dragao-folha': (g) => {
    por(g, CIL, cor(0x4b8f44), [0, 0.15, 0], [2.3, 0.45, 2.3]);
    for (let i = 0; i < 12; i += 1) {
      const a = i * 0.5236;
      por(g, BOLA, cor([0x63bf56, 0x88d463, 0x3f9e48][i % 3]), [Math.cos(a) * 1.9, 0.55, Math.sin(a) * 1.9], [0.95, 0.16, 0.5], [0.35, -a, 0.3]);
    }
    for (let i = 0; i < 4; i += 1) por(g, BOLA, cor(0xa7dd76), [Math.cos(i * 1.9) * 0.7, 0.42, Math.sin(i * 1.9) * 0.7], [0.75, 0.09, 0.42], [0, i * 1.3, 0.08]);
  },
  'colmeia-da-arvore-oca': (g, feito) => {
    // na boca da Árvore Oca; o tronco é de pecas.js
    for (const [y, r] of [[1.35, 0.42], [1.75, 0.58], [2.15, 0.55], [2.5, 0.36]]) por(g, BOLA, cor(0xf2b538, 0.15), [0, y, 0.75], [r, 0.3, r * 0.85]);
    por(g, BOLA, cor(0x5a3a12), [0, 1.75, 1.22], [0.14, 0.12, 0.08]);
    if (feito) for (const [x, h] of [[-0.25, 0.5], [0.05, 0.75], [0.3, 0.4]]) por(g, CIL, cor(0xffb324, 0.5), [x, 1.3 - h / 2, 0.95], [0.08, h, 0.08]);
    const a = animado(g, 'gira', [0, 0, 1]);
    // zangadas, elas rodam em volta; calmas, ficam baixinho
    for (let i = 0; i < 7; i += 1) {
      const b = i * 0.9;
      const y = feito ? 0.5 + (i % 2) * 0.2 : 1.2 + (i % 4) * 0.4;
      por(a, BOLA, cor(i % 2 ? 0x2d2a26 : 0xffc933), [Math.cos(b) * (1.2 + (i % 3) * 0.2), y, Math.sin(b) * 1.2], [0.1, 0.09, 0.16], [0, -b, 0]);
    }
  },
  'ponte-de-lava-fria': (g, feito) => {
    // só para a foto do caderno: no mundo, o rio de lava e a ponte são de rios.js
    por(g, CAIXA, cor(0x4b403e), [0, 0.1, 0], [7, 0.5, 5]);
    por(g, CAIXA, cor(0xff6a1a, 1), [0, 0.4, 0], [2.6, 0.2, 5.1]);
    if (feito) for (let i = 0; i < 4; i += 1) por(g, PEDRA, cor(i % 2 ? 0x5c555c : 0x3f393e), [-1.8 + i * 1.2, 0.65, (i % 2) * 0.2], [0.9, 0.4, 1.1], [0, i, 0]);
  },
  'gruta-de-obsidiana': (g, feito) => {
    const vidro = cor(feito ? 0x9b5de5 : 0x33204a, feito ? 0.75 : 0.05);
    gruta(g, 0x39323f, cor(feito ? 0x40265e : 0x17121c), feito && cor(0x9b5de5, 0.4));
    for (const [x, y, e] of [[-1, 0.7, 0.9], [-0.45, 1.9, 0.75], [0.1, 0.8, 1.1], [0.65, 2.1, 0.8], [1.1, 0.9, 0.9]]) {
      por(g, OCTA, vidro, [x, y, -0.95], [0.3 * e, 0.95 * e, 0.28], [0, x, x * 0.3]);
    }
  },
  'fumarola-que-assobia': (g, feito) => {
    por(g, TRONCO, cor(0x6a5c59), [0, 0.5, 0], [1.7, 2.4, 1.7]);
    por(g, TRONCO, cor(0x7d6d69), [1.6, 0, 0.7], [0.8, 1.4, 0.8]);
    por(g, CIL, cor(0x1d1614), [0, 1.68, 0], [0.85, 0.12, 0.85]);
    const tons = feito ? [0x8ef5ff, 0xff9ae0, 0xfff09a, 0xa8ffb0] : [0xe4dfdc, 0xd2ccc9, 0xe4dfdc, 0xd2ccc9];
    tons.forEach((c, i) => por(animado(g, 'sobe', [0, 2 + i * 1.1, 0]), ICO, cor(c, feito ? 0.35 : 0.08), [0, 0, 0], 0.6 + i * 0.15));
  },
  'pegadas-de-pedra': (g) => {
    por(g, CIL, cor(0x9a918b), [0, -0.45, 0], [3.6, 1.4, 2.9]);
    for (const [x, z, r] of [[-1.5, 1.3, 0.2], [0.2, 0.1, -0.1], [-0.9, -1.2, 0.15], [1.5, -1.5, 0]]) {
      const p = new THREE.Group();
      p.position.set(x, 0.26, z);
      p.rotation.y = r;
      por(p, CIL, cor(0x453b38), [0, 0, 0], [0.42, 0.04, 0.36]);
      for (const d of [-1, 0, 1]) por(p, BOLA, cor(0x453b38), [d * 0.34, 0, -0.55 + Math.abs(d) * 0.12], [0.13, 0.03, 0.34], [0, -d * 0.4, 0]);
      g.add(p);
    }
  },
  'gruta-azul': (g, feito) => {
    // a pedra que a segura no alto do paredão, atrás do último degrau da escada
    por(g, PEDRA, cor(0x7fa9c4), [0, -2.3, -0.9], [3.6, 2.6, 2.4], [0, 0.4, 0]);
    gruta(g, 0x8fd0f5, cor(0x1c62c9, feito ? 0.6 : 0.1), feito && cor(0x6fc4ff, 0.5));
    for (const [x, h] of [[-1, 1.1], [-0.5, 0.7], [0, 1.3], [0.55, 0.8], [1.05, 1.15]]) por(g, CONE, cor(0xd8f2ff, 0.3), [x, 3 - h / 2, 0.1], [0.2, h, 0.2], [PI, 0, 0]);
    for (const [x, h] of [[-0.9, 1.4], [0.8, 1.8], [0.2, 0.9]]) por(g, CONE, cor(0x5fb4ff, 0.7), [x, h / 2, -0.8], [0.3, h, 0.25]);
  },
  'aurora-austral': (g) => {
    // só para a foto do caderno: no mundo, a aurora são cortinas de luz no céu (cena/segredos.js)
    for (const [x, h] of [[-2.6, 1.6], [0, 2.4], [2.8, 1.9]]) por(g, CONE, cor(0x2c3f66), [x, h / 2, 0], [2, h, 1]);
    por(g, CAIXA, cor(0x0e1c3f), [0, 3, -1.6], [10, 6.4, 0.1]);
    for (let i = 0; i < 26; i += 1) {
      const y = 3.6 + Math.sin(i * 0.45) * 0.5;
      const h = 1.3 + Math.sin(i * 1.3) * 0.4;
      por(g, CAIXA, cor(0x35f2a2, 0.7), [-4.4 + i * 0.35, y, -1.4], [0.3, h, 0.05]);
      por(g, CAIXA, cor(0xff6ec4, 0.5), [-4.4 + i * 0.35, y + h * 0.75, -1.4], [0.24, h * 0.6, 0.05]);
    }
  },
  'boneco-de-neve-antigo': (g) => {
    const neve = cor(0xf5f9ff);
    for (const [y, r] of [[0.7, 1.05], [2.05, 0.75], [3.1, 0.55]]) por(g, BOLA, neve, [0, y, 0], [r, r * 0.95, r]);
    por(g, CIL, cor(0x7f8c9c), [0, 3.6, 0], [0.85, 0.16, 0.75], [0, 0, 0.06]);
    por(g, PEDRA, cor(0x6d7a8a), [0, 3.85, 0], [0.5, 0.32, 0.45]);
    for (const x of [-0.2, 0.2]) por(g, BOLA, cor(0x2a2d36), [x, 3.2, 0.5], 0.08);
    por(g, CONE, cor(0xff8c3a), [0, 3.05, 0.75], [0.09, 0.5, 0.09], [PI / 2, 0, 0]);
    for (const y of [1.8, 2.2]) por(g, BOLA, cor(0x2a2d36), [0, y, 0.74], 0.08);
    for (const l of [-1, 1]) por(g, CIL, cor(0x6b472d), [l * 1.05, 2.35, 0], [0.06, 1.2, 0.06], [0, 0, l * -0.9]);
  },
  'cristal-de-gelo-gigante': (g, feito) => {
    const gelo = cor(0x8fdcff, feito ? 0.6 : 0.18);
    for (const [x, z, h, r, t] of [[0, 0, 7, 1.3, 0], [-1.6, 0.5, 4.2, 0.8, 0.3], [1.5, 0.6, 3.6, 0.75, -0.35], [0.5, -1.3, 4.6, 0.8, 0.1]]) {
      por(g, OCTA, gelo, [x, 1.4 + h * 0.25, z], [r, h * 0.6, r], [0, x, t]);
    }
    if (!feito) return;
    const floco = animado(g, 'gira', [0, 9.6, 0]);
    for (let i = 0; i < 6; i += 1) {
      const a = (i * PI) / 3;
      const no = (r, f = 0) => [Math.cos(a + f) * r, Math.sin(a + f) * r, 0];
      por(floco, CAIXA, cor(0xe8fbff, 0.8), no(1.1), [2.2, 0.2, 0.2], [0, 0, a]);
      for (const l of [-1, 1]) por(floco, CAIXA, cor(0xe8fbff, 0.8), no(1.6, l * 0.22), [0.8, 0.15, 0.15], [0, 0, a + l * 0.9]);
    }
  },
  'navio-afundado': (g) => {
    const casco = new THREE.Group();
    casco.rotation.set(0.06, 0.5, 0.24);
    por(casco, MEIA, mat(0x7a5033, { flatShading: true, side: THREE.DoubleSide }), [0, 1.9, 0], [2, 2.1, 5], [PI, 0, 0]);
    por(casco, CIL, cor(0x9c6d45), [0, 1.45, 0], [1.75, 0.14, 4.5]);
    por(casco, ANEL, cor(0x4d311e), [0, 1.92, 0], [1.75, 4.4, 0.7], [PI / 2, 0, 0]);
    por(casco, CAIXA, cor(0x85583a), [0, 2.2, -2.7], [2, 1.4, 1.5]);
    por(casco, CAIXA, cor(0x1f1510), [0, 2.2, -1.93], [0.7, 1, 0.05]);
    por(casco, CIL, cor(0x4d311e), [0, 3.4, 0.6], [0.16, 4, 0.16]);
    por(casco, CIL, cor(0x4d311e), [0, 4.5, 0.6], [0.1, 3.2, 0.1], [0, 0, PI / 2]);
    por(casco, CAIXA, cor(0xcfc6ad), [-0.4, 3.7, 0.62], [1.7, 1.4, 0.05], [0, 0, 0.1]);
    por(casco, CAIXA, cor(0xffcf4d, 0.3), [0.6, 1.8, 1.9], [0.8, 0.55, 0.6], [0, 0.4, 0]);
    g.add(casco);
    for (const [x, z, c, e] of [[-2.4, 1.6, COR.coral1, 0.8], [2.3, -1.4, 0x9b5de5, 0.7], [1.9, 2.6, 0xffa53c, 0.5]]) por(g, ICO, cor(c, 0.2), [x, 0.3, z], [e, e * 1.2, e]);
    for (const s of [0, 1]) {
      const a = animado(g, 'gira', [0, 2.4 + s * 1.2, 0]);
      for (let i = 0; i < 5; i += 1) {
        const b = i * 1.257 + s;
        const c = cor([0xffc933, 0xff7a45, 0x58b8ff][(i + s) % 3], 0.25);
        const [x, z] = [Math.cos(b) * (3.4 - s), Math.sin(b) * (3.4 - s)];
        por(a, BOLA, c, [x, (i % 3) * 0.3, z], [0.12, 0.2, 0.34], [0, -b, 0]);
        por(a, CONE, c, [x + Math.sin(b) * 0.42, (i % 3) * 0.3, z - Math.cos(b) * 0.42], [0.06, 0.28, 0.2], [PI / 2, 0, b]);
      }
    }
  },
  'perola-gigante': (g, feito) => {
    const concha = mat(0xf7b3c8, { flatShading: true, side: THREE.DoubleSide });
    por(g, MEIA, concha, [0, 0.75, 0], [1.9, 0.8, 1.6], [PI, 0, 0]);
    // a dobradiça fica atrás: fechada, a tampa cobre a pérola
    const tampa = new THREE.Group();
    tampa.position.set(0, 0.8, -1.5);
    tampa.rotation.x = feito ? -1.15 : -0.16;
    por(tampa, MEIA, concha, [0, 0, 1.5], [1.9, 0.9, 1.6]);
    g.add(tampa);
    por(g, BOLA, cor(0xfff3d6, feito ? 0.7 : 0.2), [0, 0.85, 0.15], 0.72);
  },
  'pedra-pomes': (g) => {
    por(g, PEDRA, cor(0xcfc9c0), [0, 0.35, 0], [1.35, 0.85, 1.1], [0.2, 0.5, 0.1]);
    for (let i = 0; i < 11; i += 1) {
      const a = i * 2.4;
      const h = 0.15 + (i % 4) * 0.2;
      const r = Math.sqrt(1 - h * h * 0.9);
      por(g, BOLA, cor(0x6e6860), [Math.cos(a) * r * 1.12, 0.35 + h * 0.8, Math.sin(a) * r * 0.92], 0.12 + (i % 3) * 0.03);
    }
  },
  'farol-de-conchas': (g, feito) => {
    // só para a foto do caderno: no mundo, a torre é a da ilhota (pecas.js)
    por(g, CIL, cor(0xf5ecd8), [0, 0.4, 0], [1.1, 0.8, 1.1]);
    por(g, TRONCO, cor(0xf5ecd8), [0, 1.6, 0], [0.85, 1.8, 0.85]);
    por(g, CIL, cor(0x4f7fd9), [0, 1.6, 0], [0.76, 0.45, 0.76]);
    por(g, CIL, cor(0xffd24d, feito ? 1 : 0.1), [0, 2.75, 0], [0.5, 0.55, 0.5]);
    por(g, CONE, cor(0xff9eb5), [0, 3.35, 0], [0.75, 0.7, 0.75]);
    for (let i = 0; i < 5; i += 1) por(g, MEIA, cor(0xffffff), [Math.sin(i - 2) * 1.08, 0.45, Math.cos(i - 2) * 1.08], [0.17, 0.2, 0.17], [PI / 2, i - 2, 0]);
  },
  geodo: (g, feito) => {
    const casca = mat(0x8a8279, { flatShading: true, side: THREE.DoubleSide });
    if (!feito) {
      por(g, PEDRA, casca, [0, 1, 0], [1.5, 1.35, 1.4]);
      return;
    }
    // aberto: as duas metades viradas para a frente, forradas de cristais
    for (const l of [-1, 1]) {
      const m = new THREE.Group();
      m.position.set(l * 1.45, 1.1, 0);
      m.rotation.set(1.25, 0, l * 0.35);
      por(m, MEIA, casca, [0, 0, 0], [1.45, 1.1, 1.35], [PI, 0, 0]);
      por(m, CIL, cor(0xe9dcff, 0.2), [0, -0.12, 0], [1.3, 0.1, 1.2]);
      for (let i = 0; i < 12; i += 1) {
        const a = i * 2.4;
        const r = Math.sqrt(i / 12) * 1.05;
        por(m, OCTA, cor(i % 3 ? 0x9b5de5 : 0xd0a8ff, 0.6), [Math.cos(a) * r, 0.1, Math.sin(a) * r], [0.19, 0.62 - r * 0.25, 0.19], [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4]);
      }
      g.add(m);
    }
  },
  'pinturas-na-pedra': (g, feito) => {
    const tinta = feito ? cor(0xffe2b8, 0.75) : cor(0x5e3323);
    gruta(g, 0xc26543, cor(feito ? 0x9c4a2c : 0x35190f), feito && cor(0xffb56b, 0.45));
    desenhoDeDragao(g, tinta, -0.2, 1.1, 0.85);
    for (const [x, y] of [[-1, 2.5], [-0.2, 2.75], [0.4, 2.3]]) por(g, OCTA, tinta, [x, y, -0.96], [0.17, 0.17, 0.05]);
    // a marca de uma mão
    por(g, BOLA, tinta, [1.05, 1.9, -0.96], [0.17, 0.2, 0.05]);
    for (let i = -2; i <= 2; i += 1) por(g, CAIXA, tinta, [1.05 + i * 0.09, 2.2 - Math.abs(i) * 0.05, -0.96], [0.06, 0.3, 0.05], [0, 0, -i * 0.22]);
  },
  'ossos-de-pedra': (g) => {
    // um dragão de pedra deitado nas camadas listradas do paredão
    [0xb3573a, 0xe0925f, 0xc96f48, 0xeeb27c].forEach((c, i) => por(g, CAIXA, cor(c), [(i % 2) * 0.2, i * 1.5 - 0.1, -1.5 - i * 0.12], [9.6 - i * 0.5, 1.55, 2.6]));
    const osso = cor(0xfff3dc, 0.12);
    const z = 0;
    for (let i = 0; i < 13; i += 1) {
      const x = -3.9 + i * 0.5;
      const y = 2.1 + Math.sin(i * 0.42) * 0.55;
      por(g, PEDRA, osso, [x, y, z], 0.14 + Math.sin((i / 12) * PI) * 0.14);
      if (i > 3 && i < 10) por(g, CAIXA, osso, [x, y - 0.65, z], [0.11, 1.3 - Math.abs(i - 6.5) * 0.16, 0.16], [0, 0, 0.2]);
    }
    por(g, PEDRA, osso, [2.75, 2.35, z], [0.62, 0.5, 0.3]);
    por(g, CONE, osso, [3.55, 2.2, z], [0.32, 1.2, 0.2], [0, 0, -PI / 2 - 0.1]);
    por(g, BOLA, cor(0x6b3424), [2.85, 2.45, 0.26], [0.15, 0.15, 0.08]);
    for (const x of [2.3, 2.55]) por(g, CONE, osso, [x, 2.95, z], [0.11, 0.7, 0.11], [0, 0, 0.5]);
    // a asa aberta: o braço e os quatro dedos compridos
    por(g, CAIXA, osso, [-0.1, 3.4, z], [0.2, 1.7, 0.18], [0, 0, -0.35]);
    for (const a of [0.2, 0.6, 1, 1.4]) por(g, CAIXA, osso, [0.2 - Math.sin(a) * 1.15, 4.2 + Math.cos(a) * 1.15 - 0.25, z], [0.11, 2.3, 0.14], [0, 0, a]);
    for (const [x, r] of [[-1.4, 0.3], [1.1, -0.2]]) por(g, CAIXA, osso, [x, 0.95, z], [0.16, 1.1, 0.16], [0, 0, r]);
  },
};

export const MODELOS_SEGREDOS = Object.freeze(Object.keys(MODELOS));

/** O objeto do segredo; `feito` é como ele fica depois do poder. */
export function criarSegredo(id, feito = false) {
  const g = new THREE.Group();
  MODELOS[id]?.(g, feito);
  return g;
}
