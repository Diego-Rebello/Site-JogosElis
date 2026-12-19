// cena.js — referência R4 (“A travessia”), montada com os módulos do jogo.
// Vistas da folha 1: parede-longe, parede, entrando, coruja. Das duas: branco.
// Da folha 2: chegada, volta, acampamento, acampamento-noite, mesa.
// ?parado congela (captura) · ?nivel= · ?tela= (telas.js) · ?cam=x,y,z&mira=x,y,z para enquadrar

import * as THREE from 'three';
import { alturaDoTerreno, criarSorteio, definirIlhasExtras, inclinacao } from '../../../Games/ilhas-dos-dragoes/mundo.js';
import { criarAgua } from '../../../Games/ilhas-dos-dragoes/cena/agua.js';
import { criarCeu } from '../../../Games/ilhas-dos-dragoes/cena/ceu.js';
import { aplicarPose } from '../../../Games/ilhas-dos-dragoes/cena/dragao.js';
import { montarDragao } from '../../../Games/ilhas-dos-dragoes/cena/dragao-pele.js';
import { criarEspalhamento } from '../../../Games/ilhas-dos-dragoes/cena/espalhar.js';
import { criarIlhaNovaCena } from '../../../Games/ilhas-dos-dragoes/cena/ilha-nova.js';
import { criarLugares } from '../../../Games/ilhas-dos-dragoes/cena/lugares.js';
import * as P from '../../../Games/ilhas-dos-dragoes/cena/pecas.js';
import { criarRelva } from '../../../Games/ilhas-dos-dragoes/cena/relva.js';
import { criarTerreno } from '../../../Games/ilhas-dos-dragoes/cena/terreno.js';
import { dadosDoPedaco } from '../../../Games/ilhas-dos-dragoes/cena/terreno-dados.js';
import { ilhaDaParte2 } from '../../../Games/ilhas-dos-dragoes/ilha-parte2.js';
import { FOLHAS, TAMANHO_DA_FOLHA, folhaDe, quadradoDasFolhas } from './folhas.js';
import { ACAMPAMENTO, ilhaDasPegadas } from './ilha-das-pegadas.js';
import { PASSAGEM, PECAS_DO_ACAMPAMENTO as LUGAR, vaiAtravessar } from './travessia.js';
import {
  COR_NEVOA, bandeiraDoAcampamento, barraca, fogueira, mesaDoMapa, paredeDeNevoa, vultosDaNevoa,
} from './pecas-alem.js';
import { montarTela } from './telas.js';

const url = new URLSearchParams(location.search);
const parado = url.has('parado');
const vista = url.get('vista') || 'parede';
const nivel = url.get('nivel') || 'desafio';
const A = ACAMPAMENTO;
const CORES_ELIS = { corpo: 0x2b8fb9, barriga: 0x3fb7b0, asa: 0x3fb7b0 }; // dragão-coral (salvo de 2026-12-16)

// direção de bússola (0 = norte, 90 = leste) → giro do modelo, que olha para +z
const giroDe = graus => Math.PI - (graus * Math.PI) / 180;
const giroPara = (x, z, ax, az) => Math.atan2(ax - x, az - z);
const voando = (x, y, z, direcao, pose = 'voando') => ({ especie: 'elis', idade: 1, x, y, z, giro: giroDe(direcao), direcao, pose });
/** Câmera de perseguição: atrás e acima dela, como no jogo. */
const atras = (e, { recuo = 17, alto = 5, lado = 0 } = {}) => {
  const a = (e.direcao * Math.PI) / 180;
  const f = { x: Math.sin(a), z: -Math.cos(a) };
  return {
    cam: { x: e.x - f.x * recuo - f.z * lado, y: e.y + alto, z: e.z - f.z * recuo + f.x * lado },
    mira: { x: e.x + f.x * 30, y: e.y - 1, z: e.z + f.z * 30 },
  };
};

const amigo = { especie: 'folha', idade: 1, ...LUGAR.amigo, pose: 'sentado' };
const naMesa = { especie: 'elis', idade: 1, x: LUGAR.mesa.x - 0.6, z: LUGAR.mesa.z + 4.4, giro: Math.PI + 0.1, direcao: 0, pose: 'parado' };
const VISTAS = {
  // Do alto, saindo do Ninho: a parede é um risco branco no fim do mar, entre os Picos e a Lagoa
  'parede-longe': (() => { const e = voando(150, 62, 175, 74); return { d: [e], ...atras(e, { recuo: 20, alto: 8 }) }; })(),
  parede: (() => { const e = voando(548, 30, 40, 92); return { d: [e], ...atras(e, { recuo: 17, alto: 6, lado: 3 }) }; })(),
  entrando: (() => { const e = voando(702, 27, 24, 90); return { d: [e], ...atras(e, { recuo: 14, alto: 4 }), nevoa: [16, 78], cor: COR_NEVOA.branco }; })(),
  branco: (() => { const e = voando(716, 27, 24, 90, 'planando'); return { d: [e], ...atras(e, { recuo: 13, alto: 3 }), nevoa: [9, 62], cor: COR_NEVOA.branco, vultos: true, soBranco: true }; })(),
  coruja: {
    d: [{ especie: 'elis', idade: 1, x: 24.5, z: 271, giro: giroPara(24.5, 271, 29, 284), pose: 'parado' }],
    cam: { x: 19.5, y: 35, z: 266 }, mira: { x: 30.6, y: 35.4, z: 284 },
  },
  chegada: (() => { const e = voando(950, 27, -22, 84); return { d: [e, amigo], ...atras(e, { recuo: 16, alto: 5, lado: 4 }) }; })(),
  // De cima da praia, olhando para o oeste: é por ali que se volta
  volta: (() => { const e = voando(1010, 27, 30, 270); return { d: [e], ...atras(e, { recuo: 17, alto: 6, lado: -3 }) }; })(),
  acampamento: {
    d: [{ especie: 'elis', idade: 1, ...LUGAR.pouso, giro: giroPara(LUGAR.pouso.x, LUGAR.pouso.z, A.x, A.z), direcao: 90, pose: 'parado' }, amigo],
    cam: { x: A.x - 21, y: 10.5, z: A.z + 6 }, mira: { x: A.x + 6, y: 5.4, z: A.z - 1.5 },
  },
  mesa: {
    d: [naMesa, amigo],
    cam: { x: LUGAR.mesa.x + 7.5, y: 10.6, z: LUGAR.mesa.z + 9.5 }, mira: { x: LUGAR.mesa.x - 0.8, y: 4.9, z: LUGAR.mesa.z },
  },
};
VISTAS['acampamento-noite'] = {
  ...VISTAS.acampamento, hora: 'noite',
  d: [{ ...VISTAS.acampamento.d[0], x: LUGAR.barraca.x - 5, z: LUGAR.barraca.z + 2.6, pose: 'sentado', giro: giroPara(LUGAR.barraca.x - 5, LUGAR.barraca.z + 2.6, A.x, A.z) }, amigo],
};

const V = VISTAS[vista] ?? VISTAS.parede;
const hora = url.get('hora') || V.hora || 'dia';
const noite = hora === 'noite';
const eu = V.d[0];
const folha = folhaDe(eu.x);
// A Ilha Misteriosa fica na lista nas duas folhas: sem ela, a página A–H do mapa sai sem a ilha.
const misteriosa = ilhaDaParte2(['recife', 'cadeia', 'casinha', 'tartarugas']);
definirIlhasExtras(folha === 2 ? [misteriosa, ilhaDasPegadas()] : [misteriosa]);
const chao = (x, z) => Math.max(0, alturaDoTerreno(x, z));
const foco = new THREE.Vector3(eu.x, eu.y ?? chao(eu.x, eu.z), eu.z);

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('mundo'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const cena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 1, 0.3, 4000);
const ceu = criarCeu(cena, { hora });
const domo = cena.getObjectByName('abobada').children.find(o => o.material?.uniforms?.horizonte);

/** A névoa da cena e o fim do céu sempre da mesma cor: senão aparece uma faixa dura no horizonte. */
function pintarNevoa(cor, [perto, longe], { alto = null, baixo = null } = {}) {
  cena.fog.color.set(cor);
  cena.fog.near = perto;
  cena.fog.far = longe;
  const u = domo.material.uniforms;
  u.horizonte.value.set(cor);
  u.baixo.value.set(baixo ?? cor);
  if (alto !== null) u.topo.value.set(alto);
}

// ---------------------------------------------------------------- folha 1: o jogo como ele é
const atualizadores = [];
let agua;
const pecas = new THREE.Group();
cena.add(pecas);
const por = (o, { x, z, giro = 0 }, y = chao(x, z)) => { o.position.set(x, y, z); o.rotation.y = giro; pecas.add(o); return o; };

if (folha === 1 && !V.soBranco) {
  const espalhar = criarEspalhamento(cena);
  const lugares = criarLugares(cena);
  criarTerreno(cena, foco);
  if (vista === 'coruja') {
    // No jogo de hoje a copa cobre a cabeça da Coruja. A N1A sobe as 3 copas 3 m e estica o tronco (LEIA-ME).
    lugares.objetos['casa-da-coruja'].removeFromParent();
    const casa = P.casaDaCoruja();
    for (const copa of casa.children.slice(1, 4)) copa.position.y += 3;
    casa.children[0].scale.y = 11;
    casa.children[0].position.y = 5.5;
    por(P.juntar(casa), { x: 30, z: 286, giro: Math.PI * 0.95 });
  }
  agua = criarAgua(cena, { foco, imediato: true, hora });
  const relva = criarRelva(cena);
  criarIlhaNovaCena(cena);
  const parede = por(paredeDeNevoa({ lado: -1 }), { x: PASSAGEM.ida.x, z: 0 }, 0);
  atualizadores.push((t) => {
    espalhar.atualizar(camera.position);
    lugares.atualizar(t, camera.position);
    relva.atualizar(t, foco, { imediato: parado });
    espalhar.balancar(t);
    parede.userData.atualizar(t);
  });
}

// ---------------------------------------------------------------- folha 2: só o que é dela
/**
 * O terreno e a água do jogo ainda só sabem desenhar a folha 1 (−800 a 800). Aqui a R4 faz por fora o que a
 * N0D faz por dentro: os mesmos pedaços de 100 m e o mesmo mar, a partir do canto da folha 2.
 */
function montarFolha2() {
  const F = FOLHAS[2];
  const emprestado = criarTerreno(new THREE.Scene(), { x: 0, z: 250 }, { detalheFixo: 16 });
  const material = [...emprestado.setores.values()][0].mesh.material;
  for (let x0 = F.x - 800; x0 < F.x + 800; x0 += 100) {
    for (let z0 = F.z - 800; z0 < F.z + 800; z0 += 100) {
      const d = dadosDoPedaco(x0, z0, 4);
      if (!d) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(d.posicoes, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(d.normais, 3));
      g.setAttribute('color', new THREE.BufferAttribute(d.cores, 3));
      g.setIndex(new THREE.BufferAttribute(d.indices, 1));
      const m = new THREE.Mesh(g, material);
      m.receiveShadow = true;
      cena.add(m);
    }
  }
  const fundo = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), new THREE.MeshStandardMaterial({ color: 0x2a5f7c, roughness: 0.95 }));
  fundo.rotation.x = -Math.PI / 2;
  fundo.position.set(F.x, -12.5, F.z);
  cena.add(fundo);

  // o mapa da profundidade desta folha
  const N = 512;
  const dados = new Uint16Array(N * N);
  for (let i = 0; i < N; i += 1) {
    for (let j = 0; j < N; j += 1) {
      const x = F.x + ((j + 0.5) / N - 0.5) * TAMANHO_DA_FOLHA;
      const z = F.z + ((i + 0.5) / N - 0.5) * TAMANHO_DA_FOLHA;
      dados[i * N + j] = THREE.DataUtils.toHalfFloat(Math.max(-14, Math.min(6, Math.hypot(x - 1235, z - 20) < 240 ? alturaDoTerreno(x, z) : -14)));
    }
  }
  const relevo = new THREE.DataTexture(dados, N, N, THREE.RedFormat, THREE.HalfFloatType);
  relevo.minFilter = THREE.LinearFilter;
  relevo.magFilter = THREE.LinearFilter;
  relevo.needsUpdate = true;
  agua = criarAgua(cena, { foco, hora });
  const compilar = agua.mar.material.onBeforeCompile;
  agua.mar.material.onBeforeCompile = (shader, r) => {
    compilar(shader, r);
    shader.uniforms.uRelevo = { value: relevo };
    shader.uniforms.uRaso = { value: new THREE.Color(noite ? 0x2a6aa0 : COR_NEVOA.raso) };
    shader.uniforms.uFundo = { value: new THREE.Color(noite ? 0x0c2440 : COR_NEVOA.fundo) };
    shader.fragmentShader = shader.fragmentShader.replace('vMundo.xz / 1600.0 + 0.5', `(vMundo.xz - vec2(${F.x}.0, ${F.z}.0)) / 1600.0 + 0.5`);
  };

  // as nuvens do céu moram em volta de (0, 0): aqui elas vêm para o centro da folha
  for (const o of cena.children) if (o.isInstancedMesh) o.position.x += F.x;

  // Vegetação de RASCUNHO, só para a ilha não aparecer pelada na chegada (a definitiva é a da R5)
  const sorte = criarSorteio(60413);
  const modelos = {
    samambaia: [P.samambaia(), 1.7, 420, (y, s) => y > 4.6 && s < 0.55],
    copa: [P.arvoreRedonda(P.COR.copaFloresta2), 1.5, 90, (y, s) => y > 5.5 && y < 34 && s < 0.4],
    copa2: [P.arvoreRedonda(P.COR.copa1), 1.8, 60, (y, s) => y > 5.5 && y < 34 && s < 0.4],
    palmeira: [P.palmeira(), 1.25, 34, (y, s) => y > 1.4 && y < 4.4 && s < 0.4],
    rocha: [P.rocha(0xd9c6a2), 1.6, 60, (y, s) => y > 1 && s > 0.2],
  };
  for (const [modelo, escala, quantos, serve] of Object.values(modelos)) {
    const matrizes = [];
    for (let t = 0; t < 9000 && matrizes.length < quantos; t += 1) {
      const a = sorte() * Math.PI * 2;
      const r = Math.sqrt(sorte()) * 184;
      const x = 1235 + Math.cos(a) * r;
      const z = 20 + Math.sin(a) * r;
      const y = alturaDoTerreno(x, z);
      if (Math.hypot(x - A.x, z - A.z) < A.plano + 5 || (x < A.x && Math.abs(z - A.z) < 30)) continue;
      if (Math.hypot(x - 1235, z - 20) < 12 || !serve(y, inclinacao(x, z))) continue;
      const e = escala * (0.75 + sorte() * 0.6);
      matrizes.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y - 0.15, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), sorte() * 6.28), new THREE.Vector3(e, e, e)));
    }
    cena.add(P.instanciar(modelo, matrizes));
  }
  const relva = criarRelva(cena);

  // o acampamento
  por(P.juntarComCores(fogueira()), LUGAR.fogueira);
  por(P.juntarComCores(barraca()), LUGAR.barraca);
  por(P.juntarComCores(mesaDoMapa({ feito: 0 })), LUGAR.mesa);
  por(P.juntarComCores(bandeiraDoAcampamento()), LUGAR.bandeira);
  const luz = new THREE.PointLight(0xffa548, noite ? 120 : 14, 46, 1.35);
  luz.position.set(A.x, A.altura + 2.4, A.z);
  cena.add(luz);

  const parede = por(paredeDeNevoa({ lado: 1 }), { x: PASSAGEM.volta.x, z: 0 }, 0);
  if (noite) parede.userData.pintar(COR_NEVOA.paredeNoite, COR_NEVOA.paredeSombraNoite);
  atualizadores.push((t) => {
    relva.atualizar(t, foco, { imediato: parado });
    parede.userData.atualizar(t);
  });
}
if (folha === 2) montarFolha2();

if (folha === 2 && !noite) pintarNevoa(COR_NEVOA.horizonte, [70, 430], { alto: COR_NEVOA.alto });
if (folha === 2 && noite) pintarNevoa(0x22324a, [60, 380], { alto: 0x101b33 });
if (V.nevoa) pintarNevoa(V.cor, V.nevoa, V.soBranco ? { alto: V.cor } : {});
if (V.vultos) {
  const vultos = vultosDaNevoa();
  vultos.position.set(eu.x - 13, eu.y, eu.z);
  vultos.rotation.y = Math.PI / 2; // +z do grupo = leste
  cena.add(vultos);
  atualizadores.push(t => vultos.userData.atualizar(t));
}

// ---------------------------------------------------------------- dragões e câmera
const dragoes = V.d.map((d) => {
  const dragao = montarDragao({ especie: d.especie, idade: d.idade, ...(d.especie === 'elis' ? { cores: CORES_ELIS } : {}) });
  dragao.raiz.position.set(d.x, d.y ?? chao(d.x, d.z), d.z);
  dragao.raiz.rotation.y = d.giro ?? 0;
  dragao.raiz.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  cena.add(dragao.raiz);
  return { dragao, ...d };
});
const ler3 = (nome) => { const v = url.get(nome)?.split(',').map(Number); return v?.length === 3 ? { x: v[0], y: v[1], z: v[2] } : null; };
const cam = ler3('cam') ?? V.cam;
const mira = ler3('mira') ?? V.mira;
console.info('vista', vista, 'cam', cam, 'mira', mira, 'atravessa', vaiAtravessar({ ...eu, modo: 'voo' }));
camera.position.set(cam.x, Math.max(cam.y, alturaDoTerreno(cam.x, cam.z) + 1.5), cam.z);
camera.lookAt(mira.x, mira.y, mira.z);
ceu.focarSombra(foco.x, foco.y, foco.z);
ceu.seguirCamera(camera.position);

function redimensionar() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', redimensionar);
redimensionar();
if (url.get('tela')) {
  montarTela(url.get('tela'), {
    nivel,
    folha: Number(url.get('folha') ?? folha),
    quadrado: quadradoDasFolhas(eu.x, eu.z),
    onde: folha === 1 ? (vista === 'coruja' ? 'Ilha do Ninho' : 'Mar aberto') : (eu.x < 1040 ? 'Além da névoa' : 'Ilha das Pegadas'),
    direcao: eu.direcao ?? 90,
    voce: { x: eu.x, z: eu.z, direcao: eu.direcao ?? 90 },
  });
}

window.__cena = { renderer, cena, camera, dragoes };
let quadros = 0;
renderer.setAnimationLoop((ms) => {
  const t = parado ? 0.97 : ms / 1000;
  for (const { dragao, pose } of dragoes) {
    aplicarPose(dragao, pose, t, { noAr: pose === 'planando' || pose === 'voando', planando: pose === 'planando', inclinacao: 0 });
  }
  for (const f of atualizadores) f(t);
  agua?.atualizar(t, foco.x, foco.z);
  renderer.render(cena, camera);
  quadros += 1;
  if (parado && quadros === 4) {
    document.title = 'pronto';
    renderer.setAnimationLoop(null);
  }
});
