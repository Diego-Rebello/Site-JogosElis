// terreno.js — monta o terreno em 4 setores, plantas, pedras, lago, nuvens, vulcão e ninho (Etapa 0B).
// Inspirado em Games/ilhas-dos-dragoes/cena/terreno.js e docs/planos/p21-referencia/cena.js.
import * as THREE from 'three';
import * as P from '../../../Games/ilhas-dos-dragoes/cena/pecas.js';
import { passoSuave, ruido } from '../../../Games/ilhas-dos-dragoes/mundo.js';
import * as V from '../vale.js';
import { geoCicadea, geoSamambaiacu, materialDePlanta } from './plantas.js';
import { criarLago } from './lago.js';
import { criarRelva } from './relva.js';

const OFFSETS_MEDIA = [
  [0, 0],
  [1.6, 0.5],
  [-0.5, 1.6],
  [-1.6, -0.5],
  [0.5, -1.6],
];

function noChao(o, y = 0) {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(o.x, V.alturaDoChao(o.x, o.z) + y, o.z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, o.giro ?? 0, 0)),
    new THREE.Vector3(1, 1, 1).multiplyScalar(o.escala ?? 1),
  );
}

function plantar(geo, mat, lista, sombra = true) {
  const m = new THREE.InstancedMesh(geo, mat, lista.length);
  lista.forEach((o, i) => m.setMatrixAt(i, noChao(o, -0.06)));
  m.castShadow = sombra;
  m.receiveShadow = true;
  m.computeBoundingSphere();
  return m;
}

/** O mesmo que `plantar`, em partes do vale (a floresta em duas, e o Campo das Pedras à parte): o que está fora da vista ou longe da sombra não é desenhado. */
function plantarEmFaixas(geo, mat, lista, sombra = true) {
  const g = new THREE.Group();
  for (const daFaixa of [o => o.x < -20 && o.z < 0, o => o.x < -20 && o.z >= 0 && o.z < 35, o => o.x < -20 && o.z >= 35, o => Math.abs(o.x) <= 20, o => o.x > 20]) {
    const itens = lista.filter(daFaixa);
    if (itens.length) g.add(plantar(geo, mat, itens, sombra));
  }
  return g;
}

/** Cor do chão num ponto: a média de 5 deixa macia a divisa entre duas cores, sem quadradinhos. */
const umaCor = new THREE.Color();
function corMedia(x, z, c) {
  c.setRGB(0, 0, 0);
  for (const [ox, oz] of OFFSETS_MEDIA) {
    const h = V.alturaDoChao(x + ox, z + oz);
    const hex = V.corDoChao(x + ox, h, z + oz, V.inclinacao(x + ox, z + oz), ruido((x + ox) / 15, (z + oz) / 15, 5));
    c.add(umaCor.set(hex));
  }
  return c.multiplyScalar(0.2 * (0.97 + 0.05 * ruido(x / 3, z / 3, 9)));
}

function malhaDoChao(pos, cor, tri, mat) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
  g.setIndex(tri);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.receiveShadow = true;
  return m;
}

// O topo do vulcão tem malha própria, em anéis: a do chão (2,2 m por quadrado) entortaria a cratera.
// A do chão afunda por baixo dela até AFUNDA_ATE; os anéis passam disso e o último mergulha no chão.
const AFUNDA_ATE = 9.2;
const ANEIS_DO_TOPO = [0, 1.7, 3.4, 4, 4.5, 5, 5.5, 6, 6.6, 7.3, 8, 8.8, 9.3, 10.3, 11.4, 12.5, 13];

function criarTopoDoVulcao(mat) {
  const LADOS = 64;
  const { x: cx, z: cz, beirada, fundo } = V.CRATERA;
  const [pos, cor, tri, nor] = [[], [], [], []];
  const c = new THREE.Color();
  const n = new THREE.Vector3();
  const brasa = new THREE.Color(0xa8431f);
  ANEIS_DO_TOPO.forEach((r, i) => {
    for (let l = 0; l <= LADOS; l += 1) {
      const a = (l / LADOS) * Math.PI * 2;
      const x = cx + Math.sin(a) * r;
      const z = cz + Math.cos(a) * r;
      pos.push(x, V.alturaDoChao(x, z) + (i === ANEIS_DO_TOPO.length - 1 ? -0.3 : 0.04), z);
      n.set(V.alturaDoChao(x - 0.3, z) - V.alturaDoChao(x + 0.3, z), 0.6, V.alturaDoChao(x, z - 0.3) - V.alturaDoChao(x, z + 0.3)).normalize();
      nor.push(n.x, n.y, n.z);
      corMedia(x, z, c).lerp(brasa, 0.75 * THREE.MathUtils.clamp((beirada - r) / (beirada - fundo), 0, 1));
      cor.push(c.r, c.g, c.b);
      if (i && l) {
        const v = i * (LADOS + 1) + l;
        const w = v - LADOS - 1;
        tri.push(w - 1, v - 1, w, w, v - 1, v);
      }
    }
  });
  const malha = malhaDoChao(pos, cor, tri, mat);
  // normais do próprio relevo: nem a volta dos anéis nem a emenda com o chão aparecem
  malha.geometry.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return malha;
}

const CORES_FUMACA = [0xff9ec4, 0xffe27a, 0x9fdcff, 0xc4a6ff, 0xffb98a, 0xa8ecb0, 0xff9ec4];

function criarLava() {
  const geo = new THREE.CircleGeometry(V.CRATERA.beirada - 0.4, 40).rotateX(-Math.PI / 2);
  const [meio, beira] = [new THREE.Color(0xffc24a), new THREE.Color(0xff6a22)];
  const cores = [];
  for (let i = 0; i < geo.attributes.position.count; i += 1) cores.push(...(i ? beira : meio).toArray());
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3));
  const lava = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true }));
  lava.position.set(V.CRATERA.x, V.NIVEL_DA_LAVA, V.CRATERA.z);
  return lava;
}

export function criarVale({ qualidade = 'normal', itens = V.espalhar() } = {}) {
  const grupo = new THREE.Group();

  // ---- chão: 4 setores de 160 m, cor por vértice com média de 5 pontos
  const matChao = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  const c = new THREE.Color();

  for (const [sx, sz] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) {
    const N = 58;
    const T = V.MEIO_LADO;
    const passo = T / N;
    const pos = [];
    const cor = [];
    const tri = [];

    for (let i = 0; i <= N; i += 1) {
      for (let j = 0; j <= N; j += 1) {
        const x = sx * T + j * passo;
        const z = sz * T + i * passo;
        const noTopo = Math.hypot(x - V.CRATERA.x, z - V.CRATERA.z) < AFUNDA_ATE;
        pos.push(x, V.alturaDoChao(x, z) - (noTopo ? 4 : 0), z);
        corMedia(x, z, c);
        cor.push(c.r, c.g, c.b);

        if (i && j) {
          const v = i * (N + 1) + j;
          const w = v - N - 1;
          tri.push(w - 1, v - 1, w, w, v - 1, v);
        }
      }
    }

    grupo.add(malhaDoChao(pos, cor, tri, matChao));
  }
  grupo.add(criarTopoDoVulcao(matChao));

  // ---- lago
  const lago = criarLago({ qualidade });
  grupo.add(lago.grupo);

  // ---- plantas, pedras e relva
  const de = tipo => itens.filter(i => i.tipo === tipo);
  const matPlanta = materialDePlanta();
  grupo.add(plantarEmFaixas(geoSamambaiacu(), matPlanta, de('samambaiacu')));
  grupo.add(plantarEmFaixas(geoCicadea(), matPlanta, de('cicadea'), false));
  const araucarias = P.instanciar(P.araucaria(), de('araucaria').map(o => noChao(o, -0.3)));
  araucarias.traverse((m) => { m.castShadow = false; }); // ficam na serra, além do alcance da sombra
  grupo.add(araucarias);
  grupo.add(P.instanciar(P.rocha(0xa89c8e), de('pedra').map(o => noChao(o))));

  const relva = criarRelva(matPlanta, { escalaQuantidade: qualidade === 'leve' ? 0.5 : 1 });
  grupo.add(relva.malha);

  // ---- nuvens (1 chamada de desenho para as 9 nuvens)
  const nuvensBrutas = new THREE.Group();
  for (let i = 0; i < 9; i += 1) {
    const n = P.juntar(P.nuvem(i));
    n.traverse((m) => { m.castShadow = false; m.receiveShadow = false; });
    const a = i * 0.72;
    n.position.set(Math.sin(a) * 190, 74 + (i % 3) * 12, -Math.cos(a) * 190);
    n.scale.setScalar(1.3);
    nuvensBrutas.add(n);
  }
  const nuvensGrupo = P.juntar(nuvensBrutas);
  nuvensGrupo.traverse((m) => { m.castShadow = false; m.receiveShadow = false; });
  grupo.add(nuvensGrupo);

  // ---- vulcão: fumacinha em bolas num único InstancedMesh (farol do vale) e lava
  const matFumaca = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1,
    emissive: 0xffffff,
    emissiveIntensity: 0.15,
    transparent: true,
  });
  // as duas primeiras são pequenas e saem de dentro da cratera
  const bolasFumaca = [
    [-0.9, -4.6, 0.75],
    [-0.5, -2.6, 1.15],
    ...Array.from({ length: 5 }, (_, i) => [i * 1.4, i * 3.4, 1.6 + i * 0.75]),
  ].map(([baseX, baseY, raio]) => ({ baseX, baseY, raio }));
  const fumaca = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), matFumaca, bolasFumaca.length);
  fumaca.position.set(V.CRATERA.x, 27, V.CRATERA.z);
  const mFum = new THREE.Matrix4();
  const qFum = new THREE.Quaternion();
  const pFum = new THREE.Vector3();
  const eFum = new THREE.Vector3();
  const atualizarFumaca = (t, parado) => {
    bolasFumaca.forEach(({ baseX, baseY, raio }, i) => {
      const dx = parado ? 0 : Math.sin(t * 0.7 + i) * 0.25;
      const dy = parado ? 0 : Math.sin(t * 1.1 + i * 0.9) * 0.35;
      pFum.set(baseX + dx, baseY + dy, 0);
      eFum.setScalar(raio);
      mFum.compose(pFum, qFum, eFum);
      fumaca.setMatrixAt(i, mFum);
    });
    fumaca.instanceMatrix.needsUpdate = true;
  };
  const branco = new THREE.Color(0xffffff);
  bolasFumaca.forEach((_, i) => fumaca.setColorAt(i, branco));
  /** Missão 11: cada pedra que cai na cratera pinta um pouco mais a fumaça. Com as três, ela fica colorida para sempre. */
  let pintada = 0;
  const pintarFumaca = (pedras) => {
    if (pedras === pintada) return;
    pintada = pedras;
    bolasFumaca.forEach((_, i) => {
      const vez = i % 3 < pedras;
      fumaca.setColorAt(i, vez ? new THREE.Color(CORES_FUMACA[i % CORES_FUMACA.length]) : branco);
    });
    fumaca.instanceColor.needsUpdate = true;
  };
  atualizarFumaca(0, true);
  fumaca.computeBoundingSphere();
  grupo.add(fumaca);
  grupo.add(criarLava());

  // ---- ninho
  const ninho = P.juntar(P.ninho({ comOvo: false }));
  ninho.position.set(V.NINHO.x, 2.35, V.NINHO.z);
  grupo.add(ninho);

  function atualizar(t, { parado = false, camera = null } = {}) {
    // Com a câmera no meio da cratera, a fumaça some para não tapar o dino.
    const longe = camera
      ? Math.hypot(camera.position.x - V.CRATERA.x, camera.position.z - V.CRATERA.z) + Math.max(0, camera.position.y - 45)
      : Infinity;
    matFumaca.opacity = passoSuave(6, 12, longe);
    fumaca.visible = matFumaca.opacity > 0.02;
    const evLago = lago.atualizar(t, { parado });
    atualizarFumaca(t, parado);
    nuvensGrupo.rotation.y = parado ? 0 : t * 0.004;
    return evLago;
  }

  return {
    grupo,
    itens,
    lago,
    pintarFumaca,
    atualizar,
  };
}
