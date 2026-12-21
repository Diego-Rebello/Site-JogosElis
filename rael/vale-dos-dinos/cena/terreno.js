// terreno.js — monta o terreno em 4 setores, plantas, pedras, lago, nuvens, vulcão e ninho (Etapa 0B).
// Inspirado em Games/ilhas-dos-dragoes/cena/terreno.js e docs/planos/p21-referencia/cena.js.
import * as THREE from 'three';
import * as P from '../../../Games/ilhas-dos-dragoes/cena/pecas.js';
import { ruido } from '../../../Games/ilhas-dos-dragoes/mundo.js';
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

export function criarVale({ qualidade = 'normal', itens = V.espalhar() } = {}) {
  const grupo = new THREE.Group();

  // ---- chão: 4 setores de 160 m, cor por vértice com média de 5 pontos
  const matChao = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  const c = new THREE.Color();
  const um = new THREE.Color();

  for (const [sx, sz] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) {
    const N = 72;
    const T = V.MEIO_LADO;
    const passo = T / N;
    const pos = [];
    const cor = [];
    const tri = [];

    for (let i = 0; i <= N; i += 1) {
      for (let j = 0; j <= N; j += 1) {
        const x = sx * T + j * passo;
        const z = sz * T + i * passo;
        const y = V.alturaDoChao(x, z);
        pos.push(x, y, z);

        // média de 5 pontos: a divisa entre duas cores fica macia, sem quadradinhos
        c.setRGB(0, 0, 0);
        for (const [ox, oz] of OFFSETS_MEDIA) {
          const h = V.alturaDoChao(x + ox, z + oz);
          const hex = V.corDoChao(x + ox, h, z + oz, V.inclinacao(x + ox, z + oz), ruido((x + ox) / 15, (z + oz) / 15, 5));
          c.add(um.set(hex));
        }
        c.multiplyScalar(0.2 * (0.97 + 0.05 * ruido(x / 3, z / 3, 9)));
        cor.push(c.r, c.g, c.b);

        if (i && j) {
          const v = i * (N + 1) + j;
          const w = v - N - 1;
          tri.push(w - 1, v - 1, w, w, v - 1, v);
        }
      }
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
    g.setIndex(tri);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, matChao);
    m.receiveShadow = true;
    grupo.add(m);
  }

  // ---- lago
  const lago = criarLago();
  grupo.add(lago.grupo);

  // ---- plantas, pedras e relva
  const de = tipo => itens.filter(i => i.tipo === tipo);
  const matPlanta = materialDePlanta();
  grupo.add(plantar(geoSamambaiacu(), matPlanta, de('samambaiacu')));
  grupo.add(plantar(geoCicadea(), matPlanta, de('cicadea')));
  grupo.add(P.instanciar(P.araucaria(), de('araucaria').map(o => noChao(o, -0.3))));
  grupo.add(P.instanciar(P.rocha(0xa89c8e), de('pedra').map(o => noChao(o))));

  const relva = criarRelva(matPlanta, { escalaQuantidade: qualidade === 'leve' ? 0.5 : 1 });
  grupo.add(relva.malha);

  // ---- nuvens
  const nuvensGrupo = new THREE.Group();
  for (let i = 0; i < 9; i += 1) {
    const n = P.nuvem(i);
    const a = i * 0.72;
    n.position.set(Math.sin(a) * 190, 74 + (i % 3) * 12, -Math.cos(a) * 190);
    n.scale.setScalar(1.3);
    nuvensGrupo.add(n);
  }
  grupo.add(nuvensGrupo);

  // ---- vulcão: fumacinha em bolas (farol do vale) e lava
  const fumaca = new THREE.Group();
  const bolasFumaca = [];
  for (let i = 0; i < 5; i += 1) {
    const b = new THREE.Mesh(
      new THREE.SphereGeometry(1.6 + i * 0.75, 12, 9),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 1,
        emissive: 0xffffff,
        emissiveIntensity: 0.15,
      }),
    );
    const baseX = i * 1.4;
    const baseY = i * 3.4;
    b.position.set(baseX, baseY, 0);
    fumaca.add(b);
    bolasFumaca.push({ malha: b, baseX, baseY });
  }
  fumaca.position.set(0, 27, -72);
  grupo.add(fumaca);

  const lava = new THREE.Mesh(
    new THREE.CircleGeometry(5.4, 24).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xff7a2a }),
  );
  lava.position.set(0, V.alturaDoChao(0, -72) + 1.4, -72);
  grupo.add(lava);

  // ---- ninho
  const ninho = P.juntar(P.ninho({ comOvo: false }));
  ninho.position.set(V.NINHO.x, 2.35, V.NINHO.z);
  grupo.add(ninho);

  function atualizar(t, { parado = false } = {}) {
    lago.atualizar(t, { parado });
    if (parado) {
      bolasFumaca.forEach(({ malha, baseX, baseY }) => {
        malha.position.set(baseX, baseY, 0);
      });
      nuvensGrupo.rotation.y = 0;
      return;
    }
    bolasFumaca.forEach(({ malha, baseX, baseY }, i) => {
      malha.position.x = baseX + Math.sin(t * 0.7 + i) * 0.25;
      malha.position.y = baseY + Math.sin(t * 1.1 + i * 0.9) * 0.35;
    });
    nuvensGrupo.rotation.y = t * 0.004;
  }

  return {
    grupo,
    itens,
    lago,
    atualizar,
  };
}
