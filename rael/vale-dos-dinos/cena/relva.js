// relva.js — tufos fixos de grama do Vale dos Dinos (Etapa 0B).
// Inspirado em Games/ilhas-dos-dragoes/cena/relva.js e docs/planos/p21-referencia/cena.js.
import * as THREE from 'three';
import { criarSorteio } from '../../../Games/ilhas-dos-dragoes/mundo.js';
import * as V from '../vale.js';
import { geoTufo } from './plantas.js';

const TOTAL_TUFOS = 5200;

export function criarRelva(matPlanta, { escalaQuantidade = 1 } = {}) {
  const alvo = Math.max(1, Math.round(TOTAL_TUFOS * escalaQuantidade));
  const sorteio = criarSorteio(7919);
  const tufos = [];

  while (tufos.length < alvo) {
    const x = (sorteio() - 0.5) * 210;
    const z = (sorteio() - 0.5) * 210;
    const y = V.alturaDoChao(x, z);
    const giro = sorteio() * 6.28;
    const escala = 0.8 + sorteio() * 0.8;
    const r = V.regiaoDe(x, z);
    if (
      Math.hypot(x, z) > V.RAIO_DO_VALE
      || y < 1.1
      || V.trilhaPerto(x, z) < 2.4
      || (r.regiao.id === 'ossos' && r.d < 1.1)
      || Math.hypot(x, z + 72) < 33
    ) continue;
    tufos.push({ x, z, giro, escala });
  }

  // 4 quadrantes compartilhando a mesma geometria: os tufos atrás da câmera não são desenhados.
  const geo = geoTufo();
  const grupo = new THREE.Group();
  const matriz = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const rot = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const esc = new THREE.Vector3();

  for (const [qx, qz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const lista = tufos.filter(o => (qx < 0 ? o.x < 0 : o.x >= 0) && (qz < 0 ? o.z < 0 : o.z >= 0));
    if (!lista.length) continue;
    const m = new THREE.InstancedMesh(geo, matPlanta, lista.length);
    lista.forEach((o, i) => {
      pos.set(o.x, V.alturaDoChao(o.x, o.z) - 0.06, o.z);
      euler.set(0, o.giro, 0);
      rot.setFromEuler(euler);
      esc.setScalar(o.escala);
      matriz.compose(pos, rot, esc);
      m.setMatrixAt(i, matriz);
    });
    m.castShadow = false;
    m.receiveShadow = true;
    m.computeBoundingSphere();
    grupo.add(m);
  }

  return { malha: grupo };
}
