/**
 * cena/pecas-parque.js — peças 3D do Parque do Dino (Dino 2.0 e estações),
 * copiadas de docs/planos/p18-referencia/pecas-novas.js e otimizadas com
 * juntarPorMaterial mantendo grupos separados apenas para as partes animadas.
 */
import * as THREE from 'three';
import { COR, material, texturaDeHalo } from './materiais.js';
import { caixaRedonda, criarArvore, criarCasa, juntarPorMaterial, malha } from './pecas.js';
import { COR_NOVA, texturaDeFigura } from './pecas-cidade.js';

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
  const branco = material(0xffffff, { roughness: 0.2 });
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
    const perna = malha(new THREE.CylinderGeometry(0.19, 0.21, 0.5, 14), verde, { sombra: false });
    perna.position.set(0, -0.23, 0);
    const pe = malha(new THREE.SphereGeometry(0.22, 16, 10), claro, { sombra: false });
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
    const peca = malha(new THREE.CapsuleGeometry(0.085, 0.24, 6, 10), verde, { sombra: false });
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
  for (const [z, y, h, k] of [
    [-0.22, 1.52, 0.52, 0],
    [0.14, 1.5, 0.58, 1],
    [0.5, 1.36, 0.5, 0],
  ]) {
    const placa = malha(new THREE.ConeGeometry(0.23, h, 4), k ? placaB : placaA);
    placa.scale.set(0.42, 1, 1);
    placa.position.set(0, y, z);
    placa.rotation.x = 0.18 * (z - 0.1);
    troncoBruto.add(placa);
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
  const escuroFosco = material(COR_NOVA.olhoEscuro, { roughness: 0.5 });
  for (const x of [-0.11, 0.11]) {
    const narina = malha(new THREE.SphereGeometry(0.04, 10, 8), escuroFosco);
    narina.position.set(x, 0.36, -0.92);
    cabecaBruta.add(narina);
  }
  for (const x of [-0.44, 0.44]) {
    const bochecha = malha(
      new THREE.SphereGeometry(0.1, 14, 10),
      material(COR_NOVA.bochecha, { roughness: 0.7 }),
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
  );
  bocaDentro.scale.set(1, 0.5, 1);
  bocaDentro.position.set(0, 0.03, -0.62);
  cabecaBruta.add(bocaDentro);
  cabeca.add(juntarPorMaterial(cabecaBruta));

  const mandibula = new THREE.Group();
  mandibula.position.set(0, 0.02, -0.28);
  const mandibulaBruta = new THREE.Group();
  const queixo = malha(new THREE.SphereGeometry(0.33, 20, 12), claro, { sombra: false });
  queixo.scale.set(1.05, 0.42, 1);
  queixo.position.set(0, -0.02, -0.36);
  const sorriso = malha(
    new THREE.TorusGeometry(0.16, 0.026, 8, 24, Math.PI),
    escuroFosco,
    { sombra: false },
  );
  sorriso.rotation.set(Math.PI, 0, 0);
  sorriso.position.set(0, 0.07, -0.68);
  mandibulaBruta.add(queixo, sorriso);
  mandibula.add(juntarPorMaterial(mandibulaBruta));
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

  corpo.add(juntarPorMaterial(troncoBruto), rabo, cabeca);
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

/** Escorregador: escada, plataforma com grade e rampa amarela. */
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

/** Surpresa que pula de um esconderijo vazio (sapo, borboleta, passarinho). */
export function criarSurpresa(arquivo) {
  const mat = new THREE.SpriteMaterial({
    map: texturaDeFigura(arquivo, { redonda: false, escalaIcone: 1 }),
    depthWrite: false,
  });
  mat.userData.proprio = true;
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.2, 1.2, 1);
  sprite.renderOrder = 6;
  return sprite;
}

/** Ninho de brinquedo: tigela colorida com borda de palha. */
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
  const cascaDupla = material(cor, { roughness: 0.45, side: THREE.DoubleSide });
  const pinta = material(0xffffff, { roughness: 0.5 });
  const metade = (de, ate) => {
    const parte = new THREE.Group();
    const geo = new THREE.SphereGeometry(0.27, 22, 16, 0, Math.PI * 2, de, ate);
    const m = malha(geo, cascaDupla);
    parte.add(m);
    return parte;
  };
  const baixo = metade(Math.PI * 0.45, Math.PI * 0.55);
  const cima = metade(0, Math.PI * 0.45);
  for (const p of [baixo, cima]) p.scale.set(1, 1.3, 1);
  for (const [x, y, z, r] of [
    [0.2, 0.12, -0.12, 0.05],
    [-0.18, 0.02, -0.15, 0.04],
    [0.02, 0.2, -0.23, 0.035],
    [-0.1, 0.28, -0.14, 0.04],
    [0.15, -0.12, -0.18, 0.04],
  ]) {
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

/** Anel que sobe e se abre em cima do bloco tocado (onda de som). */
export function criarOndaDeSom(cor) {
  const mat = new THREE.MeshBasicMaterial({
    color: cor,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  mat.userData.proprio = true;
  const anel = new THREE.Mesh(
    new THREE.TorusGeometry(0.7, 0.07, 8, 32),
    mat,
  );
  anel.rotation.x = Math.PI / 2;
  return anel;
}
