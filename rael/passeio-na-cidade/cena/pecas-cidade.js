/**
 * cena/pecas-cidade.js — peças 3D compartilhadas da Cidade Viva (paleta nova,
 * placas OpenMoji, lojas, pontos de ônibus, lava-rápido, poças, estrelas e
 * bichinhos), copiadas de docs/planos/p18-referencia/pecas-novas.js.
 */
import * as THREE from 'three';
import { COR, material, texturaDeHalo, texturaDeListras } from './materiais.js';
import { caixa, caixaRedonda, juntarPorMaterial, malha } from './pecas.js';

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

const cacheFiguras = new Map();
const cacheMatPlaca = new Map();
/** Promessas das figuras ainda carregando (a captura espera todas antes de marcar pronto). */
export const figurasCarregando = [];

export function aguardarFiguras() {
  return Promise.all([...figurasCarregando]);
}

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
  if (typeof Image !== 'undefined') {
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
  }
  cacheFiguras.set(chave, textura);
  return textura;
}

function materialPlacaBasico(arquivo, opcoes) {
  const tex = texturaDeFigura(arquivo, opcoes);
  if (!cacheMatPlaca.has(tex.uuid)) {
    cacheMatPlaca.set(tex.uuid, new THREE.MeshBasicMaterial({ map: tex }));
  }
  return cacheMatPlaca.get(tex.uuid);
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

/** Balão de pensamento (sprite) com a figura do destino sobre o bichinho no ponto. */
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

/** Loja da Cidade Viva: frente em -z. */
export function criarLoja({
  largura = 6, profundidade = 4.5, corParede = 0xfff0c9, toldo = ['#e8333a', '#ffffff'],
  corPorta = 0x8a5a3b, figura = 'pao.svg',
} = {}) {
  const g = new THREE.Group();
  const altura = 3;
  const parede = caixa(largura, altura, profundidade, corParede);
  parede.position.set(0, altura / 2, profundidade / 2);
  g.add(parede);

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

  const moldura = caixa(largura * 0.56, 1.7, 0.08, 0xffffff);
  moldura.position.set(largura * 0.16, 1.15, -0.02);
  const vitrine = caixa(largura * 0.52, 1.5, 0.1, COR.vidro, { roughness: 0.15, metalness: 0.1 });
  vitrine.position.set(largura * 0.16, 1.15, -0.05);
  const porta = caixa(1.05, 2.0, 0.1, corPorta);
  porta.position.set(-largura * 0.3, 1.0, -0.05);
  for (const p of [moldura, vitrine, porta]) p.castShadow = false;
  g.add(moldura, vitrine, porta);

  const letreiro = caixaRedonda(largura * 0.8, 0.62, 0.12, 0.05, 0xffffff);
  letreiro.position.set(0, altura - 0.35, -0.08);
  g.add(letreiro);
  const iconeMat = materialPlacaBasico(figura, { borda: '#ffffff' });
  const iconeGeo = new THREE.CircleGeometry(0.27, 32);
  for (const x of [-largura * 0.22, 0, largura * 0.22]) {
    const copia = new THREE.Mesh(iconeGeo, iconeMat);
    copia.position.set(x, altura - 0.35, -0.15);
    copia.rotation.y = Math.PI;
    g.add(copia);
  }

  const toldoGrupo = new THREE.Group();
  const texListras = texturaDeListras(toldo[0], toldo[1], 10);
  const pano = malha(
    new THREE.BoxGeometry(largura * 0.98, 0.08, 1.35),
    material(0xffffff, { map: texListras, roughness: 0.8 }),
    { sombra: false },
  );
  pano.position.set(0, 0, -0.62);
  pano.rotation.x = -0.3;
  toldoGrupo.add(pano);
  const babado = malha(
    new THREE.CylinderGeometry(0.11, 0.11, largura * 0.98, 12),
    material(new THREE.Color(toldo[0]).getHex(), { roughness: 0.7 }),
  );
  babado.rotation.z = Math.PI / 2;
  babado.position.set(0, -0.2, -1.28);
  toldoGrupo.add(babado);
  toldoGrupo.position.set(0, 2.25, 0);
  g.add(toldoGrupo);

  const placa = placaDeFigura(figura, 1.7);
  placa.position.set(0, altura + 1.5, profundidade / 2);
  g.add(placa);

  g.userData = { placa, toldo: toldoGrupo, porta, figura };
  return g;
}

/** Ponto de ônibus: placa redonda azul + banco de madeira. Sem telhado. Frente -z. */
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
  const matPlaca = materialPlacaBasico('onibus.svg', { borda: '#2f6fe8' });
  const geoPlaca = new THREE.CircleGeometry(0.42, 32);
  const placa = new THREE.Mesh(geoPlaca, matPlaca);
  placa.position.set(-1.05, 2.75, 0.18);
  placa.rotation.y = Math.PI;
  const verso = new THREE.Mesh(geoPlaca, matPlaca);
  verso.rotation.y = 0;
  verso.position.set(-1.05, 2.75, 0.32);
  g.add(placa, verso);
  g.userData = { assento: new THREE.Vector3(0.3, 0.53, 0.25) };
  return g;
}

function geometriaDeEstrela() {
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
  return geometria;
}

/** Estrela dourada gordinha inclinada 0,86 rad para encarar a câmera do jogo. */
export function criarEstrela() {
  const g = new THREE.Group();
  const estrela = malha(
    geometriaDeEstrela(),
    material(COR_NOVA.estrela, { roughness: 0.3, metalness: 0.25, emissive: 0xffa800, emissiveIntensity: 0.35 }),
  );
  const inclinacao = new THREE.Group();
  inclinacao.rotation.x = 0.86;
  inclinacao.add(estrela);
  g.add(inclinacao);
  const matBrilho = new THREE.SpriteMaterial({
    map: texturaDeHalo(),
    color: 0xfff1a0,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  matBrilho.userData.proprio = true;
  const brilho = new THREE.Sprite(matBrilho);
  brilho.scale.set(1.9, 1.9, 1);
  g.add(brilho);
  const matSombra = new THREE.MeshBasicMaterial({
    color: 0x000000, transparent: true, opacity: 0.18, depthWrite: false,
  });
  matSombra.userData.proprio = true;
  const sombra = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), matSombra);
  sombra.rotation.x = -Math.PI / 2;
  g.add(sombra);
  g.userData = { estrela, brilho, sombra };
  return g;
}

/** Conjunto de estrelas instanciadas (corpo + halo + sombra em 3 chamadas de desenho). */
export function criarEstrelasInstanciadas(maximo = 5, { economica = false } = {}) {
  const g = new THREE.Group();
  const geoCorpo = geometriaDeEstrela();
  const matCorpo = material(COR_NOVA.estrela, {
    roughness: 0.3, metalness: 0.25, emissive: 0xffa800, emissiveIntensity: 0.35,
  });
  const estrelas = new THREE.InstancedMesh(geoCorpo, matCorpo, maximo);
  estrelas.castShadow = !economica;
  estrelas.receiveShadow = false;
  estrelas.frustumCulled = false;
  estrelas.count = 0;

  const matBrilho = new THREE.MeshBasicMaterial({
    map: texturaDeHalo(),
    color: 0xfff1a0,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  matBrilho.userData.proprio = true;
  const brilhos = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.9, 1.9), matBrilho, maximo);
  brilhos.frustumCulled = false;
  brilhos.count = 0;

  const matSombra = new THREE.MeshBasicMaterial({
    color: 0x000000, transparent: true, opacity: 0.18, depthWrite: false,
  });
  matSombra.userData.proprio = true;
  const sombras = new THREE.InstancedMesh(new THREE.CircleGeometry(0.42, 24), matSombra, maximo);
  sombras.frustumCulled = false;
  sombras.count = 0;

  g.add(sombras, estrelas, brilhos);
  g.userData = { estrelas, brilhos, sombras, maximo };
  return g;
}

/** Poça de lama plana, escura e brilhante, com borda de respingos e reflexos. */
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
  for (const [x, z, a] of [[-0.9, 1.15, 0.5], [1.25, -0.4, 0.42], [-1.35, -0.8, 0.3]]) {
    const respingo = malha(new THREE.CylinderGeometry(a * 0.35, a * 0.35, 0.02, 14), borda, { sombra: false });
    respingo.scale.set(1, 1, 0.7);
    respingo.position.set(x * raio * 0.8, 0.012, z * raio * 0.8);
    bruto.add(respingo);
  }
  const matReflexo = material(0xffffff, {
    roughness: 0.2,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    emissive: 0xffffff,
    emissiveIntensity: 0.35,
  });
  for (const [x, z, l] of [[-0.3, -0.25, 0.7], [0.35, 0.3, 0.45]]) {
    const reflexo = malha(new THREE.CircleGeometry(0.12, 12), matReflexo, { sombra: false, recebe: false });
    reflexo.rotation.x = -Math.PI / 2;
    reflexo.scale.set(l * 4, 1, 1);
    reflexo.position.set(x * raio * 0.6, 0.045, z * raio * 0.6);
    g.add(reflexo);
  }
  g.add(juntarPorMaterial(bruto));
  return g;
}

/**
 * Lava-rápido: pórtico azul por cima da rua, duas escovas listradas, placa do carro e
 * bolhas em InstancedMesh (metade das bolhas na qualidade econômica).
 */
export function criarLavaRapido({ larguraRua = 4.4, economica = false } = {}) {
  const g = new THREE.Group();
  const estatico = new THREE.Group();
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
  const texAviso = texturaDeListras('#ffd23f', '#2b2f36', 16);
  const matAviso = material(0xffffff, { map: texAviso, roughness: 0.7 });
  for (const z of [-0.71, 0.71]) {
    const faixa = malha(new THREE.PlaneGeometry(meio * 2, 0.22), matAviso, { sombra: false });
    faixa.position.set(0, alturaViga, z);
    if (z < 0) faixa.rotation.y = Math.PI;
    bruto.add(faixa);
  }

  const escovas = [];
  const texturaEscova = texturaDeListras('#2fa8ff', '#ffd23f', 8);
  texturaEscova.wrapS = THREE.RepeatWrapping;
  const matEscova = material(0xffffff, { map: texturaEscova, roughness: 0.95 });
  const geoEscova = new THREE.CylinderGeometry(0.42, 0.42, 2.3, 20);
  for (const x of [-(larguraRua / 2 - 0.15), larguraRua / 2 - 0.15]) {
    const px = x + Math.sign(x) * 0.55;
    const escova = malha(geoEscova, matEscova, { sombra: false });
    escova.position.set(px, 1.4, 0);
    const eixo = malha(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 8), material(0xd0d6dc), { sombra: false });
    eixo.position.set(px, 1.9, 0);
    bruto.add(eixo);
    g.add(escova);
    escovas.push(escova);
  }

  estatico.add(juntarPorMaterial(bruto));
  const placa = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 32),
    materialPlacaBasico('carro.svg', { borda: '#2fa8ff' }),
  );
  placa.position.set(0, alturaViga + 0.55, -0.74);
  placa.rotation.y = Math.PI;
  estatico.add(placa);
  g.add(estatico);

  const quantidade = economica ? 13 : 26;
  const bolhas = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.16, 14, 10),
    material(COR_NOVA.bolha, {
      roughness: 0.05,
      metalness: 0.1,
      transparent: true,
      opacity: 0.6,
      emissive: 0x9fd4f5,
      emissiveIntensity: 0.25,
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
  g.userData = { estatico, escovas, bolhas, placa, quantidadeBolhas: quantidade };
  return g;
}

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
 * Bichinho morador/passageiro, ~1 m de altura, frente -z:
 * 'cachorro' | 'gato' | 'coelho' | 'pato'.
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

/**
 * Acessórios do carrinho azul (coordenadas do modelo, antes do scale 1,2; teto em y = 1,37):
 * bagageiro sempre visível, teto solar e lama escondidos até o uso.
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

  const tetoSolar = caixaRedonda(0.66, 0.02, 0.56, 0.08, 0x1d2433, { roughness: 0.4 });
  tetoSolar.castShadow = false;
  tetoSolar.position.set(0, 1.375, -0.12);
  tetoSolar.visible = false;
  g.add(tetoSolar);

  const lama = new THREE.Group();
  const lamaBruta = new THREE.Group();
  const lamaMat = material(COR_NOVA.lama, { roughness: 0.35 });
  for (const lado of [-1, 1]) {
    const faixa = caixaRedonda(0.08, 0.26, 2.2, 0.04, lamaMat);
    faixa.castShadow = false;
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

/**
 * Item comprado / devolvido: 'pao' | 'pizza' | 'frutas' | 'bolo'.
 */
export const ESCALA_ITEM_NO_CARRO = 1.25;

export function criarItem(tipo) {
  const g = new THREE.Group();
  const bruto = new THREE.Group();
  if (tipo === 'pao') {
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
      materialPlacaBasico('pizza.svg', { borda: '#e8333a' }),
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
    const brancoBolo = material(0xffffff, { roughness: 0.55 });
    const prato = malha(new THREE.CylinderGeometry(0.36, 0.33, 0.04, 24), brancoBolo, { sombra: false });
    prato.position.y = 0.02;
    const massa = malha(new THREE.CylinderGeometry(0.28, 0.28, 0.3, 24), material(0xffd45c, { roughness: 0.7 }), { sombra: false });
    massa.position.y = 0.19;
    const recheio = malha(new THREE.CylinderGeometry(0.285, 0.285, 0.05, 24), material(0xff7aa8, { roughness: 0.6 }), { sombra: false });
    recheio.position.y = 0.19;
    const coberturaMat = material(0xfff8f0, { roughness: 0.55 });
    const cobertura = malha(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 24), coberturaMat, { sombra: false });
    cobertura.position.y = 0.37;
    bruto.add(prato, massa, recheio, cobertura);
    for (let k = 0; k < 8; k += 1) {
      const a = (k / 8) * Math.PI * 2;
      const pingo = malha(new THREE.SphereGeometry(0.06, 8, 6), coberturaMat, { sombra: false });
      pingo.scale.set(1, 1.6, 0.6);
      pingo.position.set(Math.cos(a) * 0.29, 0.31, Math.sin(a) * 0.29);
      pingo.rotation.y = -a;
      bruto.add(pingo);
    }
    const cereja = malha(new THREE.SphereGeometry(0.08, 14, 10), material(0xe8333a, { roughness: 0.55 }), { sombra: false });
    cereja.position.y = 0.48;
    const cabinho = malha(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 5), material(0x3f9e4f), { sombra: false });
    cabinho.position.set(0.03, 0.57, 0);
    cabinho.rotation.z = -0.4;
    bruto.add(cereja, cabinho);
  }
  g.add(juntarPorMaterial(bruto));
  g.userData = { tipo };
  return g;
}

const COR_HOSPITAL = Object.freeze({
  vermelho: 0xe8333a,
  escuro: 0x2b2f36,
  hospital: 0xf7f9fc,
  hospitalRodape: 0xd5dce6,
  moldura: 0xc3cfdd,
});

/** Cruz vermelha de pontas arredondadas, centrada num quadrado de lado `tamanho`. */
export function desenharCruz(ctx, tamanho, cor = '#e8333a') {
  const braco = tamanho * 0.32;
  const comprimento = tamanho * 0.9;
  const margem = (tamanho - comprimento) / 2;
  ctx.fillStyle = cor;
  ctx.beginPath();
  ctx.roundRect((tamanho - braco) / 2, margem, braco, comprimento, braco * 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(margem, (tamanho - braco) / 2, comprimento, braco, braco * 0.2);
  ctx.fill();
}

const cacheTexturasHospital = new Map();
const cacheMateriaisHospital = new Map();

function texturaDeCanvasHospital(chave, largura, altura, pintar) {
  if (cacheTexturasHospital.has(chave)) return cacheTexturasHospital.get(chave);
  const tela = document.createElement('canvas');
  tela.width = largura;
  tela.height = altura;
  pintar(tela.getContext('2d'));
  const textura = new THREE.CanvasTexture(tela);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 8;
  cacheTexturasHospital.set(chave, textura);
  return textura;
}

function materialBasicoHospital(chave, textura) {
  if (cacheMateriaisHospital.has(chave)) return cacheMateriaisHospital.get(chave);
  const mat = new THREE.MeshBasicMaterial({ map: textura });
  cacheMateriaisHospital.set(chave, mat);
  return mat;
}

/** Placa redonda: fundo branco, borda vermelha e a cruz (igual às placas das lojas). */
export function texturaDaPlacaDoHospital() {
  return texturaDeCanvasHospital('placa-hospital', 256, 256, c => {
    c.fillStyle = '#e8333a';
    c.beginPath();
    c.arc(128, 128, 124, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(128, 128, 104, 0, Math.PI * 2);
    c.fill();
    c.translate(128 - 70, 128 - 70);
    desenharCruz(c, 140);
  });
}

/** Faixa vermelha da marquise com o nome em caixa alta (para o adulto; a criança vê a cor). */
export function texturaDaFaixa(texto) {
  return texturaDeCanvasHospital(`faixa-${texto}`, 1024, 128, c => {
    c.fillStyle = '#e8333a';
    c.fillRect(0, 0, 1024, 128);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold 78px "Fredoka One", system-ui, sans-serif';
    c.fillText(texto, 512, 70);
  });
}

/** Heliponto: círculo escuro, anel branco e o H. */
export function texturaDoHeliponto() {
  return texturaDeCanvasHospital('heliponto', 256, 256, c => {
    c.fillStyle = '#5b6370';
    c.beginPath();
    c.arc(128, 128, 126, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 12;
    c.beginPath();
    c.arc(128, 128, 104, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#ffffff';
    c.fillRect(78, 66, 26, 124);
    c.fillRect(152, 66, 26, 124);
    c.fillRect(78, 115, 100, 26);
  });
}

export function janelaDoHospital(grupo, x, y, z, giro = 0) {
  const janela = new THREE.Group();
  const moldura = caixa(1.0, 0.95, 0.08, COR_HOSPITAL.moldura);
  const vidroJanela = caixa(0.82, 0.77, 0.1, COR.vidro, { roughness: 0.15, metalness: 0.1 });
  const cruzV = caixa(0.06, 0.77, 0.12, COR_HOSPITAL.moldura);
  for (const p of [moldura, vidroJanela, cruzV]) {
    p.castShadow = false;
    janela.add(p);
  }
  janela.position.set(x, y, z);
  janela.rotation.y = giro;
  grupo.add(janela);
}

/**
 * Hospital: prédio branco de térreo + 2 andares com faixa vermelha, placa redonda na fachada,
 * entrada do pronto-socorro com portas de vidro corrediças, marquise e heliponto no teto.
 */
export function criarHospital({ largura = 7.2, profundidade = 7, andares = 2 } = {}) {
  const g = new THREE.Group();
  const bruto = new THREE.Group();
  const alturaAndar = 2.2;
  const altura = alturaAndar * (andares + 1);
  const branco = material(COR_HOSPITAL.hospital, { roughness: 0.7 });
  const vermelho = material(COR_HOSPITAL.vermelho, { roughness: 0.55 });

  const corpo = caixa(largura, altura, profundidade, branco);
  corpo.position.set(0, altura / 2, -profundidade / 2);
  const rodape = caixa(largura + 0.08, 0.32, profundidade + 0.08, COR_HOSPITAL.hospitalRodape);
  rodape.position.set(0, 0.16, -profundidade / 2);
  bruto.add(corpo, rodape);

  // Faixa vermelha em volta, no alto do térreo.
  for (const [l, p, x, z] of [
    [largura + 0.12, 0.08, 0, 0.03],
    [largura + 0.12, 0.08, 0, -profundidade - 0.03],
    [0.08, profundidade + 0.12, largura / 2 + 0.03, -profundidade / 2],
    [0.08, profundidade + 0.12, -largura / 2 - 0.03, -profundidade / 2],
  ]) {
    const faixa = caixa(l, 0.36, p, vermelho);
    faixa.position.set(x, alturaAndar + 0.12, z);
    faixa.castShadow = false;
    bruto.add(faixa);
  }

  // Laje, mureta e heliponto.
  const laje = caixa(largura - 0.1, 0.06, profundidade - 0.1, 0xb9c0c9);
  laje.position.set(0, altura + 0.03, -profundidade / 2);
  laje.castShadow = false;
  bruto.add(laje);
  for (const [l, p, x, z] of [
    [largura + 0.2, 0.2, 0, 0.0],
    [largura + 0.2, 0.2, 0, -profundidade],
    [0.2, profundidade, largura / 2, -profundidade / 2],
    [0.2, profundidade, -largura / 2, -profundidade / 2],
  ]) {
    const mureta = caixa(l, 0.4, p, 0xffffff);
    mureta.position.set(x, altura + 0.2, z);
    bruto.add(mureta);
  }
  const heliponto = new THREE.Mesh(
    new THREE.CircleGeometry(1.8, 32),
    material(0xffffff, { map: texturaDoHeliponto(), roughness: 0.8 }),
  );
  heliponto.rotation.x = -Math.PI / 2;
  heliponto.rotation.z = Math.PI; // o H fica de pé para quem olha da câmera do jogo
  heliponto.position.set(0, altura + 0.07, -profundidade + 2.15);
  heliponto.receiveShadow = true;
  g.add(heliponto);

  // Janelas dos andares (fachada e fundos) e das laterais; a coluna do meio da fachada fica
  // livre para a placa da cruz.
  const colunas = [-2.75, -1.6, 1.6, 2.75].map(x => x * (largura / 7.2));
  for (let a = 1; a <= andares; a += 1) {
    const y = alturaAndar * a + 1.1;
    for (const x of colunas) {
      janelaDoHospital(bruto, x, y, 0.04);
      janelaDoHospital(bruto, x, y, -profundidade - 0.04, Math.PI);
    }
    janelaDoHospital(bruto, 0, y, -profundidade - 0.04, Math.PI);
    for (const z of [-profundidade * 0.25, -profundidade * 0.5, -profundidade * 0.75]) {
      janelaDoHospital(bruto, largura / 2 + 0.04, y, z, Math.PI / 2);
      janelaDoHospital(bruto, -largura / 2 - 0.04, y, z, -Math.PI / 2);
    }
  }
  const texPlaca = texturaDaPlacaDoHospital();
  const placaFachada = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 32),
    materialBasicoHospital('placa-fachada', texPlaca),
  );
  placaFachada.position.set(0, alturaAndar * 1.5 + 1.1, 0.06);
  g.add(placaFachada);

  // Térreo: vitrines dos lados e a entrada do pronto-socorro no meio.
  for (const lado of [-1, 1]) {
    const vitrine = caixa(1.9, 1.25, 0.1, COR.vidro, { roughness: 0.15, metalness: 0.1 });
    vitrine.position.set(lado * 2.45 * (largura / 7.2), 1.2, 0.05);
    vitrine.castShadow = false;
    bruto.add(vitrine);
  }
  const batente = caixa(2.3, 2.3, 0.08, COR_HOSPITAL.escuro);
  batente.position.set(0, 1.15, 0.03);
  batente.castShadow = false;
  bruto.add(batente);
  const portas = [-1, 1].map(lado => {
    const folha = caixa(1.0, 2.05, 0.08, COR.vidro, { roughness: 0.1, metalness: 0.2 });
    folha.position.set(lado * 0.52, 1.08, 0.09);
    folha.castShadow = false;
    folha.userData.xFechada = lado * 0.52;
    folha.userData.lado = lado;
    folha.userData.dinamico = true;
    g.add(folha);
    return folha;
  });
  const tapete = caixa(2.2, 0.03, 1.3, vermelho);
  tapete.position.set(0, 0.015, 0.7);
  tapete.castShadow = false;
  bruto.add(tapete);

  // Marquise sobre a calçada, com colunas e a faixa vermelha “PRONTO-SOCORRO”.
  const marquise = caixaRedonda(3.6, 0.22, 1.7, 0.06, branco, undefined, 2);
  marquise.position.set(0, 2.62, 0.85);
  bruto.add(marquise);
  const faixaMarquise = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 0.45),
    materialBasicoHospital('faixa-pronto-socorro', texturaDaFaixa('PRONTO-SOCORRO')),
  );
  faixaMarquise.position.set(0, 2.62, 1.711);
  g.add(faixaMarquise);
  for (const lado of [-1, 1]) {
    const coluna = malha(new THREE.CylinderGeometry(0.08, 0.08, 2.52, 12), branco);
    coluna.position.set(lado * 1.62, 1.26, 1.52);
    bruto.add(coluna);
  }
  g.add(juntarPorMaterial(bruto));

  // Placa flutuante (sprite) sobre a frente do telhado: a mesma das lojas, com a cruz.
  const placa = new THREE.Sprite(new THREE.SpriteMaterial({ map: texPlaca, depthWrite: false }));
  placa.scale.set(1.8, 1.8, 1);
  placa.position.set(0, altura + 1.5, -0.35);
  placa.renderOrder = 5;
  g.add(placa);

  g.userData = { placa, portas, entrada: new THREE.Vector3(0, 0, 0.35), altura };
  return g;
}

/** Abre as portas de vidro do pronto-socorro: `quanto` de 0 a 1 (correm 0,9 m para os lados). */
export function abrirPortasDoHospital(hospital, quanto) {
  const portas = hospital?.userData?.portas || hospital?.portas || [];
  for (const folha of portas) {
    folha.position.x = folha.userData.xFechada + folha.userData.lado * 0.9 * quanto;
  }
}
