// marcas.js — pegadas douradas (InstancedMesh) e facho de luz da ajuda (Etapa 1C).
// Baseado em docs/planos/p21-referencia/cena.js.
import * as THREE from 'three';
import * as V from '../vale.js';

const MAX_PEGADAS = 24;
const DURACAO_PADRAO = 12;

export function criarMarcas() {
  const grupo = new THREE.Group();

  // Pegadas douradas: mesma silhueta da referência, mas instanciada (1 chamada de desenho).
  const f = new THREE.Shape();
  f.moveTo(0, -0.34);
  f.quadraticCurveTo(0.24, -0.3, 0.2, 0);
  f.lineTo(0.42, 0.34);
  f.lineTo(0.16, 0.2);
  f.lineTo(0, 0.56);
  f.lineTo(-0.16, 0.2);
  f.lineTo(-0.42, 0.34);
  f.lineTo(-0.2, 0);
  f.quadraticCurveTo(-0.24, -0.3, 0, -0.34);
  const geoPegada = new THREE.ShapeGeometry(f, 8).rotateX(-Math.PI / 2);
  const matPegada = new THREE.MeshBasicMaterial({
    color: 0xffd84a,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
  });
  const pegadasMalha = new THREE.InstancedMesh(geoPegada, matPegada, MAX_PEGADAS);
  pegadasMalha.frustumCulled = false;
  pegadasMalha.count = 0;
  pegadasMalha.visible = false;
  grupo.add(pegadasMalha);

  // Facho de luz vertical no alvo (nível 2 e 3 da ajuda).
  const matFacho = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: 'varying float h; void main(){ h = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying float h; void main(){ gl_FragColor = vec4(1.0,0.86,0.35,(1.0-h)*0.26); }',
  });
  const fachoMalha = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.5, 30, 20, 1, true), matFacho);
  fachoMalha.visible = false;
  grupo.add(fachoMalha);

  const matriz = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const esc = new THREE.Vector3(1.75, 1.75, 1.75);

  let tempoRestante = 0;
  let alvoAtual = null;

  function limpar() {
    tempoRestante = 0;
    alvoAtual = null;
    pegadasMalha.count = 0;
    pegadasMalha.visible = false;
    fachoMalha.visible = false;
  }

  function mostrar({ pegadas = [], fachoEm = null, duracao = DURACAO_PADRAO } = {}) {
    tempoRestante = duracao;
    alvoAtual = fachoEm ?? (pegadas.length ? pegadas[pegadas.length - 1] : null);

    const n = Math.min(MAX_PEGADAS, pegadas.length);
    for (let i = 0; i < n; i += 1) {
      const p = pegadas[i];
      pos.set(p.x, p.y ?? Math.max(V.NIVEL_DA_AGUA, V.alturaDoChao(p.x, p.z)) + 0.14, p.z);
      euler.set(0, p.angulo ?? 0, 0);
      quat.setFromEuler(euler);
      matriz.compose(pos, quat, esc);
      pegadasMalha.setMatrixAt(i, matriz);
    }
    pegadasMalha.count = n;
    pegadasMalha.visible = n > 0;
    if (n > 0) pegadasMalha.instanceMatrix.needsUpdate = true;

    if (fachoEm) {
      fachoMalha.position.set(fachoEm.x, Math.max(V.NIVEL_DA_AGUA, V.alturaDoChao(fachoEm.x, fachoEm.z)) + 15, fachoEm.z);
      fachoMalha.visible = true;
    } else {
      fachoMalha.visible = false;
    }
  }

  function atualizar(dt, dinoPos = null) {
    if (tempoRestante <= 0) return;
    tempoRestante -= dt;
    if (dinoPos && alvoAtual && Math.hypot(dinoPos.x - alvoAtual.x, dinoPos.z - alvoAtual.z) < 3.5) {
      limpar();
      return;
    }
    if (tempoRestante <= 0) {
      limpar();
    }
  }

  return { grupo, mostrar, limpar, atualizar };
}
