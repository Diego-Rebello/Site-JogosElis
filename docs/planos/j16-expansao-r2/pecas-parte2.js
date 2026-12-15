// pecas-parte2.js — as peças novas da Parte 2 (só primitivas, como cena/pecas.js e cena/pecas-ilha.js).
// Cada fábrica devolve um THREE.Group com a base em y = 0, salvo onde o comentário diz outra coisa.
// O jogo copia este arquivo para Games/ilhas-dos-dragoes/cena/pecas-parte2.js trocando só os imports.

import * as THREE from 'three';
import { coral, mat, rocha } from '../../../Games/ilhas-dos-dragoes/cena/pecas.js';
import { discoNoChao, ovoDaEspecie } from '../../../Games/ilhas-dos-dragoes/cena/pecas-ilha.js';

export const COR_PARTE2 = Object.freeze({
  cano: 0xf4f1e8, boia: 0xff7a2e, base: 0xe9e2cf, bolha: 0xdffbff,
  basalto: 0x3a3230, basaltoClaro: 0x5a504c, escuro: 0x0d0b0b,
  gelo: 0xb7ecff, palha: 0xdcb45f, palhaEscura: 0xb08a3e, palhaClara: 0xf0d58c,
  gafanhoto: 0x7cc242, gafanhotoEscuro: 0x4f8f2a,
  areiaMexida: 0x3b3431, casca: 0xfbf7ee, luar: 0xdfe9ff,
});
const CORES_CORAL = [0xff7a8a, 0xffa64d, 0xb56bff, 0xff5f9e, 0xffd166];

function malha(geo, material, { pos = [0, 0, 0], esc = [1, 1, 1], rot = [0, 0, 0], sombra = true } = {}) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(...pos);
  m.scale.set(...esc);
  m.rotation.set(...rot);
  m.castShadow = sombra;
  m.receiveShadow = true;
  return m;
}

// ---- Capítulo 4 ----

/**
 * Uma muda de coral: um pedacinho de coral colorido num pino branco (como os do Coral Vivo).
 * Uns 45 cm de altura: no fundo, a 2–6 m, ela é vista de cima pela água.
 */
export function mudaDeCoral(i = 0) {
  const g = new THREE.Group();
  g.name = 'muda-de-coral';
  g.add(malha(new THREE.CylinderGeometry(0.09, 0.12, 0.22, 8), mat(COR_PARTE2.base), { pos: [0, 0.11, 0] }));
  const c = coral(CORES_CORAL[i % CORES_CORAL.length], i % 3);
  c.scale.setScalar(0.32);
  c.position.y = 0.2;
  g.add(c);
  return g;
}

/**
 * O berçário de corais do dragão-d'água (o “viveiro”): duas mesas de cano branco no fundo raso, com
 * mudas em fila, e 4 boias laranja na superfície para achar de cima. Base no fundo (y = 0 do grupo);
 * `fundo`: a profundidade ali (m, positiva), para as boias ficarem no nível do mar.
 */
export function viveiroDeCorais({ fundo = 3, mudas = 12 } = {}) {
  const g = new THREE.Group();
  g.name = 'viveiro-de-corais';
  const cano = mat(COR_PARTE2.cano, { roughness: 0.5 });
  const L = 3.2;
  const W = 1.2;
  const H = 0.8;
  for (const ox of [-1, 1]) {
    const mesa = new THREE.Group();
    mesa.position.x = ox * 0.95;
    for (const [x, z] of [[-W / 2, -L / 2], [W / 2, -L / 2], [-W / 2, L / 2], [W / 2, L / 2]]) {
      mesa.add(malha(new THREE.CylinderGeometry(0.05, 0.05, H, 6), cano, { pos: [x * 0.6, H / 2, z] }));
    }
    for (const x of [-W / 2, 0, W / 2]) {
      mesa.add(malha(new THREE.CylinderGeometry(0.045, 0.045, L, 6), cano, { pos: [x * 0.6, H, 0], rot: [Math.PI / 2, 0, 0] }));
    }
    for (const z of [-L / 2, L / 2]) {
      mesa.add(malha(new THREE.CylinderGeometry(0.045, 0.045, W * 0.6, 6), cano, { pos: [0, H, z], rot: [0, 0, Math.PI / 2] }));
    }
    g.add(mesa);
  }
  for (let i = 0; i < mudas; i += 1) {
    const m = mudaDeCoral(i);
    const lado = i % 2 ? 1 : -1;
    const fila = Math.floor(i / 2);
    m.position.set(lado * 0.95, H + 0.02, -L / 2 + 0.35 + fila * ((L - 0.7) / Math.max(1, Math.ceil(mudas / 2) - 1)));
    m.scale.setScalar(1.3);
    g.add(m);
  }
  const boia = mat(COR_PARTE2.boia, { roughness: 0.45 });
  for (const [x, z] of [[-1.7, -1.9], [1.7, -1.9], [-1.7, 1.9], [1.7, 1.9]]) {
    g.add(malha(new THREE.SphereGeometry(0.28, 12, 8), boia, { pos: [x, fundo + 0.05, z], esc: [1, 0.75, 1] }));
    g.add(malha(new THREE.CylinderGeometry(0.015, 0.015, fundo, 4), cano, { pos: [x, fundo / 2, z], sombra: false }));
  }
  return g;
}

/**
 * Uma coluna de bolhinhas que sobe do fundo até a superfície: marca de longe as pedras onde as mudas
 * pegam. `altura`: a profundidade (m). Base no fundo.
 */
export function colunaDeBolhas(altura = 4, semente = 0) {
  const g = new THREE.Group();
  g.name = 'bolhas';
  const m = new THREE.MeshStandardMaterial({ color: COR_PARTE2.bolha, transparent: true, opacity: 0.75, roughness: 0.1, depthWrite: false });
  const n = Math.max(6, Math.round(altura * 3));
  for (let i = 0; i < n; i += 1) {
    const t = (i + 0.5) / n;
    const r = 0.05 + ((i * 7 + semente) % 5) * 0.018;
    const b = malha(new THREE.SphereGeometry(1, 8, 6), m, { pos: [Math.sin(i * 2.3 + semente) * 0.18, t * altura, Math.cos(i * 1.7 + semente) * 0.18], esc: [r, r, r], sombra: false });
    g.add(b);
  }
  // o “chiado” na superfície: um anel de espuma
  const anel = new THREE.Mesh(new THREE.RingGeometry(1.3, 2.1, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false }));
  anel.rotation.x = -Math.PI / 2;
  anel.position.y = altura + 0.6; // acima das ondinhas do mar do jogo (a crista chega a 0,52 m, cena/agua.js)
  anel.renderOrder = 6;
  g.add(anel);
  const miolo = new THREE.Mesh(new THREE.CircleGeometry(0.8, 18), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }));
  miolo.rotation.x = -Math.PI / 2;
  miolo.position.y = altura + 0.61;
  miolo.renderOrder = 6;
  g.add(miolo);
  return g;
}

/** A pedra do recife onde a muda se prende: basalto chato, com a muda em cima se `comMuda`. */
export function pedraDoRecife({ comMuda = false, i = 0 } = {}) {
  const g = new THREE.Group();
  g.name = 'pedra-do-recife';
  const p = rocha(COR_PARTE2.basaltoClaro);
  p.scale.set(1.3, 0.55, 1.1);
  g.add(p);
  if (comMuda) {
    const m = mudaDeCoral(i);
    m.scale.setScalar(2.4);
    m.position.y = 0.45;
    g.add(m);
    const c2 = coral(CORES_CORAL[(i + 2) % CORES_CORAL.length], (i + 1) % 3);
    c2.scale.setScalar(0.7);
    c2.position.set(0.7, 0.3, 0.35);
    g.add(c2);
  }
  return g;
}

/**
 * A piscina natural: um anel de basalto (uma mureta contínua e pedras grandes por cima, de +0,3 a +0,9 m
 * acima do mar) com fundo de areia clara, corais e algas. A água é o próprio mar. O relevo embaixo é o
 * lajedo de ilha-parte2.js (a −1 m). `y0`: a altura do grupo no mundo (as pedras usam alturas do mundo);
 * `relevo(dx, dz)`: o chão relativo ao centro. NÃO girar.
 */
export function piscinaNatural({ raio = 6, y0 = -1, relevo = () => 0 } = {}) {
  const g = new THREE.Group();
  g.name = 'piscina-natural';
  const doMundo = y => y - y0;
  g.add(discoNoChao(raio + 0.4, 40, 0xe9dcb0, relevo, { acima: 0.1, irregular: 0.1, semente: 5 }));
  const escura = mat(COR_PARTE2.basalto, { flatShading: true });
  const clara = mat(COR_PARTE2.basaltoClaro, { flatShading: true });
  const musgo = mat(0x4f8a3c, { flatShading: true });
  const mureta = malha(new THREE.TorusGeometry(raio + 0.6, 1, 7, 48), escura, { pos: [0, doMundo(-0.35), 0], rot: [Math.PI / 2, 0, 0], esc: [1, 1, 0.75] });
  g.add(mureta);
  const n = 30;
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2 + Math.sin(i * 3.1) * 0.05;
    const r = raio + 0.5 + Math.sin(i * 1.9) * 0.35;
    const s = 0.75 + ((i * 5) % 7) * 0.09;
    const topo = 0.3 + ((i * 3) % 5) * 0.15;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    g.add(malha(new THREE.DodecahedronGeometry(1, 0), i % 3 ? escura : clara, { pos: [x, doMundo(topo - s * 0.7), z], esc: [s * 1.25, s * 0.85, s], rot: [i, i * 0.7, 0] }));
    if (i % 4 === 0) g.add(malha(new THREE.SphereGeometry(1, 8, 5), musgo, { pos: [x, doMundo(topo - 0.08), z], esc: [s * 0.6, 0.12, s * 0.5], sombra: false }));
  }
  for (let i = 0; i < 7; i += 1) {
    const a = i * 0.9 + 0.4;
    const r = raio * (0.3 + (i % 3) * 0.2);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const c = coral(CORES_CORAL[i % CORES_CORAL.length], i % 3);
    c.scale.setScalar(0.45);
    c.position.set(x, relevo(x, z) + 0.08, z);
    g.add(c);
  }
  return g;
}

// ---- Capítulo 5 ----

/** Um gafanhoto: uns 40 cm (no tamanho dos bichos do jogo), verde, pernas de trás grandes. */
export function gafanhoto() {
  const g = new THREE.Group();
  g.name = 'gafanhoto';
  const verde = mat(COR_PARTE2.gafanhoto, { flatShading: true });
  const escuro = mat(COR_PARTE2.gafanhotoEscuro, { flatShading: true });
  const olho = mat(0x2a2320);
  g.add(malha(new THREE.CapsuleGeometry(0.06, 0.26, 4, 8), verde, { pos: [0, 0.12, 0], rot: [Math.PI / 2, 0, 0] }));
  g.add(malha(new THREE.SphereGeometry(0.075, 10, 8), verde, { pos: [0, 0.16, 0.2], esc: [1, 1.1, 1.05] }));
  for (const l of [1, -1]) {
    g.add(malha(new THREE.SphereGeometry(0.026, 8, 6), olho, { pos: [l * 0.055, 0.2, 0.24] }));
    // asas (por cima, um pouco mais escuras)
    g.add(malha(new THREE.BoxGeometry(0.05, 0.012, 0.28), escuro, { pos: [l * 0.035, 0.18, -0.03], rot: [0.08, 0, l * 0.3] }));
    // perna de trás: coxa grossa para cima e canela para baixo
    g.add(malha(new THREE.CapsuleGeometry(0.025, 0.2, 3, 6), verde, { pos: [l * 0.08, 0.17, -0.07], rot: [-0.9, 0, l * 0.25] }));
    g.add(malha(new THREE.CylinderGeometry(0.01, 0.012, 0.2, 5), escuro, { pos: [l * 0.1, 0.1, -0.17], rot: [0.75, 0, 0] }));
    for (const z of [0.1, 0.02]) {
      g.add(malha(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 4), escuro, { pos: [l * 0.06, 0.05, z], rot: [0, 0, l * 0.6], sombra: false }));
    }
    // antenas
    g.add(malha(new THREE.CylinderGeometry(0.005, 0.005, 0.22, 4), escuro, { pos: [l * 0.04, 0.27, 0.32], rot: [0.9, 0, l * 0.3], sombra: false }));
  }
  return g;
}

/** A nuvenzinha de gafanhotos que o Canto traz: `n` gafanhotos num bolo de `raio` m, uns pulando. */
export function nuvemDeGafanhotos(n = 7, raio = 1.6) {
  const g = new THREE.Group();
  g.name = 'gafanhotos';
  for (let i = 0; i < n; i += 1) {
    const a = i * 2.4;
    const r = raio * (0.3 + ((i * 3) % 5) / 6);
    const q = gafanhoto();
    q.position.set(Math.cos(a) * r, (i % 3) * 0.35, Math.sin(a) * r);
    q.rotation.y = a + 1;
    g.add(q);
  }
  return g;
}

/**
 * A boca do tubo de lava: um arco de basalto que sai da encosta e o escuro do túnel lá dentro.
 * O túnel vai para −z do grupo (para dentro do morro); a boca olha para +z. Gire com rotation.y.
 * `largura`: o vão (m). Ela precisa caber andando: o dragão adulto tem uns 2,4 m de altura.
 */
export function bocaDoTubo({ largura = 6, comprimento = 9 } = {}) {
  const g = new THREE.Group();
  g.name = 'tubo-de-lava';
  const R = largura / 2;
  const pedra = mat(COR_PARTE2.basalto, { flatShading: true });
  const clara = mat(COR_PARTE2.basaltoClaro, { flatShading: true });
  // o arco da boca (meio toro) e o teto do túnel (meio cilindro, visto por dentro)
  g.add(malha(new THREE.TorusGeometry(R + 0.4, 0.9, 6, 16, Math.PI), pedra, { pos: [0, 0, 0.2], esc: [1, 1.05, 1.2] }));
  // DoubleSide: por dentro é o teto do túnel; por fora, o lombo de pedra que sai da encosta
  const teto = malha(new THREE.CylinderGeometry(R, R, comprimento, 18, 1, true, Math.PI / 2, Math.PI), mat(0x2b2523, { side: THREE.DoubleSide, flatShading: true }), { pos: [0, 0, -comprimento / 2], rot: [Math.PI / 2, 0, 0] });
  g.add(teto);
  // o fundo do túnel some no escuro
  g.add(malha(new THREE.CircleGeometry(R, 18, 0, Math.PI), new THREE.MeshBasicMaterial({ color: COR_PARTE2.escuro }), { pos: [0, 0, -comprimento + 0.05], sombra: false }));
  g.add(malha(new THREE.PlaneGeometry(largura, comprimento), mat(0x231e1d), { pos: [0, 0.05, -comprimento / 2], rot: [-Math.PI / 2, 0, 0], sombra: false }));
  // o escuro que vai fechando lá dentro: 3 véus pretos cada vez mais fechados
  [[2.5, 0.35], [4.5, 0.6], [6.5, 0.85]].forEach(([z, op]) => {
    const veu = new THREE.Mesh(new THREE.CircleGeometry(R, 18, 0, Math.PI), new THREE.MeshBasicMaterial({ color: COR_PARTE2.escuro, transparent: true, opacity: op, depthWrite: false }));
    veu.position.z = -z;
    veu.renderOrder = 4;
    g.add(veu);
  });
  // as “estalactites de lava” no teto (a lava que pingou e endureceu) e pedras soltas na entrada
  for (let i = 0; i < 9; i += 1) {
    const a = 0.35 + (i / 8) * (Math.PI - 0.7);
    g.add(malha(new THREE.ConeGeometry(0.12, 0.45, 5), clara, { pos: [Math.cos(a) * (R - 0.15), Math.sin(a) * (R - 0.15) - 0.15, -1.5 - (i % 4) * 1.6], rot: [Math.PI, 0, 0], sombra: false }));
  }
  for (const [x, z, s] of [[-R - 1.2, 1.4, 0.8], [R + 1.4, 1.1, 1], [R + 0.4, 2.4, 0.55], [-R + 0.2, 2.6, 0.45]]) {
    const r = rocha(COR_PARTE2.basalto);
    r.position.set(x, 0, z);
    r.scale.setScalar(s);
    g.add(r);
  }
  return g;
}

// ---- Capítulo 6 ----

/** Um fardo de palha (o capim seco amarrado): uns 1,1 × 0,6 × 0,6 m. */
export function fardoDePalha() {
  const g = new THREE.Group();
  g.name = 'fardo-de-palha';
  const palha = mat(COR_PARTE2.palha, { flatShading: true });
  const corda = mat(COR_PARTE2.palhaEscura);
  g.add(malha(new THREE.BoxGeometry(1.1, 0.6, 0.6, 3, 2, 2), palha, { pos: [0, 0.3, 0] }));
  for (const x of [-0.3, 0.3]) {
    g.add(malha(new THREE.BoxGeometry(0.06, 0.63, 0.63), corda, { pos: [x, 0.3, 0] }));
  }
  const fios = mat(COR_PARTE2.palhaClara);
  for (let i = 0; i < 10; i += 1) {
    g.add(malha(new THREE.BoxGeometry(0.02, 0.02, 0.22), fios, { pos: [-0.56 + (i % 2) * 1.12, 0.1 + i * 0.045, ((i * 7) % 5) * 0.1 - 0.2], rot: [0, (i % 3) * 0.6, 0.4], sombra: false }));
  }
  return g;
}

/** Um tufo de capim seco (de onde vem a palha). */
export function capimSeco() {
  const g = new THREE.Group();
  g.name = 'capim-seco';
  const cores = [COR_PARTE2.palha, COR_PARTE2.palhaClara, COR_PARTE2.palhaEscura];
  for (let i = 0; i < 9; i += 1) {
    const a = i * 0.7;
    const h = 0.7 + (i % 4) * 0.18;
    g.add(malha(new THREE.ConeGeometry(0.05, h, 4), mat(cores[i % 3], { flatShading: true }), { pos: [Math.cos(a) * 0.12, h / 2, Math.sin(a) * 0.12], rot: [Math.sin(a) * 0.35, 0, Math.cos(a) * 0.35], sombra: false }));
  }
  return g;
}

/** Um bloco de gelo dos Picos, igual ao que ela carrega (tela.js: Box 0,56 × 0,46 × 0,56). */
export function blocoDeGelo() {
  const m = new THREE.MeshStandardMaterial({ color: COR_PARTE2.gelo, transparent: true, opacity: 0.86, roughness: 0.15 });
  const b = malha(new THREE.BoxGeometry(0.56, 0.46, 0.56), m, { pos: [0, 0.23, 0] });
  const g = new THREE.Group();
  g.name = 'bloco-de-gelo';
  g.add(b);
  return g;
}

/**
 * A casinha de gelo: uma cova rasa com borda de pedra, o ovo do gelo no meio, os `blocos` de gelo em
 * volta dele e, se `palha`, um telhado de palha em cone com uma portinha virada para +z.
 * Sem palha: os blocos à mostra, pingando (o sol derrete). `relevo(dx, dz)` como no berçário. NÃO girar
 * o grupo: use `giro` (rotation.y da porta).
 */
export function casinhaDeGelo({ raio = 2, blocos = 4, palha = true, giro = 0, ovo = true, relevo = () => 0 } = {}) {
  const g = new THREE.Group();
  g.name = 'casinha-de-gelo';
  const R = raio;
  const girar = (x, z) => [x * Math.cos(giro) + z * Math.sin(giro), -x * Math.sin(giro) + z * Math.cos(giro)];
  g.add(discoNoChao(R + 0.2, 28, 0x4a3d33, relevo, { acima: 0.05 }));
  const pedra = mat(COR_PARTE2.basaltoClaro, { flatShading: true });
  for (let i = 0; i < 18; i += 1) {
    const a = (i / 18) * Math.PI * 2;
    const x = Math.cos(a) * (R + 0.25);
    const z = Math.sin(a) * (R + 0.25);
    g.add(malha(new THREE.DodecahedronGeometry(0.2 + (i % 3) * 0.05, 0), pedra, { pos: [x, relevo(x, z) + 0.08, z], rot: [i, i * 0.6, 0] }));
  }
  if (ovo) {
    const o = ovoDaEspecie('gelo', 0.95);
    o.position.set(0, relevo(0, 0) + 0.02, 0);
    g.add(o);
  }
  for (let i = 0; i < blocos; i += 1) {
    const a = (i / blocos) * Math.PI * 2 + 0.4;
    const [x, z] = [Math.cos(a) * 0.95, Math.sin(a) * 0.95];
    const b = blocoDeGelo();
    b.position.set(x, relevo(x, z), z);
    b.rotation.y = -a;
    g.add(b);
  }
  if (palha) {
    // o telhado de palha em 3 camadas (como um palheiro), com o vão da porta virado para o giro
    const palhaA = mat(COR_PARTE2.palha, { side: THREE.DoubleSide });
    const palhaB = mat(COR_PARTE2.palhaClara, { side: THREE.DoubleSide });
    const escura = mat(COR_PARTE2.palhaEscura, { side: THREE.DoubleSide });
    const y0 = relevo(0, 0);
    const arco = Math.PI * 2 - 1.0;
    const inicio = giro + 0.5; // CylinderGeometry: theta = 0 é +z; o vão fica centrado no giro
    const camadas = [
      [R + 0.1, R + 0.65, 1.1, 0.55, palhaA], // [raio de cima, raio de baixo, altura, y do meio, material]
      [R - 0.5, R + 0.3, 1.0, 1.45, palhaB],
      [0.25, R - 0.3, 1.1, 2.3, palhaA],
    ];
    for (const [rc, rb, h, ym, m] of camadas) {
      g.add(malha(new THREE.CylinderGeometry(rc, rb, h, 22, 2, true, inicio, arco), m, { pos: [0, y0 + ym, 0] }));
      g.add(malha(new THREE.CylinderGeometry(rb + 0.02, rb + 0.06, 0.12, 22, 1, true, inicio, arco), escura, { pos: [0, y0 + ym - h / 2 + 0.04, 0], sombra: false }));
    }
    g.add(malha(new THREE.ConeGeometry(0.3, 0.45, 8), escura, { pos: [0, y0 + 2.95, 0] }));
    // a porta: dois esteios de madeira e a verga, e o escuro lá dentro
    const madeira = mat(0x7a5232);
    const [pdx, pdz] = girar(0, R + 0.45);
    for (const l of [-1, 1]) {
      const [x, z] = girar(l * 0.62, R + 0.45);
      g.add(malha(new THREE.BoxGeometry(0.14, 1.25, 0.14), madeira, { pos: [x, y0 + 0.62, z], rot: [0, giro, 0] }));
    }
    g.add(malha(new THREE.BoxGeometry(1.5, 0.14, 0.16), madeira, { pos: [pdx, y0 + 1.25, pdz], rot: [0, giro, 0] }));
  } else {
    // os pinguinhos do gelo derretendo
    const pingo = new THREE.MeshStandardMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.8, depthWrite: false });
    for (let i = 0; i < blocos; i += 1) {
      const a = (i / blocos) * Math.PI * 2 + 0.4;
      g.add(malha(new THREE.CircleGeometry(0.34, 12), pingo, { pos: [Math.cos(a) * 1.25, relevo(Math.cos(a) * 1.25, Math.sin(a) * 1.25) + 0.03, Math.sin(a) * 1.25], rot: [-Math.PI / 2, 0, 0], sombra: false }));
    }
  }
  return g;
}

// ---- Capítulo 7 ----

/**
 * O ninho da tartaruga: a cova na areia com os ovos (bolinhas brancas, de pingue-pongue) e o monte de
 * areia mexida. `aberto`: os ovos à mostra (ela está botando); fechado: só o monte. NÃO girar.
 */
export function ninhoDeTartaruga({ aberto = true, ovos = 14, relevo = () => 0 } = {}) {
  const g = new THREE.Group();
  g.name = 'ninho-de-tartaruga';
  g.add(discoNoChao(1.3, 24, COR_PARTE2.areiaMexida, relevo, { acima: 0.06, irregular: 0.18, semente: 3 }));
  if (aberto) {
    const casca = mat(COR_PARTE2.casca, { roughness: 0.4 });
    for (let i = 0; i < ovos; i += 1) {
      const a = i * 2.4;
      const r = 0.12 + (i % 5) * 0.07;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      g.add(malha(new THREE.SphereGeometry(0.11, 10, 8), casca, { pos: [x, relevo(x, z) + 0.04 + (i % 3) * 0.06, z] }));
    }
  } else {
    g.add(malha(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(COR_PARTE2.areiaMexida, { flatShading: true }), { pos: [0, relevo(0, 0), 0], esc: [1.1, 0.25, 1.1] }));
  }
  return g;
}

/**
 * O rastro da tartaruga na areia: duas fileiras de marcas de nadadeira, do mar (−z do grupo) até o
 * ninho (z = 0). `comprimento` em m. Gire com rotation.y para apontar do mar ao ninho.
 */
export function rastroDeTartaruga(comprimento = 10, relevo = () => 0, giro = 0) {
  const g = new THREE.Group();
  g.name = 'rastro';
  const m = new THREE.MeshBasicMaterial({ color: 0x241e1c, transparent: true, opacity: 0.55, depthWrite: false });
  const geo = new THREE.PlaneGeometry(0.42, 0.16);
  for (let d = 0.8; d < comprimento; d += 0.55) {
    for (const l of [1, -1]) {
      const lx = l * 0.55;
      const lz = -d + (l > 0 ? 0.25 : 0);
      const x = lx * Math.cos(giro) + lz * Math.sin(giro);
      const z = -lx * Math.sin(giro) + lz * Math.cos(giro);
      const marca = new THREE.Mesh(geo, m);
      marca.rotation.set(-Math.PI / 2, 0, giro + l * 0.5);
      marca.position.set(x, relevo(x, z) + 0.08, z);
      g.add(marca);
    }
  }
  return g;
}

/**
 * O caminho de luz no mar: o brilho do dragão-lua (e da Lua cheia) que as tartaruguinhas seguem.
 * Uma faixa que começa em z = 0 (na praia) e vai até −`comprimento` (para o mar). Fica em y = 0,05.
 */
export function caminhoDeLuz(comprimento = 40, largura = 5) {
  const g = new THREE.Group();
  g.name = 'caminho-de-luz';
  // a faixa some nas bordas e nas pontas (sem retângulo duro) e tem riscos de brilho nas ondinhas
  const W = 64;
  const H = 256;
  const tela = document.createElement('canvas');
  tela.width = W;
  tela.height = H;
  const ctx = tela.getContext('2d');
  const img = ctx.createImageData(W, H);
  // riscos deitados de brilho, como o reflexo da Lua que o mar do jogo já desenha
  let semente = 7;
  const sorte = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647; };
  for (let k = 0; k < 900; k += 1) {
    const v = sorte(); // 0 = longe, 1 = perto
    const u = (sorte() * 2 - 1) * (0.35 + 0.45 * v);
    const ponta = Math.min(1, v / 0.3) * Math.min(1, (1 - v) / 0.1);
    const forca = ponta * Math.exp(-((u / (0.3 + 0.3 * v)) ** 2));
    const cx = Math.round((u * 0.5 + 0.5) * (W - 1));
    const cy = Math.round(v * (H - 1));
    const meia = 1 + Math.round(sorte() * 5 * (0.4 + v));
    for (let x = cx - meia; x <= cx + meia; x += 1) {
      if (x < 0 || x >= W) continue;
      const i = (cy * W + x) * 4;
      img.data[i] = 255;
      img.data[i + 1] = 248;
      img.data[i + 2] = 222;
      img.data[i + 3] = Math.min(255, img.data[i + 3] + Math.round(forca * 255));
    }
  }
  ctx.putImageData(img, 0, 0);
  const textura = new THREE.CanvasTexture(tela);
  textura.colorSpace = THREE.SRGBColorSpace;
  const faixa = new THREE.Mesh(
    new THREE.PlaneGeometry(largura, comprimento),
    new THREE.MeshBasicMaterial({ map: textura, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  faixa.rotation.x = -Math.PI / 2;
  faixa.position.set(0, 0.06, -comprimento / 2);
  faixa.renderOrder = 6;
  g.add(faixa);
  return g;
}
