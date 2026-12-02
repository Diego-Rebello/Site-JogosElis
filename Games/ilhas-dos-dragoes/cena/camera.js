import * as THREE from 'three';
import { alturaDoTerreno } from '../mundo.js';
import { DADOS_IDADE, alturaDoSuporte } from '../voo.js';

const GRAUS_PARA_RAD = Math.PI / 180;
const MAX_ORBITA = (120 * Math.PI) / 180;
const ANGULO_CEU = (35 * Math.PI) / 180;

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

  function iniciarPanorama(centro, { duracao = 6, movimentoReduzido = false, direcao = 0 } = {}) {
    if (movimentoReduzido || !centro) {
      panorama = null;
      return false;
    }
    panorama = {
      x: centro.x,
      y: centro.y,
      z: centro.z,
      // começa 90° à esquerda de para onde o dragão olhava e gira 180° no sentido horário
      angulo0: (direcao - 90) * GRAUS_PARA_RAD,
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

  /**
   * Tecla V (1.4): gira a mira para cima, em volta da própria câmera, até o centro da tela ficar
   * 35° acima do horizonte. Assim a Lua (até 62° de altura) e o Cruzeiro do Sul cabem na mira de
   * 25° do caderno (1.6). Antes, a mira só subia uns 15°.
   */
  function inclinarParaCeu() {
    if (olhandoCeu <= 0.001) return;
    const dx = alvoDesejado.x - posDesejada.x;
    const dy = alvoDesejado.y - posDesejada.y;
    const dz = alvoDesejado.z - posDesejada.z;
    const horiz = Math.hypot(dx, dz) || 1;
    const dist = Math.hypot(horiz, dy);
    const anguloAtual = Math.atan2(dy, horiz);
    const angulo = anguloAtual + (ANGULO_CEU - anguloAtual) * olhandoCeu;
    alvoDesejado.set(
      posDesejada.x + (dx / horiz) * Math.cos(angulo) * dist,
      posDesejada.y + Math.sin(angulo) * dist,
      posDesejada.z + (dz / horiz) * Math.cos(angulo) * dist,
    );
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
      alvoDesejado.set(x + fx * distFrente, y + altAlvo, z + fz * distFrente);
      inclinarParaCeu();
      return 50;
    }

    const dir = direcao * GRAUS_PARA_RAD;
    const fBaseX = Math.sin(dir);
    const fBaseZ = -Math.cos(dir);
    const rBaseX = Math.cos(dir);
    const rBaseZ = Math.sin(dir);

    if (modo === 'mergulho') {
      const offsetSub = new THREE.Vector3(rBaseX * 1.4 * k - fBaseX * 9.5 * k, 1.8 * k, rBaseZ * 1.4 * k - fBaseZ * 9.5 * k);
      if (anguloOrbita !== 0) {
        offsetSub.applyAxisAngle(new THREE.Vector3(0, 1, 0), anguloOrbita);
      }
      posDesejada.set(x + offsetSub.x, Math.min(-0.6, y + offsetSub.y), z + offsetSub.z);
      alvoDesejado.set(x + fx * 10 * k, Math.min(-0.4, y + 1.2 * k), z + fz * 10 * k);
      return 55;
    }

    // Base da referência (1.8 para a direita, 4.4 acima, 11 atrás; mira 12 à frente e 2.2 acima)
    const offsetBase = new THREE.Vector3(rBaseX * 1.8 * k - fBaseX * 11 * k, 4.4 * k, rBaseZ * 1.8 * k - fBaseZ * 11 * k);
    if (anguloOrbita !== 0) {
      offsetBase.applyAxisAngle(new THREE.Vector3(0, 1, 0), anguloOrbita);
    }
    posDesejada.set(x + offsetBase.x, y + offsetBase.y, z + offsetBase.z);

    const miraX = x + fx * 12 * k;
    const miraZ = z + fz * 12 * k;
    alvoDesejado.set(miraX, y + 2.2 * k, miraZ);
    inclinarParaCeu();

    const rapido = velocidade >= dados.rapida * 0.9;
    return rapido ? 62 : 55;
  }

  /** A câmera nunca entra no morro nem na grama de uma Ilha do Céu (ou no fundo submerso). */
  function chaoDaCamera(yDragao, modo) {
    if (modo === 'mergulho') {
      return alturaDoTerreno(posDesejada.x, posDesejada.z) + 0.8;
    }
    return Math.max(0, alturaDoSuporte(alturaDoTerreno, posDesejada.x, posDesejada.z, yDragao)) + 2;
  }

  function posicionarImediato(estado) {
    const fov = calcularAlvos(estado);
    posDesejada.y = Math.max(posDesejada.y, chaoDaCamera(estado.posicao.y, estado.posicao.modo));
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
      // Meia volta em torno da torre (1.7), olhando PARA FORA: a câmera fica um pouco atrás e
      // acima do topo, e o topo da torre aparece embaixo da tela. Antes ela olhava através da
      // torre, que tampava o meio da tela o tempo todo.
      const ang = panorama.angulo0 + prog * Math.PI;
      const fx = Math.sin(ang);
      const fz = -Math.cos(ang);
      camera.position.set(panorama.x - fx * 9, panorama.y + 9, panorama.z - fz * 9);
      camera.lookAt(panorama.x + fx * 120, panorama.y - 14, panorama.z + fz * 120);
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
      // Volta para trás do dragão em ~1,5 s ao soltar o mouse (1.4): e^(−3·1,5) ≈ 1 %.
      anguloOrbita *= Math.exp(-3 * dt);
      if (Math.abs(anguloOrbita) < 0.002) anguloOrbita = 0;
    }
    const alvoCeu = olharCeu ? 1 : 0;
    olhandoCeu += (alvoCeu - olhandoCeu) * (1 - Math.exp(-8 * dt));

    const fovAlvo = calcularAlvos(estado, { olhandoParaCeu: olharCeu });
    posDesejada.y = Math.max(posDesejada.y, chaoDaCamera(estado.posicao.y, estado.posicao.modo));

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

  const caminhoFestival = [
    [-2, 16, 36],
    [34, 18, 12],
    [22, 24, -30],
    [-26, 20, -28],
    [-38, 14, 14],
    [0, 12, 34],
  ];
  const alvosFestival = [
    [0, 5, 0],
    [0, 14, 0],
    [0, 18, 0],
    [0, 14, 0],
    [0, 6, 0],
    [0, 10, 0],
  ];

  function atualizarFestival(tempo, ninho, { movimentoReduzido = false } = {}) {
    const nx = ninho?.x ?? -18;
    const ny = ninho?.y ?? 29;
    const nz = ninho?.z ?? 262;
    const prog = Math.max(0, Math.min(0.9999, tempo / 50));
    const total = caminhoFestival.length;
    const f = prog * (total - 1);
    const i0 = Math.floor(f);
    const i1 = Math.min(total - 1, i0 + 1);
    const u = f - i0;
    const s = u * u * (3 - 2 * u);
    const p0 = caminhoFestival[i0];
    const p1 = caminhoFestival[i1];
    const a0 = alvosFestival[i0];
    const a1 = alvosFestival[i1];
    const balanco = movimentoReduzido ? 0 : Math.sin(tempo * 0.45) * 0.8;
    camera.position.set(
      nx + p0[0] + (p1[0] - p0[0]) * s,
      ny + p0[1] + (p1[1] - p0[1]) * s + balanco,
      nz + p0[2] + (p1[2] - p0[2]) * s,
    );
    camera.lookAt(
      nx + a0[0] + (a1[0] - a0[0]) * s,
      ny + a0[1] + (a1[1] - a0[1]) * s,
      nz + a0[2] + (a1[2] - a0[2]) * s,
    );
    if (Math.abs(camera.fov - 56) > 0.1) {
      camera.fov = 56;
      camera.updateProjectionMatrix();
    }
  }

  return {
    posicionarImediato,
    atualizar,
    atualizarFestival,
    iniciarPanorama,
    pularPanorama,
    emPanorama: () => Boolean(panorama),
  };
}
