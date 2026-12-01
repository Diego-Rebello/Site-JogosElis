import * as THREE from 'three';
import {
  ILHAS, ILHAS_DO_CEU, LUGARES, alturaDoTerreno, noChao,
} from './mundo.js';
import { criarRenderizador } from './cena/renderizador.js';
import { criarCeu } from './cena/ceu.js';
import { criarTerreno } from './cena/terreno.js';
import { criarAgua } from './cena/agua.js';
import { criarEspalhamento } from './cena/espalhar.js';
import { criarLugares } from './cena/lugares.js';
import * as P from './cena/pecas.js';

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
  vista: 'jogo',
  hora: 'dia',
  parado: false,
  tempo: 0.97,
  qualidade: 'normal',
  medir: false,
  livre: false,
};

if (import.meta.env.DEV) {
  const url = new URLSearchParams(window.location.search);
  const vista = url.get('vista') || 'jogo';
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
  const camera = new THREE.PerspectiveCamera(55, 1, 0.5, 4000);

  const ceu = criarCeu(cena, { hora: opcoesDev.hora, qualidade: opcoesDev.qualidade });

  const aoLadoDe = id => noChao(LUGARES.find(l => l.id === id));
  const olhar = (posCam, alvo, fov = 55) => {
    camera.position.set(...posCam);
    camera.fov = fov;
    camera.lookAt(...alvo);
    camera.updateProjectionMatrix();
    ceu.focarSombra(...alvo);
  };

  let focoInicial = { x: -6, z: 175 };
  let detalheFixo = 0;

  if (import.meta.env.DEV) {
    switch (opcoesDev.vista) {
      case 'geral':
        focoInicial = { x: 0, z: 0 };
        detalheFixo = 4;
        break;
      case 'ninho': {
        const n = aoLadoDe('ninho');
        focoInicial = { x: n.x, z: n.z };
        break;
      }
      case 'floresta': {
        const f = ILHAS.find(i => i.id === 'floresta');
        focoInicial = { x: f.x + 40, z: f.z + 60 };
        break;
      }
      case 'vulcao': {
        const b = aoLadoDe('braseiros');
        focoInicial = { x: b.x, z: b.z };
        break;
      }
      case 'gelo': {
        const m = aoLadoDe('mirante-gelo');
        focoInicial = { x: m.x, z: m.z };
        break;
      }
      case 'lagoa': {
        const l = ILHAS.find(i => i.id === 'lagoa');
        focoInicial = { x: l.x - 60, z: l.z + 40 };
        break;
      }
      case 'canion': {
        const c = aoLadoDe('cristais-cantantes');
        focoInicial = { x: c.x, z: c.z };
        break;
      }
      case 'ceu': {
        const ic = ILHAS_DO_CEU[0];
        focoInicial = { x: ic.x, z: ic.z };
        break;
      }
      default:
        focoInicial = { x: -6, z: 175 };
    }
  }

  const terreno = criarTerreno(cena, focoInicial, { detalheFixo });
  const agua = criarAgua(cena, { hora: opcoesDev.hora, qualidade: opcoesDev.qualidade });
  const espalhar = criarEspalhamento(cena, { qualidade: opcoesDev.qualidade });
  const lugares = criarLugares(cena);

  let alvoControle = [0, 0, 0];
  let focoAgua = focoInicial;
  const estrelasDemo = [];

  if (import.meta.env.DEV) {
    switch (opcoesDev.vista) {
      case 'geral':
        ceu.aplicarNevoa(1400, 3200);
        olhar([0, 1050, 980], [0, 0, -40], 45);
        ceu.configurarSombraGeral();
        alvoControle = [0, 0, -40];
        focoAgua = { x: 0, z: 0 };
        break;
      case 'ninho': {
        const n = aoLadoDe('ninho');
        olhar([n.x + 6, n.y + 5, n.z + 15], [n.x + 2, n.y + 1.5, n.z + 1], 45);
        alvoControle = [n.x + 2, n.y + 1.5, n.z + 1];
        break;
      }
      case 'floresta': {
        const f = ILHAS.find(i => i.id === 'floresta');
        const x = f.x + 40;
        const z = f.z + 60;
        const c1 = P.juntar(P.cogumeloGigante(P.COR.cogumeloChapeu2, 7));
        c1.position.set(x - 6, alturaDoTerreno(x - 6, z - 4) - 0.2, z - 4);
        cena.add(c1);
        const c2 = P.juntar(P.cogumeloGigante(P.COR.cogumeloChapeu1, 5));
        c2.position.set(x + 7, alturaDoTerreno(x + 7, z - 6) - 0.2, z - 6);
        cena.add(c2);
        const y0 = alturaDoTerreno(x, z);
        olhar([x + 3, y0 + 6, z + 17], [x, y0 + 2.5, z], 50);
        alvoControle = [x, y0 + 2.5, z];
        break;
      }
      case 'vulcao': {
        const b = aoLadoDe('braseiros');
        olhar([b.x + 6, b.y + 5.5, b.z + 15], [b.x, b.y + 2.6, b.z - 1], 50);
        alvoControle = [b.x, b.y + 2.6, b.z - 1];
        break;
      }
      case 'gelo': {
        const m = aoLadoDe('mirante-gelo');
        const e = P.juntar(P.espinhosDeGelo());
        e.position.set(m.x + 13, m.y - 0.2, m.z + 4);
        cena.add(e);
        olhar([m.x + 13, m.y + 6, m.z + 24], [m.x + 4, m.y + 4, m.z - 4], 52);
        alvoControle = [m.x + 4, m.y + 4, m.z - 4];
        break;
      }
      case 'lagoa': {
        const l = ILHAS.find(i => i.id === 'lagoa');
        const x = l.x - 60;
        const z = l.z + 40;
        olhar([x + 12, 9, z + 16], [x - 2, 0.5, z - 2], 52);
        alvoControle = [x - 2, 0.5, z - 2];
        break;
      }
      case 'canion': {
        const c = aoLadoDe('cristais-cantantes');
        olhar([c.x + 9, c.y + 5, c.z + 19], [c.x + 2, c.y + 2.4, c.z + 2], 50);
        alvoControle = [c.x + 2, c.y + 2.4, c.z + 2];
        break;
      }
      case 'ceu': {
        const ic = ILHAS_DO_CEU[0];
        olhar([ic.x + 26, ic.y + 12, ic.z + 40], [ic.x + 10, ic.y + 4, ic.z + 10], 50);
        alvoControle = [ic.x + 10, ic.y + 4, ic.z + 10];
        break;
      }
      default: {
        const x = -6;
        const z = 175;
        const y = alturaDoTerreno(x, z) + 24;
        const modeloEstrela = P.juntar(P.estrelaDoCeu());
        const porEstrela = (ex, ey, ez) => {
          const e = modeloEstrela.clone();
          e.position.set(ex, ey, ez);
          e.scale.setScalar(1.1);
          cena.add(e);
          estrelasDemo.push(e);
        };
        porEstrela(-22, alturaDoTerreno(-22, 140) + 30, 140);
        porEstrela(12, alturaDoTerreno(12, 120) + 30, 120);
        porEstrela(4, 40, 70);
        olhar([x + 1.8, y + 4.4, z + 11], [x, y + 2.2, z - 12], 55);
        alvoControle = [x, y + 2.2, z - 12];
      }
    }
  } else {
    const x = -6;
    const z = 175;
    const y = alturaDoTerreno(x, z) + 24;
    olhar([x + 1.8, y + 4.4, z + 11], [x, y + 2.2, z - 12], 55);
  }

  let controlesLivres = null;
  if (import.meta.env.DEV && opcoesDev.livre) {
    import('three/addons/controls/OrbitControls.js').then(({ OrbitControls }) => {
      controlesLivres = new OrbitControls(camera, canvas);
      controlesLivres.target.set(...alvoControle);
      controlesLivres.update();
    });
  }

  if (import.meta.env.DEV) {
    window.__cena = { renderer: rend.renderer, cena, camera };
  }

  const mostrarTudo = import.meta.env.DEV && opcoesDev.vista === 'geral';
  espalhar.atualizar(camera.position, { mostrarTudo });
  agua.atualizar(opcoesDev.parado ? opcoesDev.tempo : 0, focoAgua.x, focoAgua.z);

  rend.iniciar(camera, cena, (_dt, t) => {
    if (controlesLivres) controlesLivres.update();
    terreno.atualizar(camera.position);
    espalhar.atualizar(camera.position, { mostrarTudo });
    agua.atualizar(t, focoAgua.x, focoAgua.z);
    lugares.atualizar(t);
    for (let i = 0; i < estrelasDemo.length; i += 1) {
      estrelasDemo[i].rotation.y = t * 1.6 + i;
    }
  });
}
