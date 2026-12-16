/**
 * cena/familia-3d.js — o Carro da família (P20, Etapa D1): hatch de 5 portas com proporção de
 * carro de verdade, retrovisores, faróis, calotas, pisca que acende na curva, porta-malas e
 * tampa do tanque que abrem, e lugares para quem anda nele (banco de trás e porta-malas).
 *
 * Frente em −z, como os outros veículos. Medidas locais (a cidade aumenta 1,2 vez): 1,56 de
 * largura, 3,1 de comprimento e 1,42 de altura. Poucas chamadas de desenho: o corpo vai todo
 * por `juntarPorMaterial`; só piscas acesos, porta-malas e tampa ficam à parte, porque se mexem.
 * Acabamentos parecidos de propósito (maçaneta, lanterna, calota) para caberem em poucas chamadas.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COR, material, texturaDeHalo } from './materiais.js';
import { caixa, caixaRedonda, juntarPorMaterial, malha } from './pecas.js';

export const COR_FAMILIA = Object.freeze({
  vidro: 0x2f4a66,
  vidroClaro: 0x9fc7e6,
  plastico: 0x2b2f36,
  cromado: 0xe9edf2,
  farol: 0xfffbe6,
  lanterna: 0xff2a2a,
  pisca: 0xffa21f,
  placa: 0xf6f7fb,
  calota: 0xd9dde3,
  banco: 0x4a5160,
  lama: 0x7a5232,
});

/** Lugares de quem anda no carro (local, antes da escala 1,2): frente à direita e banco de trás. */
export const ASSENTOS_DA_FAMILIA = Object.freeze([
  Object.freeze({ x: 0.34, y: 0.72, z: -0.08 }),
  Object.freeze({ x: -0.4, y: 0.72, z: 0.72 }),
  Object.freeze({ x: 0.4, y: 0.72, z: 0.72 }),
  Object.freeze({ x: 0, y: 0.72, z: 0.72 }),
]);

/** Até 5 sacolas no porta-malas (local): duas fileiras, atrás do banco de trás. */
export const VAGAS_DO_PORTA_MALAS = Object.freeze([
  Object.freeze({ x: -0.44, y: 0.45, z: 1.24 }),
  Object.freeze({ x: 0, y: 0.45, z: 1.26 }),
  Object.freeze({ x: 0.44, y: 0.45, z: 1.24 }),
  Object.freeze({ x: -0.22, y: 0.78, z: 1.2 }),
  Object.freeze({ x: 0.22, y: 0.78, z: 1.2 }),
]);

/** Onde fica a tampa do tanque (local): lado direito, na lateral do porta-malas. */
export const TAMPA_DO_TANQUE = Object.freeze({ x: 0.79, y: 0.64, z: 1.22 });

function materialProprio(cor, extra = {}) {
  const m = new THREE.MeshStandardMaterial({ color: cor, roughness: 0.4, metalness: 0.1, ...extra });
  m.userData.proprio = true;
  return m;
}

function geometriaNoLugar(geometria, x, y, z, { rx = 0, ry = 0, rz = 0 } = {}) {
  const g = geometria.index ? geometria.toNonIndexed() : geometria.clone();
  geometria.dispose();
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz));
  m.setPosition(x, y, z);
  g.applyMatrix4(m);
  return g;
}

/** As três lentes do pisca de um lado (frente, trás e retrovisor), em medidas locais do carro. */
function geometriasDoPisca(lado, escala = 1) {
  const caixaDoPisca = (l, a, c) => new THREE.BoxGeometry(l * escala, a * escala, c * escala);
  return [
    geometriaNoLugar(caixaDoPisca(0.12, 0.09, 0.05), lado * 0.7, 0.66, -1.49),
    geometriaNoLugar(caixaDoPisca(0.12, 0.09, 0.05), lado * 0.72, 0.56, 1.52),
    geometriaNoLugar(caixaDoPisca(0.03, 0.05, 0.12), lado * 0.94, 0.94, -0.46),
  ];
}

function vidroInclinado(largura, comprimento, mat, { y, z, inclinacao }) {
  const v = caixa(largura, 0.04, comprimento, mat);
  v.rotation.x = inclinacao;
  v.position.set(0, y, z);
  v.castShadow = false;
  return v;
}

/**
 * Cria o carro da família na cor pedida (hex). Devolve um grupo com `userData`:
 * `{ tipo, cor, corpo, rodas, raioRoda, luzes, piscas: { esquerda, direita }, portaMalas,
 *   tampaTanque, assentos, vagasPortaMalas, acessorios: { userData: { lama } } }`.
 */
export function criarCarroDaFamilia(cor = 0xd8262f, { idCor = null } = {}) {
  const g = new THREE.Group();
  const bruto = new THREE.Group();
  const pintura = material(cor, { roughness: 0.32, metalness: 0.2 });
  const vidro = material(COR_FAMILIA.vidroClaro, { roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.42 });
  const plastico = material(COR_FAMILIA.plastico, { roughness: 0.8 });

  // Corpo de baixo: do para-choque da frente até o porta-malas, com o capô um pouco mais baixo.
  const baixo = caixaRedonda(1.56, 0.5, 2.5, 0.2, pintura);
  baixo.position.set(0, 0.56, -0.23);
  const capo = caixaRedonda(1.5, 0.12, 1.0, 0.06, pintura);
  capo.position.set(0, 0.84, -1.0);
  capo.rotation.x = 0.06;
  bruto.add(baixo, capo);

  // Porta-malas: piso, laterais e o painel de baixo; a tampa (com o vidro de trás) abre.
  const pisoMalas = caixa(1.44, 0.06, 0.52, plastico);
  pisoMalas.position.set(0, 0.42, 1.26);
  pisoMalas.castShadow = false;
  const painelBaixo = caixa(1.5, 0.16, 0.06, pintura);
  painelBaixo.position.set(0, 0.42, 1.49);
  bruto.add(pisoMalas, painelBaixo);
  for (const lado of [-1, 1]) {
    const lateral = caixaRedonda(0.08, 0.5, 0.56, 0.03, pintura);
    lateral.position.set(lado * 0.74, 0.56, 1.24);
    bruto.add(lateral);
  }

  // Cabine (estufa de vidro, que deixa ver quem vai dentro), teto e as colunas na cor do carro.
  // Para-brisa deitado na frente; atrás, o vidro inclinado fica na tampa do porta-malas.
  const estufa = caixaRedonda(1.36, 0.5, 1.26, 0.12, vidro);
  estufa.position.set(0, 1.07, 0.35);
  estufa.castShadow = false;
  const teto = caixaRedonda(1.38, 0.08, 1.4, 0.04, pintura);
  teto.position.set(0, 1.35, 0.32);
  bruto.add(estufa, teto, vidroInclinado(1.3, 0.66, vidro, { y: 1.06, z: -0.6, inclinacao: -0.92 }));
  for (const lado of [-1, 1]) {
    const colunaFrente = caixa(0.07, 0.07, 0.68, pintura);
    colunaFrente.rotation.x = -0.92;
    colunaFrente.position.set(lado * 0.67, 1.06, -0.6);
    const colunaMeio = caixa(0.06, 0.48, 0.1, pintura);
    colunaMeio.position.set(lado * 0.69, 1.07, 0.3);
    const colunaTras = caixa(0.07, 0.07, 0.62, pintura);
    colunaTras.rotation.x = 0.8;
    colunaTras.position.set(lado * 0.67, 1.14, 1.2);
    bruto.add(colunaFrente, colunaMeio, colunaTras);
  }

  // Portas: frisos escuros nos dois lados (4 portas + porta-malas = 5 portas) e maçanetas.
  for (const lado of [-1, 1]) {
    for (const z of [-0.42, 0.3, 0.98]) {
      const friso = caixa(0.02, 0.46, 0.03, plastico);
      friso.position.set(lado * 0.785, 0.62, z);
      friso.castShadow = false;
      bruto.add(friso);
    }
    for (const z of [0.05, 0.74]) {
      // Mesmo acabamento da pintura (e com sombra): cai na malha da carroceria.
      const macaneta = caixa(0.03, 0.04, 0.16, COR_FAMILIA.cromado, { roughness: 0.32, metalness: 0.2 });
      macaneta.position.set(lado * 0.795, 0.76, z);
      bruto.add(macaneta);
    }
    // Retrovisor: braço na cor do carro e o espelho.
    const braco = caixa(0.14, 0.06, 0.06, pintura);
    braco.position.set(lado * 0.82, 0.92, -0.48);
    const espelho = caixaRedonda(0.12, 0.14, 0.2, 0.04, pintura);
    espelho.position.set(lado * 0.92, 0.94, -0.46);
    bruto.add(braco, espelho);
    // Saia escura embaixo das portas.
    const saia = caixa(0.04, 0.1, 2.0, plastico);
    saia.position.set(lado * 0.78, 0.33, 0.05);
    saia.castShadow = false;
    bruto.add(saia);
  }

  // Frente: grade, faróis, para-choque e placa.
  const grade = caixa(0.86, 0.16, 0.04, plastico);
  grade.position.set(0, 0.58, -1.5);
  grade.castShadow = false;
  const parachoqueFrente = caixaRedonda(1.6, 0.2, 0.2, 0.08, plastico);
  parachoqueFrente.position.set(0, 0.36, -1.46);
  parachoqueFrente.castShadow = false;
  const placaFrente = caixa(0.46, 0.13, 0.03, COR_FAMILIA.placa);
  placaFrente.position.set(0, 0.38, -1.575);
  placaFrente.castShadow = false;
  bruto.add(grade, parachoqueFrente, placaFrente);
  for (const lado of [-1, 1]) {
    const farol = caixaRedonda(0.36, 0.14, 0.06, 0.04, COR_FAMILIA.farol, { emissive: 0xfff3b0, emissiveIntensity: 0.9 });
    farol.position.set(lado * 0.52, 0.66, -1.5);
    farol.castShadow = false;
    bruto.add(farol);
  }

  // Trás: para-choque e lanternas nos cantos (a placa fica na tampa do porta-malas).
  const parachoqueTras = caixaRedonda(1.6, 0.2, 0.2, 0.08, plastico);
  parachoqueTras.position.set(0, 0.32, 1.5);
  parachoqueTras.castShadow = false;
  bruto.add(parachoqueTras);
  for (const lado of [-1, 1]) {
    // Fosca, sem brilho próprio: junta com o plástico (o farol continua aceso).
    const lanterna = caixa(0.14, 0.3, 0.05, COR_FAMILIA.lanterna);
    lanterna.position.set(lado * 0.7, 0.68, 1.53);
    lanterna.castShadow = false;
    bruto.add(lanterna);
  }

  // Bancos (aparecem pelos vidros): encostos da frente e do banco de trás.
  for (const [x, z, largura] of [[-0.36, 0.08, 0.5], [0.36, 0.08, 0.5], [0, 0.9, 1.2]]) {
    const encosto = caixa(largura, 0.42, 0.12, COR_FAMILIA.banco);
    encosto.position.set(x, 0.98, z);
    encosto.castShadow = false;
    bruto.add(encosto);
  }

  // Boca do tanque (fica parada; a tampa por cima é que abre).
  const boca = malha(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 12), plastico, { sombra: false });
  boca.rotation.z = Math.PI / 2;
  boca.position.set(TAMPA_DO_TANQUE.x - 0.004, TAMPA_DO_TANQUE.y, TAMPA_DO_TANQUE.z);
  bruto.add(boca);
  // Lentes dos piscas apagadas, foscas, na carroceria; a malha acesa só aparece quando pisca.
  for (const lado of [-1, 1]) {
    for (const geo of geometriasDoPisca(lado)) {
      const lente = new THREE.Mesh(geo, material(COR_FAMILIA.pisca, { roughness: 0.8 }));
      lente.castShadow = false;
      bruto.add(lente);
    }
  }

  const corpo = juntarPorMaterial(bruto);
  g.add(corpo);

  // Tampa do porta-malas: dobradiça no fim do teto; vidro de trás inclinado, chapa e placa.
  const portaMalas = new THREE.Group();
  portaMalas.position.set(0, 1.35, 1.0);
  const portaBruta = new THREE.Group();
  const vidroTras = caixa(1.24, 0.62, 0.04, vidro);
  vidroTras.rotation.x = -0.76;
  vidroTras.position.set(0, -0.22, 0.21);
  vidroTras.castShadow = false;
  const chapa = caixaRedonda(1.24, 0.42, 0.07, 0.03, pintura);
  chapa.position.set(0, -0.64, 0.46);
  const placaTras = caixa(0.46, 0.13, 0.03, COR_FAMILIA.placa);
  placaTras.position.set(0, -0.69, 0.5);
  placaTras.castShadow = false;
  portaBruta.add(vidroTras, chapa, placaTras);
  portaMalas.add(juntarPorMaterial(portaBruta));
  g.add(portaMalas);

  // Tampa do tanque: dobradiça na frente da tampa, abre para fora (lado direito).
  const tampaTanque = new THREE.Group();
  tampaTanque.position.set(TAMPA_DO_TANQUE.x, TAMPA_DO_TANQUE.y, TAMPA_DO_TANQUE.z - 0.1);
  const tampa = malha(new THREE.CylinderGeometry(0.1, 0.1, 0.025, 16), pintura, { sombra: false });
  tampa.rotation.z = Math.PI / 2;
  tampa.position.set(0.005, 0, 0.1);
  tampaTanque.add(tampa);
  g.add(tampaTanque);

  // Piscas acesos: uma malha por lado (frente, trás e retrovisor), escondida até piscar; um pouco
  // maior que a lente apagada para cobri-la.
  const piscas = {};
  const matPiscaAceso = materialProprio(COR_FAMILIA.pisca, { emissive: COR_FAMILIA.pisca, emissiveIntensity: 1.6 });
  for (const [nome, lado] of [['esquerda', -1], ['direita', 1]]) {
    const geos = geometriasDoPisca(lado, 1.06);
    const unida = mergeGeometries(geos, false);
    geos.forEach(x => x.dispose());
    const m = malha(unida, matPiscaAceso, { sombra: false });
    m.visible = false;
    g.add(m);
    piscas[nome] = m;
  }

  // Rodas com calota de 5 furos.
  const rodas = [];
  for (const [x, z] of [[-0.66, -0.96], [0.66, -0.96], [-0.66, 0.98], [0.66, 0.98]]) {
    const rodaBruta = new THREE.Group();
    const pneu = malha(new THREE.CylinderGeometry(0.31, 0.31, 0.26, 20), material(COR.pneu, { roughness: 0.9 }), { sombra: false });
    pneu.rotation.z = Math.PI / 2;
    // Calota fosca: pneu e calota numa malha só por roda.
    const calota = malha(new THREE.CylinderGeometry(0.2, 0.2, 0.28, 18), material(COR_FAMILIA.calota, { roughness: 0.6 }), { sombra: false });
    calota.rotation.z = Math.PI / 2;
    rodaBruta.add(pneu, calota);
    for (let k = 0; k < 5; k += 1) {
      const a = (k / 5) * Math.PI * 2;
      const furo = malha(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 8), material(COR.pneu, { roughness: 0.9 }), { sombra: false });
      furo.rotation.z = Math.PI / 2;
      furo.position.set(0, Math.sin(a) * 0.11, Math.cos(a) * 0.11);
      rodaBruta.add(furo);
    }
    const roda = juntarPorMaterial(rodaBruta);
    roda.position.set(x, 0.31, z);
    g.add(roda);
    rodas.push(roda);
  }

  // Lama (missão da lama + lava-rápido): manchas nos lados e no capô, escondidas.
  const lama = new THREE.Group();
  const lamaBruta = new THREE.Group();
  const lamaMat = material(COR_FAMILIA.lama, { roughness: 0.35 });
  for (const lado of [-1, 1]) {
    const faixa = caixaRedonda(0.08, 0.26, 2.6, 0.04, lamaMat);
    faixa.castShadow = false;
    faixa.position.set(lado * 0.79, 0.42, 0);
    lamaBruta.add(faixa);
    for (const [y, z, r] of [[0.6, -0.9, 0.18], [0.62, -0.1, 0.21], [0.58, 0.7, 0.17], [0.7, 0.3, 0.11]]) {
      const pingo = malha(new THREE.SphereGeometry(r, 10, 8), lamaMat, { sombra: false });
      pingo.scale.set(0.3, 1, 1.2);
      pingo.position.set(lado * 0.8, y, z);
      lamaBruta.add(pingo);
    }
  }
  for (const [x, y, z, r] of [[0.3, 0.9, -1.1, 0.24], [-0.32, 0.9, -0.86, 0.19], [0.28, 1.42, 0.5, 0.22], [-0.3, 1.42, 0.1, 0.18]]) {
    const mancha = malha(new THREE.SphereGeometry(r, 12, 8), lamaMat, { sombra: false });
    mancha.scale.set(1.2, 0.18, 1);
    mancha.position.set(x, y, z);
    lamaBruta.add(mancha);
  }
  lama.add(juntarPorMaterial(lamaBruta));
  lama.visible = false;
  const acessorios = new THREE.Group();
  acessorios.add(lama);
  acessorios.userData = { lama };
  g.add(acessorios);

  const contato = new THREE.Mesh(
    new THREE.PlaneGeometry(2.0, 3.5),
    new THREE.MeshBasicMaterial({ map: texturaDeHalo(), color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }),
  );
  contato.material.userData.proprio = true;
  contato.rotation.x = -Math.PI / 2;
  contato.position.y = 0.075;
  g.add(contato);

  g.userData = {
    tipo: 'familia',
    cor: idCor,
    corpo,
    rodas,
    raioRoda: 0.31,
    luzes: [],
    materiaisBrilho: [],
    piscas,
    portaMalas,
    tampaTanque,
    acessorios,
    assentos: ASSENTOS_DA_FAMILIA.map(p => new THREE.Vector3(p.x, p.y, p.z)),
    vagasPortaMalas: VAGAS_DO_PORTA_MALAS.map(p => new THREE.Vector3(p.x, p.y, p.z)),
    tampaDoTanque: new THREE.Vector3(TAMPA_DO_TANQUE.x, TAMPA_DO_TANQUE.y, TAMPA_DO_TANQUE.z),
  };
  return g;
}

/** Acende o pisca do lado da curva (meio segundo aceso, meio apagado); `lado` null apaga. */
export function acenderPisca(carro, lado, t) {
  const piscas = carro?.userData?.piscas;
  if (!piscas) return;
  const aceso = Math.floor(t * 2.6) % 2 === 0;
  for (const nome of ['esquerda', 'direita']) {
    const m = piscas[nome];
    if (m) m.visible = lado === nome && aceso;
  }
}

/** Abre o porta-malas (0 = fechado, 1 = aberto para cima). */
export function abrirPortaMalas(carro, quanto) {
  const porta = carro?.userData?.portaMalas;
  if (!porta) return;
  porta.rotation.x = -1.25 * Math.max(0, Math.min(1, quanto));
}

/** Abre a tampa do tanque (0 = fechada, 1 = aberta). */
export function abrirTampaDoTanque(carro, quanto) {
  const tampa = carro?.userData?.tampaTanque;
  if (!tampa) return;
  tampa.rotation.y = 1.7 * Math.max(0, Math.min(1, quanto));
}

/** Cores das sacolas do mercado, na ordem em que entram no porta-malas. */
export const CORES_DAS_SACOLAS = Object.freeze([0x2fbf5a, 0xf2b705, 0xe8333a, 0x2f80ed, 0xff6fa8]);

/**
 * Sacola de compras (uma malha só): corpo, dobra de cima e alça, com folhas verdes saindo.
 * Medidas locais do carro (0,3 de largura); a base fica em y = 0.
 */
export function criarSacola(cor = CORES_DAS_SACOLAS[0]) {
  const partes = [
    geometriaNoLugar(new THREE.BoxGeometry(0.3, 0.32, 0.2), 0, 0.16, 0),
    geometriaNoLugar(new THREE.BoxGeometry(0.31, 0.05, 0.21), 0, 0.31, 0),
    geometriaNoLugar(new THREE.TorusGeometry(0.08, 0.016, 6, 12, Math.PI), 0, 0.33, 0),
  ];
  const corpo = malha(mergeGeometries(partes), material(cor, { roughness: 0.75 }), { sombra: true, recebe: false });
  const folhas = malha(new THREE.IcosahedronGeometry(0.07, 0), material(0x4caf50, { flatShading: true }), { sombra: false, recebe: false });
  folhas.position.set(-0.05, 0.36, 0.02);
  folhas.scale.set(1, 1.3, 0.8);
  const g = new THREE.Group();
  g.add(corpo, folhas);
  g.userData.tipo = 'sacola';
  return g;
}

/**
 * Carrinho de compras (duas malhas): cesto de arame prateado e alça/rodinhas. Frente em −z, a
 * alça atrás; a base do cesto fica a 0,42 do chão (local do carro).
 */
export function criarCarrinhoDeCompras() {
  const metal = [];
  const fundoY = 0.42;
  const L = 0.62;
  const C = 0.86;
  const A = 0.42;
  metal.push(geometriaNoLugar(new THREE.BoxGeometry(L, 0.03, C), 0, fundoY, 0));
  for (const lado of [-1, 1]) {
    metal.push(geometriaNoLugar(new THREE.BoxGeometry(0.03, A, C), lado * L / 2, fundoY + A / 2, 0));
    for (let k = 1; k <= 3; k += 1) {
      metal.push(geometriaNoLugar(new THREE.BoxGeometry(0.02, 0.02, C), lado * (L / 2 + 0.005), fundoY + (A * k) / 4, 0));
    }
  }
  metal.push(geometriaNoLugar(new THREE.BoxGeometry(L, A, 0.03), 0, fundoY + A / 2, -C / 2));
  metal.push(geometriaNoLugar(new THREE.BoxGeometry(L, A, 0.03), 0, fundoY + A / 2, C / 2));
  for (const [x, z] of [[-0.26, -0.36], [0.26, -0.36], [-0.26, 0.36], [0.26, 0.36]]) {
    metal.push(geometriaNoLugar(new THREE.BoxGeometry(0.03, fundoY - 0.06, 0.03), x, (fundoY + 0.06) / 2, z));
  }
  for (const lado of [-1, 1]) {
    metal.push(geometriaNoLugar(new THREE.BoxGeometry(0.03, 0.03, 0.2), lado * (L / 2), fundoY + A + 0.1, C / 2 + 0.06, { rx: -0.5 }));
  }
  const cesto = malha(mergeGeometries(metal), material(0xc9ced6, { roughness: 0.35, metalness: 0.5 }), { sombra: true, recebe: false });

  const vermelho = [];
  // Alça: cilindro deitado no eixo x, atrás do cesto. Rodinhas: discos de pé, virados para o lado.
  vermelho.push(geometriaNoLugar(new THREE.CylinderGeometry(0.025, 0.025, L + 0.08, 8), 0, fundoY + A + 0.12, C / 2 + 0.14, { rz: Math.PI / 2 }));
  for (const [x, z] of [[-0.26, -0.36], [0.26, -0.36], [-0.26, 0.36], [0.26, 0.36]]) {
    vermelho.push(geometriaNoLugar(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 10), x, 0.05, z, { rz: Math.PI / 2 }));
  }
  const alca = malha(mergeGeometries(vermelho), material(0xe8333a, { roughness: 0.5 }), { sombra: false, recebe: false });
  const g = new THREE.Group();
  g.add(cesto, alca);
  g.userData.tipo = 'carrinhoDeCompras';
  g.userData.vagas = [
    new THREE.Vector3(-0.15, fundoY + 0.02, -0.2), new THREE.Vector3(0.15, fundoY + 0.02, -0.2),
    new THREE.Vector3(-0.15, fundoY + 0.02, 0.18), new THREE.Vector3(0.15, fundoY + 0.02, 0.18),
    new THREE.Vector3(0, fundoY + 0.02, 0),
  ];
  return g;
}

/**
 * Amiguinho da escola: o bichinho da cidade com mochila nas costas (P20, D4).
 * `criarBichinho` vem de quem chama, para este módulo não depender das peças da cidade.
 */
export function vestirAmiguinho(bichinho, corMochila = 0xe8333a) {
  const mochila = new THREE.Group();
  const corpo = caixaRedonda(0.4, 0.42, 0.18, 0.06, corMochila, { roughness: 0.6 });
  corpo.position.set(0, 0.46, 0.36);
  const bolso = caixaRedonda(0.26, 0.16, 0.06, 0.03, 0xffffff, { roughness: 0.6 });
  bolso.position.set(0, 0.36, 0.46);
  mochila.add(corpo, bolso);
  for (const lado of [-1, 1]) {
    const alca = caixa(0.05, 0.36, 0.05, corMochila);
    alca.position.set(lado * 0.15, 0.5, -0.24);
    alca.castShadow = false;
    mochila.add(alca);
  }
  bichinho.add(juntarPorMaterial(mochila));
  return bichinho;
}

/** Vovó: o bichinho com óculos, xale lilás e coque branco; a mala fica ao lado (`userData.mala`). */
export function vestirVovo(bichinho) {
  const cabeca = bichinho.userData.cabeca || bichinho;
  const oculos = new THREE.Group();
  const aro = material(0x5b4636, { roughness: 0.4 });
  for (const lado of [-1, 1]) {
    const lente = malha(new THREE.TorusGeometry(0.065, 0.014, 6, 16), aro, { sombra: false, recebe: false });
    lente.position.set(lado * 0.11, 0.06, -0.31);
    oculos.add(lente);
  }
  const ponte = caixa(0.07, 0.014, 0.014, 0x5b4636);
  ponte.position.set(0, 0.07, -0.33);
  ponte.castShadow = false;
  oculos.add(ponte);
  const coque = malha(new THREE.SphereGeometry(0.12, 12, 10), material(0xf3f5f8, { roughness: 0.9 }));
  coque.position.set(0, 0.2, 0.18);
  oculos.add(coque);
  cabeca.add(juntarPorMaterial(oculos));
  const xale = malha(new THREE.TorusGeometry(0.24, 0.07, 8, 18), material(0xa98bf0, { roughness: 0.8 }));
  xale.rotation.x = Math.PI / 2;
  xale.position.set(0, 0.66, 0.02);
  bichinho.add(xale);

  const mala = new THREE.Group();
  const corpoMala = caixaRedonda(0.5, 0.62, 0.24, 0.06, 0x2f80ed, { roughness: 0.5 });
  corpoMala.position.y = 0.36;
  const puxador = caixa(0.2, 0.05, 0.05, 0x2b2f36);
  puxador.position.y = 0.7;
  mala.add(corpoMala, puxador);
  bichinho.userData.mala = juntarPorMaterial(mala);
  return bichinho;
}

/** Casquinha de sorvete (uma bola da cor pedida), para a entrega no drive-thru. */
export function criarCasquinha(corBola = 0xff8fc8) {
  const g = new THREE.Group();
  const cone = malha(new THREE.ConeGeometry(0.16, 0.44, 12), material(0xe3a857, { roughness: 0.8 }));
  cone.rotation.x = Math.PI;
  cone.position.y = 0.22;
  const bola = malha(new THREE.SphereGeometry(0.19, 16, 12), material(corBola, { roughness: 0.55 }));
  bola.position.y = 0.52;
  g.add(cone, bola);
  return g;
}
