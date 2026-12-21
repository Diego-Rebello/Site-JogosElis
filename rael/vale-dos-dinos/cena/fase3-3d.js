// fase3-3d.js — peças 3D da Fase 3: Banho (M7), Escorregador (M8) e Esqueleto gigante (M9).
import * as THREE from 'three';
import * as P from '../../../Games/ilhas-dos-dragoes/cena/pecas.js';
import { FIGURA_FILHOTE, FIGURA_GOTA, MISSAO_POR_ID } from '../dados.js';
import { DURACAO_ESCORREGADOR, missaoAberta } from '../missoes.js';
import { lugarDoItem, rodadaDaMissao } from '../lugares.js';
import { criarAmigoSusto, dispararSusto, mudarDeLugar, passoSusto } from '../susto.js';
import * as V from '../vale.js';
import { criarDino, posar } from './dinos.js';

const giroDoRumo = rumo => Math.PI - (rumo * Math.PI) / 180;
const DURACAO_JATO_S = 0.55;
const CHEGADA_DO_JATO = 0.6; // parte da duração em que a primeira água toca o filhote
const GOTAS_JATO = 16;
const VEL_CHEGADA = 4.0;
const DURACAO_ENCAIXE_S = 0.6;
const DURACAO_ABANO_S = 1.6;
const POS_ESQUELETO = V.PONTO_POR_ID['m9-esqueleto'];
const GIRO_ESQUELETO = -2.3;
const PIVO_RABO_M9 = [0, 3.6, -2.5];
const OPACIDADE_SOMBRA = 0.42; // com 0,24 as peças que faltam não apareciam contra a serra
const OFFSET_CABECA_OSSO = Object.freeze({ rex: 0.72, tri: 0.78, braq: 0.58, ptero: 0.52 });

const PEDRAS_ALTAS = [...V.PEDRAS_ESCORREGADOR, ...V.PEDRAS_ALTAS_EXTRAS];

/** As pedras altas da Missão 8 e o esqueleto gigante da Missão 9 seguram o dino e entram no A*. */
export const OBSTACULOS_FASE3 = Object.freeze([
  ...PEDRAS_ALTAS.map(p => Object.freeze({
    x: p.x,
    z: p.z,
    raio: p.raio,
    tipo: 'pedraAlta',
    alto: p.altura,
  })),
  Object.freeze({
    x: POS_ESQUELETO.x,
    z: POS_ESQUELETO.z,
    raio: 2.2,
    tipo: 'esqueleto',
    alto: 4.5,
  }),
]);

/** Monta as 5 peças anatômicas do esqueleto gigante da referência P21: cabeca, costela, perna, rabo, braco. */
function criarPecasEsqueleto({ longe = false } = {}) {
  const mOsso = P.mat(0xfff3dc, { roughness: 0.7 });
  const mOlho = P.mat(0x5b4636);
  const esp = t => [0, 3.4 + Math.sin(t * Math.PI) * 1.4 - (t < 0.3 ? (0.3 - t) * 8 : 0) + (t > 0.8 ? (t - 0.8) * 9 : 0), -7 + t * 13];
  const osso = (alvo, a, b, r) => {
    const [A, B] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
    const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, A.distanceTo(B), longe ? 1 : 4, longe ? 5 : 8), mOsso);
    o.position.copy(A).lerp(B, 0.5);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    o.castShadow = true;
    alvo.add(o);
  };
  const vertebra = (alvo, i) => {
    const t = i / 14;
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34 + Math.sin(t * Math.PI) * 0.16, 0), mOsso);
    b.position.set(...esp(t));
    b.castShadow = true;
    alvo.add(b);
  };

  // 0 · cabeca
  const gCabeca = new THREE.Group();
  for (let i = 12; i <= 14; i += 1) vertebra(gCabeca, i);
  const cr = new THREE.Mesh(new THREE.SphereGeometry(1, longe ? 8 : 14, longe ? 6 : 10), mOsso);
  cr.scale.set(0.95, 0.85, 1.1);
  cr.position.set(0, 6, 6.9);
  cr.castShadow = true;
  gCabeca.add(cr);
  const fo = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.1, longe ? 2 : 5, longe ? 6 : 10), mOsso);
  fo.rotation.x = Math.PI / 2 + 0.12;
  fo.position.set(0, 5.6, 8);
  fo.castShadow = true;
  gCabeca.add(fo);
  for (const l of [1, -1]) {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.27, longe ? 6 : 12, longe ? 4 : 10), mOlho);
    o.position.set(l * 0.62, 6.2, 7.55);
    gCabeca.add(o);
  }

  // 1 · costela
  const gCostela = new THREE.Group();
  for (let i = 5; i <= 11; i += 1) vertebra(gCostela, i);
  for (let i = 0; i < 6; i += 1) {
    const t = 0.36 + i * 0.075;
    const [, y, z] = esp(t);
    const R = 1.7 - Math.abs(i - 2.5) * 0.22;
    for (const l of [1, -1]) {
      const c = new THREE.CatmullRomCurve3([
        [0, y, z],
        [l * R, y - 0.7, z],
        [l * R * 1.02, y - 2, z + 0.1],
        [l * R * 0.45, y - 3, z + 0.25],
      ].map(p => new THREE.Vector3(...p)));
      const o = new THREE.Mesh(new THREE.TubeGeometry(c, longe ? 5 : 12, 0.14, longe ? 4 : 7), mOsso);
      o.castShadow = true;
      gCostela.add(o);
    }
  }

  // 2 · perna (traseiras + bacia)
  const gPerna = new THREE.Group();
  osso(gPerna, [-0.9, 3.9, -1.6], [0.9, 3.9, -1.6], 0.22);
  for (const l of [1, -1]) {
    osso(gPerna, [l * 0.9, 3.9, -1.6], [l * 1.25, 2, -1.1], 0.24);
    osso(gPerna, [l * 1.25, 2, -1.1], [l * 1.15, 0.2, -1.5], 0.19);
  }

  // 3 · rabo (vértebras 0..4, relativo a PIVO_RABO_M9 para poder abanar!)
  const gRabo = new THREE.Group();
  for (let i = 0; i <= 4; i += 1) {
    const t = i / 14;
    const [vx, vy, vz] = esp(t);
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34 + Math.sin(t * Math.PI) * 0.16, 0), mOsso);
    b.position.set(vx - PIVO_RABO_M9[0], vy - PIVO_RABO_M9[1], vz - PIVO_RABO_M9[2]);
    b.castShadow = true;
    gRabo.add(b);
  }

  // 4 · braco (dianteiras + ombros)
  const gBraco = new THREE.Group();
  osso(gBraco, [-0.9, 4, 3], [0.9, 4, 3], 0.2);
  for (const l of [1, -1]) {
    osso(gBraco, [l * 0.9, 4, 3], [l * 1.2, 2, 3.4], 0.2);
    osso(gBraco, [l * 1.2, 2, 3.4], [l * 1.1, 0.2, 3.1], 0.16);
  }

  const nomes = ['cabeca', 'costela', 'perna', 'rabo', 'braco'];
  const gruposBrutos = [gCabeca, gCostela, gPerna, gRabo, gBraco];
  return gruposBrutos.map((gb, i) => {
    const j = P.juntarComCores(gb);
    const mesh = j.children[0];
    mesh.geometry.computeBoundingBox();
    mesh.castShadow = true;
    return { nome: nomes[i], geo: mesh.geometry, mat: mesh.material };
  });
}

/** Onde cada filhote da Missão 8 espera na frente da mamãe depois de descer. */
export const LUGAR_ENTREGUE_M8 = Object.freeze([0, 1, 2].map((i) => {
  const mae = V.PONTO_POR_ID['m8-mae'];
  const ang = (i - 1) * 0.65;
  return Object.freeze({ x: mae.x + Math.sin(ang) * 3.1, z: mae.z + Math.cos(ang) * 3.1, rumo: 180 });
}));

const CORES_FILHOTES_M8 = [
  ['tri', null, null],
  ['rex', 0x6cc9c0, 0x2f8f8a],
  ['tri', 0xffb347, 0xd97b1f],
];

/** Folga vertical acima de cada osso do Braquiossauro para o filhote escorregar sem atravessar o corpo. */
export const FOLGA_OSSO_BRAQ = Object.freeze({
  cabeca: 0.6,
  pescoco3: 0.6,
  pescoco2: 0.56,
  pescoco: 0.66,
  peito: 0.92,
  quadril: 1.02,
  cauda1: 0.7,
  cauda2: 0.5,
  cauda3: 0.32,
});

const ORDEM_OSSOS_ESCORREGADOR = [
  'cabeca', 'pescoco3', 'pescoco2', 'pescoco', 'peito', 'quadril', 'cauda1', 'cauda2', 'cauda3',
];

/**
 * Conta pura dos pontos da curva dorsal do escorregador (da pedra alta → cabeça → pescoço → costas → cauda → chão).
 * Funciona dos 4 lados e mantém o filhote sempre acima do raio do corpo do Braquiossauro.
 */
export function pontosCurvaEscorregador(origemPedra, ossosMundo, alturaDoChao = V.alturaDoChao) {
  const [px, py, pz] = origemPedra;
  const pontos = [[px, py, pz]];
  const cab = ossosMundo.cabeca;
  if (cab) {
    pontos.push([
      (px + cab[0]) * 0.5,
      Math.max(py, cab[1] + FOLGA_OSSO_BRAQ.cabeca) + 0.35,
      (pz + cab[2]) * 0.5,
    ]);
  }
  for (const nome of ORDEM_OSSOS_ESCORREGADOR) {
    const o = ossosMundo[nome];
    if (!o) continue;
    pontos.push([o[0], o[1] + (FOLGA_OSSO_BRAQ[nome] ?? 0.4), o[2]]);
  }
  const c2 = ossosMundo.cauda2;
  const c3 = ossosMundo.cauda3;
  if (c2 && c3) {
    const dx = c3[0] - c2[0];
    const dz = c3[2] - c2[2];
    const mag = Math.hypot(dx, dz) || 1;
    const fx = c3[0] + (dx / mag) * 1.0;
    const fz = c3[2] + (dz / mag) * 1.0;
    pontos.push([fx, Math.max(V.NIVEL_DA_AGUA, alturaDoChao(fx, fz)) + 0.05, fz]);
  }
  return pontos;
}

const CORES_FILHOTES_M7 = [
  ['tri', 0xffb347, 0xd97b1f],
  ['rex', 0x6cc9c0, 0x2f8f8a],
  ['tri', 0xf2849e, 0xc74d6e],
];

const OLHOS = { tri: [0.34, 1.62, 1.74, 0.24], rex: [0.32, 2.8, 1.5, 0.27] }; // [±x, y, z, raio] no modelo
const COR_LAMA = new THREE.Color(0x6b4423);

/**
 * As cores da pele com manchas de lama por cima, menos nos olhos. Fica na própria pele: acompanha o corpo quando
 * ele corre e não custa nenhuma chamada de desenho.
 */
function coresComLama(dino) {
  const { position: p, color } = dino.malha.geometry.attributes;
  const [ox, oy, oz, or] = OLHOS[dino.especie];
  const cores = color.clone();
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i += 1) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    if (Math.hypot(Math.abs(x) - ox, y - oy, z - oz) < or) continue;
    const mancha = Math.sin(x * 4.3 + 1.1) * Math.sin(y * 3.7 - 0.4) + Math.sin(z * 3.1 + x * 1.7) * 0.6 + Math.sin(y * 6.1 + z * 5.3) * 0.3;
    const baixo = Math.max(0, 1 - y / 1.1) * 0.7; // patas e barriga, que encostam no chão, ficam mais sujas
    const forca = Math.min(1, Math.max(0, (mancha + baixo - 0.05) * 5));
    c.fromBufferAttribute(color, i).lerp(COR_LAMA, forca * 0.92);
    cores.setXYZ(i, c.r, c.g, c.b);
  }
  return cores;
}

/** Esfera na escala do modelo, com folga para o pulo e para o pescoço do Braquiossauro. */
function recortarForaDaVista(dino) {
  dino.malha.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2.4, 0), 4.6);
  dino.malha.frustumCulled = true;
  return dino;
}

/** Pedra alta de lados tortos: um cilindro liso parecia um toco de árvore. Topo plano, para o filhote ficar em pé. */
function geoPedraAlta() {
  const g = new THREE.CylinderGeometry(1.4, 2.05, 4.3, 9, 4);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    if (Math.hypot(x, z) < 1e-3) continue;
    const ang = Math.round((Math.atan2(z, x) * 9) / (Math.PI * 2));
    const topo = y > 2.1;
    // mesma conta para vértices repetidos na emenda, senão a pedra abre
    const torto = Math.sin(((ang + 9) % 9) * 2.7 + Math.round(y * 10) * 1.9);
    const k = 1 + torto * (topo ? 0.05 : 0.09);
    p.setXYZ(i, x * k, topo ? y : y + torto * 0.16, z * k);
  }
  g.computeVertexNormals();
  return g;
}

export function criarFase3_3d() {
  const grupo = new THREE.Group();
  grupo.name = 'fase3-3d';

  const vBoca = new THREE.Vector3();
  const matriz = new THREE.Matrix4();
  const posTmp = new THREE.Vector3();
  const quatTmp = new THREE.Quaternion();
  const escTmp = new THREE.Vector3();

  // ---- Missão 7: mamãe Braquiossauro na praia e 3 filhotes com lama
  const m7MaePos = V.PONTO_POR_ID['m7-praia'];
  const m7Mae = recortarForaDaVista(criarDino('braq', { detalhe: 'leve' }));
  m7Mae.raiz.scale.setScalar(0.78);
  m7Mae.raiz.position.set(m7MaePos.x, V.alturaDoChao(m7MaePos.x, m7MaePos.z), m7MaePos.z);
  m7Mae.raiz.rotation.y = giroDoRumo(240);
  grupo.add(m7Mae.raiz);

  const filhotesM7 = ['m7-filhote-1', 'm7-filhote-2', 'm7-filhote-3'].map((id, i) => {
    const p = V.PONTO_POR_ID[id];
    const [especie, cor, escuro] = CORES_FILHOTES_M7[i];
    const dino = recortarForaDaVista(criarDino(especie, { bebe: true, cor, escuro }));
    const rumo = 220 + i * 28;
    dino.raiz.position.set(p.x, V.alturaDoChao(p.x, p.z), p.z);
    dino.raiz.rotation.y = giroDoRumo(rumo);
    grupo.add(dino.raiz);
    const limpa = dino.malha.geometry.attributes.color;
    const suja = coresComLama(dino);
    dino.malha.geometry.setAttribute('color', suja);
    return { id, origem: p, rumo, dino, indice: i, limpa, suja, limpo: false, sacodeTimer: 0 };
  });

  // ---- Bolha azul na boca do Braquiossauro quando cheia (1..3 cargas)
  const bolhaBoca = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 12, 10),
    new THREE.MeshStandardMaterial({
      color: 0x5ad8ff,
      emissive: 0x2aa8e0,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.78,
      roughness: 0.15,
    }),
  );
  bolhaBoca.visible = false;
  bolhaBoca.castShadow = false;
  grupo.add(bolhaBoca);

  // ---- Jato d'água animado (1 InstancedMesh de 16 gotas, 0 chamadas quando inativo)
  const jatoMalha = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.16, 7, 5),
    new THREE.MeshStandardMaterial({
      color: 0x8be9ff,
      emissive: 0x45c8ff,
      emissiveIntensity: 0.3,
      transparent: true,
      opacity: 0.85,
      roughness: 0.18,
    }),
    GOTAS_JATO,
  );
  jatoMalha.castShadow = false;
  jatoMalha.receiveShadow = false;
  jatoMalha.frustumCulled = false;
  jatoMalha.count = 0;
  jatoMalha.visible = false;
  grupo.add(jatoMalha);

  let jato = null; // { de: Vector3, para: Vector3, idade, duracao }
  let festaM7 = 0;

  // ---- Missão 8: as pedras altas (1 InstancedMesh), mamãe Tricerátops e 3 filhotes no alto
  const matPedraAlta = new THREE.MeshStandardMaterial({
    color: 0x9b8d7e,
    roughness: 0.9,
    flatShading: true,
  });
  const pedrasAltas = new THREE.InstancedMesh(
    geoPedraAlta(),
    matPedraAlta,
    PEDRAS_ALTAS.length,
  );
  pedrasAltas.castShadow = true;
  pedrasAltas.receiveShadow = true;
  PEDRAS_ALTAS.forEach((p, i) => {
    const chao = V.alturaDoChao(p.x, p.z);
    posTmp.set(p.x, chao + p.altura * 0.5 - 0.12, p.z);
    quatTmp.setFromEuler(new THREE.Euler(0, p.giro, 0));
    escTmp.set(1, 1, 1);
    matriz.compose(posTmp, quatTmp, escTmp);
    pedrasAltas.setMatrixAt(i, matriz);
  });
  quatTmp.identity();
  pedrasAltas.computeBoundingSphere();
  grupo.add(pedrasAltas);

  const m8MaePos = V.PONTO_POR_ID['m8-mae'];
  const m8Mae = recortarForaDaVista(criarDino('tri', { detalhe: 'leve' }));
  m8Mae.raiz.position.set(m8MaePos.x, V.alturaDoChao(m8MaePos.x, m8MaePos.z), m8MaePos.z);
  m8Mae.raiz.rotation.y = giroDoRumo(140);
  grupo.add(m8Mae.raiz);

  const filhotesM8 = V.PEDRAS_ESCORREGADOR.map((p, i) => {
    const [especie, cor, escuro] = CORES_FILHOTES_M8[i];
    const dino = recortarForaDaVista(criarDino(especie, { bebe: true, cor, escuro }));
    const topoY = V.alturaDoChao(p.x, p.z) + p.altura - 0.1;
    dino.raiz.position.set(p.x, topoY, p.z);
    dino.raiz.rotation.y = giroDoRumo(160 + i * 35);
    grupo.add(dino.raiz);
    return { id: p.id, pedra: p, topoY, dino, indice: i, salvo: false, chegada: null };
  });

  let descidaM8 = null; // { indice, curva, idade, duracao, tracarRota, aoTerminar }
  let festaM8 = 0;

  // ---- Missão 9: esqueleto gigante em 5 peças (sólida + sombra clara/dourada + osso no chão)
  const esqueletoGrupo = new THREE.Group();
  esqueletoGrupo.name = 'esqueleto-gigante';
  esqueletoGrupo.position.set(POS_ESQUELETO.x, V.alturaDoChao(POS_ESQUELETO.x, POS_ESQUELETO.z), POS_ESQUELETO.z);
  esqueletoGrupo.rotation.y = GIRO_ESQUELETO;
  esqueletoGrupo.updateMatrix();
  grupo.add(esqueletoGrupo);

  const pecasDef = criarPecasEsqueleto();
  const pecasLonge = criarPecasEsqueleto({ longe: true });
  const vCentro = new THREE.Vector3();
  const vCabecaOsso = new THREE.Vector3();
  let vistaOssosForcada = false;
  let abanoRaboM9 = 0;

  const pecasM9 = pecasDef.map((def, i) => {
    const pivo = new THREE.Group();
    if (def.nome === 'rabo') {
      pivo.position.set(PIVO_RABO_M9[0], PIVO_RABO_M9[1], PIVO_RABO_M9[2]);
    }
    const solida = new THREE.Mesh(def.geo, def.mat);
    solida.castShadow = true;
    solida.receiveShadow = true;
    solida.visible = false;
    pivo.add(solida);

    const matSombra = new THREE.MeshStandardMaterial({
      color: 0xf7ecd4,
      emissive: 0x000000,
      emissiveIntensity: 0,
      transparent: true,
      opacity: OPACIDADE_SOMBRA,
      depthWrite: false,
      roughness: 0.9,
    });
    const sombra = new THREE.Mesh(def.geo, matSombra);
    sombra.castShadow = false;
    sombra.receiveShadow = false;
    sombra.visible = true;
    pivo.add(sombra);
    esqueletoGrupo.add(pivo);

    // Osso colecionável no chão em miniatura (~0.38×), centralizado sobre o próprio centro geométrico.
    def.geo.boundingBox.getCenter(vCentro);
    const idPonto = MISSAO_POR_ID.m9.itens[i];
    const origem = V.PONTO_POR_ID[idPonto];
    const ossoChao = new THREE.Group();
    const miniatura = new THREE.Mesh(def.geo, def.mat);
    miniatura.position.set(-vCentro.x, -vCentro.y, -vCentro.z);
    miniatura.castShadow = true;
    ossoChao.add(miniatura);
    const escalaNoChao = def.nome === 'costela' ? 0.34 : 0.42;
    ossoChao.scale.setScalar(escalaNoChao);
    ossoChao.position.set(origem.x, V.alturaDoChao(origem.x, origem.z) + 0.72, origem.z);
    grupo.add(ossoChao);

    return {
      nome: def.nome,
      indice: i,
      pivo,
      solida,
      sombra,
      matSombra,
      ossoChao,
      miniatura,
      escalaNoChao,
      lugar: vCentro.clone().add(pivo.position).applyMatrix4(esqueletoGrupo.matrix),
      montada: false,
      origem,
      pulo: null,
    };
  });

  // ---- Sustinho (D9) dos amigos da Fase 3
  const amigosSusto = [
    criarAmigoSusto({ id: 'm7-praia', x: m7MaePos.x, z: m7MaePos.z, rumo: 240, raio: 1.0 }),
    ...filhotesM7.map(f => criarAmigoSusto({ id: f.id, x: f.origem.x, z: f.origem.z, rumo: f.rumo, raio: 0.45 })),
    criarAmigoSusto({ id: 'm8-mae', x: m8MaePos.x, z: m8MaePos.z, rumo: 140, raio: 0.9 }),
    ...filhotesM8.map(f => criarAmigoSusto({ id: f.id, x: f.pedra.x, z: f.pedra.z, rumo: 160 + f.indice * 35, raio: 0.45, noAlto: true })),
  ];
  const sustoPorId = new Map(amigosSusto.map(a => [a.id, a]));
  const ultimaPos = new Map();

  function poseDoAmigo(dino, s, t) {
    const u = ultimaPos.get(s.id) ?? { x: s.x, z: s.z, passo: 0 };
    u.passo += Math.hypot(s.x - u.x, s.z - u.z) * (dino.bebe ? 2.2 : 1.1);
    u.x = s.x;
    u.z = s.z;
    ultimaPos.set(s.id, u);
    posar(dino, { modo: s.fase === 'correndo' || s.fase === 'voltando' ? 'andar' : 'parado', t, passo: u.passo });
  }

  function aplicarSustoNoDino(dino, s, yExtra = 0) {
    dino.raiz.position.set(s.x, V.alturaDoChao(s.x, s.z) + yExtra + s.puloY, s.z);
    dino.raiz.rotation.y = giroDoRumo(s.rumo);
    if (dino.ossos?.cabeca) {
      const base = dino.bebe ? (dino.especie === 'braq' ? 2.3 : 1.5) : 1;
      dino.ossos.cabeca.scale.setScalar(s.olhosGrandes ? base * 1.12 : base);
    }
  }

  function obterPosicaoBoca(dinoAtivo) {
    if (!dinoAtivo) return new THREE.Vector3(0, 3, 0);
    dinoAtivo.raiz.updateMatrixWorld(true);
    const osso = dinoAtivo.ossos?.boca ?? dinoAtivo.ossos?.cabeca;
    if (osso) {
      osso.getWorldPosition(vBoca);
      return vBoca.clone();
    }
    return dinoAtivo.raiz.position.clone().add(new THREE.Vector3(0, 4.8, 0));
  }

  /** `aoChegar` roda quando a água toca o alvo: é aí que o filhote fica limpo. */
  function iniciarJato(dinoAtivo, alvo = null, { aoChegar = null } = {}) {
    const de = obterPosicaoBoca(dinoAtivo);
    const para = new THREE.Vector3();
    if (alvo) {
      para.set(alvo.x, V.alturaDoChao(alvo.x, alvo.z) + 0.9, alvo.z);
    } else {
      const yaw = dinoAtivo ? dinoAtivo.raiz.rotation.y : 0;
      const fx = Math.sin(yaw);
      const fz = Math.cos(yaw);
      const tx = de.x + fx * 7.0;
      const tz = de.z + fz * 7.0;
      para.set(tx, Math.max(V.NIVEL_DA_AGUA, V.alturaDoChao(tx, tz)) + 0.4, tz);
    }
    jato = { de, para, idade: 0, duracao: DURACAO_JATO_S, aoChegar };
  }

  function iniciarEscorregador(indice, dinoAtivo, { tracarRota = null, aoTerminar = null } = {}) {
    const f = filhotesM8[indice];
    if (!f || !dinoAtivo) return false;
    dinoAtivo.raiz.updateMatrixWorld(true); // já parado, virado para a pedra e na pose
    const ossosMundo = {};
    const vTmp = new THREE.Vector3();
    for (const nome of ORDEM_OSSOS_ESCORREGADOR) {
      const osso = dinoAtivo.ossos?.[nome];
      if (!osso) continue;
      osso.getWorldPosition(vTmp);
      ossosMundo[nome] = [vTmp.x, vTmp.y, vTmp.z];
    }
    const pts = pontosCurvaEscorregador([f.pedra.x, f.topoY, f.pedra.z], ossosMundo, V.alturaDoChao);
    const curva = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
    f.salvo = true;
    descidaM8 = { indice, curva, idade: 0, duracao: DURACAO_ESCORREGADOR, tracarRota, aoTerminar };
    return true;
  }

  function escorregadorAtivo() {
    return Boolean(descidaM8);
  }

  function andarAteAMamae(f, dt, t) {
    const c = f.chegada;
    let resta = VEL_CHEGADA * dt;
    while (resta > 0 && c.i < c.rota.length) {
      const p = c.rota[c.i];
      const d = Math.hypot(p.x - c.x, p.z - c.z);
      const anda = Math.min(resta, d);
      if (d > 1e-4) {
        c.x += ((p.x - c.x) / d) * anda;
        c.z += ((p.z - c.z) / d) * anda;
        const falta = Math.atan2(p.x - c.x, p.z - c.z) - c.giro;
        if (d - anda > 0.05) c.giro += Math.atan2(Math.sin(falta), Math.cos(falta)) * (1 - Math.exp(-10 * dt));
      }
      c.andado += anda;
      resta -= anda;
      if (d - anda < 1e-4) c.i += 1;
    }
    f.dino.raiz.position.set(c.x, V.alturaDoChao(c.x, c.z), c.z);
    f.dino.raiz.rotation.y = c.giro;
    posar(f.dino, { modo: 'andar', t, passo: c.andado * 2.2 });
    if (c.i >= c.rota.length) f.chegada = null;
  }

  function limpar(f) {
    f.limpo = true;
    f.dino.malha.geometry.setAttribute('color', f.limpa);
  }

  function celebrarEntrega(missaoId, indice) {
    if (missaoId === 'm7' && filhotesM7[indice]) {
      limpar(filhotesM7[indice]);
      filhotesM7[indice].sacodeTimer = 1.4;
      festaM7 = 1.3;
    } else if (missaoId === 'm9' && pecasM9[indice]) {
      const pc = pecasM9[indice];
      pc.pulo = {
        de: pc.ossoChao.position.clone(),
        giro: pc.ossoChao.rotation.y,
        idade: 0,
      };
    }
  }

  function celebrarConclusao(missaoId) {
    if (missaoId === 'm7') festaM7 = 3.2;
    if (missaoId === 'm8') festaM8 = 3.2;
    if (missaoId === 'm9') abanoRaboM9 = DURACAO_ENCAIXE_S + DURACAO_ABANO_S; // abana depois de o último osso encaixar
  }

  function prepararVistaOssos() {
    vistaOssosForcada = true;
    for (const pc of pecasM9) {
      pc.solida.visible = true;
      pc.sombra.visible = false;
      pc.ossoChao.visible = false;
    }
  }

  function acionarSusto({ x, z, obstaculos = [] }) {
    return dispararSusto(amigosSusto, { x, z, obstaculos });
  }

  const rodadas = { m7: 0, m8: 0, m9: 0 }; // a rodada desenhada agora

  /** Repetindo a missão (D10): lama de novo, filhotes em outras pedras e o esqueleto desmontado, cada osso em outro canto. */
  function conferirRodadas(estadoMissoes) {
    for (const id of Object.keys(rodadas)) {
      const rodada = rodadaDaMissao(estadoMissoes, id);
      if (rodada === rodadas[id]) continue;
      rodadas[id] = rodada;
      const novo = i => lugarDoItem(id, i, rodada);
      if (id === 'm7') {
        filhotesM7.forEach((f, i) => {
          Object.assign(f, { origem: novo(i), limpo: false, sacodeTimer: 0 });
          f.dino.malha.geometry.setAttribute('color', f.suja);
          mudarDeLugar(sustoPorId.get(f.id), { x: f.origem.x, z: f.origem.z, rumo: f.rumo });
        });
      }
      if (id === 'm8') {
        filhotesM8.forEach((f, i) => {
          const pedra = novo(i);
          Object.assign(f, { pedra, topoY: V.alturaDoChao(pedra.x, pedra.z) + pedra.altura - 0.1, salvo: false, chegada: null });
          const s = sustoPorId.get(f.id);
          s.noAlto = true;
          mudarDeLugar(s, { x: pedra.x, z: pedra.z, rumo: 160 + i * 35 });
        });
      }
      if (id === 'm9') pecasM9.forEach((pc, i) => Object.assign(pc, { origem: novo(i), pulo: null }));
    }
  }

  function atualizar(dt, t, estadoMissoes, dinoAtivo = null, { camera = null, parado = false } = {}) {
    conferirRodadas(estadoMissoes);
    let comecouARir = false;
    if (!parado) {
      ({ comecouARir } = passoSusto(amigosSusto, dt, {
        xRex: dinoAtivo?.raiz.position.x ?? 0,
        zRex: dinoAtivo?.raiz.position.z ?? 0,
      }));
    }

    const sM7 = sustoPorId.get('m7-praia');
    let extraM7 = 0;
    if (festaM7 > 0 && !parado) {
      festaM7 = Math.max(0, festaM7 - dt);
      extraM7 = Math.abs(Math.sin(t * 7)) * 0.42;
    }
    poseDoAmigo(m7Mae, sM7, t);
    aplicarSustoNoDino(m7Mae, sM7, extraM7);

    const m7Concluida = !missaoAberta(estadoMissoes, 'm7');
    const m7Itens = estadoMissoes?.atual?.id === 'm7'
      ? estadoMissoes.atual.itens
      : (estadoMissoes?.parciais?.m7 ?? [false, false, false]);

    for (let i = 0; i < filhotesM7.length; i += 1) {
      const f = filhotesM7[i];
      const sf = sustoPorId.get(f.id);
      if ((m7Concluida || m7Itens[i]) && !f.limpo) limpar(f);
      if (f.sacodeTimer > 0 && !parado) {
        f.sacodeTimer = Math.max(0, f.sacodeTimer - dt);
      }
      const sacode = f.sacodeTimer > 0;
      const yExtra = sacode
        ? Math.abs(Math.sin(t * 14)) * 0.28
        : (f.limpo && festaM7 > 0 ? Math.abs(Math.sin(t * 8 + i)) * 0.35 : 0);

      poseDoAmigo(f.dino, sf, t);
      aplicarSustoNoDino(f.dino, sf, yExtra);
      if (sacode) {
        f.dino.raiz.rotation.z = Math.sin(t * 28) * 0.24;
      } else {
        f.dino.raiz.rotation.z = 0;
      }
    }

    // Bolha azul na boca do Braquiossauro
    const cargas = estadoMissoes?.aguaNaBoca ?? 0;
    if (dinoAtivo?.especie === 'braq' && cargas > 0) {
      const boca = obterPosicaoBoca(dinoAtivo);
      const yaw = dinoAtivo.raiz.rotation.y;
      bolhaBoca.position.set(boca.x + Math.sin(yaw) * 0.42, boca.y - 0.02, boca.z + Math.cos(yaw) * 0.42);
      const pulso = parado ? 1 : 1 + Math.sin(t * 5.2) * 0.08;
      bolhaBoca.scale.setScalar((0.68 + cargas * 0.24) * pulso);
      bolhaBoca.visible = true;
    } else {
      bolhaBoca.visible = false;
    }

    // Jato d'água animado
    if (jato && !parado) {
      jato.idade += dt;
      if (jato.aoChegar && jato.idade >= jato.duracao * CHEGADA_DO_JATO) {
        const { aoChegar } = jato;
        jato.aoChegar = null;
        aoChegar();
      }
      if (jato.idade >= jato.duracao) {
        jato = null;
        jatoMalha.count = 0;
        jatoMalha.visible = false;
      } else {
        const progresso = jato.idade / jato.duracao;
        for (let i = 0; i < GOTAS_JATO; i += 1) {
          const atraso = i * 0.032;
          const u = Math.max(0, Math.min(1, (progresso - atraso) / 0.55));
          const x = jato.de.x + (jato.para.x - jato.de.x) * u + Math.sin(i * 2.1 + t * 9) * 0.08;
          const y = jato.de.y + (jato.para.y - jato.de.y) * u + Math.sin(u * Math.PI) * 1.1;
          const z = jato.de.z + (jato.para.z - jato.de.z) * u + Math.cos(i * 1.7 + t * 9) * 0.08;
          posTmp.set(x, y, z);
          const ativo = progresso >= atraso && progresso <= atraso + 0.62;
          escTmp.setScalar(ativo ? 0.8 + (1 - u) * 0.6 : 0.001);
          matriz.compose(posTmp, quatTmp, escTmp);
          jatoMalha.setMatrixAt(i, matriz);
        }
        jatoMalha.count = GOTAS_JATO;
        jatoMalha.visible = true;
        jatoMalha.instanceMatrix.needsUpdate = true;
      }
    } else if (!jato) {
      jatoMalha.count = 0;
      jatoMalha.visible = false;
    }

    // ---- Missão 8: mamãe Tricerátops e filhotes nas pedras altas / escorregando
    const sM8 = sustoPorId.get('m8-mae');
    let extraM8 = 0;
    if (festaM8 > 0 && !parado) {
      festaM8 = Math.max(0, festaM8 - dt);
      extraM8 = Math.abs(Math.sin(t * 7)) * 0.42;
    }
    poseDoAmigo(m8Mae, sM8, t);
    aplicarSustoNoDino(m8Mae, sM8, extraM8);

    if (descidaM8 && !parado) {
      descidaM8.idade += dt;
      const u = Math.min(1, descidaM8.idade / descidaM8.duracao);
      const f = filhotesM8[descidaM8.indice];
      const pt = descidaM8.curva.getPointAt(u);
      const tan = descidaM8.curva.getTangentAt(u);
      f.dino.raiz.position.copy(pt);
      f.dino.raiz.rotation.y = Math.atan2(tan.x, tan.z);
      posar(f.dino, { modo: 'parado', t });
      if (u >= 1) {
        const { tracarRota, aoTerminar, indice } = descidaM8;
        descidaM8 = null;
        const sf = sustoPorId.get(f.id);
        sf.noAlto = false;
        const para = LUGAR_ENTREGUE_M8[indice];
        mudarDeLugar(sf, para);
        const de = { x: pt.x, z: pt.z };
        f.chegada = { rota: tracarRota?.(de, para) ?? [de, para], i: 1, x: de.x, z: de.z, giro: f.dino.raiz.rotation.y, andado: 0 };
        festaM8 = Math.max(festaM8, 1.4);
        aoTerminar?.();
      }
    }

    const m8Concluida = !missaoAberta(estadoMissoes, 'm8');
    const m8Itens = estadoMissoes?.atual?.id === 'm8'
      ? estadoMissoes.atual.itens
      : (estadoMissoes?.parciais?.m8 ?? [false, false, false]);
    for (let i = 0; i < filhotesM8.length; i += 1) {
      const f = filhotesM8[i];
      if (descidaM8?.indice === i) continue;
      const sf = sustoPorId.get(f.id);
      if ((m8Concluida || m8Itens[i]) && !f.salvo) {
        f.salvo = true;
        sf.noAlto = false;
        mudarDeLugar(sf, LUGAR_ENTREGUE_M8[i]);
      }
      if (f.chegada) {
        andarAteAMamae(f, dt, t);
      } else if (f.salvo) {
        poseDoAmigo(f.dino, sf, t);
        aplicarSustoNoDino(f.dino, sf, festaM8 > 0 ? Math.abs(Math.sin(t * 8 + i)) * 0.35 : 0);
      } else {
        f.dino.raiz.position.set(f.pedra.x, f.topoY, f.pedra.z);
        f.dino.raiz.rotation.y = giroDoRumo(160 + i * 35);
        posar(f.dino, { modo: 'parado', t });
      }
    }

    // ---- Missão 9: esqueleto gigante em 5 peças + sombras claras/douradas + ossos no chão
    const distM9 = camera
      ? Math.hypot(camera.position.x - POS_ESQUELETO.x, camera.position.z - POS_ESQUELETO.z)
      : 0;
    if (!vistaOssosForcada) {
      const m9Concluida = !missaoAberta(estadoMissoes, 'm9');
      const m9Itens = estadoMissoes?.atual?.id === 'm9'
        ? estadoMissoes.atual.itens
        : (estadoMissoes?.parciais?.m9 ?? [false, false, false, false, false]);
      const carregandoM9 = estadoMissoes?.carregando?.missaoId === 'm9' ? estadoMissoes.carregando.indice : -1;

      for (let i = 0; i < pecasM9.length; i += 1) {
        const pc = pecasM9[i];
        const encaixada = m9Concluida || Boolean(m9Itens[i]);
        pc.montada = encaixada;
        pc.solida.visible = encaixada && !pc.pulo;
        const nitidez = 1 - Math.min(1, Math.max(0, (distM9 - 50) / 15)); // de longe a sombra clara some aos poucos
        pc.sombra.visible = (!encaixada || Boolean(pc.pulo)) && (nitidez > 0 || carregandoM9 === i);

        if (pc.sombra.visible) {
          if (carregandoM9 === i) {
            pc.matSombra.color.setHex(0xffe066);
            pc.matSombra.emissive.setHex(0xffc83d);
            pc.matSombra.emissiveIntensity = 0.85;
            pc.matSombra.opacity = 0.62 + (parado ? 0 : Math.sin(t * 6) * 0.16);
          } else {
            pc.matSombra.color.setHex(0xfffaf0);
            pc.matSombra.emissive.setHex(0xfff3dc);
            pc.matSombra.emissiveIntensity = 0.3;
            pc.matSombra.opacity = OPACIDADE_SOMBRA * nitidez;
          }
        }

        if (pc.pulo && !parado) {
          pc.pulo.idade += dt;
          // Cresce e vira no ar até cair exatamente no lugar dele.
          const u = Math.min(1, pc.pulo.idade / DURACAO_ENCAIXE_S);
          const falta = GIRO_ESQUELETO - pc.pulo.giro;
          pc.ossoChao.visible = true;
          pc.ossoChao.position.lerpVectors(pc.pulo.de, pc.lugar, u);
          pc.ossoChao.position.y += Math.sin(u * Math.PI) * 1.8;
          pc.ossoChao.rotation.y = pc.pulo.giro + Math.atan2(Math.sin(falta), Math.cos(falta)) * u;
          pc.ossoChao.scale.setScalar(pc.escalaNoChao + (1 - pc.escalaNoChao) * u);
          if (u >= 1) pc.pulo = null;
        } else if (encaixada) {
          pc.ossoChao.visible = false;
        } else if (carregandoM9 === i && dinoAtivo) {
          pc.ossoChao.visible = true;
          dinoAtivo.raiz.updateMatrixWorld(true);
          dinoAtivo.ossos.cabeca.getWorldPosition(vCabecaOsso);
          pc.ossoChao.position.set(vCabecaOsso.x, vCabecaOsso.y + (OFFSET_CABECA_OSSO[dinoAtivo.especie] ?? 0.72), vCabecaOsso.z);
          pc.ossoChao.rotation.y = parado ? 0 : t * 1.5;
        } else {
          pc.ossoChao.visible = true;
          pc.ossoChao.position.set(pc.origem.x, V.alturaDoChao(pc.origem.x, pc.origem.z) + 0.72 + (parado ? 0 : Math.sin(t * 2.4 + i) * 0.12), pc.origem.z);
          pc.ossoChao.rotation.y = parado ? 0.35 : t * 1.2 + i * 0.8;
        }
      }

      if (abanoRaboM9 > 0 && !parado) {
        abanoRaboM9 = Math.max(0, abanoRaboM9 - dt);
        const u = Math.max(0, 1 - abanoRaboM9 / DURACAO_ABANO_S);
        pecasM9[3].pivo.rotation.y = Math.sin(u * Math.PI * 4) * 0.5 * Math.sin(u * Math.PI);
      } else {
        pecasM9[3].pivo.rotation.y = 0;
      }
    }

    return { comecouARir };
  }

  function balaoAtivo(estadoMissoes, foco) {
    if (!foco) return null;
    const candidatos = [];
    if (!estadoMissoes?.concluidas?.m7?.feita) {
      const d7 = Math.hypot(m7MaePos.x - foco.x, m7MaePos.z - foco.z);
      const itens7 = estadoMissoes?.atual?.id === 'm7'
        ? estadoMissoes.atual.itens
        : (estadoMissoes?.parciais?.m7 ?? MISSAO_POR_ID.m7.itens.map(() => false));
      const f7 = itens7.filter(v => !v).length;
      if (d7 < 34 && f7 > 0) {
        candidatos.push({
          dist: d7,
          mundo: [m7Mae.raiz.position.x, m7Mae.raiz.position.y + 4.9, m7Mae.raiz.position.z],
          figura: FIGURA_GOTA,
          quantidade: f7,
        });
      }
    }
    if (!estadoMissoes?.concluidas?.m8?.feita) {
      const d8 = Math.hypot(m8MaePos.x - foco.x, m8MaePos.z - foco.z);
      const itens8 = estadoMissoes?.atual?.id === 'm8'
        ? estadoMissoes.atual.itens
        : (estadoMissoes?.parciais?.m8 ?? MISSAO_POR_ID.m8.itens.map(() => false));
      const f8 = itens8.filter(v => !v).length;
      if (d8 < 34 && f8 > 0) {
        candidatos.push({
          dist: d8,
          mundo: [m8Mae.raiz.position.x, m8Mae.raiz.position.y + 3.6, m8Mae.raiz.position.z],
          figura: FIGURA_FILHOTE,
          quantidade: f8,
        });
      }
    }
    candidatos.sort((a, b) => a.dist - b.dist);
    return candidatos[0] ?? null;
  }

  function debugEstado() {
    return {
      limposM7: filhotesM7.map(f => f.limpo),
      salvosM8: filhotesM8.map(f => f.salvo),
      escorregadorAtivo: Boolean(descidaM8),
      descida: descidaM8 ? filhotesM8[descidaM8.indice].dino.raiz.position.toArray() : null,
      ossosMontadosM9: pecasM9.map(p => p.montada),
      bolhaVisivel: bolhaBoca.visible,
      jatoAtivo: Boolean(jato),
    };
  }

  return {
    grupo,
    amigosSusto,
    dinos: [m7Mae, m8Mae, ...filhotesM7.map(f => f.dino), ...filhotesM8.map(f => f.dino)],
    pecasDeLonge: pecasM9.flatMap(({ solida, miniatura, ossoChao, indice }) => {
      const { geo } = pecasLonge[indice];
      return [{ malha: solida, geo }, { malha: miniatura, dono: ossoChao, geo }];
    }),
    iniciarJato,
    iniciarEscorregador,
    escorregadorAtivo,
    prepararVistaOssos,
    celebrarEntrega,
    celebrarConclusao,
    acionarSusto,
    atualizar,
    balaoAtivo,
    debugEstado,
  };
}
