// cena.js — cena simples da referência R8 (“O Dragão-Névoa”).
import * as THREE from 'three';
import { montarDragao } from '../../../Games/ilhas-dos-dragoes/cena/dragao-pele.js';
import { aplicarPose } from '../../../Games/ilhas-dos-dragoes/cena/dragao.js';
import {
  ILHA_DA_NEVOA, LUGARES_NEVOA, alturaDaIlhaDaNevoa, corDaIlhaDaNevoa,
} from './ilha-da-nevoa.js';
import {
  modeloDragaoNevoa, nevoaPuxada, nuvensDaPassagem, presenteNoChao,
} from './pecas-nevoa.js';
import { montarTelaR8 } from './telas.js';

const params = new URLSearchParams(location.search);
const vista = params.get('vista') || 'morro-longe';
const tela = params.get('tela') || '';
const parado = params.has('parado');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.shadowMap.enabled = true;
document.body.append(renderer.domElement);

const scene = new THREE.Scene();
const corHorizonte = vista === 'nevoa-abrindo' || vista === 'chegada-14' || vista === 'passagem-limpa' ? 0x99d2f2 : 0xd3e0e6;
scene.background = new THREE.Color(corHorizonte);
scene.fog = new THREE.Fog(corHorizonte, vista === 'passagem-limpa' ? 120 : 60, vista === 'nevoa-abrindo' || vista === 'chegada-14' ? 950 : 420);

const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.5, 2200);
scene.add(new THREE.HemisphereLight(0xf3f9ff, 0x45697a, 1.35));
const sol = new THREE.DirectionalLight(0xfff4d9, 2.0);
sol.position.set(1980, 120, -40);
sol.castShadow = true;
scene.add(sol);

// Mar
const mar = new THREE.Mesh(
  new THREE.PlaneGeometry(2400, 2400),
  new THREE.MeshStandardMaterial({ color: 0x3b96ab, roughness: 0.35 }),
);
mar.rotation.x = -Math.PI / 2;
mar.position.set(ILHA_DA_NEVOA.x, 0, ILHA_DA_NEVOA.z);
scene.add(mar);

// Terreno da ilha (malha de vértices com cor)
if (vista !== 'passagem-limpa' && vista !== 'morro-mar') {
  const N = 64;
  const tam = 340;
  const geo = new THREE.PlaneGeometry(tam, tam, N, N);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const cor = new THREE.Color();
  for (let i = 0; i < pos.count; i += 1) {
    const x = ILHA_DA_NEVOA.x + pos.getX(i);
    const z = ILHA_DA_NEVOA.z + pos.getZ(i);
    const y = alturaDaIlhaDaNevoa(x, z);
    pos.setY(i, y);
    cor.setHex(corDaIlhaDaNevoa(x, y, z, 0.1, 0));
    cols[i * 3] = cor.r; cols[i * 3 + 1] = cor.g; cols[i * 3 + 2] = cor.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const terreno = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true }));
  terreno.position.set(ILHA_DA_NEVOA.x, 0, ILHA_DA_NEVOA.z);
  terreno.receiveShadow = true;
  scene.add(terreno);
}

const dragaoNevoa = modeloDragaoNevoa();
if (vista === 'passagem-limpa') {
  const nuv = nuvensDaPassagem({ lado: -1 });
  nuv.position.set(700, 0, 0);
  scene.add(nuv);
  mar.position.set(700, 0, 0);
} else {
  dragaoNevoa.position.set(LUGARES_NEVOA.dragao.x, LUGARES_NEVOA.dragao.altura, LUGARES_NEVOA.dragao.z);
  dragaoNevoa.rotation.y = -Math.PI / 2; // cabeça para oeste (-x), olhando para a praia
  dragaoNevoa.userData.atualizar(0, {
    olhoAberto: ['olho-abrindo', 'cabeca-erguida', 'escala-jogo', 'conversa', 'nevoa-abrindo', 'chegada-14'].includes(vista) ? 1 : 0,
    cabecaErguida: ['cabeca-erguida', 'conversa', 'nevoa-abrindo', 'chegada-14'].includes(vista) ? 1 : 0,
    levantando: vista === 'nevoa-abrindo' ? 0.8 : (vista === 'chegada-14' ? 0.5 : 0),
    noMar: vista === 'morro-mar',
  });
  scene.add(dragaoNevoa);
}

// Dragão da jogadora para comparar escala (8 m vs 82 m)
const ela = montarDragao({ especie: 'brasa', idade: 1 });
ela.raiz.position.set(2072, alturaDaIlhaDaNevoa(2072, 20), 20);
ela.raiz.rotation.y = Math.PI / 2;
aplicarPose(ela, 'sentado', 0.5, { noAr: false });
if (vista !== 'passagem-limpa' && vista !== 'morro-mar') scene.add(ela.raiz);

// Presentes nas marcas
if (['escala-jogo', 'conversa', 'cabeca-erguida'].includes(vista)) {
  for (const m of LUGARES_NEVOA.marcas) {
    const p = presenteNoChao(m.id);
    p.position.set(m.x, alturaDaIlhaDaNevoa(m.x, m.z), m.z);
    scene.add(p);
  }
}

// Névoa puxada
if (vista === 'nevoa-abrindo') {
  const np = nevoaPuxada();
  np.position.set(LUGARES_NEVOA.cabeca.x, 2, LUGARES_NEVOA.cabeca.z);
  np.userData.atualizar(0.6, 1);
  scene.add(np);
}

// Chegada dos 14 (em estátua simples de referência)
if (vista === 'chegada-14') {
  const matEst = new THREE.MeshStandardMaterial({ color: 0xf4a261, flatShading: true });
  for (const pos of LUGARES_NEVOA.chegada14) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(2.2, 4.5, 5), matEst);
    m.position.set(pos.x, alturaDaIlhaDaNevoa(pos.x, pos.z) + 2.2, pos.z);
    scene.add(m);
  }
}

const CAMS = {
  'morro-longe': [[1965, 42, 110], [2110, 12, 20]],
  'morro-perto': [[2042, 14, 48], [2104, 11, 20]],
  'olho-abrindo': [[2066, 13, 34], [2094, 11, 20]],
  'cabeca-erguida': [[2058, 14, 42], [2098, 16, 20]],
  'escala-jogo': [[2054, 11, 22], [2098, 10, 20]], // câmera de trás do dragão dela
  conversa: [[2058, 12, 32], [2094, 14, 20]],
  'nevoa-abrindo': [[2015, 28, 95], [2108, 18, 20]],
  'chegada-14': [[2010, 22, 85], [2090, 12, 20]],
  'passagem-limpa': [[580, 32, 80], [700, 10, 0]],
  'morro-mar': [[2030, 30, 110], [2124, 6, 20]],
};
const [cp, cm] = CAMS[vista] || CAMS['morro-longe'];
camera.position.set(...cp);
camera.lookAt(...cm);

montarTelaR8(tela);
renderer.render(scene, camera);
window.__cena = { renderer, scene, camera };
document.title = 'pronto';

if (!parado) {
  const animar = (ms) => {
    dragaoNevoa.userData.atualizar(ms / 1000, {
      olhoAberto: vista === 'olho-abrindo' ? 1 : 0,
      cabecaErguida: vista === 'cabeca-erguida' ? 1 : 0,
      noMar: vista === 'morro-mar',
    });
    renderer.render(scene, camera);
    requestAnimationFrame(animar);
  };
  requestAnimationFrame(animar);
}
