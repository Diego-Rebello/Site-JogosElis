/**
 * Referência renderizada da P20, Fase D: o Carro da família com os módulos do jogo.
 *
 * Vistas (?vista=): miniatura (&cor=), carro, carro-tras, vagas-mercado, vagas-estadio, veiculos-jogo.
 * ?parado congela (é o que as capturas usam).
 */
import * as THREE from 'three';
import { carregarFonte } from '../../../rael/passeio-na-cidade/cena/materiais.js';
import { criarRenderizador } from '../../../rael/passeio-na-cidade/cena/renderizador.js';
import { aplicarEstadoVisual, montarCidade } from '../../../rael/passeio-na-cidade/cena/cidade.js';
import { criarVeiculo } from '../../../rael/passeio-na-cidade/cena/veiculos.js';
import { abrirPortaMalas, abrirTampaDoTanque, acenderPisca } from '../../../rael/passeio-na-cidade/cena/familia-3d.js';
import { aguardarFiguras } from '../../../rael/passeio-na-cidade/cena/pecas-cidade.js';
import { obterMapaGrande } from '../../../rael/passeio-na-cidade/bairros.js';
import { CORES_DA_FAMILIA } from '../../../rael/passeio-na-cidade/veiculos.js';

const parametros = new URLSearchParams(location.search);
const VISTA = parametros.get('vista') || 'carro';
const PARADO = parametros.has('parado');
const COR = CORES_DA_FAMILIA.some(c => c.id === parametros.get('cor')) ? parametros.get('cor') : 'vermelho';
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
const novoVeiculo = (tipo, x, z, rotacaoY, opcoes = {}) => {
  const v = criarVeiculo(tipo, opcoes);
  v.scale.setScalar(ESCALA);
  v.position.set(x, mapa.carroInicial.y, z);
  v.rotation.y = rotacaoY;
  pecas.add(v);
  return v;
};

const VISTAS = {
  miniatura: () => {
    // Cartão do convite (480×320, fundo do cartão), no mesmo ângulo das 6 miniaturas de hoje.
    cena.background = new THREE.Color('#fff6d6');
    cena.fog = null;
    const v = novoVeiculo('familia', 0, 0, 0.55, { corDaFamilia: COR });
    v.position.y = 0;
    return poseLivre([0, 1.05, 0], [0, 3.3, -7.3]);
  },
  carro: () => {
    // De perto, 3/4 de frente, numa rua da Vila das Flores; pisca da esquerda aceso.
    const v = novoVeiculo('familia', -60, -1.1, Math.PI / 2 + 0.0, { corDaFamilia: COR });
    acenderPisca(v, 'esquerda', 0);
    return poseLivre([-60, 1.0, -1.1], [-66.5, 3.4, -5.6]);
  },
  'carro-tras': () => {
    // De trás, com o porta-malas e a tampa do tanque abertos.
    const v = novoVeiculo('familia', -60, -1.1, Math.PI / 2, { corDaFamilia: COR });
    abrirPortaMalas(v, 1);
    abrirTampaDoTanque(v, 1);
    return poseLivre([-60, 1.0, -1.1], [-53.2, 3.6, 3.4]);
  },
  'vagas-mercado': () => {
    // Estacionamento do mercado visto da rua: números 1 a 8 pintados; o carro na vaga 3.
    novoVeiculo('familia', -73.875, -8.52, 0, { corDaFamilia: COR });
    return poseLivre([-69, 0, -8.2], [-69, 9.5, 6.5]);
  },
  'vagas-estadio': () => {
    // Pátio do estádio: as cinco figuras pintadas nas vagas.
    return poseLivre([-113, 0, -97.4], [-113, 9, -84]);
  },
  'veiculos-jogo': () => {
    // Os 7 veículos lado a lado no pátio do estádio, de frente para a câmera (ao norte).
    const lista = ['carro', 'bombeiros', 'policia', 'betoneira', 'tanque', 'ambulancia', 'familia'];
    lista.forEach((tipo, i) => {
      novoVeiculo(tipo, -126.2 + i * 4.4, -96.6, Math.PI, tipo === 'familia' ? { corDaFamilia: COR } : {});
    });
    return poseLivre([-113, 1.2, -96.6], [-113, 9.5, -73]);
  },
};

const pose = (VISTAS[VISTA] || VISTAS.carro)();
function enquadrar() {
  camera.position.copy(pose.posicao);
  camera.lookAt(pose.foco);
  posicionarSol(pose.foco);
  camera.far = 400;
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
