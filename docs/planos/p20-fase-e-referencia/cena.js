/**
 * Referência renderizada da P20, Fase E: o Helicóptero de resgate com os módulos do jogo.
 *
 * Vistas (?vista=): miniatura, heli, heli-lado, cesta, balde, holofote, helipontos, quartel,
 * veiculos-jogo. ?parado congela (é o que as capturas usam).
 */
import * as THREE from 'three';
import { carregarFonte } from '../../../rael/passeio-na-cidade/cena/materiais.js';
import { criarRenderizador } from '../../../rael/passeio-na-cidade/cena/renderizador.js';
import { aplicarEstadoVisual, montarCidade } from '../../../rael/passeio-na-cidade/cena/cidade.js';
import { criarVeiculo } from '../../../rael/passeio-na-cidade/cena/veiculos.js';
import {
  animarHelicoptero, ligarHolofote, posicionarBalde, posicionarCesta,
} from '../../../rael/passeio-na-cidade/cena/helicoptero-3d.js';
import { aguardarFiguras, criarBichinho } from '../../../rael/passeio-na-cidade/cena/pecas-cidade.js';
import { obterMapaGrande } from '../../../rael/passeio-na-cidade/bairros.js';
import { obterHeliponto } from '../../../rael/passeio-na-cidade/helicoptero.js';

const parametros = new URLSearchParams(location.search);
const VISTA = parametros.get('vista') || 'heli';
const PARADO = parametros.has('parado');
const ESCALA = 1.2;

await carregarFonte();
const canvas = document.createElement('canvas');
const conteiner = document.createElement('div');
conteiner.style.cssText = 'position:fixed;inset:0';
conteiner.appendChild(canvas);
document.body.prepend(conteiner);
const r = criarRenderizador(canvas, { qualidade: 'alta' });
const { cena, camera, posicionarSol } = r;
const mapa = obterMapaGrande();
const precisaCidade = VISTA !== 'miniatura';
const cidade = precisaCidade ? montarCidade(mapa) : null;
if (cidade) {
  cena.add(cidade.raiz);
  aplicarEstadoVisual(cidade, { sinal: 'verde', ponte: 1, portao: 1 });
  cidade.dinamicos.carro.visible = false;
}
const pecas = new THREE.Group();
cena.add(pecas);

const poseLivre = (foco, posicao) => ({ foco: new THREE.Vector3(...foco), posicao: new THREE.Vector3(...posicao) });
const novoVeiculo = (tipo, x, y, z, rotacaoY) => {
  const v = criarVeiculo(tipo);
  v.scale.setScalar(ESCALA);
  v.position.set(x, y, z);
  v.rotation.y = rotacaoY;
  pecas.add(v);
  return v;
};
/** Sombra redonda no chão, como a do jogo (mostra a altura). */
const sombra = (x, y, z) => {
  const s = new THREE.Mesh(
    new THREE.CircleGeometry(1.7, 24),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }),
  );
  s.rotation.x = -Math.PI / 2;
  s.position.set(x, y + 0.08, z);
  pecas.add(s);
};

const VISTAS = {
  miniatura: () => {
    // Cartão do convite (480×320, fundo do cartão), no mesmo ângulo das outras miniaturas.
    cena.background = new THREE.Color('#fff6d6');
    cena.fog = null;
    const v = novoVeiculo('helicoptero', 0, 0, 0, 0.55);
    animarHelicoptero(v, 0.3, 0.2);
    return poseLivre([0, 1.25, 0.2], [0, 4.4, -9.6]);
  },
  heli: () => {
    // Voando sobre o Centro, 3/4 de frente, hélice girando (disco transparente).
    const v = novoVeiculo('helicoptero', 0, 16, -10, Math.PI * 0.85);
    v.userData.corpo.rotation.x = -0.08;
    animarHelicoptero(v, 0.37, 1);
    sombra(0, 0.06, -10);
    return poseLivre([0, 15.6, -10], [-7.5, 19.5, 0]);
  },
  'heli-lado': () => {
    // De lado, pousado no heliporto: cruz de resgate, esqui, cauda e hélice parada.
    const h = obterHeliponto('heliporto', mapa);
    const v = novoVeiculo('helicoptero', h.x, h.y, h.z, -Math.PI / 2);
    animarHelicoptero(v, 0, 0);
    return poseLivre([h.x, 1.4, h.z], [h.x, 3.2, h.z + 9.5]);
  },
  cesta: () => {
    // Pairando sobre um telhado do Centro Alto, cesta descida com o gatinho.
    const v = novoVeiculo('helicoptero', 7.6, 27.4, -97.6, 0);
    animarHelicoptero(v, 0.2, 1);
    posicionarCesta(v, 3.1);
    const gato = criarBichinho('gato');
    gato.scale.setScalar(0.5);
    const cesta = v.userData.cesta;
    gato.position.set(0, 0.06, 0);
    cesta.add(gato);
    return poseLivre([8.4, 24.5, -97.6], [18.5, 29.5, -88]);
  },
  balde: () => {
    // Pegando água no rio: balde cheio encostando na água.
    const v = novoVeiculo('helicoptero', -30, 3.2, 14.5, Math.PI / 2);
    animarHelicoptero(v, 0.3, 1);
    posicionarBalde(v, 1.4, { cheio: true });
    return poseLivre([-30, 2, 14.5], [-24, 6.5, 25]);
  },
  holofote: () => {
    // Holofote ligado procurando o guaxinim (cone de luz até o chão).
    const v = novoVeiculo('helicoptero', -70, 9, -69, 0);
    animarHelicoptero(v, 0.3, 1);
    ligarHolofote(v, 9 / ESCALA);
    sombra(-70, 0.06, -70);
    return poseLivre([-70, 4, -69], [-62, 11, -56]);
  },
  helipontos: () => {
    // O hospital e o Centro vistos do alto: H do hospital e o do quartel lá atrás.
    const h = obterHeliponto('hospital', mapa);
    const v = novoVeiculo('helicoptero', h.x, h.y, h.z, 0);
    animarHelicoptero(v, 0, 0);
    return poseLivre([h.x, 5, h.z - 6], [h.x + 14, 24, h.z + 18]);
  },
  quartel: () => {
    // H novo no telhado do quartel dos bombeiros.
    const h = obterHeliponto('quartel', mapa);
    return poseLivre([h.x + 2, 6, h.z], [h.x + 2, 20, h.z + 16]);
  },
  parque: () => {
    // H novo no gramado do Parque do Dino, com o helicóptero pousado.
    const h = obterHeliponto('parque', mapa);
    const v = novoVeiculo('helicoptero', h.x, h.y, h.z, -Math.PI * 0.6);
    animarHelicoptero(v, 0, 0);
    return poseLivre([h.x - 4, 1, h.z], [h.x - 4, 13, h.z + 17]);
  },
  'veiculos-jogo': () => {
    // Os 8 veículos lado a lado no pátio do estádio, de frente para a câmera (ao norte).
    const lista = ['carro', 'bombeiros', 'policia', 'betoneira', 'tanque', 'ambulancia', 'familia', 'helicoptero'];
    lista.forEach((tipo, i) => {
      const v = novoVeiculo(tipo, -127.4 + i * 3.9 + (tipo === 'helicoptero' ? 1.6 : 0), mapa.carroInicial.y, -96.6, Math.PI);
      if (tipo === 'helicoptero') animarHelicoptero(v, 0.4, 0);
    });
    return { ...poseLivre([-112.5, 1.4, -96.6], [-112.5, 9.5, -73.5]), fov: 52 };
  },
};

const pose = (VISTAS[VISTA] || VISTAS.heli)();
function enquadrar() {
  camera.position.copy(pose.posicao);
  camera.lookAt(pose.foco);
  posicionarSol(pose.foco);
  camera.far = 400;
  if (pose.fov) camera.fov = pose.fov;
  camera.updateProjectionMatrix();
}
r.definirAoRedimensionar(() => enquadrar());
r.redimensionar();
enquadrar();

await aguardarFiguras();
if (PARADO) {
  r.desenharUmQuadro(() => {});
  requestAnimationFrame(() => {
    r.desenharUmQuadro(() => {});
    document.title = 'pronto';
  });
} else {
  r.iniciar(() => {});
}
