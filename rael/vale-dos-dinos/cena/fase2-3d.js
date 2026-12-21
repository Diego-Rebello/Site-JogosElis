// fase2-3d.js — peças 3D instanciadas da Fase 2 (pedras rachadas, esconderijos e pegadas da M6).
import * as THREE from 'three';
import * as P from '../../../Games/ilhas-dos-dragoes/cena/pecas.js';
import * as V from '../vale.js';

const MAX_PEDRAS_RACHADAS = 9; // 6 estrelas cabecada + 3 pedras da M4

function geoPedraRachada() {
  const g = new THREE.Group();
  const base = P.rocha(0x8b7e72);
  base.scale.setScalar(1.15);
  g.add(base);

  // Faixas de rachadura claras, bem visíveis de longe para a criança reconhecer o que quebra.
  const matRisco = P.mat(0xfff2b8, {
    emissive: 0xffdc6b,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });
  const faixas = [
    { pos: [0, 1.48, 0.05], tam: [1.55, 0.14, 0.18], rot: [0.1, 0.45, -0.08] },
    { pos: [0.18, 1.42, -0.18], tam: [0.16, 0.14, 1.35], rot: [0.08, 0.32, 0.12] },
    { pos: [-0.62, 0.92, 0.88], tam: [0.16, 0.95, 0.18], rot: [-0.28, 0.4, 0.32] },
    { pos: [0.68, 0.88, 0.82], tam: [0.15, 0.9, 0.18], rot: [-0.26, -0.35, -0.28] },
    { pos: [0.05, 0.85, -1.08], tam: [0.16, 1.0, 0.18], rot: [0.22, 0.1, 0.25] },
  ];
  for (const f of faixas) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...f.tam), matRisco);
    m.position.set(...f.pos);
    m.rotation.set(...f.rot);
    g.add(m);
  }
  const juntado = P.juntarComCores(g);
  const filho = juntado.children[0];
  return { geo: filho.geometry, mat: filho.material };
}

export function criarFase2_3d() {
  const grupo = new THREE.Group();
  const { geo, mat } = geoPedraRachada();
  const pedrasRachadas = new THREE.InstancedMesh(geo, mat, MAX_PEDRAS_RACHADAS);
  pedrasRachadas.castShadow = true;
  pedrasRachadas.receiveShadow = true;
  pedrasRachadas.frustumCulled = false;
  pedrasRachadas.count = 0;
  pedrasRachadas.visible = false;
  grupo.add(pedrasRachadas);

  const matriz = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const esc = new THREE.Vector3(1, 1, 1);

  function atualizarPedrasRachadas(listaAtivas = []) {
    const n = Math.min(MAX_PEDRAS_RACHADAS, listaAtivas.length);
    for (let i = 0; i < n; i += 1) {
      const p = listaAtivas[i];
      pos.set(p.x, V.alturaDoChao(p.x, p.z) - 0.08, p.z);
      euler.set(0, p.giro ?? (i * 1.13), 0);
      quat.setFromEuler(euler);
      const s = p.escala ?? 1;
      esc.set(s, s, s);
      matriz.compose(pos, quat, esc);
      pedrasRachadas.setMatrixAt(i, matriz);
    }
    pedrasRachadas.count = n;
    pedrasRachadas.visible = n > 0;
    if (n > 0) pedrasRachadas.instanceMatrix.needsUpdate = true;
  }

  return {
    grupo,
    pedrasRachadas,
    atualizarPedrasRachadas,
  };
}
