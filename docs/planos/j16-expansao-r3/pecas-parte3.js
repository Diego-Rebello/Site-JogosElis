// pecas-parte3.js — as peças novas da Parte 3 (só primitivas, como cena/pecas.js e pecas-parte2.js).
// Cada fábrica devolve um THREE.Group com a base em y = 0, salvo onde o comentário diz outra coisa.
// O jogo copia este arquivo para Games/ilhas-dos-dragoes/cena/pecas-parte3.js trocando só os imports.

import * as THREE from 'three';
import { mat } from '../../../Games/ilhas-dos-dragoes/cena/pecas.js';
import { discoNoChao } from '../../../Games/ilhas-dos-dragoes/cena/pecas-ilha.js';
import { PRIMEIRO_PODER } from './ilha-parte3.js';

export const COR_PARTE3 = Object.freeze({
  areiaClara: 0xd9c9a3, areiaMarca: 0xf3e7c6, pedrinha: 0xf7f1e3, bandeira: 0xff7a2e, mastro: 0x8a6a4a,
  poleiro: 0xa39c92,
});

function malha(geo, material, { pos = [0, 0, 0], esc = [1, 1, 1], rot = [0, 0, 0], sombra = true } = {}) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(...pos);
  m.scale.set(...esc);
  m.rotation.set(...rot);
  m.castShadow = sombra;
  m.receiveShadow = true;
  return m;
}

/**
 * O círculo de pouso da escola de voo: um disco de areia clara na areia preta, com uma borda de
 * pedrinhas brancas e uma bandeirinha laranja na beira do lado do mar (dá para ver de 40 m, voando).
 * `raio` é o do nível (RAIO_DO_CIRCULO): a borda marca exatamente onde o pouso vale.
 * `relevo(dx, dz)`: altura do chão relativa ao centro (a praia é inclinada).
 * `ladoDoMar` (rad): para onde fica o mar, no giro do grupo (a bandeira fica desse lado).
 */
export function circuloDePouso({ raio = 5, relevo = () => 0, ladoDoMar = 0 } = {}) {
  const g = new THREE.Group();
  g.name = 'circulo-de-pouso';
  g.add(discoNoChao(raio, 40, COR_PARTE3.areiaClara, relevo, { acima: 0.07 }));
  // um alvo no meio, para ela mirar: uma roda mais clara e o miolo de areia clara de novo
  g.add(discoNoChao(Math.min(1.6, raio * 0.4), 28, COR_PARTE3.areiaMarca, relevo, { acima: 0.1 }));
  g.add(discoNoChao(Math.min(0.8, raio * 0.2), 20, COR_PARTE3.areiaClara, relevo, { acima: 0.13 }));
  const pedra = mat(COR_PARTE3.pedrinha, { flatShading: true, roughness: 0.8 });
  const n = Math.max(14, Math.round(raio * 4.5));
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    const x = Math.cos(a) * raio;
    const z = Math.sin(a) * raio;
    g.add(malha(new THREE.DodecahedronGeometry(0.28, 0), pedra, {
      pos: [x, relevo(x, z) + 0.12, z], esc: [1, 0.6, 0.9], rot: [0, a * 1.7, 0],
    }));
  }
  const bx = Math.sin(ladoDoMar) * (raio + 0.6);
  const bz = Math.cos(ladoDoMar) * (raio + 0.6);
  const y0 = relevo(bx, bz);
  g.add(malha(new THREE.CylinderGeometry(0.06, 0.06, 3, 6), mat(COR_PARTE3.mastro), { pos: [bx, y0 + 1.5, bz] }));
  const pano = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.7), mat(COR_PARTE3.bandeira, { side: THREE.DoubleSide, emissive: 0x7a2a00, emissiveIntensity: 0.25 }));
  pano.position.set(bx + 0.55 * Math.cos(ladoDoMar), y0 + 2.6, bz - 0.55 * Math.sin(ladoDoMar));
  pano.rotation.y = ladoDoMar + Math.PI / 2;
  pano.castShadow = true;
  g.add(pano);
  return g;
}

/** O poleiro de pedra do Santuário (o mesmo de cena/segredos.js: cilindro 1,3/1,9 × 1,4 m). */
export function poleiro() {
  const g = new THREE.Group();
  g.add(malha(new THREE.CylinderGeometry(1.3, 1.9, 1.4, 8), mat(COR_PARTE3.poleiro, { flatShading: true }), { pos: [0, 0.48, 0] }));
  return g;
}

/**
 * O primeiro poder de um filhote: pequenininho, na cor da espécie, saindo da boca (o grupo fica na
 * boca, com +z para a frente). Uns 1,5 m de comprimento: um filhote tem 1 m de altura.
 * São malhas (e não pontos) para aparecerem iguais em qualquer placa de vídeo.
 */
export function primeiroPoder(especie, t = 0) {
  const g = new THREE.Group();
  g.name = `primeiro-poder-${especie}`;
  const cor = PRIMEIRO_PODER[especie]?.cor ?? 0xffffff;
  const brilha = mat(cor, { emissive: cor, emissiveIntensity: 0.9, roughness: 0.6, transparent: true, opacity: 0.95 });
  const n = 9;
  for (let i = 0; i < n; i += 1) {
    const u = (i + 0.5) / n;
    const z = 0.25 + u * 1.4;
    const abre = 0.12 + u * 0.45;
    const x = Math.sin(i * 2.4 + t) * abre;
    const y = Math.cos(i * 1.7 + t) * abre * 0.7 + (especie === 'agua' ? u * 0.6 : 0);
    let geo;
    if (especie === 'brasa') geo = new THREE.ConeGeometry(0.09 * (1.2 - u), 0.3 * (1.2 - u), 5);
    else if (especie === 'nuvem') geo = new THREE.CapsuleGeometry(0.03, 0.16, 2, 5);
    else if (especie === 'folha') geo = new THREE.CircleGeometry(0.13, 5);
    else if (especie === 'agua') geo = new THREE.SphereGeometry(0.07 + u * 0.06, 8, 6);
    else if (especie === 'cristal') geo = new THREE.OctahedronGeometry(0.09 + u * 0.05, 0);
    else if (especie === 'gelo') geo = new THREE.OctahedronGeometry(0.1, 0);
    else geo = new THREE.SphereGeometry(0.1 + u * 0.08, 10, 8);
    const m = malha(geo, brilha, { pos: [x, y, z], rot: [i, i * 0.7, 0], sombra: false });
    if (especie === 'gelo') m.scale.set(1, 1, 0.25);
    if (especie === 'folha') m.material = mat(cor, { side: THREE.DoubleSide, emissive: 0x2f7a22, emissiveIntensity: 0.4 });
    g.add(m);
  }
  if (especie === 'lua') {
    const luz = new THREE.PointLight(0xfff0a8, 6, 6, 1.6);
    luz.position.set(0, 0, 1);
    g.add(luz);
  }
  return g;
}

/**
 * Os fogos da festa: `n` estouros, cada um uma esfera de faíscas na cor de um filhote.
 * Malhas (e não pontos), para a referência sair igual em qualquer máquina. No jogo, os fogos são os do
 * Festival (`efeitos.atualizarFestivalFogos`), com as cores de PRIMEIRO_PODER.
 */
export function estouroDeFogos(cor, raio = 7, faiscas = 60) {
  const g = new THREE.Group();
  g.name = 'fogos';
  const brilho = new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.95 });
  const geo = new THREE.SphereGeometry(0.22, 6, 4);
  for (let k = 0; k < faiscas; k += 1) {
    const phi = (k * 2.39996) % (Math.PI * 2);
    const cosT = 1 - ((k + 0.5) / faiscas) * 2;
    const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
    const m = new THREE.Mesh(geo, brilho);
    m.position.set(Math.cos(phi) * sinT * raio, cosT * raio, Math.sin(phi) * sinT * raio);
    g.add(m);
  }
  return g;
}

/** “Zzz” do filhote dorminhoco: 3 letrinhas subindo, viradas para a câmera (Sprite com canvas). */
export function zzz() {
  const g = new THREE.Group();
  g.name = 'zzz';
  const tela = document.createElement('canvas');
  tela.width = 64;
  tela.height = 64;
  const c = tela.getContext('2d');
  c.fillStyle = '#ffffff';
  c.strokeStyle = '#23405a';
  c.lineWidth = 6;
  c.font = 'bold 52px "Fredoka One", sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.strokeText('z', 32, 34);
  c.fillText('z', 32, 34);
  const textura = new THREE.CanvasTexture(tela);
  [[0, 0, 0.35], [0.25, 0.45, 0.5], [0.5, 1, 0.65]].forEach(([x, y, s]) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura, transparent: true, depthWrite: false }));
    sp.position.set(x, y, 0);
    sp.scale.setScalar(s);
    g.add(sp);
  });
  return g;
}
