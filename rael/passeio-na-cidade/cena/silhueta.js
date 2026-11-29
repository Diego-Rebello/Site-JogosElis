/**
 * silhueta.js — silhueta azul-claro do veículo quando fica atrás dos telhados
 * (seção 2.6, decisão D10).
 */
import * as THREE from 'three';

export const ORDEM_DESENHO = Object.freeze({
  cidade: 0,
  silhueta: 1,
  veiculo: 2,
});

const LIMITE_MALHAS_SILHUETA = 6;
let materialSilhueta = null;

function obterMaterialSilhueta() {
  if (!materialSilhueta) {
    materialSilhueta = new THREE.MeshBasicMaterial({
      color: 0x9cc8ff,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthFunc: THREE.GreaterDepth,
      transparent: false,
    });
  }
  return materialSilhueta;
}

function volumeDaMalha(malha) {
  const geom = malha.geometry;
  if (!geom) return 0;
  if (!geom.boundingBox) geom.computeBoundingBox();
  const box = geom.boundingBox;
  if (!box) return 0;
  const dx = Math.max(0, box.max.x - box.min.x) * (malha.scale?.x || 1);
  const dy = Math.max(0, box.max.y - box.min.y) * (malha.scale?.y || 1);
  const dz = Math.max(0, box.max.z - box.min.z) * (malha.scale?.z || 1);
  return dx * dy * dz;
}

/**
 * Adiciona a silhueta compartilhando as geometrias de `veiculo.userData.corpo`
 * (no máximo 6 malhas) com `renderOrder` cidade=0, silhueta=1, veículo=2.
 */
export function aplicarSilhueta(veiculo) {
  if (!veiculo) return [];

  // Todas as malhas opacas do veículo (corpo + rodas) são desenhadas depois da silhueta.
  veiculo.traverse(obj => {
    if (!obj.isMesh || obj.userData.silhueta) return;
    if (obj.material?.transparent) return;
    obj.renderOrder = ORDEM_DESENHO.veiculo;
  });

  const corpo = veiculo.userData?.corpo;
  if (!corpo) return [];

  const malhas = [];
  corpo.traverse(obj => {
    if (obj.isMesh && !obj.userData.silhueta && obj.geometry) {
      malhas.push(obj);
    }
  });

  const selecionadas = malhas.length > LIMITE_MALHAS_SILHUETA
    ? [...malhas].sort((a, b) => volumeDaMalha(b) - volumeDaMalha(a)).slice(0, LIMITE_MALHAS_SILHUETA)
    : malhas;

  const mat = obterMaterialSilhueta();
  const copias = [];
  for (const original of selecionadas) {
    const copia = new THREE.Mesh(original.geometry, mat);
    copia.name = original.name ? `${original.name}-silhueta` : 'silhueta';
    copia.position.copy(original.position);
    copia.quaternion.copy(original.quaternion);
    copia.scale.copy(original.scale);
    copia.renderOrder = ORDEM_DESENHO.silhueta;
    copia.castShadow = false;
    copia.receiveShadow = false;
    copia.userData.silhueta = true;
    original.parent?.add(copia);
    copias.push(copia);
  }

  veiculo.userData.silhueta = copias;
  return copias;
}

/** Liga ou desliga a silhueta do veículo (ex.: ao entrar dentro da garagem). */
export function definirVisibilidadeSilhueta(veiculo, visivel) {
  const lista = veiculo?.userData?.silhueta;
  if (!Array.isArray(lista)) return;
  for (const malha of lista) {
    malha.visible = visivel;
  }
}
