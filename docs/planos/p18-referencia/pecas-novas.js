/**
 * pecas-novas.js — as peças 3D novas da P18: Cidade Viva e Parque do Dino.
 *
 * ALVO VISUAL. O executor copia estas fábricas para o jogo, sem "melhorar":
 *   - Etapa D1 (dino novo) ............ criarDinoNovo           → cena/pecas-parque.js (substitui criarDino)
 *   - Etapas C1 a C6 (cidade) ......... lojas, ponto, bichos, bagageiro, itens, estrela,
 *                                        lama, lava-rápido        → cena/pecas-cidade.js
 *   - Etapas D2 a D6 (parque) ......... árvore de frutas, frutas, esconderijos, ninho, ovo,
 *                                        surpresa                  → cena/pecas-parque.js
 * Os veículos de trabalho (Fase B) estão em `veiculos.js`.
 * e `texturaDeFigura` / `placaDeFigura` → cena/materiais.js e cena/pecas.js.
 *
 * Regras que valem para tudo aqui (as mesmas da P17):
 *   - só primitivas do three.js (caixa, esfera, cilindro, cone, toro, extrusão);
 *   - a única imagem de fora é o ícone OpenMoji que JÁ está em public/figuras/ (placas);
 *   - nenhuma posição de mundo: a peça nasce na origem, quem posiciona é quem lê o mapa;
 *   - a frente de toda peça é −z (a câmera olha de −z para +z).
 *
 * Unidade: 1 = 1 metro de brinquedo. O carrinho (com scale 1,2) tem 1,8 × 2,8.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  COR, material, texturaDeHalo, texturaDeListras,
} from '../../../rael/passeio-na-cidade/cena/materiais.js';
import {
  caixa, caixaRedonda, criarArvore, criarCasa, juntarPorMaterial, malha,
} from '../../../rael/passeio-na-cidade/cena/pecas.js';

// ---------------------------------------------------------------- paleta nova
// Valores fixos: copiar como estão para COR (cena/materiais.js).
export const COR_NOVA = Object.freeze({
  dino: 0x4fc25a,
  dinoClaro: 0x8fdc72,
  dinoBarriga: 0xeef6a8,
  dinoPlaca: 0xff9a2e,
  dinoPlacaClara: 0xffc93c,
  bochecha: 0xff9db0,
  bocaDentro: 0xd8456b,
  olhoEscuro: 0x1d2433,
  lama: 0x6e4a2e,
  lamaClara: 0x8f6340,
  estrela: 0xffc928,
  bolha: 0xe8f7ff,
  metalPortico: 0x2f80ed,
  escovaA: 0x2fa8ff,
  escovaB: 0xffd23f,
  ponto: 0x2f6fe8,
  banco: 0x8a5a3b,
  ninhoPalha: 0xd8b26e,
  vermelho: 0xe8333a,
  azul: 0x2f6fe8,
  amarelo: 0xffcc1f,
  verde: 0x2fbf5a,
  // Bichinhos passageiros
  cachorro: 0xd9a066,
  cachorroOrelha: 0x8a5a3b,
  cachorroFocinho: 0xf5e1c0,
  gato: 0x9aa3ae,
  gatoClaro: 0xf1f1f1,
  coelho: 0xf7f7f2,
  rosaOrelha: 0xffb3c6,
  pato: 0xffd23f,
  bico: 0xff8a1f,
});

// ---------------------------------------------------------------- figura OpenMoji em placa
// Placa redonda (mesmo desenho da placa de número: borda azul, fundo branco) com um ícone
// OpenMoji de public/figuras/ no meio. A imagem é de /figuras (mesma origem: CSP img-src 'self').
const cacheFiguras = new Map();
/** Promessas das figuras ainda carregando (a captura espera todas antes de dizer "pronto"). */
export const figurasCarregando = [];

export function texturaDeFigura(arquivo, {
  fundo = '#ffffff', borda = '#0f5aa8', redonda = true, escalaIcone = 0.74,
} = {}) {
  const chave = `${arquivo}|${fundo}|${borda}|${redonda}|${escalaIcone}`;
  if (cacheFiguras.has(chave)) return cacheFiguras.get(chave);
  const tela = document.createElement('canvas');
  tela.width = 256;
  tela.height = 256;
  const c = tela.getContext('2d');
  if (redonda) {
    c.fillStyle = borda;
    c.beginPath();
    c.arc(128, 128, 124, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = fundo;
    c.beginPath();
    c.arc(128, 128, 104, 0, Math.PI * 2);
    c.fill();
  }
  const textura = new THREE.CanvasTexture(tela);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 4;
  const imagem = new Image();
  figurasCarregando.push(new Promise(resolver => {
    imagem.onload = () => {
      const lado = 256 * escalaIcone;
      c.drawImage(imagem, 128 - lado / 2, 128 - lado / 2, lado, lado);
      textura.needsUpdate = true;
      resolver();
    };
    imagem.onerror = () => resolver();
  }));
  imagem.src = `/figuras/${arquivo}`;
  cacheFiguras.set(chave, textura);
  return textura;
}

/** Placa flutuante com figura (sprite: sempre de frente para a câmera). */
export function placaDeFigura(arquivo, tamanho = 1.5, opcoes) {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: texturaDeFigura(arquivo, opcoes), depthWrite: false }),
  );
  sprite.scale.set(tamanho, tamanho, 1);
  sprite.renderOrder = 5;
  return sprite;
}

/**
 * Balão de pensamento (sprite) com a figura do destino: círculo branco com borda cinza e
 * duas bolinhas descendo. Fica sobre o bichinho que espera no ponto.
 */
let texturaBolinha = null;
function texturaDeBolinha() {
  if (texturaBolinha) return texturaBolinha;
  const tela = document.createElement('canvas');
  tela.width = 64;
  tela.height = 64;
  const c = tela.getContext('2d');
  c.fillStyle = '#8a96a8';
  c.beginPath();
  c.arc(32, 32, 31, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.arc(32, 32, 24, 0, Math.PI * 2);
  c.fill();
  texturaBolinha = new THREE.CanvasTexture(tela);
  texturaBolinha.colorSpace = THREE.SRGBColorSpace;
  return texturaBolinha;
}

export function balaoDePensamento(arquivo, tamanho = 1.35) {
  const g = new THREE.Group();
  const placa = placaDeFigura(arquivo, tamanho, { borda: '#8a96a8' });
  g.add(placa);
  for (const [x, y, r] of [[0.28, -0.85, 0.16], [0.45, -1.15, 0.1]]) {
    const bolinha = new THREE.Sprite(new THREE.SpriteMaterial({
      map: texturaDeBolinha(), depthWrite: false,
    }));
    bolinha.scale.set(r * 2, r * 2, 1);
    bolinha.position.set(x, y, 0);
    bolinha.renderOrder = 5;
    g.add(bolinha);
  }
  g.userData = { placa };
  return g;
}

// ================================================================= DINO NOVO (Etapa D1)
/**
 * Dino 2.0: cabeça grande com focinho, olhos grandes com brilho, bochechas, barriga
 * clara, placas laranja do alto da cabeça até a ponta do rabo e rabo comprido deitado.
 * De cima (câmera do jogo), a fileira de placas e o rabo comprido dizem "dinossauro";
 * de frente, o rosto. Partes que animam ficam separadas no userData:
 *   corpo (Group com tudo), cabeca (pivô no pescoço), mandibula (pivô atrás da boca),
 *   olhos (pivô no centro dos olhos, para piscar), rabo (pivô na base), bracos [2], pes [2].
 * Altura total ~2,25 m. `escala` 0,45 faz o filhote (Etapa D5), `cor` muda o verde.
 */
export function criarDinoNovo({ cor = COR_NOVA.dino, corClara = COR_NOVA.dinoClaro, escala = 1 } = {}) {
  const g = new THREE.Group();
  const corpo = new THREE.Group();
  const verde = material(cor, { roughness: 0.55 });
  const claro = material(corClara, { roughness: 0.6 });
  const barriga = material(COR_NOVA.dinoBarriga, { roughness: 0.6 });
  const placaA = material(COR_NOVA.dinoPlaca, { roughness: 0.5 });
  const placaB = material(COR_NOVA.dinoPlacaClara, { roughness: 0.5 });
  const branco = material(0xffffff, { roughness: 0.25 });
  const escuro = material(COR_NOVA.olhoEscuro, { roughness: 0.2 });

  // Tronco (ovo deitado) e barriga.
  const troncoBruto = new THREE.Group();
  const tronco = malha(new THREE.SphereGeometry(0.62, 28, 20), verde);
  tronco.scale.set(0.95, 0.86, 1.12);
  tronco.position.set(0, 0.86, 0.12);
  const peito = malha(new THREE.SphereGeometry(0.5, 24, 16), barriga);
  peito.scale.set(0.82, 0.86, 0.5);
  peito.position.set(0, 0.8, -0.34);
  troncoBruto.add(tronco, peito);

  // Pernas grossas com pés claros.
  const pes = [];
  for (const x of [-0.33, 0.33]) {
    const perna = malha(new THREE.CylinderGeometry(0.19, 0.21, 0.5, 14), verde);
    perna.position.set(x, 0.27, 0.12);
    const pe = malha(new THREE.SphereGeometry(0.22, 16, 10), claro);
    pe.scale.set(1, 0.5, 1.35);
    pe.position.set(x, 0.07, -0.04);
    troncoBruto.add(perna, pe);
    pes.push(pe);
  }

  // Bracinhos (cápsulas) apontando para a frente.
  const bracos = [];
  for (const lado of [-1, 1]) {
    const braco = new THREE.Group();
    const peca = malha(new THREE.CapsuleGeometry(0.085, 0.24, 6, 10), verde);
    peca.rotation.x = Math.PI / 2 - 0.5;
    peca.position.set(0, 0, -0.12);
    braco.add(peca);
    braco.position.set(lado * 0.42, 1.0, -0.38);
    braco.rotation.z = lado * 0.25;
    corpo.add(braco);
    bracos.push(braco);
  }

  // Rabo comprido, deitado, que afina (pivô na base para abanar).
  const rabo = new THREE.Group();
  rabo.position.set(0, 0.74, 0.62);
  const raboBruto = new THREE.Group();
  const raboPeca = malha(new THREE.ConeGeometry(0.36, 1.55, 18), verde);
  raboPeca.rotation.x = Math.PI / 2 + 0.12;
  raboPeca.position.set(0, -0.1, 0.72);
  raboBruto.add(raboPeca);
  // Placas do rabo (mais baixas, iguais às das costas).
  for (const [z, y, h] of [[0.32, 0.27, 0.4], [0.72, 0.15, 0.32], [1.1, 0.04, 0.24]]) {
    const placa = malha(new THREE.ConeGeometry(0.18, h, 4), z > 0.6 ? placaB : placaA);
    placa.scale.set(0.42, 1, 1);
    placa.position.set(0, y, z);
    raboBruto.add(placa);
  }
  rabo.add(juntarPorMaterial(raboBruto));

  // Placas das costas (fileira do alto da cabeça até o rabo: a silhueta vista de cima).
  const costasBruto = new THREE.Group();
  for (const [z, y, h, k] of [
    [-0.22, 1.52, 0.52, 0],
    [0.14, 1.5, 0.58, 1],
    [0.5, 1.36, 0.5, 0],
  ]) {
    const placa = malha(new THREE.ConeGeometry(0.23, h, 4), k ? placaB : placaA);
    placa.scale.set(0.42, 1, 1);
    placa.position.set(0, y, z);
    placa.rotation.x = 0.18 * (z - 0.1);
    costasBruto.add(placa);
  }

  // Cabeça (pivô no pescoço), com focinho, mandíbula, olhos e bochechas.
  const cabeca = new THREE.Group();
  cabeca.position.set(0, 1.4, -0.36);
  const cabecaBruta = new THREE.Group();
  const cranio = malha(new THREE.SphereGeometry(0.56, 28, 20), verde);
  cranio.scale.set(1.04, 0.94, 1);
  cranio.position.set(0, 0.32, -0.12);
  const focinho = malha(new THREE.SphereGeometry(0.4, 24, 16), claro);
  focinho.scale.set(1.08, 0.72, 1.05);
  focinho.position.set(0, 0.2, -0.58);
  cabecaBruta.add(cranio, focinho);
  for (const x of [-0.11, 0.11]) {
    const narina = malha(new THREE.SphereGeometry(0.04, 10, 8), escuro, { sombra: false });
    narina.position.set(x, 0.36, -0.92);
    cabecaBruta.add(narina);
  }
  for (const x of [-0.44, 0.44]) {
    const bochecha = malha(
      new THREE.SphereGeometry(0.1, 14, 10),
      material(COR_NOVA.bochecha, { roughness: 0.7 }),
      { sombra: false },
    );
    bochecha.scale.set(1, 0.7, 0.4);
    bochecha.position.set(x, 0.16, -0.52);
    cabecaBruta.add(bochecha);
  }
  // Placas do alto da cabeça.
  for (const [z, y, h] of [[-0.3, 0.88, 0.38], [0.02, 0.86, 0.44]]) {
    const placa = malha(new THREE.ConeGeometry(0.18, h, 4), placaA);
    placa.scale.set(0.42, 1, 1);
    placa.position.set(0, y, z);
    cabecaBruta.add(placa);
  }
  // Boca (dentro, rosa) aparece quando a mandíbula desce.
  const bocaDentro = malha(
    new THREE.SphereGeometry(0.27, 18, 12),
    material(COR_NOVA.bocaDentro, { roughness: 0.6 }),
    { sombra: false },
  );
  bocaDentro.scale.set(1, 0.5, 1);
  bocaDentro.position.set(0, 0.03, -0.62);
  cabecaBruta.add(bocaDentro);
  const cabecaJunta = juntarPorMaterial(cabecaBruta);
  cabeca.add(cabecaJunta);

  const mandibula = new THREE.Group();
  mandibula.position.set(0, 0.02, -0.28);
  const queixo = malha(new THREE.SphereGeometry(0.33, 20, 12), claro);
  queixo.scale.set(1.05, 0.42, 1);
  queixo.position.set(0, -0.02, -0.36);
  // Sorriso: arco escuro na frente do focinho, preso à mandíbula.
  const sorriso = malha(
    new THREE.TorusGeometry(0.16, 0.026, 8, 24, Math.PI),
    escuro,
    { sombra: false },
  );
  sorriso.rotation.set(Math.PI, 0, 0);
  sorriso.position.set(0, 0.07, -0.68);
  mandibula.add(queixo, sorriso);
  cabeca.add(mandibula);

  // Olhos grandes com brilho, no alto da frente da cabeça (visíveis de cima e de frente).
  const olhos = new THREE.Group();
  const alturaOlhos = 0.5;
  olhos.position.set(0, alturaOlhos, -0.5);
  const olhosBrutos = new THREE.Group();
  for (const x of [-0.24, 0.24]) {
    const globo = malha(new THREE.SphereGeometry(0.18, 18, 14), branco, { sombra: false });
    globo.position.set(x, 0, 0);
    const pupila = malha(new THREE.SphereGeometry(0.1, 14, 10), escuro, { sombra: false });
    pupila.position.set(x * 1.02, -0.01, -0.13);
    const brilho = malha(new THREE.SphereGeometry(0.035, 8, 6), branco, { sombra: false });
    brilho.position.set(x * 0.92, 0.05, -0.215);
    olhosBrutos.add(globo, pupila, brilho);
  }
  olhos.add(juntarPorMaterial(olhosBrutos));
  cabeca.add(olhos);

  corpo.add(juntarPorMaterial(troncoBruto), juntarPorMaterial(costasBruto), rabo, cabeca);
  g.add(corpo);

  // Sombra de contato (como a do carro), para o pouso ler bem.
  const contato = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 2.6),
    new THREE.MeshBasicMaterial({
      map: texturaDeHalo(), color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false,
    }),
  );
  contato.rotation.x = -Math.PI / 2;
  contato.position.set(0, 0.02, 0.25);
  g.add(contato);

  g.scale.setScalar(escala);
  g.userData = {
    corpo, cabeca, mandibula, olhos, rabo, bracos, pes, contato,
    // Mesma chave do dino antigo, para o piscar do sincronizar.js continuar funcionando.
    alturaOlhos: 1.4 + alturaOlhos,
  };
  return g;
}

/** Abre a boca (0 = fechada, 1 = aberta): a mandíbula desce (rotação x negativa). */
export function abrirBocaDoDino(dino, quanto) {
  dino.userData.mandibula.rotation.x = -0.55 * Math.max(0, Math.min(1, quanto));
}

// ================================================================= LOJAS (Etapas C1 e C2)
/**
 * Loja: térreo alto (3 m), vitrine grande, porta da cor da loja, toldo listrado largo,
 * letreiro em cima da porta com a figura e placa flutuante (sprite) com a mesma figura.
 * A frente é −z. userData: { placa (sprite), toldo (para quicar), porta }.
 */
export function criarLoja({
  largura = 6, profundidade = 4.5, corParede = 0xfff0c9, toldo = ['#e8333a', '#ffffff'],
  corPorta = 0x8a5a3b, figura = 'pao.svg',
} = {}) {
  const g = new THREE.Group();
  const altura = 3;
  const parede = caixa(largura, altura, profundidade, corParede);
  parede.position.set(0, altura / 2, profundidade / 2);
  g.add(parede);

  // Laje com mureta (mesma ideia do prédio).
  const laje = caixa(largura - 0.1, 0.06, profundidade - 0.1, 0xb9c0c9);
  laje.position.set(0, altura + 0.03, profundidade / 2);
  laje.castShadow = false;
  g.add(laje);
  for (const [l, p, x, z] of [
    [largura + 0.2, 0.2, 0, 0],
    [largura + 0.2, 0.2, 0, profundidade],
    [0.2, profundidade, largura / 2, profundidade / 2],
    [0.2, profundidade, -largura / 2, profundidade / 2],
  ]) {
    const mureta = caixa(l, 0.35, p, 0xffffff);
    mureta.position.set(x, altura + 0.17, z);
    g.add(mureta);
  }

  // Vitrine (vidro com moldura branca) e porta.
  const moldura = caixa(largura * 0.56, 1.7, 0.08, 0xffffff);
  moldura.position.set(largura * 0.16, 1.15, -0.02);
  const vitrine = caixa(largura * 0.52, 1.5, 0.1, COR.vidro, { roughness: 0.15, metalness: 0.1 });
  vitrine.position.set(largura * 0.16, 1.15, -0.05);
  const porta = caixa(1.05, 2.0, 0.1, corPorta);
  porta.position.set(-largura * 0.3, 1.0, -0.05);
  for (const p of [moldura, vitrine, porta]) p.castShadow = false;
  g.add(moldura, vitrine, porta);

  // Letreiro: tábua branca com a figura repetida (sem texto: a criança não lê).
  const letreiro = caixaRedonda(largura * 0.8, 0.62, 0.12, 0.05, 0xffffff);
  letreiro.position.set(0, altura - 0.35, -0.08);
  g.add(letreiro);
  const icone = new THREE.Mesh(
    new THREE.CircleGeometry(0.27, 32),
    new THREE.MeshBasicMaterial({ map: texturaDeFigura(figura, { borda: '#ffffff' }) }),
  );
  for (const x of [-largura * 0.22, 0, largura * 0.22]) {
    const copia = icone.clone();
    copia.position.set(x, altura - 0.35, -0.15);
    copia.rotation.y = Math.PI;
    g.add(copia);
  }

  // Toldo listrado (quica quando a criança chega).
  const toldoGrupo = new THREE.Group();
  const pano = malha(
    new THREE.BoxGeometry(largura * 0.98, 0.08, 1.35),
    new THREE.MeshStandardMaterial({ map: texturaDeListras(toldo[0], toldo[1], 10), roughness: 0.8 }),
  );
  pano.position.set(0, 0, -0.62);
  pano.rotation.x = -0.3;
  toldoGrupo.add(pano);
  // Babado: a borda da frente, de dentes redondos, na cor forte.
  const babado = malha(
    new THREE.CylinderGeometry(0.11, 0.11, largura * 0.98, 12),
    material(new THREE.Color(toldo[0]).getHex(), { roughness: 0.7 }),
  );
  babado.rotation.z = Math.PI / 2;
  babado.position.set(0, -0.2, -1.28);
  toldoGrupo.add(babado);
  toldoGrupo.position.set(0, 2.25, 0);
  g.add(toldoGrupo);

  // Placa flutuante com a figura, como a das casas numeradas.
  const placa = placaDeFigura(figura, 1.7);
  placa.position.set(0, altura + 1.5, profundidade / 2);
  g.add(placa);

  g.userData = { placa, toldo: toldoGrupo, porta, figura };
  return g;
}

// ================================================================= PONTO DE ÔNIBUS (Etapas C1 e C4)
/** Placa redonda azul com o ônibus + banco de madeira. Sem telhado. Frente −z. */
export function criarPontoDeOnibus() {
  const g = new THREE.Group();
  const bruto = new THREE.Group();
  const haste = malha(new THREE.CylinderGeometry(0.06, 0.07, 2.6, 10), material(0x8892a2));
  haste.position.set(-1.05, 1.3, 0.25);
  const assento = caixaRedonda(1.6, 0.1, 0.5, 0.04, COR_NOVA.banco);
  assento.position.set(0.15, 0.48, 0.25);
  const encosto = caixaRedonda(1.6, 0.45, 0.08, 0.04, COR_NOVA.banco);
  encosto.position.set(0.15, 0.78, 0.5);
  bruto.add(haste, assento, encosto);
  for (const x of [-0.5, 0.8]) {
    const pe = caixa(0.08, 0.46, 0.4, 0x4a5160);
    pe.position.set(x, 0.23, 0.27);
    bruto.add(pe);
  }
  g.add(juntarPorMaterial(bruto));
  const placa = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 32),
    new THREE.MeshBasicMaterial({ map: texturaDeFigura('onibus.svg', { borda: '#2f6fe8' }) }),
  );
  placa.position.set(-1.05, 2.75, 0.18);
  placa.rotation.y = Math.PI;
  const verso = placa.clone();
  verso.rotation.y = 0;
  verso.position.z = 0.32;
  g.add(placa, verso);
  // O bichinho senta aqui (coordenadas locais do ponto).
  g.userData = { assento: new THREE.Vector3(0.3, 0.53, 0.25) };
  return g;
}

// ================================================================= BICHINHOS (Etapa C4; o morador do incêndio, B2)
function olhinhos(grupo, { x = 0.1, y, z, r = 0.05 }) {
  const escuro = material(COR_NOVA.olhoEscuro, { roughness: 0.2 });
  const branco = material(0xffffff, { roughness: 0.25 });
  for (const lado of [-1, 1]) {
    const olho = malha(new THREE.SphereGeometry(r, 12, 8), escuro, { sombra: false });
    olho.position.set(lado * x, y, z);
    const brilho = malha(new THREE.SphereGeometry(r * 0.35, 8, 6), branco, { sombra: false });
    brilho.position.set(lado * x - 0.012, y + r * 0.35, z - r * 0.8);
    grupo.add(olho, brilho);
  }
}

/**
 * Bichinho passageiro, sentado, ~1 m de altura, frente −z: 'cachorro' | 'gato' | 'coelho' |
 * 'pato'. O que diferencia de cima é a cabeça: orelha caída marrom (cachorro), orelha
 * triangular (gato), orelha comprida (coelho), bico laranja (pato).
 * userData: { cabeca (pivô no pescoço, para acenar com a cabeça), alturaCabeca }.
 */
export function criarBichinho(tipo = 'cachorro') {
  const g = new THREE.Group();
  const corpoBruto = new THREE.Group();
  const cabecaBruta = new THREE.Group();
  const cabeca = new THREE.Group();
  const alturaCabeca = 0.86;
  cabeca.position.set(0, alturaCabeca, 0);

  const cores = {
    cachorro: [COR_NOVA.cachorro, COR_NOVA.cachorroFocinho],
    gato: [COR_NOVA.gato, COR_NOVA.gatoClaro],
    coelho: [COR_NOVA.coelho, COR_NOVA.rosaOrelha],
    pato: [COR_NOVA.pato, COR_NOVA.bico],
  }[tipo] || [COR_NOVA.cachorro, COR_NOVA.cachorroFocinho];
  const pelo = material(cores[0], { roughness: 0.75 });
  const claro = material(cores[1], { roughness: 0.7 });

  // Corpo sentado (pera) e patinhas da frente.
  const corpo = malha(new THREE.SphereGeometry(0.34, 20, 14), pelo);
  corpo.scale.set(0.95, 1.05, 0.95);
  corpo.position.set(0, 0.38, 0.04);
  const peito = malha(new THREE.SphereGeometry(0.22, 16, 12), tipo === 'pato' ? pelo : claro);
  peito.scale.set(0.9, 1, 0.6);
  peito.position.set(0, 0.4, -0.2);
  corpoBruto.add(corpo, peito);
  if (tipo !== 'pato') {
    for (const lado of [-1, 1]) {
      const pata = malha(new THREE.SphereGeometry(0.09, 12, 8), claro);
      pata.scale.set(1, 0.7, 1.3);
      pata.position.set(lado * 0.13, 0.06, -0.24);
      corpoBruto.add(pata);
    }
  } else {
    for (const lado of [-1, 1]) {
      const pe = malha(new THREE.SphereGeometry(0.1, 12, 8), material(COR_NOVA.bico));
      pe.scale.set(1, 0.35, 1.5);
      pe.position.set(lado * 0.13, 0.04, -0.2);
      const asa = malha(new THREE.SphereGeometry(0.16, 12, 10), pelo);
      asa.scale.set(0.45, 0.8, 1.1);
      asa.position.set(lado * 0.31, 0.42, 0.05);
      corpoBruto.add(pe, asa);
    }
  }

  // Rabo.
  if (tipo === 'cachorro') {
    const rabo = malha(new THREE.CapsuleGeometry(0.05, 0.25, 4, 8), pelo);
    rabo.position.set(0, 0.42, 0.38);
    rabo.rotation.x = -0.7;
    corpoBruto.add(rabo);
  } else if (tipo === 'gato') {
    const rabo = malha(new THREE.TorusGeometry(0.22, 0.045, 8, 20, Math.PI * 1.1), pelo);
    rabo.position.set(0.02, 0.32, 0.36);
    rabo.rotation.set(0, Math.PI / 2, 0.2);
    corpoBruto.add(rabo);
  } else if (tipo === 'coelho') {
    const pompom = malha(new THREE.SphereGeometry(0.11, 12, 10), material(0xffffff));
    pompom.position.set(0, 0.18, 0.38);
    corpoBruto.add(pompom);
  }

  // Cabeça.
  const raioCabeca = tipo === 'pato' ? 0.26 : 0.29;
  const cranio = malha(new THREE.SphereGeometry(raioCabeca, 22, 16), pelo);
  cranio.position.set(0, 0, -0.04);
  cabecaBruta.add(cranio);

  if (tipo === 'cachorro') {
    const focinho = malha(new THREE.SphereGeometry(0.15, 16, 12), claro);
    focinho.scale.set(1.05, 0.8, 1.1);
    focinho.position.set(0, -0.07, -0.28);
    const nariz = malha(new THREE.SphereGeometry(0.06, 12, 8), material(0x2b2f36, { roughness: 0.3 }));
    nariz.position.set(0, 0.0, -0.42);
    cabecaBruta.add(focinho, nariz);
    for (const lado of [-1, 1]) {
      const orelha = malha(new THREE.SphereGeometry(0.17, 14, 10), material(COR_NOVA.cachorroOrelha));
      orelha.scale.set(0.42, 1.05, 0.7);
      orelha.position.set(lado * 0.3, -0.05, 0);
      orelha.rotation.z = lado * 0.35;
      cabecaBruta.add(orelha);
    }
    const lingua = malha(new THREE.SphereGeometry(0.05, 10, 8), material(COR_NOVA.bochecha));
    lingua.scale.set(1, 0.4, 1.2);
    lingua.position.set(0, -0.17, -0.34);
    cabecaBruta.add(lingua);
    olhinhos(cabecaBruta, { x: 0.12, y: 0.08, z: -0.27 });
  } else if (tipo === 'gato') {
    const focinho = malha(new THREE.SphereGeometry(0.12, 14, 10), claro);
    focinho.scale.set(1.3, 0.75, 0.8);
    focinho.position.set(0, -0.08, -0.26);
    const nariz = malha(new THREE.SphereGeometry(0.035, 10, 8), material(COR_NOVA.rosaOrelha));
    nariz.position.set(0, -0.02, -0.34);
    cabecaBruta.add(focinho, nariz);
    for (const lado of [-1, 1]) {
      const orelha = malha(new THREE.ConeGeometry(0.11, 0.24, 4), pelo);
      orelha.position.set(lado * 0.16, 0.27, -0.02);
      orelha.rotation.set(0, Math.PI / 4, lado * -0.25);
      const dentro = malha(new THREE.ConeGeometry(0.06, 0.15, 4), material(COR_NOVA.rosaOrelha), { sombra: false });
      dentro.position.set(lado * 0.155, 0.25, -0.06);
      dentro.rotation.set(0, Math.PI / 4, lado * -0.25);
      cabecaBruta.add(orelha, dentro);
      for (const k of [-1, 1]) {
        const bigode = caixa(0.2, 0.012, 0.012, 0x4a5160);
        bigode.castShadow = false;
        bigode.position.set(lado * 0.2, -0.07 + k * 0.03, -0.3);
        bigode.rotation.z = lado * k * 0.12;
        cabecaBruta.add(bigode);
      }
    }
    olhinhos(cabecaBruta, { x: 0.11, y: 0.06, z: -0.285, r: 0.055 });
  } else if (tipo === 'coelho') {
    const focinho = malha(new THREE.SphereGeometry(0.11, 14, 10), material(0xffffff));
    focinho.scale.set(1.3, 0.75, 0.8);
    focinho.position.set(0, -0.08, -0.25);
    const nariz = malha(new THREE.SphereGeometry(0.04, 10, 8), material(COR_NOVA.rosaOrelha));
    nariz.position.set(0, -0.03, -0.33);
    cabecaBruta.add(focinho, nariz);
    for (const lado of [-1, 1]) {
      const orelha = malha(new THREE.CapsuleGeometry(0.075, 0.42, 6, 10), pelo);
      orelha.position.set(lado * 0.11, 0.46, 0.02);
      orelha.rotation.z = lado * -0.12;
      const dentro = malha(new THREE.CapsuleGeometry(0.04, 0.34, 4, 8), material(COR_NOVA.rosaOrelha), { sombra: false });
      dentro.position.set(lado * 0.11, 0.46, -0.035);
      dentro.rotation.z = lado * -0.12;
      cabecaBruta.add(orelha, dentro);
    }
    olhinhos(cabecaBruta, { x: 0.12, y: 0.06, z: -0.28, r: 0.055 });
  } else if (tipo === 'pato') {
    const bico = malha(new THREE.SphereGeometry(0.15, 14, 10), material(COR_NOVA.bico, { roughness: 0.5 }));
    bico.scale.set(1.1, 0.4, 1.3);
    bico.position.set(0, -0.06, -0.3);
    const topete = malha(new THREE.ConeGeometry(0.06, 0.16, 8), pelo);
    topete.position.set(0, 0.3, -0.02);
    topete.rotation.x = -0.4;
    cabecaBruta.add(bico, topete);
    olhinhos(cabecaBruta, { x: 0.12, y: 0.07, z: -0.25, r: 0.05 });
  }

  cabeca.add(juntarPorMaterial(cabecaBruta));
  g.add(juntarPorMaterial(corpoBruto), cabeca);
  g.userData = { tipo, cabeca, alturaCabeca };
  return g;
}

// ================================================================= CARRO: bagageiro, teto solar, lama
/**
 * Acessórios que vão DENTRO do grupo do carrinho (coordenadas do modelo, antes do scale
 * 1,2; teto em y = 1,37). userData:
 *   bagageiro (sempre visível), vagas [2 Vector3] (onde os itens sentam),
 *   tetoSolar (abertura escura, só com passageiro), assentoPassageiro (Vector3),
 *   lama (Group com as manchas, só com o carro sujo).
 */
export function criarAcessoriosDoCarro() {
  const g = new THREE.Group();
  const trilhoMat = material(0x4a5160, { roughness: 0.5, metalness: 0.3 });
  const bagageiro = new THREE.Group();
  for (const x of [-0.5, 0.5]) {
    const trilho = malha(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 8), trilhoMat, { sombra: false });
    trilho.rotation.x = Math.PI / 2;
    trilho.position.set(x, 1.45, 0.2);
    bagageiro.add(trilho);
    for (const z of [-0.22, 0.62]) {
      const pe = malha(new THREE.CylinderGeometry(0.025, 0.025, 0.1, 6), trilhoMat, { sombra: false });
      pe.position.set(x, 1.41, z);
      bagageiro.add(pe);
    }
  }
  for (const z of [-0.12, 0.52]) {
    const travessa = malha(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 6), trilhoMat, { sombra: false });
    travessa.rotation.z = Math.PI / 2;
    travessa.position.set(0, 1.47, z);
    bagageiro.add(travessa);
  }
  g.add(juntarPorMaterial(bagageiro));

  const tetoSolar = new THREE.Mesh(
    new RoundedBoxGeometry(0.66, 0.02, 0.56, 2, 0.08),
    material(0x1d2433, { roughness: 0.4 }),
  );
  tetoSolar.position.set(0, 1.375, -0.12);
  tetoSolar.visible = false;
  g.add(tetoSolar);

  // Lama: faixa barrenta na parte de baixo das laterais (respingo das rodas), manchas grandes
  // no capô, no teto e na traseira. Tem de aparecer de cima, na câmera do jogo.
  const lama = new THREE.Group();
  const lamaBruta = new THREE.Group();
  const lamaMat = material(COR_NOVA.lama, { roughness: 0.35 });
  for (const lado of [-1, 1]) {
    const faixa = caixaRedonda(0.08, 0.26, 2.2, 0.04, lamaMat);
    faixa.position.set(lado * 0.755, 0.4, 0);
    lamaBruta.add(faixa);
    for (const [y, z, r] of [[0.58, -0.75, 0.17], [0.6, -0.1, 0.2], [0.57, 0.55, 0.16], [0.68, 0.25, 0.1]]) {
      const pingo = malha(new THREE.SphereGeometry(r, 10, 8), lamaMat, { sombra: false });
      pingo.scale.set(0.3, 1, 1.2);
      pingo.position.set(lado * 0.76, y, z);
      lamaBruta.add(pingo);
    }
  }
  for (const [x, y, z, r] of [
    [0.3, 0.77, -0.82, 0.24], [-0.32, 0.77, -0.6, 0.19], [0.05, 0.77, -0.98, 0.14],
    [0.28, 1.38, 0.42, 0.22], [-0.3, 1.38, -0.1, 0.2], [0.0, 1.38, 0.15, 0.12],
    [-0.35, 0.8, 1.05, 0.16], [0.4, 0.62, 1.14, 0.14],
  ]) {
    const mancha = malha(new THREE.SphereGeometry(r, 12, 8), lamaMat, { sombra: false });
    mancha.scale.set(1.2, 0.18, 1);
    mancha.position.set(x, y, z);
    lamaBruta.add(mancha);
  }
  lama.add(juntarPorMaterial(lamaBruta));
  lama.visible = false;
  g.add(lama);

  g.userData = {
    bagageiro,
    vagas: [new THREE.Vector3(0, 1.5, 0.48), new THREE.Vector3(0, 1.5, -0.02)],
    tetoSolar,
    assentoPassageiro: new THREE.Vector3(0, 0.66, -0.12),
    lama,
  };
  return g;
}

// ================================================================= ITENS DO BAGAGEIRO (Etapa C2; o bolo do guaxinim, B3)
/**
 * Item comprado: 'pao' | 'pizza' | 'frutas' | 'bolo' (um por loja). ~0,6 m; no carro vai com
 * scale 1,25 (ESCALA_ITEM_NO_CARRO) para ler de cima. Cada um imita a placa da loja.
 */
export const ESCALA_ITEM_NO_CARRO = 1.25;
export function criarItem(tipo) {
  const g = new THREE.Group();
  const bruto = new THREE.Group();
  if (tipo === 'pao') {
    // Pão de forma (o mesmo da placa da padaria): casca dourada, miolo claro na ponta e uma fatia.
    const casca = material(0xd9963f, { roughness: 0.75 });
    const miolo = material(0xffe7a3, { roughness: 0.85 });
    const corpo = caixaRedonda(0.62, 0.3, 0.42, 0.08, casca);
    corpo.position.set(-0.04, 0.15, 0);
    const topo = malha(new THREE.CylinderGeometry(0.22, 0.22, 0.62, 16, 1, false, 0, Math.PI), casca);
    topo.rotation.set(0, 0, -Math.PI / 2);
    topo.scale.set(1, 1, 0.95);
    topo.position.set(-0.04, 0.3, 0);
    const ponta = caixaRedonda(0.04, 0.42, 0.38, 0.03, miolo);
    ponta.position.set(0.28, 0.24, 0);
    const fatia = caixaRedonda(0.06, 0.5, 0.42, 0.04, miolo);
    fatia.position.set(0.38, 0.2, 0);
    fatia.rotation.z = -0.35;
    bruto.add(corpo, topo, ponta, fatia);
  } else if (tipo === 'pizza') {
    const caixaPizza = caixaRedonda(0.66, 0.1, 0.66, 0.02, 0xf3e3c3);
    caixaPizza.position.y = 0.05;
    bruto.add(caixaPizza);
    const selo = new THREE.Mesh(
      new THREE.CircleGeometry(0.25, 28),
      new THREE.MeshBasicMaterial({ map: texturaDeFigura('pizza.svg', { borda: '#e8333a' }) }),
    );
    selo.rotation.set(-Math.PI / 2, 0, Math.PI);
    selo.position.y = 0.105;
    g.add(selo);
  } else if (tipo === 'frutas') {
    const madeira = material(0xc8945a, { roughness: 0.85 });
    const fundo = caixa(0.6, 0.06, 0.44, madeira);
    fundo.position.y = 0.03;
    bruto.add(fundo);
    for (const [l, p, x, z] of [[0.6, 0.05, 0, -0.2], [0.6, 0.05, 0, 0.2], [0.05, 0.44, -0.28, 0], [0.05, 0.44, 0.28, 0]]) {
      const ripa = caixa(l, 0.2, p, madeira);
      ripa.position.set(x, 0.12, z);
      bruto.add(ripa);
    }
    for (const [x, z] of [[-0.14, -0.08], [0.13, -0.09], [-0.12, 0.1], [0.14, 0.1], [0, 0.01]]) {
      const maca = malha(new THREE.SphereGeometry(0.12, 14, 10), material(COR_NOVA.vermelho, { roughness: 0.45 }));
      maca.position.set(x, x === 0 ? 0.3 : 0.22, z);
      bruto.add(maca);
    }
  } else if (tipo === 'bolo') {
    // Bolo de duas camadas no prato, cobertura branca escorrendo e cereja (como a placa da loja).
    const prato = malha(new THREE.CylinderGeometry(0.36, 0.33, 0.04, 24), material(0xffffff, { roughness: 0.3 }));
    prato.position.y = 0.02;
    const massa = malha(new THREE.CylinderGeometry(0.28, 0.28, 0.3, 24), material(0xffd45c, { roughness: 0.7 }));
    massa.position.y = 0.19;
    const recheio = malha(new THREE.CylinderGeometry(0.285, 0.285, 0.05, 24), material(0xff7aa8, { roughness: 0.6 }));
    recheio.position.y = 0.19;
    const cobertura = malha(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 24), material(0xfff8f0, { roughness: 0.4 }));
    cobertura.position.y = 0.37;
    bruto.add(prato, massa, recheio, cobertura);
    for (let k = 0; k < 8; k += 1) {
      const a = (k / 8) * Math.PI * 2;
      const pingo = malha(new THREE.SphereGeometry(0.06, 8, 6), material(0xfff8f0, { roughness: 0.4 }), { sombra: false });
      pingo.scale.set(1, 1.6, 0.6);
      pingo.position.set(Math.cos(a) * 0.29, 0.31, Math.sin(a) * 0.29);
      pingo.rotation.y = -a;
      bruto.add(pingo);
    }
    const cereja = malha(new THREE.SphereGeometry(0.08, 14, 10), material(0xe8333a, { roughness: 0.25 }));
    cereja.position.y = 0.48;
    const cabinho = malha(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 5), material(0x3f9e4f));
    cabinho.position.set(0.03, 0.57, 0);
    cabinho.rotation.z = -0.4;
    bruto.add(cereja, cabinho);
  }
  g.add(juntarPorMaterial(bruto));
  g.userData = { tipo };
  return g;
}

// ================================================================= ESTRELA (Etapa C5)
/** Estrela dourada gordinha (extrusão com chanfro), em pé, girando no eixo y. ~0,95 m. */
export function criarEstrela() {
  const g = new THREE.Group();
  const forma = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? 0.46 : 0.21;
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) forma.moveTo(x, y);
    else forma.lineTo(x, y);
  }
  forma.closePath();
  const geometria = new THREE.ExtrudeGeometry(forma, {
    depth: 0.12, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.06, bevelSegments: 3,
  });
  geometria.center();
  const estrela = malha(
    geometria,
    material(COR_NOVA.estrela, { roughness: 0.3, metalness: 0.25, emissive: 0xffa800, emissiveIntensity: 0.35 }),
  );
  // Inclinada para encarar a câmera do jogo (direção (0, 27, −23): ~0,86 rad acima do
  // horizonte). Em pé, vista de cima, a estrela achatava e virava um risco amarelo.
  const inclinacao = new THREE.Group();
  inclinacao.rotation.x = 0.86;
  inclinacao.add(estrela);
  g.add(inclinacao);
  const brilho = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texturaDeHalo(), color: 0xfff1a0, transparent: true, opacity: 0.75, depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  brilho.scale.set(1.9, 1.9, 1);
  g.add(brilho);
  const sombra = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 24),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18, depthWrite: false }),
  );
  sombra.rotation.x = -Math.PI / 2;
  g.add(sombra);
  g.userData = { estrela, brilho, sombra };
  return g;
}

// ================================================================= LAMA E LAVA-RÁPIDO (Etapa C6)
/**
 * Poça de lama no asfalto: mancha plana, escura e brilhante (molhada), com borda de respingos
 * mais clara e dois reflexos brancos. Nada de bolinhas em cima (pareciam biscoito). raio ~1,8.
 */
export function criarPocaDeLama(raio = 1.8) {
  const g = new THREE.Group();
  const bruto = new THREE.Group();
  const lama = material(COR_NOVA.lama, { roughness: 0.12, metalness: 0.1 });
  const borda = material(COR_NOVA.lamaClara, { roughness: 0.6 });
  const manchas = [[0, 0, 1, 1], [0.5, 0.3, 0.62, 0.9], [-0.55, -0.25, 0.6, 0.85], [0.15, -0.6, 0.5, 1.2], [-0.25, 0.6, 0.48, 1.3]];
  for (const [x, z, r, s] of manchas) {
    const fora = malha(new THREE.CylinderGeometry(raio * r * 0.7, raio * r * 0.7, 0.02, 28), borda, { sombra: false });
    fora.scale.set(1, 1, s);
    fora.position.set(x * raio * 0.6, 0.012, z * raio * 0.6);
    const dentro = malha(new THREE.CylinderGeometry(raio * r * 0.6, raio * r * 0.6, 0.02, 28), lama, { sombra: false });
    dentro.scale.set(1, 1, s);
    dentro.position.set(x * raio * 0.6, 0.03, z * raio * 0.6);
    bruto.add(fora, dentro);
  }
  for (const [x, z, a, b] of [[-0.9, 1.15, 0.5, 0.11], [1.25, -0.4, 0.42, 0.09], [-1.35, -0.8, 0.3, 0.08]]) {
    const respingo = malha(new THREE.CylinderGeometry(a * 0.35, a * 0.35, 0.02, 14), borda, { sombra: false });
    respingo.scale.set(1, 1, 0.7);
    respingo.position.set(x * raio * 0.8, 0.012, z * raio * 0.8);
    bruto.add(respingo);
    void b;
  }
  for (const [x, z, l] of [[-0.3, -0.25, 0.7], [0.35, 0.3, 0.45]]) {
    const reflexo = malha(
      new THREE.CircleGeometry(0.12, 12),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }),
      { sombra: false, recebe: false },
    );
    reflexo.rotation.x = -Math.PI / 2;
    reflexo.scale.set(l * 4, 1, 1);
    reflexo.position.set(x * raio * 0.6, 0.045, z * raio * 0.6);
    g.add(reflexo);
  }
  g.add(juntarPorMaterial(bruto));
  return g;
}

/** Terreno da estação do parque (terra, areia ou feno): mancha plana e redonda no gramado. */
export function criarChaoDaEstacao({ cor, largura, profundidade }) {
  const chao = malha(
    new THREE.CylinderGeometry(0.5, 0.5, 0.03, 40),
    material(cor, { roughness: 0.95 }),
    { sombra: false },
  );
  chao.scale.set(largura, 1, profundidade);
  chao.position.y = 0.015;
  return chao;
}

/**
 * Lava-rápido: pórtico azul por cima da rua (frente −z = o carro passa por baixo no sentido
 * norte–sul), duas escovas giratórias listradas nas calçadas, placa redonda com o carro e
 * bolhas de sabão em volta. Não tem rolo em cima: de cima, o carro continua aparecendo.
 * `larguraRua` = 2 × meiaRua. userData: { escovas [2], bolhas (InstancedMesh), placa }.
 */
export function criarLavaRapido({ larguraRua = 4.4 } = {}) {
  const g = new THREE.Group();
  const bruto = new THREE.Group();
  const azul = material(COR_NOVA.metalPortico, { roughness: 0.35, metalness: 0.2 });
  const meio = larguraRua / 2 + 0.75;
  const alturaViga = 3.6;
  for (const x of [-meio, meio]) {
    for (const z of [-0.55, 0.55]) {
      const coluna = caixaRedonda(0.3, alturaViga, 0.3, 0.06, azul);
      coluna.position.set(x, alturaViga / 2, z);
      bruto.add(coluna);
    }
    const base = caixaRedonda(0.6, 0.18, 1.5, 0.05, 0xd0d6dc);
    base.position.set(x, 0.09, 0);
    bruto.add(base);
  }
  for (const z of [-0.55, 0.55]) {
    const viga = caixaRedonda(meio * 2 + 0.3, 0.3, 0.3, 0.06, azul);
    viga.position.set(0, alturaViga, z);
    bruto.add(viga);
  }
  // Faixas de aviso amarelas nas vigas.
  for (const z of [-0.71, 0.71]) {
    const faixa = malha(
      new THREE.PlaneGeometry(meio * 2, 0.22),
      new THREE.MeshStandardMaterial({ map: texturaDeListras('#ffd23f', '#2b2f36', 16), roughness: 0.7 }),
      { sombra: false },
    );
    faixa.position.set(0, alturaViga, z);
    if (z < 0) faixa.rotation.y = Math.PI;
    bruto.add(faixa);
  }
  g.add(juntarPorMaterial(bruto));

  // Escovas: cilindros listrados que giram (no jogo, só durante a lavagem).
  const escovas = [];
  const texturaEscova = texturaDeListras('#2fa8ff', '#ffd23f', 8);
  texturaEscova.wrapS = THREE.RepeatWrapping;
  for (const x of [-(larguraRua / 2 - 0.15), larguraRua / 2 - 0.15]) {
    const escova = malha(
      new THREE.CylinderGeometry(0.42, 0.42, 2.3, 20),
      new THREE.MeshStandardMaterial({ map: texturaEscova, roughness: 0.95 }),
    );
    escova.position.set(x + Math.sign(x) * 0.55, 1.4, 0);
    const eixo = malha(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 8), material(0xd0d6dc), { sombra: false });
    eixo.position.copy(escova.position);
    eixo.position.y = 1.9;
    g.add(escova, eixo);
    escovas.push(escova);
  }

  // Placa redonda com o carrinho, na frente da viga, virada para a câmera.
  const placa = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 32),
    new THREE.MeshBasicMaterial({ map: texturaDeFigura('carro.svg', { borda: '#2fa8ff' }) }),
  );
  placa.position.set(0, alturaViga + 0.55, -0.74);
  placa.rotation.y = Math.PI;
  g.add(placa);

  // Bolhas de sabão (InstancedMesh): o jogo move cada uma; aqui ficam paradas em volta.
  const quantidade = 26;
  const bolhas = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.16, 14, 10),
    new THREE.MeshStandardMaterial({
      color: COR_NOVA.bolha, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.6,
      emissive: 0x9fd4f5, emissiveIntensity: 0.25,
    }),
    quantidade,
  );
  const m = new THREE.Matrix4();
  for (let i = 0; i < quantidade; i += 1) {
    const a = i * 2.39996;
    const r = 1.1 + (i % 5) * 0.5;
    const s = 0.6 + ((i * 37) % 10) / 10;
    m.makeScale(s, s, s);
    m.setPosition(Math.cos(a) * r * 0.9, 0.6 + ((i * 53) % 30) / 10, Math.sin(a) * 0.9);
    bolhas.setMatrixAt(i, m);
  }
  bolhas.instanceMatrix.needsUpdate = true;
  g.add(bolhas);
  g.userData = { escovas, bolhas, placa, quantidadeBolhas: quantidade };
  return g;
}

// ================================================================= PARQUE: LANCHE (Etapa D3)
/** Fruta: 'maca' | 'banana' | 'uva'. Tamanho de brinquedo (~0,6 m) para ler na câmera do parque. */
export function criarFruta(tipo) {
  const g = new THREE.Group();
  const bruto = new THREE.Group();
  if (tipo === 'maca') {
    const maca = malha(new THREE.SphereGeometry(0.3, 20, 16), material(COR_NOVA.vermelho, { roughness: 0.4 }));
    maca.scale.set(1, 0.92, 1);
    const cabo = malha(new THREE.CylinderGeometry(0.025, 0.03, 0.16, 6), material(COR.tronco));
    cabo.position.y = 0.32;
    const folha = malha(new THREE.SphereGeometry(0.09, 10, 8), material(0x3f9e4f));
    folha.scale.set(1.5, 0.35, 0.8);
    folha.position.set(0.1, 0.34, 0);
    bruto.add(maca, cabo, folha);
  } else if (tipo === 'banana') {
    const amarelo = material(0xffd84a, { roughness: 0.55 });
    for (const [x, giro] of [[-0.07, -0.2], [0.07, 0.2]]) {
      const banana = malha(new THREE.TorusGeometry(0.28, 0.085, 10, 20, Math.PI * 0.8), amarelo);
      banana.rotation.set(0, giro, Math.PI * 1.1);
      banana.position.set(x, 0.05, 0);
      bruto.add(banana);
    }
    const ponta = malha(new THREE.CylinderGeometry(0.03, 0.04, 0.12, 6), material(0x6b4a2a));
    ponta.position.set(0.24, 0.24, 0);
    bruto.add(ponta);
  } else if (tipo === 'uva') {
    const roxo = material(0x8e4fd8, { roughness: 0.35 });
    const bagos = [
      [0, 0.18, 0], [-0.13, 0.16, 0.02], [0.13, 0.16, 0.02], [-0.07, 0.04, -0.03], [0.07, 0.04, -0.03],
      [0, -0.08, 0], [0, 0.1, -0.12], [-0.12, 0.02, 0.08], [0.12, 0.02, 0.08],
    ];
    for (const [x, y, z] of bagos) {
      const bago = malha(new THREE.SphereGeometry(0.1, 12, 8), roxo);
      bago.position.set(x, y, z);
      bruto.add(bago);
    }
    const cabo = malha(new THREE.CylinderGeometry(0.02, 0.025, 0.14, 6), material(0x3f9e4f));
    cabo.position.y = 0.3;
    const folha = malha(new THREE.SphereGeometry(0.1, 10, 8), material(0x3f9e4f));
    folha.scale.set(1.5, 0.3, 0.9);
    folha.position.set(-0.08, 0.32, 0);
    bruto.add(cabo, folha);
  }
  g.add(juntarPorMaterial(bruto));
  g.userData = { tipo };
  return g;
}

/** Árvore de frutas: tronco grosso e copa larga e baixa, para as frutas ficarem à vista. */
export function criarArvoreDeFrutas() {
  const g = new THREE.Group();
  const bruto = new THREE.Group();
  const tronco = malha(new THREE.CylinderGeometry(0.28, 0.4, 1.6, 10), material(COR.tronco));
  tronco.position.y = 0.8;
  bruto.add(tronco);
  for (const lado of [-1, 1]) {
    const galho = malha(new THREE.CylinderGeometry(0.1, 0.14, 0.9, 8), material(COR.tronco));
    galho.position.set(lado * 0.38, 1.6, 0);
    galho.rotation.z = lado * -0.7;
    bruto.add(galho);
  }
  const folha = material(0x3f9e4f, { flatShading: true, roughness: 0.85 });
  for (const [x, y, z, r] of [
    [0, 2.55, 0.25, 1.45], [-1.15, 2.2, 0.45, 1.05], [1.15, 2.2, 0.45, 1.05], [0, 3.25, 0.55, 1.05],
  ]) {
    const bola = malha(new THREE.IcosahedronGeometry(r, 1), folha);
    bola.position.set(x, y, z);
    bruto.add(bola);
  }
  g.add(juntarPorMaterial(bruto));
  return g;
}

/** Cesta de vime (onde as frutas que o dino não comeu ficam no Passeio livre). */
export function criarCesta() {
  const g = new THREE.Group();
  const vime = material(0xc8945a, { roughness: 0.9, flatShading: true });
  const corpo = malha(new THREE.CylinderGeometry(0.55, 0.42, 0.45, 14, 1, true), vime);
  corpo.material = material(0xc8945a, { roughness: 0.9, flatShading: true, side: THREE.DoubleSide });
  corpo.position.y = 0.23;
  const fundo = malha(new THREE.CircleGeometry(0.42, 14), vime);
  fundo.rotation.x = -Math.PI / 2;
  fundo.position.y = 0.02;
  const alca = malha(new THREE.TorusGeometry(0.5, 0.04, 6, 20, Math.PI), material(0xa8763f));
  alca.position.y = 0.45;
  g.add(corpo, fundo, alca);
  return g;
}

// ================================================================= PARQUE: ESCONDE-ESCONDE (Etapa D4)
/** Arbusto grande e redondo (esconde o dino agachado). */
export function criarArbusto() {
  const g = new THREE.Group();
  const bruto = new THREE.Group();
  const folha = material(0x4caf50, { flatShading: true, roughness: 0.85 });
  for (const [x, y, z, r] of [[0, 0.95, 0, 1.15], [-0.95, 0.7, 0.1, 0.85], [0.95, 0.7, 0.1, 0.85], [0, 1.5, 0.25, 0.75]]) {
    const bola = malha(new THREE.IcosahedronGeometry(r, 1), folha);
    bola.position.set(x, y, z);
    bruto.add(bola);
  }
  for (const [x, y, z, c] of [[-0.5, 1.6, -0.75, 0xff6b9a], [0.6, 1.2, -0.95, 0xffcc1f], [0.1, 0.65, -1.1, 0xffffff], [-1.1, 0.9, -0.6, 0xb07cff]]) {
    const flor = malha(new THREE.SphereGeometry(0.11, 10, 8), material(c), { sombra: false });
    flor.position.set(x, y, z);
    bruto.add(flor);
  }
  g.add(juntarPorMaterial(bruto));
  return g;
}

/** Escorregador: escada, plataforma com grade e rampa amarela. Frente −z. */
export function criarEscorregador() {
  const g = new THREE.Group();
  const bruto = new THREE.Group();
  const vermelho = material(COR_NOVA.vermelho, { roughness: 0.5 });
  const amarelo = material(0xffcc1f, { roughness: 0.4 });
  for (const x of [-0.45, 0.45]) {
    for (const z of [0.55, 1.35]) {
      const pe = malha(new THREE.CylinderGeometry(0.06, 0.06, 1.9, 8), vermelho);
      pe.position.set(x, 0.95, z);
      bruto.add(pe);
    }
  }
  const plataforma = caixaRedonda(1.1, 0.12, 1.0, 0.04, vermelho);
  plataforma.position.set(0, 1.8, 0.95);
  bruto.add(plataforma);
  for (let k = 0; k < 5; k += 1) {
    const degrau = malha(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 6), material(0xffffff));
    degrau.rotation.z = Math.PI / 2;
    degrau.position.set(0, 0.3 + k * 0.33, 1.5 + k * 0.02);
    bruto.add(degrau);
  }
  const rampa = caixaRedonda(0.95, 0.1, 2.5, 0.04, amarelo);
  rampa.position.set(0, 1.05, -0.55);
  rampa.rotation.x = -0.72;
  bruto.add(rampa);
  for (const x of [-0.5, 0.5]) {
    const borda = caixaRedonda(0.08, 0.22, 2.5, 0.03, amarelo);
    borda.position.set(x, 1.15, -0.55);
    borda.rotation.x = -0.72;
    bruto.add(borda);
  }
  const perfil = juntarPorMaterial(bruto);
  // De perfil para a câmera: escada à direita da tela, rampa descendo para a esquerda.
  perfil.rotation.y = Math.PI / 2;
  g.add(perfil);
  return g;
}

/** Casinha de brincar: a casa da cidade em miniatura, rosa, com telhado azul. */
export function criarCasinha() {
  const casa = criarCasa({ largura: 2.6, profundidade: 2.4, corParede: 0xffd1e3, corTelhado: 0x2f80ed, chamine: false });
  casa.rotation.y = Math.PI;
  casa.position.z = 0;
  const g = new THREE.Group();
  casa.scale.setScalar(0.85);
  g.add(casa);
  return g;
}

/** Árvore grande de esconder (a árvore da cidade, um pouco maior). */
export function criarArvoreDeEsconder() {
  const arvore = criarArvore({ pequena: false, corFolha: 0x5fbf4a });
  arvore.scale.setScalar(1.3);
  return arvore;
}

export function criarEsconderijo(tipo) {
  if (tipo === 'arbusto') return criarArbusto();
  if (tipo === 'escorregador') return criarEscorregador();
  if (tipo === 'casinha') return criarCasinha();
  return criarArvoreDeEsconder();
}

/** Surpresa que pula de um esconderijo vazio: figura OpenMoji (sapo, borboleta, passarinho, abelha). */
export function criarSurpresa(arquivo) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texturaDeFigura(arquivo, { redonda: false, escalaIcone: 1 }), depthWrite: false,
  }));
  sprite.scale.set(1.2, 1.2, 1);
  sprite.renderOrder = 6;
  return sprite;
}

// ================================================================= PARQUE: NINHOS E OVOS (Etapa D5)
/** Ninho de brinquedo: tigela colorida com borda de palha. Cor = a do ninho. */
export function criarNinho(cor) {
  const g = new THREE.Group();
  const bruto = new THREE.Group();
  const tigela = malha(
    new THREE.SphereGeometry(0.8, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    material(cor, { roughness: 0.55, side: THREE.DoubleSide }),
  );
  tigela.scale.set(1, 0.55, 1);
  tigela.position.y = 0.44;
  // Revisão da Fase D (2026-11-30): a borda tem a cor do ninho. Vista de cima, a tigela colorida
  // fica toda escondida sob a borda, e os três ninhos vazios saíam iguais (cor só nos ovos).
  const borda = malha(
    new THREE.TorusGeometry(0.8, 0.16, 8, 28),
    material(cor, { roughness: 0.6, flatShading: true }),
  );
  borda.rotation.x = Math.PI / 2;
  borda.position.y = 0.44;
  const fundo = malha(new THREE.CircleGeometry(0.72, 24), material(0xb98a4a, { roughness: 0.95 }));
  fundo.rotation.x = -Math.PI / 2;
  fundo.position.y = 0.3;
  bruto.add(tigela, borda, fundo);
  for (let k = 0; k < 10; k += 1) {
    const a = (k / 10) * Math.PI * 2;
    const graveto = malha(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 5), material(0xa8763f));
    graveto.position.set(Math.cos(a) * 0.85, 0.5, Math.sin(a) * 0.85);
    graveto.rotation.set(Math.PI / 2, 0, a + 0.6);
    bruto.add(graveto);
  }
  g.add(juntarPorMaterial(bruto));
  // Altura do fundo de dentro (onde o ovo assenta), contada do chão do ninho.
  g.userData = { alturaDentro: 0.3 };
  return g;
}

/** Ovo pintadinho da cor pedida, com casca em duas metades (para chocar). ~0,7 m. */
export function criarOvo(cor) {
  const g = new THREE.Group();
  const casca = material(cor, { roughness: 0.45 });
  const pinta = material(0xffffff, { roughness: 0.5 });
  const metade = (de, ate) => {
    const parte = new THREE.Group();
    const geo = new THREE.SphereGeometry(0.27, 22, 16, 0, Math.PI * 2, de, ate);
    const m = malha(geo, casca);
    m.material = material(cor, { roughness: 0.45, side: THREE.DoubleSide });
    parte.add(m);
    return parte;
  };
  const baixo = metade(Math.PI * 0.45, Math.PI * 0.55);
  const cima = metade(0, Math.PI * 0.45);
  for (const p of [baixo, cima]) p.scale.set(1, 1.3, 1);
  for (const [x, y, z, r] of [[0.2, 0.12, -0.12, 0.05], [-0.18, 0.02, -0.15, 0.04], [0.02, 0.2, -0.23, 0.035], [-0.1, 0.28, -0.14, 0.04], [0.15, -0.12, -0.18, 0.04]]) {
    const p = malha(new THREE.SphereGeometry(r, 8, 6), pinta, { sombra: false });
    p.scale.set(1, 1, 0.4);
    p.position.set(x, y, z);
    (y > 0.1 ? cima : baixo).add(p);
  }
  const ovo = new THREE.Group();
  ovo.add(baixo, cima);
  ovo.position.y = 0.35;
  g.add(ovo);
  g.userData = { cima, baixo, ovo };
  return g;
}

// ================================================================= PARQUE: MÚSICA (Etapa D6)
/** Anel que sobe e se abre em cima do bloco tocado (onda de som). Cor = a do bloco. */
export function criarOndaDeSom(cor) {
  const anel = new THREE.Mesh(
    new THREE.TorusGeometry(0.7, 0.07, 8, 32),
    new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.85, depthWrite: false }),
  );
  anel.rotation.x = Math.PI / 2;
  return anel;
}
