import * as THREE from 'three';
import { criarRenderizador } from './cena/renderizador.js';
import { criarCeu } from './cena/ceu.js';
import { criarTerreno } from './cena/terreno.js';
import { criarAgua } from './cena/agua.js';

const avisoSem3d = document.getElementById('aviso-sem-3d');
const avisoCelular = document.getElementById('aviso-celular');

function atualizarAvisoCelular() {
  if (!avisoCelular) return;
  const pequeno = Math.min(window.innerWidth, window.innerHeight) < 500;
  avisoCelular.hidden = !pequeno;
}
atualizarAvisoCelular();
window.addEventListener('resize', atualizarAvisoCelular);

let opcoesDev = {
  vista: 'geral',
  hora: 'dia',
  parado: false,
  tempo: 0.97,
  qualidade: 'normal',
  medir: false,
  livre: false,
};

if (import.meta.env.DEV) {
  const url = new URLSearchParams(window.location.search);
  const vista = url.get('vista') || 'geral';
  opcoesDev = {
    vista,
    hora: url.get('hora') || (vista === 'noite' ? 'noite' : (vista === 'canion' || vista === 'vulcao' ? 'tarde' : 'dia')),
    parado: url.has('parado'),
    tempo: Number(url.get('tempo') ?? 0.97),
    qualidade: url.get('qualidade') || 'normal',
    medir: url.has('medir'),
    livre: url.has('livre'),
  };
}

const canvas = document.getElementById('mundo');
const rend = criarRenderizador(canvas, {
  qualidade: opcoesDev.qualidade,
  parado: opcoesDev.parado,
  tempoFixo: opcoesDev.tempo,
  medir: opcoesDev.medir,
});

if (!rend) {
  if (avisoSem3d) avisoSem3d.hidden = false;
} else {
  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 4000);

  const ceu = criarCeu(cena, { hora: opcoesDev.hora, qualidade: opcoesDev.qualidade });
  const detalheFixo = import.meta.env.DEV && opcoesDev.vista === 'geral' ? 4 : 0;
  const focoInicial = opcoesDev.vista === 'geral' ? { x: 0, z: 0 } : { x: 0, z: 250 };
  const terreno = criarTerreno(cena, focoInicial, { detalheFixo });
  const agua = criarAgua(cena, { hora: opcoesDev.hora, qualidade: opcoesDev.qualidade });

  camera.position.set(0, 1050, 980);
  camera.fov = 45;
  camera.lookAt(0, 0, -40);
  camera.updateProjectionMatrix();

  if (opcoesDev.vista === 'geral') {
    ceu.aplicarNevoa(1400, 3200);
    ceu.configurarSombraGeral();
    agua.atualizar(0, 0, 0);
  }

  let controlesLivres = null;
  if (import.meta.env.DEV && opcoesDev.livre) {
    import('three/addons/controls/OrbitControls.js').then(({ OrbitControls }) => {
      controlesLivres = new OrbitControls(camera, canvas);
      controlesLivres.target.set(0, 0, -40);
      controlesLivres.update();
    });
  }

  if (import.meta.env.DEV) {
    window.__cena = { renderer: rend.renderer, cena, camera };
  }

  rend.iniciar(camera, cena, (_dt, t) => {
    if (controlesLivres) controlesLivres.update();
    const foco = opcoesDev.vista === 'geral' ? { x: 0, z: 0 } : camera.position;
    terreno.atualizar(camera.position);
    agua.atualizar(t, foco.x, foco.z);
  });
}
