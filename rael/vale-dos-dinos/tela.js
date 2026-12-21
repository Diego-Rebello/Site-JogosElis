// tela.js — liga o canvas, o renderizador e (nas próximas etapas) o jogo do Vale dos Dinos.
// Regra do silêncio (seção 3 do PLANO-P21): a voz fica exclusiva de ajuda.js.
import * as THREE from 'three';
import { QUALIDADES, criarRenderizador } from '../../Games/ilhas-dos-dragoes/cena/renderizador.js';
import * as V from './vale.js';
import { criarVale } from './cena/terreno.js';

const CEU = Object.freeze({ alto: 0x3f8fe0, baixo: 0xcfeeff });

let opcoesDev = {
  vista: '',
  parado: false,
  medir: false,
  dino: '',
  em: null,
  passo: '',
  qualidade: 'normal',
};

if (import.meta.env.DEV) {
  const url = new URLSearchParams(window.location.search);
  const emBruto = url.get('em');
  let em = null;
  if (emBruto) {
    const partes = emBruto.split(',').map(Number);
    if (partes.length >= 2 && partes.length <= 3 && partes.every(Number.isFinite)) {
      em = { x: partes[0], z: partes[1], ...(partes.length === 3 ? { y: partes[2] } : {}) };
    }
  }
  opcoesDev = {
    vista: url.get('vista') || '',
    parado: url.has('parado'),
    medir: url.has('medir'),
    dino: url.get('dino') || '',
    em,
    passo: url.get('passo') || '',
    qualidade: url.get('qualidade') || 'normal',
  };
}

const canvas = document.getElementById('mundo');
const telaSemWebgl = document.getElementById('tela-sem-webgl');

const rend = criarRenderizador(canvas, {
  qualidade: opcoesDev.qualidade,
  parado: opcoesDev.parado,
  medir: opcoesDev.medir,
});

if (!rend) {
  if (canvas) canvas.hidden = true;
  if (telaSemWebgl) telaSemWebgl.hidden = false;
} else {
  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 700);
  cena.background = new THREE.Color(CEU.baixo);
  cena.fog = new THREE.Fog(CEU.baixo, 95, 330);

  const domo = new THREE.Mesh(
    new THREE.SphereGeometry(500, 24, 14),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        a: { value: new THREE.Color(CEU.alto) },
        b: { value: new THREE.Color(CEU.baixo) },
      },
      vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 a; uniform vec3 b; varying float h; void main(){ gl_FragColor = vec4(mix(b, a, smoothstep(0.02, 0.55, h)), 1.0); \n#include <colorspace_fragment>\n }',
    }),
  );
  domo.renderOrder = -1;
  cena.add(domo);

  cena.add(new THREE.HemisphereLight(0xdff2ff, 0x7a9a55, 1.5));

  const sol = new THREE.DirectionalLight(0xfff0cf, 3.0);
  sol.position.set(-34, 62, 26);
  sol.target.position.set(0, 0, 0);
  const q = QUALIDADES[rend.qualidade] ?? QUALIDADES.normal;
  if (q.sombra) {
    sol.castShadow = true;
    sol.shadow.mapSize.set(q.mapaSombra || 1024, q.mapaSombra || 1024);
    sol.shadow.bias = -0.0005;
    sol.shadow.normalBias = 0.05;
  }
  cena.add(sol, sol.target);

  const vale = criarVale({ qualidade: rend.qualidade });
  cena.add(vale.grupo);

  function apontarSol(x, z, meio = 30) {
    sol.target.position.set(x, V.alturaDoChao(x, z), z);
    sol.position.set(x - 34, 62, z + 26);
    Object.assign(sol.shadow.camera, {
      left: -meio,
      right: meio,
      top: meio,
      bottom: -meio,
      near: 5,
      far: 170,
    });
    sol.shadow.camera.updateProjectionMatrix();
  }

  function posicionarCameraAtras(x, z, rumo, { dist = 8.6, alt = 4.3, mira = 1.9 } = {}) {
    const r = (rumo * Math.PI) / 180;
    const fx = Math.sin(r);
    const fz = -Math.cos(r);
    const y = V.alturaDoChao(x, z);
    const cx = x - fx * dist;
    const cz = z - fz * dist;
    camera.fov = 52;
    camera.position.set(cx, Math.max(y + alt, V.alturaDoChao(cx, cz) + 1.4), cz);
    camera.lookAt(x + fx * 4.5, y + mira, z + fz * 4.5);
    apontarSol(x, z, 30);
  }

  if (opcoesDev.vista === 'vale') {
    camera.fov = 50;
    camera.position.set(0, 150, 150);
    camera.lookAt(0, -14, 6);
    cena.fog.near = 400;
    cena.fog.far = 700;
    apontarSol(0, 0, 130);
  } else if (opcoesDev.vista === 'jogo') {
    posicionarCameraAtras(1.5, 33, -4);
  } else {
    const x = opcoesDev.em?.x ?? V.LARGADA.x;
    const z = opcoesDev.em?.z ?? V.LARGADA.z;
    posicionarCameraAtras(x, z, V.LARGADA.rumo);
  }

  if (import.meta.env.DEV) {
    window.__cena = {
      renderer: rend.renderer,
      cena,
      camera,
      vale,
      opcoesDev,
    };
  }

  rend.iniciar(camera, cena, (_dt, t) => {
    vale.atualizar(t, { parado: opcoesDev.parado });
  });
}
