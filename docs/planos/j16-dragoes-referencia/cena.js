// cena.js — a referência de arte do J16 (Ilhas dos Dragões). NÃO é o jogo.
//
// Monta o arquipélago a partir de mundo.js, espalha as peças de pecas.js e põe os dragões de
// dragao.js. Cada "vista" é uma captura da pasta capturas/. Parâmetros:
//   ?vista=jogo|geral|dragoes|especies|ninho|floresta|vulcao|gelo|lagoa|canion|ceu|noite|chao
//   ?hora=dia|tarde|noite      (a vista noite já liga a noite)
//   ?parado[&tempo=s]          congela num instante (as capturas usam)
//   ?hud                       mostra a interface por cima (só na vista jogo)
//   ?medir                     escreve chamadas de desenho e triângulos no título do console

import * as THREE from 'three';
import {
  ILHAS, ILHAS_DO_CEU, CORRENTE_DE_AR, LUGARES, RIOS, alturaDoTerreno, corDoChao, criarSorteio, inclinacao, ruido, noChao,
} from './mundo.js';
import * as P from './pecas.js';
import * as PB from './pecas-bichos.js';
import { criarCachoeira, criarGeleira, criarRiacho } from './rios.js';
import { LISTA_ENFEITES, anexarEnfeite, criarBau } from './enfeites.js';
import { MODELOS_SEGREDOS, criarSegredo } from './segredos.js';
import { criarDragao, aplicarPose } from './dragao.js';

const url = new URLSearchParams(location.search);
const VISTA = url.get('vista') || 'jogo';
const HORA = url.get('hora') || (VISTA === 'noite' ? 'noite' : (VISTA === 'canion' || VISTA === 'vulcao' ? 'tarde' : 'dia'));
const PARADO = url.has('parado');
const TEMPO_FIXO = Number(url.get('tempo') ?? 0.97); // 0,97 s = asas abertas na horizontal

// ---------------------------------------------------------------------------------------------
// Céu, luz e cores por hora do dia
// ---------------------------------------------------------------------------------------------

const CEU = {
  dia: { topo: 0x4f9fea, horizonte: 0xcdebff, baixo: 0xb8e2f5, hemi: [0xe4f3ff, 0xb5a07e, 1.5], sol: [0xfff1dc, 2.7], solDir: [0.45, 0.82, -0.42], agua: 0x3bb3d3 },
  tarde: { topo: 0x6a8fd8, horizonte: 0xffd2a8, baixo: 0xf3c9a6, hemi: [0xffe6d0, 0x8a7a5a, 1.35], sol: [0xffd2a0, 2.5], solDir: [-0.75, 0.42, -0.2], agua: 0x3fa6c8 },
  noite: { topo: 0x081433, horizonte: 0x1f3768, baixo: 0x16284f, hemi: [0x5a74c8, 0x1a2238, 0.55], sol: [0xbcd0ff, 0.75], solDir: [-0.3, 0.75, 0.55], agua: 0x1d4f84 },
}[HORA];

const canvas = document.createElement('canvas');
document.body.prepend(canvas);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;

const cena = new THREE.Scene();
cena.fog = new THREE.Fog(CEU.horizonte, 260, 1350);
const camera = new THREE.PerspectiveCamera(55, 1, 0.5, 4000);

// Domo do céu em degradê (sem textura)
const domo = new THREE.Mesh(
  new THREE.SphereGeometry(2600, 32, 16),
  new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      topo: { value: new THREE.Color(CEU.topo) },
      horizonte: { value: new THREE.Color(CEU.horizonte) },
      baixo: { value: new THREE.Color(CEU.baixo) },
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 topo; uniform vec3 horizonte; uniform vec3 baixo; varying vec3 vDir;
      void main(){ float h = vDir.y; vec3 c = h > 0.0 ? mix(horizonte, topo, pow(smoothstep(0.0, 0.55, h), 0.8)) : mix(horizonte, baixo, smoothstep(0.0, -0.2, h));
      gl_FragColor = vec4(c, 1.0); }`,
  }),
);
cena.add(domo);

cena.add(new THREE.HemisphereLight(...CEU.hemi));
const sol = new THREE.DirectionalLight(...CEU.sol);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
sol.shadow.camera.left = -70; sol.shadow.camera.right = 70;
sol.shadow.camera.top = 70; sol.shadow.camera.bottom = -70;
sol.shadow.camera.near = 1; sol.shadow.camera.far = 400;
sol.shadow.bias = -0.0005;
sol.shadow.normalBias = 0.4;
cena.add(sol, sol.target);
const DIR_SOL = new THREE.Vector3(...CEU.solDir).normalize();

function focarSombra(x, y, z) {
  sol.target.position.set(x, y, z);
  sol.position.set(x, y, z).addScaledVector(DIR_SOL, 180);
}

// Disco do sol / lua no céu
const astro = new THREE.Mesh(
  new THREE.CircleGeometry(HORA === 'noite' ? 40 : 70, 32),
  new THREE.MeshBasicMaterial({ color: HORA === 'noite' ? 0xf4f1dc : 0xfff6d8, fog: false, transparent: true, opacity: HORA === 'noite' ? 1 : 0.9 }),
);
astro.position.copy(DIR_SOL).multiplyScalar(2300);
astro.lookAt(0, 0, 0);
cena.add(astro);

// ---------------------------------------------------------------------------------------------
// Chão: pedaços de 100 m com triângulos de 4 m, cor por triângulo (visual "low poly")
// ---------------------------------------------------------------------------------------------

const TAM_PEDACO = 100;
const PASSO = 4;
const corTmp = new THREE.Color();
const corFundo = new THREE.Color(0x2c77a8);

function montarPedaco(x0, z0) {
  const n = TAM_PEDACO / PASSO;
  const alt = [];
  let max = -Infinity;
  for (let i = 0; i <= n; i += 1) {
    for (let j = 0; j <= n; j += 1) {
      const h = alturaDoTerreno(x0 + j * PASSO, z0 + i * PASSO);
      alt.push(h);
      if (h > max) max = h;
    }
  }
  if (max < -9.5) return null; // mar fundo: fica com o fundo plano
  const pos = [];
  const cor = [];
  const v = (i, j) => [x0 + j * PASSO, alt[i * (n + 1) + j], z0 + i * PASSO];
  const a = new THREE.Vector3(); const b = new THREE.Vector3(); const c = new THREE.Vector3();
  const nrm = new THREE.Vector3();
  const tri = (p1, p2, p3) => {
    a.set(...p1); b.set(...p2); c.set(...p3);
    nrm.subVectors(c, b).cross(a.clone().sub(b)).normalize();
    if (nrm.y < 0) nrm.negate();
    const cx = (p1[0] + p2[0] + p3[0]) / 3;
    const cy = (p1[1] + p2[1] + p3[1]) / 3;
    const cz = (p1[2] + p2[2] + p3[2]) / 3;
    const s = Math.sqrt(Math.max(0, 1 - nrm.y * nrm.y)) / Math.max(0.05, nrm.y);
    const ru = ruido(cx / 9, cz / 9, 5);
    corTmp.setHex(corDoChao(cx, cy, cz, s, ru));
    if (cy < -0.6) corTmp.lerp(corFundo, Math.min(1, (-cy - 0.6) / 9));
    corTmp.multiplyScalar(0.96 + ruido(cx * 0.7, cz * 0.7, 17) * 0.05);
    pos.push(...p1, ...p2, ...p3);
    for (let k = 0; k < 3; k += 1) cor.push(corTmp.r, corTmp.g, corTmp.b);
  };
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      const p00 = v(i, j); const p01 = v(i, j + 1); const p10 = v(i + 1, j); const p11 = v(i + 1, j + 1);
      if ((i + j) % 2) { tri(p00, p10, p11); tri(p00, p11, p01); } else { tri(p00, p10, p01); tri(p01, p10, p11); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

const materialChao = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 });
const chao = new THREE.Group();
for (let x0 = -800; x0 < 800; x0 += TAM_PEDACO) {
  for (let z0 = -800; z0 < 800; z0 += TAM_PEDACO) {
    const g = montarPedaco(x0, z0);
    if (!g) continue;
    const m = new THREE.Mesh(g, materialChao);
    m.receiveShadow = true;
    chao.add(m);
  }
}
cena.add(chao);
const fundo = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), new THREE.MeshStandardMaterial({ color: 0x2c77a8, roughness: 0.95, flatShading: true }));
fundo.rotation.x = -Math.PI / 2;
fundo.position.y = -12.5;
cena.add(fundo);

// ---------------------------------------------------------------------------------------------
// Mar: plano com ondinhas no vértice e facetas (flatShading)
// ---------------------------------------------------------------------------------------------

const tempoAgua = { value: 0 };
const materialAgua = new THREE.MeshStandardMaterial({
  color: CEU.agua, transparent: true, opacity: 1, roughness: 0.38, metalness: 0, flatShading: true,
  side: THREE.DoubleSide,
});
// Cor e transparência pela profundidade: raso = turquesa e transparente; fundo = azul opaco.
const RASO = new THREE.Color(HORA === 'noite' ? 0x2a6aa0 : 0x5fd3df);
const FUNDO = new THREE.Color(HORA === 'noite' ? 0x0f2f5c : 0x1f74b8);
materialAgua.onBeforeCompile = shader => {
  shader.uniforms.uTempo = tempoAgua;
  shader.uniforms.uRaso = { value: RASO };
  shader.uniforms.uFundo = { value: FUNDO };
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nuniform float uTempo;\nattribute float aProf;\nvarying float vProf;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vProf = aProf;
      transformed.z += sin(position.x * 0.09 + uTempo * 1.3) * 0.28 + cos(position.y * 0.07 + uTempo * 1.1) * 0.24;`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform vec3 uRaso;\nuniform vec3 uFundo;\nvarying float vProf;')
    .replace('#include <color_fragment>', `#include <color_fragment>
      float tProf = smoothstep(0.3, 7.5, vProf);
      diffuseColor.rgb = mix(uRaso, uFundo, tProf);
      diffuseColor.a = mix(0.45, 0.97, tProf);`);
};
const geoMar = new THREE.PlaneGeometry(3600, 3600, 300, 300);
{
  const pos = geoMar.attributes.position;
  const prof = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i += 1) prof[i] = Math.max(0, -alturaDoTerreno(pos.getX(i), -pos.getY(i)));
  geoMar.setAttribute('aProf', new THREE.BufferAttribute(prof, 1));
}
const mar = new THREE.Mesh(geoMar, materialAgua);
mar.rotation.x = -Math.PI / 2;
mar.renderOrder = 2;
cena.add(mar);

// ---------------------------------------------------------------------------------------------
// Vegetação e pedras espalhadas (InstancedMesh por tipo)
// ---------------------------------------------------------------------------------------------

const perto = (x, z, raio) => LUGARES.some(l => Math.hypot(l.x - x, l.z - z) < raio);
const matriz = (x, y, z, giro, esc) => new THREE.Matrix4().compose(
  new THREE.Vector3(x, y, z),
  new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), giro),
  new THREE.Vector3(esc, esc, esc),
);

const tipos = new Map();
function guardar(tipo, fabrica, m) {
  if (!tipos.has(tipo)) tipos.set(tipo, { fabrica, matrizes: [] });
  tipos.get(tipo).matrizes.push(m);
}

const REGRAS = {
  campo: { tentativas: 420, itens: [['arvore', 0.3, () => P.arvoreRedonda(P.COR.copa1)], ['arvore2', 0.12, () => P.arvoreRedonda(P.COR.copa2)], ['arbusto', 0.18, () => P.arbustoComFlores(P.COR.flor1)], ['arbusto2', 0.1, () => P.arbustoComFlores(P.COR.flor2)], ['rocha', 0.08, () => P.rocha()]] },
  floresta: { tentativas: 1300, itens: [['arvoreF', 0.42, () => P.arvoreRedonda(P.COR.copaFloresta)], ['arvoreF2', 0.2, () => P.arvoreRedonda(P.COR.copaFloresta2)], ['pinheiro', 0.12, () => P.pinheiro()], ['cogumelo1', 0.04, () => P.cogumeloGigante(P.COR.cogumeloChapeu1, 6)], ['cogumelo2', 0.035, () => P.cogumeloGigante(P.COR.cogumeloChapeu2, 7.5)], ['cogumelo3', 0.03, () => P.cogumeloGigante(P.COR.cogumeloChapeu3, 5)], ['arbusto3', 0.08, () => P.arbustoComFlores(P.COR.flor4)]] },
  vulcao: { tentativas: 520, itens: [['seca', 0.12, () => P.arvoreSeca()], ['basalto', 0.22, () => P.rocha(P.COR.basalto)], ['arvoreV', 0.1, () => P.arvoreRedonda(P.COR.copa3)]] },
  gelo: { tentativas: 800, itens: [['pinheiroN', 0.38, () => P.pinheiro(true)], ['espinhos', 0.08, () => P.espinhosDeGelo()], ['rochaF', 0.1, () => P.rocha(0x8b98a8)]] },
  recife: { tentativas: 500, itens: [['palmeira', 0.34, () => P.palmeira()], ['arbustoR', 0.12, () => P.arbustoComFlores(P.COR.flor3)]] },
  canion: { tentativas: 650, itens: [['cristalR', 0.035, () => P.cristais(P.COR.cristalRosa)], ['cristalL', 0.03, () => P.cristais(P.COR.cristalLilas)], ['rochaC', 0.18, () => P.rocha(0xc0704a)], ['secaC', 0.06, () => P.arvoreSeca()], ['arvoreC', 0.06, () => P.arvoreRedonda(P.COR.copa3)]] },
};

for (const ilha of ILHAS) {
  const regra = REGRAS[ilha.bioma];
  const sorteio = criarSorteio(ilha.semente * 7 + 101);
  for (let k = 0; k < regra.tentativas; k += 1) {
    const ang = sorteio() * Math.PI * 2;
    const r = Math.sqrt(sorteio()) * ilha.raio * 0.98;
    const x = ilha.x + Math.cos(ang) * r;
    const z = ilha.z + Math.sin(ang) * r;
    const y = alturaDoTerreno(x, z);
    const s = inclinacao(x, z);
    let escolha = sorteio();
    if (y < 2.6 || s > 0.75 || perto(x, z, 12)) continue;
    if (ilha.bioma === 'gelo' && y > 75) continue;
    if (ilha.bioma === 'vulcao' && y > 70) continue;
    if (ruido(x / 45, z / 45, ilha.semente) < -0.25 && ilha.bioma !== 'floresta') continue; // clareiras
    for (const [tipo, chance, fabrica] of regra.itens) {
      if (escolha < chance) {
        guardar(tipo, fabrica, matriz(x, y - 0.25, z, sorteio() * Math.PI * 2, 0.8 + sorteio() * 0.6));
        break;
      }
      escolha -= chance;
    }
  }
}
// corais na lagoa e em volta do atol (debaixo d'água)
{
  const lagoa = ILHAS.find(i => i.id === 'lagoa');
  const sorteio = criarSorteio(90001);
  const cores = [P.COR.coral1, P.COR.coral2, P.COR.coral3];
  for (let k = 0; k < 600; k += 1) {
    const ang = sorteio() * Math.PI * 2;
    const r = Math.sqrt(sorteio()) * lagoa.raio * 1.1;
    const x = lagoa.x + Math.cos(ang) * r;
    const z = lagoa.z + Math.sin(ang) * r;
    const y = alturaDoTerreno(x, z);
    if (y > -0.9 || y < -7) continue;
    const c = Math.floor(sorteio() * 3);
    const tipo = Math.floor(sorteio() * 3);
    guardar(`coral${c}-${tipo}`, () => P.coral(cores[c], tipo), matriz(x, y, z, sorteio() * 6.28, 0.8 + sorteio() * 0.8));
  }
}
for (const { fabrica, matrizes } of tipos.values()) cena.add(P.instanciar(fabrica(), matrizes));

// ---------------------------------------------------------------------------------------------
// Lugares
// ---------------------------------------------------------------------------------------------

const FABRICA_LUGAR = {
  ninho: () => P.ninho(),
  campo: () => new THREE.Group(),
  relogio: () => P.relogioDeSol(),
  coruja: () => P.casaDaCoruja(),
  mirante: () => P.mirante(),
  braseiros: () => {
    const g = new THREE.Group();
    const lBr = LUGARES.find(l => l.id === 'braseiros');
    const yBase = alturaDoTerreno(lBr.x, lBr.z);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const x = Math.sin(a) * 10;
      const z = -Math.cos(a) * 10;
      const aceso = i < 2;
      const b = P.braseiro(aceso);
      if (aceso) {
        const luz = new THREE.PointLight(0xff8a2a, 60, 18, 1.6);
        luz.position.y = 4;
        b.add(luz);
      }
      b.position.set(x, alturaDoTerreno(lBr.x + x, lBr.z + z) - yBase, z);
      g.add(b);
    }
    return g;
  },
  cristais: () => {
    const g = new THREE.Group();
    [[0, 0, P.COR.cristalRosa, 1.6], [6, 3, P.COR.cristalAzul, 1.2], [-5, 4, P.COR.cristalLilas, 1.3], [2, -6, P.COR.cristalAzul, 1.0], [-4, -4, P.COR.cristalRosa, 0.9]].forEach(([x, z, cor, e]) => {
      const c = P.cristais(cor);
      c.position.set(x, 0, z);
      c.scale.setScalar(e);
      g.add(c);
    });
    return g;
  },
  'circulo-cogumelos': () => PB.circuloDeCogumelos(),
  'arvore-oca': () => PB.arvoreOca(),
  cratera: () => new THREE.Group(),
  geleira: () => new THREE.Group(), // a língua de gelo entra logo abaixo, em coordenadas do mundo
  'lago-congelado': () => PB.lagoCongelado(),
  'gruta-fria': () => PB.grutaFria(),
  recife: (l) => PB.recifeMarco((dx, dz) => alturaDoTerreno(l.x + dx, l.z + dz) - l.y, -l.y),
  ilhota: () => PB.ilhotaFarol(),
};
const objetosDosLugares = {};
for (const lugar of LUGARES) {
  const l = noChao(lugar);
  const obj = FABRICA_LUGAR[l.tipo](l);
  obj.position.set(l.x, l.y - 0.1, l.z);
  if (l.tipo === 'coruja') obj.rotation.y = Math.PI * 0.95; // porta virada para o norte (para o ninho)
  cena.add(obj);
  objetosDosLugares[l.id] = obj;
}

cena.add(criarGeleira(RIOS.geleira, alturaDoTerreno), criarRiacho(RIOS.riacho, alturaDoTerreno));
{
  // Cachoeira dos Picos (C3); `?congelada` mostra a escada de gelo. No jogo, o caminho está em amigos.js
  const cachoeira = criarCachoeira({
    pontos: [[448, -233.8], [441.5, -230], [436.5, -227.5], [432, -225.5]],
    larguras: [1.6, 2.2, 2.7, 3.3],
  }, alturaDoTerreno);
  const congelada = url.has('congelada');
  cachoeira.userData.agua.visible = !congelada;
  cachoeira.userData.escada.visible = congelada;
  cena.add(cachoeira);
}

// lava na cratera
{
  const v = ILHAS.find(i => i.id === 'vulcao');
  const yLava = alturaDoTerreno(v.x, v.z) + 2.5;
  const lava = new THREE.Mesh(
    new THREE.CircleGeometry(v.raio * 0.12, 24),
    new THREE.MeshStandardMaterial({ color: 0xff8a2a, emissive: 0xff5a10, emissiveIntensity: 1.6, flatShading: true }),
  );
  lava.rotation.x = -Math.PI / 2;
  lava.position.set(v.x, yLava, v.z);
  cena.add(lava);
  const brilho = new THREE.PointLight(0xff7a2a, 400, 90, 1.6);
  brilho.position.set(v.x, yLava + 10, v.z);
  cena.add(brilho);
  // fumacinha
  for (let i = 0; i < 6; i += 1) {
    const f = P.nuvem(i);
    f.scale.setScalar(0.5 + i * 0.12);
    f.position.set(v.x + i * 4, yLava + 25 + i * 9, v.z - i * 5);
    f.traverse(o => { if (o.isMesh) o.material = P.mat(0xd8d2d0, { flatShading: true, roughness: 1, transparent: true, opacity: 0.85 }); });
    cena.add(f);
  }
}

// Ilhas do Céu + a corrente de ar que leva até elas
for (const ic of ILHAS_DO_CEU) {
  const ilha = P.ilhaFlutuante(ic.raio);
  ilha.position.set(ic.x, ic.y, ic.z);
  ilha.rotation.y = ic.x * 0.05;
  cena.add(ilha);
}
const corrente = P.correnteDeAr(CORRENTE_DE_AR.altura);
corrente.position.set(CORRENTE_DE_AR.x, 0, CORRENTE_DE_AR.z);
cena.add(corrente);

// nuvens
{
  const sorteio = criarSorteio(4243);
  for (let i = 0; i < 34; i += 1) {
    const n = P.nuvem(i);
    const a = sorteio() * Math.PI * 2;
    const r = 150 + sorteio() * 650;
    n.position.set(Math.cos(a) * r, 95 + sorteio() * 60, Math.sin(a) * r);
    n.scale.setScalar(1.2 + sorteio() * 1.6);
    if (HORA === 'noite') n.traverse(o => { if (o.isMesh) o.material = P.mat(0x3a4a78, { flatShading: true, roughness: 1 }); });
    cena.add(n);
  }
}

// estrelas-do-céu (colecionáveis) — algumas visíveis em cada vista
const estrelas = [];
function porEstrela(x, y, z) {
  const e = P.estrelaDoCeu();
  e.position.set(x, y, z);
  e.scale.setScalar(1.1);
  cena.add(e);
  estrelas.push(e);
}
porEstrela(-22, alturaDoTerreno(-22, 140) + 30, 140);
porEstrela(12, alturaDoTerreno(12, 120) + 30, 120);
porEstrela(4, 40, 70);

// ---------------------------------------------------------------------------------------------
// Noite: estrelas no céu, Cruzeiro do Sul, vaga-lumes
// ---------------------------------------------------------------------------------------------

if (HORA === 'noite') {
  const sorteio = criarSorteio(777);
  const pos = [];
  for (let i = 0; i < 1600; i += 1) {
    const az = sorteio() * Math.PI * 2;
    const alt = Math.asin(0.08 + sorteio() * 0.92);
    pos.push(Math.cos(alt) * Math.sin(az) * 2400, Math.sin(alt) * 2400, Math.cos(alt) * Math.cos(az) * 2400);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  cena.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, fog: false })));
  // Cruzeiro do Sul, no céu do SUL (+z), a ~32° de altura. O braço comprido aponta para o polo sul.
  const cruz = new THREE.Group();
  const estrelasDaCruz = [[0, -1.0, 4.2], [0, 1.15, 3.6], [-0.62, 0.2, 3.4], [0.7, 0.32, 3.0], [0.32, -0.42, 2.2]];
  const mCruz = new THREE.MeshBasicMaterial({ color: 0xfff8e0, fog: false });
  for (const [x, y, r] of estrelasDaCruz) {
    const e = new THREE.Mesh(new THREE.CircleGeometry(r * 2.4, 12), mCruz);
    e.position.set(x * 80, y * 80, 0);
    cruz.add(e);
  }
  cruz.position.set(-260, Math.sin(0.44) * 2200, Math.cos(0.44) * 2200);
  cruz.lookAt(0, 0, 0);
  cruz.rotateZ(-0.35);
  cena.add(cruz);
  // vaga-lumes
  const vl = [];
  for (let i = 0; i < 90; i += 1) {
    const x = -60 + sorteio() * 130;
    const z = 200 + sorteio() * 110;
    vl.push(x, alturaDoTerreno(x, z) + 1 + sorteio() * 4, z);
  }
  const gv = new THREE.BufferGeometry();
  gv.setAttribute('position', new THREE.Float32BufferAttribute(vl, 3));
  cena.add(new THREE.Points(gv, new THREE.PointsMaterial({ color: 0xfff27a, size: 4, sizeAttenuation: false })));
  // lanterninhas acesas na casa da coruja e no ninho
  const luzNinho = new THREE.PointLight(0xffb060, 45, 22, 1.6);
  const n = noChao(LUGARES.find(l => l.id === 'ninho'));
  luzNinho.position.set(n.x + 3, n.y + 4, n.z + 3);
  cena.add(luzNinho);
}

// ---------------------------------------------------------------------------------------------
// Dragões e câmeras de cada vista
// ---------------------------------------------------------------------------------------------

const animados = []; // { dragao, pose, opcoes }
function porDragao({ especie = 'elis', idade = 0.5, cores, x, z, y, giro = 0, pose = 'parado', opcoes = {} }) {
  const d = criarDragao({ especie, idade, cores });
  const yChao = y ?? Math.max(0, alturaDoTerreno(x, z));
  d.raiz.position.set(x, yChao, z);
  d.raiz.rotation.y = giro;
  cena.add(d.raiz);
  animados.push({ dragao: d, pose, opcoes });
  return d;
}

function olhar(posCam, alvo, fov = 55) {
  camera.position.set(...posCam);
  camera.fov = fov;
  camera.lookAt(...alvo);
  camera.updateProjectionMatrix();
  focarSombra(...alvo);
}

const aoLadoDe = id => noChao(LUGARES.find(l => l.id === id));

const bichosAnimados = [];
function porBicho(id, x, z, y, giro = 0) {
  const b = PB.criarBicho(id);
  if (!b) return null;
  const y0 = y ?? Math.max(0, alturaDoTerreno(x, z));
  b.raiz.position.set(x, y0, z);
  b.raiz.rotation.y = giro;
  cena.add(b.raiz);
  bichosAnimados.push({ id, bicho: b });
  return b;
}

switch (VISTA) {
  case 'geral': {
    cena.fog.near = 1400; cena.fog.far = 3200;
    olhar([0, 1050, 980], [0, 0, -40], 45);
    sol.shadow.camera.left = -900; sol.shadow.camera.right = 900; sol.shadow.camera.top = 900; sol.shadow.camera.bottom = -900;
    sol.shadow.camera.far = 2400;
    sol.position.copy(DIR_SOL).multiplyScalar(1000);
    sol.target.position.set(0, 0, 0);
    break;
  }
  case 'dragoes': {
    const b = aoLadoDe('campo-de-pouso');
    const y0 = b.y;
    porDragao({ idade: 0, x: b.x - 4.6, z: b.z + 1, y: y0, giro: 0.35, pose: 'parado' });
    porDragao({ idade: 0.5, x: b.x + 0.3, z: b.z, y: y0, giro: 0.15, pose: 'parado' });
    porDragao({ idade: 1, x: b.x + 6.8, z: b.z - 1.5, y: y0, giro: -0.25, pose: 'parado' });
    olhar([b.x + 1.2, y0 + 3.6, b.z + 15], [b.x + 1.2, y0 + 1.9, b.z], 42);
    break;
  }
  case 'especies': {
    const b = aoLadoDe('campo-de-pouso');
    const y0 = b.y;
    const lista = ['folha', 'brasa', 'gelo', 'agua', 'cristal', 'nuvem', 'lua'];
    lista.forEach((esp, i) => {
      porDragao({ especie: esp, idade: 0.75, x: b.x - 13.5 + i * 4.5, z: b.z + (i % 2) * 2.2 - 1, y: y0, giro: 0.35 - i * 0.1, pose: 'parado' });
    });
    olhar([b.x, y0 + 4.5, b.z + 19], [b.x, y0 + 1.8, b.z], 48);
    break;
  }
  case 'ninho': {
    const n = aoLadoDe('ninho');
    porDragao({ idade: 0, x: n.x + 4.2, z: n.z + 2.5, giro: -0.6, pose: 'feliz' });
    olhar([n.x + 6, n.y + 5, n.z + 15], [n.x + 2, n.y + 1.5, n.z + 1], 45);
    break;
  }
  case 'chao': {
    const r = aoLadoDe('relogio-de-sol');
    porDragao({ idade: 0.5, x: r.x - 7, z: r.z + 7, giro: 2.3, pose: 'andando' });
    olhar([r.x - 15, r.y + 7, r.z + 17], [r.x - 2, r.y + 1.5, r.z + 2], 48);
    break;
  }
  case 'floresta': {
    const f = ILHAS.find(i => i.id === 'floresta');
    const x = f.x + 40; const z = f.z + 60;
    porDragao({ especie: 'folha', idade: 0.8, x, z, giro: 0.4, pose: 'parado' });
    const c = P.cogumeloGigante(P.COR.cogumeloChapeu2, 7);
    c.position.set(x - 6, alturaDoTerreno(x - 6, z - 4) - 0.2, z - 4);
    cena.add(c);
    const c2 = P.cogumeloGigante(P.COR.cogumeloChapeu1, 5);
    c2.position.set(x + 7, alturaDoTerreno(x + 7, z - 6) - 0.2, z - 6);
    cena.add(c2);
    const y0 = alturaDoTerreno(x, z);
    olhar([x + 3, y0 + 6, z + 17], [x, y0 + 2.5, z], 50);
    break;
  }
  case 'vulcao': {
    const b = aoLadoDe('braseiros');
    porDragao({ especie: 'brasa', idade: 0.85, x: b.x + 1, z: b.z + 2, giro: 0.45, pose: 'parado' });
    olhar([b.x + 11, b.y + 8.5, b.z + 21], [b.x, b.y + 2.4, b.z], 52);
    break;
  }
  case 'bichos': {
    const b = aoLadoDe('campo-de-pouso');
    const y0 = b.y;
    const ids = Object.keys(PB.MODELOS_BICHOS);
    ids.forEach((id, i) => {
      const col = i % 6;
      const lin = Math.floor(i / 6);
      const px = b.x - 9.0 + col * 3.6;
      const pz = b.z - 5.5 + lin * 5.2;
      porBicho(id, px, pz, y0, 0.25);
      const pl = PB.placaNome(PB.MODELOS_BICHOS[id].nome);
      pl.position.set(px, y0, pz + 1.5);
      cena.add(pl);
    });
    olhar([b.x, y0 + 7.2, b.z + 18.5], [b.x, y0 + 0.8, b.z + 0.2], 46);
    break;
  }
  case 'plantas': {
    const b = aoLadoDe('campo-de-pouso');
    const y0 = b.y;
    const lista = [
      ['Ipê-amarelo', () => { const m = P.arvoreRedonda(0xf2c12e); m.scale.setScalar(0.48); return m; }],
      ['Jequitibá', () => { const m = PB.jequitiba(); m.scale.setScalar(0.24); return m; }],
      ['Barriguda', () => { const m = PB.barriguda(); m.scale.setScalar(0.42); return m; }],
      ['Cogumelo-gigante', () => P.cogumeloGigante(P.COR.cogumeloChapeu1, 3.2)],
      ['Araucária', () => { const m = PB.araucaria(); m.scale.setScalar(0.45); return m; }],
      ['Mandacaru', () => { const m = PB.mandacaru(); m.scale.setScalar(0.65); return m; }],
      ['Coqueiro', () => { const m = P.palmeira(); m.scale.setScalar(0.55); return m; }],
      ['Alga', () => { const m = PB.alga(); m.scale.setScalar(1.1); return m; }],
      ['Hibisco', () => P.arbustoComFlores(P.COR.flor1)],
      ['Samambaia', () => { const m = PB.samambaia(); m.scale.setScalar(1.2); return m; }],
      ['Líquen', () => { const m = PB.liquen(); m.scale.setScalar(1.2); return m; }],
      ['Musgo', () => { const m = PB.musgo(); m.scale.setScalar(1.3); return m; }],
      ['Dente-de-leão', () => { const m = PB.denteDeLeao(); m.scale.setScalar(1.3); return m; }],
      ['Edelvais', () => { const m = PB.edelvais(); m.scale.setScalar(1.5); return m; }],
      ['Orquídea', () => { const m = PB.orquidea(); m.scale.setScalar(1.4); return m; }],
      ['Bromélia', () => { const m = PB.bromelia(); m.scale.setScalar(1.5); return m; }],
    ];
    lista.forEach(([nome, criar], i) => {
      const col = i % 4;
      const lin = Math.floor(i / 4);
      const px = b.x - 9.0 + col * 6.0;
      const pz = b.z - 9.0 + lin * 6.0;
      const m = criar();
      m.position.set(px, y0, pz);
      cena.add(m);
      const pl = PB.placaNome(nome);
      pl.position.set(px, y0, pz + 2.1);
      cena.add(pl);
    });
    olhar([b.x, y0 + 12.2, b.z + 24.5], [b.x, y0 + 1.2, b.z + 0.5], 48);
    break;
  }
  case 'circulo-de-cogumelos': {
    const l = aoLadoDe('circulo-de-cogumelos');
    olhar([l.x + 14, l.y + 8.5, l.z + 18], [l.x, l.y + 2.4, l.z], 50);
    break;
  }
  case 'arvore-oca': {
    const l = aoLadoDe('arvore-oca');
    olhar([l.x + 4, l.y + 5.5, l.z + 16], [l.x, l.y + 3.8, l.z], 50);
    break;
  }
  case 'geleira': {
    const l = aoLadoDe('geleira');
    olhar([l.x + 55, l.y + 18, l.z + 38], [l.x + 3, l.y + 8, l.z + 8], 50);
    break;
  }
  case 'lago-congelado': {
    const l = aoLadoDe('lago-congelado');
    olhar([l.x + 13, l.y + 9, l.z + 20], [l.x, l.y + 1, l.z], 50);
    break;
  }
  case 'cachoeira': {
    // do lado do Lago Congelado, com o dragão-gelo no lugar dele (C3); `&congelada` = escada de gelo
    const l = aoLadoDe('lago-congelado');
    porDragao({ especie: 'gelo', idade: 0.75, x: l.x + 4, z: l.z + 4, giro: 0.4, pose: 'parado' });
    olhar([l.x - 20, l.y + 14, l.z + 34], [l.x + 12, l.y + 19, l.z - 7], 66);
    break;
  }
  case 'gruta-fria': {
    const l = aoLadoDe('gruta-fria');
    olhar([l.x + 3, l.y + 4.5, l.z + 14], [l.x, l.y + 2, l.z], 50);
    break;
  }
  case 'recife': {
    const l = aoLadoDe('recife');
    olhar([l.x + 13, 9, l.z + 15], [l.x, -2, l.z], 52);
    break;
  }
  case 'riacho': {
    const [x, z] = RIOS.riacho.pontos[4];
    const y = alturaDoTerreno(x, z);
    olhar([x + 20, y + 9, z + 16], [x - 6, y + 4, z - 4], 50);
    break;
  }
  case 'ilhota': {
    const l = aoLadoDe('ilhota');
    olhar([l.x + 11, l.y + 6.5, l.z + 16], [l.x, l.y + 2.5, l.z], 50);
    break;
  }
  case 'enfeites': {
    const b = aoLadoDe('campo-de-pouso');
    const y0 = b.y;
    LISTA_ENFEITES.forEach((enf, i) => {
      const col = i % 5;
      const lin = Math.floor(i / 5);
      const px = b.x - 10 + col * 5.0;
      const pz = b.z - 4.0 + lin * 6.5;
      const giro = enf.id === 'mochila' ? 2.2 : (enf.id === 'pintas-brilho' ? 0.9 : 0.25);
      const d = porDragao({ idade: 0.55, x: px, z: pz, y: y0, giro, pose: enf.no === 'asas' ? 'voando' : 'parado' });
      anexarEnfeite(d, enf.id);
      const pl = PB.placaNome(enf.nome);
      pl.position.set(px, y0, pz + 2.3);
      cena.add(pl);
    });
    const bau = criarBau();
    bau.position.set(b.x + 14.5, y0, b.z - 0.8);
    bau.rotation.y = -0.35;
    cena.add(bau);
    const plBau = PB.placaNome('Baú do Armário');
    plBau.position.set(b.x + 14.5, y0, b.z + 1.5);
    cena.add(plBau);
    olhar([b.x + 1.8, y0 + 10.2, b.z + 21.5], [b.x + 1.2, y0 + 1.4, b.z - 0.3], 48);
    break;
  }
  case 'segredos': {
    const b = aoLadoDe('campo-de-pouso');
    const y0 = b.y;
    MODELOS_SEGREDOS.forEach((id, i) => {
      const col = i % 6;
      const lin = Math.floor(i / 6);
      const px = b.x - 15 + col * 6.0;
      const pz = b.z - 9.5 + lin * 6.2;
      const m = criarSegredo(id, { ativado: true });
      m.scale.setScalar(0.85);
      m.position.set(px, y0, pz);
      cena.add(m);
      const pl = PB.placaNome(id.replace(/-/g, ' '));
      pl.position.set(px, y0, pz + 2.3);
      cena.add(pl);
    });
    olhar([b.x, y0 + 18, b.z + 30], [b.x, y0 + 1.2, b.z - 0.5], 50);
    break;
  }
  case 'gelo': {
    const m = aoLadoDe('mirante-gelo');
    porDragao({ especie: 'gelo', idade: 0.85, x: m.x + 7, z: m.z + 8, giro: 0.5, pose: 'parado' });
    const e = P.espinhosDeGelo();
    e.position.set(m.x + 13, m.y - 0.2, m.z + 4);
    cena.add(e);
    olhar([m.x + 13, m.y + 6, m.z + 24], [m.x + 4, m.y + 4, m.z - 4], 52);
    break;
  }
  case 'carregando': {
    const g = aoLadoDe('geleira');
    const d1 = porDragao({ especie: 'elis', idade: 0.5, x: g.x - 4, z: g.z + 13, giro: 0.55, pose: 'carregando' });
    const d2 = porDragao({ especie: 'elis', idade: 0.5, x: g.x + 2.2, z: g.z + 14.5, y: g.y + 3.0, giro: -0.45, pose: 'carregando', opcoes: { noAr: true } });
    const matBloco = new THREE.MeshStandardMaterial({ color: 0xb7ecff, transparent: true, opacity: 0.86, roughness: 0.18, metalness: 0.05 });
    const geoBloco = new THREE.BoxGeometry(0.56, 0.46, 0.56);
    for (const d of [d1, d2]) {
      const m = new THREE.Mesh(geoBloco, matBloco);
      m.position.set(0, -d.parametros.P.corpoAlt * 0.28, d.parametros.P.corpoComp * 0.88);
      m.castShadow = true;
      d.partes.corpoG.add(m);
    }
    olhar([g.x - 0.5, g.y + 5.0, g.z + 25.0], [g.x - 0.8, g.y + 2.4, g.z + 13.0], 45);
    break;
  }
  case 'lagoa': {
    const l = ILHAS.find(i => i.id === 'lagoa');
    const x = l.x - 60; const z = l.z + 40;
    porDragao({ especie: 'agua', idade: 0.85, x, z, y: 0.2, giro: -0.8, pose: 'planando', opcoes: { inclinacao: 0.15 } });
    olhar([x + 12, 9, z + 16], [x - 2, 0.5, z - 2], 52);
    break;
  }
  case 'mergulho': {
    const cx = 445;
    const cz = 215;
    const chaoPerola = alturaDoTerreno(cx - 1.5, cz + 2.2);
    cena.background = new THREE.Color(0x1d6f93);
    cena.fog = new THREE.Fog(0x1d6f93, 10, 75);
    domo.visible = false;
    astro.visible = false;
    porDragao({ especie: 'agua', idade: 0.85, x: cx + 1.8, z: cz - 1.2, y: -2.2, giro: -0.65, pose: 'planando', opcoes: { inclinacao: 0.12 } });
    porBicho('peixe-palhaco', cx - 2.6, cz + 1.4, -2.5, 0.95);
    for (const [ax, az, sc] of [[cx + 4.4, cz + 0.8, 1.3], [cx - 4.4, cz - 1.5, 1.2], [cx + 0.5, cz - 4.5, 1.4]]) {
      const alg = PB.alga();
      alg.position.set(ax, alturaDoTerreno(ax, az), az);
      alg.scale.setScalar(sc);
      cena.add(alg);
    }
    const perola = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0xfff7e6, emissive: 0xffe4a8, emissiveIntensity: 1.1, roughness: 0.12 }),
    );
    perola.position.set(cx - 1.5, chaoPerola + 0.5, cz + 2.2);
    cena.add(perola);
    olhar([cx - 1.6, -2.0, cz + 7.8], [cx + 0.6, -2.0, cz - 1.0], 56);
    break;
  }
  case 'canion': {
    const c = aoLadoDe('cristais-cantantes');
    porDragao({ especie: 'cristal', idade: 0.85, x: c.x + 5, z: c.z + 7, giro: 0.2, pose: 'parado' });
    olhar([c.x + 9, c.y + 5, c.z + 19], [c.x + 2, c.y + 2.4, c.z + 2], 50);
    break;
  }
  case 'ceu': {
    const ic = ILHAS_DO_CEU[0];
    porDragao({ especie: 'nuvem', idade: 0.85, x: ic.x + 10, z: ic.z + 14, y: ic.y + 3.6, giro: 0.5, pose: 'parado' });
    porDragao({ idade: 0.5, x: ic.x + 20, z: ic.z + 20, y: ic.y + 9, giro: -2.6, pose: 'voando' });
    olhar([ic.x + 26, ic.y + 12, ic.z + 40], [ic.x + 10, ic.y + 4, ic.z + 10], 50);
    break;
  }
  case 'aneis': {
    const ic = ILHAS_DO_CEU[0];
    const p1 = [-65, 134, -75];
    const p2 = [-32, 145, -56];
    const a1 = P.anelDeVento(5.5, true);
    a1.position.set(...p1);
    a1.lookAt(...p2);
    cena.add(a1);
    const a2 = P.anelDeVento(5.5, false);
    a2.position.set(...p2);
    a2.lookAt(-22, 155, -108);
    cena.add(a2);
    porDragao({ especie: 'elis', idade: 0.75, x: p1[0] - 8, y: p1[1] - 1.5, z: p1[2] - 5, giro: 2.1, pose: 'voando' });
    porDragao({ especie: 'nuvem', idade: 0.85, x: ic.x + 10, z: ic.z + 14, y: ic.y + 3.6, giro: 0.5, pose: 'parado' });
    olhar([p1[0] - 18, p1[1] + 5, p1[2] + 15], [p1[0] + 5, p1[1] + 1, p1[2] - 5], 54);
    break;
  }
  case 'noite': {
    const n = aoLadoDe('ninho');
    // olhando para o SUL: o Cruzeiro do Sul aparece no céu, o dragão-lua passa voando
    porDragao({ especie: 'lua', idade: 0.85, x: n.x + 9, z: n.z + 26, y: n.y + 15, giro: -1.35, pose: 'planando', opcoes: { inclinacao: 0.3 } });
    porDragao({ idade: 0.5, x: n.x + 2, z: n.z + 9, giro: 0.35, pose: 'sentado' });
    olhar([n.x - 2, n.y + 5, n.z - 9], [n.x + 4, n.y + 11, n.z + 30], 60);
    break;
  }
  default: { // jogo: o dragão da criança voando para o norte, câmera atrás
    const x = -6; const z = 175;
    const y = alturaDoTerreno(x, z) + 24;
    porDragao({ idade: 0.5, x, z, y, giro: Math.PI, pose: 'voando', opcoes: { inclinacao: -0.12 } });
    olhar([x + 1.8, y + 4.4, z + 11], [x, y + 2.2, z - 12], 55);
    if (url.has('hud')) document.body.classList.add('com-hud');
  }
}

// ---------------------------------------------------------------------------------------------
// Laço
// ---------------------------------------------------------------------------------------------

function redimensionar() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', redimensionar);
redimensionar();

const relogio = new THREE.Timer();
let quadros = 0;
function quadro() {
  relogio.update();
  const t = PARADO ? TEMPO_FIXO : relogio.getElapsed();
  tempoAgua.value = t;
  for (const { dragao, pose, opcoes } of animados) aplicarPose(dragao, pose, t, opcoes);
  for (const { id, bicho } of bichosAnimados) PB.animarBicho(id, bicho, t);
  estrelas.forEach((e, i) => { e.rotation.y = t * 1.6 + i; e.position.y += PARADO ? 0 : Math.sin(t * 2 + i) * 0.01; });
  corrente.rotation.y = t * 0.6;
  renderer.render(cena, camera);
  quadros += 1;
  if (quadros === 3) {
    document.title = 'pronto';
    if (url.has('medir')) console.info('desenho', JSON.stringify(renderer.info.render));
  }
  if (!PARADO || quadros < 4) requestAnimationFrame(quadro);
}
requestAnimationFrame(quadro);

function medirBichos10m() {
  const camMed = new THREE.PerspectiveCamera(50, 1366 / 768, 0.5, 4000);
  camMed.position.set(0, 1.5, 10);
  camMed.lookAt(0, 0.8, 0);
  camMed.updateMatrixWorld(true);
  camMed.updateProjectionMatrix();
  const res = {};
  for (const id of Object.keys(PB.MODELOS_BICHOS)) {
    const b = PB.criarBicho(id);
    PB.animarBicho(id, b, 0.97);
    b.raiz.position.set(0, 0, 0);
    b.raiz.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(b.raiz);
    let minY = Infinity;
    let maxY = -Infinity;
    for (const x of [box.min.x, box.max.x]) {
      for (const y of [box.min.y, box.max.y]) {
        for (const z of [box.min.z, box.max.z]) {
          const v = new THREE.Vector3(x, y, z).project(camMed);
          const py = (1 - v.y) * 0.5 * 768;
          if (py < minY) minY = py;
          if (py > maxY) maxY = py;
        }
      }
    }
    res[id] = Math.round(maxY - minY);
  }
  return res;
}

window.__cena = { renderer, cena, camera, medirBichos10m };
