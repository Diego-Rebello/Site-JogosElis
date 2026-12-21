// camera.js — câmera de trás do Vale dos Dinos (Etapa 0D).
// Inspirado em Games/ilhas-dos-dragoes/cena/camera.js e tabela 4.2 do PLANO-P21.
import * as THREE from 'three';

const GRAUS_PARA_RAD = Math.PI / 180;
const MAX_ORBITA = (120 * Math.PI) / 180;
const ALTURA_MINIMA_CHAO = 1.4;
const PARTE_MINIMA = 0.5; // mais perto do que metade da distância, a tela corta o dino
const FOV_PADRAO = 52;
const TRONCO_PERTO_DA_LENTE = 1.5;

export const CAMERA_DE_TRAS = Object.freeze({
  rex: Object.freeze({ dist: 8.6, alt: 4.3, mira: 1.9 }),
  tri: Object.freeze({ dist: 8.2, alt: 4.2, mira: 1.6 }),
  braq: Object.freeze({ dist: 13.5, alt: 7.4, mira: 3.6 }),
  ptero: Object.freeze({ dist: 8.4, alt: 3.6, mira: 1.4 }),
});

/**
 * Conta pura da posição e mira da câmera: nunca entra no chão (mínimo 1,4 m) e chega perto
 * só quando uma pedra tapa mesmo o dino. Pedra baixa (`alto`) fica abaixo da vista e não conta;
 * tronco é fino e só conta quando fica colado na lente.
 */
export function resolverPosicaoCamera({
  x,
  y,
  z,
  rumo = 0,
  especie = 'rex',
  anguloOrbita = 0,
  alturaDoChao,
  obstaculos = [],
}) {
  const c = CAMERA_DE_TRAS[especie] ?? CAMERA_DE_TRAS.rex;
  const rad = rumo * GRAUS_PARA_RAD + anguloOrbita;
  const fx = Math.sin(rad);
  const fz = -Math.cos(rad);
  let dist = c.dist;
  const yCheio = Math.max(y + c.alt, alturaDoChao(x - fx * c.dist, z - fz * c.dist) + ALTURA_MINIMA_CHAO);
  const yCorpo = y + c.mira * 0.9;

  for (let i = 0; i < obstaculos.length; i += 1) {
    const o = obstaculos[i];
    if (o.tipo === 'cratera') continue; // buraco não tapa ninguém
    // Vetor do dino para trás (direção da câmera) é (-fx, -fz).
    const dx = o.x - x;
    const dz = o.z - z;
    const t = -dx * fx - dz * fz;
    if (t <= 0.5 || t >= dist) continue;
    const perp = Math.abs(dx * fz - dz * fx);
    if (perp >= o.raio + 0.6) continue;
    if (o.tipo === 'samambaiacu' && t < c.dist - TRONCO_PERTO_DA_LENTE) continue;
    if (o.alto) {
      // altura da linha câmera → corpo em cima do meio da pedra, onde ela é mais alta
      const vista = yCorpo + (yCheio - yCorpo) * (t / c.dist);
      if (vista > alturaDoChao(o.x, o.z) + o.alto) continue;
    }
    dist = Math.min(dist, Math.max(c.dist * PARTE_MINIMA, t - o.raio - 0.6));
  }

  const cx = x - fx * dist;
  const cz = z - fz * dist;
  const cy = Math.max(y + c.alt, alturaDoChao(cx, cz) + ALTURA_MINIMA_CHAO);
  const mx = x + fx * 4.5;
  const my = y + c.mira;
  const mz = z + fz * 4.5;

  return {
    pos: [cx, cy, cz],
    alvo: [mx, my, mz],
    fov: FOV_PADRAO,
    dist,
  };
}

export function criarCamera(camera, canvas, { alturaDoChao, obstaculos = [] } = {}) {
  const posAtual = new THREE.Vector3();
  const alvoAtual = new THREE.Vector3();
  const posDesejada = new THREE.Vector3();
  const alvoDesejado = new THREE.Vector3();

  let listaObstaculos = obstaculos;
  let anguloOrbita = 0;
  let arrastando = false;
  let ultimoX = 0;

  if (canvas) {
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      arrastando = true;
      ultimoX = e.clientX;
    });
    window.addEventListener('pointermove', (e) => {
      if (!arrastando) return;
      const dx = e.clientX - ultimoX;
      ultimoX = e.clientX;
      anguloOrbita = Math.max(-MAX_ORBITA, Math.min(MAX_ORBITA, anguloOrbita - dx * 0.006));
    });
    const soltar = () => { arrastando = false; };
    window.addEventListener('pointerup', soltar);
    window.addEventListener('pointercancel', soltar);
  }

  function definirObstaculos(lista = []) {
    listaObstaculos = lista;
  }

  function posicionarImediato(estado) {
    const r = resolverPosicaoCamera({
      x: estado.x,
      y: estado.y,
      z: estado.z,
      rumo: estado.rumo,
      especie: estado.especie,
      anguloOrbita,
      alturaDoChao,
      obstaculos: listaObstaculos,
    });
    posAtual.set(...r.pos);
    alvoAtual.set(...r.alvo);
    camera.position.copy(posAtual);
    camera.fov = r.fov;
    camera.lookAt(alvoAtual);
    camera.updateProjectionMatrix();
  }

  function atualizar(estado, dt, { movimentoReduzido = false } = {}) {
    if (!arrastando && Math.abs(anguloOrbita) > 0.001) {
      anguloOrbita *= Math.exp(-3 * dt);
      if (Math.abs(anguloOrbita) < 0.002) anguloOrbita = 0;
    }

    const r = resolverPosicaoCamera({
      x: estado.x,
      y: estado.y,
      z: estado.z,
      rumo: estado.rumo,
      especie: estado.especie,
      anguloOrbita,
      alturaDoChao,
      obstaculos: listaObstaculos,
    });
    posDesejada.set(...r.pos);
    alvoDesejado.set(...r.alvo);

    const kPos = 1 - Math.exp(-(movimentoReduzido ? 14 : 6.5) * dt);
    const kAlvo = 1 - Math.exp(-(movimentoReduzido ? 16 : 9) * dt);
    posAtual.lerp(posDesejada, kPos);
    alvoAtual.lerp(alvoDesejado, kAlvo);

    if (!movimentoReduzido && estado.correndo) {
      posAtual.y += Math.sin(estado.passo * 2) * 0.04;
    }
    // Garantia pós-interpolação: nunca entra no chão mesmo subindo ou descendo morro rápido.
    posAtual.y = Math.max(posAtual.y, alturaDoChao(posAtual.x, posAtual.z) + ALTURA_MINIMA_CHAO);

    if (Math.abs(camera.fov - r.fov) > 0.05) {
      camera.fov = r.fov;
      camera.updateProjectionMatrix();
    }
    camera.position.copy(posAtual);
    camera.lookAt(alvoAtual);
  }

  return {
    definirObstaculos,
    posicionarImediato,
    atualizar,
  };
}
