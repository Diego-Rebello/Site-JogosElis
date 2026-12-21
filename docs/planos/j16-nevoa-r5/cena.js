// cena.js — referência R5 (“Ilha das Pegadas”), montada com os módulos do jogo.
import * as THREE from 'three';
import { definirAlem } from '../../../Games/ilhas-dos-dragoes/alem-ponte.js';
import { alturaDoTerreno, definirIlhasExtras } from '../../../Games/ilhas-dos-dragoes/mundo.js';
import { criarAgua } from '../../../Games/ilhas-dos-dragoes/cena/agua.js';
import { criarCeu } from '../../../Games/ilhas-dos-dragoes/cena/ceu.js';
import { aplicarPose } from '../../../Games/ilhas-dos-dragoes/cena/dragao.js';
import { montarDragao } from '../../../Games/ilhas-dos-dragoes/cena/dragao-pele.js';
import { criarEspalhamento } from '../../../Games/ilhas-dos-dragoes/cena/espalhar.js';
import { criarTerreno } from '../../../Games/ilhas-dos-dragoes/cena/terreno.js';
import { COR_NEVOA } from '../../../Games/ilhas-dos-dragoes/cena/pecas-alem.js';
import {
  ILHA_DAS_PEGADAS, LUGARES_PEGADAS as L, RIO_PEGADAS, TRILHAS_PEGADAS, ilhaDasPegadas,
} from './ilha-das-pegadas.js';
import {
  criarTrilhaNoChao, farolDasPegadas, marcadoresDoRaso, modeloCacador, modeloPescocudo,
  modeloPterossauro, modeloTresDedos, moitaDoFujao, pegadaGigante4m, ramoPresente,
} from './pecas-pegadas.js';
import { montarTela } from './telas.js';

const url = new URLSearchParams(location.search);
const vista = url.get('vista') || 'vale';
const tela = url.get('tela') || '';
const nivel = url.get('nivel') || 'desafio';
const hora = url.get('hora') || (vista === 'farol-noite' ? 'noite' : 'dia');
const noite = hora === 'noite';

// Sem o pedaço na ponte, o espalhamento não sabe onde fica a manada e planta árvores no meio dela.
definirAlem(await import('../../../Games/ilhas-dos-dragoes/alem.js'));
definirIlhasExtras([ilhaDasPegadas()]);
const chao = (x, z) => Math.max(0, alturaDoTerreno(x, z));

const VISTAS = {
  'ilha-longe': { cam: [990, 88, 220], mira: [1235, 16, 20], aceso: false },
  vale: { cam: [1152, 22, 12], mira: [1235, 12, 20], aceso: false },
  trilhas: { cam: [1172, 18, -14], mira: [1202, 7, -44], aceso: false },
  pescocudo: { cam: [1316, 15, 58], mira: [1330, 12, 42], aceso: false },
  'tres-dedos': { cam: [1207, 11, 102], mira: [1218, 9, 92], aceso: false },
  cacador: { cam: [1209, 10, -49], mira: [1218, 8, -58], aceso: false },
  pterossauro: { cam: [1330, 47, -34], mira: [1342, 44, -48], aceso: false },
  manada: { cam: [1302, 17, 66], mira: [1330, 9, 42], aceso: false },
  fujao: { cam: [1211, 13, 28], mira: [1225, 9, 16], aceso: false },
  'farol-apagado': { cam: [1206, 20, 44], mira: [1235, 15, 20], aceso: false },
  'farol-aceso': { cam: [1192, 26, 62], mira: [1238, 18, 20], aceso: true },
  'farol-noite': { cam: [1192, 26, 62], mira: [1238, 18, 20], aceso: true },
  pegadona: { cam: [1241, 14, 18], mira: [1249, 7.6, 8], aceso: true },
};
const V = VISTAS[vista] ?? VISTAS.vale;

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
  nevoa: { dia: [70, V.aceso ? 650 : 430], noite: [60, V.aceso ? 600 : 380] },
  ceu: {
    dia: { topo: COR_NEVOA.alto, horizonte: COR_NEVOA.horizonte },
    noite: { topo: 0x101b33, horizonte: 0x22324a },
  },
});
ceu.atualizarTempo(noite ? 22 : 10);
ceu.seguirCamera(camera.position);

criarTerreno(cena, { x: ILHA_DAS_PEGADAS.x, z: ILHA_DAS_PEGADAS.z }, { folha: 2, corDoFundo: 0x2a5f7c });
const agua = criarAgua(cena, {
  folha: 2,
  foco: { x: ILHA_DAS_PEGADAS.x, z: ILHA_DAS_PEGADAS.z },
  imediato: true,
  tons: { raso: COR_NEVOA.raso, fundo: COR_NEVOA.fundo, rasoNoite: 0x2a6aa0, fundoNoite: 0x0c2440 },
});
if (noite) agua.atualizarNoite(1);
criarEspalhamento(cena, { folha: 2 });

const farol = farolDasPegadas({ rumoRad: Math.PI / 2 });
farol.position.set(L.farol.x, chao(L.farol.x, L.farol.z), L.farol.z);
farol.userData.atualizar(1.2, V.aceso, { fatorNoite: noite ? 1 : 0 });
cena.add(farol);

for (const tr of TRILHAS_PEGADAS) {
  const m = criarTrilhaNoChao(tr, alturaDoTerreno);
  m.userData.atualizar(1.0, { acesa: vista === 'trilhas', faro: true });
  cena.add(m);
}

const raso = marcadoresDoRaso(RIO_PEGADAS.raso, alturaDoTerreno);
cena.add(raso);

const moita = moitaDoFujao();
moita.position.set(L.moita.x, chao(L.moita.x, L.moita.z), L.moita.z);
cena.add(moita);

const pegadona = pegadaGigante4m();
pegadona.position.set(L.pegadona.x, chao(L.pegadona.x, L.pegadona.z), L.pegadona.z);
pegadona.visible = V.aceso;
cena.add(pegadona);

const ramo = ramoPresente();
ramo.position.set(L.ramo.x, chao(L.ramo.x, L.ramo.z), L.ramo.z);
ramo.visible = V.aceso;
cena.add(ramo);

// Bichos
const manadaOffsets = [[0, 0], [-10, -8], [10, -7], [-11, 9], [11, 10]];
for (const [ox, oz] of manadaOffsets) {
  const p = modeloPescocudo();
  const px = L.manada.x + ox;
  const pz = L.manada.z + oz;
  p.raiz.position.set(px, chao(px, pz), pz);
  p.raiz.rotation.y = Math.atan2(-ox, -oz);
  cena.add(p.raiz);
}
const filhoteP = modeloPescocudo({ escala: 0.35, corCorpo: 0x76b8c4 });
filhoteP.raiz.position.set(L.filhote.x, chao(L.filhote.x, L.filhote.z), L.filhote.z);
cena.add(filhoteP.raiz);

const td = modeloTresDedos();
td.raiz.position.set(L.trilhaGordinha.donoX, chao(L.trilhaGordinha.donoX, L.trilhaGordinha.donoZ), L.trilhaGordinha.donoZ);
cena.add(td.raiz);

const cac = modeloCacador();
cac.raiz.position.set(L.trilhaFina.donoX, chao(L.trilhaFina.donoX, L.trilhaFina.donoZ), L.trilhaFina.donoZ);
cena.add(cac.raiz);

const ptero = modeloPterossauro();
ptero.raiz.position.set(1342, 44, -48); // na volta que ele faz em torno do vulcão, e não dentro da cratera
ptero.raiz.rotation.y = -0.4;
cena.add(ptero.raiz);

// Ela ao lado da pegada de 4 m (escala real)
if (vista === 'pegadona') {
  const elis = montarDragao({ especie: 'elis', idade: 1, cores: { corpo: 0x2b8fb9, barriga: 0x3fb7b0, asa: 0x3fb7b0 } });
  elis.raiz.position.set(L.pegadona.x - 3.6, chao(L.pegadona.x - 3.6, L.pegadona.z + 2.2), L.pegadona.z + 2.2);
  elis.raiz.rotation.y = 1.2;
  aplicarPose(elis, 'parado', 0.97, { noAr: false });
  cena.add(elis.raiz);
}

montarTela(tela, nivel);
renderer.render(cena, camera);
window.__cena = { renderer, cena, camera };
document.title = 'pronto';
