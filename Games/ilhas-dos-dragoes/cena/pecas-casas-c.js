// pecas-casas-c.js — as peças da Fase C (Cristal, Lua e os arcos das estrelas).
// Só primitivas, base em y = 0, porta para +z. Nenhuma Light do Three.js é criada aqui.

import * as THREE from 'three';
import { criarSorteio } from '../mundo.js';
import { RUMO_CRISTAL_POR_ID } from '../casa-cristal.js';
import {
  CRUZEIRO_PONTOS, PALITOS_DO_SUL, anguloDosArcos, pontoDoPalito,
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
    // A luz do Sol que entrou: o chão e o fundo claros, à vista pela porta.
    const claro = faceta(0xffe9b0, { emissive: 0xffd27a, emissiveIntensity: 0.6 });
    g.add(malha(geos.cil, claro, { pos: [0, 0.05, 0.4], esc: [2.3, 0.1, 2.0], sombra: false }));
    g.add(malha(geos.caixa, claro, { pos: [0, 1.5, -2.35], esc: [2.9, 2.8, 0.12], sombra: false }));
  } else {
    g.add(malha(geos.cil, faceta(0x282130), { pos: [0, 0.05, 0.4], esc: [2.3, 0.1, 2.0], sombra: false }));
  }
  return g;
}

const LADO_DA_MESA = 3.2;
const LADO_DO_QUADRO = 2.7;
const ALTURA_DO_RAIO = 0.86;
/** O 3D não tem “errado” nem certo: mostra o mesmo tabuleiro do painel, com o norte para o fundo (−z). */
function tampoDaMesa({ tamanho: n, cristais, pedras, porta, entradaLin }, rumos, atingidos, iluminou) {
  const g = new THREE.Group();
  const casa = LADO_DO_QUADRO / n;
  const em = (col, lin) => [((col + 0.5) / n - 0.5) * LADO_DO_QUADRO, ((lin + 0.5) / n - 0.5) * LADO_DO_QUADRO];
  g.add(malha(geos.caixa, faceta(0x5f556e), { pos: [0, 0.2, 0], esc: [LADO_DA_MESA, 0.4, LADO_DA_MESA] }));
  for (let l = 0; l < n; l += 1) {
    for (let c = 0; c < n; c += 1) {
      const [x, z] = em(c, l);
      g.add(malha(geos.caixa, faceta((l + c) % 2 ? 0x8d7fa3 : 0xa598ba), { pos: [x, 0.42, z], esc: [casa * 0.96, 0.05, casa * 0.96] }));
    }
  }
  for (const [c, l] of pedras) {
    const [x, z] = em(c, l);
    g.add(malha(geos.esfera, faceta(0x5a5752), { pos: [x, 0.58, z], esc: [casa * 0.36, 0.34, casa * 0.33], rot: [0, c + l, 0] }));
  }
  // A porta: um arco que acende quando a luz chega.
  const [px, pz] = em(...porta);
  const arco = faceta(iluminou ? 0xfff0a8 : 0xe8dff5, iluminou ? { emissive: 0xffd23f, emissiveIntensity: 0.7 } : {});
  for (const lado of [-1, 1]) g.add(malha(geos.caixa, arco, { pos: [px + lado * casa * 0.34, 0.72, pz], esc: [casa * 0.16, 0.6, casa * 0.2] }));
  g.add(malha(geos.caixa, arco, { pos: [px, 1.06, pz], esc: [casa * 0.9, 0.12, casa * 0.24] }));
  // Por onde o Sol entra, e o N vermelho da bússola.
  const [, ez] = em(0, entradaLin);
  g.add(malha(geos.cone, faceta(0xffc845, { emissive: 0xffa400, emissiveIntensity: 0.5 }), { pos: [-LADO_DO_QUADRO / 2 - 0.12, ALTURA_DO_RAIO, ez], esc: [0.13, 0.26, 0.13], rot: [0, 0, -Math.PI / 2] }));
  g.add(malha(geos.cone, faceta(0xd8353a), { pos: [0, 0.46, -LADO_DO_QUADRO / 2 - 0.13], esc: [0.16, 0.2, 0.08], rot: [-Math.PI / 2, 0, 0] }));
  cristais.forEach(([c, l], i) => {
    const [x, z] = em(c, l);
    const r = RUMO_CRISTAL_POR_ID[rumos[i]] ?? RUMO_CRISTAL_POR_ID.L;
    const tam = Math.hypot(r.dx, r.dy);
    const [sx, sz] = [r.dx / tam, r.dy / tam];
    const vivo = atingidos.includes(i);
    g.add(malha(geos.cil6, faceta(0x7c708e), { pos: [x, 0.56, z], esc: [casa * 0.26, 0.26, casa * 0.26] }));
    g.add(malha(geos.octa, faceta(vivo ? 0xf0c8ff : 0xb98bdc, { emissive: 0x9b5de5, emissiveIntensity: vivo ? 0.75 : 0.2 }), { pos: [x, 0.9, z], esc: [casa * 0.25, 0.3, casa * 0.25] }));
    // O bico branco mostra o rumo, mesmo quando a luz ainda não chegou nele.
    g.add(malha(geos.cone, faceta(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.25 }), {
      pos: [x + sx * casa * 0.36, 0.72, z + sz * casa * 0.36], esc: [casa * 0.12, casa * 0.3, casa * 0.12], rot: [Math.PI / 2, 0, -Math.atan2(sx, sz)],
    }));
  });
  return juntarComCores(g);
}

/** A mesa do caminho da luz: uma malha para o tampo e outra para o raio, refeitas só quando ela mexe num cristal. */
export function mesaDeCristais() {
  const g = new THREE.Group();
  g.name = 'mesa-de-cristais';
  const matRaio = new THREE.MeshBasicMaterial({ color: 0xffb21f });
  const MAX_SEGMENTOS = 96;
  const raio = new THREE.InstancedMesh(geos.caixa, matRaio, MAX_SEGMENTOS);
  raio.frustumCulled = false;
  raio.count = 0;
  g.add(raio);
  let tampo = null;
  let assinatura = '';
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const V = new THREE.Vector3();
  const E = new THREE.Vector3();
  const CIMA = new THREE.Vector3(0, 1, 0);

  g.userData.atualizar = ({ tabuleiro, rumos = [], segmentos = [], atingidos = [], iluminou = false }) => {
    const agora = JSON.stringify([tabuleiro.cristais, tabuleiro.pedras, rumos, iluminou]);
    if (agora === assinatura) return;
    assinatura = agora;
    if (tampo) {
      g.remove(tampo);
      tampo.traverse((m) => { if (m.isMesh) m.geometry.dispose(); });
    }
    tampo = tampoDaMesa(tabuleiro, rumos, atingidos, iluminou);
    g.add(tampo);
    const n = tabuleiro.tamanho;
    const em = v => ((v + 0.5) / n - 0.5) * LADO_DO_QUADRO;
    raio.count = Math.min(MAX_SEGMENTOS, segmentos.length);
    for (let i = 0; i < raio.count; i += 1) {
      const [[c0, l0], [c1, l1]] = segmentos[i];
      const [x0, z0, x1, z1] = [em(c0), em(l0), em(c1), em(l1)];
      Q.setFromAxisAngle(CIMA, Math.atan2(x1 - x0, z1 - z0));
      raio.setMatrixAt(i, M.compose(V.set((x0 + x1) / 2, ALTURA_DO_RAIO, (z0 + z1) / 2), Q, E.set(0.075, 0.075, Math.hypot(x1 - x0, z1 - z0) + 0.05)));
    }
    raio.instanceMatrix.needsUpdate = true;
    matRaio.color.setHex(iluminou ? 0xfff2a0 : 0xffb21f);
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

/** O lampião da obra: aceso, ele estraga o escuro; apagá-lo é o pedido da casa da lua. */
export function lampiaoDaObra() {
  const g = new THREE.Group();
  g.name = 'lampiao-da-obra';
  const corpo = new THREE.Group();
  const ferro = faceta(0x4a4038);
  corpo.add(malha(geos.cil6, ferro, { pos: [0, 0.45, 0], esc: [0.08, 0.9, 0.08] }));
  corpo.add(malha(geos.cil6, ferro, { pos: [0, 0.05, 0], esc: [0.34, 0.1, 0.34] }));
  corpo.add(malha(geos.cil6, ferro, { pos: [0, 0.95, 0], esc: [0.27, 0.09, 0.27] }));
  corpo.add(malha(geos.cone, ferro, { pos: [0, 1.72, 0], esc: [0.33, 0.26, 0.33] }));
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2;
    corpo.add(malha(geos.cil6, ferro, { pos: [Math.sin(a) * 0.23, 1.3, Math.cos(a) * 0.23], esc: [0.025, 0.65, 0.025] }));
  }
  g.add(juntarComCores(corpo));
  const vidro = new THREE.MeshBasicMaterial({ color: 0xffc45a });
  const chama = malha(geos.octa, vidro, { pos: [0, 1.3, 0], esc: [0.17, 0.29, 0.17], sombra: false });
  g.add(chama);
  g.userData.atualizar = ({ aceso, t = 0 }) => {
    vidro.color.setHex(aceso ? 0xffc45a : 0x3a3f4c);
    chama.scale.y = aceso ? 0.29 + Math.sin(t * 11) * 0.03 : 0.12;
  };
  return g;
}

/**
 * Os palitos do Cruzeiro do Sul, desenhados no céu de verdade: ela conta olhando as estrelas, e não um desenho no
 * painel. Uma malha só, refeita quando muda. `marcas`: as 5 linhas de cada palito (Passeio). `marca`: a seta do
 * horizonte, em graus de azimute, ou `null`. `descida`: a linha da ponta até o horizonte.
 */
export function guiaDoCruzeiro() {
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, depthTest: false, transparent: true, side: THREE.DoubleSide });
  const g = new THREE.Mesh(new THREE.BufferGeometry(), material);
  g.name = 'guia-do-cruzeiro';
  g.frustumCulled = false;
  g.renderOrder = 4;
  const R = 1900;
  const dir = ({ x, y, z }) => new THREE.Vector3(x, y, z).normalize();
  const pe = dir(CRUZEIRO_PONTOS[0]);
  const polo = dir(pontoDoPalito(PALITOS_DO_SUL));
  const noAzimute = (graus, elevacao) => {
    const a = (graus * Math.PI) / 180;
    const e = (elevacao * Math.PI) / 180;
    return new THREE.Vector3(Math.cos(e) * Math.sin(a), Math.sin(e), -Math.cos(e) * Math.cos(a));
  };
  let assinatura = '';
  g.userData.atualizar = ({ palitos = 0, marcas = false, marca = null, descida = false, centro }) => {
    g.position.set(centro.x, 0, centro.z);
    const agora = `${palitos}:${marcas}:${marca}:${descida}`;
    if (agora === assinatura) return;
    assinatura = agora;
    const pos = [];
    const cores = [];
    const tri = (cor, ...pontos) => {
      const c = new THREE.Color(cor);
      for (const p of pontos) { pos.push(p.x * R, p.y * R, p.z * R); cores.push(c.r, c.g, c.b); }
    };
    const traco = (a, b, largura, cor) => {
      const lado = new THREE.Vector3().subVectors(b, a).cross(a).normalize().multiplyScalar(largura / 2);
      const [a1, a2, b1, b2] = [a.clone().add(lado), a.clone().sub(lado), b.clone().add(lado), b.clone().sub(lado)];
      tri(cor, a1, a2, b1, a2, b2, b1);
    };
    // O ponto a `n` palitos do pé, na mesma reta em que o polo é calculado.
    const em = n => dir(pontoDoPalito(n));
    if (marcas) {
      const lado = new THREE.Vector3().subVectors(polo, pe).cross(pe).normalize().multiplyScalar(0.017);
      for (let k = 1; k <= 4; k += 1) traco(em(k).add(lado), em(k).sub(lado), 0.0035, 0x9cc4ff);
    }
    for (let k = 0; k < palitos; k += 1) {
      const ate = Math.min(palitos, k + 1);
      traco(em(k + 0.05), em(ate - 0.05), 0.0085, ate - k < 1 ? 0xff9b3f : 0xffd23f);
    }
    if (palitos >= PALITOS_DO_SUL) {
      const lado = new THREE.Vector3(0, 1, 0).cross(polo).normalize();
      const cima = new THREE.Vector3().crossVectors(polo, lado);
      const noAnel = (a, r) => polo.clone().addScaledVector(lado, Math.cos(a) * r).addScaledVector(cima, Math.sin(a) * r);
      for (let i = 0; i < 20; i += 1) {
        const [a, b] = [(i / 20) * Math.PI * 2, ((i + 1) / 20) * Math.PI * 2];
        tri(0xffe680, noAnel(a, 0.013), noAnel(a, 0.017), noAnel(b, 0.013), noAnel(a, 0.017), noAnel(b, 0.017), noAnel(b, 0.013));
      }
      if (descida) for (const e of [3.6, 2.7, 1.8]) traco(noAzimute(180.33, e), noAzimute(180.33, e - 0.5), 0.004, 0xffe680);
    }
    if (marca !== null) {
      // Uma seta apontando para o horizonte, com haste: dá para ver se ela está embaixo do anel.
      tri(0xff8a3a, noAzimute(marca, 0.6), noAzimute(marca - 1.3, 2.6), noAzimute(marca + 1.3, 2.6));
      traco(noAzimute(marca, 2.5), noAzimute(marca, 4), 0.012, 0xff8a3a);
    }
    g.geometry.dispose();
    g.geometry = new THREE.BufferGeometry();
    g.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.geometry.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3));
  };
  return g;
}

/**
 * Os arcos das estrelas da foto longa (EXATAMENTE 2 chamadas de desenho!):
 * 1 `LineSegments` com 41 arcos concêntricos centrados em `pontoDoPalito(4.5)`, 5 deles os do próprio Cruzeiro, + 1 anel
 * marcando o ponto que não gira.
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

  const numArcos = 41;
  const passosPorArco = 28;
  const totalSegs = numArcos * passosPorArco;
  const posicoes = new Float32Array(totalSegs * 6);
  const cores = new Float32Array(totalSegs * 6);
  const sorteio = criarSorteio(40901);

  const infoArcos = [];
  // Os 5 primeiros saem de onde o Cruzeiro está no céu: ela reconhece as estrelas dela dentro da foto.
  for (const p of CRUZEIRO_PONTOS) {
    const d = new THREE.Vector3(p.x, p.y, p.z).normalize();
    d.multiplyScalar(2050 / d.dot(poloDir)).sub(base);
    infoArcos.push({ raio: d.length(), ang0: Math.atan2(d.dot(v), d.dot(u)), tom: 1, cruz: true });
  }
  for (let i = 0; i < numArcos - 5; i += 1) {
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
      const { raio, ang0, tom, cruz = false } = infoArcos[i];
      const azul = tom * (cruz ? 0.45 : 0.85);
      for (let s = 0; s < passosPorArco; s += 1) {
        const a0 = ang0 + (s / passosPorArco) * abertura;
        const a1 = ang0 + ((s + 1) / passosPorArco) * abertura;
        p0.copy(base).addScaledVector(u, Math.cos(a0) * raio).addScaledVector(v, Math.sin(a0) * raio);
        p1.copy(base).addScaledVector(u, Math.cos(a1) * raio).addScaledVector(v, Math.sin(a1) * raio);
        posicoes.set([p0.x, p0.y, p0.z, p1.x, p1.y, p1.z], idx * 6);
        cores.set([tom, tom * 0.96, azul, tom, tom * 0.96, azul], idx * 6);
        idx += 1;
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
    geo.setDrawRange(0, idx * 2);
  };

  return g;
}
