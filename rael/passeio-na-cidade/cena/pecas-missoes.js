/**
 * cena/pecas-missoes.js — peças 3D das missões da Fase B (fogo, jato, etc.),
 * copiadas de docs/planos/p18-referencia/veiculos.js com junção por material
 * e materiais próprios sinalizados para descarte seguro.
 */
import * as THREE from 'three';
import { COR, material, texturaDeHalo, texturaDeListras } from './materiais.js';
import { caixa, caixaRedonda, criarCarrinho, juntarPorMaterial, malha } from './pecas.js';
import { criarBichinho } from './pecas-cidade.js';
import { COR_AMBULANCIA, COR_VEICULO } from './veiculos.js';

const _mFogo = new THREE.Matrix4();

/**
 * Fogo no telhado: 5 chamas em 2 InstancedMesh (cone laranja + miolo amarelo)
 * e coluna de fumaça cinza em InstancedMesh até ~7 m (1 material próprio).
 */
export function criarFogo() {
  const g = new THREE.Group();
  const posicoes = [
    [0, 0, 0, 1.9],
    [-0.95, -0.1, 0.35, 1.45],
    [0.95, -0.1, 0.3, 1.5],
    [-0.45, -0.1, -0.6, 1.3],
    [0.5, -0.1, -0.55, 1.35],
  ];
  const laranja = material(0xff9a1a, { emissive: 0xff6a00, emissiveIntensity: 1.2, roughness: 0.6 });
  const amarelo = material(0xfff27a, { emissive: 0xffe000, emissiveIntensity: 1.4, roughness: 0.6 });

  const chamaBruta = new THREE.Group();
  const fora = malha(new THREE.ConeGeometry(0.42, 1.3, 14), laranja, { sombra: false });
  fora.position.y = 0.65;
  const bolaFora = malha(new THREE.SphereGeometry(0.42, 14, 10), laranja, { sombra: false });
  const dentro = malha(new THREE.ConeGeometry(0.3, 1.0, 12), amarelo, { sombra: false });
  dentro.position.set(0, 0.5, -0.2);
  const bolaDentro = malha(new THREE.SphereGeometry(0.3, 12, 8), amarelo, { sombra: false });
  bolaDentro.position.set(0, 0.05, -0.2);
  chamaBruta.add(fora, bolaFora, dentro, bolaDentro);

  const prototipo = juntarPorMaterial(chamaBruta);
  const [malhaFora, malhaDentro] = prototipo.children;
  const chamaFora = new THREE.InstancedMesh(malhaFora.geometry, malhaFora.material, posicoes.length);
  const chamaDentro = new THREE.InstancedMesh(malhaDentro.geometry, malhaDentro.material, posicoes.length);
  chamaFora.castShadow = false;
  chamaDentro.castShadow = false;
  g.add(chamaFora, chamaDentro);

  const matBrilho = new THREE.SpriteMaterial({
    map: texturaDeHalo(),
    color: 0xff8a2a,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  matBrilho.userData.proprio = true;
  const brilho = new THREE.Sprite(matBrilho);
  brilho.scale.set(6, 6, 1);
  brilho.position.y = 1;
  g.add(brilho);

  const materialFumaca = new THREE.MeshStandardMaterial({
    color: COR_VEICULO.fumaca,
    roughness: 1,
    transparent: true,
    opacity: 0.8,
  });
  materialFumaca.userData.proprio = true;
  const fumacaDados = [];
  for (let i = 0; i < 7; i += 1) {
    fumacaDados.push({
      base: new THREE.Vector3(Math.sin(i * 1.7) * 0.35, 1.65 + i * 0.88, Math.cos(i * 1.3) * 0.25),
      raio: 0.55 + i * 0.12,
    });
  }
  const fumaca = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), materialFumaca, fumacaDados.length);
  fumaca.castShadow = false;
  g.add(fumaca);

  g.userData = {
    chamaFora,
    chamaDentro,
    chamasPosicoes: posicoes,
    fumaca,
    fumacaDados,
    brilho,
    intensidade: 1,
  };
  definirFogo(g, 1);
  animarFumacaDoFogo(g, 0, { parado: true });
  return g;
}

export function animarFumacaDoFogo(fogo, t = 0, { parado = false } = {}) {
  const { fumaca, fumacaDados } = fogo?.userData || {};
  if (!fumaca || !fumacaDados) return;
  for (let i = 0; i < fumaca.count; i += 1) {
    const { base, raio } = fumacaDados[i];
    const x = parado ? base.x : base.x + Math.sin(t * 1.4 + i * 0.9) * 0.28;
    const z = parado ? base.z : base.z + Math.cos(t * 1.1 + i * 0.7) * 0.2;
    _mFogo.makeScale(raio, raio, raio).setPosition(x, base.y, z);
    fumaca.setMatrixAt(i, _mFogo);
  }
  fumaca.instanceMatrix.needsUpdate = true;
}

export function definirFogo(fogo, quanto) {
  if (!fogo?.userData) return;
  const { chamaFora, chamaDentro, chamasPosicoes, fumaca, brilho } = fogo.userData;
  const q = Math.max(0, Math.min(1, Number(quanto) || 0));
  fogo.userData.intensidade = q;
  const visivel = q > 0.02;
  chamaFora.visible = visivel;
  chamaDentro.visible = visivel;
  if (visivel) {
    chamasPosicoes.forEach(([x, y, z, s], i) => {
      const esc = s * Math.max(0.001, q);
      _mFogo.makeScale(esc, esc, esc).setPosition(x, y, z);
      chamaFora.setMatrixAt(i, _mFogo);
      chamaDentro.setMatrixAt(i, _mFogo);
    });
    chamaFora.instanceMatrix.needsUpdate = true;
    chamaDentro.instanceMatrix.needsUpdate = true;
  }
  brilho.material.opacity = 0.6 * q;
  brilho.visible = visivel;
  fumaca.count = Math.ceil(2 + 5 * q);
  fumaca.material.color.setHex(q > 0.05 ? COR_VEICULO.fumaca : 0xeef2f6);
}

/** Jato d'água: gotas azul-claras numa parábola de `de` até `para` (InstancedMesh). */
export function criarJatoDeAgua({ economica = false } = {}) {
  const n = economica ? 18 : 36;
  const mat = new THREE.MeshStandardMaterial({
    color: COR_VEICULO.agua,
    roughness: 0.2,
    emissive: 0x2a8cff,
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.9,
  });
  mat.userData.proprio = true;
  const gotas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 10, 8), mat, n);
  gotas.castShadow = false;
  gotas.userData = { n };
  return gotas;
}

const _m = new THREE.Matrix4();
const _p = new THREE.Vector3();

/** Posiciona as gotas ao longo da parábola. `t` faz as gotas andarem (0 = parado). */
export function posicionarJato(jato, de, para, t = 0, alturaArco = 1.2) {
  const { n } = jato.userData;
  for (let i = 0; i < n; i += 1) {
    const u = ((i / n) + t * 0.9) % 1;
    _p.lerpVectors(de, para, u);
    _p.y += Math.sin(u * Math.PI) * alturaArco;
    const s = 0.7 + 0.6 * Math.sin(u * Math.PI);
    _m.makeScale(s, s, s).setPosition(_p);
    jato.setMatrixAt(i, _m);
  }
  jato.instanceMatrix.needsUpdate = true;
}

let texturaCamisetaGuaxinim = null;
function obterTexturaCamisetaGuaxinim() {
  if (texturaCamisetaGuaxinim) return texturaCamisetaGuaxinim;
  const listras = texturaDeListras('#1d2433', '#f7f7f7', 6);
  listras.rotation = Math.PI / 2;
  texturaCamisetaGuaxinim = listras;
  return listras;
}

/**
 * Guaxinim bandido: máscara preta nos olhos, camiseta listrada, rabo com anéis e maos para o bolo.
 */
export function criarGuaxinim({ bracosParaCima = false } = {}) {
  const g = new THREE.Group();
  const pelo = material(COR_VEICULO.guaxinim, { roughness: 0.75 });
  const claro = material(COR_VEICULO.guaxinimClaro, { roughness: 0.7 });
  const escuro = material(COR_VEICULO.guaxinimEscuro, { roughness: 0.6 });
  const camiseta = material(0xffffff, { map: obterTexturaCamisetaGuaxinim(), roughness: 0.7 });

  const pernas = [];
  for (const lado of [-1, 1]) {
    const pernaGrupo = new THREE.Group();
    pernaGrupo.position.set(lado * 0.14, 0.34, 0);
    const pernaBruta = new THREE.Group();
    const perna = malha(new THREE.CapsuleGeometry(0.09, 0.22, 4, 10), pelo, { sombra: false });
    perna.position.set(0, -0.14, 0);
    const pe = malha(new THREE.SphereGeometry(0.1, 12, 8), escuro, { sombra: false });
    pe.scale.set(1, 0.6, 1.4);
    pe.position.set(0, -0.29, -0.05);
    pernaBruta.add(perna, pe);
    pernaGrupo.add(juntarPorMaterial(pernaBruta));
    g.add(pernaGrupo);
    pernas.push(pernaGrupo);
  }

  const corpoEstatico = new THREE.Group();
  const corpo = malha(new THREE.SphereGeometry(0.3, 20, 14), camiseta);
  corpo.scale.set(1, 1.2, 0.9);
  corpo.position.y = 0.62;
  corpoEstatico.add(corpo);

  const cabeca = new THREE.Group();
  cabeca.position.y = 1.12;
  const cranio = malha(new THREE.SphereGeometry(0.3, 22, 16), pelo);
  cranio.scale.set(1.12, 0.95, 1);
  cabeca.add(cranio);
  const mascara = malha(
    new THREE.SphereGeometry(0.305, 22, 10, Math.PI * 0.95, Math.PI * 1.1, Math.PI * 0.36, Math.PI * 0.2),
    escuro,
  );
  mascara.scale.set(1.13, 0.96, 1.02);
  cabeca.add(mascara);
  const focinho = malha(new THREE.SphereGeometry(0.14, 16, 12), claro);
  focinho.scale.set(1.1, 0.8, 1);
  focinho.position.set(0, -0.08, -0.26);
  const nariz = malha(new THREE.SphereGeometry(0.055, 12, 8), escuro);
  nariz.position.set(0, -0.03, -0.39);
  cabeca.add(focinho, nariz);
  for (const lado of [-1, 1]) {
    const olho = malha(new THREE.SphereGeometry(0.075, 14, 10), material(0xffffff, { roughness: 0.5 }));
    olho.position.set(lado * 0.12, 0.05, -0.25);
    const pupila = malha(new THREE.SphereGeometry(0.04, 10, 8), material(0x111111, { roughness: 0.6 }));
    pupila.position.set(lado * 0.12, 0.05, -0.32);
    const sobrancelha = malha(new THREE.SphereGeometry(0.06, 10, 6), claro);
    sobrancelha.scale.set(1.6, 0.5, 0.6);
    sobrancelha.position.set(lado * 0.13, 0.17, -0.24);
    const orelha = malha(new THREE.SphereGeometry(0.1, 12, 8), pelo);
    orelha.scale.set(1, 1.1, 0.5);
    orelha.position.set(lado * 0.22, 0.25, 0);
    const orelhaDentro = malha(new THREE.SphereGeometry(0.06, 10, 6), escuro);
    orelhaDentro.scale.set(1, 1.1, 0.4);
    orelhaDentro.position.set(lado * 0.22, 0.25, -0.04);
    cabeca.add(olho, pupila, sobrancelha, orelha, orelhaDentro);
  }
  const sorriso = malha(new THREE.TorusGeometry(0.06, 0.014, 6, 16, Math.PI), escuro);
  sorriso.rotation.z = Math.PI;
  sorriso.position.set(0, -0.12, -0.36);
  cabeca.add(sorriso);
  corpoEstatico.add(cabeca);

  const rabo = new THREE.Group();
  rabo.position.set(0, 0.45, 0.25);
  rabo.rotation.x = -0.9;
  for (let i = 0; i < 5; i += 1) {
    const anel = malha(new THREE.SphereGeometry(0.11 - i * 0.008, 12, 8), i % 2 === 0 ? pelo : escuro);
    anel.scale.set(1, 1, 1.15);
    anel.position.set(0, 0, i * 0.15);
    rabo.add(anel);
  }
  corpoEstatico.add(rabo);

  for (const lado of [-1, 1]) {
    const braco = malha(new THREE.CapsuleGeometry(0.06, 0.2, 4, 8), pelo);
    if (bracosParaCima) {
      braco.position.set(lado * 0.24, 1.0, -0.18);
      braco.rotation.set(0, 0, lado * 2.6);
    } else {
      braco.position.set(lado * 0.24, 0.72, -0.18);
      braco.rotation.x = -1.1;
    }
    corpoEstatico.add(braco);
  }

  g.add(juntarPorMaterial(corpoEstatico));
  const maos = new THREE.Object3D();
  maos.position.set(0, 0.78, -0.42);
  g.add(maos);

  const matContato = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  matContato.userData.proprio = true;
  const contato = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), matContato);
  contato.rotation.x = -Math.PI / 2;
  contato.position.y = 0.02;
  g.add(contato);

  g.userData = { cabeca, rabo, pernas, maos, tipo: 'guaxinim' };
  return g;
}

let texturaTapumeCache = null;
function obterTexturaTapume() {
  if (texturaTapumeCache) return texturaTapumeCache;
  texturaTapumeCache = texturaDeListras('#ff7a1a', '#ffffff', 10);
  return texturaTapumeCache;
}

/**
 * Obra no lote de um prédio: tapume, terra, guindaste amarelo e prédio em 4 etapas (0..3).
 */
export function criarObra({ largura = 6, profundidade = 5, cor = 0xf7d774 } = {}) {
  const g = new THREE.Group();
  const tapume = material(0xffffff, { map: obterTexturaTapume(), roughness: 0.6 });
  const alturaTapume = 0.9;
  const lados = [
    [largura + 0.6, 0, -profundidade - 0.3, 0],
    [profundidade + 0.3, -(largura / 2 + 0.3), -profundidade / 2 - 0.15, Math.PI / 2],
    [profundidade + 0.3, largura / 2 + 0.3, -profundidade / 2 - 0.15, Math.PI / 2],
  ];
  const tapumesBruto = new THREE.Group();
  for (const [comp, x, z, rot] of lados) {
    const placa = malha(new THREE.BoxGeometry(comp, alturaTapume, 0.08), tapume);
    placa.position.set(x, alturaTapume / 2, z);
    placa.rotation.y = rot;
    tapumesBruto.add(placa);
  }
  const tapumes = juntarPorMaterial(tapumesBruto);
  g.add(tapumes);

  const terra = malha(new THREE.BoxGeometry(largura, 0.12, profundidade), material(COR_VEICULO.terra, { roughness: 1 }));
  terra.position.set(0, 0.06, -profundidade / 2);
  g.add(terra);
  const monte = malha(new THREE.SphereGeometry(0.9, 14, 10), material(0x9c6a45, { roughness: 1 }));
  monte.scale.set(1.2, 0.5, 1);
  monte.position.set(-largura / 2 + 1.3, 0.1, -profundidade + 1.2);
  g.add(monte);

  const concreto = material(COR_VEICULO.concreto, { roughness: 0.9 });
  const alturaAndar = 2.2;
  const andares = [];
  for (let a = 0; a < 2; a += 1) {
    const andarBruto = new THREE.Group();
    const laje = malha(new THREE.BoxGeometry(largura - 0.6, 0.25, profundidade - 0.6), concreto);
    laje.position.set(0, 0.25, -profundidade / 2);
    andarBruto.add(laje);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const coluna = malha(new THREE.BoxGeometry(0.32, alturaAndar, 0.32), concreto);
      coluna.position.set(x * (largura / 2 - 0.55), 0.25 + alturaAndar / 2, -profundidade / 2 + z * (profundidade / 2 - 0.55));
      andarBruto.add(coluna);
    }
    const andar = juntarPorMaterial(andarBruto);
    andar.position.y = a * alturaAndar;
    andar.userData.baseY = a * alturaAndar;
    g.add(andar);
    andares.push(andar);
  }
  const telhado = malha(new THREE.BoxGeometry(largura - 0.6, 0.25, profundidade - 0.6), concreto);
  telhado.position.set(0, 0.25 + 2 * alturaAndar, -profundidade / 2);
  telhado.userData.baseY = 0.25 + 2 * alturaAndar;
  g.add(telhado);

  const amarelo = material(COR_VEICULO.amareloObra, { roughness: 0.5 });
  const andaimeBruto = new THREE.Group();
  for (let i = 0; i < 4; i += 1) {
    const tubo = malha(new THREE.CylinderGeometry(0.05, 0.05, 4.6, 8), amarelo);
    tubo.position.set(-largura / 2 + 0.5 + i * ((largura - 1) / 3), 2.3, 0.35);
    andaimeBruto.add(tubo);
  }
  for (const y of [1.2, 2.4, 3.6]) {
    const tabua = malha(new THREE.BoxGeometry(largura - 0.8, 0.07, 0.4), material(0xc8935a));
    tabua.position.set(0, y, 0.35);
    andaimeBruto.add(tabua);
  }
  const andaime = juntarPorMaterial(andaimeBruto);
  g.add(andaime);

  const prontoBruto = new THREE.Group();
  const paredes = malha(
    new THREE.BoxGeometry(largura - 0.5, 2 * alturaAndar + 0.25, profundidade - 0.5),
    material(cor, { roughness: 0.8 }),
  );
  paredes.position.set(0, 0.25 + alturaAndar + 0.12, -profundidade / 2);
  prontoBruto.add(paredes);
  for (let a = 0; a < 2; a += 1) {
    for (let i = -1; i <= 1; i += 1) {
      const janela = caixa(0.9, 0.8, 0.06, COR.vidro, { roughness: 0.1, metalness: 0.3 });
      janela.position.set(i * (largura / 3.4), 1.6 + a * alturaAndar, -0.2);
      prontoBruto.add(janela);
    }
  }
  const laco = malha(
    new THREE.BoxGeometry(largura + 0.2, 0.2, 0.05),
    material(0xe8333a, { emissive: 0x801010, emissiveIntensity: 0.2 }),
  );
  laco.position.set(0, 1.3, 0.1);
  prontoBruto.add(laco);
  const pronto = juntarPorMaterial(prontoBruto);
  g.add(pronto);

  const guindasteBruto = new THREE.Group();
  const torre = malha(new THREE.BoxGeometry(0.45, 7.2, 0.45), amarelo);
  torre.position.y = 3.6;
  const lanca = malha(new THREE.BoxGeometry(5.6, 0.32, 0.32), amarelo);
  lanca.position.set(-1.9, 7.2, 0);
  const contrapeso = caixa(0.8, 0.6, 0.6, COR_VEICULO.concretoEscuro);
  contrapeso.position.set(1.1, 7.0, 0);
  const cabo = malha(new THREE.CylinderGeometry(0.02, 0.02, 2.4, 6), material(COR_VEICULO.escuro), { sombra: false });
  cabo.position.set(-3.8, 5.95, 0);
  const gancho = caixa(0.5, 0.4, 0.5, COR_VEICULO.bombeiro);
  gancho.position.set(-3.8, 4.6, 0);
  guindasteBruto.add(torre, lanca, contrapeso, cabo, gancho);
  const guindaste = juntarPorMaterial(guindasteBruto);
  guindaste.position.set(largura / 2 - 0.7, 0, -profundidade + 0.7);
  g.add(guindaste);

  const montinho = malha(new THREE.SphereGeometry(0.7, 16, 10), material(COR_VEICULO.concretoEscuro, { roughness: 0.6 }));
  montinho.scale.set(1.1, 0.45, 1);
  montinho.position.set(0, 0.15, 0.2);
  g.add(montinho);

  const fio = malha(
    new THREE.CylinderGeometry(0.16, 0.22, 1, 12),
    material(COR_VEICULO.concretoEscuro, { roughness: 0.6 }),
    { sombra: false },
  );
  fio.visible = false;
  g.add(fio);

  g.userData = {
    andares,
    telhado,
    andaime,
    pronto,
    guindaste,
    tapumes,
    terra,
    monte,
    montinho,
    fio,
    etapa: 0,
    tipo: 'obra',
  };
  definirEtapaDaObra(g, 0);
  return g;
}

export function definirEtapaDaObra(obra, etapa) {
  const u = obra.userData;
  u.etapa = etapa;
  u.andares[0].visible = etapa >= 1;
  u.andares[1].visible = etapa >= 2;
  u.telhado.visible = etapa >= 2;
  u.andaime.visible = etapa >= 1 && etapa < 3;
  u.pronto.visible = etapa >= 3;
  u.terra.visible = etapa < 3;
  u.monte.visible = etapa < 2;
  u.montinho.visible = false;
  u.guindaste.visible = etapa < 3;
  u.tapumes.visible = etapa < 3;
}

/** Buraco na rua: mancha escura irregular, borda rachada, remendo e 4 cones. */
export function criarBuracoNaRua() {
  const g = new THREE.Group();
  const forma = new THREE.Shape();
  for (let i = 0; i <= 14; i += 1) {
    const a = (i / 14) * Math.PI * 2;
    const r = 0.9 + 0.22 * Math.sin(a * 3 + 0.5) + 0.1 * Math.cos(a * 5);
    if (i === 0) forma.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else forma.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const borda = malha(new THREE.ShapeGeometry(forma), material(0x6b6f76, { roughness: 1 }), { sombra: false });
  borda.rotation.x = -Math.PI / 2;
  borda.scale.setScalar(1.25);
  borda.position.y = 0.205;
  const buraco = malha(new THREE.ShapeGeometry(forma), material(0x1c1e22, { roughness: 1 }), { sombra: false });
  buraco.rotation.x = -Math.PI / 2;
  buraco.position.y = 0.21;
  g.add(borda, buraco);

  const remendo = malha(new THREE.ShapeGeometry(forma), material(COR_VEICULO.concreto, { roughness: 0.8 }), { sombra: false });
  remendo.rotation.x = -Math.PI / 2;
  remendo.scale.setScalar(1.3);
  remendo.position.y = 0.215;
  remendo.visible = false;
  g.add(remendo);

  const cones = [];
  for (const [x, z] of [[-1.5, -1.2], [1.5, -1.2], [-1.5, 1.2], [1.5, 1.2]]) {
    const coneBruto = new THREE.Group();
    const corpo = malha(new THREE.ConeGeometry(0.22, 0.6, 14), material(0xff7a1a, { roughness: 0.5 }));
    corpo.position.y = 0.5;
    const faixa = malha(new THREE.CylinderGeometry(0.12, 0.155, 0.12, 14), material(0xffffff), { sombra: false });
    faixa.position.y = 0.52;
    const base = caixa(0.5, 0.06, 0.5, 0xff7a1a);
    base.position.y = 0.23;
    coneBruto.add(corpo, faixa, base);
    const cone = juntarPorMaterial(coneBruto);
    cone.position.set(x, 0, z);
    cone.userData.baseX = x;
    cone.userData.baseZ = z;
    g.add(cone);
    cones.push(cone);
  }
  g.userData = { buraco, borda, remendo, cones, tipo: 'buraco' };
  return g;
}

/** Carrinho parado sem gasolina com os 4 piscas nas esquinas. */
export function criarCarroSemCombustivel(cor = 0xff8fc8) {
  const g = criarCarrinho(cor);
  const matPisca = new THREE.MeshStandardMaterial({
    color: 0xffa21f,
    emissive: 0xff8a00,
    emissiveIntensity: 1.2,
  });
  matPisca.userData.proprio = true;
  const geomPisca = new THREE.SphereGeometry(0.1, 12, 8);
  const piscas = [];
  for (const [x, z] of [[-0.62, -1.16], [0.62, -1.16], [-0.62, 1.16], [0.62, 1.16]]) {
    const pisca = malha(geomPisca, matPisca, { sombra: false });
    pisca.position.set(x, 0.66, z);
    g.add(pisca);
    piscas.push(pisca);
  }
  g.userData = { ...g.userData, piscas, tipo: 'semCombustivel' };
  return g;
}

/** Bomba de combustível desenhada no canvas do balão de pensamento. */
export function desenharBombaDeCombustivel(ctx, tamanho) {
  const s = tamanho / 100;
  ctx.save();
  ctx.scale(s, s);
  ctx.fillStyle = '#2f9e44';
  ctx.strokeStyle = '#1d2433';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(24, 18, 38, 64, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(30, 26, 26, 18, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1d2433';
  ctx.fillRect(18, 80, 50, 8);
  ctx.beginPath();
  ctx.moveTo(62, 34);
  ctx.lineTo(74, 34);
  ctx.lineTo(78, 64);
  ctx.lineTo(70, 66);
  ctx.stroke();
  ctx.restore();
}

/** Balão branco arredondado com rabicho e ícone desenhado em canvas 2D. */
export function balaoDesenhado(desenhar, tamanho = 160) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
  ctx.beginPath();
  ctx.roundRect(28, 22, 200, 174, 48);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1d2433';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(24, 14, 200, 174, 48);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(106, 184);
  ctx.lineTo(128, 226);
  ctx.lineTo(154, 184);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(102, 174, 56, 16);

  ctx.save();
  ctx.translate(124 - tamanho / 2, 100 - tamanho / 2);
  desenhar(ctx, tamanho);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
  mat.userData.proprio = true;
  mat.userData.texturaPropria = true;
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.2, 2.2, 1);
  return sprite;
}

function pintarMedidor(canvas, passo) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1d2433';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(12, 12, 232, 88, 26);
  ctx.fill();
  ctx.stroke();

  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < passo ? '#2f9e44' : '#e4e8ef';
    ctx.strokeStyle = '#1d2433';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(28 + i * 70, 28, 56, 56, 10);
    ctx.fill();
    ctx.stroke();
  }
}

/** Medidor de 3 gomos mostrado sobre o carro durante o abastecimento. */
export function criarMedidorDeCombustivel() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 112;
  pintarMedidor(canvas, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
  mat.userData.proprio = true;
  mat.userData.texturaPropria = true;
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.1, 0.92, 1);
  sprite.userData = { canvas, tex, passo: 0 };
  return sprite;
}

export function atualizarMedidorDeCombustivel(sprite, passo) {
  const p = Math.max(0, Math.min(3, Math.floor(Number(passo) || 0)));
  if (!sprite || sprite.userData.passo === p) return;
  sprite.userData.passo = p;
  pintarMedidor(sprite.userData.canvas, p);
  sprite.userData.tex.needsUpdate = true;
}

/** Mangueira curva de 8 segmentos entre o caminhão-tanque e o carro parado. */
export function criarMangueira() {
  const curva = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.5, 0),
    new THREE.Vector3(0.5, 0.2, 0.5),
    new THREE.Vector3(1, 0.5, 1),
  ]);
  const mat = new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.7 });
  mat.userData.proprio = true;
  const malhaMangueira = new THREE.Mesh(new THREE.TubeGeometry(curva, 8, 0.07, 8, false), mat);
  malhaMangueira.castShadow = false;
  return malhaMangueira;
}

export function posicionarMangueira(malhaMangueira, de, para) {
  if (!malhaMangueira) return;
  const meio = new THREE.Vector3().addVectors(de, para).multiplyScalar(0.5);
  meio.y = Math.max(0.28, Math.min(de.y, para.y) - 0.35);
  const curva = new THREE.CatmullRomCurve3([de.clone(), meio, para.clone()]);
  malhaMangueira.geometry?.dispose?.();
  malhaMangueira.geometry = new THREE.TubeGeometry(curva, 8, 0.07, 8, false);
}

/** Coração vermelho (o paciente curado). */
export function desenharCoracao(ctx, tamanho, cor = '#ff4f7b') {
  const s = tamanho / 100;
  ctx.fillStyle = cor;
  ctx.beginPath();
  ctx.moveTo(50 * s, 88 * s);
  ctx.bezierCurveTo(10 * s, 60 * s, 2 * s, 34 * s, 18 * s, 18 * s);
  ctx.bezierCurveTo(32 * s, 4 * s, 48 * s, 12 * s, 50 * s, 26 * s);
  ctx.bezierCurveTo(52 * s, 12 * s, 68 * s, 4 * s, 82 * s, 18 * s);
  ctx.bezierCurveTo(98 * s, 34 * s, 90 * s, 60 * s, 50 * s, 88 * s);
  ctx.fill();
}

let texturaCoracaoCache = null;
function obterTexturaCoracao() {
  if (texturaCoracaoCache) return texturaCoracaoCache;
  const tela = document.createElement('canvas');
  tela.width = 128;
  tela.height = 128;
  desenharCoracao(tela.getContext('2d'), 128);
  const textura = new THREE.CanvasTexture(tela);
  textura.colorSpace = THREE.SRGBColorSpace;
  texturaCoracaoCache = textura;
  return textura;
}

/** Coração flutuante (sprite), sem balão. */
export function criarCoracao(tamanho = 1.4) {
  const mat = new THREE.SpriteMaterial({ map: obterTexturaCoracao(), transparent: true, depthWrite: false });
  mat.userData.proprio = true;
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(tamanho, tamanho, 1);
  sprite.renderOrder = 6;
  return sprite;
}

/**
 * Maca: quadro de metal, colchão branco, travesseiro e cobertor azul-claro; 4 rodinhas.
 * Cabeceira em −z. `userData.assento` = onde o paciente senta (coordenadas da maca).
 */
export function criarMaca({ economica = false } = {}) {
  const g = new THREE.Group();
  const bruto = new THREE.Group();
  const metal = material(COR_AMBULANCIA.metal, { roughness: 0.5 });
  const quadro = caixaRedonda(0.64, 0.07, 1.62, 0.03, metal, undefined, 2);
  quadro.position.y = 0.52;
  bruto.add(quadro);
  for (const [x, z] of [[-0.25, -0.66], [0.25, -0.66], [-0.25, 0.66], [0.25, 0.66]]) {
    const perna = malha(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 8), metal, { sombra: !economica });
    perna.position.set(x, 0.3, z);
    const rodinha = malha(new THREE.SphereGeometry(0.075, 8, 5), material(COR_AMBULANCIA.escuro), { sombra: !economica });
    rodinha.position.set(x, 0.075, z);
    bruto.add(perna, rodinha);
  }
  const colchao = caixaRedonda(0.6, 0.14, 1.56, 0.05, COR_AMBULANCIA.colchao, undefined, 2);
  colchao.position.y = 0.62;
  const travesseiro = caixaRedonda(0.5, 0.13, 0.32, 0.06, 0xffffff, undefined, 2);
  travesseiro.position.set(0, 0.74, -0.56);
  const cobertor = caixaRedonda(0.66, 0.1, 0.86, 0.04, COR_AMBULANCIA.cobertor, undefined, 2);
  cobertor.position.set(0, 0.72, 0.33);
  const alca = caixa(0.56, 0.04, 0.04, COR_AMBULANCIA.metal);
  alca.position.set(0, 0.72, 0.83);
  bruto.add(colchao, travesseiro, cobertor, alca);

  const juntado = juntarPorMaterial(bruto);
  if (economica) {
    juntado.traverse(o => { if (o.isMesh) o.castShadow = false; });
  }
  g.add(juntado);
  g.userData = { assento: new THREE.Vector3(0, 0.66, -0.3) };
  return g;
}

/**
 * Paciente: um bichinho da cidade (`criarBichinho`) com o dodói ou cuidado (Fase B).
 */
export function criarPaciente(tipo = 'coelho', estado = null, { economica = false } = {}) {
  const bicho = criarBichinho(tipo);
  const { cabeca } = bicho.userData;
  if (estado === 'galo') {
    const galo = malha(new THREE.SphereGeometry(0.11, 14, 10), material(COR_AMBULANCIA.galo, { roughness: 0.5 }));
    galo.position.set(0.08, 0.27, -0.06);
    cabeca.add(galo);
  }
  if (estado === 'gelo') {
    const bolsa = caixaRedonda(0.34, 0.1, 0.26, 0.05, COR_AMBULANCIA.gelo);
    bolsa.position.set(0.04, 0.3, -0.04);
    bolsa.rotation.z = -0.25;
    const tampa = malha(new THREE.CylinderGeometry(0.05, 0.05, 0.07, 10), material(0x2f80ed));
    tampa.position.set(0.22, 0.34, -0.04);
    tampa.rotation.z = Math.PI / 2 - 0.25;
    cabeca.add(bolsa, tampa);
  }
  if (estado === 'arranhao') {
    for (let i = 0; i < 3; i += 1) {
      const risco = caixaRedonda(0.16, 0.03, 0.03, 0.012, COR_AMBULANCIA.bochechaFebre);
      risco.position.set(0.1, 0.17 - i * 0.045, -0.235 + i * 0.01);
      risco.rotation.set(-0.5, 0, 0.55);
      cabeca.add(risco);
    }
  }
  if (estado === 'curativo') {
    const fita = caixaRedonda(0.3, 0.09, 0.035, 0.03, COR_AMBULANCIA.curativo);
    fita.position.set(0.09, 0.14, -0.245);
    fita.rotation.set(-0.5, 0, 0.55);
    const almofada = caixaRedonda(0.1, 0.07, 0.04, 0.02, 0xfff3e0);
    almofada.position.set(0.09, 0.14, -0.252);
    almofada.rotation.set(-0.5, 0, 0.55);
    cabeca.add(fita, almofada);
  }
  if (estado === 'febre') {
    for (const lado of [-1, 1]) {
      const bochecha = malha(new THREE.SphereGeometry(0.06, 10, 8), material(COR_AMBULANCIA.bochechaFebre, { roughness: 0.6 }));
      bochecha.scale.set(1, 0.6, 0.4);
      bochecha.position.set(lado * 0.17, -0.06, -0.24);
      cabeca.add(bochecha);
    }
    const termometro = malha(new THREE.CylinderGeometry(0.018, 0.018, 0.26, 8), material(0xffffff));
    termometro.rotation.set(Math.PI / 2, 0, -0.5);
    termometro.position.set(0.08, -0.12, -0.36);
    const ponta = malha(new THREE.SphereGeometry(0.03, 8, 6), material(COR_AMBULANCIA.vermelho));
    ponta.position.set(0.14, -0.12, -0.47);
    cabeca.add(termometro, ponta);
  }
  if (economica) {
    bicho.traverse(o => { if (o.isMesh) o.castShadow = false; });
  }
  bicho.userData.estado = estado;
  return bicho;
}
