// fase2-3d.js — peças 3D instanciadas da Fase 2 (pedras rachadas, esconderijos e pegadas da M6).
import * as THREE from 'three';
import * as P from '../../../Games/ilhas-dos-dragoes/cena/pecas.js';
import * as V from '../vale.js';

const MAX_PEDRAS_RACHADAS = 9; // 6 estrelas cabecada + 3 pedras da M4

function geoPedraRachada() {
  const g = new THREE.Group();
  const matPedra1 = P.mat(0x887c70, { flatShading: true, roughness: 0.92 });
  const matPedra2 = P.mat(0x766a5f, { flatShading: true, roughness: 0.95 });
  // Miolo claro e quentinho aparecendo entre as fendas da pedra rachada — legível de longe sem abas soltas.
  const matMiolo = P.mat(0xffe07d, {
    emissive: 0xffc83d,
    emissiveIntensity: 0.55,
    roughness: 0.35,
    flatShading: true,
  });

  const geoDodeca = new THREE.DodecahedronGeometry(1, 0);
  const miolo = new THREE.Mesh(geoDodeca, matMiolo);
  miolo.position.set(0, 0.72, 0);
  miolo.scale.set(1.52, 1.08, 1.24);
  miolo.rotation.set(0.3, 0.5, 0.1);
  g.add(miolo);

  const blocoEsq = new THREE.Mesh(geoDodeca, matPedra1);
  blocoEsq.position.set(-0.34, 0.72, -0.14);
  blocoEsq.scale.set(1.28, 1.12, 1.22);
  blocoEsq.rotation.set(0.3, 0.5, 0.22);
  g.add(blocoEsq);

  const blocoDir = new THREE.Mesh(geoDodeca, matPedra2);
  blocoDir.position.set(0.42, 0.68, 0.18);
  blocoDir.scale.set(1.24, 1.08, 1.18);
  blocoDir.rotation.set(0.28, 0.42, -0.18);
  g.add(blocoDir);

  const pedrinha = new THREE.Mesh(geoDodeca, matPedra1);
  pedrinha.position.set(1.3, 0.35, 0.62);
  pedrinha.scale.set(0.75, 0.58, 0.68);
  pedrinha.rotation.set(0.8, 0.2, 0.4);
  g.add(pedrinha);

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

  // ---- Pedras grandes fixas dos esconderijos (Missão 5) — 1 chamada de desenho
  const matEsconderijo = V.PEDRAS_ESCONDERIJO.map((p) => {
    const m = new THREE.Matrix4();
    pos.set(p.x, V.alturaDoChao(p.x, p.z) - 0.08, p.z);
    euler.set(0, p.giro, 0);
    quat.setFromEuler(euler);
    esc.setScalar(p.escala);
    return m.compose(pos, quat, esc).clone();
  });
  grupo.add(P.instanciar(P.rocha(0x9a8f82), matEsconderijo));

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
