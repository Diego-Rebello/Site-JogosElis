// cena/segredos.js — objetos 3D dos 24 segredos (sob demanda), poleiros do Santuário, farol aceso e ovo dourado no Ninho (Etapa D1).

import * as THREE from 'three';
import { POLEIROS_SANTUARIO } from '../amigos.js';
import { FASE_ATIVA, faseAtiva } from '../caderno.js';
import { alturaDoTerreno } from '../mundo.js';
import { SEGREDOS_DADOS, posicaoDoSegredo } from '../segredos.js';
import * as P from './pecas.js';

const geos = new Map();
function geo(chave, fazer) {
  if (!geos.has(chave)) geos.set(chave, fazer());
  return geos.get(chave);
}

const G = {
  ico: () => geo('cs-ico', () => new THREE.IcosahedronGeometry(1, 0)),
  dodeca: () => geo('cs-dodeca', () => new THREE.DodecahedronGeometry(1, 0)),
  cil: () => geo('cs-cil', () => new THREE.CylinderGeometry(1, 1, 1, 8)),
  tronco: () => geo('cs-tronco', () => new THREE.CylinderGeometry(0.7, 1, 1, 7)),
  cone: () => geo('cs-cone', () => new THREE.ConeGeometry(1, 1, 8)),
  cone6: () => geo('cs-cone6', () => new THREE.ConeGeometry(1, 1, 6)),
  octa: () => geo('cs-octa', () => new THREE.OctahedronGeometry(1, 0)),
  esfera: () => geo('cs-esfera', () => new THREE.SphereGeometry(1, 11, 8)),
  meiaEsfera: () => geo('cs-meia', () => new THREE.SphereGeometry(1, 11, 7, 0, Math.PI * 2, 0, Math.PI / 2)),
  caixa: () => geo('cs-caixa', () => new THREE.BoxGeometry(1, 1, 1)),
  toro: () => geo('cs-toro', () => new THREE.TorusGeometry(1, 0.26, 6, 14)),
};

const plano = (cor, extra = {}) => P.mat(cor, { flatShading: true, ...extra });

function parte(g, material, { pos = [0, 0, 0], esc = [1, 1, 1], rot = [0, 0, 0] } = {}) {
  const m = new THREE.Mesh(g, material);
  m.position.set(...pos);
  m.scale.set(...esc);
  m.rotation.set(...rot);
  m.castShadow = false;
  m.receiveShadow = true;
  return m;
}

function construirGrupoSegredo(id, ativado = false) {
  const g = new THREE.Group();
  switch (id) {
    case 'ovo-dourado': {
      const raizMat = plano(0x6e472c);
      const ouro = plano(0xffd24d, { emissive: 0xffb324, emissiveIntensity: ativado ? 0.55 : 0.3, metalness: 0.35, roughness: 0.3 });
      for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * Math.PI * 2 + 0.3;
        g.add(parte(G.tronco(), raizMat, {
          pos: [Math.cos(a) * 0.75, 0.28, Math.sin(a) * 0.75],
          esc: [0.22, 1.35, 0.22],
          rot: [Math.sin(a) * 0.85, a, -Math.cos(a) * 0.85],
        }));
      }
      g.add(parte(G.esfera(), ouro, { pos: [0, 0.75, 0], esc: [0.58, 0.82, 0.58] }));
      break;
    }
    case 'trevo-de-quatro-folhas': {
      const folha = plano(0x49b854);
      const brilho = plano(0x7af57a, { emissive: 0x3bd852, emissiveIntensity: ativado ? 0.55 : 0.32 });
      const caule = plano(0x2f8a42);
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        g.add(parte(G.ico(), folha, { pos: [Math.cos(a) * 0.85, 0.14, Math.sin(a) * 0.85], esc: [0.38, 0.14, 0.38] }));
      }
      g.add(parte(G.cil(), caule, { pos: [0, 0.4, 0], esc: [0.06, 0.8, 0.06] }));
      for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        g.add(parte(G.esfera(), brilho, { pos: [Math.cos(a) * 0.36, 0.82, Math.sin(a) * 0.36], esc: [0.32, 0.08, 0.32] }));
      }
      break;
    }
    case 'toca-sob-o-ninho': {
      const pedra = plano(0x6d6862);
      const escuro = plano(0x262220);
      const desenho = plano(0xffb84d, { emissive: 0xff8a1a, emissiveIntensity: ativado ? 1.15 : 0.04 });
      g.add(parte(G.dodeca(), pedra, { pos: [-1.4, 1.1, 0], esc: [0.95, 1.4, 1.3] }));
      g.add(parte(G.dodeca(), pedra, { pos: [1.4, 1.1, 0], esc: [0.95, 1.4, 1.3] }));
      g.add(parte(G.dodeca(), pedra, { pos: [0, 2.3, -0.2], esc: [2.1, 0.9, 1.5] }));
      g.add(parte(G.caixa(), escuro, { pos: [0, 1.1, -0.7], esc: [2.2, 2.1, 0.45] }));
      g.add(parte(G.caixa(), desenho, { pos: [-0.3, 1.2, -0.45], esc: [0.75, 0.14, 0.08], rot: [0, 0, 0.12] }));
      g.add(parte(G.cone(), desenho, { pos: [0.25, 1.55, -0.45], esc: [0.35, 0.55, 0.08], rot: [0, 0, -0.35] }));
      g.add(parte(G.octa(), desenho, { pos: [-0.65, 1.45, -0.45], esc: [0.22, 0.22, 0.08] }));
      break;
    }
    case 'garrafa-com-mensagem': {
      const vidro = P.mat(0x9be7dc, { transparent: true, opacity: 0.65, roughness: 0.15, flatShading: true });
      const rolha = plano(0xb07c4a);
      const papel = plano(0xf5e6be, { emissive: 0xffe49c, emissiveIntensity: 0.2 });
      const areia = plano(0xd9c99b);
      g.add(parte(G.dodeca(), areia, { pos: [0, 0.1, 0], esc: [1.05, 0.28, 0.95] }));
      const garrafa = new THREE.Group();
      garrafa.position.set(0, 0.55, 0);
      garrafa.rotation.set(0.25, 0.35, 1.15);
      garrafa.add(parte(G.cil(), vidro, { esc: [0.34, 0.95, 0.34] }));
      garrafa.add(parte(G.cil(), vidro, { pos: [0, 0.65, 0], esc: [0.15, 0.4, 0.15] }));
      garrafa.add(parte(G.cil(), rolha, { pos: [0, 0.88, 0], esc: [0.13, 0.18, 0.13] }));
      garrafa.add(parte(G.cil(), papel, { pos: [0, -0.05, 0], esc: [0.12, 0.62, 0.12], rot: [0.15, 0, 0.2] }));
      g.add(garrafa);
      break;
    }
    case 'cogumelos-que-brilham': {
      const caule = plano(0xd9e8f5);
      const chapeu = plano(0x3ba6ff, { emissive: 0x35c9ff, emissiveIntensity: ativado ? 1.2 : 0.15 });
      for (const [x, z, h, r] of [
        [0, 0, 1.3, 0.75], [-0.85, 0.45, 0.95, 0.55], [0.8, 0.35, 1.05, 0.6],
        [-0.35, -0.8, 0.85, 0.48], [0.55, -0.7, 0.75, 0.42],
      ]) {
        g.add(parte(G.cil(), caule, { pos: [x, h * 0.45, z], esc: [r * 0.25, h * 0.9, r * 0.25] }));
        g.add(parte(G.meiaEsfera(), chapeu, { pos: [x, h * 0.85, z], esc: [r, r * 0.62, r] }));
      }
      break;
    }
    case 'cogumelo-cantor': {
      const caule = plano(0xfff1da);
      const chapeu = plano(0xff7ec8, { emissive: 0xff62b8, emissiveIntensity: ativado ? 0.95 : 0.2 });
      const anel = plano(0xffe178, { emissive: 0xffcf4d, emissiveIntensity: ativado ? 0.9 : 0.15 });
      g.add(parte(G.cil(), caule, { pos: [0, 0.85, 0], esc: [0.35, 1.7, 0.35] }));
      g.add(parte(G.meiaEsfera(), chapeu, { pos: [0, 1.6, 0], esc: [1.35, 0.8, 1.35] }));
      g.add(parte(G.toro(), anel, { pos: [0, 1.62, 0], esc: [1.28, 1.28, 0.3], rot: [Math.PI / 2, 0, 0] }));
      break;
    }
    case 'ninho-do-dragao-folha': {
      const musgo = plano(0x4b8f44);
      const folha1 = plano(0x63bf56);
      const folha2 = plano(0x88d463);
      g.add(parte(G.cil(), musgo, { pos: [0, 0.18, 0], esc: [1.55, 0.35, 1.55] }));
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        g.add(parte(G.esfera(), i % 2 ? folha1 : folha2, {
          pos: [Math.cos(a) * 1.15, 0.42, Math.sin(a) * 1.15],
          esc: [0.68, 0.14, 0.42],
          rot: [0.35, -a, 0.18],
        }));
      }
      break;
    }
    case 'colmeia-da-arvore-oca': {
      const favo = plano(0xf2b538, { emissive: 0xd98a18, emissiveIntensity: 0.2 });
      const mel = plano(0xffd24d, { emissive: 0xffb324, emissiveIntensity: ativado ? 0.55 : 0.15 });
      const abelha = plano(0x2d2a26);
      g.add(parte(G.esfera(), favo, { pos: [0, 1.5, 0], esc: [0.65, 0.85, 0.65] }));
      g.add(parte(G.esfera(), mel, { pos: [0, 0.9, 0.2], esc: [0.38, 0.25, 0.38] }));
      const nAbelhas = ativado ? 3 : 6;
      for (let i = 0; i < nAbelhas; i += 1) {
        const a = (i / nAbelhas) * Math.PI * 2;
        const yAb = ativado ? 0.65 : 1.3 + (i % 3) * 0.28;
        g.add(parte(G.esfera(), abelha, { pos: [Math.cos(a) * 0.92, yAb, Math.sin(a) * 0.92], esc: [0.1, 0.08, 0.14] }));
      }
      break;
    }
    case 'ponte-de-lava-fria': {
      if (ativado) {
        const rocha = plano(0x3a3438);
        const borda = plano(0x6c656c);
        g.add(parte(G.caixa(), rocha, { pos: [0, 0.38, 0], esc: [4.2, 0.72, 2.2] }));
        g.add(parte(G.caixa(), borda, { pos: [0, 0.78, -0.95], esc: [4.2, 0.25, 0.28] }));
        g.add(parte(G.caixa(), borda, { pos: [0, 0.78, 0.95], esc: [4.2, 0.25, 0.28] }));
      } else {
        const lava = plano(0xff7722, { emissive: 0xff520e, emissiveIntensity: 1.4 });
        const margem = plano(0x4b403e);
        g.add(parte(G.caixa(), lava, { pos: [0, 0.18, 0], esc: [4.2, 0.32, 2.0] }));
        g.add(parte(G.dodeca(), margem, { pos: [-2.1, 0.35, 0], esc: [0.55, 0.45, 1.3] }));
        g.add(parte(G.dodeca(), margem, { pos: [2.1, 0.35, 0], esc: [0.55, 0.45, 1.3] }));
      }
      break;
    }
    case 'gruta-de-obsidiana': {
      const basalto = plano(0x28232d);
      const vidro = plano(0x3b2454, { emissive: 0x9b5de5, emissiveIntensity: ativado ? 0.95 : 0.08, roughness: 0.18 });
      g.add(parte(G.dodeca(), basalto, { pos: [-1.4, 1.15, 0], esc: [0.95, 1.5, 1.3] }));
      g.add(parte(G.dodeca(), basalto, { pos: [1.4, 1.15, 0], esc: [0.95, 1.5, 1.3] }));
      g.add(parte(G.dodeca(), basalto, { pos: [0, 2.35, -0.2], esc: [2.2, 0.95, 1.5] }));
      g.add(parte(G.octa(), vidro, { pos: [-0.55, 1.05, -0.4], esc: [0.45, 0.9, 0.35] }));
      g.add(parte(G.octa(), vidro, { pos: [0.55, 1.25, -0.35], esc: [0.42, 0.95, 0.35] }));
      break;
    }
    case 'fumarola-que-assobia': {
      const rocha = plano(0x564a48);
      const boca = plano(0x2b2220);
      const vapor = P.mat(ativado ? 0x8ef5ff : 0xd8d2d0, {
        transparent: true,
        opacity: 0.78,
        flatShading: true,
        emissive: ativado ? 0xff7ad9 : 0x000000,
        emissiveIntensity: ativado ? 0.65 : 0,
      });
      g.add(parte(G.tronco(), rocha, { pos: [0, 0.65, 0], esc: [1.15, 1.3, 1.15] }));
      g.add(parte(G.cil(), boca, { pos: [0, 1.28, 0], esc: [0.62, 0.12, 0.62] }));
      g.add(parte(G.ico(), vapor, { pos: [0, 1.85, 0], esc: [0.45, 0.45, 0.45] }));
      g.add(parte(G.ico(), vapor, { pos: [0.22, 2.55, -0.1], esc: [0.62, 0.55, 0.62] }));
      break;
    }
    case 'pegadas-de-pedra': {
      const laje = plano(0x7c7470);
      const marca = plano(0x3f3634);
      g.add(parte(G.cil(), laje, { pos: [0, 0.16, 0], esc: [1.9, 0.32, 1.65] }));
      for (const [px, pz] of [[-0.55, 0.45], [0.4, 0], [-0.35, -0.55]]) {
        g.add(parte(G.cil(), marca, { pos: [px, 0.33, pz], esc: [0.28, 0.05, 0.24] }));
        for (const dx of [-0.16, 0, 0.16]) {
          g.add(parte(G.cone(), marca, { pos: [px + dx, 0.34, pz - 0.24], esc: [0.07, 0.16, 0.07], rot: [-Math.PI / 2, 0, 0] }));
        }
      }
      break;
    }
    case 'gruta-azul': {
      const gelo = plano(0x52a8e8, { emissive: 0x2a7fff, emissiveIntensity: ativado ? 0.8 : 0.25, roughness: 0.25 });
      const fundo = plano(0x16396b, { emissive: 0x1b66c9, emissiveIntensity: ativado ? 0.75 : 0.15 });
      g.add(parte(G.dodeca(), gelo, { pos: [-1.5, 1.3, 0], esc: [0.95, 1.6, 1.3] }));
      g.add(parte(G.dodeca(), gelo, { pos: [1.5, 1.3, 0], esc: [0.95, 1.6, 1.3] }));
      g.add(parte(G.dodeca(), gelo, { pos: [0, 2.5, -0.2], esc: [2.2, 0.95, 1.5] }));
      g.add(parte(G.caixa(), fundo, { pos: [0, 1.15, -0.65], esc: [2.2, 2.1, 0.4] }));
      break;
    }
    case 'aurora-austral': {
      const verde = P.mat(0x52ffb8, { emissive: 0x35f2a2, emissiveIntensity: 0.95, transparent: true, opacity: 0.62, side: THREE.DoubleSide });
      const rosa = P.mat(0xff78cb, { emissive: 0xff5eb8, emissiveIntensity: 0.9, transparent: true, opacity: 0.52, side: THREE.DoubleSide });
      for (let i = 0; i < 4; i += 1) {
        g.add(parte(G.caixa(), i % 2 ? rosa : verde, {
          pos: [-1.5 + i * 1.0, 1.4 + (i % 2) * 0.35, Math.sin(i) * 0.35],
          esc: [1.05, 2.1, 0.08],
          rot: [0.1, (i - 1.5) * 0.28, 0],
        }));
      }
      break;
    }
    case 'boneco-de-neve-antigo': {
      const neve = plano(0xf5f9ff);
      const pedra = plano(0x7f8c9c);
      const carvao = plano(0x2a2d36);
      const galho = plano(0x6b472d);
      g.add(parte(G.esfera(), neve, { pos: [0, 0.65, 0], esc: [0.75, 0.7, 0.75] }));
      g.add(parte(G.esfera(), neve, { pos: [0, 1.55, 0], esc: [0.55, 0.52, 0.55] }));
      g.add(parte(G.esfera(), neve, { pos: [0, 2.25, 0], esc: [0.4, 0.38, 0.4] }));
      g.add(parte(G.cil(), pedra, { pos: [0, 2.66, 0], esc: [0.56, 0.14, 0.56] }));
      g.add(parte(G.cil(), pedra, { pos: [0, 2.9, 0], esc: [0.36, 0.36, 0.36] }));
      for (const sx of [-0.14, 0.14]) {
        g.add(parte(G.esfera(), carvao, { pos: [sx, 2.3, 0.36], esc: [0.06, 0.06, 0.06] }));
      }
      for (const l of [-1, 1]) {
        g.add(parte(G.cil(), galho, { pos: [l * 0.72, 1.65, 0], esc: [0.05, 0.85, 0.05], rot: [0, 0, l * 0.9] }));
      }
      break;
    }
    case 'cristal-de-gelo-gigante': {
      const gelo = plano(0xaee6ff, { emissive: 0x5cc5ff, emissiveIntensity: ativado ? 0.85 : 0.35, roughness: 0.18 });
      const floco = plano(0xffffff, { emissive: 0xbff0ff, emissiveIntensity: 1.0 });
      g.add(parte(G.cone6(), gelo, { pos: [0, 1.3, 0], esc: [0.75, 2.6, 0.75] }));
      g.add(parte(G.cone6(), gelo, { pos: [-0.6, 0.8, 0.2], esc: [0.42, 1.6, 0.42], rot: [0.2, 0, 0.35] }));
      if (ativado) {
        for (let i = 0; i < 3; i += 1) {
          g.add(parte(G.caixa(), floco, { pos: [0, 2.8, 0], esc: [1.35, 0.1, 0.1], rot: [0, 0, (i / 3) * Math.PI] }));
        }
      }
      break;
    }
    case 'navio-afundado': {
      const madeira = plano(0x7a5033);
      const escura = plano(0x4d311e);
      const ouro = plano(0xffcf4d);
      const coral = plano(P.COR.coral1, { emissive: P.COR.coral1, emissiveIntensity: 0.35 });
      const casco = new THREE.Group();
      casco.rotation.z = 0.22;
      casco.add(parte(G.caixa(), madeira, { pos: [0, 0.7, 0], esc: [1.5, 0.9, 3.4] }));
      casco.add(parte(G.cone(), madeira, { pos: [0, 0.7, 2.1], esc: [0.9, 1.3, 0.9], rot: [Math.PI / 2, 0, 0] }));
      casco.add(parte(G.cil(), escura, { pos: [0, 2.1, -0.2], esc: [0.14, 2.6, 0.14] }));
      casco.add(parte(G.caixa(), escura, { pos: [0, 2.5, -0.2], esc: [1.7, 0.12, 0.12] }));
      casco.add(parte(G.caixa(), ouro, { pos: [0.25, 1.25, -0.8], esc: [0.55, 0.4, 0.4] }));
      g.add(casco);
      g.add(parte(G.ico(), coral, { pos: [-0.95, 0.35, 1.1], esc: [0.45, 0.55, 0.45] }));
      break;
    }
    case 'perola-gigante': {
      const concha = plano(0xf7c6d4, { side: THREE.DoubleSide });
      const perola = plano(0xfff8e6, { emissive: 0xffe4a8, emissiveIntensity: ativado ? 1.05 : 0.4, roughness: 0.12 });
      g.add(parte(G.meiaEsfera(), concha, { pos: [0, 0.35, 0], esc: [1.25, 0.55, 1.1], rot: [Math.PI, 0, 0] }));
      g.add(parte(G.meiaEsfera(), concha, { pos: [0, 0.45, -0.85], esc: [1.25, 0.55, 1.1], rot: [ativado ? -1.15 : -0.18, 0, 0] }));
      g.add(parte(G.esfera(), perola, { pos: [0, 0.62, 0], esc: [0.48, 0.48, 0.48] }));
      break;
    }
    case 'pedra-pomes': {
      const pedra = plano(0xbcb6ad);
      const furo = plano(0x6e6860);
      g.add(parte(G.dodeca(), pedra, { pos: [0, 0.45, 0], esc: [0.95, 0.65, 0.85], rot: [0.2, 0.5, 0.1] }));
      for (const [fx, fy, fz] of [[0.4, 0.65, 0.4], [-0.45, 0.5, 0.35], [0.1, 0.72, -0.4]]) {
        g.add(parte(G.esfera(), furo, { pos: [fx, fy, fz], esc: [0.16, 0.16, 0.16] }));
      }
      break;
    }
    case 'farol-de-conchas': {
      const pedra = plano(0xf5ecd8);
      const faixa = plano(0x4f7fd9);
      const concha = plano(0xff9eb5);
      const lanterna = plano(0xfff1a8, { emissive: 0xffd24d, emissiveIntensity: ativado ? 1.5 : 0.1 });
      g.add(parte(G.cil(), pedra, { pos: [0, 0.4, 0], esc: [1.1, 0.8, 1.1] }));
      g.add(parte(G.tronco(), pedra, { pos: [0, 1.6, 0], esc: [0.85, 1.8, 0.85] }));
      g.add(parte(G.cil(), faixa, { pos: [0, 1.6, 0], esc: [0.76, 0.45, 0.76] }));
      g.add(parte(G.cil(), lanterna, { pos: [0, 2.75, 0], esc: [0.5, 0.55, 0.5] }));
      g.add(parte(G.cone(), concha, { pos: [0, 3.35, 0], esc: [0.75, 0.7, 0.75] }));
      break;
    }
    case 'geodo': {
      const casca = plano(0x8a8279);
      const cristal = plano(0xb784ff, { emissive: 0x9955ff, emissiveIntensity: ativado ? 0.95 : 0.15 });
      if (ativado) {
        g.add(parte(G.dodeca(), casca, { pos: [-0.65, 0.65, 0], esc: [0.65, 0.8, 0.75], rot: [0, 0, 0.45] }));
        g.add(parte(G.dodeca(), casca, { pos: [0.65, 0.65, 0], esc: [0.65, 0.8, 0.75], rot: [0, 0, -0.45] }));
        for (const [cx, cy, cz, r] of [[-0.2, 0.75, 0.1, 0.25], [0.22, 0.8, -0.1, 0.24], [0, 0.95, 0, 0.28]]) {
          g.add(parte(G.octa(), cristal, { pos: [cx, cy, cz], esc: [r, r * 1.4, r] }));
        }
      } else {
        g.add(parte(G.dodeca(), casca, { pos: [0, 0.7, 0], esc: [0.88, 0.82, 0.88] }));
      }
      break;
    }
    case 'pinturas-na-pedra': {
      const parede = plano(0xc26543);
      const sombra = plano(0x472318);
      const tinta = plano(0xffebd2, { emissive: 0xffc680, emissiveIntensity: ativado ? 0.95 : 0.05 });
      g.add(parte(G.dodeca(), parede, { pos: [-1.3, 1.1, 0], esc: [0.85, 1.4, 1.2] }));
      g.add(parte(G.dodeca(), parede, { pos: [1.3, 1.1, 0], esc: [0.85, 1.4, 1.2] }));
      g.add(parte(G.dodeca(), parede, { pos: [0, 2.2, -0.2], esc: [1.9, 0.8, 1.3] }));
      g.add(parte(G.caixa(), sombra, { pos: [0, 1.1, -0.55], esc: [2.0, 2.0, 0.35] }));
      g.add(parte(G.octa(), tinta, { pos: [-0.45, 1.45, -0.35], esc: [0.18, 0.18, 0.06] }));
      g.add(parte(G.caixa(), tinta, { pos: [0.15, 1.15, -0.35], esc: [0.65, 0.12, 0.06], rot: [0, 0, -0.18] }));
      g.add(parte(G.esfera(), tinta, { pos: [0.55, 1.45, -0.35], esc: [0.16, 0.2, 0.06] }));
      break;
    }
    case 'ossos-de-pedra': {
      const rocha = plano(0xd27a4e);
      const osso = plano(0xf4ead5);
      g.add(parte(G.caixa(), rocha, { pos: [0, 1.1, -0.35], esc: [2.8, 2.2, 0.8] }));
      g.add(parte(G.caixa(), osso, { pos: [0, 1.0, 0.08], esc: [2.1, 0.2, 0.16], rot: [0, 0, 0.1] }));
      for (let i = -2; i <= 2; i += 1) {
        g.add(parte(G.caixa(), osso, { pos: [i * 0.36, 1.05 + i * 0.04, 0.1], esc: [0.12, 0.85, 0.14], rot: [0, 0, 0.15] }));
      }
      g.add(parte(G.cone(), osso, { pos: [1.25, 1.25, 0.12], esc: [0.28, 0.65, 0.22], rot: [0, 0, -1.35] }));
      break;
    }
    default:
      break;
  }
  return g;
}

/** Cria a miniatura do segredo (ativada) para a foto 512x320 no estúdio do Caderno. */
export function criarModeloSegredoEstudio(id) {
  return P.juntarComCores(construirGrupoSegredo(id, true), { sombra: false });
}

/**
 * Gerencia os objetos 3D dos 24 segredos (criados sob demanda a <= 150 m e ocultados além de 130 m),
 * o facho do farol, o ovo dourado no Ninho e os 7 poleiros do Santuário.
 */
export function criarSegredosCena(cena) {
  const criados = new Map();

  // Farol de conchas: facho e brilho sobre a torre existente da ilhota (405, y, 255)
  const yIlhota = Math.max(0, alturaDoTerreno(405, 255));
  const farolLuz = new THREE.Group();
  farolLuz.position.set(405, yIlhota + 4.4, 255);
  farolLuz.visible = false;
  farolLuz.add(parte(G.cil(), plano(0xfff1a8, { emissive: 0xffd24d, emissiveIntensity: 1.7 }), {
    esc: [0.82, 0.9, 0.82],
  }));
  const coneFacho = new THREE.Mesh(
    new THREE.ConeGeometry(3.2, 18, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffe885,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  coneFacho.rotation.z = Math.PI / 2;
  coneFacho.position.x = 9.2;
  farolLuz.add(coneFacho);
  cena.add(farolLuz);

  // Ovo dourado decorando o Ninho quando descoberto (Apêndice B.6)
  const yNinho = Math.max(0, alturaDoTerreno(-18, 262));
  const ovoNoNinho = P.juntarComCores(
    (() => {
      const g = new THREE.Group();
      const ouro = plano(0xffd24d, { emissive: 0xffb324, emissiveIntensity: 0.5, metalness: 0.35, roughness: 0.3 });
      g.add(parte(G.esfera(), ouro, { pos: [0, 0.45, 0], esc: [0.38, 0.54, 0.38] }));
      return g;
    })(),
    { sombra: false },
  );
  ovoNoNinho.position.set(-15.5, yNinho + 0.1, 263.8);
  ovoNoNinho.visible = false;
  cena.add(ovoNoNinho);

  // 7 poleiros do Santuário em volta do Ninho em 1 único Group juntado (0 ou 1 draw call perto do Ninho)
  const grupoPoleiros = new THREE.Group();
  const pedraPol = plano(0xa39c92);
  const topoPol = plano(0xc7bfae);
  for (const pt of Object.values(POLEIROS_SANTUARIO)) {
    const yp = Math.max(0, alturaDoTerreno(pt.x, pt.z));
    grupoPoleiros.add(parte(G.tronco(), pedraPol, { pos: [pt.x, yp + 0.15, pt.z], esc: [1.45, 0.6, 1.45] }));
    grupoPoleiros.add(parte(G.cil(), topoPol, { pos: [pt.x, yp + 0.42, pt.z], esc: [1.15, 0.14, 1.15] }));
  }
  const poleirosMalha = P.juntarComCores(grupoPoleiros, { sombra: false });
  poleirosMalha.visible = false;
  cena.add(poleirosMalha);

  function garantirObj(s, ativado) {
    const atual = criados.get(s.id);
    if (atual && atual.ativado === ativado) return atual.obj;
    if (atual?.obj) cena.remove(atual.obj);

    const obj = P.juntarComCores(construirGrupoSegredo(s.id, ativado), { sombra: false });
    const pos = posicaoDoSegredo(s);
    obj.position.set(pos.x, pos.y - 0.08, pos.z);
    if (s.id === 'aurora-austral') obj.scale.setScalar(6.5);
    cena.add(obj);
    criados.set(s.id, { obj, ativado });
    return obj;
  }

  function atualizar(t, estado, posCam, { faseAtual = FASE_ATIVA } = {}) {
    if (!faseAtiva('D', faseAtual) || estado?.etapa !== 'jogando') {
      farolLuz.visible = false;
      ovoNoNinho.visible = false;
      poleirosMalha.visible = false;
      for (const { obj } of criados.values()) obj.visible = false;
      return;
    }

    const feitos = new Set(estado.segredos ?? []);
    const hora = estado.relogio?.hora ?? 9;
    const ehNoiteAgora = hora >= 19 || hora < 5;

    // Farol aceso permanente na Lagoa
    const farolAceso = feitos.has('farol-de-conchas');
    const distFarol = posCam ? Math.hypot(posCam.x - 405, posCam.z - 255) : 0;
    farolLuz.visible = farolAceso && distFarol <= 350;
    if (farolLuz.visible) farolLuz.rotation.y = t * 0.9;

    // Ovo dourado no Ninho
    const distNinho = posCam ? Math.hypot(posCam.x + 18, posCam.z - 262) : 0;
    ovoNoNinho.visible = feitos.has('ovo-dourado') && distNinho <= 130;

    // Poleiros visíveis quando há ao menos 1 amigo conquistado perto do Ninho
    const temAmigo = Object.values(estado.amigos ?? {}).some(a => a?.etapa === 'amigo');
    poleirosMalha.visible = temAmigo && distNinho <= 150;

    for (const s of SEGREDOS_DADOS) {
      if (s.id === 'eco-que-responde' || s.id === 'farol-de-conchas') continue;
      if (s.id === 'aurora-austral' && !ehNoiteAgora) {
        const reg = criados.get(s.id);
        if (reg) reg.obj.visible = false;
        continue;
      }

      const pos = posicaoDoSegredo(s);
      const dist = posCam ? Math.hypot(posCam.x - pos.x, posCam.z - pos.z) : 0;
      const alcance = s.id === 'aurora-austral' ? 280 : 130;
      const reg = criados.get(s.id);

      if (dist > alcance) {
        if (reg) reg.obj.visible = false;
        continue;
      }

      const ativado = feitos.has(s.id);
      const obj = garantirObj(s, ativado);
      obj.visible = true;
      if (s.id === 'pedra-pomes') {
        obj.position.y = 0.05 + Math.sin(t * 2.2) * 0.1;
      } else if (s.id === 'aurora-austral') {
        obj.rotation.y = Math.sin(t * 0.35) * 0.18;
      }
    }
  }

  return { atualizar };
}
