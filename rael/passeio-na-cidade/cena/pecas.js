/**
 * pecas.js — fábricas das peças 3D do Passeio na Cidade, copiadas da referência
 * em docs/planos/passeio-na-cidade-referencia/cena.js.
 *
 * Nenhuma cor ou posição de mundo é sorteada ou fixada aqui: tudo vem por parâmetro.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  COR,
  material,
  texturaDeHalo,
  texturaDeListras,
  texturaDeNumero,
  texturaDePlaca,
} from './materiais.js';

export function malha(geometria, mat, { sombra = true, recebe = true } = {}) {
  const m = new THREE.Mesh(geometria, mat);
  m.castShadow = sombra;
  m.receiveShadow = recebe;
  return m;
}

export function caixa(l, a, p, cor, extra) {
  return malha(
    new THREE.BoxGeometry(l, a, p),
    typeof cor === 'number' ? material(cor, extra) : cor,
  );
}

export function caixaRedonda(l, a, p, raio, cor, extra, segmentos = 4) {
  return malha(
    new RoundedBoxGeometry(l, a, p, segmentos, raio),
    typeof cor === 'number' ? material(cor, extra) : cor,
  );
}

const materiaisVertice = new Map();

function materialPorCorDeVertice(mat, { agruparFoscas = true } = {}) {
  const emissivo = mat.emissive ? mat.emissive.getHex() : 0;
  const ehFosca = agruparFoscas
    && mat.metalness === 0
    && !mat.transparent
    && mat.roughness >= 0.5
    && emissivo === 0;

  const roughness = ehFosca ? 0.78 : Number(mat.roughness.toFixed(2));
  const metalness = ehFosca ? 0 : Number(mat.metalness.toFixed(2));
  const chave = [
    roughness,
    metalness,
    emissivo,
    Number(mat.emissiveIntensity.toFixed(2)),
    mat.transparent ? 1 : 0,
    Number(mat.opacity.toFixed(2)),
  ].join('|');

  if (!materiaisVertice.has(chave)) {
    materiaisVertice.set(chave, new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness,
      metalness,
      emissive: emissivo,
      emissiveIntensity: mat.emissiveIntensity,
      transparent: mat.transparent,
      opacity: mat.opacity,
    }));
  }
  return materiaisVertice.get(chave);
}

function pintarVertices(geometria, cor) {
  const quantidade = geometria.attributes.position.count;
  const cores = new Float32Array(quantidade * 3);
  for (let i = 0; i < quantidade; i += 1) {
    const base = i * 3;
    cores[base] = cor.r;
    cores[base + 1] = cor.g;
    cores[base + 2] = cor.b;
  }
  geometria.setAttribute('color', new THREE.BufferAttribute(cores, 3));
}

/**
 * Junta as malhas de um grupo por material/sombra, pintando cores nos vértices
 * para unir peças de cores variadas num mesmo material e manter poucas chamadas.
 */
export function juntarPorMaterial(
  grupo,
  { ignorarDinamicos = false, agruparFoscas = true } = {},
) {
  grupo.updateMatrixWorld(true);
  const baldes = new Map();
  const descartar = [];

  grupo.traverse(obj => {
    if (!obj.isMesh) return;
    if (ignorarDinamicos && obj.userData.dinamico) return;

    const base = obj.geometry;
    const geom = base.index ? base.toNonIndexed() : base.clone();
    geom.applyMatrix4(obj.matrixWorld);
    descartar.push(base);

    const mat = obj.material;
    if (mat.flatShading) {
      // Em geometria não indexada, recalcular normais gera facetas planas sem precisar de outro material.
      geom.computeVertexNormals();
    }

    let matDestino = mat;
    let chaveMat = `mat:${mat.uuid}`;
    if (mat.isMeshStandardMaterial && !mat.map && (!mat.vertexColors || mat.color?.getHex?.() === 0xffffff)) {
      if (!geom.attributes.color) {
        pintarVertices(geom, mat.color);
      }
      if (geom.attributes.uv) {
        geom.deleteAttribute('uv');
      }
      matDestino = materialPorCorDeVertice(mat, { agruparFoscas });
      chaveMat = `vcol:${matDestino.uuid}`;
    }

    const atributos = Object.keys(geom.attributes).sort().join(',');
    const chave = `${chaveMat}|${obj.castShadow}|${obj.receiveShadow}|${atributos}`;
    if (!baldes.has(chave)) {
      baldes.set(chave, {
        mat: matDestino,
        castShadow: obj.castShadow,
        receiveShadow: obj.receiveShadow,
        geometrias: [],
      });
    }
    baldes.get(chave).geometrias.push(geom);
  });

  const resultado = new THREE.Group();
  for (const balde of baldes.values()) {
    const unida = balde.geometrias.length === 1
      ? balde.geometrias[0]
      : mergeGeometries(balde.geometrias, false);
    if (!unida) throw new Error('Falha ao juntar geometrias por material.');
    unida.computeBoundingSphere();
    unida.computeBoundingBox();
    resultado.add(malha(unida, balde.mat, {
      sombra: balde.castShadow,
      recebe: balde.receiveShadow,
    }));
    if (balde.geometrias.length > 1) {
      balde.geometrias.forEach(g => g.dispose());
    }
  }
  descartar.forEach(g => g.dispose());
  return resultado;
}

/** Sprite: sempre virado para a câmera. Toda informação de missão usa isto. */
export function placaFlutuante(numero, tamanho = 1.6) {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: texturaDeNumero(numero), depthWrite: false }),
  );
  sprite.scale.set(tamanho, tamanho, 1);
  sprite.renderOrder = 5;
  return sprite;
}

function janela(grupoAlvo, x, y, z, giro = 0) {
  const grupo = new THREE.Group();
  const moldura = caixa(1.0, 1.0, 0.08, 0xffffff);
  const vidro = caixa(0.8, 0.8, 0.1, COR.vidro, { roughness: 0.15, metalness: 0.1 });
  const cruzV = caixa(0.07, 0.8, 0.12, 0xffffff);
  const cruzH = caixa(0.8, 0.07, 0.12, 0xffffff);
  for (const p of [moldura, vidro, cruzV, cruzH]) {
    p.castShadow = false;
    grupo.add(p);
  }
  grupo.position.set(x, y, z);
  grupo.rotation.y = giro;
  grupoAlvo.add(grupo);
}

/**
 * Casa: paredes, telhado de duas águas com o triângulo para a frente, porta,
 * janelas com moldura branca, chaminé opcional e placas quando numerada.
 */
export function criarCasa({
  largura = 4,
  profundidade = 4.2,
  corParede = COR.paredes[0],
  corTelhado = COR.telhados[0],
  chamine = false,
  numero,
} = {}) {
  const g = new THREE.Group();
  const altura = 2.6;

  const parede = caixa(largura, altura, profundidade, corParede);
  parede.position.set(0, altura / 2, -profundidade / 2);
  g.add(parede);

  const beiral = 0.3;
  const alturaTelhado = 1.7;
  const forma = new THREE.Shape();
  forma.moveTo(-largura / 2 - beiral, 0);
  forma.lineTo(largura / 2 + beiral, 0);
  forma.lineTo(0, alturaTelhado);
  forma.closePath();
  const telhado = malha(
    new THREE.ExtrudeGeometry(forma, { depth: profundidade + beiral * 2, bevelEnabled: false }),
    material(corTelhado, { roughness: 0.7 }),
  );
  telhado.position.set(0, altura, -profundidade - beiral);
  g.add(telhado);

  const oitao = new THREE.Shape();
  oitao.moveTo(-largura / 2, 0);
  oitao.lineTo(largura / 2, 0);
  oitao.lineTo(0, alturaTelhado - 0.35);
  oitao.closePath();
  const fachada = malha(new THREE.ShapeGeometry(oitao), material(corParede));
  fachada.position.set(0, altura, 0.01);
  g.add(fachada);

  const janelinha = caixa(0.7, 0.7, 0.08, COR.vidro, { roughness: 0.15, metalness: 0.1 });
  janelinha.position.set(0, altura + 0.55, 0.05);
  janelinha.castShadow = false;
  g.add(janelinha);

  const portaBruta = new THREE.Group();
  const portaMesh = caixa(0.95, 1.7, 0.1, COR.porta);
  portaMesh.position.set(0.475, 0.85, 0);
  portaMesh.castShadow = false;
  const macaneta = malha(
    new THREE.SphereGeometry(0.06, 12, 8),
    material(0xffd23f),
  );
  macaneta.position.set(0.775, 0.85, 0.08);
  macaneta.castShadow = false;
  portaBruta.add(portaMesh, macaneta);

  const grupoPorta = juntarPorMaterial(portaBruta);
  const dobraX = -largura * 0.18 - 0.475;
  grupoPorta.position.set(dobraX, 0, 0.05);

  const degrau = caixa(1.3, 0.12, 0.5, COR.meioFio);
  degrau.position.set(-largura * 0.18, 0.06, 0.25);
  degrau.castShadow = false;
  g.add(grupoPorta, degrau);

  janela(g, largura * 0.22, 1.45, 0.05);
  janela(g, 0, 1.45, -profundidade - 0.05, Math.PI);
  janela(g, largura / 2 + 0.05, 1.45, -profundidade / 2, Math.PI / 2);
  janela(g, -largura / 2 - 0.05, 1.45, -profundidade / 2, -Math.PI / 2);

  if (chamine) {
    const chamineMesh = caixa(0.45, 1.1, 0.45, 0xc9b8a6);
    chamineMesh.position.set(largura * 0.25, altura + 1.15, -profundidade * 0.6);
    g.add(chamineMesh);
  }

  if (numero) {
    grupoPorta.traverse(obj => {
      if (obj.isMesh) obj.userData.dinamico = true;
    });
    const placa = new THREE.Mesh(
      new THREE.CircleGeometry(0.32, 32),
      new THREE.MeshBasicMaterial({ map: texturaDeNumero(numero) }),
    );
    placa.position.set(-largura * 0.18, 2.05, 0.11);
    g.add(placa);

    const flutuante = placaFlutuante(numero, 1.5);
    flutuante.position.set(0, altura + alturaTelhado + 0.7, -profundidade / 2);
    g.add(flutuante);
    g.userData = { numero, placa: flutuante, porta: grupoPorta };
  }
  return g;
}

/** Prédio baixo (1 a 3 andares + térreo) com laje, mureta, caixa d'água e toldo opcional. */
export function criarPredio({
  largura = 6,
  profundidade = 5,
  andares = 2,
  cor = COR.predios[0],
  toldo,
} = {}) {
  const g = new THREE.Group();
  const alturaAndar = 2.2;
  const altura = alturaAndar * (andares + 1);

  const corpo = caixa(largura, altura, profundidade, cor);
  corpo.position.set(0, altura / 2, -profundidade / 2);
  g.add(corpo);

  const laje = caixa(largura - 0.1, 0.06, profundidade - 0.1, 0xb9c0c9);
  laje.position.set(0, altura + 0.03, -profundidade / 2);
  laje.castShadow = false;
  g.add(laje);

  for (const [l, p, x, z] of [
    [largura + 0.2, 0.2, 0, 0.0],
    [largura + 0.2, 0.2, 0, -profundidade],
    [0.2, profundidade, largura / 2, -profundidade / 2],
    [0.2, profundidade, -largura / 2, -profundidade / 2],
  ]) {
    const mureta = caixa(l, 0.4, p, 0xffffff);
    mureta.position.set(x, altura + 0.2, z);
    g.add(mureta);
  }

  const caixaDagua = caixa(1.2, 0.9, 1.2, 0xd0d6dc);
  caixaDagua.position.set(largura * 0.25, altura + 0.6, -profundidade * 0.6);
  g.add(caixaDagua);

  const colunas = Math.max(2, Math.floor(largura / 1.6));
  for (let a = 1; a <= andares; a += 1) {
    for (let c = 0; c < colunas; c += 1) {
      const x = -largura / 2 + (largura / colunas) * (c + 0.5);
      janela(g, x, alturaAndar * a + 1.1, 0.04);
      janela(g, x, alturaAndar * a + 1.1, -profundidade - 0.04, Math.PI);
    }
    for (const z of [-profundidade * 0.3, -profundidade * 0.7]) {
      janela(g, largura / 2 + 0.04, alturaAndar * a + 1.1, z, Math.PI / 2);
      janela(g, -largura / 2 - 0.04, alturaAndar * a + 1.1, z, -Math.PI / 2);
    }
  }

  const vitrine = caixa(largura * 0.55, 1.4, 0.1, COR.vidro, { roughness: 0.15, metalness: 0.1 });
  vitrine.position.set(largura * 0.15, 1.05, 0.05);
  vitrine.castShadow = false;
  const porta = caixa(1.0, 1.9, 0.1, 0x3d6fa8);
  porta.position.set(-largura * 0.33, 0.95, 0.05);
  porta.castShadow = false;
  g.add(vitrine, porta);

  if (toldo) {
    const textura = texturaDeListras(toldo[0], toldo[1], 8);
    const pano = malha(
      new THREE.BoxGeometry(largura * 0.95, 0.08, 1.2),
      new THREE.MeshStandardMaterial({ map: textura, roughness: 0.8 }),
      { sombra: false },
    );
    pano.position.set(0, 2.05, 0.55);
    pano.rotation.x = 0.28;
    g.add(pano);
  }
  return g;
}

/** Árvore ou arbusto: tronco + três bolas facetadas. */
export function criarArvore({ pequena = false, corFolha = COR.folhas[0] } = {}) {
  const g = new THREE.Group();
  const escala = pequena ? 0.6 : 1;
  if (!pequena) {
    const tronco = malha(new THREE.CylinderGeometry(0.16, 0.22, 1.3, 8), material(COR.tronco));
    tronco.position.y = 0.65;
    g.add(tronco);
  }
  const folha = material(corFolha, { flatShading: true, roughness: 0.85 });
  for (const [x, y, z, r] of [
    [0, 1.9, 0, 1.0],
    [0.55, 1.6, 0.25, 0.75],
    [-0.45, 1.65, -0.2, 0.7],
  ]) {
    const bola = malha(new THREE.IcosahedronGeometry(r, 1), folha);
    bola.position.set(x, pequena ? y - 1.3 : y, z);
    g.add(bola);
  }
  g.scale.setScalar(escala);
  return g;
}

export function criarPoste() {
  const g = new THREE.Group();
  const haste = malha(
    new THREE.CylinderGeometry(0.07, 0.09, 3.2, 8),
    material(0x4a5160),
  );
  haste.position.y = 1.6;
  const lampada = malha(
    new THREE.SphereGeometry(0.28, 16, 12),
    material(0xfff6d8, { emissive: 0xfff0b8, emissiveIntensity: 0.4 }),
    { sombra: false },
  );
  lampada.position.y = 3.35;
  g.add(haste, lampada);
  return g;
}

/** Carrinho azul do Rael: frente em -z no modelo. */
export function criarCarrinho(cor = COR.carro, { adicionarAoCorpo } = {}) {
  const g = new THREE.Group();
  const corpoBruto = new THREE.Group();
  const pintura = material(cor, { roughness: 0.35, metalness: 0.15 });

  const chassi = caixaRedonda(1.5, 0.52, 2.35, 0.22, pintura);
  chassi.position.y = 0.5;
  const cabine = caixaRedonda(1.2, 0.6, 1.25, 0.2, material(COR.vidro, { roughness: 0.08, metalness: 0.3 }));
  cabine.position.set(0, 0.98, 0.15);
  cabine.castShadow = false;
  const teto = caixaRedonda(1.26, 0.14, 1.15, 0.06, pintura);
  teto.position.set(0, 1.3, 0.15);
  corpoBruto.add(chassi, cabine, teto);

  for (const z of [-1.2, 1.2]) {
    const parachoque = caixaRedonda(1.56, 0.2, 0.18, 0.08, 0xe9edf2, { roughness: 0.4, metalness: 0.4 });
    parachoque.position.set(0, 0.34, z);
    parachoque.castShadow = false;
    corpoBruto.add(parachoque);
  }
  for (const x of [-0.42, 0.42]) {
    const farol = malha(
      new THREE.SphereGeometry(0.14, 16, 12),
      material(0xfffbe6, { emissive: 0xfff3b0, emissiveIntensity: 0.9 }),
      { sombra: false },
    );
    farol.scale.z = 0.5;
    farol.position.set(x, 0.56, -1.18);
    const lanterna = caixa(0.26, 0.14, 0.06, COR.luzVermelha, { emissive: 0xff2a2a, emissiveIntensity: 0.5 });
    lanterna.position.set(x, 0.6, 1.18);
    lanterna.castShadow = false;
    corpoBruto.add(farol, lanterna);
  }

  const antena = malha(new THREE.CylinderGeometry(0.015, 0.015, 0.6, 6), material(0x2b2f36), { sombra: false });
  antena.position.set(0.45, 1.57, 0.6);
  const bolinha = malha(new THREE.SphereGeometry(0.08, 12, 8), material(0xffcc1f), { sombra: false });
  bolinha.position.set(0.45, 1.89, 0.6);
  corpoBruto.add(antena, bolinha);

  adicionarAoCorpo?.(corpoBruto);
  const corpo = juntarPorMaterial(corpoBruto);
  g.add(corpo);

  const rodas = [];
  for (const [x, z] of [
    [-0.62, -0.74],
    [0.62, -0.74],
    [-0.62, 0.76],
    [0.62, 0.76],
  ]) {
    const rodaBruta = new THREE.Group();
    const pneu = malha(new THREE.CylinderGeometry(0.3, 0.3, 0.26, 20), material(COR.pneu, { roughness: 0.9 }), { sombra: false });
    pneu.rotation.z = Math.PI / 2;
    const calota = malha(
      new THREE.CylinderGeometry(0.15, 0.15, 0.28, 16),
      material(COR.calota),
      { sombra: false },
    );
    calota.rotation.z = Math.PI / 2;
    rodaBruta.add(pneu, calota);
    const roda = juntarPorMaterial(rodaBruta);
    roda.position.set(x, 0.3, z);
    g.add(roda);
    rodas.push(roda);
  }

  const halo = texturaDeHalo();
  const contato = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 2.9),
    new THREE.MeshBasicMaterial({ map: halo, color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }),
  );
  contato.rotation.x = -Math.PI / 2;
  contato.position.y = 0.075;
  g.add(contato);
  g.userData = { corpo, rodas };
  return g;
}

/** Semáforo de três luzes; a luz acesa brilha e pinta uma mancha no asfalto. */
export function criarSemaforo() {
  const g = new THREE.Group();
  const halo = texturaDeHalo();
  const estruturaBruta = new THREE.Group();
  const haste = malha(
    new THREE.CylinderGeometry(0.1, 0.12, 3.4, 10),
    material(0x3a404b),
  );
  haste.position.y = 1.7;
  const caixaLuzes = caixaRedonda(0.6, 1.55, 0.5, 0.12, 0x2b2f36);
  caixaLuzes.position.set(0, 3.55, 0);
  estruturaBruta.add(haste, caixaLuzes);

  const cores = [
    ['vermelho', COR.luzVermelha, 4.0],
    ['amarelo', COR.luzAmarela, 3.55],
    ['verde', COR.luzVerde, 3.1],
  ];
  const luzes = {};
  for (const [nome, cor, y] of cores) {
    const lampada = malha(
      new THREE.SphereGeometry(0.17, 20, 14),
      new THREE.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: 0, roughness: 0.3 }),
      { sombra: false },
    );
    lampada.scale.z = 0.6;
    lampada.position.set(0, y, 0.24);
    const viseira = caixa(0.46, 0.05, 0.22, 0x2b2f36);
    viseira.position.set(0, y + 0.21, 0.33);
    estruturaBruta.add(viseira);

    const brilho = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: halo,
        color: cor,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        opacity: 0,
      }),
    );
    brilho.scale.set(1.3, 1.3, 1);
    brilho.position.set(0, y, 0.34);
    g.add(lampada, brilho);
    luzes[nome] = { lampada, brilho, cor };
  }
  g.add(juntarPorMaterial(estruturaBruta));

  const mancha = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 4.2),
    new THREE.MeshBasicMaterial({
      map: halo,
      color: COR.luzVermelha,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  mancha.rotation.x = -Math.PI / 2;
  mancha.position.set(-1.7, -0.08, 1.6);
  g.add(mancha);

  const pontual = new THREE.PointLight(COR.luzVermelha, 6, 7, 2);
  pontual.position.set(-0.6, 3.4, 0.9);
  g.add(pontual);

  g.userData = { luzes, mancha, pontual };
  return g;
}

export function acenderSemaforo(sinal, nome) {
  const { luzes, mancha, pontual } = sinal.userData;
  for (const [chave, luz] of Object.entries(luzes)) {
    const ligada = chave === nome;
    luz.lampada.material.emissiveIntensity = ligada ? 2.2 : 0.04;
    luz.brilho.material.opacity = ligada ? 0.9 : 0;
    luz.brilho.visible = ligada;
  }
  mancha.material.color.setHex(luzes[nome].cor);
  pontual.color.setHex(luzes[nome].cor);
}

/** Ponte levadiça: tabuleiro articulado na margem norte e torres listradas estáticas. */
export function criarPonte({ vao, meiaRua }) {
  const g = new THREE.Group();
  const tabuleiroBruto = new THREE.Group();
  const piso = caixa(meiaRua * 2, 0.3, vao, 0x9a6b45);
  piso.position.set(0, -0.15, vao / 2);
  tabuleiroBruto.add(piso);
  for (let z = 0.3; z < vao; z += 0.55) {
    const tabua = caixa(meiaRua * 2 - 0.1, 0.03, 0.06, 0x7a5235);
    tabua.position.set(0, 0.01, z);
    tabuleiroBruto.add(tabua);
  }
  for (const x of [-meiaRua + 0.08, meiaRua - 0.08]) {
    const corrimao = caixa(0.12, 0.12, vao, 0xe2553f);
    corrimao.position.set(x, 0.75, vao / 2);
    tabuleiroBruto.add(corrimao);
    for (let z = 0.3; z < vao; z += 1.0) {
      const pino = caixa(0.1, 0.75, 0.1, 0xffffff);
      pino.position.set(x, 0.38, z);
      tabuleiroBruto.add(pino);
    }
  }
  const tabuleiro = juntarPorMaterial(tabuleiroBruto);
  g.add(tabuleiro);

  const torresGrupo = new THREE.Group();
  const listras = new THREE.MeshStandardMaterial({
    map: texturaDeListras('#ffcc1f', '#2b2f36', 6),
    roughness: 0.6,
  });
  for (const x of [-meiaRua - 0.45, meiaRua + 0.45]) {
    for (const z of [-0.3, vao + 0.3]) {
      const torre = malha(new THREE.BoxGeometry(0.5, 2.0, 0.5), listras);
      torre.position.set(x, 1.0, z);
      torresGrupo.add(torre);
    }
  }
  const torres = juntarPorMaterial(torresGrupo);
  g.add(torres);
  g.userData = { tabuleiro, torres };
  return g;
}

/** Alavanca da ponte: base, haste e bola vermelha grande. */
export function criarAlavanca() {
  const g = new THREE.Group();
  const base = caixaRedonda(0.9, 0.5, 0.9, 0.1, 0x3a404b);
  base.position.y = 0.25;
  const bracoBruto = new THREE.Group();
  const haste = malha(new THREE.CylinderGeometry(0.07, 0.07, 1.2, 8), material(0xd9dde3, { metalness: 0.5 }), { sombra: false });
  haste.position.y = 0.6;
  const bola = malha(new THREE.SphereGeometry(0.24, 18, 12), material(0xe8333a, { roughness: 0.35 }), { sombra: false });
  bola.position.y = 1.25;
  bracoBruto.add(haste, bola);
  const braco = juntarPorMaterial(bracoBruto);
  braco.position.y = 0.5;
  g.add(base, braco);
  g.userData = { braco };
  return g;
}

/** Portão de duas folhas, dobradiças nas pontas; abre para dentro do parque. */
export function criarPortao({ meiaRua }) {
  const g = new THREE.Group();
  const folhas = [];
  const matGrade = material(COR.portao, { roughness: 0.4, metalness: 0.3 });

  for (const lado of [-1, 1]) {
    const dobradica = new THREE.Group();
    dobradica.position.set(lado * meiaRua, 0, 0);
    const folhaBruta = new THREE.Group();
    const largura = meiaRua;
    for (const [y, h] of [[0.15, 0.12], [1.55, 0.12]]) {
      const barra = caixa(largura, h, 0.12, matGrade);
      barra.position.set((-lado * largura) / 2, y, 0);
      folhaBruta.add(barra);
    }
    for (let k = 0; k < 6; k += 1) {
      const grade = caixa(0.08, 1.5, 0.08, matGrade);
      grade.position.set(-lado * (0.2 + (k * (largura - 0.3)) / 5), 0.85, 0);
      folhaBruta.add(grade);
    }
    dobradica.add(juntarPorMaterial(folhaBruta));
    g.add(dobradica);
    folhas.push({ dobradica, lado });
  }

  const cadeado = caixaRedonda(0.4, 0.45, 0.2, 0.08, 0xffd23f, { metalness: 0.6, roughness: 0.3 });
  cadeado.position.set(0, 1.0, 0.12);
  cadeado.castShadow = false;
  g.add(cadeado);

  const pilaresBruto = new THREE.Group();
  for (const lado of [-1, 1]) {
    const pilar = caixaRedonda(0.5, 2.1, 0.5, 0.08, 0xffffff);
    pilar.position.set(lado * (meiaRua + 0.25), 1.05, 0);
    const bola = malha(new THREE.SphereGeometry(0.26, 16, 12), material(COR.portao));
    bola.position.set(lado * (meiaRua + 0.25), 2.35, 0);
    pilaresBruto.add(pilar, bola);
  }
  g.add(juntarPorMaterial(pilaresBruto));
  g.userData = { folhas, cadeado };
  return g;
}

export function criarCerca(x0, x1, z) {
  const g = new THREE.Group();
  const mat = material(COR.cerca, { roughness: 0.6 });
  for (let x = x0; x <= x1; x += 0.55) {
    const ripa = caixa(0.14, 0.9, 0.08, mat);
    ripa.position.set(x, 0.45, z);
    g.add(ripa);
  }
  const travessa = caixa(x1 - x0, 0.1, 0.06, mat);
  travessa.position.set((x0 + x1) / 2, 0.6, z - 0.05);
  g.add(travessa);
  return g;
}

let materiaisInterdicao = null;

/** Texturas e materiais do cavalete e da placa, uma vez só para todas as pontas de rua. */
function materiaisDaInterdicao() {
  if (!materiaisInterdicao) {
    materiaisInterdicao = {
      listras: new THREE.MeshStandardMaterial({
        map: texturaDeListras('#e8333a', '#ffffff', 8),
        roughness: 0.6,
      }),
      placa: new THREE.MeshStandardMaterial({ map: texturaDePlaca('Interditada'), roughness: 0.6 }),
    };
  }
  return materiaisInterdicao;
}

function criarCone() {
  const g = new THREE.Group();
  const base = caixa(0.62, 0.06, 0.62, 0x2b2f36);
  base.position.y = 0.03;
  const corpo = malha(new THREE.ConeGeometry(0.28, 0.75, 16), material(0xff7a1a, { roughness: 0.5 }));
  corpo.position.y = 0.06 + 0.375;
  const faixa = malha(new THREE.CylinderGeometry(0.135, 0.18, 0.14, 16), material(0xffffff, { roughness: 0.5 }));
  faixa.position.y = 0.42;
  g.add(base, corpo, faixa);
  return g;
}

/**
 * Rua sem saída: cavalete listrado de vermelho e branco atravessando a rua, um cone em
 * cada beira e a placa INTERDITADA num poste no meio. A rua corre no z local; o +z local
 * aponta para o lado de onde o carro vem. `giroPlaca` é o giro Y local que deixa a placa
 * de frente para a câmera (que olha para o sul), seja qual for o giro da peça.
 */
export function criarInterdicao({ meiaRua, giroPlaca = 0 }) {
  const g = new THREE.Group();
  const { listras, placa: matPlaca } = materiaisDaInterdicao();
  const branco = material(0xf2f2f2);
  const xPerna = meiaRua - 0.65;

  for (const lado of [-1, 1]) {
    const perna = caixa(0.1, 1.05, 0.1, branco);
    perna.position.set(lado * xPerna, 0.525, 0);
    const pe = caixa(0.14, 0.06, 0.7, 0x2b2f36);
    pe.position.set(lado * xPerna, 0.03, 0);
    const cone = criarCone();
    cone.position.set(lado * (meiaRua - 0.3), 0, 0);
    g.add(perna, pe, cone);
  }
  for (const y of [0.55, 0.9]) {
    const tabua = caixa(xPerna * 2 + 0.4, 0.28, 0.08, listras);
    tabua.position.set(0, y, 0.07);
    g.add(tabua);
  }

  // Placa um pouco deitada para trás: a câmera vê de cima, e assim as letras não achatam.
  const conjuntoPlaca = new THREE.Group();
  conjuntoPlaca.rotation.y = giroPlaca;
  const poste = malha(new THREE.CylinderGeometry(0.06, 0.06, 1.7, 8), material(0x4a5160));
  poste.position.y = 0.85;
  const quadro = new THREE.Group();
  quadro.position.set(0, 1.85, 0);
  quadro.rotation.x = -0.45;
  const frente = malha(new THREE.PlaneGeometry(2.7, 0.9), matPlaca, { sombra: false });
  frente.position.z = 0.031;
  const fundo = caixa(2.74, 0.94, 0.06, 0x8a9099);
  quadro.add(frente, fundo);
  conjuntoPlaca.add(poste, quadro);
  g.add(conjuntoPlaca);
  return g;
}

export function criarChave() {
  const bruto = new THREE.Group();
  const ouro = material(0xffd23f, { metalness: 0.7, roughness: 0.25, emissive: 0x6a4a00, emissiveIntensity: 0.25 });
  const argola = malha(new THREE.TorusGeometry(0.28, 0.09, 12, 24), ouro, { sombra: false });
  argola.position.y = 0.45;
  const haste = caixa(0.12, 0.8, 0.1, ouro);
  haste.castShadow = false;
  haste.position.y = -0.2;
  const dente1 = caixa(0.25, 0.1, 0.1, ouro);
  dente1.castShadow = false;
  dente1.position.set(0.15, -0.5, 0);
  const dente2 = caixa(0.18, 0.1, 0.1, ouro);
  dente2.castShadow = false;
  dente2.position.set(0.12, -0.3, 0);
  bruto.add(argola, haste, dente1, dente2);
  return juntarPorMaterial(bruto);
}

export function criarBalao(cor) {
  const g = new THREE.Group();
  const parteSolida = new THREE.Group();
  const brilhoBalao = { roughness: 0.25, metalness: 0.05 };
  const esfera = malha(new THREE.SphereGeometry(0.55, 24, 18), material(cor, brilhoBalao));
  esfera.scale.y = 1.18;
  esfera.position.y = 2.3;
  const no = malha(new THREE.ConeGeometry(0.1, 0.16, 10), material(cor, brilhoBalao));
  no.position.y = 1.62;
  no.rotation.x = Math.PI;
  parteSolida.add(esfera, no);

  const peso = caixaRedonda(0.3, 0.2, 0.3, 0.06, 0xffffff, brilhoBalao);
  peso.position.y = 0.1;

  const brilho = malha(
    new THREE.SphereGeometry(0.12, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }),
    { sombra: false },
  );
  brilho.position.set(-0.2, 2.6, 0.38);
  const fio = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 1.55, 0),
      new THREE.Vector3(0.05, 0.8, 0),
      new THREE.Vector3(0, 0.2, 0),
    ]),
    new THREE.LineBasicMaterial({ color: 0x555555 }),
  );
  const topo = new THREE.Group();
  topo.add(juntarPorMaterial(parteSolida), brilho);
  g.add(topo, fio, peso);
  g.userData = { topo, fio, peso };
  return g;
}

/** Trilha de setas verdes (chevrons) no asfalto para a ajuda por caminho mais curto. */
export function criarTrilhaDeSetas(capacidade = 64) {
  const forma = new THREE.Shape();
  forma.moveTo(0, 0.48);
  forma.lineTo(0.55, -0.15);
  forma.lineTo(0.55, -0.47);
  forma.lineTo(0, 0.12);
  forma.lineTo(-0.55, -0.47);
  forma.lineTo(-0.55, -0.15);
  forma.closePath();

  const geom = new THREE.ShapeGeometry(forma);
  // +y da forma 2D vira +z no plano XZ: rotation.y = atan2(dx, dz) aponta para (dx, dz).
  geom.rotateX(Math.PI / 2);

  const mat = new THREE.MeshBasicMaterial({
    color: COR.luzVerde,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const malhaSetas = new THREE.InstancedMesh(geom, mat, capacidade);
  malhaSetas.count = 0;
  malhaSetas.visible = false;
  malhaSetas.frustumCulled = false;
  malhaSetas.castShadow = false;
  malhaSetas.receiveShadow = false;
  malhaSetas.renderOrder = 3;
  return malhaSetas;
}

/** Seta de missão: cone 0,6 × 1,1 apontando para baixo + anel no chão (seção 0.3). */
export function criarMarcador(cor = 0x22d36b) {
  const g = new THREE.Group();
  const seta = malha(
    new THREE.ConeGeometry(0.6, 1.1, 4),
    new THREE.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: 0.35, roughness: 0.4 }),
    { sombra: false, recebe: false },
  );
  seta.rotation.x = Math.PI;
  const anel = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1.2, 40),
    new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.75, depthWrite: false }),
  );
  anel.rotation.x = -Math.PI / 2;
  g.add(seta, anel);
  g.userData = { seta, anel };
  return g;
}

/**
 * Seta-guia 3D acima do veículo na direção livre (Etapa B2):
 * aponta para `-z` local para combinar com `anguloMundo = atan2(-dx, -dz)`.
 */
export function criarSetaGuia3D(cor = 0xffd23f) {
  const g = new THREE.Group();
  const forma = new THREE.Shape();
  forma.moveTo(0, 0.95);
  forma.lineTo(0.68, 0.12);
  forma.lineTo(0.26, 0.12);
  forma.lineTo(0.26, -0.75);
  forma.lineTo(-0.26, -0.75);
  forma.lineTo(-0.26, 0.12);
  forma.lineTo(-0.68, 0.12);
  forma.closePath();

  const geom = new THREE.ExtrudeGeometry(forma, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  // +Y da forma 2D vira -Z no mundo (frente do veículo), centralizado em Y.
  geom.rotateX(-Math.PI / 2);
  geom.translate(0, -0.12, 0);

  const mat = new THREE.MeshStandardMaterial({
    color: cor,
    emissive: 0xff8c00,
    emissiveIntensity: 0.5,
    roughness: 0.28,
  });
  const seta = malha(geom, mat, { sombra: false, recebe: false });
  // Leve inclinação para a frente, para a forma da seta aparecer inteira na câmera de trás.
  seta.rotation.x = 0.55;
  g.add(seta);
  g.visible = false;
  return g;
}

/** Anel plano no chão para chegada das missões na direção livre (Etapa B1). */
export function criarAnelNoChao({ cor = 0x22d36b, opacidade = 0.78 } = {}) {
  const g = new THREE.Group();
  const borda = new THREE.Mesh(
    new THREE.RingGeometry(0.82, 1.0, 44),
    new THREE.MeshBasicMaterial({
      color: cor,
      transparent: true,
      opacity: opacidade,
      depthWrite: false,
    }),
  );
  borda.rotation.x = -Math.PI / 2;
  const miolo = new THREE.Mesh(
    new THREE.CircleGeometry(0.82, 44),
    new THREE.MeshBasicMaterial({
      color: cor,
      transparent: true,
      opacity: opacidade * 0.22,
      depthWrite: false,
    }),
  );
  miolo.rotation.x = -Math.PI / 2;
  g.add(miolo, borda);
  g.userData = { borda, miolo, opacidadeBase: opacidade };
  g.visible = false;
  return g;
}

export function criarBlocoDePular(numero, cor, altura) {
  const g = new THREE.Group();
  const bloco = caixaRedonda(1.7, altura, 1.7, 0.2, cor, { roughness: 0.5 });
  bloco.position.y = altura / 2;
  const tampa = new THREE.Mesh(
    new THREE.CircleGeometry(0.6, 32),
    new THREE.MeshBasicMaterial({
      map: texturaDeNumero(numero, { borda: '#ffffff', fundo: '#ffffff', cor: '#21384d' }),
    }),
  );
  tampa.rotation.set(-Math.PI / 2, 0, Math.PI);
  tampa.position.y = altura + 0.01;
  g.add(bloco, tampa);
  g.userData = { numero, altura };
  return g;
}

/** Dino amigo: corpo oval, cabeça redonda, rabo, espinhos, olhos grandes. */
export function criarDino() {
  const g = new THREE.Group();
  const corpoBruto = new THREE.Group();
  const olhosBrutos = new THREE.Group();
  const verde = material(COR.dino, { roughness: 0.55 });
  const barriga = material(0xd9f5b0, { roughness: 0.6 });

  const tronco = malha(new THREE.SphereGeometry(0.6, 24, 18), verde);
  tronco.scale.set(0.9, 0.85, 1.15);
  tronco.position.y = 0.75;
  const peito = malha(new THREE.SphereGeometry(0.45, 20, 14), barriga);
  peito.scale.set(0.8, 0.8, 0.6);
  peito.position.set(0, 0.7, -0.35);
  const cabeca = malha(new THREE.SphereGeometry(0.45, 24, 18), verde);
  cabeca.scale.set(1, 0.92, 1.1);
  cabeca.position.set(0, 1.45, -0.55);
  const rabo = malha(new THREE.ConeGeometry(0.3, 1.0, 14), verde);
  rabo.rotation.x = -Math.PI / 2 - 0.35;
  rabo.position.set(0, 0.7, 0.95);
  corpoBruto.add(tronco, peito, cabeca, rabo);

  for (const x of [-0.2, 0.2]) {
    const olho = malha(new THREE.SphereGeometry(0.13, 14, 10), material(0xffffff, { roughness: 0.3 }), { sombra: false });
    olho.position.set(x, 1.57, -0.92);
    const pupila = malha(new THREE.SphereGeometry(0.07, 12, 8), material(0x1c1c1c, { roughness: 0.2 }), { sombra: false });
    pupila.position.set(x, 1.57, -1.03);
    const perna = malha(new THREE.CylinderGeometry(0.14, 0.16, 0.4, 10), verde);
    perna.position.set(x * 1.6, 0.2, 0.05);
    olhosBrutos.add(olho, pupila);
    corpoBruto.add(perna);
  }
  for (let k = 0; k < 4; k += 1) {
    const espinho = malha(new THREE.ConeGeometry(0.12, 0.3, 4), material(0xff8a1f));
    espinho.position.set(0, 1.25 - k * 0.12, -0.2 + k * 0.3);
    corpoBruto.add(espinho);
  }

  const corpo = juntarPorMaterial(corpoBruto);
  const olhos = juntarPorMaterial(olhosBrutos);
  corpo.add(olhos);
  g.add(corpo);
  // alturaOlhos: centro dos olhos, para piscar (escala em y) sem tirar os olhos do lugar.
  g.userData = { corpo, olhos, alturaOlhos: 1.57 };
  return g;
}

export function criarGaragem({ largura, profundidade, corParede, corTelhado, chamine }) {
  const g = new THREE.Group();
  const corpo = criarCasa({ largura, profundidade, corParede, corTelhado, chamine });
  const portaGaragem = malha(
    new THREE.BoxGeometry(2.8, 1.9, 0.1),
    new THREE.MeshStandardMaterial({ map: texturaDeListras('#ffffff', '#d6ecff', 10), roughness: 0.6 }),
  );
  portaGaragem.rotation.z = Math.PI / 2;
  portaGaragem.userData.dinamico = true;
  g.add(corpo);
  g.userData = { corpo, portaGaragem };
  return g;
}
