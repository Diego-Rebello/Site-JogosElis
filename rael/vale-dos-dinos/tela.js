// tela.js — liga o canvas, o renderizador e (nas próximas etapas) o jogo do Vale dos Dinos.
// Regra do silêncio (seção 3 do PLANO-P21): a voz fica exclusiva de ajuda.js.
import * as THREE from 'three';
import { QUALIDADES, criarRenderizador } from '../../Games/ilhas-dos-dragoes/cena/renderizador.js';
import * as V from './vale.js';
import { criarVale } from './cena/terreno.js';
import { DINOS, criarDino, posar } from './cena/dinos.js';
import { gerarRetratos } from './cena/retratos.js';

const CAMERA_DE_TRAS = Object.freeze({
  rex: { dist: 8.6, alt: 4.3, mira: 1.9 },
  tri: { dist: 8.2, alt: 4.2, mira: 1.6 },
  braq: { dist: 13.5, alt: 7.4, mira: 3.6 },
  ptero: { dist: 8.4, alt: 3.6, mira: 1.4 },
});

const giroDoRumo = rumo => Math.PI - (rumo * Math.PI) / 180;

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

  const retratos = gerarRetratos(rend.renderer);
  const dinosNaCena = [];

  function colocarDino(especie, x, z, rumo, pose = {}, opcoes = {}, y = 0) {
    const d = criarDino(especie, opcoes);
    posar(d, { t: 0.6, ...pose });
    d.raiz.position.set(x, V.alturaDoChao(x, z) + y, z);
    d.raiz.rotation.y = giroDoRumo(rumo);
    cena.add(d.raiz);
    dinosNaCena.push({ dino: d, pose });
    return d;
  }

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

  const especieInicial = opcoesDev.dino in DINOS ? opcoesDev.dino : 'rex';

  if (opcoesDev.vista === 'vale') {
    camera.fov = 50;
    camera.position.set(0, 150, 150);
    camera.lookAt(0, -14, 6);
    cena.fog.near = 400;
    cena.fog.far = 700;
    apontarSol(0, 0, 130);
  } else if (opcoesDev.vista === 'dinos') {
    [['ptero', -4.4], ['rex', -1.4], ['tri', 1.7], ['braq', 5.6]].forEach(([e, x], i) => {
      colocarDino(e, x, 26 + (e === 'braq' ? -1.2 : 0), 168 + i * 9, {
        modo: e === 'rex' ? 'rugir' : 'parado',
        forca: 0.7,
      });
    });
    camera.fov = 44;
    camera.position.set(0.6, 5.0, 38.5);
    camera.lookAt(0.6, 4.6, 25);
    apontarSol(0, 26, 14);
  } else if (opcoesDev.vista === 'filhotes') {
    const cores = [
      ['tri', null, null],
      ['tri', 0xffb347, 0xd97b1f],
      ['rex', 0x6cc9c0, 0x2f8f8a],
      ['braq', null, null],
      ['rex', null, null],
    ];
    cores.forEach(([e, cor, escuro], i) => {
      colocarDino(e, -2.6 + i * 1.35, 27, 165 + i * 8, { modo: 'andar', passo: i }, { bebe: true, cor, escuro });
    });
    camera.fov = 40;
    camera.position.set(0, 4.3, 32.6);
    camera.lookAt(0, 2.9, 27);
    apontarSol(0, 27, 9);
  } else if (opcoesDev.vista === 'costas') {
    colocarDino(especieInicial, 0, 28, 0, { modo: 'andar', passo: 1.1, giro: 0.6 });
    posicionarCameraAtras(0, 28, 0, CAMERA_DE_TRAS[especieInicial]);
    camera.position.lerp(new THREE.Vector3(0, 4, 28), 0.35);
  } else if (opcoesDev.vista === 'jogo') {
    colocarDino(especieInicial, 1.5, 33, -4, { modo: 'andar', passo: 0.9 });
    posicionarCameraAtras(1.5, 33, -4, CAMERA_DE_TRAS[especieInicial]);
  } else {
    const x = opcoesDev.em?.x ?? V.LARGADA.x;
    const z = opcoesDev.em?.z ?? V.LARGADA.z;
    colocarDino(especieInicial, x, z, V.LARGADA.rumo, { modo: 'parado' });
    posicionarCameraAtras(x, z, V.LARGADA.rumo, CAMERA_DE_TRAS[especieInicial]);
  }

  if (import.meta.env.DEV) {
    window.__cena = {
      renderer: rend.renderer,
      cena,
      camera,
      vale,
      retratos,
      dinos: dinosNaCena.map(({ dino }) => ({
        especie: dino.especie,
        bebe: dino.bebe,
        detalhe: dino.detalhe,
        triangulos: dino.triangulos,
      })),
      opcoesDev,
    };
  }

  rend.iniciar(camera, cena, (_dt, t) => {
    vale.atualizar(t, { parado: opcoesDev.parado });
    if (!opcoesDev.parado) {
      for (const { dino, pose } of dinosNaCena) {
        posar(dino, { ...pose, t });
      }
    }
  });
}
