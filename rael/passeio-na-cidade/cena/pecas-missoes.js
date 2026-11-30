/**
 * cena/pecas-missoes.js — peças 3D das missões da Fase B (fogo, jato, etc.),
 * copiadas de docs/planos/p18-referencia/veiculos.js com junção por material
 * e materiais próprios sinalizados para descarte seguro.
 */
import * as THREE from 'three';
import { material, texturaDeHalo, texturaDeListras } from './materiais.js';
import { juntarPorMaterial, malha } from './pecas.js';
import { COR_VEICULO } from './veiculos.js';

/**
 * Fogo no telhado: 5 chamas (cone laranja + miolo amarelo, juntados por chama para 2 materiais)
 * e coluna de fumaça cinza até ~7 m (1 material próprio).
 */
export function criarFogo() {
  const g = new THREE.Group();
  const chamas = [];
  const posicoes = [
    [0, 0, 0, 1.9],
    [-0.95, -0.1, 0.35, 1.45],
    [0.95, -0.1, 0.3, 1.5],
    [-0.45, -0.1, -0.6, 1.3],
    [0.5, -0.1, -0.55, 1.35],
  ];
  const laranja = material(0xff9a1a, { emissive: 0xff6a00, emissiveIntensity: 1.2, roughness: 0.6 });
  const amarelo = material(0xfff27a, { emissive: 0xffe000, emissiveIntensity: 1.4, roughness: 0.6 });

  for (const [x, y, z, s] of posicoes) {
    const chamaBruta = new THREE.Group();
    const fora = malha(new THREE.ConeGeometry(0.42, 1.3, 14), laranja, { sombra: false });
    fora.position.y = 0.65;
    const bolaFora = malha(new THREE.SphereGeometry(0.42, 14, 10), laranja, { sombra: false });
    const dentro = malha(new THREE.ConeGeometry(0.3, 1.0, 12), amarelo, { sombra: false });
    dentro.position.set(0, 0.5, -0.2);
    const bolaDentro = malha(new THREE.SphereGeometry(0.3, 12, 8), amarelo, { sombra: false });
    bolaDentro.position.set(0, 0.05, -0.2);
    chamaBruta.add(fora, bolaFora, dentro, bolaDentro);

    const chama = juntarPorMaterial(chamaBruta);
    chama.position.set(x, y, z);
    chama.scale.setScalar(s);
    chama.userData.escala = s;
    g.add(chama);
    chamas.push(chama);
  }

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

  const fumaca = [];
  const materialFumaca = new THREE.MeshStandardMaterial({
    color: COR_VEICULO.fumaca,
    roughness: 1,
    transparent: true,
    opacity: 0.8,
  });
  materialFumaca.userData.proprio = true;
  for (let i = 0; i < 7; i += 1) {
    const bola = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55 + i * 0.12, 1), materialFumaca);
    bola.position.set(Math.sin(i * 1.7) * 0.35, 1.65 + i * 0.88, Math.cos(i * 1.3) * 0.25);
    bola.userData.base = bola.position.clone();
    g.add(bola);
    fumaca.push(bola);
  }

  g.userData = { chamas, fumaca, brilho, intensidade: 1 };
  return g;
}

export function definirFogo(fogo, quanto) {
  if (!fogo?.userData) return;
  const { chamas, fumaca, brilho } = fogo.userData;
  const q = Math.max(0, Math.min(1, Number(quanto) || 0));
  fogo.userData.intensidade = q;
  chamas.forEach(c => {
    c.scale.setScalar(c.userData.escala * Math.max(0.001, q));
    c.visible = q > 0.02;
  });
  brilho.material.opacity = 0.6 * q;
  brilho.visible = q > 0.02;
  fumaca.forEach((b, i) => {
    b.visible = i < Math.ceil(2 + 5 * q);
    b.material.color.setHex(q > 0.05 ? COR_VEICULO.fumaca : 0xeef2f6);
  });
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
export function criarGuaxinim() {
  const g = new THREE.Group();
  const pelo = material(COR_VEICULO.guaxinim, { roughness: 0.75 });
  const claro = material(COR_VEICULO.guaxinimClaro, { roughness: 0.7 });
  const escuro = material(COR_VEICULO.guaxinimEscuro, { roughness: 0.6 });
  const camiseta = material(0xffffff, { map: obterTexturaCamisetaGuaxinim(), roughness: 0.7 });

  const corpo = malha(new THREE.SphereGeometry(0.3, 20, 14), camiseta);
  corpo.scale.set(1, 1.2, 0.9);
  corpo.position.y = 0.62;
  g.add(corpo);

  const pernas = [];
  for (const lado of [-1, 1]) {
    const pernaGrupo = new THREE.Group();
    pernaGrupo.position.set(lado * 0.14, 0.34, 0);
    const pernaBruta = new THREE.Group();
    const perna = malha(new THREE.CapsuleGeometry(0.09, 0.22, 4, 10), pelo);
    perna.position.set(0, -0.14, 0);
    const pe = malha(new THREE.SphereGeometry(0.1, 12, 8), escuro);
    pe.scale.set(1, 0.6, 1.4);
    pe.position.set(0, -0.29, -0.05);
    pernaBruta.add(perna, pe);
    pernaGrupo.add(juntarPorMaterial(pernaBruta));
    g.add(pernaGrupo);
    pernas.push(pernaGrupo);
  }

  const cabeca = new THREE.Group();
  cabeca.position.y = 1.12;
  const cabecaBruta = new THREE.Group();
  const cranio = malha(new THREE.SphereGeometry(0.3, 22, 16), pelo);
  cranio.scale.set(1.12, 0.95, 1);
  cabecaBruta.add(cranio);
  const mascara = malha(
    new THREE.SphereGeometry(0.305, 22, 10, Math.PI * 0.95, Math.PI * 1.1, Math.PI * 0.36, Math.PI * 0.2),
    escuro,
    { sombra: false },
  );
  mascara.scale.set(1.13, 0.96, 1.02);
  cabecaBruta.add(mascara);
  const focinho = malha(new THREE.SphereGeometry(0.14, 16, 12), claro);
  focinho.scale.set(1.1, 0.8, 1);
  focinho.position.set(0, -0.08, -0.26);
  const nariz = malha(new THREE.SphereGeometry(0.055, 12, 8), escuro, { sombra: false });
  nariz.position.set(0, -0.03, -0.39);
  cabecaBruta.add(focinho, nariz);
  for (const lado of [-1, 1]) {
    const olho = malha(new THREE.SphereGeometry(0.075, 14, 10), material(0xffffff, { roughness: 0.3 }), { sombra: false });
    olho.position.set(lado * 0.12, 0.05, -0.25);
    const pupila = malha(new THREE.SphereGeometry(0.04, 10, 8), material(0x111111), { sombra: false });
    pupila.position.set(lado * 0.12, 0.05, -0.32);
    const sobrancelha = malha(new THREE.SphereGeometry(0.06, 10, 6), claro, { sombra: false });
    sobrancelha.scale.set(1.6, 0.5, 0.6);
    sobrancelha.position.set(lado * 0.13, 0.17, -0.24);
    const orelha = malha(new THREE.SphereGeometry(0.1, 12, 8), pelo);
    orelha.scale.set(1, 1.1, 0.5);
    orelha.position.set(lado * 0.22, 0.25, 0);
    const orelhaDentro = malha(new THREE.SphereGeometry(0.06, 10, 6), escuro, { sombra: false });
    orelhaDentro.scale.set(1, 1.1, 0.4);
    orelhaDentro.position.set(lado * 0.22, 0.25, -0.04);
    cabecaBruta.add(olho, pupila, sobrancelha, orelha, orelhaDentro);
  }
  const sorriso = malha(new THREE.TorusGeometry(0.06, 0.014, 6, 16, Math.PI), escuro, { sombra: false });
  sorriso.rotation.z = Math.PI;
  sorriso.position.set(0, -0.12, -0.36);
  cabecaBruta.add(sorriso);
  cabeca.add(juntarPorMaterial(cabecaBruta));
  g.add(cabeca);

  const rabo = new THREE.Group();
  rabo.position.set(0, 0.45, 0.25);
  rabo.rotation.x = -0.9;
  const raboBruto = new THREE.Group();
  for (let i = 0; i < 5; i += 1) {
    const anel = malha(new THREE.SphereGeometry(0.11 - i * 0.008, 12, 8), i % 2 === 0 ? pelo : escuro);
    anel.scale.set(1, 1, 1.15);
    anel.position.set(0, 0, i * 0.15);
    raboBruto.add(anel);
  }
  rabo.add(juntarPorMaterial(raboBruto));
  g.add(rabo);

  const bracos = [];
  for (const lado of [-1, 1]) {
    const braco = malha(new THREE.CapsuleGeometry(0.06, 0.2, 4, 8), pelo);
    braco.position.set(lado * 0.24, 0.72, -0.18);
    braco.rotation.x = -1.1;
    g.add(braco);
    bracos.push(braco);
  }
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

  g.userData = { cabeca, rabo, pernas, bracos, maos, tipo: 'guaxinim' };
  return g;
}
