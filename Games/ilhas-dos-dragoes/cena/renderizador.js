import * as THREE from 'three';

export const QUALIDADES = Object.freeze({
  leve: Object.freeze({
    dprMax: 1,
    sombra: false,
    mapaSombra: 0,
    nevoa: [200, 650],
    espalhamento: 0.5,
    nuvens: 16,
    ondas: false,
  }),
  normal: Object.freeze({
    dprMax: 1.5,
    sombra: true,
    mapaSombra: 1024,
    nevoa: [260, 1100],
    espalhamento: 1,
    nuvens: 34,
    ondas: true,
  }),
  bonito: Object.freeze({
    dprMax: 2,
    sombra: true,
    mapaSombra: 2048,
    nevoa: [260, 1350],
    espalhamento: 1,
    nuvens: 34,
    ondas: true,
  }),
});

/**
 * Cria e gerencia o WebGLRenderer, o redimensionamento, os modos de qualidade e o laço com Timer.
 * Retorna `null` se WebGL 2 não estiver disponível.
 */
export function criarRenderizador(canvas, {
  qualidade = 'normal',
  parado = false,
  tempoFixo = 0.97,
  medir = false,
} = {}) {
  let ctx = null;
  try {
    ctx = canvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' });
  } catch {
    ctx = null;
  }
  if (!ctx) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      context: ctx,
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  let modoAtual = QUALIDADES[qualidade] ? qualidade : 'normal';
  const aplicarModoNoRenderer = (modo) => {
    const q = QUALIDADES[modo] ?? QUALIDADES.normal;
    modoAtual = QUALIDADES[modo] ? modo : 'normal';
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.dprMax));
    renderer.shadowMap.enabled = q.sombra;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.needsUpdate = true;
    return q;
  };

  aplicarModoNoRenderer(modoAtual);
  renderer.toneMapping = THREE.NeutralToneMapping;

  let cameraAtual = null;
  const redimensionar = (camera = cameraAtual) => {
    if (camera) cameraAtual = camera;
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    renderer.setSize(w, h, false);
    if (cameraAtual) {
      cameraAtual.aspect = w / h;
      cameraAtual.updateProjectionMatrix();
    }
  };
  window.addEventListener('resize', () => redimensionar());

  const relogio = new THREE.Timer();
  let quadros = 0;
  let rafId = 0;
  let rodando = false;
  let acumMs = 0;
  let contagemMedir = 0;
  let ultimoLogMedir = 0;
  let quadrosLentos = 0;
  let quadroAnterior = 0;
  let painelMedir = null;

  /** `?medir`: os números também aparecem na tela, para medir sem abrir o console. */
  function mostrarMedida(texto) {
    if (!painelMedir) {
      painelMedir = document.createElement('output');
      painelMedir.style.cssText = 'position:fixed;left:50%;bottom:8px;transform:translateX(-50%);z-index:99;padding:6px 10px;border-radius:8px;'
        + 'background:#000b;color:#fff;font:14px/1.4 monospace;white-space:pre;pointer-events:none';
      document.body.append(painelMedir);
    }
    painelMedir.textContent = texto;
  }

  /** `depoisDoDesenho` roda no mesmo quadro, com o canvas ainda cheio (o modo foto). */
  function iniciar(camera, cena, aoQuadro, depoisDoDesenho = null) {
    redimensionar(camera);
    rodando = true;
    relogio.update();
    ultimoLogMedir = performance.now();

    const quadro = () => {
      if (!rodando) return;
      const inicioMs = performance.now();
      relogio.update();
      const dt = parado ? 0 : Math.min(0.1, relogio.getDelta());
      const t = parado ? tempoFixo : relogio.getElapsed();

      aoQuadro?.(dt, t);
      renderer.render(cena, camera);
      depoisDoDesenho?.();
      quadros += 1;

      if (quadros === 3) {
        if (parado) {
          document.documentElement.dataset.pronto = '1';
        }
        if (medir) {
          console.info('desenho', JSON.stringify(renderer.info.render));
        }
      }

      if (medir && !parado) {
        acumMs += performance.now() - inicioMs;
        contagemMedir += 1;
        if (quadroAnterior && inicioMs - quadroAnterior > 22) quadrosLentos += 1;
        quadroAnterior = inicioMs;
        const agora = performance.now();
        if (agora - ultimoLogMedir >= 5000 && contagemMedir > 0) {
          const msMedia = Number((acumMs / contagemMedir).toFixed(2));
          console.info('medir', JSON.stringify({
            calls: renderer.info.render.calls,
            triangles: renderer.info.render.triangles,
            msMedia,
          }));
          const intervalo = (agora - ultimoLogMedir) / contagemMedir;
          mostrarMedida(`modo ${modoAtual} · ${(1000 / intervalo).toFixed(0)} quadros por segundo (${intervalo.toFixed(1)} ms)\n`
            + `contas ${msMedia} ms · lentos ${Math.round((quadrosLentos / contagemMedir) * 100)}%\n`
            + `${renderer.info.render.calls} chamadas · ${Math.round(renderer.info.render.triangles / 1000)} mil triângulos`);
          quadrosLentos = 0;
          acumMs = 0;
          contagemMedir = 0;
          ultimoLogMedir = agora;
        }
      }

      if (!parado || quadros < 4) {
        rafId = requestAnimationFrame(quadro);
      }
    };

    rafId = requestAnimationFrame(quadro);
  }

  function parar() {
    rodando = false;
    if (rafId) cancelAnimationFrame(rafId);
  }

  return {
    renderer,
    get qualidade() {
      return modoAtual;
    },
    aplicarQualidade(modo) {
      return aplicarModoNoRenderer(modo);
    },
    redimensionar,
    iniciar,
    parar,
  };
}
