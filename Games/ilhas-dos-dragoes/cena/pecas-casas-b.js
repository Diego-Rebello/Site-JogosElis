// pecas-casas-b.js — as peças da Fase B (Folha, Água e Nuvem). Só primitivas, base em y = 0, porta para +z.

import * as THREE from 'three';
import { COLUNAS_CANTEIROS, RAMPAS, TOTAL_CANTEIROS } from '../casa-folha.js';
import { LATOES, OBJETOS_PRAIA } from '../casa-agua.js';
import { FAIXAS_DE_VENTO, VELOCIDADE_VENTO } from '../casa-nuvem.js';
import { ILHAS_DO_CEU, criarSorteio, topoDaIlhaDoCeu } from '../mundo.js';
import { juntarComCores, mat } from './pecas.js';
import { COR_CASAS } from './pecas-casas-a.js';

const C = COR_CASAS;
const geos = {
  caixa: new THREE.BoxGeometry(1, 1, 1),
  cil: new THREE.CylinderGeometry(1, 1, 1, 12),
  cil6: new THREE.CylinderGeometry(1, 1, 1, 6),
  cone: new THREE.ConeGeometry(1, 1, 7),
  bola: new THREE.SphereGeometry(1, 10, 8),
  copo: new THREE.CylinderGeometry(1, 0.72, 1, 12, 1, true),
  aro: new THREE.TorusGeometry(1, 0.3, 6, 16),
  amassado: new THREE.IcosahedronGeometry(1, 0),
  // Folha e pétala: elas se repetem às centenas, e com a bola de 140 triângulos o jardim pesava mais que a casa.
  folha: new THREE.OctahedronGeometry(1, 0),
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

/** `n` cópias da mesma peça de várias cores, numa chamada só. */
function copias(modelo, n) {
  const junta = juntarComCores(modelo).children[0];
  const m = new THREE.InstancedMesh(junta.geometry, junta.material, n);
  m.count = 0;
  m.receiveShadow = true;
  // As cópias se espalham: a esfera de uma peça só faria todas sumirem juntas.
  m.frustumCulled = false;
  return m;
}

/** Um ninho baixo de palha, para o dono da casa dormir. */
function caminha(raio = 1.4, cor = C.palha) {
  const g = new THREE.Group();
  const m = faceta(cor);
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    g.add(malha(geos.cil6, m, { pos: [Math.sin(a) * raio, 0.16, Math.cos(a) * raio], esc: [0.14, 0.72, 0.14], rot: [Math.PI / 2, 0, -a + Math.PI / 2 + 0.25] }));
  }
  g.add(malha(geos.cil, m, { pos: [0, 0.08, 0], esc: [raio, 0.16, raio] }));
  return g;
}

// ------------------------------------------------------------------------------------- 4E — casa da folha

/** A casa da folha: tronco oco com telhado de folhas em camadas. `pronta` adiciona floreiras e acabamento verde. */
export function casaDaFolha({ pronta = false } = {}) {
  const g = new THREE.Group();
  g.name = 'casa-da-folha';
  const tronco = faceta(0x7c5335);
  const troncoClaro = faceta(0x9a6b46);
  const folha = faceta(0x52a347);
  const folhaClara = faceta(0x78c857);
  const folhaEscura = faceta(0x3a7c38);
  const R = 3.2;

  // Paredes em volta da porta (+z aberta)
  const n = 10;
  for (let i = 0; i < n; i += 1) {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    const x = Math.sin(a) * R;
    const z = Math.cos(a) * R;
    if (z > 0 && Math.abs(x) < 1.5) continue;
    g.add(malha(geos.cil6, i % 2 ? tronco : troncoClaro, { pos: [x, 1.55, z], esc: [0.95, 3.1, 0.6], rot: [0, a, 0] }));
  }
  // Pilares e arco da porta
  for (const l of [-1, 1]) {
    g.add(malha(geos.cil6, troncoClaro, { pos: [l * 1.45, 1.45, R - 0.15], esc: [0.34, 2.9, 0.34] }));
  }
  g.add(malha(geos.caixa, troncoClaro, { pos: [0, 2.85, R - 0.15], esc: [3.35, 0.42, 0.48] }));

  // Telhado de folhas em camadas (parece cogumelo/folhagem)
  g.add(malha(geos.cone, folhaEscura, { pos: [0, 3.55, 0], esc: [3.95, 1.65, 3.95] }));
  g.add(malha(geos.cone, folha, { pos: [0, 4.4, 0], esc: [3.15, 1.55, 3.15] }));
  g.add(malha(geos.cone, folhaClara, { pos: [0, 5.15, 0], esc: [1.85, 1.25, 1.85] }));
  g.add(malha(geos.bola, faceta(0xffe066), { pos: [0, 5.85, 0], esc: [0.32, 0.32, 0.32], sombra: false }));

  if (pronta) {
    // Floreiras verdes, folhas caídas ao redor e flores na porta
    for (const [x, z, r] of [[-2.6, 2.5, 0.55], [2.6, 2.5, 0.55], [-3.4, 0.4, 0.62], [3.4, 0.4, 0.62]]) {
      g.add(malha(geos.bola, folhaClara, { pos: [x, 0.42, z], esc: [r, r * 0.68, r] }));
      g.add(malha(geos.bola, faceta(0xff8fb8), { pos: [x + 0.18, 0.72, z + 0.1], esc: [0.14, 0.14, 0.14], sombra: false }));
    }
    for (let i = 0; i < 4; i += 1) {
      g.add(malha(geos.caixa, faceta(0xd8ccb4), { pos: [i % 2 ? -0.3 : 0.3, 0.04, 2.2 + i * 0.68], esc: [0.95, 0.08, 0.52], rot: [0, i * 0.25, 0], sombra: false }));
    }
  } else {
    // Sem plantas ainda: pequena mancha de terra escorrida na frente da porta
    g.add(malha(geos.cil, faceta(0x7c5330), { pos: [0, 0.03, 3.2], esc: [1.9, 0.06, 1.4], sombra: false }));
  }

  const cama = caminha(1.45);
  cama.position.set(0, 0, -0.5);
  g.add(cama);
  return g;
}

const CORES_AGUA_POTE = Object.freeze({
  pelada: 0x7d4e28,
  folhas: 0xa6895b,
  plantas: 0x5cc4e8,
});

/** As 3 rampas inclinadas com terra, cada uma com o seu pote embaixo da ponta, e a nuvenzinha da chuva. */
export function bancadaDasRampas() {
  const g = new THREE.Group();
  g.name = 'bancada-das-rampas';
  const passo = 1.36;
  const MESA = 0.52;
  const base = new THREE.Group();
  base.add(malha(geos.caixa, faceta(C.madeira), { pos: [0, MESA - 0.08, -0.05], esc: [4.2, 0.16, 2.5] }));
  for (const [x, z] of [[-1.9, -1.1], [1.9, -1.1], [-1.9, 1], [1.9, 1]]) {
    base.add(malha(geos.caixa, faceta(C.madeira), { pos: [x, (MESA - 0.16) / 2, z], esc: [0.24, MESA - 0.16, 0.24] }));
  }

  const potes = {};
  const sedimentos = {};
  const fios = [];
  const gotas = [];
  const matGota = new THREE.MeshBasicMaterial({ color: 0x7fd4ff, transparent: true, opacity: 0.85 });
  const matVidro = new THREE.MeshStandardMaterial({ color: 0xe6f6ff, transparent: true, opacity: 0.28, roughness: 0.15, depthWrite: false });
  const Z_POTE = 0.78;

  RAMPAS.forEach((r, i) => {
    const x = (i - 1) * passo;
    // A ponta de baixo fica em cima da boca do pote: a água que escorre cai dentro dele.
    const rampa = new THREE.Group();
    rampa.position.set(x, 1.66, -0.44);
    rampa.rotation.x = 0.38;
    rampa.add(malha(geos.caixa, faceta(C.madeiraClara), { esc: [1.14, 0.12, 1.96] }));
    for (const l of [-1, 1]) rampa.add(malha(geos.caixa, faceta(C.madeiraClara), { pos: [l * 0.55, 0.12, 0], esc: [0.06, 0.2, 1.96] }));
    rampa.add(malha(geos.caixa, faceta(0x6e4a2b), { pos: [0, 0.1, 0], esc: [1.02, 0.12, 1.9] }));
    const s = criarSorteio(19 + i * 10);
    if (r.id === 'folhas') {
      for (let k = 0; k < 26; k += 1) {
        rampa.add(malha(geos.caixa, faceta([0xc28a3d, 0x9b642c, 0xd9a54e][k % 3]), {
          pos: [(s() - 0.5) * 0.86, 0.18 + (k % 3) * 0.015, (s() - 0.5) * 1.7], esc: [0.24, 0.03, 0.15], rot: [0, s() * 3, (s() - 0.5) * 0.3], sombra: false,
        }));
      }
    } else if (r.id === 'plantas') {
      for (let k = 0; k < 18; k += 1) {
        const [px, pz] = [((k % 3) - 1) * 0.3 + (s() - 0.5) * 0.14, (Math.floor(k / 3) - 2.5) * 0.3 + (s() - 0.5) * 0.1];
        for (const l of [-1, 1]) {
          rampa.add(malha(geos.cone, faceta(k % 2 ? 0x52a347 : 0x78c857), {
            pos: [px + l * 0.05, 0.3, pz], esc: [0.07, 0.34, 0.07], rot: [-0.38, 0, -l * 0.4], sombra: false,
          }));
        }
      }
    }
    base.add(rampa);
    base.add(malha(geos.caixa, faceta(C.madeira), { pos: [x, (MESA + 1.9) / 2, -1.2], esc: [0.16, 1.9 - MESA, 0.16] }));

    // A água é opaca: dentro do vidro transparente, a transparente sumia e os três potes ficavam iguais.
    const agua = malha(geos.cil, faceta(CORES_AGUA_POTE[r.id], { flatShading: false }), { pos: [x, MESA, Z_POTE], esc: [0.34, 0.05, 0.34], sombra: false });
    const sed = malha(geos.cil, faceta(0x4a2a12), { pos: [x, MESA, Z_POTE], esc: [0.35, 0.04, 0.35], sombra: false });
    const vidro = malha(geos.cil, matVidro, { pos: [x, MESA + 0.33, Z_POTE], esc: [0.38, 0.66, 0.38], sombra: false });
    vidro.renderOrder = 2;
    g.add(agua, sed, vidro);
    potes[r.id] = agua;
    sedimentos[r.id] = sed;
    const fio = malha(geos.caixa, faceta(CORES_AGUA_POTE[r.id], { flatShading: false }), { pos: [x, 1.02, 0.52], esc: [0.16, 0.62, 0.05], sombra: false });
    g.add(fio);
    fios.push(fio);

    for (let k = 0; k < 8; k += 1) {
      const gt = malha(geos.caixa, matGota, { pos: [x + ((k % 4) - 1.5) * 0.26, 2.5, -1.05 + Math.floor(k / 4) * 0.7 + (k % 2) * 0.3], esc: [0.035, 0.24, 0.035], sombra: false });
      gt.visible = false;
      g.add(gt);
      gotas.push({ m: gt, fase: (k * 0.37 + i * 0.2) % 1 });
    }
  });

  const nuvemzinha = new THREE.Group();
  for (const [x, y, e] of [[-1.4, 0, 0.62], [-0.55, 0.12, 0.78], [0.45, 0.1, 0.8], [1.35, 0, 0.64]]) {
    nuvemzinha.add(malha(geos.bola, faceta(0xb9c9d8), { pos: [x, y, 0], esc: [e, e * 0.55, e * 0.8], sombra: false }));
  }
  const daChuva = juntarComCores(nuvemzinha, { sombra: false });
  daChuva.position.set(0, 3.15, -0.6);
  g.add(daChuva);

  g.add(juntarComCores(base));
  g.userData.atualizar = ({ chuva = false, nivel = 0, assentado = false, t = 0 } = {}) => {
    const n = Math.max(0, Math.min(1, nivel));
    for (const r of RAMPAS) {
      const agua = potes[r.id];
      const h = 0.03 + n * 0.5;
      agua.visible = n > 0.02;
      agua.scale.y = h;
      agua.position.y = MESA + h / 2;
      // A terra desce para o fundo: quanto mais terra escorreu, mais alta a camada.
      const sed = sedimentos[r.id];
      const hSed = r.sujo * 0.075 * (assentado ? 1 : 0.4 * n);
      sed.visible = n > 0.3;
      sed.scale.y = Math.max(0.01, hSed);
      sed.position.y = MESA + hSed / 2;
    }
    for (const fio of fios) fio.visible = chuva;
    daChuva.visible = chuva;
    for (const gt of gotas) {
      gt.m.visible = chuva;
      if (chuva) gt.m.position.y = 3 - ((t * 2.2 + gt.fase) % 1) * 1.15;
    }
  };
  g.userData.atualizar();
  return g;
}

/** Posição local `(lx, lz)` de cada um dos 20 canteiros, em 5 fileiras de 4, depois dos degraus da frente. */
export function localDoCanteiro(idx) {
  const c = idx % COLUNAS_CANTEIROS;
  const r = Math.floor(idx / COLUNAS_CANTEIROS);
  return { x: -2.7 + c * 1.8, z: 8.7 + r * 1.45 };
}
const CANTEIRO = Object.freeze({ lado: 1.5, frente: 1.16, fundo: 0.9 });
/** Uma muda leva isto (s) para virar planta quando ele sopra. */
const TEMPO_DE_CRESCER = 1.4;

function muda() {
  const g = new THREE.Group();
  g.add(malha(geos.cil6, faceta(0x6fae45), { pos: [0, 0.14, 0], esc: [0.035, 0.28, 0.035] }));
  for (const l of [-1, 1]) g.add(malha(geos.folha, faceta(l > 0 ? 0x78c857 : 0x5cb548), { pos: [l * 0.15, 0.3, 0], esc: [0.17, 0.05, 0.1], rot: [0, 0, l * 0.5] }));
  return g;
}
function planta() {
  const g = new THREE.Group();
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    g.add(malha(geos.folha, faceta(i % 2 ? 0x4ea345 : 0x6cc24f), { pos: [Math.sin(a) * 0.3, 0.3, Math.cos(a) * 0.3], esc: [0.16, 0.38, 0.08], rot: [0.75 * Math.cos(a), 0, -0.75 * Math.sin(a)] }));
  }
  g.add(malha(geos.amassado, faceta(0x5cb548), { pos: [0, 0.4, 0], esc: [0.24, 0.3, 0.24] }));
  for (const [x, y, z, cor] of [[0, 0.76, 0, 0xffd24d], [0.24, 0.56, 0.16, 0xff8fb8], [-0.2, 0.58, 0.18, 0xffffff]]) {
    g.add(malha(geos.amassado, faceta(cor), { pos: [x, y, z], esc: [0.12, 0.1, 0.12] }));
  }
  return g;
}

/**
 * Os 20 canteiros por cima do relevo (`alturaEm(lx, lz)` devolve `{ x, y, z }` no mundo; `giro`: o da casa). Cada um
 * acompanha a parte mais alta do chão embaixo dele: numa altura só, os da ladeira ficavam enterrados.
 */
export function canteirosDaFolha(alturaEm, giro = 0) {
  const g = new THREE.Group();
  g.name = 'canteiros-da-folha';
  const modelo = new THREE.Group();
  modelo.add(malha(geos.caixa, faceta(0x8a5f3c), { pos: [0, -CANTEIRO.fundo / 2, 0], esc: [CANTEIRO.lado, CANTEIRO.fundo, CANTEIRO.frente] }));
  modelo.add(malha(geos.caixa, faceta(0x5e3e24), { pos: [0, 0.02, 0], esc: [CANTEIRO.lado - 0.2, 0.05, CANTEIRO.frente - 0.2] }));
  const caixas = copias(modelo, TOTAL_CANTEIROS);
  const mudas = copias(muda(), TOTAL_CANTEIROS * 2);
  const plantas = copias(planta(), TOTAL_CANTEIROS * 2);
  const matPisca = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.55, depthWrite: false });
  const piscas = new THREE.InstancedMesh(geos.caixa, matPisca, TOTAL_CANTEIROS);
  piscas.frustumCulled = false;
  const dummy = new THREE.Object3D();
  dummy.rotation.y = giro;

  const pontos = Array.from({ length: TOTAL_CANTEIROS }, (_, i) => {
    const { x, z } = localDoCanteiro(i);
    const cantos = [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => alturaEm(x + a * CANTEIRO.lado * 0.5, z + b * CANTEIRO.frente * 0.5));
    return { x: cantos[0].x, y: Math.max(...cantos.map(p => p.y)) + 0.12, z: cantos[0].z };
  });
  pontos.forEach((p, i) => {
    dummy.position.set(p.x, p.y, p.z);
    dummy.updateMatrix();
    caixas.setMatrixAt(i, dummy.matrix);
  });
  caixas.count = TOTAL_CANTEIROS;
  g.add(caixas, mudas, plantas, piscas);

  /** Duas plantas por canteiro. `k`: de 0 (muda) a 1 (planta). */
  const crescido = new Float32Array(TOTAL_CANTEIROS);
  let mascaraAntes = -1;
  let grandesAntes = -1;
  let tAntes = null;
  g.userData.atualizar = ({ mascara = 0, crescidas = 0, piscar = [], t = 0 } = {}) => {
    // Quem chega com o jardim pronto já o vê grande; só o que cresce na frente dela é aos poucos.
    const dt = tAntes === null ? Infinity : Math.max(0, t - tAntes);
    tAntes = t;
    let mexeu = mascara !== mascaraAntes || crescidas !== grandesAntes;
    mascaraAntes = mascara;
    grandesAntes = crescidas;
    for (let i = 0; i < TOTAL_CANTEIROS; i += 1) {
      const alvo = (crescidas >>> i) & 1;
      const novo = alvo ? Math.min(1, crescido[i] + dt / TEMPO_DE_CRESCER) : 0;
      if (novo !== crescido[i]) { crescido[i] = novo; mexeu = true; }
    }
    if (mexeu) {
      let nm = 0;
      let np = 0;
      const [s, k] = [Math.sin(giro), Math.cos(giro)];
      for (let i = 0; i < TOTAL_CANTEIROS; i += 1) {
        const grande = Boolean((crescidas >>> i) & 1);
        if (!grande && !((mascara >>> i) & 1)) continue;
        for (const l of [-0.34, 0.34]) {
          dummy.position.set(pontos[i].x + l * k, pontos[i].y + 0.03, pontos[i].z - l * s);
          dummy.scale.setScalar(grande ? 0.35 + 0.65 * crescido[i] : 1);
          dummy.updateMatrix();
          if (grande) { plantas.setMatrixAt(np, dummy.matrix); np += 1; } else { mudas.setMatrixAt(nm, dummy.matrix); nm += 1; }
        }
      }
      for (const [m, n] of [[mudas, nm], [plantas, np]]) {
        m.count = n;
        m.visible = n > 0;
        m.instanceMatrix.needsUpdate = true;
      }
    }
    piscas.count = piscar.length;
    piscas.visible = piscar.length > 0;
    if (piscar.length) {
      matPisca.opacity = 0.34 + 0.26 * Math.sin(t * 5);
      piscar.forEach((idx, n) => {
        dummy.position.set(pontos[idx].x, pontos[idx].y + 0.09, pontos[idx].z);
        dummy.scale.set(CANTEIRO.lado, 0.05, CANTEIRO.frente);
        dummy.updateMatrix();
        piscas.setMatrixAt(n, dummy.matrix);
      });
      piscas.instanceMatrix.needsUpdate = true;
    }
  };
  g.userData.atualizar();
  tAntes = null;
  return g;
}

// ------------------------------------------------------------------------------------- 4F — casa da água

/** A casa da água: madeira de deriva e pedra de coral. `pronta` adiciona painéis reaproveitados e telhado colorido. */
export function casaDaAgua({ pronta = false } = {}) {
  const g = new THREE.Group();
  g.name = 'casa-da-agua';
  const deriva = faceta(0xb59a74);
  const derivaEscura = faceta(0x8c6e49);
  const coral = faceta(0xf0dfd0);
  const vidroMar = faceta(0x69c7b8, { transparent: true, opacity: 0.9 });
  const azulReap = faceta(0x4f9ee0);
  const vermelhoReap = faceta(0xd96b52);

  // Quatro pilares de madeira nos cantos
  for (const [x, z] of [[-2.6, -2.2], [2.6, -2.2], [-2.6, 2.2], [2.6, 2.2]]) {
    g.add(malha(geos.cil6, derivaEscura, { pos: [x, 1.5, z], esc: [0.3, 3.0, 0.3] }));
  }
  // Vigas do telhado
  for (const z of [-2.2, 2.2]) {
    g.add(malha(geos.caixa, deriva, { pos: [0, 3.0, z], esc: [5.6, 0.3, 0.34] }));
  }
  if (pronta) {
    // Paredes reaproveitadas (deixando a porta aberta em +z)
    g.add(malha(geos.caixa, coral, { pos: [0, 1.4, -2.2], esc: [5.1, 2.7, 0.36] }));
    g.add(malha(geos.caixa, vidroMar, { pos: [-2.6, 1.4, 0], esc: [0.32, 2.7, 4.3] }));
    g.add(malha(geos.caixa, azulReap, { pos: [2.6, 1.4, 0], esc: [0.32, 2.7, 4.3] }));
    // Fachada com porta ampla
    g.add(malha(geos.caixa, coral, { pos: [-1.95, 1.4, 2.2], esc: [1.3, 2.7, 0.32] }));
    g.add(malha(geos.caixa, coral, { pos: [1.95, 1.4, 2.2], esc: [1.3, 2.7, 0.32] }));
    // Telhado inclinado colorido
    g.add(malha(geos.caixa, deriva, { pos: [-1.5, 3.65, 0], esc: [3.6, 0.24, 5.4], rot: [0, 0, 0.36] }));
    g.add(malha(geos.caixa, vermelhoReap, { pos: [1.5, 3.65, 0], esc: [3.6, 0.24, 5.4], rot: [0, 0, -0.36] }));
    g.add(malha(geos.cil6, derivaEscura, { pos: [0, 4.28, 0], esc: [0.22, 5.6, 0.22], rot: [Math.PI / 2, 0, 0] }));
  } else {
    // Só a armação esperando o material reaproveitado
    g.add(malha(geos.caixa, derivaEscura, { pos: [0, 3.2, -1.2], esc: [5.2, 0.16, 0.22] }));
    g.add(malha(geos.caixa, derivaEscura, { pos: [0, 3.2, 1.2], esc: [5.2, 0.16, 0.22] }));
  }

  const cama = caminha(1.4, 0xe8d59b);
  cama.position.set(0, 0, -0.5);
  g.add(cama);
  return g;
}

/** Onde o objeto da vez aparece no tablado, à esquerda dos latões (metros do tablado). */
export const VITRINE = Object.freeze({ x: -2.95, z: 0.1 });

/** Os 4 latões coloridos do Brasil num tablado, cada um com o seu sinal branco na frente. */
export function latoesDaPraia() {
  const g = new THREE.Group();
  g.name = 'latoes-da-praia';
  const branco = faceta(0xffffff);
  // O tablado entra na areia: a praia desce, e sem ele os latões ficavam pendurados.
  g.add(malha(geos.caixa, faceta(0xb59a74), { pos: [-0.45, -1.4, 0], esc: [7, 2.8, 2.5] }));
  for (let i = 0; i < 5; i += 1) g.add(malha(geos.caixa, faceta(i % 2 ? 0xc9ae86 : 0xbfa277), { pos: [-0.45, 0.02, -1.04 + i * 0.52], esc: [7.1, 0.08, 0.48] }));
  LATOES.forEach((l, i) => {
    const x = (i - 1.5) * 1.2 + 0.4;
    const matLatao = faceta(l.hex);
    g.add(malha(geos.caixa, matLatao, { pos: [x, 0.68, -0.45], esc: [0.9, 1.24, 0.76] }));
    g.add(malha(geos.caixa, matLatao, { pos: [x, 1.36, -0.45], esc: [1, 0.18, 0.86] }));
    // Um sinal para cada um, igual ao do painel: nunca depende só da cor.
    const z = -0.04;
    if (l.simbolo === 'garrafa') g.add(malha(geos.cil, branco, { pos: [x, 0.74, z], esc: [0.19, 0.06, 0.19], rot: [Math.PI / 2, 0, 0], sombra: false }));
    else if (l.simbolo === 'lata') g.add(malha(new THREE.CylinderGeometry(1, 1, 1, 3), branco, { pos: [x, 0.7, z], esc: [0.24, 0.06, 0.24], rot: [-Math.PI / 2, 0, 0], sombra: false }));
    else g.add(malha(geos.caixa, branco, { pos: [x, 0.74, z], esc: [0.3, 0.3, 0.06], rot: [0, 0, l.simbolo === 'pote' ? Math.PI / 4 : 0], sombra: false }));
  });
  return juntarComCores(g);
}

/** Cada objeto tem a forma e a cor dele, e não as do latão: quem decide onde ele vai é ela. Uns 0,9 m de altura. */
const FORMAS = {
  garrafa: (g, p) => { p(geos.cil, 0x9fdcf0, [0, 0.36, 0], [0.2, 0.62, 0.2]); p(geos.cone, 0x9fdcf0, [0, 0.76, 0], [0.2, 0.22, 0.2]); p(geos.cil, 0x9fdcf0, [0, 0.86, 0], [0.07, 0.14, 0.07]); p(geos.cil, 0xff8a3d, [0, 0.96, 0], [0.09, 0.1, 0.09]); p(geos.cil, 0xffffff, [0, 0.38, 0], [0.206, 0.2, 0.206]); },
  vidro: (g, p) => { p(geos.cil, 0x2f7d55, [0, 0.36, 0], [0.19, 0.66, 0.19]); p(geos.cone, 0x2f7d55, [0, 0.8, 0], [0.19, 0.26, 0.19]); p(geos.cil, 0x2f7d55, [0, 0.96, 0], [0.065, 0.26, 0.065]); p(geos.cil, 0x9fd8b6, [0, 1.08, 0], [0.08, 0.05, 0.08]); },
  lata: (g, p) => { p(geos.cil, 0xe0643c, [0, 0.34, 0], [0.24, 0.56, 0.24]); for (const y of [0.05, 0.64]) p(geos.cil, 0xc6ced6, [0, y, 0], [0.23, 0.07, 0.23]); p(geos.caixa, 0x8d98a3, [0.06, 0.69, 0], [0.14, 0.03, 0.07]); },
  amassada: (g, p) => { p(geos.cil, 0xaeb8c2, [-0.12, 0.2, 0], [0.22, 0.4, 0.16], [0, 0, 1.2]); p(geos.cil, 0x8d98a3, [0.16, 0.24, 0.03], [0.2, 0.34, 0.15], [0.3, 0, 1.9]); p(geos.cil, 0xd7dee4, [0.33, 0.28, 0.03], [0.2, 0.04, 0.17], [0.3, 0, 1.9]); },
  tinta: (g, p) => { p(geos.cil, 0xb9c3cc, [0, 0.32, 0], [0.32, 0.6, 0.32]); p(geos.cil, 0x8d98a3, [0, 0.62, 0], [0.34, 0.06, 0.34]); p(geos.aro, 0x5f6b76, [0, 0.66, 0], [0.3, 0.3, 0.1]); p(geos.caixa, 0x7a5cc4, [0, 0.5, 0.3], [0.2, 0.26, 0.05]); },
  tampa: (g, p, o) => { const c = o.material === 'metal' ? 0xb4bec8 : 0xf2719b; p(geos.cil, c, [0, 0.14, 0], [0.36, 0.2, 0.36], [0.35, 0, 0]); p(geos.cil, o.material === 'metal' ? 0xe1e7ec : 0xffa9c4, [0, 0.24, 0.04], [0.27, 0.06, 0.27], [0.35, 0, 0]); },
  caixa: (g, p) => { p(geos.caixa, 0xc79a62, [0, 0.28, 0], [0.7, 0.54, 0.56]); p(geos.caixa, 0xa97d49, [0, 0.555, 0], [0.62, 0.02, 0.48]); for (const l of [-1, 1]) p(geos.caixa, 0xd8ad76, [l * 0.43, 0.56, 0], [0.26, 0.03, 0.54], [0, 0, l * -0.6]); },
  papelao: (g, p) => { p(geos.caixa, 0xc79a62, [0, 0.08, 0], [0.9, 0.06, 0.62], [0.05, 0.3, 0.08]); p(geos.caixa, 0xb1844f, [0.18, 0.2, -0.12], [0.6, 0.05, 0.5], [0.4, 0.3, 0.2]); },
  papel: (g, p) => { p(geos.amassado, 0xf4e3c8, [-0.1, 0.24, 0], [0.3, 0.25, 0.27], [0.4, 0.2, 0]); p(geos.amassado, 0xe07f9c, [0.18, 0.2, 0.08], [0.24, 0.2, 0.22], [0.1, 1, 0.6]); },
  pote: (g, p) => { p(geos.cil, 0xbfe8dc, [0, 0.3, 0], [0.27, 0.54, 0.27]); p(geos.cil, 0x8fcab8, [0, 0.58, 0], [0.22, 0.08, 0.22]); p(geos.cil, 0xf2f8f6, [0, 0.66, 0], [0.24, 0.1, 0.24]); },
  boia: (g, p) => { p(geos.aro, 0xff7a4d, [0, 0.16, 0], [0.42, 0.42, 0.46], [Math.PI / 2, 0, 0]); for (let i = 0; i < 4; i += 1) p(geos.caixa, 0xffffff, [Math.sin(i * 1.571) * 0.42, 0.17, Math.cos(i * 1.571) * 0.42], [0.3, 0.28, 0.2], [0, i * 1.571 + 1.571, 0]); },
  balde: (g, p) => { p(geos.copo, 0x4d9de0, [0, 0.34, 0], [0.38, 0.64, 0.38]); p(geos.cil, 0x2f6fa8, [0, 0.08, 0], [0.27, 0.1, 0.27]); p(geos.aro, 0x2f6fa8, [0, 0.66, 0], [0.38, 0.38, 0.14], [Math.PI / 2, 0, 0]); p(geos.aro, 0xf5f7fa, [0, 0.7, 0], [0.34, 0.34, 0.1], [0.5, 0, 0]); },
  copo: (g, p) => { p(geos.copo, 0xf7f3ff, [0, 0.32, 0], [0.24, 0.6, 0.24]); p(geos.cil, 0xd9d0ec, [0, 0.04, 0], [0.17, 0.04, 0.17]); p(geos.cil, 0xa77bd6, [0, 0.34, 0], [0.215, 0.14, 0.215]); },
  colher: (g, p) => { p(geos.caixa, 0xaab4be, [-0.14, 0.12, 0], [0.7, 0.05, 0.09], [0, 0, 0.12]); p(geos.bola, 0xc6ced6, [0.36, 0.17, 0], [0.24, 0.07, 0.16], [0, 0, 0.12]); },
  pente: (g, p) => { p(geos.caixa, 0xe0487f, [0, 0.36, 0], [0.86, 0.14, 0.08], [0.25, 0, 0]); for (let i = 0; i < 9; i += 1) p(geos.caixa, 0xe0487f, [-0.38 + i * 0.095, 0.17, 0.05], [0.04, 0.3, 0.05], [0.25, 0, 0]); },
  canudo: (g, p) => { p(geos.cil6, 0xff6b6b, [-0.1, 0.3, 0], [0.055, 0.7, 0.055], [0, 0, -0.5]); p(geos.cil6, 0xffffff, [-0.02, 0.44, 0], [0.057, 0.12, 0.057], [0, 0, -0.5]); p(geos.cil6, 0xff6b6b, [0.22, 0.63, 0], [0.055, 0.32, 0.055], [0, 0, -1.4]); },
  frasco: (g, p) => { p(geos.caixa, 0x63c7a4, [0, 0.32, 0], [0.42, 0.58, 0.26]); p(geos.cil, 0xf5f7fa, [0, 0.68, 0], [0.1, 0.16, 0.1]); p(geos.caixa, 0xf5f7fa, [0.09, 0.78, 0], [0.26, 0.07, 0.1]); p(geos.caixa, 0xfff2b8, [0, 0.32, 0.135], [0.28, 0.28, 0.02]); },
  cesto: (g, p) => { p(geos.copo, 0xf2c94c, [0, 0.3, 0], [0.42, 0.54, 0.42]); for (const y of [0.14, 0.32, 0.56]) p(geos.aro, 0xd9a62a, [0, y, 0], [0.33 + y * 0.17, 0.33 + y * 0.17, 0.1], [Math.PI / 2, 0, 0]); },
};
/** Um objeto da praia, numa malha só. */
export function objetoDaPraia(obj) {
  const g = new THREE.Group();
  FORMAS[obj.forma](g, (geo, cor, pos, esc, rot) => g.add(malha(geo, faceta(cor), { pos, esc, rot, sombra: false })), obj);
  return juntarComCores(g, { sombra: false });
}

/**
 * Os 20 objetos na areia e na água rasa. `alturaEm(x, z)`: o chão. `vitrine`: `{ x, y, z, giro }`, onde o objeto da vez
 * aparece grande, na frente dos latões.
 */
export function lixoDaPraia(alturaEm, vitrine) {
  const g = new THREE.Group();
  g.name = 'lixo-da-praia';
  const sorte = criarSorteio(83);
  const itens = OBJETOS_PRAIA.map((obj) => {
    const naAgua = obj.onde === 'agua';
    const y = naAgua ? -0.12 : alturaEm(obj.x, obj.z);
    const m = objetoDaPraia(obj);
    m.position.set(obj.x, y, obj.z);
    m.rotation.set((sorte() - 0.5) * 0.5, sorte() * 6.28, (sorte() - 0.5) * 0.5);
    m.scale.setScalar(1.25);
    g.add(m);
    return { obj, m, y, naAgua, inclinado: m.rotation.clone() };
  });
  const pedestal = juntarComCores(new THREE.Group().add(
    malha(geos.cil, faceta(0xb59a74), { pos: [0, 0.2, 0], esc: [0.62, 0.4, 0.62] }),
    malha(geos.cil, faceta(0xffe08a), { pos: [0, 0.43, 0], esc: [0.56, 0.06, 0.56] }),
  ));
  pedestal.position.set(vitrine.x, vitrine.y, vitrine.z);
  g.add(pedestal);

  g.userData.atualizar = ({ mascara = 0, atual = null, t = 0 } = {}) => {
    pedestal.visible = atual !== null;
    for (const { obj, m, y, naAgua, inclinado } of itens) {
      m.visible = !((mascara >>> obj.id) & 1);
      if (!m.visible) continue;
      if (obj.id === atual) {
        m.position.set(vitrine.x, vitrine.y + 0.5, vitrine.z);
        m.rotation.set(0, vitrine.giro + Math.sin(t * 1.3) * 0.5, 0);
      } else {
        m.position.set(obj.x, naAgua ? y + Math.sin(t * 1.8 + obj.id) * 0.07 : y, obj.z);
        m.rotation.copy(inclinado);
      }
      m.scale.setScalar(1.25);
    }
  };
  g.userData.atualizar();
  return g;
}

// ------------------------------------------------------------------------------------- 4G — casa da nuvem

/** A casa da nuvem na ceu-4: pavilhão fofo com arco celeste e sinos de vento. */
export function casaDaNuvem({ pronta = false } = {}) {
  const g = new THREE.Group();
  g.name = 'casa-da-nuvem';
  const nuvem = faceta(0xf5f9ff);
  const nuvemSombra = faceta(0xd8e8f8);
  const arco = faceta(0x7cc4f0);
  const madeira = faceta(0xd6ba8c);

  // Nuvens fofas formando as paredes
  for (const [x, y, z, r] of [
    [-2.4, 0.9, -1.6, 1.45], [2.4, 0.9, -1.6, 1.45], [0, 1.0, -2.5, 1.6],
    [-2.7, 0.9, 0.6, 1.25], [2.7, 0.9, 0.6, 1.25],
  ]) {
    g.add(malha(geos.bola, x < 0 ? nuvem : nuvemSombra, { pos: [x, y, z], esc: [r, r * 0.78, r] }));
  }
  // Pilares leves e arco da porta (+z)
  for (const l of [-1, 1]) {
    g.add(malha(geos.cil6, madeira, { pos: [l * 1.4, 1.45, 2.0], esc: [0.22, 2.9, 0.22] }));
  }
  g.add(malha(geos.caixa, arco, { pos: [0, 2.85, 2.0], esc: [3.3, 0.34, 0.38] }));

  if (pronta) {
    // Teto macio de nuvem e sinos de vento coloridos
    g.add(malha(geos.bola, nuvem, { pos: [0, 3.6, -0.4], esc: [3.1, 1.2, 2.8] }));
    g.add(malha(geos.bola, nuvemSombra, { pos: [-1.8, 3.3, 0.2], esc: [1.5, 0.9, 1.4] }));
    g.add(malha(geos.bola, nuvemSombra, { pos: [1.8, 3.3, 0.2], esc: [1.5, 0.9, 1.4] }));
    for (const [x, cor] of [[-0.9, 0xffcf4d], [0, 0x8fd4ff], [0.9, 0xff9ec2]]) {
      g.add(malha(geos.cil6, faceta(cor), { pos: [x, 2.25, 2.0], esc: [0.1, 0.7, 0.1], sombra: false }));
    }
  }
  const cama = caminha(1.35, 0xf2e4b3);
  cama.position.set(0, 0, -0.6);
  g.add(cama);
  return g;
}

/** A nuvem de carona com topo plano, gotas de chuva e pena flutuando ao soltar. */
export function nuvemDeCarona() {
  // `pena` fica solta na cena: quem monta põe as duas.
  const g = new THREE.Group();
  g.name = 'nuvem-de-carona';
  const topo = faceta(0xffffff);
  const baixo = faceta(0xd8e8fb);
  const corpo = new THREE.Group();
  corpo.add(malha(geos.cil, topo, { pos: [0, 0.02, 0], esc: [3.4, 0.9, 3.4], sombra: false }));
  corpo.add(malha(geos.bola, baixo, { pos: [0, -0.75, 0], esc: [2.9, 1.15, 2.9], sombra: false }));
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    corpo.add(malha(geos.bola, i % 2 ? topo : baixo, { pos: [Math.cos(a) * 2.6, -0.3, Math.sin(a) * 2.6], esc: [1.7, 0.95, 1.7], sombra: false }));
  }
  g.add(juntarComCores(corpo, { sombra: false }));
  const matChuva = new THREE.MeshBasicMaterial({ color: 0x7fd4ff, transparent: true, opacity: 0.78 });
  const gotas = [];
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    const r = 1.2 + (i % 3) * 0.7;
    const m = malha(geos.caixa, matChuva, { pos: [Math.cos(a) * r, -4, Math.sin(a) * r], esc: [0.12, 3.2, 0.12], sombra: false });
    m.visible = false;
    g.add(m);
    gotas.push({ m, fase: i * 0.31 });
  }
  const daPena = new THREE.Group();
  daPena.add(malha(geos.caixa, faceta(0xffffff), { esc: [0.07, 0.07, 2.4] }));
  for (const l of [-1, 1]) daPena.add(malha(geos.bola, faceta(l > 0 ? 0xff9d3d : 0xffc24d), { pos: [l * 0.2, 0, 0.25], esc: [0.26, 0.06, 0.95], rot: [0, l * 0.12, 0] }));
  const pena = juntarComCores(daPena, { sombra: false });
  pena.visible = false;

  g.userData.pena = pena;
  g.userData.atualizar = (nuvem, t = 0) => {
    if (!nuvem) { g.visible = false; pena.visible = false; return; }
    g.visible = true;
    g.position.set(nuvem.x, nuvem.y, nuvem.z);
    const chovendo = Boolean(nuvem.chovendo);
    for (const gt of gotas) {
      gt.m.visible = chovendo;
      if (chovendo) gt.m.position.y = -2 - ((t * 14 + gt.fase * 5) % 16);
    }
    if (nuvem.pena) {
      pena.visible = true;
      pena.position.set(nuvem.pena.x, nuvem.pena.y, nuvem.pena.z);
      const f = FAIXAS_DE_VENTO.find(v => v.id === nuvem.pena.faixa);
      pena.rotation.set(Math.sin(t * 5) * 0.25, Math.atan2(f.dx, f.dz) + Math.sin(t * 3) * 0.3, Math.sin(t * 4) * 0.5);
    } else {
      pena.visible = false;
    }
  };
  return g;
}

/** Quantas fitas cada vento tem e o tamanho (m) da caixa em volta da nuvem onde elas passam. */
const FITAS = Object.freeze({ n: 16, meia: 60, faixas: 8 });
const naCaixa = v => ((v % (2 * FITAS.meia)) + 3 * FITAS.meia) % (2 * FITAS.meia) - FITAS.meia;

/**
 * As fitas de vento, em volta da nuvem: cada altura tem a sua cor, e elas voam para onde o vento vai. É o que mostra
 * os quatro rumos sem ela ler nada. `atualizar({ nivel, penas, t, nuvem })`: no Desafio, só os ventos já descobertos.
 */
export function fitasDeVento() {
  const g = new THREE.Group();
  g.name = 'fitas-de-vento';
  const dummy = new THREE.Object3D();
  const grupos = FAIXAS_DE_VENTO.map((f, qual) => {
    // Uma flecha comprida: a ponta, na frente, e a cauda que afina.
    const modelo = new THREE.Group();
    modelo.add(malha(geos.cone, faceta(0xffffff), { pos: [0, 0, 2.6], esc: [0.8, 1.7, 0.22], rot: [Math.PI / 2, 0, 0] }));
    [[1.1, 0.42, 1.5], [-0.5, 0.3, 1.5], [-2.1, 0.17, 1.5]].forEach(([z, larg, comp], i) => modelo.add(malha(geos.caixa, faceta(0xffffff), { pos: [Math.sin(i * 1.9) * 0.14, 0, z], esc: [larg, 0.12, comp] })));
    const { geometry } = juntarComCores(modelo).children[0];
    const m = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial({ color: f.cor, side: THREE.DoubleSide }), FITAS.n);
    m.frustumCulled = false;
    g.add(m);
    const sorte = criarSorteio(311 + qual * 17);
    const fitas = Array.from({ length: FITAS.n }, (_, i) => ({
      ao: sorte() * 2 * FITAS.meia, lado: ((i % FITAS.faixas) + 0.5) * ((2 * FITAS.meia) / FITAS.faixas), dy: (sorte() - 0.5) * 9,
    }));
    return { f, m, fitas };
  });
  g.userData.atualizar = ({ nivel = 'desafio', penas = 0, t = 0, nuvem } = {}) => {
    for (const { f, m, fitas } of grupos) {
      m.visible = Boolean(nuvem) && (nivel !== 'desafio' || Boolean((penas >>> f.bit) & 1));
      if (!m.visible) continue;
      // Ao longo do vento e de lado, em volta da nuvem. As fitas moram no mundo: a nuvem é que passa por elas.
      const aoDaNuvem = nuvem.x * f.dx + nuvem.z * f.dz;
      const ladoDaNuvem = nuvem.x * f.dz - nuvem.z * f.dx;
      fitas.forEach((ft, i) => {
        const ao = naCaixa(ft.ao + t * (VELOCIDADE_VENTO + 5) - aoDaNuvem);
        let lado = naCaixa(ft.lado - ladoDaNuvem);
        // Nenhuma atravessa a nuvem nem o dragão dela.
        if (Math.abs(lado) < 6.5) lado = lado < 0 ? -6.5 : 6.5;
        dummy.position.set(nuvem.x + f.dx * ao + f.dz * lado, (f.min + f.max) / 2 + ft.dy, nuvem.z + f.dz * ao - f.dx * lado);
        dummy.rotation.set(0, Math.atan2(f.dx, f.dz), 0);
        // Some aos poucos na borda da caixa.
        dummy.scale.setScalar(Math.max(0.001, Math.min(1, (FITAS.meia - Math.abs(ao)) / 14)));
        dummy.updateMatrix();
        m.setMatrixAt(i, dummy.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    }
  };
  return g;
}

const VERDE = new THREE.Color(0x58c050);
const SECO = new THREE.Color(0xc9a548);
/** As plantinhas das 5 ilhas do céu: caídas e amareladas com sede; regadas, ficam de pé, verdes e com flor. */
export function plantasDasIlhasDoCeu() {
  const g = new THREE.Group();
  g.name = 'plantas-ilhas-do-ceu';
  const POR_ILHA = 9;
  const n = ILHAS_DO_CEU.length * POR_ILHA;
  const tufo = new THREE.Group();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    tufo.add(malha(geos.folha, faceta(0xffffff), { pos: [Math.sin(a) * 0.34, 0.42, Math.cos(a) * 0.34], esc: [0.2, 0.58, 0.09], rot: [0.6 * Math.cos(a), 0, -0.6 * Math.sin(a)] }));
  }
  const folhas = copias(tufo, n);
  const flor = new THREE.Group();
  for (let i = 0; i < 5; i += 1) flor.add(malha(geos.folha, faceta(0xff8fb8), { pos: [Math.sin(i * 1.257) * 0.17, 1.02, Math.cos(i * 1.257) * 0.17], esc: [0.14, 0.07, 0.14] }));
  flor.add(malha(geos.amassado, faceta(0xffd24d), { pos: [0, 1.06, 0], esc: [0.1, 0.09, 0.1] }));
  const flores = copias(flor, n);
  folhas.count = n;
  g.add(folhas, flores);

  const dummy = new THREE.Object3D();
  let antes = -1;
  g.userData.atualizar = (regadas = 0) => {
    if (regadas === antes) return;
    antes = regadas;
    let nf = 0;
    ILHAS_DO_CEU.forEach((ic, idx) => {
      const ok = Boolean((regadas >>> idx) & 1);
      for (let k = 0; k < POR_ILHA; k += 1) {
        // Um anel perto da borda: longe da casa da `ceu-4` e à vista de quem passa por cima.
        const a = (k / POR_ILHA) * Math.PI * 2 + idx * 0.4;
        const raio = ic.raio * (k % 2 ? 0.78 : 0.62);
        const [x, z] = [ic.x + Math.cos(a) * raio, ic.z + Math.sin(a) * raio];
        dummy.position.set(x, topoDaIlhaDoCeu(ic, x, z), z);
        dummy.rotation.y = a * 3;
        dummy.scale.set(ok ? 1.7 : 1.9, ok ? 1.7 : 0.75, ok ? 1.7 : 1.9);
        dummy.updateMatrix();
        folhas.setMatrixAt(idx * POR_ILHA + k, dummy.matrix);
        folhas.setColorAt(idx * POR_ILHA + k, ok ? VERDE : SECO);
        if (ok) { flores.setMatrixAt(nf, dummy.matrix); nf += 1; }
      }
    });
    folhas.instanceMatrix.needsUpdate = true;
    folhas.instanceColor.needsUpdate = true;
    flores.count = nf;
    flores.visible = nf > 0;
    flores.instanceMatrix.needsUpdate = true;
  };
  return g;
}
