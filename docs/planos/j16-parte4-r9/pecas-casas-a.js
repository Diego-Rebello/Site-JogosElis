// pecas-casas-a.js — as peças da Fase A (só primitivas, como cena/pecas.js). Base em y = 0, porta para +z.
// O jogo copia este arquivo para Games/ilhas-dos-dragoes/cena/pecas-casas-a.js trocando só os imports.

import * as THREE from 'three';
import { criarSorteio } from '../../../Games/ilhas-dos-dragoes/mundo.js';
import { fogo, juntar, juntarComCores, mat } from '../../../Games/ilhas-dos-dragoes/cena/pecas.js';
import { CORES_DE_BLOCO } from './casa-gelo.js';
import { ORDEM_DOS_DESENHOS, atlasDosDesenhos } from './desenhos.js';

export const COR_CASAS = Object.freeze({
  basalto: 0x5d4f4b, basaltoClaro: 0x7d6b64, basaltoPiso: 0x94827a, tijolo: 0xa8543a, tijoloClaro: 0xc46a47,
  pomes: [0xf0e6d2, 0xe2d5bd, 0xf7efdf, 0xd8c9ae], furo: 0xa8977c,
  neve: [0xf2faff, 0xcfe9fb, 0xb3dbf6, 0xe0f2fd], junta: 0x7fbbe2,
  cobre: 0xd9793f, cobreVelho: 0x5aa693, obsidiana: 0x3a3048, obsidianaBrilho: 0xa597c4,
  madeira: 0x8a5a3b, madeiraClara: 0xb98a5a, ferro: 0x3a3a48, palha: 0xe0b85c, laje: 0xc3d4df, lajeLinha: 0x7fa6bd,
});
const C = COR_CASAS;
const geos = {
  caixa: new THREE.BoxGeometry(1, 1, 1),
  cil: new THREE.CylinderGeometry(1, 1, 1, 14),
  cil6: new THREE.CylinderGeometry(1, 1, 1, 6),
  bola: new THREE.SphereGeometry(1, 14, 10),
  bolinha: new THREE.SphereGeometry(1, 7, 5),
  octa: new THREE.OctahedronGeometry(1, 0),
};
function malha(g, material, { pos = [0, 0, 0], esc = [1, 1, 1], rot = [0, 0, 0], sombra = true } = {}) {
  const m = new THREE.Mesh(g, material);
  m.position.set(...pos); m.scale.set(...esc); m.rotation.set(...rot);
  m.castShadow = sombra; m.receiveShadow = true;
  return m;
}
const faceta = (cor, extra = {}) => mat(cor, { flatShading: true, ...extra });

/**
 * Casca redonda feita de blocos (o iglu e a casa de pedra-pomes). `falta(anel, i, n)` tira blocos: é a casa
 * ainda aberta. O vão da porta fica em +z, com `porta` de meia-largura.
 */
export function cupulaDeBlocos({ raio = 3, aneis = 6, cores = C.neve, espessura = 0.5, largura = 1.05, porta = 1.05, portaAlta = 1.9, torto = 0, semente = 7, falta = () => false } = {}) {
  const g = new THREE.Group();
  const sorte = criarSorteio(semente);
  const passo = (Math.PI / 2) / (aneis + 0.35);
  const alto = raio * passo * 1.04;
  for (let k = 0; k < aneis; k += 1) {
    const fi = (k + 0.5) * passo;
    const r = raio * Math.cos(fi);
    const y = raio * Math.sin(fi);
    const n = Math.max(5, Math.round((2 * Math.PI * r) / largura));
    for (let i = 0; i < n; i += 1) {
      const a = ((i + (k % 2) * 0.5) / n) * Math.PI * 2;
      const cor = cores[Math.floor(sorte() * cores.length)];
      const t1 = sorte() - 0.5;
      const t2 = sorte() - 0.5;
      const x = Math.sin(a) * r;
      const z = Math.cos(a) * r;
      if (z > 0 && Math.abs(x) < porta && y < portaAlta) continue;
      if (falta(k, i, n, a)) continue;
      const b = malha(geos.caixa, faceta(cor), { esc: [((2 * Math.PI * r) / n) * 1.0 + 0.02, alto, espessura] });
      b.position.set(x, y, z);
      b.rotation.set(-fi + t1 * torto, a + t2 * torto, t2 * torto * 0.6, 'YXZ');
      g.add(b);
    }
  }
  if (!falta(aneis, 0, 1, 0)) g.add(malha(geos.cil, faceta(cores[0]), { pos: [0, raio * 0.985, 0], esc: [raio * 0.24, espessura * 0.8, raio * 0.24] }));
  return g;
}
/** Arco da porta: `n` blocos em volta do vão, um pouco para fora da casca. */
function arcoDaPorta({ meia = 1.15, pe = 0.75, z = 2.8, cores, n = 9, grosso = 0.42, fundo = 0.8 }) {
  const g = new THREE.Group();
  for (const l of [1, -1]) g.add(malha(geos.caixa, faceta(cores[0]), { pos: [l * (meia + grosso / 2), pe / 2, z], esc: [grosso, pe, fundo] }));
  for (let i = 0; i < n; i += 1) {
    const a = ((i + 0.5) / n) * Math.PI;
    const r = meia + grosso / 2;
    g.add(malha(geos.caixa, faceta(cores[i % cores.length]), {
      pos: [Math.cos(a) * r, pe + Math.sin(a) * r, z], esc: [((Math.PI * (meia + grosso)) / n) * 0.98, grosso, fundo], rot: [0, 0, a + Math.PI / 2],
    }));
  }
  return g;
}

/** Base redonda que cobre o desnível: `fundo` metros para dentro do chão. */
export function baseDaCasa({ raio = 5, fundo = 3, cor = C.basalto, corPiso = C.basaltoPiso, degraus = true, corClara = C.basaltoClaro } = {}) {
  const g = new THREE.Group();
  g.add(malha(new THREE.CylinderGeometry(raio, raio * 1.16, fundo, 18), faceta(cor), { pos: [0, -fundo / 2 - 0.06, 0] }));
  g.add(malha(new THREE.CylinderGeometry(raio * 0.97, raio * 0.97, 0.12, 18), faceta(corPiso), { pos: [0, -0.06, 0] }));
  const n = 18;
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    if (degraus && Math.cos(a) > 0.82) continue; // a frente fica livre, para ela entrar andando
    g.add(malha(geos.caixa, faceta(i % 3 ? cor : corClara), { pos: [Math.sin(a) * raio * 0.97, 0.12, Math.cos(a) * raio * 0.97], esc: [raio * 0.3, 0.34 + (i % 4) * 0.05, 0.5], rot: [0, a, 0] }));
  }
  if (degraus) {
    for (let k = 0; k < 3; k += 1) g.add(malha(geos.caixa, faceta(corPiso), { pos: [0, -0.3 - k * 0.42, raio + 0.25 + k * 0.62], esc: [3.4 - k * 0.2, 0.46, 0.9] }));
  }
  return g;
}

/** Um ninho baixo de palha, para o dono da casa dormir. */
function caminha(raio = 1.3, cor = C.palha) {
  const g = new THREE.Group();
  const m = faceta(cor);
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2;
    g.add(malha(geos.cil6, m, { pos: [Math.sin(a) * raio, 0.18 + (i % 2) * 0.1, Math.cos(a) * raio], esc: [0.15, 0.75, 0.15], rot: [Math.PI / 2, 0, -a + Math.PI / 2 + 0.25, 'YXZ'].slice(0, 3) }));
  }
  g.add(malha(geos.cil, m, { pos: [0, 0.08, 0], esc: [raio, 0.16, raio] }));
  return g;
}

/**
 * A casa do brasa. `parede` de 0 (só as costelas de basalto: torra de dia, gela de noite) a 1 (fechada de
 * pedra-pomes). Peça solta: quem junta tudo é `casaInteira`.
 */
export function casaDoBrasa({ parede = 1 } = {}) {
  const g = new THREE.Group();
  g.name = 'casa-do-brasa';
  const R = 3.5;
  const costela = faceta(C.tijolo);
  // costelas: 7 arcos de pedra vermelha do vulcão (o basalto sumia na encosta) que aparecem por fora da parede
  for (let i = 0; i < 7; i += 1) {
    const a = ((i + 1) / 8) * Math.PI * 2;
    for (let k = 0; k < 5; k += 1) {
      const fi = ((k + 0.5) / 5) * (Math.PI / 2) * 0.94;
      const r = (R + 0.16) * Math.cos(fi);
      const b = malha(geos.caixa, k % 2 ? faceta(C.tijoloClaro) : costela, { esc: [0.46 - k * 0.03, 1.14, 0.55] });
      b.position.set(Math.sin(a) * r, (R + 0.16) * Math.sin(fi), Math.cos(a) * r);
      b.rotation.set(-fi, a, 0, 'YXZ');
      g.add(b);
    }
  }
  g.add(malha(new THREE.CylinderGeometry(0.7, 1.05, 0.9, 7), costela, { pos: [0, R + 0.32, 0] }));
  g.add(arcoDaPorta({ meia: 1.4, pe: 1.15, z: R - 0.3, cores: [C.tijolo, C.tijoloClaro], n: 9 }));
  if (parede > 0) {
    const aneis = 6;
    g.add(cupulaDeBlocos({ raio: R - 0.08, aneis, cores: C.pomes, espessura: 0.55, largura: 1, porta: 1.4, portaAlta: 2.5, torto: 0.1, semente: 41, falta: k => k / aneis >= parede }));
    if (parede >= 1) {
      const sorte = criarSorteio(97);
      for (let i = 0; i < 70; i += 1) { // os furinhos da pedra-pomes
        const a = 0.55 + sorte() * (Math.PI * 2 - 1.1);
        const fi = 0.08 + sorte() * 1.15;
        const r = R + 0.17;
        const e = 0.05 + sorte() * 0.07;
        g.add(malha(geos.bolinha, faceta(C.furo), { pos: [Math.sin(a) * r * Math.cos(fi), r * Math.sin(fi), Math.cos(a) * r * Math.cos(fi)], esc: [e, e, e], sombra: false }));
      }
    }
  }
  const cama = caminha(1.6);
  cama.position.set(0, 0, -0.6);
  g.add(cama);
  for (const [x, z, h] of [[-4.7, -0.7, 0.9], [-4.4, -1.9, 0.6], [-4.5, 1.6, 0.75]]) { // brasas de enfeite, sem luz de verdade
    g.add(malha(geos.octa, faceta(0xff7a2a, { emissive: 0xff5a1a, emissiveIntensity: 0.75 }), { pos: [x, h * 0.6, z], esc: [0.32, h, 0.32], rot: [0.1, x, 0.12] }));
  }
  return g;
}

/** A casa do gelo: um iglu com túnel. `fechado` falso deixa o rombo por onde o vento entra. */
export function casaDoGelo({ fechado = true } = {}) {
  const g = new THREE.Group();
  g.name = 'casa-do-gelo';
  const R = 3.5;
  g.add(malha(geos.bola, faceta(C.junta), { pos: [0, 0, 0], esc: [R - 0.32, fechado ? R - 0.32 : 0.05, R - 0.32], sombra: false }));
  if (fechado) g.children[0].material = mat(C.junta, { side: THREE.BackSide });
  g.add(cupulaDeBlocos({
    raio: R, aneis: 6, cores: C.neve, espessura: 0.5, largura: 1.2, porta: 1.35, portaAlta: 2.4, semente: 23,
    falta: (k, i, n, a) => !fechado && (k >= 4 || (k >= 1 && a > 0.75 && a < 2.5 - k * 0.1) || (k === 3 && a > 0.5 && a < 3.6)),
  }));
  for (const [z, m] of [[R - 0.1, 1.42], [R + 0.72, 1.34]]) g.add(arcoDaPorta({ meia: m, pe: 1, z, cores: C.neve, n: 8, grosso: 0.44, fundo: 0.84 }));
  if (!fechado) { // blocos no chão, esperando
    for (const [x, z, r] of [[4.5, 0.2, 0.3], [4.3, -1.5, 1.1], [3.9, 1.5, 0.7]]) g.add(malha(geos.caixa, faceta(C.neve[1]), { pos: [x, 0.4, z], esc: [1, 0.8, 0.7], rot: [0, r, 0.08] }));
  }
  const cama = caminha(1.6, 0xe0b85c);
  cama.position.set(0, 0, -0.6);
  g.add(cama);
  return g;
}

// ------------------------------------------------------------------------------------- lanterna
let texturaDoHalo = null;
function halo() {
  if (texturaDoHalo) return texturaDoHalo;
  const t = document.createElement('canvas');
  t.width = 128; t.height = 128;
  const c = t.getContext('2d');
  const d = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  d.addColorStop(0, 'rgba(255,255,255,1)');
  d.addColorStop(0.18, 'rgba(255,255,255,0.55)');
  d.addColorStop(0.5, 'rgba(255,255,255,0.14)');
  d.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = d;
  c.fillRect(0, 0, 128, 128);
  texturaDoHalo = new THREE.CanvasTexture(t);
  return texturaDoHalo;
}
/** O poste e o ferro da lanterna: parados, entram na malha da casa. */
function posteDaLanterna() {
  const p = new THREE.Group();
  p.add(malha(geos.cil6, faceta(C.basaltoClaro), { pos: [0, 0.18, 0], esc: [0.5, 0.36, 0.5] }));
  p.add(malha(geos.cil6, mat(C.madeira), { pos: [0, 1.75, 0], esc: [0.13, 3.2, 0.13] }));
  p.add(malha(geos.cil6, mat(C.madeira), { pos: [0.42, 3.2, 0], esc: [0.09, 1.05, 0.09], rot: [0, 0, Math.PI / 2] }));
  p.add(malha(geos.cil6, mat(C.ferro), { pos: [0.85, 3.06, 0], esc: [0.04, 0.3, 0.04] }));
  p.add(malha(new THREE.ConeGeometry(0.46, 0.34, 6), faceta(C.ferro), { pos: [0.85, 2.82, 0] }));
  p.add(malha(geos.cil6, faceta(C.ferro), { pos: [0.85, 1.94, 0], esc: [0.38, 0.12, 0.38] }));
  for (let i = 0; i < 3; i += 1) p.add(malha(geos.cil6, mat(C.ferro), { pos: [0.85 + Math.sin(i * 2.094) * 0.33, 2.32, Math.cos(i * 2.094) * 0.33], esc: [0.035, 0.72, 0.035] }));
  return p;
}
/**
 * Base, casa e poste numa malha só: 1 chamada (e 1 de sombra). É assim que ela entra na cena, de perto e de longe.
 * `lugar` é `{ cupula, lanterna }` de PECAS, em metros locais.
 */
export function casaInteira({ casa, lugar, base }) {
  const g = new THREE.Group();
  const poste = posteDaLanterna();
  casa.position.set(lugar.cupula.x, 0, lugar.cupula.z);
  poste.position.set(lugar.lanterna.x, 0, lugar.lanterna.z);
  poste.rotation.y = Math.PI;
  g.add(baseDaCasa(base), casa, poste);
  const saida = juntarComCores(g);
  saida.name = casa.name;
  return saida;
}
/**
 * A luz da lanterna, a mesma nas 7: só a cor muda. Nenhuma luz de verdade: vidro que brilha, um halo e uma
 * mancha clara no chão. A mais de 120 m sobra só o halo (1 chamada). `userData.atualizar({ acesa, noite, camera })`, com `camera` = posição dela. De longe, o
 * halo cresce e vem na direção da câmera: sem isso, a encosta atrás da casa cortava metade dele.
 */
export function lanternaDaCasa(cor = 0xffb45a) {
  const g = new THREE.Group();
  g.name = 'lanterna-da-casa';
  const vidro = new THREE.MeshStandardMaterial({ color: 0xdfe6ea, emissive: cor, emissiveIntensity: 0, roughness: 0.4, flatShading: true });
  const v = malha(geos.cil6, vidro, { pos: [0.85, 2.32, 0], esc: [0.28, 0.66, 0.28], sombra: false });
  const brilho = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(), color: cor, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  brilho.position.set(0.85, 2.32, 0);
  const mancha = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: halo(), color: cor, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  mancha.position.set(0.6, 0.1, 0);
  g.add(v, brilho, mancha);
  g.userData.atualizar = ({ acesa = false, noite = false, camera = null } = {}) => {
    const lampada = new THREE.Vector3(0.85, 2.32, 0);
    const ate = camera ? g.worldToLocal(camera.clone()).sub(lampada) : new THREE.Vector3();
    const distancia = ate.length();
    vidro.color.set(acesa ? cor : 0xdfe6ea);
    vidro.emissiveIntensity = acesa ? (noite ? 1.5 : 0.55) : 0;
    v.visible = distancia < 120;
    brilho.visible = acesa;
    brilho.material.opacity = noite ? 0.95 : 0.5;
    const e = Math.max(noite ? 4.6 : 2, Math.min(noite ? 70 : 9, distancia * (noite ? 0.17 : 0.03)));
    brilho.scale.set(e, e, 1);
    brilho.position.copy(lampada);
    if (distancia > 60) brilho.position.addScaledVector(ate, (e * 0.5) / distancia);
    mancha.visible = acesa && noite && distancia < 90;
    mancha.material.opacity = 0.5;
    mancha.scale.set(9, 1, 9);
  };
  g.userData.atualizar();
  return g;
}

// ------------------------------------------------------------------------------------- as três placas
const MATERIAL_DA_PLACA = {
  cobre: () => new THREE.MeshStandardMaterial({ color: C.cobre, roughness: 0.32, metalness: 0.35 }),
  obsidiana: () => new THREE.MeshStandardMaterial({ color: C.obsidiana, roughness: 0.12, metalness: 0.1, flatShading: true }),
  pomes: () => faceta(C.pomes[0]),
};
function placa(id) {
  const g = new THREE.Group();
  const m = MATERIAL_DA_PLACA[id]();
  if (id === 'cobre') {
    g.add(malha(geos.caixa, m, { esc: [1.5, 0.12, 1.3] }));
    for (const [x, z] of [[-0.64, -0.54], [0.64, -0.54], [-0.64, 0.54], [0.64, 0.54]]) g.add(malha(geos.cil6, mat(0x9a4d26), { pos: [x, 0.08, z], esc: [0.07, 0.05, 0.07] }));
    g.add(malha(geos.caixa, mat(C.cobreVelho), { pos: [-0.5, 0.004, 0], esc: [0.52, 0.121, 1.31] })); // a beira verde do cobre que ficou no mar
  } else if (id === 'obsidiana') {
    g.add(malha(new THREE.CylinderGeometry(0.78, 0.84, 0.16, 7), m, { esc: [1, 1, 0.88] }));
    for (const [x, z, r, l] of [[-0.3, 0.25, 0.5, 0.7], [0.34, -0.2, 0.4, 0.5]]) g.add(malha(geos.caixa, mat(C.obsidianaBrilho, { roughness: 0.2 }), { pos: [x, 0.078, z], esc: [l, 0.012, 0.07], rot: [0, r, 0], sombra: false }));
  } else {
    g.add(malha(new THREE.CylinderGeometry(0.8, 0.86, 0.26, 9), m, { esc: [1, 1, 0.86] }));
    const s = criarSorteio(5);
    for (let i = 0; i < 34; i += 1) {
      const a = s() * 6.28; const r = Math.sqrt(s()) * 0.72; const e = 0.03 + s() * 0.05;
      g.add(malha(geos.bolinha, faceta(C.furo), { pos: [Math.cos(a) * r, 0.125, Math.sin(a) * r * 0.86], esc: [e, 0.02, e], sombra: false }));
    }
  }
  return juntar(g);
}
/** Cubo de gelo com a poça: `resta` vai de 1 (inteiro) a 0 (só água). */
export function cuboDeGelo(resta = 1) {
  const g = new THREE.Group();
  g.name = 'cubo-de-gelo';
  const gelo = new THREE.MeshStandardMaterial({ color: 0xbfe6ff, emissive: 0x6fb8e8, emissiveIntensity: 0.22, roughness: 0.12, transparent: true, opacity: 0.86 });
  const cubo = malha(geos.caixa, gelo);
  const quinas = new THREE.LineSegments(new THREE.EdgesGeometry(geos.caixa), new THREE.LineBasicMaterial({ color: 0xffffff }));
  const poca = malha(geos.cil, new THREE.MeshStandardMaterial({ color: 0x6fc3ee, roughness: 0.08, transparent: true, opacity: 0.72 }), { sombra: false });
  g.add(poca, cubo, quinas);
  g.userData.atualizar = (r) => {
    const l = 0.2 + 0.36 * Math.cbrt(Math.max(0, r));
    const h = 0.56 * r;
    cubo.visible = r > 0.02; quinas.visible = cubo.visible;
    for (const o of [cubo, quinas]) { o.scale.set(l, h, l); o.position.y = h / 2 + 0.01; }
    poca.visible = r < 0.98;
    poca.scale.set(0.26 + 0.3 * (1 - r), 0.016, 0.24 + 0.24 * (1 - r));
    poca.position.y = 0.01;
  };
  g.userData.atualizar(resta);
  return g;
}
/** Termômetro de placa: sempre com a mesma coluna vermelha nas três. */
function termometrinho() {
  const g = new THREE.Group();
  g.add(malha(geos.caixa, mat(0xfffaf0), { esc: [0.3, 0.86, 0.06] }));
  g.add(malha(geos.caixa, mat(0xd8342c, { emissive: 0xd8342c, emissiveIntensity: 0.35 }), { pos: [0, -0.06, 0.04], esc: [0.08, 0.5, 0.03], sombra: false }));
  g.add(malha(geos.bolinha, mat(0xd8342c, { emissive: 0xd8342c, emissiveIntensity: 0.35 }), { pos: [0, -0.31, 0.04], esc: [0.09, 0.09, 0.05], sombra: false }));
  for (let i = 0; i < 5; i += 1) g.add(malha(geos.caixa, mat(0x23405a), { pos: [0.1, -0.2 + i * 0.13, 0.035], esc: [0.06, 0.015, 0.01], sombra: false }));
  return g;
}
/** A bancada: um bloco comprido de pedra, as placas, um termômetro em cada uma e os cubos. */
export function bancadaDasPlacas({ placas = ['cobre', 'obsidiana', 'pomes'], resta = null } = {}) {
  const g = new THREE.Group();
  g.name = 'bancada-das-placas';
  const passo = 1.85;
  const larga = passo * placas.length + 0.2;
  const pes = new THREE.Group();
  pes.add(malha(geos.caixa, faceta(C.basaltoClaro), { pos: [0, 0.92, 0], esc: [larga, 0.26, 1.7] }));
  for (const l of [1, -1]) pes.add(malha(geos.caixa, faceta(C.basalto), { pos: [l * (larga / 2 - 0.45), 0.4, 0], esc: [0.6, 0.82, 1.3] }));
  const cubos = {};
  placas.forEach((id, i) => {
    const x = (i - (placas.length - 1) / 2) * passo;
    const alto = id === 'pomes' ? 0.13 : 0.08;
    const p = placa(id);
    p.position.set(x, 1.05 + alto, 0);
    g.add(p);
    const t = termometrinho();
    t.position.set(x + 0.52, 1.05 + alto * 2 + 0.44, -0.62);
    pes.add(t);
    if (resta) {
      const c = cuboDeGelo(resta[id] ?? 1);
      c.position.set(x - 0.08, 1.05 + alto * 2, 0.1);
      g.add(c);
      cubos[id] = c;
    }
  });
  g.add(juntarComCores(pes));
  g.userData.cubos = cubos;
  return g;
}

// ------------------------------------------------------------------------------------- blocos de gelo
/** O chão de blocos: laje com a grade de 8 × 8 e uma quina mais escura marcando o começo. */
export function lajeDosBlocos({ lado = 8, fundo = 4 } = {}) {
  const g = new THREE.Group();
  g.name = 'laje-dos-blocos';
  g.add(malha(geos.caixa, faceta(0x9fb4c2), { pos: [0, -fundo / 2 - 0.1, 0], esc: [lado + 0.9, fundo, lado + 0.9] }));
  g.add(malha(geos.caixa, faceta(C.laje), { pos: [0, -0.06, 0], esc: [lado + 0.7, 0.12, lado + 0.7] }));
  const linha = mat(C.lajeLinha);
  for (let i = 0; i <= lado; i += 1) {
    const p = i - lado / 2;
    const e = i % 4 === 0 ? 0.075 : 0.045;
    g.add(malha(geos.caixa, linha, { pos: [p, 0.005, 0], esc: [e, 0.012, lado], sombra: false }));
    g.add(malha(geos.caixa, linha, { pos: [0, 0.005, p], esc: [lado, 0.012, e], sombra: false }));
  }
  return juntarComCores(g);
}
function texturaDoBloco({ cor, desenho }) {
  const t = document.createElement('canvas');
  t.width = 128; t.height = 128;
  const c = t.getContext('2d');
  const base = new THREE.Color(cor);
  const css = f => `#${base.clone().multiplyScalar(f).getHexString()}`;
  c.fillStyle = css(1); c.fillRect(0, 0, 128, 128);
  c.strokeStyle = css(0.72); c.lineWidth = 9; c.strokeRect(2, 2, 124, 124);
  c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 5; c.beginPath(); c.moveTo(12, 112); c.lineTo(12, 12); c.lineTo(112, 12); c.stroke();
  c.lineCap = 'round';
  if (desenho === 'riscos') { c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 8; for (const [x, l] of [[42, 34], [70, 48]]) { c.beginPath(); c.moveTo(x, 40 + l); c.lineTo(x + l, 40); c.stroke(); } }
  if (desenho === 'pontos') { c.fillStyle = 'rgba(255,255,255,0.85)'; for (const [x, y] of [[42, 44], [84, 52], [52, 86], [92, 92]]) { c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill(); } }
  const tx = new THREE.CanvasTexture(t);
  tx.colorSpace = THREE.SRGBColorSpace;
  return tx;
}
/** Todos os blocos em até 3 chamadas. `definir(lista)` com `{ x, y, z, cor }` nos lugares de 0 a 7. */
export function blocosDeGelo({ lado = 8, alto = 4 } = {}) {
  const g = new THREE.Group();
  g.name = 'blocos-de-gelo';
  const geo = new THREE.BoxGeometry(0.985, 0.985, 0.985);
  const malhas = CORES_DE_BLOCO.map((c) => {
    if (!c) return null;
    const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ map: texturaDoBloco(c), roughness: 0.35, emissive: c.cor, emissiveIntensity: 0.08 }), lado * lado * alto);
    m.castShadow = true; m.receiveShadow = true; m.count = 0; m.visible = false;
    g.add(m);
    return m;
  });
  const M = new THREE.Matrix4();
  g.userData.definir = (lista) => {
    const n = malhas.map(() => 0);
    for (const b of lista) {
      const cor = b.cor ?? 1;
      M.makeTranslation(b.x - lado / 2 + 0.5, b.y + 0.5, b.z - lado / 2 + 0.5);
      malhas[cor].setMatrixAt(n[cor], M);
      n[cor] += 1;
    }
    malhas.forEach((m, i) => { if (!m) return; m.count = n[i]; m.visible = n[i] > 0; m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); });
  };
  return g;
}
/** O cursor: o bloco de vidro onde o próximo vai cair e o quadrado aceso no chão. */
export function cursorDeBloco() {
  const g = new THREE.Group();
  g.name = 'cursor-de-bloco';
  const vidro = malha(geos.caixa, new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.32, depthWrite: false }), { sombra: false });
  const barras = new THREE.Group(); // canos, e não linhas: linha tem 1 px e some no Bonito
  const ouro = new THREE.MeshBasicMaterial({ color: 0xff9d00 });
  for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    barras.add(malha(geos.caixa, ouro, { pos: [a / 2, 0, b / 2], esc: [0.06, 1.06, 0.06], sombra: false }));
    barras.add(malha(geos.caixa, ouro, { pos: [0, a / 2, b / 2], esc: [1.06, 0.06, 0.06], sombra: false }));
    barras.add(malha(geos.caixa, ouro, { pos: [a / 2, b / 2, 0], esc: [0.06, 0.06, 1.06], sombra: false }));
  }
  const chao = malha(geos.caixa, new THREE.MeshBasicMaterial({ color: 0xffb400, transparent: true, opacity: 0.6, depthWrite: false }), { sombra: false });
  const corpo = new THREE.Group();
  corpo.add(vidro, juntar(barras));
  g.add(corpo, chao);
  g.userData.definir = ({ x, y, z, lado = 8 }) => {
    corpo.position.set(x - lado / 2 + 0.5, y + 0.5, z - lado / 2 + 0.5);
    chao.position.set(x - lado / 2 + 0.5, 0.03, z - lado / 2 + 0.5);
    chao.scale.set(0.96, 0.02, 0.96);
  };
  return g;
}

// ------------------------------------------------------------------------------------- chamado, pedido e crescer
/** O varal com os 7 desenhos, na porta da Coruja. O papel é 1 malha só (atlas). */
export function varalDosDesenhos() {
  const g = new THREE.Group();
  g.name = 'varal-dos-desenhos';
  const L = 9.4;
  const curva = x => 3.15 - 0.5 * (1 - (x / (L / 2)) ** 2);
  const p = new THREE.Group();
  for (const l of [1, -1]) {
    p.add(malha(geos.cil6, mat(C.madeira), { pos: [l * L / 2, 1.65, 0], esc: [0.13, 3.3, 0.13] }));
    p.add(malha(geos.bolinha, mat(0xffcf4d), { pos: [l * L / 2, 3.36, 0], esc: [0.2, 0.2, 0.2] }));
  }
  const pts = Array.from({ length: 17 }, (_, i) => { const x = -L / 2 + (L * i) / 16; return new THREE.Vector3(x, curva(x), 0); });
  p.add(malha(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.03, 5), mat(0xf6e7c1)));
  const pos = []; const uv = []; const nor = []; const idx = [];
  const W = 1.16;
  ORDEM_DOS_DESENHOS.forEach((_, i) => {
    const x = (i - 3) * 1.3;
    const y = curva(x) - 0.06;
    const t = (i % 2 ? 1 : -1) * 0.05 * (1 + (i % 3) * 0.4);
    const [c, s] = [Math.cos(t), Math.sin(t)];
    [[-W / 2, 0], [W / 2, 0], [W / 2, -W], [-W / 2, -W]].forEach(([a, b], k) => {
      pos.push(x + a * c - b * s, y + a * s + b * c, 0.03 + (k > 1 ? 0.1 : 0));
      uv.push((i + [0, 1, 1, 0][k]) / 7, k > 1 ? 0 : 1);
      nor.push(0, 0.15, 1);
    });
    const v = i * 4;
    idx.push(v, v + 2, v + 1, v, v + 3, v + 2);
    for (const l of [-0.36, 0.36]) p.add(malha(geos.caixa, mat(C.madeiraClara), { pos: [x + l, y + 0.02, 0.04], esc: [0.07, 0.2, 0.08] }));
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const tx = new THREE.CanvasTexture(atlasDosDesenhos());
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 4;
  g.add(juntarComCores(p), malha(geo, new THREE.MeshStandardMaterial({ map: tx, side: THREE.DoubleSide, roughness: 0.95 })));
  return g;
}

/** Onde ela pediu: um anel laranja em volta do alvo e uma seta para baixo (forma, e não só cor). */
export function marcaDoPedido(raio = 1) {
  const g = new THREE.Group();
  g.name = 'marca-do-pedido';
  const m = new THREE.MeshBasicMaterial({ color: 0xffb400 });
  g.add(malha(new THREE.TorusGeometry(raio, 0.07, 6, 28), m, { sombra: false }));
  const s = malha(new THREE.ConeGeometry(0.24, 0.46, 4), m, { pos: [0, raio + 0.6, 0], rot: [Math.PI, 0, 0], sombra: false });
  g.add(s);
  g.userData.atualizar = (t) => { s.position.y = raio + 0.6 + Math.sin(t * 4) * 0.12; };
  return juntar(g);
}

/** Os brilhos de crescer. No jogo são os pontinhos que já existem (efeitos.js); malhas só para a captura. */
export function brilhoDeCrescer(raio = 2.2, n = 46) {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: 0xffe27a });
  for (let i = 0; i < n; i += 1) {
    const u = (i + 0.5) / n;
    const a = i * 2.4;
    const r = raio * (0.65 + 0.45 * Math.sin(u * Math.PI));
    const e = 0.05 + 0.07 * ((i * 7) % 5) / 5;
    g.add(malha(geos.octa, m, { pos: [Math.cos(a) * r, u * raio * 2.1, Math.sin(a) * r], esc: [e, e * 1.8, e], sombra: false }));
  }
  const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(), color: 0xffd76a, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  h.scale.set(raio * 4.2, raio * 4.2, 1);
  h.position.y = raio * 0.75;
  const saida = juntar(g);
  saida.add(h);
  return saida;
}
/** Vento entrando no iglu aberto: riscos brancos (no jogo, os da Rajada). */
export function riscosDeVento(n = 9) {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false });
  for (let i = 0; i < n; i += 1) g.add(malha(geos.caixa, m, { pos: [Math.sin(i * 2.4) * 2.2, 0.6 + ((i * 5) % 7) * 0.42, Math.cos(i * 1.7) * 2.4], esc: [2.2 + (i % 3) * 0.8, 0.035, 0.035], sombra: false }));
  return juntar(g);
}
export { fogo };
