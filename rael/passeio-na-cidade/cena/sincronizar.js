/**
 * sincronizar.js — lê o estado puro do jogo e atualiza as peças 3D e a câmera
 * suavemente a cada quadro. Não fixa posições de mundo (tudo vem de mapa.js).
 */
import {
  INCLINACAO_MAXIMA,
  poseDoCarro,
  puloFofinho,
  suavizar,
} from '../animacoes.js';
import { limitesDoMapa } from '../mapa.js';
import { calcularPoseCamera, posicionarCamera } from './camera.js';

const RAIO_RODA_MUNDO = 0.3 * 1.2;
const DURACAO_PULO = 1.0;
const ALTURA_PULO_BUZINA = 0.7;
const DURACAO_BALANCO = 0.35;
const SUAVIZACAO_CAMERA = 4;
const SUAVIZACAO_INCLINACAO = 10;

function aplicarEscalaCorpo(corpo, escalaY) {
  const sXZ = 1 / Math.sqrt(Math.max(0.2, escalaY));
  corpo.scale.set(sXZ, escalaY, sXZ);
}

/** Cria o sincronizador visual do passeio para a cena e câmera informadas. */
export function criarSincronizador({
  cidade,
  camera,
  posicionarSol,
  mapa,
  cena,
  vista = 'jogo',
  reduzirMovimento = false,
}) {
  let focoAtual = null;
  let inclinacaoAtual = 0;
  let puloTempo = -1;
  let balancoTempo = -1;
  let tempoAnimacao = 0;
  let larguraTela = 1366;
  let alturaTela = 768;

  function aplicarCamera(poseCarro, dt, { imediato = false } = {}) {
    if (vista === 'jogo') {
      const poseCam = calcularPoseCamera({
        vista: 'jogo',
        mapa,
        limites: limitesDoMapa(mapa),
        carro: { x: poseCarro.x, y: mapa.carroInicial.y, z: poseCarro.z },
        larguraTela,
        alturaTela,
        fov: camera.fov,
      });
      const ox = poseCam.posicao.x - poseCam.foco.x;
      const oy = poseCam.posicao.y - poseCam.foco.y;
      const oz = poseCam.posicao.z - poseCam.foco.z;

      if (!focoAtual || imediato) {
        focoAtual = { ...poseCam.foco };
      } else if (dt > 0) {
        focoAtual = {
          x: suavizar(focoAtual.x, poseCam.foco.x, dt, SUAVIZACAO_CAMERA),
          y: suavizar(focoAtual.y, poseCam.foco.y, dt, SUAVIZACAO_CAMERA),
          z: suavizar(focoAtual.z, poseCam.foco.z, dt, SUAVIZACAO_CAMERA),
        };
      }

      camera.position.set(focoAtual.x + ox, focoAtual.y + oy, focoAtual.z + oz);
      camera.lookAt(focoAtual.x, focoAtual.y, focoAtual.z);
      posicionarSol?.(focoAtual);
      return;
    }

    posicionarCamera(camera, posicionarSol, {
      vista,
      mapa,
      limites: limitesDoMapa(mapa),
      carro: cidade.dinamicos.carro.position,
      larguraTela,
      alturaTela,
      cena,
    });
  }

  function dispararPulo() {
    puloTempo = 0;
  }

  function dispararSemRua() {
    balancoTempo = 0;
  }

  function atualizar(estado, dt, { larguraTela: l, alturaTela: a, tempoFixo = null, imediato = false } = {}) {
    if (l) larguraTela = l;
    if (a) alturaTela = a;

    const pose = poseDoCarro(estado, mapa);
    const { carro } = cidade.dinamicos;

    let balancoY = 0;
    if (balancoTempo >= 0) {
      if (tempoFixo === null) balancoTempo += dt;
      if (balancoTempo >= DURACAO_BALANCO) {
        balancoTempo = -1;
      } else if (!reduzirMovimento) {
        const k = balancoTempo / DURACAO_BALANCO;
        balancoY = Math.sin(k * Math.PI * 4) * Math.exp(-5 * k) * 0.14;
      }
    }

    carro.position.x = pose.x;
    carro.position.z = pose.z;
    carro.rotation.y = pose.rotacaoY + balancoY;

    const anguloRoda = -(estado.carro.distanciaTotal || 0) / RAIO_RODA_MUNDO;
    for (const roda of carro.userData.rodas) {
      roda.rotation.x = anguloRoda;
    }

    const alvoInc = reduzirMovimento ? 0 : pose.inclinacao;
    inclinacaoAtual = (imediato || dt <= 0)
      ? alvoInc
      : suavizar(inclinacaoAtual, alvoInc, dt, SUAVIZACAO_INCLINACAO);
    carro.userData.corpo.rotation.z = Math.max(
      -INCLINACAO_MAXIMA,
      Math.min(INCLINACAO_MAXIMA, inclinacaoAtual),
    );

    const alturaMax = reduzirMovimento ? ALTURA_PULO_BUZINA * 0.3 : ALTURA_PULO_BUZINA;
    let pulo;
    if (tempoFixo !== null) {
      const tCarro = ((tempoFixo % 4) + 4) % 4;
      pulo = tCarro < 1
        ? puloFofinho(tCarro, alturaMax)
        : { altura: 0, escalaY: 1 + Math.sin(tempoFixo * 18) * 0.008 };
    } else if (puloTempo >= 0) {
      puloTempo += dt;
      if (puloTempo >= DURACAO_PULO) {
        puloTempo = -1;
        pulo = { altura: 0, escalaY: 1 };
      } else {
        pulo = puloFofinho(puloTempo / DURACAO_PULO, alturaMax);
      }
    } else {
      tempoAnimacao += dt;
      pulo = {
        altura: 0,
        escalaY: (reduzirMovimento || imediato) ? 1 : 1 + Math.sin(tempoAnimacao * 18) * 0.008,
      };
    }

    carro.position.y = mapa.carroInicial.y + pulo.altura;
    aplicarEscalaCorpo(carro.userData.corpo, pulo.escalaY);

    aplicarCamera(pose, dt, { imediato });
  }

  function reiniciar(estado, l, a) {
    puloTempo = -1;
    balancoTempo = -1;
    inclinacaoAtual = 0;
    focoAtual = null;
    atualizar(estado, 0, { larguraTela: l, alturaTela: a, imediato: true });
  }

  function redimensionar(estado, l, a) {
    if (l) larguraTela = l;
    if (a) alturaTela = a;
    const pose = poseDoCarro(estado, mapa);
    aplicarCamera(pose, 0, { imediato: vista !== 'jogo' });
  }

  return {
    atualizar,
    reiniciar,
    redimensionar,
    dispararPulo,
    dispararSemRua,
  };
}
