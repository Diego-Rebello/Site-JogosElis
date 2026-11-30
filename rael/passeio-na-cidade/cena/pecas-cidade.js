/**
 * cena/pecas-cidade.js — peças 3D compartilhadas da Cidade Viva (paleta nova e
 * bichinhos moradores/passageiros), copiadas de docs/planos/p18-referencia/pecas-novas.js.
 */
import * as THREE from 'three';
import { material } from './materiais.js';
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
    const cobertura = malha(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 20), material(0xe8333a));
    cobertura.position.y = 0.105;
    bruto.add(cobertura);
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
