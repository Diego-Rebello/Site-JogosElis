// efeitos.js — poeirinha ao correr e respingo de água do Vale dos Dinos (Etapa 0D).
// Inspirado em Games/ilhas-dos-dragoes/cena/efeitos.js: um único InstancedMesh leve.
import * as THREE from 'three';

const MAX_PARTICULAS = 64;
const COR_POEIRA = new THREE.Color(0xe6d3a7);
const COR_AGUA = new THREE.Color(0xbef0ff);
const COR_BRILHO = new THREE.Color(0xffdf5a);
const COR_PEDRA = new THREE.Color(0x8d8074);

export function criarEfeitos() {
  const geo = new THREE.SphereGeometry(0.18, 7, 5);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1,
    transparent: true,
    opacity: 0.72,
  });
  const malha = new THREE.InstancedMesh(geo, mat, MAX_PARTICULAS);
  malha.castShadow = false;
  malha.receiveShadow = false;
  malha.frustumCulled = false;
  malha.count = 0;
  malha.visible = false;

  const particulas = [];
  const matriz = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const rot = new THREE.Quaternion();
  const esc = new THREE.Vector3();

  function nascer(x, y, z, vx, vy, vz, vida, escala, cor) {
    if (particulas.length >= MAX_PARTICULAS) particulas.shift();
    particulas.push({ x, y, z, vx, vy, vz, idade: 0, vida, escala, cor });
  }

  function poeira(x, y, z, { quantidade = 2 } = {}) {
    for (let i = 0; i < quantidade; i += 1) {
      const a = Math.random() * Math.PI * 2;
      nascer(
        x + Math.cos(a) * 0.22,
        y + 0.08,
        z + Math.sin(a) * 0.22,
        Math.cos(a) * 0.45,
        0.55 + Math.random() * 0.45,
        Math.sin(a) * 0.45,
        0.45,
        0.75 + Math.random() * 0.55,
        COR_POEIRA,
      );
    }
  }

  function respingo(x, y, z, { quantidade = 8 } = {}) {
    for (let i = 0; i < quantidade; i += 1) {
      const a = (i / quantidade) * Math.PI * 2 + Math.random() * 0.4;
      const vel = 1.1 + Math.random() * 1.4;
      nascer(
        x + Math.cos(a) * 0.2,
        y,
        z + Math.sin(a) * 0.2,
        Math.cos(a) * vel,
        2.6 + Math.random() * 1.4,
        Math.sin(a) * vel,
        0.55,
        0.65 + Math.random() * 0.5,
        COR_AGUA,
      );
    }
  }

  function brilho(x, y, z, { quantidade = 10 } = {}) {
    for (let i = 0; i < quantidade; i += 1) {
      const a = (i / quantidade) * Math.PI * 2 + Math.random() * 0.35;
      const vel = 0.8 + Math.random() * 1.8;
      nascer(
        x + Math.cos(a) * 0.15,
        y,
        z + Math.sin(a) * 0.15,
        Math.cos(a) * vel,
        1.2 + Math.random() * 1.8,
        Math.sin(a) * vel,
        0.55,
        0.55 + Math.random() * 0.55,
        COR_BRILHO,
      );
    }
  }

  /** Voam alto e para os lados: a pedra quebra na frente do dino, que tapa o meio da tela. */
  function pedrinhas(x, y, z, { quantidade = 20 } = {}) {
    for (let i = 0; i < quantidade; i += 1) {
      const a = (i / quantidade) * Math.PI * 2 + Math.random() * 0.4;
      const vel = 2.2 + Math.random() * 3;
      nascer(
        x + Math.cos(a) * 0.35,
        y + Math.random() * 0.4,
        z + Math.sin(a) * 0.35,
        Math.cos(a) * vel,
        4.8 + Math.random() * 3.2,
        Math.sin(a) * vel,
        1.1,
        1 + Math.random() * 0.9,
        COR_PEDRA,
      );
    }
  }

  function atualizar(dt, { parado = false } = {}) {
    if (parado) return;
    let i = 0;
    while (i < particulas.length) {
      const p = particulas[i];
      p.idade += dt;
      if (p.idade >= p.vida) {
        particulas.splice(i, 1);
        continue;
      }
      if (p.cor === COR_AGUA) p.vy -= 7.8 * dt;
      if (p.cor === COR_PEDRA) p.vy -= 9.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      const t = p.idade / p.vida;
      const tamanho = Math.max(0.01, p.escala * (1 - t * t));
      pos.set(p.x, p.y, p.z);
      esc.setScalar(tamanho);
      matriz.compose(pos, rot, esc);
      malha.setMatrixAt(i, matriz);
      malha.setColorAt(i, p.cor);
      i += 1;
    }

    malha.count = particulas.length;
    malha.visible = particulas.length > 0;
    if (particulas.length > 0) {
      malha.instanceMatrix.needsUpdate = true;
      if (malha.instanceColor) malha.instanceColor.needsUpdate = true;
    }
  }

  return { malha, poeira, respingo, brilho, pedrinhas, atualizar };
}
