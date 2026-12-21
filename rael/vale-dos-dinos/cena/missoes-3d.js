// missoes-3d.js — desenho 3D das missões (mamães, ovos, árvores com fruta, filhotes, bichinhos e sustinho).
// Baseado em docs/planos/p21-referencia/cena.js e seção 4.6/5 do PLANO-P21.
import * as THREE from 'three';
import * as P from '../../../Games/ilhas-dos-dragoes/cena/pecas.js';
import { FIGURA_FILHOTE, FIGURA_FRUTO, FIGURA_OVO, MISSAO_POR_ID } from '../dados.js';
import * as V from '../vale.js';
import { criarDino, descartarDino, posar } from './dinos.js';
import { geoSamambaiacu, materialDePlanta } from './plantas.js';
import { TEMPO_QUEDA_FRUTA, configuracaoM6, missaoAberta, temConvite } from '../missoes.js';
import { lugarDoItem, rodadaDaMissao } from '../lugares.js';
import { criarAmigoSusto, dispararSusto, mudarDeLugar, passoSusto } from '../susto.js';

const POS_OVOS_NO_NINHO = [
  [-0.85, 0.52, -0.45],
  [0.75, 0.52, 0.45],
  [0.0, 0.52, 0.85],
];

const OFFSET_CABECA = Object.freeze({
  rex: 0.72,
  tri: 0.78,
  braq: 0.58,
  ptero: 0.52,
});

const CORES_FILHOTES_M3 = [
  ['tri', null, null],
  ['tri', 0xffb347, 0xd97b1f],
  ['rex', 0x6cc9c0, 0x2f8f8a],
  ['braq', null, null],
];

const CORES_FILHOTES_M5 = [
  ['tri', 0xffb347, 0xd97b1f],
  ['rex', 0x6cc9c0, 0x2f8f8a],
  ['tri', 0xf2849e, 0xc74d6e],
];

/** Altura da fruta embaixo da copa; as árvores do vale têm tamanhos diferentes. */
const alturaDaFruta = arvore => V.alturaDoChao(arvore.x, arvore.z) + 4.3 * (arvore.escala ?? 1);

const giroDoRumo = rumo => Math.PI - (rumo * Math.PI) / 180;

/** As árvores com fruta, o ninho e as pedras dos esconderijos seguram o dino. */
export const OBSTACULOS_MISSOES = Object.freeze([
  ...['m2-arvore-1', 'm2-arvore-2', 'm2-arvore-3'].map((id) => {
    const p = V.PONTO_POR_ID[id];
    return Object.freeze({ x: p.x, z: p.z, raio: 0.45, tipo: 'samambaiacu' });
  }),
  Object.freeze({ x: V.NINHO.x, z: V.NINHO.z, raio: 2.3, tipo: 'ninho', alto: 1.5 }),
  ...V.PEDRAS_ESCONDERIJO.map(p => Object.freeze({
    x: p.x,
    z: p.z,
    raio: p.raio,
    tipo: 'esconderijo',
    alto: 1.5,
  })),
]);

/** Onde cada filhote da missão 5 espera, na frente da mamãe, depois de achado. */
export const LUGAR_ENTREGUE_M5 = Object.freeze([0, 1, 2].map((i) => {
  const mae = V.PONTO_POR_ID['m5-mae'];
  const ang = (i - 1) * 0.65;
  return Object.freeze({ x: mae.x + Math.sin(ang) * 3.1, z: mae.z + Math.cos(ang) * 3.1, rumo: 180 });
}));

/** Bichinho engraçado e leve (1 chamada de desenho) que dá tchau alegre nos fins errados da M6. */
function criarBichinhoEngracado(indice = 0) {
  const g = new THREE.Group();
  const corCorpo = indice === 0 ? 0xf27d42 : 0x52b89a;
  const corDetalhe = indice === 0 ? 0xffe066 : 0xff9eb5;
  const mCorpo = P.mat(corCorpo, { flatShading: true, roughness: 0.55 });
  const mDet = P.mat(corDetalhe, { flatShading: true, roughness: 0.5 });
  const mOlho = P.mat(0xffffff, { roughness: 0.2 });
  const mPup = P.mat(0x1f2329, { roughness: 0.2 });

  const corpo = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 8), mCorpo);
  corpo.scale.set(1.1, 0.8, 1.25);
  corpo.position.set(0, 0.55, 0);
  g.add(corpo);

  const crista = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 6), mDet);
  crista.position.set(0, 1.15, 0.25);
  g.add(crista);

  for (const s of [-1, 1]) {
    const olho = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 6), mOlho);
    olho.position.set(s * 0.28, 0.86, 0.55);
    g.add(olho);
    const pup = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), mPup);
    pup.position.set(s * 0.3, 0.87, 0.72);
    g.add(pup);
    const braco = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.38, 3, 6), mDet);
    braco.position.set(s * 0.72, 0.65, 0.15);
    braco.rotation.z = s * 0.85;
    g.add(braco);
  }
  const juntado = P.juntarComCores(g);
  juntado.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return juntado;
}

/** Onde cada filhote da missão 3 espera, na frente da mamãe, depois de entregue. */
export const LUGAR_ENTREGUE_M3 = Object.freeze([0, 1, 2, 3].map((i) => {
  const mae = V.PONTO_POR_ID['m3-mae'];
  const ang = (i - 1.5) * 0.55;
  return Object.freeze({ x: mae.x + Math.sin(ang) * 3.2, z: mae.z + Math.cos(ang) * 3.2, rumo: 180 });
}));

const TEMPO_TCHAU = 2.7; // três pulos altos: ele aparece por cima do dino, que está na frente da câmera
const VEL_CHEGADA = 4; // m/s do filhote saindo da fila até a mamãe

/**
 * Amigos nascem com `frustumCulled = false`, como o dino do jogador. Com uma esfera folgada fixa, quem está
 * atrás da câmera não é desenhado, e ninguém precisa sumir de longe para caber no limite de triângulos.
 */
function recortarForaDaVista(dino) {
  dino.malha.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.8, 0), 4);
  dino.malha.frustumCulled = true;
  return dino;
}

export function criarMissoes3d() {
  const grupo = new THREE.Group();
  const vCabeca = new THREE.Vector3();

  // ---- Missão 1: mamãe tricerátops e 3 ovos pintados
  const m1MaePos = V.PONTO_POR_ID['m1-mae'];
  const m1Mae = recortarForaDaVista(criarDino('tri', { detalhe: 'leve' }));
  m1Mae.raiz.position.set(m1MaePos.x, V.alturaDoChao(m1MaePos.x, m1MaePos.z), m1MaePos.z);
  m1Mae.raiz.rotation.y = giroDoRumo(210);
  grupo.add(m1Mae.raiz);

  const ovos = ['m1-ovo-1', 'm1-ovo-2', 'm1-ovo-3'].map((id) => {
    const p = V.PONTO_POR_ID[id];
    const obj = P.juntar(P.ovo(0xfff3dc, 0x4a92dd, 0.8));
    obj.position.set(p.x, V.alturaDoChao(p.x, p.z), p.z);
    obj.rotation.y = 0.4;
    grupo.add(obj);
    return { id, obj, origem: p, pulo: null };
  });

  // ---- Missão 2: filhote de braquiossauro e 3 árvores com fruta
  const m2FilhotePos = V.PONTO_POR_ID['m2-filhote'];
  const m2Filhote = recortarForaDaVista(criarDino('braq', { bebe: true }));
  m2Filhote.raiz.position.set(m2FilhotePos.x, V.alturaDoChao(m2FilhotePos.x, m2FilhotePos.z), m2FilhotePos.z);
  m2Filhote.raiz.rotation.y = giroDoRumo(140);
  grupo.add(m2Filhote.raiz);

  const matPlanta = materialDePlanta();
  const geoArvore = geoSamambaiacu();
  const geoFruta = new THREE.SphereGeometry(0.42, 12, 10);
  const matFruta = new THREE.MeshStandardMaterial({
    color: 0xff8a2b,
    emissive: 0xff6a1a,
    emissiveIntensity: 0.25,
    roughness: 0.45,
  });

  const arvores = new THREE.InstancedMesh(geoArvore, matPlanta, 3); // 1 chamada para as três
  arvores.castShadow = true;
  arvores.receiveShadow = true;
  grupo.add(arvores);
  const frutas = ['m2-arvore-1', 'm2-arvore-2', 'm2-arvore-3'].map((id, i) => {
    const p = V.PONTO_POR_ID[id];
    arvores.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, V.alturaDoChao(p.x, p.z) - 0.06, p.z));

    const obj = new THREE.Mesh(geoFruta, matFruta);
    obj.position.set(p.x, alturaDaFruta(p), p.z);
    obj.castShadow = true;
    grupo.add(obj);
    return { id, arvore: p, obj, queda: null, oferta: null };
  });

  arvores.computeBoundingSphere();

  // ---- Missão 3: mamãe Tiranossauro e 4 filhotes em fila
  const m3MaePos = V.PONTO_POR_ID['m3-mae'];
  const m3Mae = recortarForaDaVista(criarDino('rex', { detalhe: 'leve' }));
  m3Mae.raiz.position.set(m3MaePos.x, V.alturaDoChao(m3MaePos.x, m3MaePos.z), m3MaePos.z);
  m3Mae.raiz.rotation.y = giroDoRumo(110);
  grupo.add(m3Mae.raiz);

  const filhotesM3 = ['m3-filhote-1', 'm3-filhote-2', 'm3-filhote-3', 'm3-filhote-4'].map((id, i) => {
    const p = V.PONTO_POR_ID[id];
    const [especie, cor, escuro] = CORES_FILHOTES_M3[i];
    const d = recortarForaDaVista(criarDino(especie, { bebe: true, cor, escuro }));
    d.raiz.position.set(p.x, V.alturaDoChao(p.x, p.z), p.z);
    d.raiz.rotation.y = giroDoRumo(140 + i * 25);
    grupo.add(d.raiz);
    return { id, origem: p, dino: d, indice: i, entregue: false, chegada: null };
  });

  // ---- Missão 5: mamãe Tricerátops e 3 filhotes escondidos atrás das pedras
  const m5MaePos = V.PONTO_POR_ID['m5-mae'];
  const m5Mae = recortarForaDaVista(criarDino('tri', { detalhe: 'leve' }));
  m5Mae.raiz.position.set(m5MaePos.x, V.alturaDoChao(m5MaePos.x, m5MaePos.z), m5MaePos.z);
  m5Mae.raiz.rotation.y = giroDoRumo(195);
  grupo.add(m5Mae.raiz);

  const filhotesM5 = V.PEDRAS_ESCONDERIJO.map((p, i) => {
    const [especie, cor, escuro] = CORES_FILHOTES_M5[i];
    const d = recortarForaDaVista(criarDino(especie, { bebe: true, cor, escuro }));
    d.raiz.position.set(p.filhoteX, V.alturaDoChao(p.filhoteX, p.filhoteZ), p.filhoteZ);
    d.raiz.rotation.y = giroDoRumo(p.filhoteRumo);
    grupo.add(d.raiz);
    return { id: p.id, pedra: p, dino: d, indice: i, achado: false, chegada: null };
  });

  // ---- Missão 6: amigo no início das pegadas, filhote certo e 2 bichinhos que dão tchau
  const m6AmigoPos = V.PONTO_POR_ID['m6-amigo'];
  const m6Amigo = recortarForaDaVista(criarDino('rex', { detalhe: 'leve' }));
  m6Amigo.raiz.position.set(m6AmigoPos.x, V.alturaDoChao(m6AmigoPos.x, m6AmigoPos.z), m6AmigoPos.z);
  m6Amigo.raiz.rotation.y = giroDoRumo(140);
  grupo.add(m6Amigo.raiz);

  const m6FilhoteCerto = recortarForaDaVista(criarDino('braq', { bebe: true, cor: 0xffb84d, escuro: 0xd97d1c }));
  grupo.add(m6FilhoteCerto.raiz);

  const bichinhosM6 = [criarBichinhoEngracado(0), criarBichinhoEngracado(1)];
  bichinhosM6.forEach(b => grupo.add(b));
  const tchauTimer = { 'm6-fim-certo': 0, 'm6-fim-2': 0, 'm6-fim-3': 0 };
  let rodadaM6 = null; // configuração desenhada agora; a lógica pode já estar na seguinte

  /** Troca o amigo e os bichinhos de lugar. Só mexe no bichinho que estava onde o amigo vai ficar. */
  function trocarRodadaM6(vezes) {
    const nova = configuracaoM6(vezes);
    const livre = rodadaM6?.fimCerto;
    const errados = nova.rastros.filter(r => !r.certo).map(r => r.fimId);
    bichinhosM6.forEach((b, i) => {
      const fimId = rodadaM6 && b.userData.fimId !== nova.fimCerto ? b.userData.fimId : (livre ?? errados[i]);
      const p = V.PONTO_POR_ID[fimId];
      b.userData.fimId = fimId;
      b.position.set(p.x, V.alturaDoChao(p.x, p.z), p.z);
      b.rotation.y = Math.atan2(m6AmigoPos.x - p.x, m6AmigoPos.z - p.z);
    });
    const p = V.PONTO_POR_ID[nova.fimCerto];
    m6FilhoteCerto.raiz.position.set(p.x, V.alturaDoChao(p.x, p.z), p.z);
    m6FilhoteCerto.raiz.rotation.y = Math.atan2(m6AmigoPos.x - p.x, m6AmigoPos.z - p.z);
    rodadaM6 = nova;
  }
  trocarRodadaM6(0);

  /** O amigo achado (ou o bichinho que vai dar lugar a ele) está na tela? Então a troca espera. */
  const visao = new THREE.Frustum();
  const mVisao = new THREE.Matrix4();
  const bola = new THREE.Sphere(new THREE.Vector3(), 2.5);
  function vendoTrocaM6(camera, vezes) {
    if (festaM6 > 0) return true;
    camera.updateMatrixWorld();
    visao.setFromProjectionMatrix(mVisao.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    return [rodadaM6.fimCerto, configuracaoM6(vezes).fimCerto].some((id) => {
      const p = V.PONTO_POR_ID[id];
      bola.center.set(p.x, V.alturaDoChao(p.x, p.z) + 1, p.z);
      return visao.intersectsSphere(bola);
    });
  }

  // ---- Estado do sustinho (D9)
  const amigosSusto = [
    criarAmigoSusto({ id: 'm1-mae', x: m1MaePos.x, z: m1MaePos.z, rumo: 210, raio: 0.9 }),
    criarAmigoSusto({ id: 'm2-filhote', x: m2FilhotePos.x, z: m2FilhotePos.z, rumo: 140, raio: 0.5 }),
    criarAmigoSusto({ id: 'm3-mae', x: m3MaePos.x, z: m3MaePos.z, rumo: 110, raio: 0.85 }),
    ...filhotesM3.map(f => criarAmigoSusto({ id: f.id, x: f.origem.x, z: f.origem.z, rumo: 140 + f.indice * 25, raio: 0.45 })),
    criarAmigoSusto({ id: 'm5-mae', x: m5MaePos.x, z: m5MaePos.z, rumo: 195, raio: 0.9 }),
    ...filhotesM5.map(f => criarAmigoSusto({
      id: f.id,
      x: f.pedra.filhoteX,
      z: f.pedra.filhoteZ,
      rumo: f.pedra.filhoteRumo,
      raio: 0.45,
      escondido: true,
    })),
    criarAmigoSusto({ id: 'm6-amigo', x: m6AmigoPos.x, z: m6AmigoPos.z, rumo: 140, raio: 0.85 }),
  ];
  const sustoPorId = new Map(amigosSusto.map(a => [a.id, a]));
  const ultimaPos = new Map();

  /** Passada de quem corre no sustinho: sai da distância andada, para o pé não patinar. */
  function poseDoAmigo(dino, s, t) {
    const u = ultimaPos.get(s.id) ?? { x: s.x, z: s.z, passo: 0 };
    u.passo += Math.hypot(s.x - u.x, s.z - u.z) * (dino.bebe ? 2.2 : 1.2);
    u.x = s.x;
    u.z = s.z;
    ultimaPos.set(s.id, u);
    posar(dino, { modo: s.fase === 'correndo' || s.fase === 'voltando' ? 'andar' : 'parado', t, passo: u.passo });
  }

  let festaM1 = 0;
  let comerM2 = 0;
  let festaM3 = 0;
  let festaM5 = 0;
  let festaM6 = 0;
  let eclosao = null; // { especie, tempo, abriu, grupo, metadeE, metadeD, dino }

  function iniciarEclosao(especie = 'tri') {
    encerrarEclosao();
    const eg = new THREE.Group();
    const matBase = new THREE.MeshStandardMaterial({ color: 0xfff3dc, roughness: 0.4 });
    const metadeE = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 16, 12, 0, Math.PI, 0, Math.PI),
      matBase,
    );
    const metadeD = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 16, 12, Math.PI, Math.PI, 0, Math.PI),
      matBase,
    );
    metadeE.position.set(0, 0.72, 0);
    metadeD.position.set(0, 0.72, 0);
    metadeE.castShadow = true;
    metadeD.castShadow = true;
    eg.add(metadeE, metadeD);
    eg.position.set(V.NINHO.x, 2.85, V.NINHO.z);
    grupo.add(eg);

    const dino = criarDino(especie);
    dino.raiz.visible = false;
    dino.raiz.position.set(V.NINHO.x, 2.85, V.NINHO.z);
    dino.raiz.rotation.y = giroDoRumo(180);
    grupo.add(dino.raiz);

    eclosao = { especie, tempo: 0, abriu: false, grupo: eg, metadeE, metadeD, dino, matBase };
  }

  function encerrarEclosao() {
    if (!eclosao) return;
    grupo.remove(eclosao.grupo);
    eclosao.metadeE.geometry.dispose();
    eclosao.metadeD.geometry.dispose();
    eclosao.matBase.dispose();
    grupo.remove(eclosao.dino.raiz);
    descartarDino(eclosao.dino);
    eclosao = null;
  }

  function atualizarEclosao(dt, t, camera, { aoAbrir = null } = {}) {
    if (!eclosao) return false;
    eclosao.tempo += dt;
    const te = eclosao.tempo;

    if (camera) {
      if (eclosao.especie === 'braq') {
        camera.fov = 50;
        camera.position.set(V.NINHO.x, 6.4, V.NINHO.z + 14.5);
        camera.lookAt(V.NINHO.x, 4.8, V.NINHO.z);
      } else {
        camera.fov = 50;
        camera.position.set(V.NINHO.x, 5.2, V.NINHO.z + 10.5);
        camera.lookAt(V.NINHO.x, 3.2, V.NINHO.z);
      }
      camera.updateProjectionMatrix();
    }

    if (te < 1.8) {
      const k = te / 1.8;
      eclosao.grupo.rotation.z = Math.sin(te * (14 + k * 24)) * (0.06 + k * 0.16);
      eclosao.grupo.position.y = 2.85 + Math.abs(Math.sin(te * 10)) * 0.14 * k;
    } else if (te < 2.4) {
      if (!eclosao.abriu) {
        eclosao.abriu = true;
        aoAbrir?.(eclosao.especie);
      }
      const u = (te - 1.8) / 0.6;
      eclosao.grupo.rotation.z = 0;
      eclosao.metadeE.position.set(-u * 1.4, 0.72 + Math.sin(u * Math.PI) * 0.5, 0);
      eclosao.metadeE.rotation.z = u * 1.1;
      eclosao.metadeD.position.set(u * 1.4, 0.72 + Math.sin(u * Math.PI) * 0.5, 0);
      eclosao.metadeD.rotation.z = -u * 1.1;
      eclosao.dino.raiz.visible = true;
      eclosao.dino.raiz.position.y = 2.85 + Math.sin(u * Math.PI) * 0.9;
      posar(eclosao.dino, { modo: 'parado', t });
    } else if (te < 5.0) {
      eclosao.grupo.visible = false;
      eclosao.dino.raiz.visible = true;
      eclosao.dino.raiz.position.y = 2.85 + Math.abs(Math.sin((te - 2.4) * 8)) * 0.55;
      posar(eclosao.dino, { modo: 'parado', t });
    } else {
      encerrarEclosao();
      return false;
    }
    return true;
  }

  function eclosaoAtiva() {
    return eclosao ? { especie: eclosao.especie, tempo: eclosao.tempo, abriu: eclosao.abriu } : null;
  }

  function acionarSusto({ x, z, obstaculos = [], estadoMissoes = null, fila = null }) {
    // Filhotes na fila só dão pulinho e riem, sem sair da fila; sincroniza a posição atual na fila.
    for (const f of filhotesM3) {
      const s = sustoPorId.get(f.id);
      if (!s) continue;
      const naFila = Boolean(estadoMissoes?.emFilaId === 'm3' && estadoMissoes.seguindo.includes(f.indice));
      s.naFila = naFila;
      if (naFila && fila?.filhotes?.[f.id]) {
        s.x = fila.filhotes[f.id].x;
        s.z = fila.filhotes[f.id].z;
        if (s.fase !== 'puloCurto') s.fase = 'normal';
      }
    }
    return dispararSusto(amigosSusto, { x, z, obstaculos });
  }

  function animarQuedaFrutas(derrubados) {
    for (const item of derrubados) {
      if (item.missaoId !== 'm2' || !frutas[item.indice]) continue;
      const f = frutas[item.indice];
      f.queda = {
        deX: item.de.x,
        deY: alturaDaFruta(frutas[item.indice].arvore),
        deZ: item.de.z,
        paraX: item.para.x,
        paraY: V.alturaDoChao(item.para.x, item.para.z) + 0.45,
        paraZ: item.para.z,
        idade: 0,
        duracao: TEMPO_QUEDA_FRUTA,
      };
    }
  }

  function celebrarEntrega(missaoId, indice, { tracarRota = null } = {}) {
    if (missaoId === 'm1' && ovos[indice]) {
      const o = ovos[indice];
      o.pulo = {
        deX: o.obj.position.x,
        deY: o.obj.position.y,
        deZ: o.obj.position.z,
        paraX: V.NINHO.x + POS_OVOS_NO_NINHO[indice][0],
        paraY: 2.35 + POS_OVOS_NO_NINHO[indice][1],
        paraZ: V.NINHO.z + POS_OVOS_NO_NINHO[indice][2],
        idade: 0,
        duracao: 0.45,
      };
      festaM1 = 1.4;
    } else if (missaoId === 'm2' && frutas[indice]) {
      // A fruta sai da cabeça dele e vai até a boca do filhote, que mastiga.
      const { obj } = frutas[indice];
      m2Filhote.raiz.updateMatrixWorld(true);
      m2Filhote.ossos.cabeca.getWorldPosition(vCabeca);
      frutas[indice].oferta = { de: obj.position.clone(), para: vCabeca.clone(), idade: 0, duracao: 0.45 };
      comerM2 = 2.0;
    } else if (missaoId === 'm3' && filhotesM3[indice]) {
      // Sai de onde estava na fila e vai andando até a frente da mamãe.
      filhotesM3[indice].entregue = true;
      mandarParaAMamae(filhotesM3[indice], LUGAR_ENTREGUE_M3[indice], tracarRota);
      festaM3 = 1.4;
    } else if (missaoId === 'm5' && filhotesM5[indice]) {
      const f = filhotesM5[indice];
      f.achado = true;
      sustoPorId.get(f.id).escondido = false;
      mandarParaAMamae(f, LUGAR_ENTREGUE_M5[indice], tracarRota);
      festaM5 = 1.4;
    }
  }

  function celebrarTchau(fimId) {
    if (fimId in tchauTimer) tchauTimer[fimId] = TEMPO_TCHAU;
  }

  function celebrarConclusao(missaoId) {
    if (missaoId === 'm1') festaM1 = 3.2;
    if (missaoId === 'm2') comerM2 = 3.0;
    if (missaoId === 'm3') festaM3 = 3.2;
    if (missaoId === 'm5') festaM5 = 3.2;
    if (missaoId === 'm6') festaM6 = 3.2;
  }

  function aplicarSustoNoDino(dino, s, yExtra = 0) {
    dino.raiz.position.set(s.x, V.alturaDoChao(s.x, s.z) + yExtra + s.puloY, s.z);
    dino.raiz.rotation.y = giroDoRumo(s.rumo);
    if (dino.ossos?.cabeca) {
      const base = dino.bebe ? (dino.especie === 'braq' ? 2.3 : 1.5) : 1;
      dino.ossos.cabeca.scale.setScalar(s.olhosGrandes ? base * 1.12 : base);
    }
  }

  /** Passo do filhote pela rota da entrega, virando macio nas curvas. */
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

  /** Começa a caminhada do filhote até a frente da mamãe, contornando pedras e troncos (`tracarRota`). */
  function mandarParaAMamae(f, para, tracarRota) {
    const { position, rotation } = f.dino.raiz;
    const de = { x: position.x, z: position.z };
    mudarDeLugar(sustoPorId.get(f.id), para);
    f.chegada = { rota: tracarRota?.(de, para) ?? [de, para], i: 1, x: de.x, z: de.z, giro: rotation.y, andado: 0 };
  }

  const rodadas = { m1: 0, m2: 0, m3: 0, m5: 0 }; // a rodada desenhada agora

  /** Repetindo a missão (D10), as coisas dela aparecem em outros lugares. */
  function conferirRodadas(estadoMissoes) {
    for (const id of Object.keys(rodadas)) {
      const rodada = rodadaDaMissao(estadoMissoes, id);
      if (rodada === rodadas[id]) continue;
      rodadas[id] = rodada;
      const novo = i => lugarDoItem(id, i, rodada);
      if (id === 'm1') ovos.forEach((o, i) => Object.assign(o, { origem: novo(i), pulo: null }));
      if (id === 'm2') frutas.forEach((f, i) => Object.assign(f, { arvore: novo(i), queda: null, oferta: null }));
      if (id === 'm3') {
        filhotesM3.forEach((f, i) => {
          Object.assign(f, { origem: novo(i), entregue: false, chegada: null });
          mudarDeLugar(sustoPorId.get(f.id), { x: f.origem.x, z: f.origem.z, rumo: 140 + i * 25 });
        });
      }
      if (id === 'm5') {
        filhotesM5.forEach((f, i) => {
          Object.assign(f, { pedra: novo(i), achado: false, chegada: null });
          const s = sustoPorId.get(f.id);
          s.escondido = true;
          mudarDeLugar(s, { x: f.pedra.filhoteX, z: f.pedra.filhoteZ, rumo: f.pedra.filhoteRumo });
        });
      }
    }
  }

  /** Devolve `comecouARir` quando algum amigo começa a rir do sustinho. */
  function atualizar(dt, t, estadoMissoes, dinoAtivo = null, { fila = null, parado = false } = {}) {
    conferirRodadas(estadoMissoes);
    let comecouARir = false;
    if (!parado) {
      ({ comecouARir } = passoSusto(amigosSusto, dt, {
        xRex: dinoAtivo?.raiz.position.x ?? 0,
        zRex: dinoAtivo?.raiz.position.z ?? 0,
      }));
    }

    // M1: Mamãe Tricerátops
    const sM1 = sustoPorId.get('m1-mae');
    let extraM1 = 0;
    if (festaM1 > 0 && !parado) {
      festaM1 = Math.max(0, festaM1 - dt);
      extraM1 = Math.abs(Math.sin(t * 7)) * 0.45;
    }
    poseDoAmigo(m1Mae, sM1, t);
    aplicarSustoNoDino(m1Mae, sM1, extraM1);

    // M1: Ovos
    const m1Concluida = !missaoAberta(estadoMissoes, 'm1');
    const m1Itens = estadoMissoes?.atual?.id === 'm1'
      ? estadoMissoes.atual.itens
      : (estadoMissoes?.parciais?.m1 ?? [false, false, false]);

    for (let i = 0; i < ovos.length; i += 1) {
      const o = ovos[i];
      if (o.pulo && !parado) {
        o.pulo.idade += dt;
        const u = Math.min(1, o.pulo.idade / o.pulo.duracao);
        o.obj.position.set(
          o.pulo.deX + (o.pulo.paraX - o.pulo.deX) * u,
          o.pulo.deY + (o.pulo.paraY - o.pulo.deY) * u + Math.sin(u * Math.PI) * 1.4,
          o.pulo.deZ + (o.pulo.paraZ - o.pulo.deZ) * u,
        );
        if (u >= 1) o.pulo = null;
        continue;
      }
      if (m1Concluida || m1Itens[i]) {
        const [ox, oy, oz] = POS_OVOS_NO_NINHO[i];
        o.obj.position.set(V.NINHO.x + ox, 2.35 + oy, V.NINHO.z + oz);
        o.obj.rotation.z = 0.08 * (i - 1);
      } else if (estadoMissoes?.carregando?.missaoId === 'm1' && estadoMissoes.carregando.indice === i && dinoAtivo) {
        dinoAtivo.raiz.updateMatrixWorld(true);
        dinoAtivo.ossos.cabeca.getWorldPosition(vCabeca);
        const off = OFFSET_CABECA[dinoAtivo.especie] ?? 0.72;
        o.obj.position.set(vCabeca.x, vCabeca.y + off, vCabeca.z);
        o.obj.rotation.z = 0;
      } else {
        o.obj.position.set(o.origem.x, V.alturaDoChao(o.origem.x, o.origem.z), o.origem.z);
        o.obj.rotation.z = 0;
      }
    }

    // M2: Filhote Braquiossauro
    const sM2 = sustoPorId.get('m2-filhote');
    if (comerM2 > 0 && !parado) comerM2 = Math.max(0, comerM2 - dt);
    if (comerM2 > 0) posar(m2Filhote, { modo: 'comer', t });
    else poseDoAmigo(m2Filhote, sM2, t);
    aplicarSustoNoDino(m2Filhote, sM2, 0);

    // M2: Frutas
    const m2Concluida = !missaoAberta(estadoMissoes, 'm2');
    const m2Itens = estadoMissoes?.atual?.id === 'm2'
      ? estadoMissoes.atual.itens
      : (estadoMissoes?.parciais?.m2 ?? [false, false, false]);
    for (let i = 0; i < frutas.length; i += 1) {
      const f = frutas[i];
      if (f.queda && !parado) {
        f.queda.idade += dt;
        const u = Math.min(1, f.queda.idade / f.queda.duracao);
        const quique = u > 0.7 ? Math.sin(((u - 0.7) / 0.3) * Math.PI) * 0.65 : 0;
        f.obj.visible = true;
        f.obj.position.set(
          f.queda.deX + (f.queda.paraX - f.queda.deX) * u,
          f.queda.deY + (f.queda.paraY - f.queda.deY) * u * u + quique,
          f.queda.deZ + (f.queda.paraZ - f.queda.deZ) * u,
        );
        if (u >= 1) f.queda = null;
        continue;
      }
      if (f.oferta) {
        f.oferta.idade += dt;
        const u = Math.min(1, f.oferta.idade / f.oferta.duracao);
        f.obj.visible = true;
        f.obj.position.lerpVectors(f.oferta.de, f.oferta.para, u);
        f.obj.position.y += Math.sin(u * Math.PI) * 1.2;
        if (u >= 1) f.oferta = null;
        continue;
      }
      if (m2Concluida || m2Itens[i]) {
        f.obj.visible = false;
      } else if (estadoMissoes?.carregando?.missaoId === 'm2' && estadoMissoes.carregando.indice === i && dinoAtivo) {
        f.obj.visible = true;
        dinoAtivo.raiz.updateMatrixWorld(true);
        dinoAtivo.ossos.cabeca.getWorldPosition(vCabeca);
        f.obj.position.set(vCabeca.x, vCabeca.y + (OFFSET_CABECA[dinoAtivo.especie] ?? 0.72), vCabeca.z);
      } else if (estadoMissoes?.derrubados?.m2?.[i]) {
        const d = estadoMissoes.derrubados.m2[i];
        f.obj.visible = true;
        f.obj.position.set(d.x, V.alturaDoChao(d.x, d.z) + 0.45 + (parado ? 0 : Math.sin(t * 3 + i) * 0.08), d.z);
      } else {
        f.obj.visible = true;
        f.obj.position.set(f.arvore.x, alturaDaFruta(f.arvore), f.arvore.z);
      }
    }

    // M3: Mamãe Rex
    const sM3 = sustoPorId.get('m3-mae');
    let extraM3 = 0;
    if (festaM3 > 0 && !parado) {
      festaM3 = Math.max(0, festaM3 - dt);
      extraM3 = Math.abs(Math.sin(t * 7)) * 0.45;
    }
    poseDoAmigo(m3Mae, sM3, t);
    aplicarSustoNoDino(m3Mae, sM3, extraM3);

    // M3: Filhotes
    const m3Concluida = !missaoAberta(estadoMissoes, 'm3');
    const m3Itens = estadoMissoes?.atual?.id === 'm3'
      ? estadoMissoes.atual.itens
      : (estadoMissoes?.parciais?.m3 ?? [false, false, false, false]);
    for (let i = 0; i < filhotesM3.length; i += 1) {
      const f = filhotesM3[i];
      const sf = sustoPorId.get(f.id);
      if ((m3Concluida || m3Itens[i]) && !f.entregue) {
        // Já estava entregue no jogo salvo: o sustinho também passa a valer no lugar novo.
        f.entregue = true;
        mudarDeLugar(sf, LUGAR_ENTREGUE_M3[i]);
      }
      if (f.chegada) {
        andarAteAMamae(f, dt, t);
      } else if (estadoMissoes?.emFilaId === 'm3' && estadoMissoes.seguindo.includes(i) && fila?.filhotes?.[f.id]) {
        const pf = fila.filhotes[f.id];
        f.dino.raiz.position.set(pf.x, pf.y + sf.puloY, pf.z);
        f.dino.raiz.rotation.y = giroDoRumo(pf.rumo);
        posar(f.dino, { modo: pf.andando ? 'andar' : 'parado', t, passo: pf.passo, forca: Math.min(1, pf.velocidade / 2.5) });
      } else {
        poseDoAmigo(f.dino, sf, t);
        aplicarSustoNoDino(f.dino, sf, f.entregue && festaM3 > 0 ? Math.abs(Math.sin(t * 8 + i)) * 0.35 : 0);
      }
    }
    // M5: Mamãe Tricerátops e filhotes escondidos
    const sM5 = sustoPorId.get('m5-mae');
    let extraM5 = 0;
    if (festaM5 > 0 && !parado) {
      festaM5 = Math.max(0, festaM5 - dt);
      extraM5 = Math.abs(Math.sin(t * 7)) * 0.45;
    }
    poseDoAmigo(m5Mae, sM5, t);
    aplicarSustoNoDino(m5Mae, sM5, extraM5);

    const m5Concluida = !missaoAberta(estadoMissoes, 'm5');
    const m5Itens = estadoMissoes?.atual?.id === 'm5'
      ? estadoMissoes.atual.itens
      : (estadoMissoes?.parciais?.m5 ?? [false, false, false]);
    for (let i = 0; i < filhotesM5.length; i += 1) {
      const f = filhotesM5[i];
      const sf = sustoPorId.get(f.id);
      if ((m5Concluida || m5Itens[i]) && !f.achado) {
        f.achado = true;
        sf.escondido = false;
        mudarDeLugar(sf, LUGAR_ENTREGUE_M5[i]);
      }
      if (f.chegada) {
        andarAteAMamae(f, dt, t);
      } else if (f.achado) {
        poseDoAmigo(f.dino, sf, t);
        aplicarSustoNoDino(f.dino, sf, festaM5 > 0 ? Math.abs(Math.sin(t * 8 + i)) * 0.35 : 0);
      } else {
        poseDoAmigo(f.dino, sf, t);
        aplicarSustoNoDino(f.dino, sf, 0);
        // Rabinho abanando de forma bem evidente para ajudar a achar atrás da pedra.
        const perto = dinoAtivo ? Math.hypot(dinoAtivo.raiz.position.x - f.pedra.filhoteX, dinoAtivo.raiz.position.z - f.pedra.filhoteZ) <= 12 : false;
        const velRabo = perto ? 11 : 7.5;
        ['cauda1', 'cauda2', 'cauda3'].forEach((n, idx) => {
          if (f.dino.ossos[n]) f.dino.ossos[n].rotation.y = Math.sin(t * velRabo - idx * 0.5) * 0.55;
        });
      }
    }

    // M6: Amigo das pegadas, filhote certo e 2 bichinhos engraçados dando tchau
    const sM6 = sustoPorId.get('m6-amigo');
    let extraM6 = 0;
    if (festaM6 > 0 && !parado) {
      festaM6 = Math.max(0, festaM6 - dt);
      extraM6 = Math.abs(Math.sin(t * 7)) * 0.45;
    }
    poseDoAmigo(m6Amigo, sM6, t);
    aplicarSustoNoDino(m6Amigo, sM6, extraM6);
    posar(m6FilhoteCerto, { modo: 'parado', t });
    m6FilhoteCerto.raiz.position.y = V.alturaDoChao(m6FilhoteCerto.raiz.position.x, m6FilhoteCerto.raiz.position.z) + (festaM6 > 0 ? Math.abs(Math.sin(t * 3.4)) * 2.4 : 0);

    for (const b of bichinhosM6) {
      const fid = b.userData.fimId;
      const baseY = V.alturaDoChao(b.position.x, b.position.z);
      if (fid && tchauTimer[fid] > 0 && !parado) {
        tchauTimer[fid] = Math.max(0, tchauTimer[fid] - dt);
        const u = 1 - tchauTimer[fid] / TEMPO_TCHAU;
        b.position.y = baseY + Math.abs(Math.sin(u * Math.PI * 3)) * 2.3;
        b.rotation.z = Math.sin(t * 14) * 0.3;
      } else {
        b.position.y = baseY;
        b.rotation.z = 0;
      }
    }
    return { comecouARir };
  }

  /** Onde o filhote está agora (pode estar correndo do sustinho quando o jogador encosta no lugar dele). */
  function tirarDoLugar(id) {
    const s = sustoPorId.get(id);
    if (!s) return null;
    const onde = { x: s.x, z: s.z, rumo: s.rumo };
    mudarDeLugar(s, { x: s.origemX, z: s.origemZ, rumo: s.origemRumo });
    return onde;
  }

  function prepararVistaOvos(dinoAtivo) {
    m1Mae.raiz.position.set(7.2, V.alturaDoChao(7.2, 2.6), 2.6);
    m1Mae.raiz.rotation.y = giroDoRumo(215);
    ovos[0].obj.position.set(-0.9, 2.35 + 0.5, 5.4);
    ovos[1].obj.position.set(0.8, 2.35 + 0.5, 6.6);
    if (dinoAtivo) {
      dinoAtivo.raiz.updateMatrixWorld(true);
      dinoAtivo.ossos.cabeca.getWorldPosition(vCabeca);
      ovos[2].obj.position.set(vCabeca.x, vCabeca.y + 0.72, vCabeca.z);
    }
  }

  function balaoAtivo(estadoMissoes, dinoPos) {
    if (!dinoPos) return null;
    const candidatos = [
      { id: 'm1', dino: m1Mae, fig: FIGURA_OVO, alt: 3.6, pos: m1MaePos },
      { id: 'm2', dino: m2Filhote, fig: FIGURA_FRUTO, alt: 2.6, pos: m2FilhotePos },
      { id: 'm3', dino: m3Mae, fig: FIGURA_FILHOTE, alt: 3.9, pos: m3MaePos },
      { id: 'm5', dino: m5Mae, fig: FIGURA_FILHOTE, alt: 3.6, pos: m5MaePos },
    ];
    let melhor = null;
    let melhorDist = 34;
    // M6 mostra sempre a pegada certa da rodada no balão (inclusive ao repetir).
    const m6Feita = Boolean(estadoMissoes?.concluidas?.m6?.feita);
    const m6Ativa = estadoMissoes?.atual?.id === 'm6';
    const vezesM6 = estadoMissoes?.concluidas?.m6?.vezes ?? 0;
    const dM6 = Math.hypot(m6AmigoPos.x - dinoPos.x, m6AmigoPos.z - dinoPos.z);
    if (dM6 < melhorDist && (!m6Feita || m6Ativa || (estadoMissoes?.m6ProntoParaRepetir && rodadaM6.vezes === vezesM6))) {
      melhorDist = dM6;
      melhor = {
        mundo: [m6Amigo.raiz.position.x, m6Amigo.raiz.position.y + 3.9, m6Amigo.raiz.position.z],
        figura: rodadaM6.figuraCerta,
        quantidade: 1,
      };
    }
    for (const c of candidatos) {
      if (!temConvite(estadoMissoes, c.id)) continue;
      const d = Math.hypot(c.pos.x - dinoPos.x, c.pos.z - dinoPos.z);
      if (d >= melhorDist) continue;
      const def = MISSAO_POR_ID[c.id];
      const itens = estadoMissoes?.atual?.id === c.id
        ? estadoMissoes.atual.itens
        : (estadoMissoes?.parciais?.[c.id] ?? def.itens.map(() => false));
      const emMaos = estadoMissoes?.carregando?.missaoId === c.id ? 1 : (estadoMissoes?.emFilaId === c.id ? estadoMissoes.seguindo.length : 0);
      const faltam = Math.max(0, itens.filter(v => !v).length - emMaos);
      if (faltam <= 0) continue;
      melhorDist = d;
      melhor = {
        mundo: [c.dino.raiz.position.x, c.dino.raiz.position.y + c.alt, c.dino.raiz.position.z],
        figura: c.fig,
        quantidade: faltam,
      };
    }
    return melhor;
  }

  function resumoHudMissao(estadoMissoes) {
    const atual = estadoMissoes?.atual;
    if (!atual) return null;
    const def = MISSAO_POR_ID[atual.id];
    if (!def) return null;
    const figura = def.id === 'm6'
      ? configuracaoM6(estadoMissoes?.concluidas?.m6?.vezes ?? 0).figuraCerta
      : def.figura;
    return {
      quem: def.amigoEspecie,
      figura,
      feitas: atual.itens.filter(Boolean).length,
      total: def.itens.length,
    };
  }

  /** As casinhas todas cheias, para ele ver a última encher antes de a missão sair da tela. */
  function resumoMissaoCheia(id, estadoMissoes = null) {
    const def = MISSAO_POR_ID[id];
    const figura = id === 'm6'
      ? configuracaoM6(Math.max(0, (estadoMissoes?.concluidas?.m6?.vezes ?? 1) - 1)).figuraCerta
      : def.figura;
    return { quem: def.amigoEspecie, figura, feitas: def.itens.length, total: def.itens.length };
  }

  return {
    grupo,
    amigosSusto,
    dinos: [m1Mae, m2Filhote, m3Mae, m5Mae, m6Amigo, m6FilhoteCerto, ...filhotesM3.map(f => f.dino), ...filhotesM5.map(f => f.dino)],
    resumoMissaoCheia,
    tirarDoLugar,
    acionarSusto,
    animarQuedaFrutas,
    celebrarEntrega,
    celebrarTchau,
    celebrarConclusao,
    trocarRodadaM6,
    vendoTrocaM6,
    rodadaM6: () => rodadaM6,
    lugarDosFilhotesM5: () => filhotesM5.map(({ dino, chegada }) => ({ x: dino.raiz.position.x, z: dino.raiz.position.z, andando: Boolean(chegada) })),
    lugarDoAmigoM6: () => ({ x: m6FilhoteCerto.raiz.position.x, z: m6FilhoteCerto.raiz.position.z }),
    iniciarEclosao,
    encerrarEclosao,
    atualizarEclosao,
    eclosaoAtiva,
    atualizar,
    prepararVistaOvos,
    balaoAtivo,
    resumoHudMissao,
  };
}
