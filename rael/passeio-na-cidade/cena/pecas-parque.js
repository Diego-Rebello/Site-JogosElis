/**
 * cena/pecas-parque.js — peças 3D do Parque do Dino (Dino 2.0 e estações),
 * copiadas de docs/planos/p18-referencia/pecas-novas.js e otimizadas com
 * juntarPorMaterial mantendo grupos separados apenas para as partes animadas.
 */
import * as THREE from 'three';
import { COR, material, texturaDeHalo } from './materiais.js';
import { juntarPorMaterial, malha } from './pecas.js';
import { COR_NOVA } from './pecas-cidade.js';

/**
 * Dino 2.0: cabeça grande com focinho, olhos grandes com brilho, bochechas, barriga
 * clara, placas laranja do alto da cabeça até a ponta do rabo e rabo comprido deitado.
 * Partes que animam ficam separadas no userData:
 *   corpo, cabeca, mandibula, olhos, rabo, bracos [2], pes [2], contato.
 */
export function criarDinoNovo({
  cor = COR_NOVA.dino,
  corClara = COR_NOVA.dinoClaro,
  escala = 1,
} = {}) {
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

  // Pernas grossas com pés claros (grupos separados com pivô no quadril para caminhar).
  const pes = [];
  for (const x of [-0.33, 0.33]) {
    const peGrupo = new THREE.Group();
    peGrupo.position.set(x, 0.5, 0.12);
    const peBruto = new THREE.Group();
    const perna = malha(new THREE.CylinderGeometry(0.19, 0.21, 0.5, 14), verde);
    perna.position.set(0, -0.23, 0);
    const pe = malha(new THREE.SphereGeometry(0.22, 16, 10), claro);
    pe.scale.set(1, 0.5, 1.35);
    pe.position.set(0, -0.43, -0.16);
    peBruto.add(perna, pe);
    peGrupo.add(juntarPorMaterial(peBruto));
    corpo.add(peGrupo);
    pes.push(peGrupo);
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
  for (const [z, y, h] of [[-0.3, 0.88, 0.38], [0.02, 0.86, 0.44]]) {
    const placa = malha(new THREE.ConeGeometry(0.18, h, 4), placaA);
    placa.scale.set(0.42, 1, 1);
    placa.position.set(0, y, z);
    cabecaBruta.add(placa);
  }
  const bocaDentro = malha(
    new THREE.SphereGeometry(0.27, 18, 12),
    material(COR_NOVA.bocaDentro, { roughness: 0.6 }),
    { sombra: false },
  );
  bocaDentro.scale.set(1, 0.5, 1);
  bocaDentro.position.set(0, 0.03, -0.62);
  cabecaBruta.add(bocaDentro);
  cabeca.add(juntarPorMaterial(cabecaBruta));

  const mandibula = new THREE.Group();
  mandibula.position.set(0, 0.02, -0.28);
  const queixo = malha(new THREE.SphereGeometry(0.33, 20, 12), claro);
  queixo.scale.set(1.05, 0.42, 1);
  queixo.position.set(0, -0.02, -0.36);
  const sorriso = malha(
    new THREE.TorusGeometry(0.16, 0.026, 8, 24, Math.PI),
    escuro,
    { sombra: false },
  );
  sorriso.rotation.set(Math.PI, 0, 0);
  sorriso.position.set(0, 0.07, -0.68);
  mandibula.add(queixo, sorriso);
  cabeca.add(mandibula);

  // Olhos grandes com brilho, no alto da frente da cabeça (pivô já no centro dos olhos).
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

  const matContato = new THREE.MeshBasicMaterial({
    map: texturaDeHalo(),
    color: 0x000000,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
  });
  matContato.userData.proprio = true;
  const contato = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.6), matContato);
  contato.rotation.x = -Math.PI / 2;
  contato.position.set(0, 0.02, 0.25);
  g.add(contato);

  g.scale.setScalar(escala);
  g.userData = {
    corpo,
    cabeca,
    mandibula,
    olhos,
    rabo,
    bracos,
    pes,
    contato,
    alturaOlhos: 1.4 + alturaOlhos,
  };
  return g;
}

/** Abre a boca (0 = fechada, 1 = aberta): a mandíbula desce (rotação x negativa). */
export function abrirBocaDoDino(dino, quanto) {
  if (!dino?.userData?.mandibula) return;
  dino.userData.mandibula.rotation.x = -0.55 * Math.max(0, Math.min(1, quanto));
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

/** Cesta de vime para receber as frutas antes de irem para a boca do dino. */
export function criarCesta() {
  const g = new THREE.Group();
  const bruto = new THREE.Group();
  const vime = material(0xc8945a, { roughness: 0.9, flatShading: true });
  const vimeLado = material(0xc8945a, { roughness: 0.9, flatShading: true, side: THREE.DoubleSide });
  const corpo = malha(new THREE.CylinderGeometry(0.55, 0.42, 0.45, 14, 1, true), vimeLado);
  corpo.position.y = 0.23;
  const fundo = malha(new THREE.CircleGeometry(0.42, 14), vime);
  fundo.rotation.x = -Math.PI / 2;
  fundo.position.y = 0.02;
  const alca = malha(new THREE.TorusGeometry(0.5, 0.04, 6, 20, Math.PI), material(0xa8763f));
  alca.position.y = 0.45;
  bruto.add(corpo, fundo, alca);
  g.add(juntarPorMaterial(bruto));
  return g;
}
