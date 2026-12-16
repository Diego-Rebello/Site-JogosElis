/**
 * cena/helicoptero-3d.js — o Helicóptero de resgate (P20, Etapa E2): vermelho e branco, com
 * cabine de vidro, cruz de resgate dos lados, cauda com hélice pequena, esqui, hélice grande que
 * gira (com um disco transparente quando gira rápido), guincho com cabo e cesta, balde de água e
 * holofote para as missões.
 *
 * Frente em −z, como os outros veículos. Medidas locais (a cidade aumenta 1,2 vez): cabine de
 * 1,5 × 2,6, comprimento total de 5,4 e hélice de 5,2 de diâmetro. O corpo vai todo por
 * `juntarPorMaterial`; só o que se mexe (hélices, cesta, balde, holofote, luzes) fica à parte.
 */
import * as THREE from 'three';
import { COR, material, texturaDeHalo } from './materiais.js';
import { caixa, caixaRedonda, juntarPorMaterial, malha } from './pecas.js';

export const COR_HELICOPTERO = Object.freeze({
  vermelho: 0xe02a2a,
  branco: 0xf6f7fb,
  cinza: 0x5b6370,
  escuro: 0x2b2f36,
  vidro: 0x4f7fae,
  cesta: 0xffcc1f,
  balde: 0x2f80ed,
  agua: 0x6ec6ff,
  holofote: 0xfff3b0,
});

/** Altura (local) do eixo da hélice grande, e de onde saem o cabo do guincho e o do balde. */
export const ALTURA_DA_HELICE = 2.02;
export const SAIDA_DO_GUINCHO = Object.freeze({ x: 0.98, y: 1.62, z: -0.1 });
export const SAIDA_DO_BALDE = Object.freeze({ x: 0, y: 0.1, z: 0.2 });

function cilindroEm(raioTopo, raioBase, altura, mat, segmentos = 14) {
  return malha(new THREE.CylinderGeometry(raioTopo, raioBase, altura, segmentos), mat);
}

/** Cesta de resgate (aberta em cima, com alça). Local: fundo em y = 0. */
function criarCesta() {
  const g = new THREE.Group();
  const bruto = new THREE.Group();
  const amarelo = material(COR_HELICOPTERO.cesta, { roughness: 0.55 });
  const fundo = caixa(0.9, 0.06, 0.6, amarelo);
  fundo.position.y = 0.03;
  bruto.add(fundo);
  for (const [l, p, x, z] of [[0.9, 0.05, 0, 0.28], [0.9, 0.05, 0, -0.28], [0.05, 0.6, 0.43, 0], [0.05, 0.6, -0.43, 0]]) {
    const lado = caixa(l, 0.36, p, amarelo);
    lado.position.set(x, 0.2, z);
    bruto.add(lado);
  }
  const alca = malha(new THREE.TorusGeometry(0.36, 0.025, 6, 16, Math.PI), material(COR_HELICOPTERO.escuro));
  alca.position.y = 0.38;
  bruto.add(alca);
  g.add(juntarPorMaterial(bruto));
  return g;
}

/** Balde de água pendurado (cone azul, água por dentro que aparece quando está cheio). */
function criarBalde() {
  const g = new THREE.Group();
  const corpo = cilindroEm(0.5, 0.36, 0.7, material(COR_HELICOPTERO.balde, { roughness: 0.5 }), 16);
  corpo.position.y = 0.35;
  const borda = malha(new THREE.TorusGeometry(0.5, 0.04, 6, 18), material(COR_HELICOPTERO.branco));
  borda.rotation.x = Math.PI / 2;
  borda.position.y = 0.7;
  const agua = malha(new THREE.CircleGeometry(0.46, 18), material(COR_HELICOPTERO.agua, { roughness: 0.2 }), { sombra: false });
  agua.rotation.x = -Math.PI / 2;
  agua.position.y = 0.62;
  agua.visible = false;
  g.add(corpo, borda, agua);
  g.userData.agua = agua;
  return g;
}

/** Cria o helicóptero de resgate. */
export function criarHelicoptero() {
  const g = new THREE.Group();
  const corpo = new THREE.Group();
  const bruto = new THREE.Group();
  const vermelho = material(COR_HELICOPTERO.vermelho, { roughness: 0.45 });
  const branco = material(COR_HELICOPTERO.branco, { roughness: 0.5 });
  const cinza = material(COR_HELICOPTERO.cinza, { roughness: 0.6 });
  const escuro = material(COR_HELICOPTERO.escuro, { roughness: 0.7 });
  const vidro = material(COR_HELICOPTERO.vidro, { roughness: 0.15, metalness: 0.2 });

  // Cabine: caixa arredondada vermelha, faixa branca no meio, nariz redondo e barriga branca.
  const cabine = caixaRedonda(1.5, 1.32, 2.5, 0.5, vermelho);
  cabine.position.set(0, 1.0, 0.05);
  const faixa = caixaRedonda(1.53, 0.22, 2.3, 0.1, branco);
  faixa.position.set(0, 0.92, 0.12);
  const barriga = caixaRedonda(1.3, 0.3, 2.2, 0.14, branco);
  barriga.position.set(0, 0.42, 0.1);
  const nariz = malha(new THREE.SphereGeometry(0.72, 18, 12), vermelho);
  nariz.scale.set(1.02, 0.86, 0.9);
  nariz.position.set(0, 0.92, -1.02);
  bruto.add(cabine, faixa, barriga, nariz);

  // Vidro da frente: casca de esfera um pouco maior que o nariz, só na parte de cima da frente.
  const bolha = malha(new THREE.SphereGeometry(0.75, 20, 10, Math.PI, Math.PI, 0.12 * Math.PI, 0.36 * Math.PI), vidro);
  bolha.scale.set(1.02, 0.86, 0.9);
  bolha.position.set(0, 0.95, -1.04);
  bruto.add(bolha);
  for (const lado of [-1, 1]) {
    const janela = caixaRedonda(0.04, 0.5, 0.9, 0.08, vidro);
    janela.position.set(lado * 0.735, 1.3, -0.35);
    bruto.add(janela);
    if (lado > 0) {
      // Porta de correr branca do lado direito, embaixo do guincho, com janelinha.
      const porta = caixaRedonda(0.04, 0.82, 0.86, 0.04, branco);
      porta.position.set(0.765, 1.04, 0.55);
      const janelinha = caixa(0.03, 0.3, 0.5, vidro);
      janelinha.position.set(0.79, 1.24, 0.55);
      bruto.add(porta, janelinha);
    } else {
      // Cruz de resgate num círculo branco, do lado esquerdo.
      const circulo = malha(new THREE.CircleGeometry(0.26, 18), branco, { sombra: false });
      circulo.rotation.y = -Math.PI / 2;
      circulo.position.set(-0.77, 1.22, 0.55);
      const cruzH = caixa(0.03, 0.08, 0.3, vermelho);
      const cruzV = caixa(0.03, 0.3, 0.08, vermelho);
      cruzH.position.set(-0.785, 1.22, 0.55);
      cruzV.position.set(-0.785, 1.22, 0.55);
      bruto.add(circulo, cruzH, cruzV);
    }
  }

  // Motor em cima e mastro da hélice.
  const motor = caixaRedonda(0.9, 0.36, 1.3, 0.14, branco);
  motor.position.set(0, 1.78, 0.35);
  const mastro = cilindroEm(0.08, 0.1, 0.3, cinza, 10);
  mastro.position.set(0, 1.9, 0.05);
  bruto.add(motor, mastro);

  // Cauda: tubo que afina, aleta de pé e estabilizador deitado.
  const cauda = cilindroEm(0.14, 0.3, 2.5, branco, 14);
  cauda.rotation.x = Math.PI / 2;
  cauda.position.set(0, 1.18, 2.3);
  const listra = cilindroEm(0.2, 0.24, 0.35, vermelho, 14);
  listra.rotation.x = Math.PI / 2;
  listra.position.set(0, 1.18, 2.0);
  const aleta = caixaRedonda(0.08, 0.85, 0.55, 0.04, vermelho);
  aleta.position.set(0, 1.5, 3.45);
  aleta.rotation.x = -0.28;
  const estabilizador = caixaRedonda(1.0, 0.06, 0.32, 0.03, vermelho);
  estabilizador.position.set(0, 1.15, 3.05);
  bruto.add(cauda, listra, aleta, estabilizador);

  // Esqui: dois tubos com as pontas viradas e quatro pés.
  for (const lado of [-1, 1]) {
    const tubo = cilindroEm(0.045, 0.045, 2.3, escuro, 8);
    tubo.rotation.x = Math.PI / 2;
    tubo.position.set(lado * 0.72, 0.06, 0.05);
    const ponta = cilindroEm(0.045, 0.045, 0.3, escuro, 8);
    ponta.rotation.x = -(Math.PI / 2 - 0.7);
    ponta.position.set(lado * 0.72, 0.15, -1.26);
    bruto.add(tubo, ponta);
    for (const z of [-0.55, 0.65]) {
      const pe = cilindroEm(0.035, 0.035, 0.42, escuro, 6);
      pe.position.set(lado * 0.62, 0.25, z);
      pe.rotation.z = lado * 0.35;
      bruto.add(pe);
    }
  }

  // Braço do guincho, em cima da porta da direita.
  const braco = caixa(0.42, 0.08, 0.1, cinza);
  braco.position.set(0.92, SAIDA_DO_GUINCHO.y + 0.06, SAIDA_DO_GUINCHO.z);
  const carretel = cilindroEm(0.09, 0.09, 0.16, escuro, 10);
  carretel.rotation.z = Math.PI / 2;
  carretel.position.set(0.8, SAIDA_DO_GUINCHO.y + 0.14, SAIDA_DO_GUINCHO.z);
  bruto.add(braco, carretel);

  corpo.add(juntarPorMaterial(bruto));

  // Hélice grande: cubo e quatro pás, mais o disco que aparece quando gira rápido.
  const helice = new THREE.Group();
  helice.position.set(0, ALTURA_DA_HELICE, 0.05);
  const pasBrutas = new THREE.Group();
  const cubo = cilindroEm(0.14, 0.14, 0.12, cinza, 10);
  pasBrutas.add(cubo);
  for (let k = 0; k < 4; k += 1) {
    const pa = caixaRedonda(2.55, 0.035, 0.2, 0.015, escuro);
    pa.position.set(Math.cos((k * Math.PI) / 2) * 1.3, 0.03, Math.sin((k * Math.PI) / 2) * 1.3);
    pa.rotation.y = -(k * Math.PI) / 2;
    pasBrutas.add(pa);
  }
  helice.add(juntarPorMaterial(pasBrutas));
  const discoMat = new THREE.MeshBasicMaterial({ color: 0x2b2f36, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  discoMat.userData.proprio = true;
  const disco = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32), discoMat);
  disco.rotation.x = -Math.PI / 2;
  disco.position.set(0, ALTURA_DA_HELICE + 0.04, 0.05);
  disco.visible = false;
  corpo.add(helice, disco);

  // Hélice da cauda (gira em x), do lado esquerdo da aleta.
  const heliceCauda = new THREE.Group();
  heliceCauda.position.set(-0.1, 1.55, 3.5);
  const pasCauda = new THREE.Group();
  for (let k = 0; k < 2; k += 1) {
    const pa = caixa(0.03, 0.9, 0.1, escuro);
    pa.rotation.x = (k * Math.PI) / 2;
    pasCauda.add(pa);
  }
  heliceCauda.add(juntarPorMaterial(pasCauda));
  corpo.add(heliceCauda);

  // Luzes de navegação: vermelha à esquerda, verde à direita e a branca da cauda, que pisca.
  const luzes = [];
  for (const [cor, x, y, z] of [[0xff3030, -0.52, 1.15, 3.05], [0x30ff60, 0.52, 1.15, 3.05], [0xffffff, 0, 1.95, 3.6]]) {
    const m = new THREE.MeshBasicMaterial({ color: cor });
    m.userData.proprio = true;
    const luz = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), m);
    luz.position.set(x, y, z);
    corpo.add(luz);
    luzes.push(luz);
  }

  // Guincho: cabo (cilindro de 1 m, esticado pela sincronização) e cesta.
  const guincho = new THREE.Group();
  guincho.position.set(SAIDA_DO_GUINCHO.x, SAIDA_DO_GUINCHO.y, SAIDA_DO_GUINCHO.z);
  const caboMat = material(COR_HELICOPTERO.escuro);
  const caboCesta = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 5), caboMat);
  caboCesta.geometry.translate(0, -0.5, 0);
  const cesta = criarCesta();
  guincho.add(caboCesta, cesta);
  guincho.visible = false;
  corpo.add(guincho);

  // Balde de água embaixo da barriga.
  const suporteBalde = new THREE.Group();
  suporteBalde.position.set(SAIDA_DO_BALDE.x, SAIDA_DO_BALDE.y, SAIDA_DO_BALDE.z);
  const caboBalde = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 5), caboMat);
  caboBalde.geometry.translate(0, -0.5, 0);
  const balde = criarBalde();
  suporteBalde.add(caboBalde, balde);
  suporteBalde.visible = false;
  corpo.add(suporteBalde);

  // Holofote: cone de luz amarelinha que desce do nariz (transparente, sem sombra).
  const holofoteMat = new THREE.MeshBasicMaterial({
    color: COR_HELICOPTERO.holofote, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide,
  });
  holofoteMat.userData.proprio = true;
  const holofote = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 24, 1, true), holofoteMat);
  holofote.geometry.translate(0, -0.5, 0);
  holofote.position.set(0, 0.45, -0.9);
  holofote.visible = false;
  corpo.add(holofote);

  g.add(corpo);

  // Sombra de contato só para o pouso (a do chão, que mostra a altura, é da sincronização).
  const contato = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 3.6),
    new THREE.MeshBasicMaterial({ map: texturaDeHalo(), color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false }),
  );
  contato.material.userData.proprio = true;
  contato.rotation.x = -Math.PI / 2;
  contato.position.y = 0.03;
  g.add(contato);

  g.userData = {
    tipo: 'helicoptero',
    corpo,
    rodas: [],
    raioRoda: 0.3,
    luzes: [],
    materiaisBrilho: [],
    helice,
    disco,
    heliceCauda,
    luzesNavegacao: luzes,
    guincho,
    caboCesta,
    cesta,
    suporteBalde,
    caboBalde,
    balde,
    holofote,
    contato,
  };
  return g;
}

/**
 * Anima a hélice e as luzes: `giro` 0..1 (parada a girando inteira), `t` em segundos. Com o
 * movimento reduzido, a hélice fica parada no desenho e o disco transparente mostra que gira.
 */
export function animarHelicoptero(heli, t, giro, { reduzirMovimento = false } = {}) {
  const u = heli?.userData;
  if (!u?.helice) return;
  const g = Math.max(0, Math.min(1, giro || 0));
  if (!reduzirMovimento) {
    u.helice.rotation.y = -t * 14 * g;
    u.heliceCauda.rotation.x = t * 30 * g;
  }
  u.disco.visible = g > 0.35;
  u.disco.material.opacity = 0.16 * Math.max(0, (g - 0.35) / 0.65);
  const pisca = (t % 1) < 0.15;
  u.luzesNavegacao[2].visible = pisca || reduzirMovimento;
}

/** Desce a cesta do guincho `comprimento` metros (locais); 0 recolhe e esconde. */
export function posicionarCesta(heli, comprimento) {
  const u = heli?.userData;
  if (!u?.guincho) return;
  const c = Math.max(0, comprimento || 0);
  u.guincho.visible = c > 0.05;
  u.caboCesta.scale.y = Math.max(0.01, c);
  u.cesta.position.y = -c - 0.42;
}

/** Mostra o balde pendurado a `comprimento` metros (locais); `cheio` mostra a água. */
export function posicionarBalde(heli, comprimento, { cheio = false, visivel = true } = {}) {
  const u = heli?.userData;
  if (!u?.suporteBalde) return;
  u.suporteBalde.visible = visivel;
  const c = Math.max(0.2, comprimento || 0);
  u.caboBalde.scale.y = c;
  u.balde.position.y = -c - 0.7;
  if (u.balde.userData.agua) u.balde.userData.agua.visible = Boolean(cheio);
}

/** Liga o holofote com o cone até `alcance` metros (locais) para baixo; 0 desliga. */
export function ligarHolofote(heli, alcance) {
  const u = heli?.userData;
  if (!u?.holofote) return;
  const a = Math.max(0, alcance || 0);
  u.holofote.visible = a > 0.1;
  u.holofote.scale.set(a * 0.32, a, a * 0.32);
}

export { COR };
