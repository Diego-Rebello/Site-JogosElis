import * as THREE from 'three';
import { alturaDoTerreno } from '../mundo.js';
import { DADOS_IDADE } from '../voo.js';

const GRAUS_PARA_RAD = Math.PI / 180;
const MAX_ORBITA = (120 * Math.PI) / 180;

/**
 * Câmera que segue o dragão no voo e no chão (seção 1.4), com arraste do mouse e tecla V.
 */
export function criarCamera(camera, canvas) {
  const posAtual = new THREE.Vector3();
  const alvoAtual = new THREE.Vector3();
  const posDesejada = new THREE.Vector3();
  const alvoDesejado = new THREE.Vector3();

  let anguloOrbita = 0;
  let arrastando = false;
  let ultimoX = 0;
  let olhandoCeu = 0;
  let panorama = null;

  function iniciarPanorama(centro, { duracao = 6, movimentoReduzido = false } = {}) {
    if (movimentoReduzido || !centro) {
      panorama = null;
      return false;
    }
    panorama = {
      x: centro.x,
      y: centro.y,
      z: centro.z,
      tempo: 0,
      duracao,
    };
    return true;
  }

  function pularPanorama() {
    if (!panorama) return false;
    panorama = null;
    return true;
  }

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
    window.addEventListener('pointerup', () => {
      arrastando = false;
    });
    window.addEventListener('pointercancel', () => {
      arrastando = false;
    });
  }

  function calcularAlvos(estado, { olhandoParaCeu = false } = {}) {
    const { x, y, z, direcao, modo, velocidade } = estado.posicao;
    const idade = estado.dragao.idade;
    const dados = DADOS_IDADE[idade] ?? DADOS_IDADE.filhote;
    const k = dados.escala / 1.065;
    const noChao = modo === 'chao';

    const rad = direcao * GRAUS_PARA_RAD + anguloOrbita;
    const fx = Math.sin(rad);
    const fz = -Math.cos(rad);
    const rx = Math.cos(rad);
    const rz = Math.sin(rad);

    if (noChao) {
      const distAtras = 7.5 * k;
      const altCam = 3.2 * k;
      const distFrente = 6 * k;
      const altAlvo = 1.4 * k;
      posDesejada.set(x - fx * distAtras, y + altCam, z - fz * distAtras);
      alvoDesejado.set(x + fx * distFrente, y + altAlvo + olhandoCeu * 8, z + fz * distFrente);
      return 50;
    }

    const dir = direcao * GRAUS_PARA_RAD;
    const fBaseX = Math.sin(dir);
    const fBaseZ = -Math.cos(dir);
    const rBaseX = Math.cos(dir);
    const rBaseZ = Math.sin(dir);

    // Base da referência (1.8 para a direita, 4.4 acima, 11 atrás; mira 12 à frente e 2.2 acima)
    const offsetBase = new THREE.Vector3(rBaseX * 1.8 * k - fBaseX * 11 * k, 4.4 * k, rBaseZ * 1.8 * k - fBaseZ * 11 * k);
    if (anguloOrbita !== 0) {
      offsetBase.applyAxisAngle(new THREE.Vector3(0, 1, 0), anguloOrbita);
    }
    posDesejada.set(x + offsetBase.x, y + offsetBase.y, z + offsetBase.z);

    const miraX = x + fx * 12 * k;
    const miraZ = z + fz * 12 * k;
    const inclCeu = olhandoCeu * Math.tan((35 * Math.PI) / 180) * 12 * k;
    alvoDesejado.set(miraX, y + 2.2 * k + inclCeu, miraZ);

    const rapido = velocidade >= dados.rapida * 0.9;
    return rapido ? 62 : 55;
  }

  function posicionarImediato(estado) {
    const fov = calcularAlvos(estado);
    const chaoCam = Math.max(0, alturaDoTerreno(posDesejada.x, posDesejada.z)) + 2;
    posDesejada.y = Math.max(posDesejada.y, chaoCam);
    posAtual.copy(posDesejada);
    alvoAtual.copy(alvoDesejado);
    camera.position.copy(posAtual);
    camera.fov = fov;
    camera.lookAt(alvoAtual);
    camera.updateProjectionMatrix();
  }

  function atualizar(estado, dt, { olharCeu = false, movimentoReduzido = false } = {}) {
    if (panorama) {
      panorama.tempo += Math.max(0, dt);
      const prog = Math.min(1, panorama.tempo / panorama.duracao);
      const ang = -Math.PI * 0.5 + prog * Math.PI;
      const raio = 22;
      const camX = panorama.x + Math.sin(ang) * raio;
      const camZ = panorama.z + Math.cos(ang) * raio;
      const camY = panorama.y + 6;
      // Câmera gira devagar mostrando o arquipélago ao redor da torre
      const olharDist = 90;
      camera.position.set(camX, camY, camZ);
      camera.lookAt(
        panorama.x - Math.sin(ang) * olharDist,
        panorama.y - 4,
        panorama.z - Math.cos(ang) * olharDist,
      );
      if (Math.abs(camera.fov - 58) > 0.1) {
        camera.fov = 58;
        camera.updateProjectionMatrix();
      }
      if (prog >= 1) {
        panorama = null;
        posicionarImediato(estado);
      }
      return;
    }

    if (!arrastando && Math.abs(anguloOrbita) > 0.001) {
      const retorno = 1 - Math.exp(-(dt / 0.35));
      anguloOrbita *= Math.max(0, 1 - retorno * 0.25);
      if (Math.abs(anguloOrbita) < 0.002) anguloOrbita = 0;
    }
    const alvoCeu = olharCeu ? 1 : 0;
    olhandoCeu += (alvoCeu - olhandoCeu) * (1 - Math.exp(-8 * dt));

    const fovAlvo = calcularAlvos(estado, { olhandoParaCeu: olharCeu });
    const chaoCam = Math.max(0, alturaDoTerreno(posDesejada.x, posDesejada.z)) + 2;
    posDesejada.y = Math.max(posDesejada.y, chaoCam);

    const kPos = 1 - Math.exp(-(movimentoReduzido ? 10 : 5) * dt);
    const kAlvo = 1 - Math.exp(-(movimentoReduzido ? 12 : 8) * dt);
    posAtual.lerp(posDesejada, kPos);
    alvoAtual.lerp(alvoDesejado, kAlvo);

    const fovFinal = movimentoReduzido ? (estado.posicao.modo === 'chao' ? 50 : 55) : fovAlvo;
    if (Math.abs(camera.fov - fovFinal) > 0.05) {
      camera.fov += (fovFinal - camera.fov) * (1 - Math.exp(-4 * dt));
      camera.updateProjectionMatrix();
    }

    camera.position.copy(posAtual);
    camera.lookAt(alvoAtual);
  }

  return {
    posicionarImediato,
    atualizar,
    iniciarPanorama,
    pularPanorama,
    emPanorama: () => Boolean(panorama),
  };
}
