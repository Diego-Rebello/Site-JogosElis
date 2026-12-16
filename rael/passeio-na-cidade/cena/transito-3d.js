/**
 * transito-3d.js — desenho do trânsito leve (P20, Etapa C6).
 *
 * Todos os carrinhos dividem quatro `InstancedMesh` (lataria, teto, vidros e rodas, com a cor
 * de cada um por instância): o trânsito inteiro custa poucas chamadas de desenho. O ônibus é
 * um grupo só, juntado por material. A frente de cada veículo fica para −z local, como o carro
 * do Rael (rumo do jogo: frente = (−sen, −cos)).
 */
import * as THREE from 'three';
import { COR, material } from './materiais.js';
import { caixa, juntarPorMaterial, malha } from './pecas.js';
import { escalaDoVeiculo } from '../transito.js';

const MAX_CARRINHOS = 10;
const RODAS = [[-0.78, -1.08], [0.78, -1.08], [-0.78, 1.08], [0.78, 1.08]];

function instanciado(geometria, mat, quantidade, { cores = false } = {}) {
  const m = new THREE.InstancedMesh(geometria, mat, quantidade);
  m.castShadow = true;
  m.receiveShadow = false;
  m.count = 0;
  if (cores) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(quantidade * 3), 3);
  m.frustumCulled = false;
  return m;
}

function criarOnibus() {
  const g = new THREE.Group();
  const corpo = caixa(2.1, 2.2, 7.6, 0xffcc1f);
  corpo.position.y = 1.45;
  const faixa = caixa(2.14, 0.22, 7.64, 0xe8333a);
  faixa.position.y = 0.95;
  const vidros = caixa(2.16, 0.75, 6.4, COR.vidro, { roughness: 0.2 });
  vidros.position.set(0, 1.95, 0.4);
  const parabrisa = caixa(1.9, 0.95, 0.08, COR.vidro, { roughness: 0.2 });
  parabrisa.position.set(0, 1.85, -3.82);
  const teto = caixa(2.0, 0.12, 7.3, 0xffffff);
  teto.position.y = 2.6;
  const letreiro = caixa(1.4, 0.3, 0.06, 0x2b2f36, { emissive: 0xffa000, emissiveIntensity: 0.6 });
  letreiro.position.set(0, 2.35, -3.84);
  g.add(corpo, faixa, vidros, parabrisa, teto, letreiro);
  for (const [x, z] of [[-0.95, -2.5], [0.95, -2.5], [-0.95, 2.4], [0.95, 2.4]]) {
    const roda = malha(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 12), material(0x2b2f36));
    roda.rotation.z = Math.PI / 2;
    roda.position.set(x, 0.5, z);
    g.add(roda);
  }
  const juntado = juntarPorMaterial(g);
  juntado.name = 'transito-onibus';
  juntado.visible = false;
  return juntado;
}

/** Cria o desenho do trânsito (vazio até o primeiro `atualizarTransito3D`). */
export function criarTransito3D() {
  const raiz = new THREE.Group();
  raiz.name = 'transito';
  const corBranca = material(0xffffff);
  const lataria = instanciado(new THREE.BoxGeometry(1.7, 0.7, 3.4), corBranca, MAX_CARRINHOS, { cores: true });
  const teto = instanciado(new THREE.BoxGeometry(1.5, 0.12, 1.75), corBranca, MAX_CARRINHOS, { cores: true });
  const vidros = instanciado(new THREE.BoxGeometry(1.46, 0.5, 1.68), material(COR.vidro, { roughness: 0.2 }), MAX_CARRINHOS);
  const geoRoda = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 10);
  geoRoda.rotateZ(Math.PI / 2);
  const rodas = instanciado(geoRoda, material(0x2b2f36), MAX_CARRINHOS * 4);
  const onibus = criarOnibus();
  raiz.add(lataria, teto, vidros, rodas, onibus);
  return { raiz, lataria, teto, vidros, rodas, onibus };
}

const matrizCarro = new THREE.Matrix4();
const matrizParte = new THREE.Matrix4();
const matrizFinal = new THREE.Matrix4();
const giro = new THREE.Quaternion();
const eixoY = new THREE.Vector3(0, 1, 0);
const posicao = new THREE.Vector3();
const escala = new THREE.Vector3(1, 1, 1);
const cor = new THREE.Color();

function colocar(malhaInstanciada, indice, x, y, z) {
  matrizParte.makeTranslation(x, y, z);
  matrizFinal.multiplyMatrices(matrizCarro, matrizParte);
  malhaInstanciada.setMatrixAt(indice, matrizFinal);
}

/** Põe cada veículo do `transito` (de `transito.js`) no lugar. Sem trânsito, esconde tudo. */
export function atualizarTransito3D(desenho, transito) {
  if (!desenho) return;
  const veiculos = transito?.veiculos || [];
  let n = 0;
  desenho.onibus.visible = false;
  for (const v of veiculos) {
    giro.setFromAxisAngle(eixoY, v.rumo);
    posicao.set(v.x, 0.06, v.z);
    // Encolhe ao sumir (quando cansou de esperar o Rael) e cresce ao reaparecer longe.
    escala.setScalar(Math.max(0.001, escalaDoVeiculo(v)));
    matrizCarro.compose(posicao, giro, escala);
    if (v.tipo === 'onibus') {
      desenho.onibus.visible = true;
      desenho.onibus.position.copy(posicao);
      desenho.onibus.quaternion.copy(giro);
      desenho.onibus.scale.copy(escala);
      continue;
    }
    if (n >= MAX_CARRINHOS) continue;
    colocar(desenho.lataria, n, 0, 0.6, 0);
    colocar(desenho.teto, n, 0, 1.53, 0.3);
    colocar(desenho.vidros, n, 0, 1.22, 0.3);
    RODAS.forEach(([x, z], k) => colocar(desenho.rodas, n * 4 + k, x, 0.34, z));
    cor.setHex(v.cor);
    desenho.lataria.setColorAt(n, cor);
    desenho.teto.setColorAt(n, cor);
    n += 1;
  }
  for (const m of [desenho.lataria, desenho.teto, desenho.vidros]) {
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
  }
  desenho.rodas.count = n * 4;
  desenho.rodas.instanceMatrix.needsUpdate = true;
  desenho.lataria.instanceColor.needsUpdate = true;
  desenho.teto.instanceColor.needsUpdate = true;
}
