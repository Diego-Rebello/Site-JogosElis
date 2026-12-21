// fase2-3d.js — peças 3D instanciadas da Fase 2 (pedras rachadas, esconderijos e pegadas da M6).
import * as THREE from 'three';
import * as P from '../../../Games/ilhas-dos-dragoes/cena/pecas.js';
import { amostrarPegadas, calcularRastrosSemCruzar } from '../caminho.js';
import * as V from '../vale.js';

const MAX_PEDRAS_RACHADAS = 9; // 6 estrelas cabecada + 3 pedras da M4
const MAX_PEGADAS_RASTRO = 22;

function criarGeoPegadaTipo(tipo) {
  const f = new THREE.Shape();
  if (tipo === 'garra') {
    f.moveTo(0, -0.34);
    f.quadraticCurveTo(0.22, -0.28, 0.16, 0);
    f.lineTo(0.42, 0.42);
    f.lineTo(0.14, 0.16);
    f.lineTo(0, 0.62);
    f.lineTo(-0.14, 0.16);
    f.lineTo(-0.42, 0.42);
    f.lineTo(-0.16, 0);
    f.quadraticCurveTo(-0.22, -0.28, 0, -0.34);
  } else if (tipo === 'gorda') {
    f.moveTo(0, -0.4);
    f.quadraticCurveTo(0.32, -0.35, 0.3, -0.02);
    f.quadraticCurveTo(0.46, 0.24, 0.32, 0.38);
    f.quadraticCurveTo(0.18, 0.32, 0.14, 0.18);
    f.quadraticCurveTo(0.12, 0.52, 0, 0.54);
    f.quadraticCurveTo(-0.12, 0.52, -0.14, 0.18);
    f.quadraticCurveTo(-0.18, 0.32, -0.32, 0.38);
    f.quadraticCurveTo(-0.46, 0.24, -0.3, -0.02);
    f.quadraticCurveTo(-0.32, -0.35, 0, -0.4);
  } else {
    // 'redonda'
    f.absarc(0, 0, 0.38, 0, Math.PI * 2, false);
  }
  return new THREE.ShapeGeometry(f, 8).rotateX(-Math.PI / 2);
}

const COR_PEGADA_M6 = Object.freeze({
  garra: 0x6b4a2a,
  gorda: 0x99582d,
  redonda: 0x524c44,
});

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

  // ---- 3 rastros distintos da Missão 6 (1 InstancedMesh por tipo = 3 chamadas)
  const malhasRastro = {};
  for (const tipo of ['garra', 'gorda', 'redonda']) {
    const geoP = criarGeoPegadaTipo(tipo);
    const matP = new THREE.MeshBasicMaterial({
      color: COR_PEGADA_M6[tipo],
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
    const inst = new THREE.InstancedMesh(geoP, matP, MAX_PEGADAS_RASTRO);
    inst.frustumCulled = false;
    inst.count = 0;
    inst.visible = false;
    grupo.add(inst);
    malhasRastro[tipo] = inst;
  }

  /** Desenha as pegadas da rodada `cfg`. Quem decide a hora é a tela: nunca na frente do amigo recém-achado. */
  function atualizarRastrosM6(grade, cfg) {
    const inicio = V.PONTO_POR_ID['m6-amigo'];
    const fins = cfg.rastros.map(r => V.PONTO_POR_ID[r.fimId]);
    const caminhos = calcularRastrosSemCruzar(grade, inicio, fins, { margem: 3.0, raioInicio: 5.0 });

    cfg.rastros.forEach((r, idxRastro) => {
      const inst = malhasRastro[r.tipo];
      if (!inst) return;
      const pegadas = amostrarPegadas(caminhos[idxRastro], { espaco: 2.3, maximo: MAX_PEGADAS_RASTRO });
      const n = Math.min(MAX_PEGADAS_RASTRO, pegadas.length);
      for (let i = 0; i < n; i += 1) {
        const pg = pegadas[i];
        pos.set(pg.x, V.alturaDoChao(pg.x, pg.z) + 0.12, pg.z);
        euler.set(0, pg.angulo ?? 0, 0);
        quat.setFromEuler(euler);
        esc.setScalar(r.tipo === 'redonda' ? 1.45 : 1.35);
        matriz.compose(pos, quat, esc);
        inst.setMatrixAt(i, matriz);
      }
      inst.count = n;
      inst.visible = n > 0;
      if (n > 0) inst.instanceMatrix.needsUpdate = true;
    });
  }

  function atualizarPedrasRachadas(listaAtivas = []) {
    const n = Math.min(MAX_PEDRAS_RACHADAS, listaAtivas.length);
    for (let i = 0; i < n; i += 1) {
      const p = listaAtivas[i];
      pos.set(p.x, V.alturaDoChao(p.x, p.z) - 0.08, p.z);
      euler.set(0, p.x * 1.7 + p.z, 0); // do lugar, não da ordem: as outras não giram quando uma quebra
      quat.setFromEuler(euler);
      esc.setScalar(1);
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
    atualizarRastrosM6,
  };
}
