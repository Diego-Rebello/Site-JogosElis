// cena.js — referência R6 (“Jardim Gigante”), montada com os módulos do jogo.
import * as THREE from 'three';
import { alturaDoTerreno, definirIlhasExtras } from '../../../Games/ilhas-dos-dragoes/mundo.js';
import { criarAgua } from '../../../Games/ilhas-dos-dragoes/cena/agua.js';
import { criarCeu } from '../../../Games/ilhas-dos-dragoes/cena/ceu.js';
import { aplicarPose } from '../../../Games/ilhas-dos-dragoes/cena/dragao.js';
import { montarDragao } from '../../../Games/ilhas-dos-dragoes/cena/dragao-pele.js';
import { criarTerreno } from '../../../Games/ilhas-dos-dragoes/cena/terreno.js';
import { COR_NEVOA } from '../../../Games/ilhas-dos-dragoes/cena/pecas-alem.js';
import {
  BOTOES_JARDIM, JARDIM_GIGANTE, LUGARES_JARDIM as L, jardimGigante,
} from './jardim-gigante.js';
import {
  colmeiaGigante, criarBorboletasJardim, criarFloresGigantes, criarFrutosGigantes,
  criarPolenNasAsas, desenhoDoRabo, farolDoJardim, florDaNoite, florPresenteMalha,
  modeloAbelha, moitaDoFujaoJardim,
} from './pecas-jardim.js';
import { montarTela } from './telas.js';

const url = new URLSearchParams(location.search);
const vista = url.get('vista') || 'jardim-fechado';
const tela = url.get('tela') || '';
const nivel = url.get('nivel') || 'aventura';
const noite = vista === 'flor-noite';
const aberto = ['jardim-aberto', 'frutos', 'borboletas-farol', 'rabo-cima'].includes(vista);
const aceso = ['borboletas-farol', 'rabo-cima'].includes(vista);

definirIlhasExtras([jardimGigante()]);
const chao = (x, z) => Math.max(0, alturaDoTerreno(x, z));

const VISTAS = {
  'jardim-fechado': { cam: [1585, 42, -310], mira: [1695, 10, -395] },
  'jardim-aberto': { cam: [1585, 42, -310], mira: [1695, 10, -395] },
  'cores-flores': { cam: [1642, 16, -382], mira: [1666, 8, -424] },
  'entre-caules': { cam: [1626, 10, -388], mira: [1666, 9, -420] },
  colmeia: { cam: [1656, 13, -381], mira: [1670, 10, -395] },
  'polen-asas': { cam: [1646, 12, -349], mira: [1658, 9, -354] },
  'flor-noite': { cam: [1731, 13, -434], mira: [1742, 10, -445] },
  frutos: { cam: [1660, 16, -314], mira: [1682, 9, -326] },
  'borboletas-farol': { cam: [1652, 24, -348], mira: [1695, 18, -395] },
  'rabo-cima': { cam: [1728, 76, -340], mira: [1728, 6, -362] },
};
const V = VISTAS[vista] ?? VISTAS['jardim-fechado'];

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('mundo'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const cena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.5, 4000);
camera.position.set(...V.cam);
camera.lookAt(...V.mira);

const ceu = criarCeu(cena);
ceu.vestirFolha({
  x: 1600,
  z: 0,
  nevoa: { dia: [70, aceso ? 650 : 430], noite: [60, aceso ? 600 : 380] },
  ceu: {
    dia: { topo: COR_NEVOA.alto, horizonte: COR_NEVOA.horizonte },
    noite: { topo: 0x101b33, horizonte: 0x22324a },
  },
});
ceu.atualizarTempo(noite ? 22 : 10);
ceu.seguirCamera(camera.position);

criarTerreno(cena, { x: JARDIM_GIGANTE.x, z: JARDIM_GIGANTE.z }, { folha: 2, corDoFundo: 0x2a5f7c });
const agua = criarAgua(cena, {
  folha: 2,
  foco: { x: JARDIM_GIGANTE.x, z: JARDIM_GIGANTE.z },
  imediato: true,
  tons: { raso: COR_NEVOA.raso, fundo: COR_NEVOA.fundo, rasoNoite: 0x2a6aa0, fundoNoite: 0x0c2440 },
});
if (noite) agua.atualizarNoite(1);

const flores = criarFloresGigantes(alturaDoTerreno);
flores.userData.aplicarEstado({
  abertasSet: new Set(vista === 'cores-flores' ? BOTOES_JARDIM.slice(0, 4).map(b => b.id) : []),
  jardimAberto: aberto,
});
cena.add(flores);

const colmeia = colmeiaGigante();
colmeia.position.set(L.colmeia.x, chao(L.colmeia.x, L.colmeia.z), L.colmeia.z);
const abelha = modeloAbelha();
abelha.userData.atualizar(1.2, noite);
colmeia.add(abelha);
cena.add(colmeia);

const fNoite = florDaNoite();
fNoite.position.set(L.florDaNoite.x, chao(L.florDaNoite.x, L.florDaNoite.z), L.florDaNoite.z);
fNoite.userData.atualizar(1.4, { ehNoite: noite, comMariposas: noite });
cena.add(fNoite);

const frutos = criarFrutosGigantes(alturaDoTerreno);
frutos.visible = aberto;
cena.add(frutos);

const borboletas = criarBorboletasJardim(L.farol);
borboletas.userData.atualizar(1.6, aceso);
cena.add(borboletas);

const rabo = desenhoDoRabo(alturaDoTerreno);
cena.add(rabo);

const farol = farolDoJardim();
farol.position.set(L.farol.x, chao(L.farol.x, L.farol.z), L.farol.z);
farol.userData.atualizar(1.2, aceso, { fatorNoite: noite ? 1 : 0 });
cena.add(farol);

const moita = moitaDoFujaoJardim();
moita.position.set(L.moita.x, chao(L.moita.x, L.moita.z), L.moita.z);
cena.add(moita);

const florPres = florPresenteMalha();
florPres.position.set(L.florPresente.x, chao(L.florPresente.x, L.florPresente.z), L.florPresente.z);
florPres.visible = aceso;
cena.add(florPres);

if (vista === 'polen-asas') {
  const dragao = montarDragao({ idade: 2 });
  dragao.raiz.position.set(1656, chao(1656, -354) + 1.4, -354);
  dragao.raiz.rotation.y = -1.2;
  aplicarPose(dragao, 'voando', 0.4, { noAr: true });
  const polen = criarPolenNasAsas();
  polen.userData.atualizar(0.5, 'rosa');
  dragao.raiz.add(polen);
  cena.add(dragao.raiz);
}

montarTela(tela, nivel);
renderer.render(cena, camera);
window.__cena = { cena, camera, renderer };
document.title = 'pronto';
