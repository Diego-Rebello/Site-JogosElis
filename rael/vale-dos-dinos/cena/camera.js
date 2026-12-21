// camera.js — câmera de trás do Vale dos Dinos (Etapa 0D).
// Inspirado em Games/ilhas-dos-dragoes/cena/camera.js e tabela 4.2 do PLANO-P21.
import * as THREE from 'three';
import { NIVEL_DA_AGUA } from '../vale.js';

const GRAUS_PARA_RAD = Math.PI / 180;
const MAX_ORBITA = (120 * Math.PI) / 180;
const ALTURA_MINIMA_CHAO = 1.4;
const PARTE_MINIMA = 0.5; // mais perto do que metade da distância, a tela corta o dino
const FOV_PADRAO = 52;
const ABRE_NA_FESTA = 0.28; // quanto a câmera se afasta
const OLHA_O_CEU = 3.6;     // m: a mira sobe
const DESCE_NA_FESTA = 0.18; // e a câmera desce um pouco
const FOV_DA_FESTA = 60;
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
  voando = false,
  alturaDoChao,
  obstaculos = [],
}) {
  const c = CAMERA_DE_TRAS[especie] ?? CAMERA_DE_TRAS.rex;
  const rad = rumo * GRAUS_PARA_RAD + anguloOrbita;
  const fx = Math.sin(rad);
  const fz = -Math.cos(rad);
  let dist = c.dist;
  const cxCheio = x - fx * c.dist;
  const czCheio = z - fz * c.dist;
  const yCheio = Math.max(y + c.alt, Math.max(NIVEL_DA_AGUA, alturaDoChao(cxCheio, czCheio)) + ALTURA_MINIMA_CHAO);
  const yCorpo = y + c.mira * 0.9;

  for (let i = 0; i < obstaculos.length; i += 1) {
    const o = obstaculos[i];
    if (o.tipo === 'cratera') continue; // buraco não tapa ninguém
    if (voando && y > alturaDoChao(o.x, o.z) + (o.alto ?? 5)) continue; // já passou por cima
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
  const pisoCam = Math.max(NIVEL_DA_AGUA, alturaDoChao(cx, cz));
  const cy = Math.max(y + c.alt, pisoCam + ALTURA_MINIMA_CHAO);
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

const VIAGEM = Object.freeze({ dist: 13, alt: 6.5, copa: 3.2, lados: 16 });

/**
 * De onde olhar para `alvo` no “olha ali”: o lado sem árvore nem pedra na frente, de preferência o mais perto
 * de onde o dino está, para ele reconhecer o caminho. Conta pura, sem three.
 */
export function escolherLadoDaViagem(alvo, de, obstaculos = [], dist = VIAGEM.dist) {
  const base = Math.atan2(de.x - alvo.x, de.z - alvo.z);
  let melhor = null;
  for (let i = 0; i < VIAGEM.lados; i += 1) {
    // 0, +1, −1, +2, −2…: abre para os dois lados a partir da direção do dino
    const passo = Math.ceil(i / 2) * (i % 2 ? 1 : -1);
    const ang = base + (passo / VIAGEM.lados) * Math.PI * 2;
    const [ux, uz] = [Math.sin(ang), Math.cos(ang)];
    let tapa = 0;
    for (const o of obstaculos) {
      if (o.tipo === 'cratera' || o.tipo === 'ninho') continue;
      const dx = o.x - alvo.x;
      const dz = o.z - alvo.z;
      const t = dx * ux + dz * uz;
      if (t <= 0.5 || t > dist + 3) continue; // árvore no próprio alvo (fruta) não conta
      const folga = o.tipo === 'samambaiacu' ? VIAGEM.copa : o.raio + 0.8;
      tapa += Math.max(0, 1 - Math.abs(dx * uz - dz * ux) / folga);
    }
    const nota = tapa * 10 + Math.abs(passo) * 0.1;
    if (!melhor || nota < melhor.nota - 1e-9) melhor = { nota, tapa, x: alvo.x + ux * dist, z: alvo.z + uz * dist };
  }
  return melhor;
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
  let viagem = null; // { pos, mira, tempo, movimentoReduzido }
  const miraDaViagem = new THREE.Vector3();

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

  /** `dist`, `alt` e `fica` (s) mudam o enquadramento: a erupção precisa de mais espaço do que uma estrela. */
  function iniciarViagem(ponto, { de = null, movimentoReduzido = false, dist = VIAGEM.dist, alt = VIAGEM.alt, fica = 1 } = {}) {
    if (!ponto || viagem) return; // já está indo: outro aperto não faz a câmera pular de volta
    const py = ponto.y ?? Math.max(NIVEL_DA_AGUA, alturaDoChao(ponto.x, ponto.z));
    const { x: camX, z: camZ } = escolherLadoDaViagem(ponto, de ?? posAtual, listaObstaculos, dist);
    const camY = Math.max(py + alt, Math.max(NIVEL_DA_AGUA, alturaDoChao(camX, camZ)) + ALTURA_MINIMA_CHAO + 2);
    viagem = {
      pos: new THREE.Vector3(camX, camY, camZ),
      mira: new THREE.Vector3(ponto.x, py + 1.4, ponto.z),
      tempo: 0,
      fica,
      movimentoReduzido,
    };
  }

  /** Interrompe a viagem e volta deslizando de onde a câmera estiver. */
  function cancelarViagem() {
    if (!viagem) return;
    if (!viagem.movimentoReduzido && viagem.tempo > 0) {
      posAtual.copy(camera.position);
      alvoAtual.copy(miraDaViagem);
    }
    viagem = null;
  }

  /** Para onde a câmera está indo, ou `null` se ela está atrás do dino. */
  function emViagem() {
    return viagem ? { x: viagem.mira.x, z: viagem.mira.z } : null;
  }

  function olharNaViagem(mira) {
    miraDaViagem.copy(mira);
    // Entre um lugar e outro pode haver morro ou o vulcão: a câmera passa por cima.
    camera.position.y = Math.max(camera.position.y, Math.max(NIVEL_DA_AGUA, alturaDoChao(camera.position.x, camera.position.z)) + ALTURA_MINIMA_CHAO);
    camera.lookAt(miraDaViagem);
  }

  function posicionarImediato(estado) {
    const r = resolverPosicaoCamera({
      x: estado.x,
      y: estado.y,
      z: estado.z,
      rumo: estado.rumo,
      especie: estado.especie,
      voando: Boolean(estado.voo),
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

  /** `festa` de 0 a 1: na festa a câmera abre e olha mais para o céu, onde estão as estrelas e os fogos. */
  function atualizar(estado, dt, { movimentoReduzido = false, festa = 0 } = {}) {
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
      voando: Boolean(estado.voo),
      anguloOrbita,
      alturaDoChao,
      obstaculos: listaObstaculos,
    });
    posDesejada.set(...r.pos);
    alvoDesejado.set(...r.alvo);
    if (festa > 0) {
      const k = festa * festa * (3 - 2 * festa);
      posDesejada.x += (posDesejada.x - estado.x) * ABRE_NA_FESTA * k;
      posDesejada.z += (posDesejada.z - estado.z) * ABRE_NA_FESTA * k;
      posDesejada.y -= (posDesejada.y - estado.y) * DESCE_NA_FESTA * k; // o chão continua conferido lá embaixo
      alvoDesejado.y += OLHA_O_CEU * k;
      r.fov += (FOV_DA_FESTA - r.fov) * k;
    }

    if (viagem) {
      viagem.tempo += dt;
      if (viagem.movimentoReduzido) {
        if (viagem.tempo < viagem.fica + 0.5) {
          camera.position.copy(viagem.pos);
          camera.lookAt(viagem.mira);
          return;
        }
        viagem = null;
        posAtual.copy(posDesejada);
        alvoAtual.copy(alvoDesejado);
      } else {
        if (viagem.tempo < 1.1) {
          const u = viagem.tempo / 1.1;
          const suave = u * u * (3 - 2 * u);
          camera.position.lerpVectors(posAtual, viagem.pos, suave);
          olharNaViagem(alvoAtual.clone().lerp(viagem.mira, suave));
          return;
        }
        const volta = 1.1 + viagem.fica;
        if (viagem.tempo < volta) {
          camera.position.copy(viagem.pos);
          olharNaViagem(viagem.mira);
          return;
        }
        if (viagem.tempo < volta + 1) {
          const u = viagem.tempo - volta;
          const suave = u * u * (3 - 2 * u);
          camera.position.lerpVectors(viagem.pos, posDesejada, suave);
          olharNaViagem(viagem.mira.clone().lerp(alvoDesejado, suave));
          return;
        }
        viagem = null;
        posAtual.copy(posDesejada);
        alvoAtual.copy(alvoDesejado);
      }
    }

    const kPos = 1 - Math.exp(-(movimentoReduzido ? 14 : 6.5) * dt);
    const kAlvo = 1 - Math.exp(-(movimentoReduzido ? 16 : 9) * dt);
    posAtual.lerp(posDesejada, kPos);
    alvoAtual.lerp(alvoDesejado, kAlvo);

    if (!movimentoReduzido && estado.correndo) {
      posAtual.y += Math.sin(estado.passo * 2) * 0.04;
    }
    // Garantia pós-interpolação: nunca entra no chão nem abaixo da água mesmo subindo ou descendo morro rápido.
    posAtual.y = Math.max(posAtual.y, Math.max(NIVEL_DA_AGUA, alturaDoChao(posAtual.x, posAtual.z)) + ALTURA_MINIMA_CHAO);

    if (Math.abs(camera.fov - r.fov) > 0.05) {
      camera.fov = r.fov;
      camera.updateProjectionMatrix();
    }
    camera.position.copy(posAtual);
    camera.lookAt(alvoAtual);
  }

  return {
    definirObstaculos,
    iniciarViagem,
    cancelarViagem,
    emViagem,
    posicionarImediato,
    atualizar,
  };
}
