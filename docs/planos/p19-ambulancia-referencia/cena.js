/**
 * Referência de arte da P19 — Ambulância.
 *
 * ALVO VISUAL, não código de produção. Monta a cidade DE VERDADE do jogo (os módulos de
 * rael/passeio-na-cidade/, já com tudo da P18), tira a casa (13,5; −17,9) e põe o hospital no
 * lugar, mais a ambulância, a maca e o paciente de `pecas.js` nos lugares de `lugares.js`.
 *
 * Abrir com o servidor de desenvolvimento:
 *   npm run dev  →  http://localhost:5173/docs/planos/p19-ambulancia-referencia/?vista=<nome>
 * Vistas: ambulancia, veiculos-jogo, chamado, maca-casa, a-caminho, hospital, curado,
 *         hospital-perto, cidade, dodois, consultorio, miniatura
 * ?parado congela (é o que as capturas usam). Sem ?parado, as luzes piscam e as portas abrem
 * e fecham.
 */
import * as THREE from 'three';
import { carregarFonte, COR } from '../../../rael/passeio-na-cidade/cena/materiais.js';
import { criarRenderizador } from '../../../rael/passeio-na-cidade/cena/renderizador.js';
import { aplicarEstadoVisual, montarCidade } from '../../../rael/passeio-na-cidade/cena/cidade.js';
import { calcularPoseCamera } from '../../../rael/passeio-na-cidade/cena/camera.js';
import { criarVeiculo } from '../../../rael/passeio-na-cidade/cena/veiculos.js';
import { aguardarFiguras } from '../../../rael/passeio-na-cidade/cena/pecas-cidade.js';
import { DEFINICAO_DA_CIDADE, criarMapa } from '../../../rael/passeio-na-cidade/mapa.js';
import { CASAS_DAS_CAPTURAS, HOSPITAL, RECUO_DA_MACA, REMOVER_PARA_O_HOSPITAL } from './lugares.js';
import {
  abrirPortas, abrirPortasDoHospital, balaoComDesenho, criarAmbulancia, criarCoracao, criarHospital,
  criarMaca, criarPaciente, desenharCruz, piscarLuzesDaAmbulancia,
} from './pecas.js';

const parametros = new URLSearchParams(location.search);
const VISTA = parametros.get('vista') || 'chamado';
const PARADO = parametros.has('parado');
const DODOI_REF = ['galo', 'arranhao', 'febre'].includes(parametros.get('dodoi')) ? parametros.get('dodoi') : 'galo';
const BICHO_REF = ['cachorro', 'gato', 'coelho', 'pato'].includes(parametros.get('bicho')) ? parametros.get('bicho') : 'cachorro';

// ---------------------------------------------------------------- definição com o hospital
const perto = (a, b, d = 0.3) => Math.hypot(a.x - b.x, a.z - b.z) < d;
const lote21 = DEFINICAO_DA_CIDADE.lotes[HOSPITAL.quadra];
const definicao = {
  ...DEFINICAO_DA_CIDADE,
  lotes: {
    ...DEFINICAO_DA_CIDADE.lotes,
    [HOSPITAL.quadra]: {
      ...lote21,
      construcoes: lote21.construcoes.filter(c => !(c.tipo === HOSPITAL.substitui.tipo && perto(c, HOSPITAL.substitui))),
    },
  },
  remover: {
    arvores: [...DEFINICAO_DA_CIDADE.remover.arvores, ...REMOVER_PARA_O_HOSPITAL.arvores],
    postes: [...DEFINICAO_DA_CIDADE.remover.postes, ...REMOVER_PARA_O_HOSPITAL.postes],
  },
};
const mapa = criarMapa(definicao);

// ---------------------------------------------------------------- renderizador e cidade
await carregarFonte();
const canvas = document.createElement('canvas');
const conteiner = document.createElement('div');
conteiner.style.cssText = 'position:fixed;inset:0';
conteiner.appendChild(canvas);
document.body.prepend(conteiner);
const r = criarRenderizador(canvas, { qualidade: 'alta' });
const { cena, camera, posicionarSol } = r;
const cidade = montarCidade(mapa);
cena.add(cidade.raiz);
aplicarEstadoVisual(cidade, { sinal: 'verde', ponte: 1, portao: 1 });
cidade.dinamicos.carro.visible = false;
const pecasNovas = new THREE.Group();
cena.add(pecasNovas);
const animacoes = [];

// Hospital (fica em todas as vistas, como ficará no jogo).
const hospital = criarHospital(HOSPITAL);
hospital.position.set(HOSPITAL.x, 0.2, HOSPITAL.z);
hospital.rotation.y = HOSPITAL.rotacaoY;
pecasNovas.add(hospital);
hospital.updateMatrixWorld(true);
const entradaDoHospital = hospital.userData.entrada.clone().applyMatrix4(hospital.matrixWorld);

// ---------------------------------------------------------------- ajudantes
const ESCALA = 1.2;
const naRua = (x, z, direcao) => {
  const v = { sul: [0, 1], norte: [0, -1], leste: [1, 0], oeste: [-1, 0] }[direcao];
  const lado = { x: -v[1] * mapa.faixaDireita, z: v[0] * mapa.faixaDireita };
  return { x: x + lado.x, z: z + lado.z, rotacaoY: Math.atan2(-v[0], -v[1]) };
};
const novaAmbulancia = (x, z, rotacaoY) => {
  const a = criarAmbulancia();
  a.scale.setScalar(ESCALA);
  a.position.set(x, mapa.carroInicial.y, z);
  a.rotation.y = rotacaoY;
  pecasNovas.add(a);
  return a;
};
const ambulanciaNaRua = (x, z, direcao) => {
  const p = naRua(x, z, direcao);
  return novaAmbulancia(p.x, p.z, p.rotacaoY);
};
/** Ponto no chão onde a maca desce, já no mundo. */
const saidaDaMaca = ambulancia => {
  ambulancia.updateMatrixWorld(true);
  return ambulancia.userData.saidaMaca.clone().applyMatrix4(ambulancia.matrixWorld);
};
/** Maca com paciente sentado; `olhando` = rotacaoY da maca (cabeceira em −z do modelo). */
/** Escalas na rua (decididas pelas capturas: menores que isso, o paciente some na tela). */
const ESCALA_MACA = 1.2;
const ESCALA_PACIENTE_NA_MACA = 1.1;
const ESCALA_PACIENTE_EM_PE = 1.5;
const macaComPaciente = (x, z, rotacaoY, bicho = 'coelho', estado = null) => {
  const maca = criarMaca();
  maca.scale.setScalar(ESCALA_MACA);
  maca.position.set(x, 0.2, z);
  maca.rotation.y = rotacaoY;
  pecasNovas.add(maca);
  const paciente = criarPaciente(bicho, estado);
  paciente.scale.setScalar(ESCALA_PACIENTE_NA_MACA);
  const assento = maca.userData.assento.clone().multiplyScalar(ESCALA_MACA)
    .applyMatrix4(new THREE.Matrix4().makeRotationY(rotacaoY));
  paciente.position.set(x + assento.x, 0.2 + assento.y, z + assento.z);
  // Regra (como o dino e os bichinhos do ponto): o paciente olha para a câmera, nunca de costas.
  paciente.rotation.y = 0;
  pecasNovas.add(paciente);
  return { maca, paciente };
};
const balaoDeSocorro = (x, y, z) => {
  const balao = balaoComDesenho((ctx, t) => desenharCruz(ctx, t), 2.2);
  balao.position.set(x, y, z);
  pecasNovas.add(balao);
  return balao;
};
function poseDoJogoEm(x, z) {
  const pose = calcularPoseCamera({
    vista: 'jogo', mapa, carro: { x, y: mapa.carroInicial.y, z }, larguraTela: window.innerWidth, alturaTela: window.innerHeight,
  });
  return {
    foco: new THREE.Vector3(pose.foco.x, pose.foco.y, pose.foco.z),
    posicao: new THREE.Vector3(pose.posicao.x, pose.posicao.y, pose.posicao.z),
  };
}
const poseLivre = (foco, posicao) => ({ foco: new THREE.Vector3(...foco), posicao: new THREE.Vector3(...posicao) });
const luzesLigadas = ambulancia => {
  piscarLuzesDaAmbulancia(ambulancia, 0.05);
  animacoes.push(t => piscarLuzesDaAmbulancia(ambulancia, t));
};

/**
 * Parada pela TRASEIRA com recuo (seção 1.3 do plano): a ambulância para com as portas de trás
 * 1,5 m depois do paciente, para a maca descer, virar e ir reto até ele. Assim o paciente fica
 * fora de trás da ambulância (atrás dela, a câmera não o veria).
 * Indo para o leste, a traseira olha para o oeste: centro = paciente.x + 1,5 + traseira.
 */
const TRASEIRA = 2.58; // 2,03 m do modelo × 1,2 + 0,15 de folga (Apêndice B do plano)
const xParaParar = (xDoPaciente, direcao) => (direcao === 'leste'
  ? xDoPaciente + RECUO_DA_MACA + TRASEIRA
  : xDoPaciente - RECUO_DA_MACA - TRASEIRA);

// ---------------------------------------------------------------- vistas
const VISTAS = {
  ambulancia: () => {
    // De perto, no gramado do parque: de frente (3/4) e de trás com as portas abertas e a maca.
    const frente = novaAmbulancia(31.2, 39.6, 0.55);
    luzesLigadas(frente);
    const tras = novaAmbulancia(23.6, 40.2, Math.PI + 0.55);
    abrirPortas(tras, 1);
    luzesLigadas(tras);
    const saida = saidaDaMaca(tras);
    macaComPaciente(saida.x - 0.4, saida.z - 0.6, 0.55 + Math.PI / 2);
    return poseLivre([26.4, 1.1, 38.8], [26.4, 7.6, 25.4]);
  },
  'veiculos-jogo': () => {
    // Os 6 veículos lado a lado na câmera do jogo (para comparar o tamanho na tela).
    // +x = esquerda da tela. Ordem (esq → dir): carrinho, bombeiros, polícia, betoneira, tanque, ambulância.
    const z = 39;
    const lista = ['carro', 'bombeiros', 'policia', 'betoneira', 'tanque'];
    lista.forEach((tipo, i) => {
      const v = criarVeiculo(tipo);
      v.scale.setScalar(ESCALA);
      v.position.set(38.5 - i * 4.5, mapa.carroInicial.y, z);
      v.rotation.y = 0.5;
      pecasNovas.add(v);
    });
    const amb = novaAmbulancia(38.5 - 5 * 4.5, z, 0.5);
    luzesLigadas(amb);
    const pose = poseDoJogoEm(27.25, z - 6.5);
    return pose;
  },
  chamado: () => {
    // O chamado: o coelho espera na porta da casa (−9; −17,9) com o balão da cruz; a ambulância
    // vem pela rua z = −22, para o leste (faixa sul, a que fica à vista), luzes ligadas.
    const casa = CASAS_DAS_CAPTURAS.chamado;
    const paciente = criarPaciente('coelho');
    paciente.scale.setScalar(ESCALA_PACIENTE_EM_PE);
    paciente.position.set(casa.paciente.x, 0.2, casa.paciente.z);
    pecasNovas.add(paciente);
    balaoDeSocorro(casa.paciente.x + 0.15, 3.45, casa.paciente.z);
    const amb = ambulanciaNaRua(-19, -22, 'leste');
    luzesLigadas(amb);
    return poseDoJogoEm(amb.position.x + 3, amb.position.z);
  },
  'maca-casa': () => {
    // Ação, passo 2: portas abertas, a maca encostada na porta da casa e o coelho subindo.
    const casa = CASAS_DAS_CAPTURAS.chamado;
    const amb = ambulanciaNaRua(xParaParar(casa.paciente.x, 'leste'), -22, 'leste');
    abrirPortas(amb, 1);
    luzesLigadas(amb);
    // A maca saiu, virou e encostou no paciente, que já sentou nela.
    macaComPaciente(casa.paciente.x, casa.paciente.z - 0.55, Math.PI);
    return poseDoJogoEm(amb.position.x, amb.position.z);
  },
  'a-caminho': () => {
    // A caminho do hospital: ambulância fechada, luzes ligadas, na rua z = −22 indo para o leste,
    // com o hospital à frente (à esquerda da tela).
    const amb = ambulanciaNaRua(1.5, -22, 'leste');
    luzesLigadas(amb);
    return poseDoJogoEm(amb.position.x + 2, amb.position.z);
  },
  hospital: () => {
    // Chegada: traseira na frente da entrada, portas abertas, a maca indo para a porta de vidro.
    const amb = ambulanciaNaRua(xParaParar(entradaDoHospital.x, 'leste'), -22, 'leste');
    abrirPortas(amb, 1);
    luzesLigadas(amb);
    abrirPortasDoHospital(hospital, 0.6);
    macaComPaciente(entradaDoHospital.x, entradaDoHospital.z - 1.6, Math.PI);
    return poseDoJogoEm(amb.position.x - 2.5, amb.position.z);
  },
  curado: () => {
    // O coelho sai do hospital curado (com o curativo na testa), pulando, com um coração em cima.
    const amb = ambulanciaNaRua(xParaParar(entradaDoHospital.x, 'leste'), -22, 'leste');
    abrirPortas(amb, 0);
    abrirPortasDoHospital(hospital, 1);
    const paciente = criarPaciente('coelho', 'curativo');
    paciente.scale.setScalar(ESCALA_PACIENTE_EM_PE);
    // Fora da marquise (embaixo dela a câmera não o vê): na calçada, 2,4 m a oeste da entrada.
    paciente.position.set(entradaDoHospital.x - 2.4, 0.2 + 0.35, entradaDoHospital.z - 1.25);
    pecasNovas.add(paciente);
    // Acima das orelhas: mais baixo, o coração se mistura com a cabeça do coelho.
    const coracao = criarCoracao(1.4);
    coracao.position.set(paciente.position.x, paciente.position.y + 2.95, paciente.position.z);
    pecasNovas.add(coracao);
    return poseDoJogoEm(amb.position.x - 2.5, amb.position.z);
  },
  'hospital-perto': () => {
    // A fachada de perto, de onde o Diego confere os detalhes (não é a câmera do jogo).
    const amb = ambulanciaNaRua(xParaParar(entradaDoHospital.x, 'leste'), -22, 'leste');
    luzesLigadas(amb);
    return poseLivre([HOSPITAL.x, 3.2, HOSPITAL.z + 1], [HOSPITAL.x - 3, 9.5, HOSPITAL.z - 15]);
  },
  cidade: () => {
    // A cidade inteira, para ver o hospital no conjunto (compare com p18-referencia/capturas/cidade.png).
    const amb = ambulanciaNaRua(-15, -22, 'leste');
    luzesLigadas(amb);
    // Mesma câmera da vista `cidade` da P18.
    return poseLivre([0, 0, -4], [0, 86, -70]);
  },
  dodois: () => {
    // Fase B: os três dodóis (em cima) e os três curados (embaixo), de perto.
    // Esquerda → direita na tela: galo/gelo (cachorro), arranhão/curativo (gato), febre/coração (pato).
    const linha = [['cachorro', 'galo', 'gelo'], ['gato', 'arranhao', 'curativo'], ['pato', 'febre', 'coracao']];
    linha.forEach(([bicho, dodoi, curado], i) => {
      const x = 31.5 - i * 3.4;
      const doente = criarPaciente(bicho, dodoi);
      doente.position.set(x, 0.2, 39.2);
      doente.scale.setScalar(1.3);
      pecasNovas.add(doente);
      const bom = criarPaciente(bicho, curado === 'coracao' ? null : curado);
      bom.position.set(x, 0.2, 35.4);
      bom.scale.setScalar(1.3);
      pecasNovas.add(bom);
      if (curado === 'coracao') {
        const c = criarCoracao(0.7);
        c.position.set(x, 2.25, 35.4);
        pecasNovas.add(c);
      }
    });
    return poseLivre([28.1, 1.0, 37.2], [28.1, 6.2, 27.2]);
  },
  consultorio: () => {
    // Fase B: a maca já entrou; a tela mostra o cartão do consultório (HTML, em index.html)
    // por cima da cidade, que fica escurecida.
    const amb = ambulanciaNaRua(xParaParar(entradaDoHospital.x, 'leste'), -22, 'leste');
    abrirPortas(amb, 1);
    luzesLigadas(amb);
    abrirPortasDoHospital(hospital, 1);
    const el = document.getElementById('consultorio');
    const pac = el.querySelector('.consultorio__paciente');
    const img = pac.querySelector('img');
    img.src = `/figuras/${BICHO_REF}.svg`;
    pac.dataset.bicho = BICHO_REF;
    pac.className = `consultorio__paciente consultorio__dodoi--${DODOI_REF}`;
    const perguntas = {
      galo: 'O que ajuda o galo?',
      arranhao: 'O que ajuda o machucado?',
      febre: 'O que ajuda na febre?',
    };
    el.querySelector('.consultorio__pergunta').textContent = perguntas[DODOI_REF];
    el.hidden = false;
    return poseDoJogoEm(amb.position.x - 2.5, amb.position.z);
  },
  miniatura: () => {
    // Miniatura do cartão do convite (480×320, fundo do cartão), como as 5 que já existem.
    cidade.raiz.visible = false;
    hospital.visible = false;
    cena.background = new THREE.Color('#fff6d6');
    cena.fog = null;
    const v = criarAmbulancia();
    v.scale.setScalar(ESCALA);
    v.rotation.y = 0.55;
    pecasNovas.add(v);
    piscarLuzesDaAmbulancia(v, 0.05);
    return poseLivre([0, 1.25, 0], [0, 3.9, -8.7]);
  },
};

const montarVista = VISTAS[VISTA] || VISTAS.chamado;
const pose = montarVista();
function enquadrar() {
  camera.position.copy(pose.posicao);
  camera.lookAt(pose.foco);
  posicionarSol(pose.foco);
  const distancia = pose.posicao.distanceTo(pose.foco);
  if (cena.fog) {
    const escala = Math.max(1, distancia / 80);
    cena.fog.near = 55 * escala;
    cena.fog.far = 110 * escala;
  }
  camera.far = Math.max(200, distancia + 160);
  camera.updateProjectionMatrix();
}
r.definirAoRedimensionar(() => enquadrar());
r.redimensionar();
enquadrar();

await aguardarFiguras();
window.__cena = { renderer: r.renderer, mapa, hospital };
if (PARADO) {
  r.desenharUmQuadro(() => {});
  requestAnimationFrame(() => {
    r.desenharUmQuadro(() => {});
    document.title = 'pronto';
  });
} else {
  r.iniciar((_dt, t) => { animacoes.forEach(f => f(t)); });
}
void COR;
