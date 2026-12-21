// retratos.js — desenha os 4 rostos dos dinos uma vez ao abrir (Etapa 0C).
// Inspirado em Games/ilhas-dos-dragoes/cena/retratos.js e docs/planos/p21-referencia/cena.js.
import * as THREE from 'three';
import { DINOS, criarDino, descartarDino, posar } from './dinos.js';

const ENQUADRAMENTO = Object.freeze({
  rex: [4.6, 0.12],
  tri: [5.6, 0.1],
  braq: [3.8, 0.05],
  ptero: [4.4, 0.1],
});

const srgb = (v) => {
  const u = v / 255;
  return Math.round(255 * (u <= 0.0031308 ? u * 12.92 : 1.055 * (u ** (1 / 2.4)) - 0.055));
};

/** Renderiza os 4 retratos em PNG (data URL) uma única vez com o WebGLRenderer do jogo. */
export function gerarRetratos(renderer, { lado = 160 } = {}) {
  if (!renderer) return {};

  const cenaEstudio = new THREE.Scene();
  cenaEstudio.add(new THREE.HemisphereLight(0xffffff, 0x9ab88a, 1.25));
  const luz = new THREE.DirectionalLight(0xfff4dd, 1.9);
  luz.position.set(-2, 4, 5);
  cenaEstudio.add(luz);

  const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
  const alvo = new THREE.WebGLRenderTarget(lado, lado, { samples: 4 });
  const px = new Uint8Array(lado * lado * 4);
  const cv = document.createElement('canvas');
  cv.width = lado;
  cv.height = lado;
  const ctx = cv.getContext('2d');
  const im = ctx.createImageData(lado, lado);

  const alvoAnterior = renderer.getRenderTarget();
  const clearAlphaAnterior = renderer.getClearAlpha();
  const retratos = {};

  try {
    for (const especie of Object.keys(DINOS)) {
      const d = criarDino(especie);
      posar(d, { t: 0.4 });
      cenaEstudio.add(d.raiz);
      d.raiz.rotation.y = 0.55;
      d.raiz.updateMatrixWorld(true);

      const p = d.ossos.cabeca.getWorldPosition(new THREE.Vector3());
      const k = ENQUADRAMENTO[especie] ?? ENQUADRAMENTO.rex;
      p.x += 0.32;
      p.y += k[1];
      p.z += 0.4;
      cam.position.set(p.x, p.y + 0.4, p.z + k[0]);
      cam.lookAt(p);

      renderer.setClearAlpha(0);
      renderer.setRenderTarget(alvo);
      renderer.clear();
      renderer.render(cenaEstudio, cam);
      renderer.readRenderTargetPixels(alvo, 0, 0, lado, lado, px);

      for (let y = 0; y < lado; y += 1) {
        for (let x = 0; x < lado; x += 1) {
          const a = ((lado - 1 - y) * lado + x) * 4;
          const b = (y * lado + x) * 4;
          for (let i = 0; i < 3; i += 1) im.data[b + i] = srgb(px[a + i]);
          im.data[b + 3] = px[a + 3];
        }
      }
      ctx.putImageData(im, 0, 0);
      retratos[especie] = cv.toDataURL('image/png');

      cenaEstudio.remove(d.raiz);
      descartarDino(d);
    }
  } finally {
    renderer.setRenderTarget(alvoAnterior);
    renderer.setClearAlpha(clearAlphaAnterior);
    alvo.dispose();
  }

  return Object.freeze(retratos);
}
