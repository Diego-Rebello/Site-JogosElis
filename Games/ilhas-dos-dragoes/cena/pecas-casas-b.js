// pecas-casas-b.js — as peças da Fase B (Folha, Água e Nuvem). Só primitivas, base em y = 0, porta para +z.

import * as THREE from 'three';
import { criarSorteio } from '../mundo.js';
import { COLUNAS_CANTEIROS, LINHAS_CANTEIROS, RAMPAS, TOTAL_CANTEIROS } from '../casa-folha.js';
import { LATAO_POR_ID, LATOES, OBJETOS_PRAIA } from '../casa-agua.js';
import { juntar, juntarComCores, mat } from './pecas.js';
import { COR_CASAS } from './pecas-casas-a.js';

const C = COR_CASAS;
const geos = {
  caixa: new THREE.BoxGeometry(1, 1, 1),
  cil: new THREE.CylinderGeometry(1, 1, 1, 12),
  cil6: new THREE.CylinderGeometry(1, 1, 1, 6),
  cone: new THREE.ConeGeometry(1, 1, 7),
  bola: new THREE.SphereGeometry(1, 10, 8),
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
  g.add(malha(geos.cone, folhaEscura, { pos: [0, 3.55, 0], esc: [4.25, 1.65, 4.25] }));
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

/** As 3 rampas inclinadas com terra e os 3 potes transparentes embaixo. */
export function bancadaDasRampas() {
  const g = new THREE.Group();
  g.name = 'bancada-das-rampas';
  const passo = 1.95;
  const base = new THREE.Group();
  base.add(malha(geos.caixa, faceta(C.madeira), { pos: [0, 0.55, 0], esc: [6.4, 0.2, 2.1] }));
  for (const l of [-1, 1]) {
    base.add(malha(geos.caixa, faceta(C.madeira), { pos: [l * 2.6, 0.26, 0], esc: [0.35, 0.52, 1.6] }));
  }

  const potes = {};
  const sedimentos = {};
  const gotas = [];
  const matGota = new THREE.MeshBasicMaterial({ color: 0x7fd4ff, transparent: true, opacity: 0.78 });

  RAMPAS.forEach((r, i) => {
    const x = (i - 1) * passo;
    // Rampa inclinada para +z
    const rampa = new THREE.Group();
    rampa.position.set(x, 1.32, -0.18);
    rampa.rotation.x = 0.38;
    rampa.add(malha(geos.caixa, faceta(C.madeiraClara), { pos: [0, 0, 0], esc: [1.35, 0.14, 2.1] }));
    rampa.add(malha(geos.caixa, faceta(0x6e4a2b), { pos: [0, 0.11, 0], esc: [1.2, 0.12, 1.95] }));
    if (r.id === 'folhas') {
      const s = criarSorteio(19);
      for (let k = 0; k < 14; k += 1) {
        rampa.add(malha(geos.caixa, faceta(k % 2 ? 0xc28a3d : 0x9b642c), {
          pos: [(s() - 0.5) * 0.95, 0.19, (s() - 0.5) * 1.6], esc: [0.22, 0.04, 0.16], rot: [0, s() * 3, 0], sombra: false,
        }));
      }
    } else if (r.id === 'plantas') {
      const s = criarSorteio(29);
      for (let k = 0; k < 12; k += 1) {
        rampa.add(malha(geos.cone, faceta(k % 2 ? 0x52a347 : 0x78c857), {
          pos: [(s() - 0.5) * 0.92, 0.34, (s() - 0.5) * 1.55], esc: [0.16, 0.38, 0.16], sombra: false,
        }));
      }
    }
    base.add(rampa);

    // Pote embaixo da ponta da rampa
    const vidro = malha(geos.cil, new THREE.MeshStandardMaterial({ color: 0xe6f6ff, transparent: true, opacity: 0.38, roughness: 0.15 }), {
      pos: [x, 0.95, 1.05], esc: [0.44, 0.72, 0.44], sombra: false,
    });
    g.add(vidro);

    const agua = malha(geos.cil, new THREE.MeshStandardMaterial({ color: CORES_AGUA_POTE[r.id], transparent: true, opacity: 0.85, roughness: 0.18 }), {
      pos: [x, 0.65, 1.05], esc: [0.39, 0.05, 0.39], sombra: false,
    });
    g.add(agua);
    potes[r.id] = agua;

    const sed = malha(geos.cil, faceta(0x5b361a), {
      pos: [x, 0.62, 1.05], esc: [0.38, 0.04, 0.38], sombra: false,
    });
    sed.visible = false;
    g.add(sed);
    sedimentos[r.id] = sed;

    // Gotas de chuva
    for (let k = 0; k < 4; k += 1) {
      const gt = malha(geos.caixa, matGota, { pos: [x + (k - 1.5) * 0.25, 2.5 + k * 0.35, -0.3 + (k % 2) * 0.5], esc: [0.04, 0.28, 0.04], sombra: false });
      gt.visible = false;
      g.add(gt);
      gotas.push({ m: gt, fase: k * 0.45 + i * 0.2, x: gt.position.x, z: gt.position.z });
    }
  });

  g.add(juntarComCores(base));
  g.userData.atualizar = ({ chuva = false, nivel = 0, assentado = false, t = 0 } = {}) => {
    const n = Math.max(0.02, Math.min(1, nivel));
    for (const r of RAMPAS) {
      const agua = potes[r.id];
      const h = 0.04 + n * 0.58;
      agua.visible = nivel > 0.02;
      agua.scale.y = h;
      agua.position.y = 0.6 + h / 2;
      const sed = sedimentos[r.id];
      const hSed = r.sujo * 0.055 * (assentado ? 1 : 0.35);
      sed.visible = nivel > 0.3;
      sed.scale.y = hSed;
      sed.position.y = 0.6 + hSed / 2;
    }
    for (const gt of gotas) {
      gt.m.visible = chuva;
      if (chuva) gt.m.position.y = 1.65 + ((2.6 - ((t * 4.5 + gt.fase) % 2.6)));
    }
  };
  g.userData.atualizar();
  return g;
}

/** Posição local `(lx, lz)` de cada um dos 20 canteiros em frente à casa da folha. */
export function localDoCanteiro(idx) {
  const c = idx % COLUNAS_CANTEIROS;
  const r = Math.floor(idx / COLUNAS_CANTEIROS);
  return { x: -3.0 + c * 2.0, z: 6.2 + r * 1.6 };
}

/** Os 20 canteiros apoiados sobre o relevo atual (`alturaEm(lx, lz)` devolve `{ x, y, z }` no mundo). */
export function canteirosDaFolha(alturaEm) {
  const g = new THREE.Group();
  g.name = 'canteiros-da-folha';
  const matMoldura = faceta(0x7c5335);
  const matTerra = faceta(0x5e3e24);
  const matPlanta = faceta(0x52b848);
  const matFlor = faceta(0xffd24d);
  const matPisca = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.55, depthWrite: false });

  const molduras = new THREE.InstancedMesh(geos.caixa, matMoldura, TOTAL_CANTEIROS);
  const terras = new THREE.InstancedMesh(geos.caixa, matTerra, TOTAL_CANTEIROS);
  const plantas = new THREE.InstancedMesh(geos.cone, matPlanta, TOTAL_CANTEIROS);
  const flores = new THREE.InstancedMesh(geos.bola, matFlor, TOTAL_CANTEIROS);
  const piscas = new THREE.InstancedMesh(geos.caixa, matPisca, TOTAL_CANTEIROS);
  const dummy = new THREE.Object3D();

  const pontos = [];
  for (let i = 0; i < TOTAL_CANTEIROS; i += 1) {
    const loc = localDoCanteiro(i);
    const p = alturaEm(loc.x, loc.z);
    pontos.push(p);
    dummy.position.set(p.x, p.y + 0.08, p.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1.38, 0.16, 1.18);
    dummy.updateMatrix();
    molduras.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, p.y + 0.12, p.z);
    dummy.scale.set(1.18, 0.14, 0.98);
    dummy.updateMatrix();
    terras.setMatrixAt(i, dummy.matrix);
  }
  molduras.receiveShadow = true;
  terras.receiveShadow = true;
  molduras.instanceMatrix.needsUpdate = true;
  terras.instanceMatrix.needsUpdate = true;
  g.add(molduras, terras, plantas, flores, piscas);

  let mascaraAntes = -1;
  let crescidasAntes = null;
  g.userData.atualizar = ({ mascara = 0, crescidas = false, piscar = [], t = 0 } = {}) => {
    if (mascara !== mascaraAntes || crescidas !== crescidasAntes) {
      mascaraAntes = mascara;
      crescidasAntes = crescidas;
      let np = 0;
      let nf = 0;
      for (let i = 0; i < TOTAL_CANTEIROS; i += 1) {
        const tem = crescidas || Boolean((mascara >>> i) & 1);
        if (!tem) continue;
        const p = pontos[i];
        const h = crescidas ? 0.92 : 0.48;
        dummy.position.set(p.x, p.y + 0.18 + h / 2, p.z);
        dummy.scale.set(crescidas ? 0.46 : 0.24, h, crescidas ? 0.46 : 0.24);
        dummy.updateMatrix();
        plantas.setMatrixAt(np, dummy.matrix);
        np += 1;
        if (crescidas) {
          dummy.position.set(p.x, p.y + 0.18 + h + 0.08, p.z);
          dummy.scale.set(0.14, 0.14, 0.14);
          dummy.updateMatrix();
          flores.setMatrixAt(nf, dummy.matrix);
          nf += 1;
        }
      }
      plantas.count = np;
      plantas.visible = np > 0;
      plantas.instanceMatrix.needsUpdate = true;
      flores.count = nf;
      flores.visible = nf > 0;
      flores.instanceMatrix.needsUpdate = true;
    }
    if (piscar.length) {
      matPisca.opacity = 0.28 + 0.26 * Math.sin(t * 5);
      piscar.forEach((idx, k) => {
        const p = pontos[idx];
        dummy.position.set(p.x, p.y + 0.22, p.z);
        dummy.scale.set(1.36, 0.06, 1.16);
        dummy.updateMatrix();
        piscas.setMatrixAt(k, dummy.matrix);
      });
      piscas.count = piscar.length;
      piscas.visible = true;
      piscas.instanceMatrix.needsUpdate = true;
    } else {
      piscas.count = 0;
      piscas.visible = false;
    }
  };
  g.userData.atualizar();
  return g;
}

export { LINHAS_CANTEIROS };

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

/** Os 4 latões coloridos do Brasil, cada um com forma geométrica branca na frente. */
export function latoesDaPraia() {
  const g = new THREE.Group();
  g.name = 'latoes-da-praia';
  const branco = faceta(0xffffff);
  LATOES.forEach((l, i) => {
    const x = (i - 1.5) * 1.15;
    const matLatao = faceta(l.hex);
    g.add(malha(geos.caixa, matLatao, { pos: [x, 0.62, 0], esc: [0.86, 1.24, 0.72] }));
    g.add(malha(geos.caixa, matLatao, { pos: [x, 1.32, 0], esc: [0.96, 0.2, 0.82] }));
    // Símbolo geométrico para nunca depender só da cor
    if (l.simbolo === 'garrafa') g.add(malha(geos.bola, branco, { pos: [x, 0.68, 0.39], esc: [0.16, 0.16, 0.05], sombra: false }));
    else if (l.simbolo === 'lata') g.add(malha(geos.cone, branco, { pos: [x, 0.68, 0.39], esc: [0.18, 0.3, 0.05], sombra: false }));
    else if (l.simbolo === 'caixa') g.add(malha(geos.caixa, branco, { pos: [x, 0.68, 0.39], esc: [0.28, 0.28, 0.06], sombra: false }));
    else g.add(malha(geos.caixa, branco, { pos: [x, 0.68, 0.39], esc: [0.22, 0.22, 0.06], rot: [0, 0, Math.PI / 4], sombra: false }));
  });
  return juntarComCores(g);
}

/** Os 20 objetos na areia e água rasa. `alturaEm(x, z)` devolve `y` do chão/água. */
export function lixoDaPraia(alturaEm) {
  const g = new THREE.Group();
  g.name = 'lixo-da-praia';
  const itens = OBJETOS_PRAIA.map((obj) => {
    const cor = LATAO_POR_ID[obj.material]?.hex ?? 0xffffff;
    const baseY = obj.onde === 'agua' ? 0.18 : Math.max(0, alturaEm(obj.x, obj.z)) + 0.24;
    const m = malha(obj.onde === 'agua' ? geos.bola : geos.caixa, faceta(cor), {
      pos: [obj.x, baseY, obj.z],
      esc: obj.material === 'papel' ? [0.58, 0.32, 0.48] : [0.42, 0.42, 0.42],
      sombra: false,
    });
    g.add(m);
    return { obj, m, baseY };
  });
  const aro = malha(geos.cil, new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.7 }), { esc: [0.68, 0.06, 0.68], sombra: false });
  aro.visible = false;
  g.add(aro);

  g.userData.atualizar = ({ mascara = 0, atual = null, t = 0 } = {}) => {
    let achou = null;
    for (const { obj, m, baseY } of itens) {
      const visivel = !((mascara >>> obj.id) & 1);
      m.visible = visivel;
      if (visivel && obj.onde === 'agua') {
        m.position.y = baseY + Math.sin(t * 2.4 + obj.id) * 0.09;
      }
      if (visivel && obj.id === atual) achou = m;
    }
    aro.visible = Boolean(achou);
    if (achou) {
      aro.position.set(achou.position.x, achou.position.y - 0.12, achou.position.z);
    }
  };
  g.userData.atualizar();
  return g;
}
