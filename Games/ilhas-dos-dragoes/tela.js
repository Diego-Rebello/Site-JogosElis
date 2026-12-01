import * as THREE from 'three';
import {
  ILHAS, ILHAS_DO_CEU, LUGARES, alturaDoTerreno, noChao,
} from './mundo.js';
import { criarEstado, passo } from './jogo.js';
import { DADOS_IDADE, poseDoVoo } from './voo.js';
import { criarRenderizador } from './cena/renderizador.js';
import { criarCeu } from './cena/ceu.js';
import { criarTerreno } from './cena/terreno.js';
import { criarAgua } from './cena/agua.js';
import { criarEspalhamento } from './cena/espalhar.js';
import { criarLugares } from './cena/lugares.js';
import { criarDragao, juntarDragao, aplicarPose } from './cena/dragao.js';
import { criarCamera } from './cena/camera.js';
import * as P from './cena/pecas.js';
import { tocar } from '../../shared/sons.js';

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
  vista: '',
  hora: 'dia',
  parado: false,
  tempo: 0.97,
  qualidade: 'normal',
  medir: false,
  livre: false,
  em: null,
  direcao: null,
  idade: 'filhote',
  poderes: [],
  nivel: 'aventura',
};

if (import.meta.env.DEV) {
  const url = new URLSearchParams(window.location.search);
  const vista = url.get('vista') || '';
  const emBruto = url.get('em');
  let em = null;
  if (emBruto) {
    const partes = emBruto.split(',').map(Number);
    if (partes.length >= 2 && partes.every(Number.isFinite)) {
      em = { x: partes[0], z: partes[1], y: partes[2] };
    }
  }
  opcoesDev = {
    vista,
    hora: url.get('hora') || (vista === 'noite' ? 'noite' : (vista === 'canion' || vista === 'vulcao' ? 'tarde' : 'dia')),
    parado: url.has('parado'),
    tempo: Number(url.get('tempo') ?? 0.97),
    qualidade: url.get('qualidade') || 'normal',
    medir: url.has('medir'),
    livre: url.has('livre'),
    em,
    direcao: url.has('direcao') ? Number(url.get('direcao')) : null,
    idade: url.get('idade') || 'filhote',
    poderes: url.get('poderes') ? url.get('poderes').split(',').filter(Boolean) : [],
    nivel: url.get('nivel') || 'aventura',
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

  const vistaFixa = import.meta.env.DEV && opcoesDev.vista && opcoesDev.vista !== 'jogo';

  const inicioOpcoes = {
    idade: opcoesDev.idade,
    poderes: opcoesDev.poderes,
    nivel: opcoesDev.nivel,
  };
  if (import.meta.env.DEV && opcoesDev.vista === 'jogo') {
    inicioOpcoes.x = -6;
    inicioOpcoes.z = 175;
    inicioOpcoes.y = alturaDoTerreno(-6, 175) + 24;
    inicioOpcoes.direcao = 0;
    inicioOpcoes.modo = 'voo';
    inicioOpcoes.idade = opcoesDev.idade === 'filhote' ? 'jovem' : opcoesDev.idade;
  }
  if (import.meta.env.DEV && opcoesDev.em) {
    inicioOpcoes.x = opcoesDev.em.x;
    inicioOpcoes.z = opcoesDev.em.z;
    if (opcoesDev.em.y !== undefined) {
      inicioOpcoes.y = opcoesDev.em.y;
      inicioOpcoes.modo = 'voo';
    }
  }
  if (import.meta.env.DEV && opcoesDev.direcao !== null && Number.isFinite(opcoesDev.direcao)) {
    inicioOpcoes.direcao = opcoesDev.direcao;
  }

  let estado = criarEstado(inicioOpcoes);

  let focoInicial = { x: estado.posicao.x, z: estado.posicao.z };
  let detalheFixo = 0;

  if (vistaFixa) {
    switch (opcoesDev.vista) {
      case 'geral':
        focoInicial = { x: 0, z: 0 };
        detalheFixo = 4;
        break;
      case 'dragoes':
      case 'especies': {
        const b = aoLadoDe('campo-de-pouso');
        focoInicial = { x: b.x, z: b.z };
        break;
      }
      case 'ninho': {
        const n = aoLadoDe('ninho');
        focoInicial = { x: n.x, z: n.z };
        break;
      }
      case 'chao': {
        const r = aoLadoDe('relogio-de-sol');
        focoInicial = { x: r.x, z: r.z };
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
      case 'noite': {
        const n = aoLadoDe('ninho');
        focoInicial = { x: n.x, z: n.z };
        break;
      }
      default:
        break;
    }
  }

  const terreno = criarTerreno(cena, focoInicial, { detalheFixo });
  const agua = criarAgua(cena, { hora: opcoesDev.hora, qualidade: opcoesDev.qualidade });
  const espalhar = criarEspalhamento(cena, { qualidade: opcoesDev.qualidade });
  const lugares = criarLugares(cena);

  const animados = [];
  function porDragao({ especie = 'elis', idade = 0.5, cores, x, z, y, giro = 0, pose = 'parado', opcoes = {} }) {
    const d = juntarDragao(criarDragao({ especie, idade, cores }));
    const yChao = y ?? Math.max(0, alturaDoTerreno(x, z));
    d.raiz.position.set(x, yChao, z);
    d.raiz.rotation.y = giro;
    cena.add(d.raiz);
    animados.push({ dragao: d, pose, opcoes });
    return d;
  }

  let dragaoJogador = null;
  let controleCamera = null;
  let alvoControle = [0, 0, 0];
  let focoAgua = focoInicial;
  const estrelasDemo = [];

  if (vistaFixa) {
    switch (opcoesDev.vista) {
      case 'geral':
        ceu.aplicarNevoa(1400, 3200);
        olhar([0, 1050, 980], [0, 0, -40], 45);
        ceu.configurarSombraGeral();
        alvoControle = [0, 0, -40];
        focoAgua = { x: 0, z: 0 };
        break;
      case 'dragoes': {
        const b = aoLadoDe('campo-de-pouso');
        const y0 = b.y;
        porDragao({ idade: 0, x: b.x - 4.6, z: b.z + 1, y: y0, giro: 0.35, pose: 'parado' });
        porDragao({ idade: 0.5, x: b.x + 0.3, z: b.z, y: y0, giro: 0.15, pose: 'parado' });
        porDragao({ idade: 1, x: b.x + 6.8, z: b.z - 1.5, y: y0, giro: -0.25, pose: 'parado' });
        olhar([b.x + 1.2, y0 + 3.6, b.z + 15], [b.x + 1.2, y0 + 1.9, b.z], 42);
        alvoControle = [b.x + 1.2, y0 + 1.9, b.z];
        break;
      }
      case 'especies': {
        const b = aoLadoDe('campo-de-pouso');
        const y0 = b.y;
        const lista = ['folha', 'brasa', 'gelo', 'agua', 'cristal', 'nuvem', 'lua'];
        lista.forEach((esp, i) => {
          porDragao({ especie: esp, idade: 0.75, x: b.x - 13.5 + i * 4.5, z: b.z + (i % 2) * 2.2 - 1, y: y0, giro: 0.35 - i * 0.1, pose: 'parado' });
        });
        olhar([b.x, y0 + 4.5, b.z + 19], [b.x, y0 + 1.8, b.z], 48);
        alvoControle = [b.x, y0 + 1.8, b.z];
        break;
      }
      case 'ninho': {
        const n = aoLadoDe('ninho');
        porDragao({ idade: 0, x: n.x + 4.2, z: n.z + 2.5, giro: -0.6, pose: 'feliz' });
        olhar([n.x + 6, n.y + 5, n.z + 15], [n.x + 2, n.y + 1.5, n.z + 1], 45);
        alvoControle = [n.x + 2, n.y + 1.5, n.z + 1];
        break;
      }
      case 'chao': {
        const r = aoLadoDe('relogio-de-sol');
        porDragao({ idade: 0.5, x: r.x - 7, z: r.z + 7, giro: 2.3, pose: 'andando' });
        olhar([r.x - 15, r.y + 7, r.z + 17], [r.x - 2, r.y + 1.5, r.z + 2], 48);
        alvoControle = [r.x - 2, r.y + 1.5, r.z + 2];
        break;
      }
      case 'floresta': {
        const f = ILHAS.find(i => i.id === 'floresta');
        const x = f.x + 40;
        const z = f.z + 60;
        porDragao({ especie: 'folha', idade: 0.8, x, z, giro: 0.4, pose: 'parado' });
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
        porDragao({ especie: 'brasa', idade: 0.85, x: b.x + 1, z: b.z + 2, giro: 0.45, pose: 'parado' });
        olhar([b.x + 6, b.y + 5.5, b.z + 15], [b.x, b.y + 2.6, b.z - 1], 50);
        alvoControle = [b.x, b.y + 2.6, b.z - 1];
        break;
      }
      case 'gelo': {
        const m = aoLadoDe('mirante-gelo');
        porDragao({ especie: 'gelo', idade: 0.85, x: m.x + 7, z: m.z + 8, giro: 0.5, pose: 'parado' });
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
        porDragao({ especie: 'agua', idade: 0.85, x, z, y: 0.2, giro: -0.8, pose: 'planando', opcoes: { inclinacao: 0.15 } });
        olhar([x + 12, 9, z + 16], [x - 2, 0.5, z - 2], 52);
        alvoControle = [x - 2, 0.5, z - 2];
        break;
      }
      case 'canion': {
        const c = aoLadoDe('cristais-cantantes');
        porDragao({ especie: 'cristal', idade: 0.85, x: c.x + 5, z: c.z + 7, giro: 0.2, pose: 'parado' });
        olhar([c.x + 9, c.y + 5, c.z + 19], [c.x + 2, c.y + 2.4, c.z + 2], 50);
        alvoControle = [c.x + 2, c.y + 2.4, c.z + 2];
        break;
      }
      case 'ceu': {
        const ic = ILHAS_DO_CEU[0];
        porDragao({ especie: 'nuvem', idade: 0.85, x: ic.x + 10, z: ic.z + 14, y: ic.y + 3.6, giro: 0.5, pose: 'parado' });
        porDragao({ idade: 0.5, x: ic.x + 20, z: ic.z + 20, y: ic.y + 9, giro: -2.6, pose: 'voando' });
        olhar([ic.x + 26, ic.y + 12, ic.z + 40], [ic.x + 10, ic.y + 4, ic.z + 10], 50);
        alvoControle = [ic.x + 10, ic.y + 4, ic.z + 10];
        break;
      }
      case 'noite': {
        const n = aoLadoDe('ninho');
        porDragao({ especie: 'lua', idade: 0.85, x: n.x + 9, z: n.z + 26, y: n.y + 15, giro: -1.35, pose: 'planando', opcoes: { inclinacao: 0.3 } });
        porDragao({ idade: 0.5, x: n.x + 2, z: n.z + 9, giro: 0.35, pose: 'sentado' });
        olhar([n.x - 2, n.y + 5, n.z - 9], [n.x + 4, n.y + 11, n.z + 30], 60);
        alvoControle = [n.x + 4, n.y + 11, n.z + 30];
        break;
      }
      default:
        break;
    }
  } else {
    const dadosIdade = DADOS_IDADE[estado.dragao.idade] ?? DADOS_IDADE.filhote;
    dragaoJogador = juntarDragao(criarDragao({
      especie: 'elis',
      cores: estado.dragao.cores,
      idade: dadosIdade.idadeNum,
    }));
    cena.add(dragaoJogador.raiz);
    controleCamera = criarCamera(camera, canvas);

    if (import.meta.env.DEV && opcoesDev.vista === 'jogo') {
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
    }

    dragaoJogador.raiz.position.set(estado.posicao.x, estado.posicao.y, estado.posicao.z);
    dragaoJogador.raiz.rotation.y = Math.PI - (estado.posicao.direcao * Math.PI) / 180;
    controleCamera.posicionarImediato(estado);
    ceu.focarSombra(estado.posicao.x, estado.posicao.y, estado.posicao.z);
  }

  // Teclado (seção 1.3)
  const teclas = new Set();
  const TECLAS_BLOQUEADAS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
  window.addEventListener('keydown', (e) => {
    if (TECLAS_BLOQUEADAS.has(e.code)) e.preventDefault();
    teclas.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    teclas.delete(e.code);
  });
  window.addEventListener('blur', () => teclas.clear());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) teclas.clear();
  });

  function lerEntrada() {
    return {
      frente: teclas.has('KeyW') || teclas.has('ArrowUp'),
      freio: teclas.has('KeyS') || teclas.has('ArrowDown'),
      esquerda: teclas.has('KeyA') || teclas.has('ArrowLeft'),
      direita: teclas.has('KeyD') || teclas.has('ArrowRight'),
      subir: teclas.has('Space'),
      descer: teclas.has('ShiftLeft') || teclas.has('ShiftRight'),
      rajada: teclas.has('KeyR'),
      olharCeu: teclas.has('KeyV'),
    };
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

  let ultimoSomAsa = -1;

  rend.iniciar(camera, cena, (dt, t) => {
    if (controlesLivres) controlesLivres.update();

    if (vistaFixa) {
      for (const { dragao, pose, opcoes } of animados) {
        aplicarPose(dragao, pose, t, opcoes);
      }
      terreno.atualizar(camera.position);
      espalhar.atualizar(camera.position, { mostrarTudo });
      agua.atualizar(t, focoAgua.x, focoAgua.z);
    } else if (dragaoJogador) {
      if (opcoesDev.parado && import.meta.env.DEV && opcoesDev.vista === 'jogo') {
        dragaoJogador.raiz.position.set(estado.posicao.x, estado.posicao.y, estado.posicao.z);
        dragaoJogador.raiz.rotation.y = Math.PI - (estado.posicao.direcao * Math.PI) / 180;
        aplicarPose(dragaoJogador, 'voando', t, { inclinacao: -0.12 });
        controleCamera.posicionarImediato(estado);
        ceu.focarSombra(estado.posicao.x, estado.posicao.y, estado.posicao.z);
        terreno.atualizar(camera.position);
        espalhar.atualizar(camera.position);
        agua.atualizar(t, estado.posicao.x, estado.posicao.z);
      } else {
        const entrada = lerEntrada();
        const res = passo(estado, entrada, dt);
        estado = res.estado;
        for (const ev of res.eventos) {
          if (ev.tipo === 'respingo') tocar('respingo');
        }

        const p = estado.posicao;
        dragaoJogador.raiz.position.set(p.x, p.y, p.z);
        dragaoJogador.raiz.rotation.y = Math.PI - (p.direcao * Math.PI) / 180;

        const pose = poseDoVoo(p, estado.dragao.idade);
        aplicarPose(dragaoJogador, pose, t, { inclinacao: p.inclinacao, subida: p.subida });

        if (pose === 'voando' && dt > 0 && t - ultimoSomAsa >= 0.55) {
          tocar('asa');
          ultimoSomAsa = t;
        }

        if (!controlesLivres) {
          controleCamera.atualizar(estado, dt, { olharCeu: entrada.olharCeu });
        }
        ceu.focarSombra(p.x, p.y, p.z);
        terreno.atualizar(camera.position);
        espalhar.atualizar(camera.position);
        agua.atualizar(t, p.x, p.z);
      }
    }

    lugares.atualizar(t);
    for (let i = 0; i < estrelasDemo.length; i += 1) {
      estrelasDemo[i].rotation.y = t * 1.6 + i;
    }
  });
}
