// lago.js — o lago liso do Vale dos Dinos (Etapa 0B).
// Inspirado em Games/ilhas-dos-dragoes/cena/agua.js e docs/planos/p21-referencia/cena.js.
import * as THREE from 'three';
import { NIVEL_DA_AGUA, REGIAO_POR_ID } from '../vale.js';

export function criarLago() {
  const lago = REGIAO_POR_ID.lago;
  const agua = new THREE.Mesh(
    new THREE.CircleGeometry(34, 48).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: 0x46b9d6,
      roughness: 0.12,
      transparent: true,
      opacity: 0.82,
    }),
  );
  agua.position.set(lago.x + 2, NIVEL_DA_AGUA, lago.z);

  return {
    grupo: agua,
    atualizar() {},
  };
}
