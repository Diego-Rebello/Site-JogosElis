/**
 * Referência de arte da P18 — Veículos de Trabalho, Cidade Viva e Parque do Dino.
 *
 * ALVO VISUAL, não código de produção. Monta a cidade DE VERDADE do jogo (os módulos de
 * rael/passeio-na-cidade/) e põe por cima as peças novas de `pecas-novas.js` nos lugares de
 * `lugares.js`. Serve para o Diego aprovar e para o executor comparar o jogo com as capturas.
 *
 * Abrir com o servidor de desenvolvimento:
 *   npm run dev  →  http://localhost:5173/docs/planos/p18-referencia/?vista=<nome>
 * Vistas: cidade, pizzaria, padaria, bichos, bichos-jogo, carro, poca, lava, lava-jogo,
 *         estrelas, dino, dino-jogo, lanche, esconde, ninho, musica, parque,
 *         veiculos, veiculos-jogo, incendio, policia, guaxinim, obra, obra-etapas, combustivel, buraco
 * ?parado congela (é o que as capturas usam). Sem ?parado, as coisas giram e piscam.
 */
import * as THREE from 'three';
import { carregarFonte } from '../../../rael/passeio-na-cidade/cena/materiais.js';
import { criarRenderizador } from '../../../rael/passeio-na-cidade/cena/renderizador.js';
import { aplicarEstadoVisual, montarCidade } from '../../../rael/passeio-na-cidade/cena/cidade.js';
import { calcularPoseCamera } from '../../../rael/passeio-na-cidade/cena/camera.js';
import { criarCarrinho, criarDino } from '../../../rael/passeio-na-cidade/cena/pecas.js';
import { COR } from '../../../rael/passeio-na-cidade/cena/materiais.js';
import { DEFINICAO_DA_CIDADE, criarMapa } from '../../../rael/passeio-na-cidade/mapa.js';
import {
  ESTRELAS, LAVA_RAPIDO, LOJAS, PARQUE_DO_DINO, POCAS, PONTOS, REMOVER,
} from './lugares.js';
import {
  COR_NOVA, ESCALA_ITEM_NO_CARRO, abrirBocaDoDino, criarChaoDaEstacao, balaoDePensamento, criarAcessoriosDoCarro, criarArvoreDeFrutas,
  criarBichinho, criarCesta, criarDinoNovo, criarEsconderijo, criarEstrela, criarFruta,
  criarItem, criarLavaRapido, criarLoja, criarNinho, criarOndaDeSom, criarOvo, criarPocaDeLama,
  criarPontoDeOnibus, criarSurpresa, figurasCarregando,
} from './pecas-novas.js';
import {
  COR_VEICULO, criarBetoneira, criarBuracoNaRua, criarCaminhaoDeBombeiros, criarCaminhaoTanque,
  criarCarroDePolicia, criarCarroSemCombustivel, criarFogo, criarGuaxinim, criarJatoDeAgua, criarObra,
  definirEtapaDaObra, desenharBombaDeCombustivel, piscarLuzes, posicionarJato,
} from './veiculos.js';

const parametros = new URLSearchParams(location.search);
const VISTA = parametros.get('vista') || 'cidade';
const PARADO = parametros.has('parado');

// ---------------------------------------------------------------- definição com as mudanças
const perto = (a, b, d = 0.3) => Math.hypot(a.x - b.x, a.z - b.z) < d;
const lotes = {};
for (const [chave, conteudo] of Object.entries(DEFINICAO_DA_CIDADE.lotes)) {
  lotes[chave] = {
    construcoes: conteudo.construcoes.filter(c => !LOJAS.some(l => l.substitui.tipo === c.tipo && perto(c, l.substitui)))
      // Vista "obra": o prédio do lote obra-3 sai (no jogo ele fica fora da junção e só é escondido).
      .filter(c => !(VISTA === 'obra' && c.tipo === 'predio' && perto(c, { x: 33.9, z: -17.9 }))),
    arvores: conteudo.arvores.filter(a => !REMOVER.arvores.some(r => perto(a, r))),
    postes: conteudo.postes.filter(p => !REMOVER.postes.some(r => perto(p, r))),
  };
}
const arvoresDoParque = DEFINICAO_DA_CIDADE.parque.arvores.map(a => {
  const mover = PARQUE_DO_DINO.moverArvoresDoParque.find(m => perto(a, m.de));
  return mover ? { ...a, x: mover.para.x, z: mover.para.z } : a;
});
const definicao = {
  ...DEFINICAO_DA_CIDADE,
  lotes,
  parque: { ...DEFINICAO_DA_CIDADE.parque, arvores: arvoresDoParque },
};
const mapa = criarMapa(definicao);

// ---------------------------------------------------------------- renderizador e cidade
await carregarFonte();
const canvas = document.createElement('canvas');
const conteiner = document.createElement('div');
conteiner.style.cssText = 'position:fixed;inset:0';
conteiner.appendChild(canvas);
document.body.appendChild(conteiner);
const r = criarRenderizador(canvas, { qualidade: 'alta' });
const { cena, camera, posicionarSol } = r;
const cidade = montarCidade(mapa);
cena.add(cidade.raiz);
aplicarEstadoVisual(cidade, { sinal: 'verde', ponte: 1, portao: 1 });
const pecasNovas = new THREE.Group();
cena.add(pecasNovas);
const animar = [];

// O dino antigo sai: o novo fica em cada estação.
cidade.dinamicos.dino.visible = false;

// ---------------------------------------------------------------- lojas
const lojas = new Map();
for (const loja of LOJAS) {
  const peca = criarLoja(loja);
  peca.position.set(loja.x, 0.18, loja.z);
  peca.rotation.y = loja.rotacaoY - Math.PI; // a fábrica cresce para +z com a frente em −z
  pecasNovas.add(peca);
  lojas.set(loja.loja, peca);
}

// ---------------------------------------------------------------- pontos de ônibus e bichinhos
const bichosNoPonto = { 'ponto-a': ['cachorro', 'pizza.svg'], 'ponto-b': ['gato', 'bolo.svg'] };
for (const ponto of PONTOS) {
  const peca = criarPontoDeOnibus();
  peca.position.set(ponto.x, 0.18, ponto.z);
  peca.rotation.y = ponto.rotacaoY - Math.PI;
  pecasNovas.add(peca);
  const [tipo, destino] = bichosNoPonto[ponto.id];
  const bicho = criarBichinho(tipo);
  const assento = peca.userData.assento.clone().applyMatrix4(new THREE.Matrix4().makeRotationY(peca.rotation.y));
  bicho.position.set(ponto.x + assento.x, 0.18 + assento.y, ponto.z + assento.z);
  // Regra: parado, o bichinho fica de frente para a câmera (como o dino).
  bicho.rotation.y = 0;
  pecasNovas.add(bicho);
  const pensamento = balaoDePensamento(destino);
  pensamento.position.set(bicho.position.x + 0.2, bicho.position.y + 2.35, bicho.position.z);
  pecasNovas.add(pensamento);
}

// ---------------------------------------------------------------- lava-rápido, poças, estrelas
const lava = criarLavaRapido({ larguraRua: mapa.meiaRua * 2 });
lava.position.set(LAVA_RAPIDO.x, 0.06, LAVA_RAPIDO.z);
lava.rotation.y = LAVA_RAPIDO.rotacaoY;
// A rua x = −22 corre de norte a sul: o pórtico atravessa a rua no sentido leste–oeste.
pecasNovas.add(lava);
animar.push(t => {
  for (const escova of lava.userData.escovas) escova.rotation.y = t * 6;
});
for (const poca of POCAS) {
  const peca = criarPocaDeLama(poca.raio);
  peca.position.set(poca.x, 0.06, poca.z);
  pecasNovas.add(peca);
}
const estrelas = [];
for (const grupo of ESTRELAS) {
  grupo.pontos.forEach((p, i) => {
    const estrela = criarEstrela();
    estrela.position.set(p.x, 1.3, p.z);
    estrela.userData.sombra.position.y = -1.22;
    estrela.userData.estrela.rotation.y = 0;
    pecasNovas.add(estrela);
    estrelas.push(estrela);
  });
}
animar.push(t => {
  estrelas.forEach((e, i) => {
    // Balança (±0,5 rad) em vez de girar inteira: de lado, a estrela vira um risco.
    e.userData.estrela.rotation.y = Math.sin(t * 2.2 + i) * 0.5;
    e.position.y = 1.3 + Math.sin(t * 3 + i) * 0.08;
  });
});

// ---------------------------------------------------------------- parque do dino
const est = PARQUE_DO_DINO.estacoes;
const dinos = [];
const novoDino = (pos, opcoes) => {
  const d = criarDinoNovo(opcoes);
  d.position.set(pos.x, pos.y ?? 0.2, pos.z);
  d.rotation.y = pos.rotacaoY ?? 0;
  pecasNovas.add(d);
  dinos.push(d);
  return d;
};

// Chão de cada estação (terra, areia, feno).
for (const nome of ['lanche', 'esconde', 'ninho']) {
  const c = est[nome].chao;
  const chao = criarChaoDaEstacao(c);
  chao.position.set(c.x, 0.2, c.z);
  pecasNovas.add(chao);
}

// Lanche: árvore, frutas, cesta e dino de boca aberta esperando a maçã.
const arvoreFrutas = criarArvoreDeFrutas();
arvoreFrutas.position.set(est.lanche.arvore.x, 0.2, est.lanche.arvore.z);
pecasNovas.add(arvoreFrutas);
const tiposFrutas = ['maca', 'banana', 'maca', 'uva', 'maca', 'banana'];
est.lanche.frutas.forEach((f, i) => {
  const fruta = criarFruta(tiposFrutas[i]);
  fruta.position.set(f.x, f.y + 0.2, f.z);
  pecasNovas.add(fruta);
});
const cesta = criarCesta();
cesta.position.set(est.lanche.cesta.x, 0.2, est.lanche.cesta.z);
pecasNovas.add(cesta);
const dinoLanche = novoDino(est.lanche.dino);
abrirBocaDoDino(dinoLanche, 1);
dinoLanche.userData.cabeca.rotation.x = 0.3;
const macaCaindo = criarFruta('maca');
macaCaindo.position.set(est.lanche.dino.x + 0.35, 3.3, est.lanche.dino.z - 0.75);
pecasNovas.add(macaCaindo);

// Esconde-esconde: quatro esconderijos; o dino agachado atrás do arbusto, rabo de fora.
for (const e of est.esconde.esconderijos) {
  const peca = criarEsconderijo(e.tipo);
  peca.position.set(e.x, 0.2, e.z);
  pecasNovas.add(peca);
}
const arbusto = est.esconde.esconderijos[0];
// Agachado atrás do arbusto, virado para o leste: o rabo sai pelo lado oeste (direita da tela).
const dinoEscondido = novoDino({ x: arbusto.x - 0.6, z: arbusto.z + 1.15, rotacaoY: -Math.PI / 2 - 0.3 });
dinoEscondido.userData.corpo.scale.set(1, 0.62, 1);
const surpresa = criarSurpresa('sapo.svg');
const casinha = est.esconde.esconderijos[2];
surpresa.position.set(casinha.x, 3.4, casinha.z - 0.6);
pecasNovas.add(surpresa);

// Ninhos: dois ovos em cada; no amarelo, um chocou e saiu um filhote.
const corDoNinho = { vermelho: COR_NOVA.vermelho, azul: COR_NOVA.azul, amarelo: COR_NOVA.amarelo };
for (const n of est.ninho.ninhos) {
  const ninho = criarNinho(corDoNinho[n.cor]);
  ninho.position.set(n.x, 0.2, n.z);
  pecasNovas.add(ninho);
  const ovos = n.cor === 'amarelo' ? [-0.28] : [-0.28, 0.28];
  for (const dx of ovos) {
    const ovo = criarOvo(corDoNinho[n.cor]);
    ovo.position.set(n.x + dx, 0.2 + ninho.userData.alturaDentro, n.z);
    ovo.rotation.z = dx * 0.6;
    pecasNovas.add(ovo);
  }
  if (n.cor === 'amarelo') {
    const filhote = novoDino({ x: n.x + 0.3, y: 0.2 + ninho.userData.alturaDentro, z: n.z }, { cor: 0xffc23a, corClara: 0xffe08a, escala: 0.42 });
    filhote.rotation.y = 0.2;
    const casca = criarOvo(corDoNinho.amarelo);
    casca.userData.baixo.visible = true;
    casca.userData.cima.position.set(0.25, 0.45, 0);
    casca.userData.cima.rotation.z = -0.9;
    casca.position.set(n.x + 0.3, 0.2 + ninho.userData.alturaDentro - 0.2, n.z + 0.05);
    pecasNovas.add(casca);
  }
}
for (const [dx, dz, cor] of [[0, 0, 'azul'], [0.55, 0.2, 'vermelho'], [-0.5, 0.25, 'amarelo']]) {
  const ovo = criarOvo(corDoNinho[cor]);
  ovo.position.set(est.ninho.monteDeOvos.x + dx, 0.2, est.ninho.monteDeOvos.z + dz);
  pecasNovas.add(ovo);
}
const dinoNinho = novoDino(est.ninho.dino);
const ovoNasMaos = criarOvo(COR_NOVA.azul);
ovoNasMaos.position.set(est.ninho.dino.x - 0.45, 0.72, est.ninho.dino.z - 0.85);
pecasNovas.add(ovoNasMaos);

// Música: o dino em cima do bloco 3; o bloco 2 aceso com a onda de som.
const blocoMusica = cidade.dinamicos.blocos.find(b => b.userData.numero === 3);
const dinoMusica = novoDino({
  x: blocoMusica.position.x, y: 0.2 + blocoMusica.userData.altura, z: blocoMusica.position.z,
});
dinoMusica.userData.bracos.forEach((b, i) => { b.rotation.x = -1.1 + i * 0.3; });
const blocoAceso = cidade.dinamicos.blocos.find(b => b.userData.numero === 2);
blocoAceso.traverse(o => {
  if (o.isMesh && o.material?.emissive) {
    o.material = o.material.clone();
    o.material.emissive.setHex(0xff8a1f);
    o.material.emissiveIntensity = 0.55;
  }
});
const onda = criarOndaDeSom(0xff8a1f);
onda.position.set(blocoAceso.position.x, 0.2 + blocoAceso.userData.altura + 0.35, blocoAceso.position.z);
onda.scale.setScalar(1.25);
pecasNovas.add(onda);

// Pulos: o dino em casa (perto dos blocos), parado, de frente para a câmera.
const dinoCasa = novoDino(est.pulos.dino);

// ---------------------------------------------------------------- carrinho(s)
const carro = cidade.dinamicos.carro;
const acessorios = criarAcessoriosDoCarro();
carro.add(acessorios);
const vagas = acessorios.userData.vagas;
const pousarNoCarro = (peca, vaga) => {
  peca.position.copy(vaga);
  peca.scale.setScalar(ESCALA_ITEM_NO_CARRO);
  carro.add(peca);
};
const colocarCarro = (x, z, direcao) => {
  const v = { sul: [0, 1], norte: [0, -1], leste: [1, 0], oeste: [-1, 0] }[direcao];
  const lado = { x: -v[1] * mapa.faixaDireita, z: v[0] * mapa.faixaDireita };
  carro.position.set(x + lado.x, mapa.carroInicial.y, z + lado.z);
  carro.rotation.y = Math.atan2(-v[0], -v[1]);
};


// ---------------------------------------------------------------- Fase B: veículos de trabalho
const veiculosNaCena = [];
const novoVeiculo = (criar, x, z, rotacaoY = 0) => {
  const v = criar();
  v.scale.setScalar(1.2);
  v.position.set(x, mapa.carroInicial.y, z);
  v.rotation.y = rotacaoY;
  pecasNovas.add(v);
  veiculosNaCena.push(v);
  return v;
};
const naRua = (x, z, direcao) => {
  const v = { sul: [0, 1], norte: [0, -1], leste: [1, 0], oeste: [-1, 0] }[direcao];
  const lado = { x: -v[1] * mapa.faixaDireita, z: v[0] * mapa.faixaDireita };
  return { x: x + lado.x, z: z + lado.z, rotacaoY: Math.atan2(-v[0], -v[1]) };
};
const veiculoNaRua = (criar, x, z, direcao) => {
  const p = naRua(x, z, direcao);
  return novoVeiculo(criar, p.x, p.z, p.rotacaoY);
};
const tirarCarroDeCena = () => { carro.visible = false; };
function poseDoJogoEm(x, z) {
  const pose = calcularPoseCamera({
    vista: 'jogo', mapa, carro: { x, y: mapa.carroInicial.y, z }, larguraTela: window.innerWidth, alturaTela: window.innerHeight,
  });
  return {
    foco: new THREE.Vector3(pose.foco.x, pose.foco.y, pose.foco.z),
    posicao: new THREE.Vector3(pose.posicao.x, pose.posicao.y, pose.posicao.z),
  };
}
const filaDeVeiculos = z => {
  // +x = esquerda da tela. Ordem na tela (esq → dir): carrinho, bombeiros, polícia, betoneira, tanque.
  const azul = novoVeiculo(() => criarCarrinho(COR.carro), 36, z, 0.5);
  void azul;
  novoVeiculo(criarCaminhaoDeBombeiros, 31.5, z, 0.5);
  novoVeiculo(criarCarroDePolicia, 27, z, 0.5);
  novoVeiculo(criarBetoneira, 22.5, z, 0.5);
  novoVeiculo(criarCaminhaoTanque, 18, z, 0.5);
};
function balaoDesenhado(desenhar, tamanho = 1.2) {
  const tela = document.createElement('canvas');
  tela.width = 256;
  tela.height = 256;
  const c = tela.getContext('2d');
  c.fillStyle = '#8a96a8';
  c.beginPath(); c.arc(128, 128, 124, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ffffff';
  c.beginPath(); c.arc(128, 128, 104, 0, Math.PI * 2); c.fill();
  c.translate(128 - 80, 128 - 80);
  desenhar(c, 160);
  const textura = new THREE.CanvasTexture(tela);
  textura.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  const placa = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura, depthWrite: false }));
  placa.scale.set(tamanho, tamanho, 1);
  placa.renderOrder = 5;
  g.add(placa);
  for (const [x, y, r] of [[0.28, -0.8, 0.15], [0.42, -1.08, 0.09]]) {
    const b = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffffff, depthWrite: false }));
    b.scale.set(r * 2, r * 2, 1);
    b.position.set(x, y, 0);
    g.add(b);
  }
  return g;
}
const animacoesDaVista = [];

// ---------------------------------------------------------------- vistas
const direcaoJogo = new THREE.Vector3(0, 27, -23).normalize();
function poseEnquadrando(pontos, { alturaMinima = 12, margem = 1.6, y = 0.6 } = {}) {
  const largura = window.innerWidth;
  const altura = window.innerHeight;
  const aspecto = largura / altura;
  const meia = Math.tan((camera.fov * Math.PI) / 360);
  const xs = pontos.map(p => p.x);
  const zs = pontos.map(p => p.z);
  const xMin = Math.min(...xs) - margem;
  const xMax = Math.max(...xs) + margem;
  const zMin = Math.min(...zs) - margem;
  const zMax = Math.max(...zs) + margem;
  const alturaVisivel = Math.max(alturaMinima, (zMax - zMin) * direcaoJogo.y + 6);
  const distancia = Math.max((xMax - xMin) / (2 * meia * aspecto), alturaVisivel / (2 * meia));
  const foco = new THREE.Vector3((xMin + xMax) / 2, y, (zMin + zMax) / 2);
  return { foco, posicao: foco.clone().addScaledVector(direcaoJogo, distancia) };
}
function poseDoJogo() {
  const pose = calcularPoseCamera({
    vista: 'jogo', mapa, carro: carro.position, larguraTela: window.innerWidth, alturaTela: window.innerHeight,
  });
  return {
    foco: new THREE.Vector3(pose.foco.x, pose.foco.y, pose.foco.z),
    posicao: new THREE.Vector3(pose.posicao.x, pose.posicao.y, pose.posicao.z),
  };
}
const poseLivre = (foco, posicao) => ({ foco: new THREE.Vector3(...foco), posicao: new THREE.Vector3(...posicao) });

const VISTAS = {
  cidade: () => {
    colocarCarro(0, -7.5, 'sul');
    return poseLivre([0, 0, -4], [0, 86, -70]);
  },
  pizzaria: () => {
    colocarCarro(2.5, -22, 'leste');
    pousarNoCarro(criarItem('pizza'), vagas[0]);
    return poseDoJogo();
  },
  padaria: () => {
    colocarCarro(25.5, 0, 'leste');
    pousarNoCarro(criarItem('pao'), vagas[0]);
    pousarNoCarro(criarItem('bolo'), vagas[1]);
    return poseDoJogo();
  },
  'bichos-jogo': () => {
    colocarCarro(22, -6.5, 'norte');
    return poseDoJogo();
  },
  bichos: () => {
    // Os quatro bichinhos lado a lado na calçada, para comparar de perto.
    const fila = ['cachorro', 'gato', 'coelho', 'pato'];
    const destinos = ['pizza.svg', 'bolo.svg', 'maca.svg', 'pao.svg'];
    fila.forEach((tipo, i) => {
      const b = criarBichinho(tipo);
      b.position.set(-16.2 + i * 1.5, 0.18, -19.2);
      pecasNovas.add(b);
      const p = balaoDePensamento(destinos[i], 1.1);
      p.position.set(b.position.x + 0.15, 2.3, -19.2);
      pecasNovas.add(p);
    });
    colocarCarro(30, -22, 'leste');
    return poseLivre([-13.95, 0.9, -19.4], [-13.95, 6.2, -26.6]);
  },
  carro: () => {
    // Carro limpo com bagageiro cheio e passageiro (coelho) no teto solar; ao lado, um carro sujo.
    colocarCarro(0, -12, 'sul');
    carro.rotation.y = Math.PI * 0.82;
    pousarNoCarro(criarItem('frutas'), vagas[0]);
    acessorios.userData.tetoSolar.visible = true;
    const coelho = criarBichinho('coelho');
    coelho.position.copy(acessorios.userData.assentoPassageiro);
    coelho.scale.setScalar(0.85);
    carro.add(coelho);
    const sujo = criarCarrinho(COR.carro);
    sujo.scale.setScalar(1.2);
    const lamaSujo = criarAcessoriosDoCarro();
    lamaSujo.userData.lama.visible = true;
    sujo.add(lamaSujo);
    sujo.position.set(3.6, mapa.carroInicial.y, -12.6);
    sujo.rotation.y = Math.PI * 1.15;
    pecasNovas.add(sujo);
    return poseLivre([1.8, 0.8, -12.2], [-3.2, 5.4, -19.6]);
  },
  poca: () => {
    colocarCarro(22, -2.6, 'sul');
    acessorios.userData.lama.visible = true;
    return poseDoJogo();
  },
  lava: () => {
    colocarCarro(LAVA_RAPIDO.x, LAVA_RAPIDO.z, 'sul');
    acessorios.userData.lama.visible = false;
    return poseLivre([LAVA_RAPIDO.x, 1.4, LAVA_RAPIDO.z], [LAVA_RAPIDO.x + 4.5, 8.5, LAVA_RAPIDO.z - 11]);
  },
  'lava-jogo': () => {
    colocarCarro(LAVA_RAPIDO.x, LAVA_RAPIDO.z, 'sul');
    acessorios.userData.lama.visible = true;
    return poseDoJogo();
  },
  estrelas: () => {
    colocarCarro(23, -22, 'leste');
    return poseDoJogo();
  },
  dino: () => {
    // Novo (esquerda da tela = +x) e antigo (direita) lado a lado, de frente.
    const antigo = criarDino();
    antigo.position.set(26, 0.2, 38);
    pecasNovas.add(antigo);
    novoDino({ x: 29.2, z: 38, rotacaoY: 0.5 });
    novoDino({ x: 31.6, z: 37.2, rotacaoY: 0 });
    novoDino({ x: 33.6, z: 37.6, rotacaoY: 0.4 }, { cor: 0x5aa8ff, corClara: 0xa8d4ff, escala: 0.45 });
    return poseLivre([29.8, 1.1, 38], [29.8, 5.2, 28.6]);
  },
  'dino-jogo': () => {
    // Antigo e novo lado a lado, na câmera do jogo (a mesma dos pulos).
    const antigo = criarDino();
    antigo.position.set(26, 0.2, 38);
    pecasNovas.add(antigo);
    novoDino({ x: 29.2, z: 38, rotacaoY: 0.5 });
    novoDino({ x: 31.6, z: 37.2, rotacaoY: 0 });
    novoDino({ x: 33.6, z: 37.6, rotacaoY: 0.4 }, { cor: 0x5aa8ff, corClara: 0xa8d4ff, escala: 0.45 });
    return poseEnquadrando([{ x: 24, z: 36 }, { x: 35.5, z: 40 }], { alturaMinima: 12 });
  },
  lanche: () => {
    colocarCarro(0, 23, 'sul');
    const pts = [est.lanche.arvore, est.lanche.dino, est.lanche.cesta, ...est.lanche.frutas];
    return poseEnquadrando(pts, { alturaMinima: 11 });
  },
  esconde: () => {
    colocarCarro(0, 23, 'sul');
    return poseEnquadrando([...est.esconde.esconderijos, est.esconde.dino], { alturaMinima: 11 });
  },
  ninho: () => {
    colocarCarro(0, 23, 'sul');
    return poseEnquadrando([...est.ninho.ninhos, est.ninho.monteDeOvos, est.ninho.dino], { alturaMinima: 10 });
  },
  musica: () => {
    colocarCarro(0, 23, 'sul');
    return poseEnquadrando([...mapa.blocos], { alturaMinima: 10 });
  },
  parque: () => {
    colocarCarro(0, 23, 'sul');
    return poseLivre([-4, 0, 27], [-4, 46, -8]);
  },
  veiculos: () => {
    // Os cinco lado a lado no gramado do parque, 3/4 de frente, para comparar de perto.
    tirarCarroDeCena();
    filaDeVeiculos(39);
    return poseLivre([27, 1.2, 39], [27, 13.5, 19.5]);
  },
  'veiculos-jogo': () => {
    // A mesma fila, na câmera do jogo (é assim que o Rael vê o veículo o tempo todo).
    tirarCarroDeCena();
    filaDeVeiculos(39);
    return poseEnquadrando([{ x: 15.5, z: 37 }, { x: 38.5, z: 41 }], { alturaMinima: 12 });
  },
  incendio: () => {
    // Casa (−9, −17,9) pegando fogo; bombeiros parados na frente, escada erguida, jato no telhado.
    tirarCarroDeCena();
    const casa = { x: -9, z: -17.9, prof: 4.2 };
    const fogo = criarFogo();
    fogo.position.set(casa.x, 4.35, casa.z + casa.prof / 2); // em cima da cumeeira (2,6 + 1,7 + lote)
    pecasNovas.add(fogo);
    const caminhao = veiculoNaRua(criarCaminhaoDeBombeiros, -9.6, -22, 'leste');
    const { escada, bico } = caminhao.userData;
    escada.rotation.order = 'YXZ';
    escada.rotation.y = -Math.PI / 2;
    escada.rotation.x = 0.42;
    caminhao.updateMatrixWorld(true);
    const jato = criarJatoDeAgua();
    pecasNovas.add(jato);
    const de = bico.getWorldPosition(new THREE.Vector3());
    const para = new THREE.Vector3(casa.x, 4.5, casa.z + 1.4);
    posicionarJato(jato, de, para, 0.15, 1.2);
    animacoesDaVista.push(t => { posicionarJato(jato, de, para, t, 1.2); piscarLuzes(caminhao, t); });
    piscarLuzes(caminhao, 0.05);
    return poseDoJogoEm(caminhao.position.x, caminhao.position.z);
  },
  policia: () => {
    // Perseguição: o guaxinim corre na frente (com o bolo) e a polícia vem atrás, sirene ligada.
    // Indo para o LESTE (faixa sul): na faixa norte das ruas leste-oeste os telhados das casas
    // do lado norte tampam parte do carro (decisão D10: sem silhueta).
    tirarCarroDeCena();
    const policia = veiculoNaRua(criarCarroDePolicia, 2.5, 0, 'leste');
    const g = criarGuaxinim();
    g.scale.setScalar(1.4);
    const p = naRua(10, 0, 'leste');
    g.position.set(p.x, 0.2, p.z);
    g.rotation.y = p.rotacaoY;
    const bolo = criarItem('bolo');
    bolo.scale.setScalar(0.5);
    g.userData.maos.add(bolo);
    pecasNovas.add(g);
    piscarLuzes(policia, 0.05);
    animacoesDaVista.push(t => {
      piscarLuzes(policia, t);
      g.userData.pernas.forEach((perna, i) => { perna.rotation.x = Math.sin(t * 14 + i * Math.PI) * 0.6; });
    });
    return poseDoJogoEm(policia.position.x, policia.position.z);
  },
  guaxinim: () => {
    // De perto: o guaxinim pego (mãos para cima), o bolo devolvido no chão e a polícia atrás.
    tirarCarroDeCena();
    const policia = novoVeiculo(criarCarroDePolicia, 30, 39.5, Math.PI * 0.85);
    piscarLuzes(policia, 0.05);
    const g = criarGuaxinim();
    g.position.set(27.6, 0.2, 38.2);
    g.rotation.y = 0.35;
    g.userData.bracos.forEach((b, i) => { b.rotation.set(0, 0, (i === 0 ? -1 : 1) * 2.6); b.position.y = 1.0; });
    pecasNovas.add(g);
    const g2 = criarGuaxinim();
    g2.position.set(25.2, 0.2, 38.4);
    g2.rotation.y = -0.4;
    const bolo = criarItem('bolo');
    bolo.scale.setScalar(0.5);
    bolo.position.y = -0.1;
    g2.userData.maos.add(bolo);
    pecasNovas.add(g2);
    return poseLivre([27.5, 0.9, 38.6], [27.5, 4.6, 31.2]);
  },
  obra: () => {
    // Obra no lote obra-3 (33,9; −17,9), etapa 1, e a betoneira despejando cimento.
    tirarCarroDeCena();
    const lote = { x: 33.9, z: -17.9, largura: 6, profundidade: 5 };
    const obra = criarObra({ largura: lote.largura, profundidade: lote.profundidade, cor: 0xf4b183 });
    obra.position.set(lote.x, 0.2, lote.z);
    obra.rotation.y = Math.PI;
    definirEtapaDaObra(obra, 1);
    obra.userData.montinho.visible = true;
    pecasNovas.add(obra);
    // Betoneira encostada na frente da obra (faixa sul, indo para o leste), calha virada para
    // a obra e o cimento caindo no montinho.
    // A calha fica atrás: a betoneira para com a traseira na frente da obra.
    const betoneira = veiculoNaRua(criarBetoneira, lote.x + 2.9, -22, 'leste');
    betoneira.updateMatrixWorld(true);
    const boca = betoneira.userData.bocaCalha.getWorldPosition(new THREE.Vector3());
    const fundo = new THREE.Vector3(boca.x, 0.3, lote.z - 0.5);
    obra.userData.montinho.position.set(-(boca.x - lote.x), 0.15, 0.5);
    const altura = boca.distanceTo(fundo);
    const fio = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, altura, 12), new THREE.MeshStandardMaterial({ color: COR_VEICULO.concretoEscuro, roughness: 0.6 }));
    fio.position.copy(boca).add(fundo).multiplyScalar(0.5);
    fio.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), boca.clone().sub(fundo).normalize());
    pecasNovas.add(fio);
    animacoesDaVista.push(t => { betoneira.userData.tambor.rotation.z = t * 3; });
    return poseDoJogoEm(betoneira.position.x, betoneira.position.z);
  },
  'obra-etapas': () => {
    // As quatro etapas lado a lado (esq → dir na tela: 0 terra, 1 térreo, 2 andar, 3 pronto).
    tirarCarroDeCena();
    [0, 1, 2, 3].forEach((etapa, i) => {
      const obra = criarObra({ largura: 6, profundidade: 5, cor: 0xf4b183 });
      obra.position.set(38 - i * 7.5, 0.2, 40.5);
      obra.rotation.y = Math.PI;
      definirEtapaDaObra(obra, etapa);
      pecasNovas.add(obra);
    });
    return poseLivre([26.75, 2.5, 42], [26.75, 25, 17]);
  },
  combustivel: () => {
    // Carro rosa parado sem combustível (pisca-alerta + balão) e o caminhão-tanque chegando por
    // trás. Indo para o SUL: o que está à frente fica no alto da tela, bem à vista.
    tirarCarroDeCena();
    const parado = veiculoNaRua(() => criarCarroSemCombustivel(0xff8fc8), 0, -10.5, 'sul');
    const balao = balaoDesenhado(desenharBombaDeCombustivel, 1.3);
    balao.position.set(parado.position.x + 0.4, 3.3, parado.position.z);
    pecasNovas.add(balao);
    const tanque = veiculoNaRua(criarCaminhaoTanque, 0, -16.5, 'sul');
    animacoesDaVista.push(t => {
      parado.userData.piscas.forEach(pisca => { pisca.visible = Math.floor(t * 3) % 2 === 0; });
    });
    return poseDoJogoEm(tanque.position.x, tanque.position.z);
  },
  buraco: () => {
    // Buraco com cones no meio da rua z = 0 e a betoneira chegando.
    tirarCarroDeCena();
    const buraco = criarBuracoNaRua();
    buraco.position.set(-11, 0, 0);
    pecasNovas.add(buraco);
    const betoneira = veiculoNaRua(criarBetoneira, -5, 0, 'oeste');
    void betoneira;
    return poseDoJogoEm(-6.5, 0);
  },
  miniatura: () => {
    const id = parametros.get('veiculo') || 'carro';
    const fabricas = {
      carro: () => criarCarrinho(COR.carro),
      bombeiros: criarCaminhaoDeBombeiros,
      policia: criarCarroDePolicia,
      betoneira: criarBetoneira,
      tanque: criarCaminhaoTanque,
    };
    const criar = fabricas[id] || fabricas.carro;
    cidade.raiz.visible = false;
    pecasNovas.clear();
    cena.background = new THREE.Color('#fff6d6');
    cena.fog = null;
    const v = criar();
    v.scale.setScalar(1.2);
    v.position.set(0, 0, 0);
    v.rotation.y = 0.55;
    pecasNovas.add(v);
    const caminhao = ['bombeiros', 'betoneira', 'tanque'].includes(id);
    return poseLivre(
      [0, caminhao ? 1.15 : 0.9, 0],
      caminhao ? [0, 3.8, -8.5] : [0, 3.0, -6.7],
    );
  },
};

const montarVista = VISTAS[VISTA] || VISTAS.cidade;
let pose = null;
function enquadrar() {
  if (!pose) pose = montarVista();
  else if (['pizzaria', 'padaria', 'bichos-jogo', 'poca', 'lava-jogo', 'estrelas'].includes(VISTA)) pose = poseDoJogo();
  camera.position.copy(pose.posicao);
  camera.lookAt(pose.foco);
  posicionarSol(pose.foco);
  // Mesma regra do posicionarCamera do jogo: névoa e alcance crescem com a distância.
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

// Piscar e respirar dos dinos (só sem ?parado).
animar.push(t => {
  dinos.forEach((d, i) => {
    const fase = (t + i * 0.7) % 3;
    d.userData.olhos.scale.y = fase < 0.16 ? 0.15 : 1;
    d.userData.rabo.rotation.y = Math.sin(t * 2 + i) * 0.15;
  });
});

await Promise.all(figurasCarregando);
window.__cena = { renderer: r.renderer };
if (PARADO) {
  r.desenharUmQuadro(() => {});
  requestAnimationFrame(() => {
    r.desenharUmQuadro(() => {});
    document.title = 'pronto';
  });
} else {
  r.iniciar((_dt, t) => { animar.forEach(f => f(t)); animacoesDaVista.forEach(f => f(t)); });
}
// Para o conferir-lugares no console (DEV): o mapa com as mudanças.
window.__mapaP18 = mapa;
void dinoCasa;
void COR_VEICULO;
void dinoMusica;
void lojas;
