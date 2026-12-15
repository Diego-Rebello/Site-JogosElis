/**
 * renderizador.js — configura WebGLRenderer, cena, luzes, sombras,
 * câmera padrão, ResizeObserver, laço com THREE.Timer e tratamento de
 * ausência/perda de contexto WebGL.
 */
import * as THREE from 'three';
import { COR } from './materiais.js';

const LARGURA_MAXIMA_RENDER = 2560;
const DT_MAXIMO = 1 / 20;

/** Verifica se o navegador oferece WebGL antes de instanciar o three.js. */
export function suportaWebGL() {
  if (typeof document === 'undefined' || typeof WebGLRenderingContext === 'undefined') return false;
  try {
    const teste = document.createElement('canvas');
    return Boolean(teste.getContext('webgl2') || teste.getContext('webgl'));
  } catch {
    return false;
  }
}

/** Cria e gerencia o renderizador 3D da cidade dentro do <canvas> informado. */
export function criarRenderizador(
  canvas,
  {
    qualidade = 'alta',
    semWebGL = false,
    aoPerderContexto,
    aoRestaurarContexto,
  } = {},
) {
  if (!canvas || semWebGL || !suportaWebGL()) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  let qualidadeAtual = qualidade === 'economica' ? 'economica' : 'alta';
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;

  const cena = new THREE.Scene();
  cena.background = new THREE.Color(COR.ceu);
  cena.fog = new THREE.Fog(COR.ceu, 55, 110);

  const hemisferio = new THREE.HemisphereLight(0xdff1ff, 0x86b46a, 1.6);
  cena.add(hemisferio);

  const DIRECAO_DO_SOL = new THREE.Vector3(-14, 30, -18);
  const sol = new THREE.DirectionalLight(0xfff1dc, 2.6);
  sol.castShadow = true;
  const tamanhoSombra = qualidadeAtual === 'economica' ? 1024 : 2048;
  sol.shadow.mapSize.set(tamanhoSombra, tamanhoSombra);
  sol.shadow.camera.left = -30;
  sol.shadow.camera.right = 30;
  sol.shadow.camera.top = 30;
  sol.shadow.camera.bottom = -30;
  sol.shadow.camera.near = 1;
  sol.shadow.camera.far = 120;
  sol.shadow.bias = -0.0004;
  sol.shadow.normalBias = 0.03;
  sol.shadow.radius = 3;
  cena.add(sol, sol.target);

  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.5, 200);
  const conteiner = canvas.parentElement || canvas;
  const relogio = new THREE.Timer();

  let larguraAtual = 1280;
  let alturaAtual = 720;
  let aoRedimensionar = null;
  let aoQuadroAtual = null;
  let rodando = false;
  let jaRenderizou = false;
  let tempoTotal = 0;
  let quadros = 0;
  let qps = 0;
  let quadrosJanela = 0;
  let inicioJanela = 0;

  function posicionarSol(foco, alcanceSombra = 30) {
    sol.target.position.copy(foco);
    sol.position.copy(foco).add(DIRECAO_DO_SOL);
    if (sol.shadow.camera.right !== alcanceSombra) {
      sol.shadow.camera.left = -alcanceSombra;
      sol.shadow.camera.right = alcanceSombra;
      sol.shadow.camera.top = alcanceSombra;
      sol.shadow.camera.bottom = -alcanceSombra;
      sol.shadow.camera.updateProjectionMatrix();
    }
  }

  function posicionarCameraPadrao(foco = new THREE.Vector3(0, 0, 0)) {
    const retrato = alturaAtual > larguraAtual;
    const largura = retrato ? 17 : 27;
    const meiaAltura = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const distancia = Math.max(
      largura / (2 * meiaAltura * camera.aspect),
      19 / (2 * meiaAltura),
    );
    const deslocamento = new THREE.Vector3(0, 27, -23)
      .normalize()
      .multiplyScalar(distancia);
    camera.position.copy(foco).add(deslocamento);
    camera.lookAt(foco);
    posicionarSol(foco);
  }

  function definirAoRedimensionar(fn) {
    aoRedimensionar = typeof fn === 'function' ? fn : null;
  }

  function redimensionar() {
    const rect = conteiner.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return false;

    larguraAtual = rect.width;
    alturaAtual = rect.height;
    const dprMax = qualidadeAtual === 'economica' ? 1.25 : 2;
    const dpr = Math.max(
      0.5,
      Math.min(window.devicePixelRatio || 1, dprMax, LARGURA_MAXIMA_RENDER / rect.width),
    );
    renderer.setPixelRatio(dpr);
    renderer.setSize(rect.width, rect.height, false);
    camera.aspect = rect.width / rect.height;
    camera.updateProjectionMatrix();

    if (aoRedimensionar) {
      aoRedimensionar(rect.width, rect.height);
    } else {
      posicionarCameraPadrao();
    }

    if (!rodando && jaRenderizou) {
      renderer.render(cena, camera);
    }
    return true;
  }

  function renderizarQuadro(dt) {
    aoQuadroAtual?.(dt, tempoTotal);
    renderer.render(cena, camera);
    jaRenderizou = true;
    quadros += 1;
    quadrosJanela += 1;
    const agora = performance.now();
    const decorrido = agora - inicioJanela;
    if (decorrido >= 500) {
      qps = Math.round((quadrosJanela * 1000) / decorrido);
      quadrosJanela = 0;
      inicioJanela = agora;
    } else if (qps === 0 && dt > 0) {
      qps = Math.round(1 / dt);
    }
  }

  function iniciar(aoQuadro) {
    if (typeof aoQuadro === 'function') aoQuadroAtual = aoQuadro;
    if (document.hidden || rodando) return;
    rodando = true;
    relogio.reset();
    quadrosJanela = 0;
    inicioJanela = performance.now();
    renderer.setAnimationLoop(timestamp => {
      if (document.hidden) {
        parar();
        return;
      }
      relogio.update(timestamp);
      const dt = Math.min(relogio.getDelta(), DT_MAXIMO);
      tempoTotal += dt;
      renderizarQuadro(dt);
    });
  }

  function parar() {
    if (!rodando) {
      renderer.setAnimationLoop(null);
      return;
    }
    rodando = false;
    renderer.setAnimationLoop(null);
  }

  function desenharUmQuadro(aoQuadro) {
    if (typeof aoQuadro === 'function') aoQuadroAtual = aoQuadro;
    renderizarQuadro(0);
  }

  function definirQualidade(novaQualidade) {
    const alvo = novaQualidade === 'economica' ? 'economica' : 'alta';
    if (alvo === qualidadeAtual) return;
    qualidadeAtual = alvo;
    const tamanho = alvo === 'economica' ? 1024 : 2048;
    sol.shadow.mapSize.set(tamanho, tamanho);
    if (sol.shadow.map) {
      sol.shadow.map.dispose();
      sol.shadow.map = null;
    }
    redimensionar();
  }

  function obterEstatisticas() {
    return {
      qps: rodando ? qps : 0,
      quadros,
      chamadas: renderer.info.render.calls,
      triangulos: renderer.info.render.triangles,
      rodando,
      qualidade: qualidadeAtual,
    };
  }

  const aoMudarVisibilidade = () => {
    if (document.hidden) parar();
  };

  const aoContextoPerdido = evento => {
    evento.preventDefault();
    parar();
    aoPerderContexto?.();
  };

  const aoContextoRestaurado = () => {
    if (sol.shadow.map) {
      sol.shadow.map.dispose();
      sol.shadow.map = null;
    }
    redimensionar();
    aoRestaurarContexto?.();
  };

  const observador = typeof ResizeObserver !== 'undefined'
    ? new ResizeObserver(() => redimensionar())
    : null;
  observador?.observe(conteiner);

  document.addEventListener('visibilitychange', aoMudarVisibilidade);
  canvas.addEventListener('webglcontextlost', aoContextoPerdido);
  canvas.addEventListener('webglcontextrestored', aoContextoRestaurado);

  posicionarCameraPadrao();

  function destruir() {
    parar();
    observador?.disconnect();
    document.removeEventListener('visibilitychange', aoMudarVisibilidade);
    canvas.removeEventListener('webglcontextlost', aoContextoPerdido);
    canvas.removeEventListener('webglcontextrestored', aoContextoRestaurado);
    if (sol.shadow.map) {
      sol.shadow.map.dispose();
      sol.shadow.map = null;
    }
    renderer.dispose();
  }

  return {
    renderer,
    cena,
    camera,
    sol,
    hemisferio,
    DIRECAO_DO_SOL,
    posicionarSol,
    posicionarCameraPadrao,
    definirAoRedimensionar,
    redimensionar,
    iniciar,
    parar,
    desenharUmQuadro,
    definirQualidade,
    obterEstatisticas,
    destruir,
  };
}
