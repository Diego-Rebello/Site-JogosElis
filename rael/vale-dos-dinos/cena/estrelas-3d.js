// estrelas-3d.js — todas as estrelas do vale num único InstancedMesh (Etapa 1A).
import * as THREE from 'three';
import * as P from '../../../Games/ilhas-dos-dragoes/cena/pecas.js';
import { CAPITULOS_PRONTOS, estrelasDisponiveis } from '../dados.js';
import * as V from '../vale.js';

const ESCALA_ESTRELA = 0.52;
const ALTURA_POUSADA = 1.3;
const FOLGA_DA_VISTA = 8; // m além da borda da tela: cobre a sombra e o giro da câmera entre dois quadros

export function criarEstrelas3d() {
  const modelo = P.estrelaDoCeu();
  const filho = modelo.children[0];
  const geo = filho.geometry;
  const mat = filho.material;

  const malha = new THREE.InstancedMesh(geo, mat, V.ESTRELAS.length);
  malha.castShadow = true;
  malha.receiveShadow = false;
  malha.frustumCulled = false;
  malha.count = 0;

  const matriz = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const esc = new THREE.Vector3();
  const visao = new THREE.Frustum();
  const mVisao = new THREE.Matrix4();
  const bola = new THREE.Sphere(new THREE.Vector3(), FOLGA_DA_VISTA);

  const porId = new Map(V.ESTRELAS.map(e => [e.id, e]));

  function atualizar(estadoEstrelas, {
    t = 0,
    parado = false,
    dinoPos = null,
    camera = null,
    capitulos = CAPITULOS_PRONTOS,
    filtro = null,
  } = {}) {
    const lista = filtro ? V.ESTRELAS.filter(filtro) : estrelasDisponiveis(capitulos);
    let idx = 0;
    // São 474 triângulos por estrela, mais a sombra: as que estão fora da tela não entram no desenho.
    const recortar = Boolean(camera) && !parado && !filtro;
    if (recortar) {
      camera.updateMatrixWorld();
      visao.setFromProjectionMatrix(mVisao.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    }

    for (let i = 0; i < lista.length; i += 1) {
      const e = lista[i];
      if (estadoEstrelas?.pegas?.has(e.id)) continue;

      const caindo = estadoEstrelas?.caindo?.find(c => c.id === e.id);
      const caida = estadoEstrelas?.caidas?.has(e.id);
      const quebrada = estadoEstrelas?.quebradas?.has(e.id);
      if (e.como === 'cabecada' && !filtro && !quebrada && !caindo) continue;
      let y;
      if (caindo) {
        y = caindo.y;
      } else if (caida || quebrada) {
        y = Math.max(V.NIVEL_DA_AGUA, V.alturaDoChao(e.x, e.z)) + ALTURA_POUSADA;
      } else {
        y = V.alturaDaEstrela(e);
      }
      if (!parado && !caindo) {
        y += Math.sin(t * 2.4 + i * 0.7) * 0.16;
      }

      pos.set(e.x, y, e.z);
      if (recortar && !visao.intersectsSphere(bola.set(pos, FOLGA_DA_VISTA))) continue;
      if (parado && camera) {
        const ang = Math.atan2(camera.position.x - e.x, camera.position.z - e.z) + 0.35;
        euler.set(0, ang, 0);
      } else {
        euler.set(0, t * 1.45 + i * 0.5, 0);
      }
      quat.setFromEuler(euler);
      esc.setScalar(ESCALA_ESTRELA);
      matriz.compose(pos, quat, esc);
      malha.setMatrixAt(idx, matriz);
      idx += 1;
    }

    // Estrelas em voo de ímã até o dino.
    if (estadoEstrelas?.voando?.length && dinoPos) {
      for (let i = 0; i < estadoEstrelas.voando.length; i += 1) {
        const v = estadoEstrelas.voando[i];
        if (!porId.has(v.id)) continue;
        const u = Math.min(1, v.idade / v.duracao);
        const suave = 1 - (1 - u) * (1 - u);
        const alvoY = Math.max(V.NIVEL_DA_AGUA + 1.4, dinoPos.y + (dinoPos.especie === 'braq' ? 4.8 : 1.5));
        pos.set(
          v.deX + (dinoPos.x - v.deX) * suave,
          v.deY + (alvoY - v.deY) * suave + Math.sin(u * Math.PI) * 1.1,
          v.deZ + (dinoPos.z - v.deZ) * suave,
        );
        euler.set(0, t * 8 + i, 0);
        quat.setFromEuler(euler);
        esc.setScalar(ESCALA_ESTRELA * (1 - u * 0.65));
        matriz.compose(pos, quat, esc);
        malha.setMatrixAt(idx, matriz);
        idx += 1;
      }
    }

    malha.count = idx;
    malha.visible = idx > 0;
    if (idx > 0) malha.instanceMatrix.needsUpdate = true;
  }

  return { malha, atualizar };
}
