/**
 * Referência renderizada da P20, Fase D: o Carro da família com os módulos do jogo.
 *
 * Vistas (?vista=): miniatura (&cor=), carro, carro-tras, vagas-mercado, vagas-estadio, passageiros, sentados, veiculos-jogo, ponte.
 * ?parado congela (é o que as capturas usam).
 */
import * as THREE from 'three';
import { carregarFonte } from '../../../rael/passeio-na-cidade/cena/materiais.js';
import { criarRenderizador } from '../../../rael/passeio-na-cidade/cena/renderizador.js';
import { aplicarEstadoVisual, montarCidade } from '../../../rael/passeio-na-cidade/cena/cidade.js';
import { criarVeiculo } from '../../../rael/passeio-na-cidade/cena/veiculos.js';
import {
  ASSENTOS_DA_FAMILIA, abrirPortaMalas, abrirTampaDoTanque, acenderPisca, criarCasquinha, vestirAmiguinho, vestirVovo,
} from '../../../rael/passeio-na-cidade/cena/familia-3d.js';
import { criarBichinho } from '../../../rael/passeio-na-cidade/cena/pecas-cidade.js';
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
  passageiros: () => {
    // Na calçada da Vila: três amiguinhos de mochila e a vovó com a mala, esperando o carro.
    novoVeiculo('familia', -55.5, -1.1, Math.PI / 2, { corDaFamilia: COR });
    const gente = [
      vestirAmiguinho(criarBichinho('cachorro'), 0xe8333a),
      vestirAmiguinho(criarBichinho('coelho'), 0x2f80ed),
      vestirAmiguinho(criarBichinho('pato'), 0xf2b705),
      vestirVovo(criarBichinho('gato')),
    ];
    gente.forEach((b, i) => {
      b.scale.setScalar(0.85);
      b.position.set(-65 + i * 1.5, 0.12, -4.6);
      b.rotation.y = Math.PI;
      pecas.add(b);
    });
    const mala = gente[3].userData.mala;
    mala.position.set(-59.8, 0.12, -4.4);
    pecas.add(mala);
    return poseLivre([-61, 0.9, -3.2], [-61, 3.2, 4.8]);
  },
  sentados: () => {
    // Todo mundo sentado (vidros transparentes): vovó na frente, amiguinhos atrás; casquinha em cima.
    const v = novoVeiculo('familia', -60, -1.1, Math.PI / 2, { corDaFamilia: COR });
    const tipos = ['gato', 'cachorro', 'coelho', 'pato'];
    tipos.forEach((tipo, i) => {
      const b = i === 0 ? vestirVovo(criarBichinho(tipo)) : vestirAmiguinho(criarBichinho(tipo), [0, 0xe8333a, 0x2f80ed, 0xf2b705][i]);
      const a = ASSENTOS_DA_FAMILIA[i];
      b.position.set(a.x, a.y - 0.14, a.z);
      b.scale.setScalar(0.46);
      v.add(b);
    });
    const c = criarCasquinha(0x6fd08c);
    c.position.set(0, 2.1, 0);
    v.add(c);
    return poseLivre([-60, 1.1, -1.1], [-60.8, 2.7, 4.4]);
  },
  ponte: () => {
    // Ponte fixa do oeste com a calçadinha nova: o carro da família na faixa da direita, indo ao sul.
    novoVeiculo('familia', -91.1, 14.2, Math.PI, { corDaFamilia: COR });
    return poseLivre([-90, 0.4, 15], [-96.5, 9.5, 7.5]);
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
