// ao-longe.js — os amigos e os ossos vistos de longe, todos numa chamada de desenho só.
//
// Ninguém some de longe: a mais de 48 m da câmera (36 m, se for filhote), cada amigo troca a pele completa (4 mil triângulos e uma
// chamada) por uma versão simples dentro deste `BatchedMesh`. De perto, tudo volta a ser o modelo de sempre.
import * as THREE from 'three';
import { criarDino, criarMaterialDeDino, descartarDino, posar } from './dinos.js';

export const DISTANCIA_LONGE = 48;
export const DISTANCIA_LONGE_BEBE = 36; // o filhote tem menos da metade do tamanho

/** Todas as peças do lote precisam dos mesmos atributos e nenhuma pode ter índice. */
function soOBasico(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const nome of Object.keys(g.attributes)) {
    if (!['position', 'normal', 'color'].includes(nome)) g.deleteAttribute(nome);
  }
  return g;
}

/** O amigo parado, em poucos triângulos e sem ossos, no mesmo espaço da `raiz` dele. */
export function geometriaDeLonge({ especie, bebe, cor, escuro }) {
  const d = criarDino(especie, { bebe, cor, escuro, detalhe: 'longe' });
  posar(d, { t: 0 });
  d.raiz.scale.setScalar(1); // a escala vem da `raiz` do amigo de verdade
  d.raiz.updateMatrixWorld(true);
  const pos = d.malha.geometry.attributes.position;
  const v = new THREE.Vector3();
  const assada = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 1) {
    d.malha.applyBoneTransform(i, v.fromBufferAttribute(pos, i));
    v.toArray(assada, i * 3);
  }
  const g = d.malha.geometry.clone();
  g.setAttribute('position', new THREE.BufferAttribute(assada, 3));
  g.computeVertexNormals();
  descartarDino(d);
  const pronta = soOBasico(g);
  g.dispose();
  return pronta;
}

/**
 * `dinos`: os amigos (saída de `criarDino`). `pecas`: malhas soltas `{ malha, dono, geo }`; `dono` é quem o jogo
 * mostra ou esconde a cada quadro (pode ser a própria malha) e `geo` é a versão simples, no mesmo espaço.
 */
export function criarAoLonge({ dinos = [], pecas = [] } = {}) {
  const geos = new Map();
  const itens = [];
  const pegar = (chave, criar) => {
    if (!geos.has(chave)) geos.set(chave, criar());
    return chave;
  };
  for (const d of dinos) {
    itens.push({ malha: d.malha, dono: d.raiz, limite: d.bebe ? DISTANCIA_LONGE_BEBE : DISTANCIA_LONGE, geo: pegar([d.especie, d.bebe, d.cor, d.escuro].join('|'), () => geometriaDeLonge(d)) });
  }
  for (const { malha, dono = malha, geo = malha.geometry } of pecas) {
    itens.push({ malha, dono, limite: DISTANCIA_LONGE, geo: pegar(geo.uuid, () => soOBasico(geo)) });
  }

  const vertices = [...geos.values()].reduce((s, g) => s + g.attributes.position.count, 0);
  const lote = new THREE.BatchedMesh(itens.length, vertices, 0, criarMaterialDeDino());
  lote.name = 'ao-longe';
  lote.frustumCulled = false; // já recorta peça por peça
  lote.sortObjects = false;
  lote.visible = false;
  const idDaGeo = new Map();
  for (const [chave, g] of geos) {
    idDaGeo.set(chave, lote.addGeometry(g));
    g.dispose();
  }
  for (const it of itens) {
    it.id = lote.addInstance(idDaGeo.get(it.geo));
    lote.setVisibleAt(it.id, false);
  }
  const onde = new THREE.Vector3();

  /** Chamar com a câmera do quadro já no lugar e depois de o jogo decidir quem aparece. */
  function atualizar(camera) {
    let algum = false;
    for (const it of itens) {
      it.dono.updateWorldMatrix(true, false);
      const longe = onde.setFromMatrixPosition(it.dono.matrixWorld).distanceTo(camera.position) > it.limite;
      const aparece = longe && it.dono.visible;
      if (it.malha !== it.dono) it.malha.visible = !longe;
      else if (longe) it.malha.visible = false; // o jogo volta a decidir no próximo quadro
      lote.setVisibleAt(it.id, aparece);
      if (!aparece) continue;
      algum = true;
      it.malha.updateWorldMatrix(true, false);
      lote.setMatrixAt(it.id, it.malha.matrixWorld);
    }
    lote.visible = algum;
  }

  return { malha: lote, atualizar, triangulos: vertices / 3, quantos: itens.length };
}
