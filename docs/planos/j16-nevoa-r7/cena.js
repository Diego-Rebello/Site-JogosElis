// cena.js — referência R7 do Buraco Azul (cenas fixas + modo interativo ?nadar=1).
import * as THREE from 'three';
import {
  BURACO_AZUL, CAVERNA_AZUL, LUGARES_AZUL, POCO_AZUL, buracoAzul, corDoBuracoAzul, dentroDoPocoDesenhado,
  raioLivreNoPoco,
} from './buraco-azul.js';
import {
  conchaPresenteMalha, criarCaminhoDeLuzes, criarCavernaAzul, criarCoraisDoBuraco,
  criarOndasDeCanto, criarParedeDoPoco, criarRespingos, farolDoBuracoAzul, modeloBaleia, moitaDoFujaoAzul,
} from './pecas-azul.js';
import { montarTelaR7 } from './telas.js';
import { definirIlhasExtras, alturaDoTerreno } from '../../../Games/ilhas-dos-dragoes/mundo.js';

const params = new URLSearchParams(location.search);
const vista = params.get('vista') || 'anel-cima';
const tela = params.get('tela') || '';
const nadar = params.get('nadar') === '1';

definirIlhasExtras([buracoAzul()]);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
document.body.append(renderer.domElement);

const cena = new THREE.Scene();
cena.background = new THREE.Color(0xb8dff2);
cena.fog = new THREE.Fog(0xb8dff2, 60, 420);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.2, 2200);
const hemi = new THREE.HemisphereLight(0xd9f2ff, 0x3a6484, 1.35);
const sol = new THREE.DirectionalLight(0xfff2dc, 2.2);
sol.position.set(1620, 140, 320);
cena.add(hemi, sol);

// Terreno da ilha (amostragem local de alta resolução para provar zero frestas)
function montarTerrenoLocal() {
  const tam = 420;
  const seg = 110;
  const geo = new THREE.PlaneGeometry(tam, tam, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const cores = new Float32Array(pos.count * 3);
  const cor = new THREE.Color();
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i) + BURACO_AZUL.x;
    const z = pos.getZ(i) + BURACO_AZUL.z;
    const y = alturaDoTerreno(x, z);
    pos.setXYZ(i, x, y, z);
    cor.setHex(corDoBuracoAzul(x, y, z, 0, 0));
    cores[i * 3] = cor.r;
    cores[i * 3 + 1] = cor.g;
    cores[i * 3 + 2] = cor.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  // Como no jogo: o que cabe dentro do poço não é relevo, e sim a peça da parede, com a boca da caverna aberta
  const passo = tam / seg;
  const indice = [];
  for (let l = 0; l < seg; l += 1) {
    for (let c = 0; c < seg; c += 1) {
      const x = BURACO_AZUL.x - tam / 2 + c * passo;
      const z = BURACO_AZUL.z - tam / 2 + l * passo;
      if (dentroDoPocoDesenhado(x, x + passo, z, z + passo)) continue;
      const a = l * (seg + 1) + c;
      const b = a + seg + 1;
      indice.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  geo.setIndex(indice);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide }));
}

const terreno = montarTerrenoLocal();
cena.add(terreno);

// Plano do fundo do mar com furo circular sob o anel (sem tapar o poço)
const fundoShape = new THREE.Shape();
fundoShape.moveTo(-2500, -2500);
fundoShape.lineTo(2500, -2500);
fundoShape.lineTo(2500, 2500);
fundoShape.lineTo(-2500, 2500);
fundoShape.closePath();
const furo = new THREE.Path();
furo.absarc(BURACO_AZUL.x, -BURACO_AZUL.z, POCO_AZUL.raioFuroFundo, 0, Math.PI * 2, true);
fundoShape.holes.push(furo);
const fundoMar = new THREE.Mesh(
  new THREE.ShapeGeometry(fundoShape, 48),
  new THREE.MeshStandardMaterial({ color: 0x265c78, roughness: 0.95 }),
);
fundoMar.rotation.x = -Math.PI / 2;
fundoMar.position.y = -12.5;
cena.add(fundoMar);

// Superfície da água com círculo escuro sobre o poço
const aguaGeo = new THREE.CircleGeometry(380, 64);
aguaGeo.rotateX(-Math.PI / 2);
const agua = new THREE.Mesh(
  aguaGeo,
  new THREE.MeshStandardMaterial({ color: 0x35b6c4, transparent: true, opacity: 0.62, side: THREE.DoubleSide, roughness: 0.25 }),
);
agua.position.set(BURACO_AZUL.x, 0, BURACO_AZUL.z);
cena.add(agua);

const discoEscuro = new THREE.Mesh(
  new THREE.CircleGeometry(POCO_AZUL.raio + 2, 48).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0x051428, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
);
discoEscuro.position.set(POCO_AZUL.x, 0.05, POCO_AZUL.z);
cena.add(discoEscuro);

const borda = criarParedeDoPoco(alturaDoTerreno);
const corais = criarCoraisDoBuraco(alturaDoTerreno);
const caverna = criarCavernaAzul();
const luzes = criarCaminhoDeLuzes();
const farol = farolDoBuracoAzul();
farol.position.set(LUGARES_AZUL.farol.x, Math.max(0, alturaDoTerreno(LUGARES_AZUL.farol.x, LUGARES_AZUL.farol.z)), LUGARES_AZUL.farol.z);
const moita = moitaDoFujaoAzul();
moita.position.set(LUGARES_AZUL.moita.x, Math.max(0, alturaDoTerreno(LUGARES_AZUL.moita.x, LUGARES_AZUL.moita.z)), LUGARES_AZUL.moita.z);
const concha = conchaPresenteMalha();
concha.position.set(LUGARES_AZUL.concha.x, LUGARES_AZUL.concha.y, LUGARES_AZUL.concha.z);
const baleiaMae = modeloBaleia({ filhote: false });
baleiaMae.position.set(LUGARES_AZUL.maeBaleia.x, -0.95, LUGARES_AZUL.maeBaleia.z);
const baleiaFilhote = modeloBaleia({ filhote: true });
baleiaFilhote.position.set(LUGARES_AZUL.filhoteBaleia.x, -0.35, LUGARES_AZUL.filhoteBaleia.z);
const respingos = criarRespingos();
respingos.visible = false;
const ondas = criarOndasDeCanto();
const lanterna = new THREE.PointLight(0xd9f6ff, 0, 26, 1.3);
cena.add(borda, corais, caverna, luzes, farol, moita, concha, baleiaMae, baleiaFilhote, ondas, respingos, lanterna);

// Peça de referência do dragão para provar visibilidade em 58 m
const dragaoRef = new THREE.Mesh(
  new THREE.CapsuleGeometry(0.9, 2.2, 6, 10),
  new THREE.MeshStandardMaterial({ color: 0x3fb7b0, roughness: 0.6 }),
);
dragaoRef.rotation.x = Math.PI / 2;
cena.add(dragaoRef);

let prof = 26;
let comLanterna = false;

function aplicarSubmerso(p, l) {
  prof = p;
  comLanterna = l;
  const sub = p > 0;
  if (!sub) {
    cena.background.setHex(0xb8dff2);
    cena.fog.color.setHex(0xb8dff2);
    cena.fog.near = 200;
    cena.fog.far = 1100;
    hemi.intensity = 1.35;
    lanterna.intensity = 0;
    discoEscuro.visible = true;
    agua.visible = true;
    return;
  }
  const t = Math.min(1, p / 60);
  const bg = new THREE.Color(0x1d6f93).lerp(new THREE.Color(0x051428), t);
  cena.background.copy(bg);
  cena.fog.color.copy(bg);
  cena.fog.near = 4;
  cena.fog.far = p <= 26 ? 60 - (p / 26) * 15 : 45 - ((p - 26) / 34) * 15;
  hemi.intensity = Math.max(0.32, 0.9 - t * 0.55);
  lanterna.intensity = l ? 55 : 0;
  discoEscuro.visible = false;
  agua.visible = true;
  corais.userData.atualizarCores(p, l, lanterna.position);
}

const VISTAS = {
  'anel-cima': () => {
    aplicarSubmerso(0, false);
    camera.position.set(1700, 220, 650);
    camera.lookAt(1705, 0, 440);
    dragaoRef.visible = false;
    farol.userData.atualizar(1, true, { fatorNoite: 0 });
  },
  'borda-cima': () => {
    aplicarSubmerso(0, false);
    camera.position.set(1760, 34, 392);
    camera.lookAt(1724, -10, 478);
    dragaoRef.visible = false;
  },
  'borda-baixo': () => {
    aplicarSubmerso(14, true);
    camera.position.set(1720, -16, 478);
    camera.lookAt(1760, -8, 478);
    lanterna.position.set(1735, -14, 478);
    dragaoRef.position.set(1730, -14, 478);
  },
  'prof-5': () => { aplicarSubmerso(5, false); camera.position.set(1718, -5, 478); camera.lookAt(1755, -5, 478); dragaoRef.position.set(1726, -5, 478); },
  'prof-15': () => { aplicarSubmerso(15, false); camera.position.set(1718, -15, 478); camera.lookAt(1755, -15, 478); dragaoRef.position.set(1726, -15, 478); },
  'prof-26-com': () => { aplicarSubmerso(26, true); camera.position.set(1730, -26, 478); camera.lookAt(1772, -26, 478); lanterna.position.set(1748, -26, 478); dragaoRef.position.set(1744, -26, 478); },
  'prof-26-sem': () => { aplicarSubmerso(26, false); camera.position.set(1730, -26, 478); camera.lookAt(1772, -26, 478); dragaoRef.position.set(1744, -26, 478); },
  'prof-40-com': () => { aplicarSubmerso(40, true); camera.position.set(1718, -40, 478); camera.lookAt(1752, -40, 478); lanterna.position.set(1730, -40, 478); dragaoRef.position.set(1726, -40, 478); },
  'prof-40-sem': () => { aplicarSubmerso(40, false); camera.position.set(1718, -40, 478); camera.lookAt(1752, -40, 478); dragaoRef.position.set(1726, -40, 478); },
  'prof-58-com': () => { aplicarSubmerso(58, true); camera.position.set(1722, -57, 478); camera.lookAt(1745, -58, 478); lanterna.position.set(1734, -56, 478); dragaoRef.position.set(1730, -57, 478); },
  'prof-58-sem': () => { aplicarSubmerso(58, false); camera.position.set(1722, -57, 478); camera.lookAt(1745, -58, 478); dragaoRef.position.set(1730, -57, 478); },
  'parede-frente': () => { aplicarSubmerso(32, true); camera.position.set(1744, -30, 486); camera.lookAt(1772, -26, 478); lanterna.position.set(1756, -32, 478); dragaoRef.position.set(1752, -32, 478); },
  caverna: () => {
    aplicarSubmerso(26, true);
    camera.position.set(CAVERNA_AZUL.x - 4, CAVERNA_AZUL.y, CAVERNA_AZUL.z);
    camera.lookAt(CAVERNA_AZUL.x + 18, CAVERNA_AZUL.y + 1, CAVERNA_AZUL.z);
    lanterna.position.set(CAVERNA_AZUL.x + 6, CAVERNA_AZUL.y, CAVERNA_AZUL.z);
    dragaoRef.visible = false;
  },
  'caminho-luzes': () => {
    aplicarSubmerso(36, false);
    luzes.userData.atualizar(1, { ativos: 5, lanternaAcesa: false, piscarForte: true, visivel: true });
    camera.position.set(1706, -24, 468);
    camera.lookAt(1738, -44, 484);
    dragaoRef.visible = false;
  },
  'filhote-anel': () => {
    aplicarSubmerso(0, false);
    camera.position.set(LUGARES_AZUL.filhoteBaleia.x + 14, 8, LUGARES_AZUL.filhoteBaleia.z + 16);
    camera.lookAt(LUGARES_AZUL.filhoteBaleia.x, 0, LUGARES_AZUL.filhoteBaleia.z);
    dragaoRef.visible = false;
  },
  'abertura-recife': () => {
    aplicarSubmerso(0, false);
    camera.position.set(1520, 42, 520);
    camera.lookAt(1585, 0, 430);
    dragaoRef.visible = false;
  },
  'salto-por-do-sol': () => {
    aplicarSubmerso(0, false);
    cena.background.setHex(0xffa970);
    cena.fog.color.setHex(0xffa970);
    const M = LUGARES_AZUL.maeBaleia;
    // Os dois de perfil, de sul para norte, com o Sol baixo atrás
    for (const [b, x, y, z, ergue] of [[baleiaMae, M.x, 9, M.z, 0.1], [baleiaFilhote, M.x + 9, 5.5, M.z + 7, 0.35]]) {
      b.position.set(x, y, z);
      b.rotation.set(0, Math.PI / 2, ergue, 'YXZ');
    }
    respingos.visible = true;
    respingos.userData.atualizar([{ x: M.x, z: M.z + 12, t: 0.7, raio: 5 }, { x: M.x + 9, z: M.z + 14.5, t: 0.4, raio: 3 }]);
    farol.userData.atualizar(1, true, { fatorNoite: 0.4 });
    camera.position.set(M.x + 38, 5.2, M.z + 5);
    camera.lookAt(M.x, 7, M.z);
    dragaoRef.visible = false;
  },
};

(VISTAS[vista] ?? VISTAS['anel-cima'])();
if (vista !== 'caminho-luzes') {
  luzes.userData.atualizar(0, { visivel: false });
}
montarTelaR7(tela, { prof, lanterna: comLanterna });

// Modo interativo ?nadar=1 para provar parede, câmera, escuro e borda
if (nadar) {
  const pos = new THREE.Vector3(POCO_AZUL.x, -26, POCO_AZUL.z);
  const teclas = new Set();
  window.addEventListener('keydown', e => teclas.add(e.code));
  window.addEventListener('keyup', e => teclas.delete(e.code));
  const loop = () => {
    if (teclas.has('KeyW')) pos.x += 0.4;
    if (teclas.has('KeyS')) pos.x -= 0.4;
    if (teclas.has('KeyA')) pos.z -= 0.4;
    if (teclas.has('KeyD')) pos.z += 0.4;
    if (teclas.has('Space')) pos.y = Math.min(-1, pos.y + 0.35);
    if (teclas.has('ShiftLeft')) pos.y = Math.max(-58.5, pos.y - 0.35);
    const rMax = raioLivreNoPoco(pos.y);
    const dx = pos.x - POCO_AZUL.x;
    const dz = pos.z - POCO_AZUL.z;
    const r = Math.hypot(dx, dz);
    if (r > rMax) {
      pos.x = POCO_AZUL.x + (dx / r) * rMax;
      pos.z = POCO_AZUL.z + (dz / r) * rMax;
    }
    aplicarSubmerso(Math.max(0, -pos.y), true);
    dragaoRef.position.copy(pos);
    lanterna.position.set(pos.x + 2, pos.y, pos.z);
    camera.position.set(pos.x - 9, pos.y + 2, pos.z);
    camera.lookAt(pos);
    renderer.render(cena, camera);
    requestAnimationFrame(loop);
  };
  loop();
} else {
  renderer.render(cena, camera);
}

window.__cena = { renderer, cena, camera };
document.title = 'pronto';
