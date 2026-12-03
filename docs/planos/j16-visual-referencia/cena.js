// cena.js — monta a mesma vista com o visual de hoje (?antes) ou com o proposto, usando os módulos do jogo.

import * as THREE from 'three';
import { alturaDoTerreno } from '../../../Games/ilhas-dos-dragoes/mundo.js';
import { criarAgua } from '../../../Games/ilhas-dos-dragoes/cena/agua.js';
import { criarCeu } from '../../../Games/ilhas-dos-dragoes/cena/ceu.js';
import { aplicarPose, criarDragao, juntarDragao } from '../../../Games/ilhas-dos-dragoes/cena/dragao.js';
import { criarEspalhamento } from '../../../Games/ilhas-dos-dragoes/cena/espalhar.js';
import { criarLugares } from '../../../Games/ilhas-dos-dragoes/cena/lugares.js';
import { criarTerreno } from '../../../Games/ilhas-dos-dragoes/cena/terreno.js';
import { criarAguaViva } from './agua-viva.js';
import { melhorarCeu, melhorarCopas, melhorarNuvens } from './ceu-e-copas.js';
import { criarChaoSuave } from './chao-suave.js';
import { acabarDragao, vestirDragao } from './dragao-pele.js';
import { criarRelva } from './relva.js';

const url = new URLSearchParams(location.search);
const antes = url.has('antes');
const parado = url.has('parado');
const tempoFixo = Number(url.get('tempo') ?? 0.97);
const vista = url.get('vista') || 'voo';

// [dragões: { x, z, acima?, idade, especie?, giro, pose }], câmera e mira em volta do primeiro, e o foco da relva
const VISTAS = {
  voo: { d: [{ x: 40, z: 330, acima: 13, idade: 1, giro: Math.PI + 0.25, pose: 'planando' }], cam: [5.4, 5.4, 13.5], mira: [-3, 2, -14], fov: 55 },
  chao: { d: [{ x: -48, z: 246, idade: 0.5, giro: Math.PI - 0.35, pose: 'andando' }], cam: [0.6, 3.2, 7.5], mira: [1.6, 1.4, -6], fov: 50 },
  perto: { d: [{ x: -48, z: 238, idade: 1, giro: 0.75, pose: 'parado' }], cam: [0.6, 2.5, 7.6], mira: [0, 1.75, 0], fov: 42 },
  costas: { d: [{ x: -48, z: 238, idade: 1, giro: Math.PI - 0.5, pose: 'voando' }], cam: [0.4, 4, 8], mira: [0, 1.6, 0], fov: 46 },
  idades: {
    d: [{ x: -52.6, z: 239, idade: 0, giro: 0.35, pose: 'parado' }, { x: -47.7, z: 238, idade: 0.5, giro: 0.5, pose: 'parado' }, { x: -41.2, z: 236.5, idade: 1, giro: -0.35, pose: 'parado' }],
    cam: [5.8, 3.6, 15], mira: [5.8, 1.7, 0], fov: 42,
  },
  especies: {
    d: ['folha', 'brasa', 'gelo', 'agua', 'cristal', 'nuvem', 'lua'].map((especie, i) => ({ especie, x: -61.5 + i * 4.5, z: 237 + (i % 2) * 2.2, idade: 0.75, giro: 0.6 - i * 0.14, pose: 'parado' })),
    cam: [13.5, 4.5, 19], mira: [13.5, 1.8, 0], fov: 48,
  },
  praia: { d: [{ x: 416, z: 232, idade: 0.85, acima: 5, giro: 2.4, pose: 'planando' }], cam: [-9, 8, 15], mira: [9, -4, -9], fov: 55 },
  floresta: { d: [{ x: -355, z: 155, idade: 0.85, acima: 0, giro: 2.5, pose: 'andando' }], cam: [-2, 5, 13], mira: [1, 2, -6], fov: 52 },
};

const V = VISTAS[vista] ?? VISTAS.voo;
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('mundo'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const cena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(V.fov, 1, 0.5, 4000);
const ceu = criarCeu(cena, { hora: url.get('hora') || 'dia' });
const [p0] = V.d;
const y0 = Math.max(0, alturaDoTerreno(p0.x, p0.z)) + (p0.acima ?? 0);
const foco = new THREE.Vector3(p0.x, y0, p0.z);

const espalhar = criarEspalhamento(cena);
const lugares = criarLugares(cena);
let agua;
let relva = null;
let copas = null;
if (antes) {
  criarTerreno(cena, foco);
  agua = criarAgua(cena);
} else {
  criarChaoSuave(cena, foco);
  agua = criarAguaViva(cena);
  relva = criarRelva(cena);
  copas = melhorarCopas(espalhar.instancias);
  melhorarCeu(ceu);
  melhorarNuvens(cena);
}

const dragoes = V.d.map((d) => {
  const base = criarDragao({ especie: d.especie ?? 'elis', idade: d.idade });
  const dragao = antes ? juntarDragao(base) : acabarDragao(juntarDragao(vestirDragao(base)));
  dragao.raiz.position.set(d.x, Math.max(0, alturaDoTerreno(d.x, d.z)) + (d.acima ?? 0), d.z);
  dragao.raiz.rotation.y = d.giro;
  cena.add(dragao.raiz);
  return { dragao, ...d };
});

camera.position.set(foco.x + V.cam[0], foco.y + V.cam[1], foco.z + V.cam[2]);
camera.position.y = Math.max(camera.position.y, alturaDoTerreno(camera.position.x, camera.position.z) + 1.5);
camera.lookAt(foco.x + V.mira[0], foco.y + V.mira[1], foco.z + V.mira[2]);
ceu.focarSombra(foco.x, foco.y, foco.z);
ceu.seguirCamera(camera.position);

function redimensionar() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', redimensionar);
redimensionar();

window.__cena = { renderer, cena, camera, dragoes };
let quadros = 0;
renderer.setAnimationLoop((ms) => {
  const t = parado ? tempoFixo : ms / 1000;
  for (const { dragao, pose } of dragoes) aplicarPose(dragao, pose, t, { inclinacao: pose === 'planando' ? 0.16 : 0 });
  espalhar.atualizar(camera.position);
  lugares.atualizar(t, camera.position);
  agua.atualizar(t, foco.x, foco.z);
  relva?.atualizar(t, foco);
  copas?.atualizar(t);
  renderer.render(cena, camera);
  quadros += 1;
  if (parado && quadros === 4) {
    document.title = 'pronto';
    renderer.setAnimationLoop(null);
  }
});
