// cena/ilha-parte2.js — peças 3D fixas e progressivas da Parte 2 na Ilha Misteriosa.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ILHA_MISTERIOSA } from '../ilha-misteriosa.js';
import { TUBO, pedrasDoRecife } from '../ilha-parte2.js';
import { bocaDoTubo, colunaDeBolhas, pedraDoRecife } from './pecas-parte2.js';
import { alturaDoTerreno, ilhasExtras } from '../mundo.js';

const DISTANCIA_VISIVEL = 1050;

function chaveDoMaterial(mat, renderOrder, castShadow, receiveShadow) {
  const cor = mat.color ? mat.color.getHex() : 0xffffff;
  const rough = typeof mat.roughness === 'number' ? Math.round(mat.roughness * 100) : -1;
  const metal = typeof mat.metalness === 'number' ? Math.round(mat.metalness * 100) : -1;
  return [
    mat.isMeshBasicMaterial ? 'B' : 'S',
    cor,
    mat.transparent ? 1 : 0,
    Math.round((mat.opacity ?? 1) * 100),
    mat.depthWrite === false ? 0 : 1,
    mat.side ?? THREE.FrontSide,
    mat.flatShading ? 1 : 0,
    rough,
    metal,
    mat.vertexColors ? 1 : 0,
    renderOrder,
    castShadow ? 1 : 0,
    receiveShadow ? 1 : 0,
  ].join('|');
}

function inverterWinding(geo) {
  for (const nome of ['position', 'normal', 'color']) {
    const attr = geo.attributes[nome];
    if (!attr) continue;
    const arr = attr.array;
    const stride = attr.itemSize;
    for (let i = 0; i + 2 < attr.count; i += 3) {
      for (let k = 0; k < stride; k += 1) {
        const a = (i + 1) * stride + k;
        const b = (i + 2) * stride + k;
        const tmp = arr[a];
        arr[a] = arr[b];
        arr[b] = tmp;
      }
    }
    attr.needsUpdate = true;
  }
}

/** Mescla malhas agrupando por propriedades do material + ordem de desenho (reduz chamadas). */
function juntarPorMaterial(raiz, { qualidade = 'normal', sombraNoBonito = true } = {}) {
  raiz.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(raiz.matrixWorld).invert();
  const grupos = new Map();
  const bon = qualidade === 'bonito';

  raiz.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const mat = mats[0];
    if (!mat) return;
    const transparent = Boolean(mat.transparent);
    const renderOrder = o.renderOrder || 0;
    const castShadow = Boolean(sombraNoBonito && bon && !transparent && renderOrder === 0 && o.castShadow !== false);
    const receiveShadow = Boolean(!transparent && renderOrder === 0 && o.receiveShadow !== false);

    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    const usaCores = Boolean(mat.vertexColors && g.attributes.color);
    for (const nome of Object.keys(g.attributes)) {
      if (nome !== 'position' && nome !== 'normal' && !(usaCores && nome === 'color')) {
        g.deleteAttribute(nome);
      }
    }
    const local = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    g.applyMatrix4(local);
    if (local.determinant() < 0) inverterWinding(g);
    if (!g.attributes.normal) g.computeVertexNormals();

    const chave = chaveDoMaterial(mat, renderOrder, castShadow, receiveShadow);
    if (!grupos.has(chave)) {
      grupos.set(chave, {
        material: mat,
        renderOrder,
        castShadow,
        receiveShadow,
        opaco: !transparent && renderOrder === 0,
        podeSombraNoBonito: Boolean(sombraNoBonito && !transparent && renderOrder === 0 && o.castShadow !== false),
        geometrias: [],
      });
    }
    grupos.get(chave).geometrias.push(g);
  });

  const saida = new THREE.Group();
  for (const item of grupos.values()) {
    const mesclada = item.geometrias.length === 1
      ? item.geometrias[0]
      : mergeGeometries(item.geometrias, false);
    if (item.geometrias.length > 1) {
      for (const g of item.geometrias) g.dispose();
    }
    if (!mesclada) continue;
    mesclada.computeBoundingSphere();
    const mesh = new THREE.Mesh(mesclada, item.material);
    mesh.renderOrder = item.renderOrder;
    mesh.castShadow = item.castShadow;
    mesh.receiveShadow = item.receiveShadow;
    mesh.userData.podeSombraNoBonito = item.podeSombraNoBonito;
    saida.add(mesh);
  }
  return saida;
}

function limparGrupo(grupo) {
  if (!grupo) return;
  grupo.traverse((o) => {
    if (o.isMesh && o.geometry) o.geometry.dispose();
  });
}

function parte2AtivaNoMundo() {
  return ilhasExtras().some(i => i.id === 'misteriosa' && Array.isArray(i.marcas));
}

/** Cria e gerencia as peças 3D fixas e do recife da Parte 2 na Ilha Misteriosa. */
export function criarIlhaParte2Cena(cena, { qualidade = 'normal' } = {}) {
  let modoQualidade = qualidade;
  const raiz = new THREE.Group();
  raiz.name = 'ilha-parte2-cena';
  raiz.visible = false;
  cena.add(raiz);

  let grupoTubo = null;
  let grupoRecife = null;
  let assinaturaRecife = null;

  function garantirTubo() {
    if (grupoTubo) return;
    const cru = new THREE.Group();
    const tubo = bocaDoTubo({ largura: TUBO.largura, comprimento: TUBO.comprimento });
    tubo.position.set(TUBO.x, TUBO.y, TUBO.z);
    tubo.rotation.y = TUBO.giro;
    cru.add(tubo);
    grupoTubo = juntarPorMaterial(cru, { qualidade: modoQualidade, sombraNoBonito: true });
    grupoTubo.name = 'tubo-ilha-parte2';
    raiz.add(grupoTubo);
  }

  function reconstruirRecife(marcas, recifeLista) {
    const pedrasComMuda = new Set(Array.isArray(recifeLista) ? recifeLista : []);
    const mostrarBolhas = !Array.isArray(marcas) || !marcas.includes('recife');
    const assinatura = `${mostrarBolhas ? '1' : '0'}|${[...pedrasComMuda].sort((a, b) => a - b).join(',')}`;
    if (assinatura === assinaturaRecife && grupoRecife) return;
    assinaturaRecife = assinatura;

    if (grupoRecife) {
      raiz.remove(grupoRecife);
      limparGrupo(grupoRecife);
      grupoRecife = null;
    }

    const cru = new THREE.Group();
    const pedras = pedrasDoRecife();
    for (let i = 0; i < pedras.length; i += 1) {
      const p = pedras[i];
      const y0 = alturaDoTerreno(p.x, p.z);
      const comMuda = pedrasComMuda.has(i);
      const pedra = pedraDoRecife({ comMuda, i });
      pedra.position.set(p.x, y0, p.z);
      pedra.scale.setScalar(1.5);
      pedra.rotation.y = i * 1.3;
      cru.add(pedra);

      if (mostrarBolhas && !comMuda && y0 < -0.3) {
        const bolhas = colunaDeBolhas(Math.max(0.5, -y0), i);
        bolhas.position.set(p.x, y0, p.z);
        cru.add(bolhas);
      }
    }

    grupoRecife = juntarPorMaterial(cru, { qualidade: modoQualidade, sombraNoBonito: true });
    grupoRecife.name = 'recife-ilha-parte2';
    raiz.add(grupoRecife);
  }

  function atualizar(t, estado, posCamera) {
    if (!parte2AtivaNoMundo()) {
      raiz.visible = false;
      return;
    }
    const dist = posCamera
      ? Math.hypot(posCamera.x - ILHA_MISTERIOSA.x, posCamera.z - ILHA_MISTERIOSA.z)
      : 0;
    if (dist > DISTANCIA_VISIVEL) {
      raiz.visible = false;
      return;
    }

    garantirTubo();
    const p2 = estado?.ilhaNova?.parte2;
    reconstruirRecife(p2?.marcas ?? [], p2?.recife ?? []);
    raiz.visible = true;
    void t;
  }

  function aplicarQualidade(q) {
    modoQualidade = q;
    const bon = q === 'bonito';
    raiz.traverse((o) => {
      if (o.isMesh && o.userData.podeSombraNoBonito) {
        o.castShadow = bon;
      }
    });
  }

  function descartar() {
    limparGrupo(raiz);
    cena.remove(raiz);
  }

  return { raiz, atualizar, aplicarQualidade, descartar };
}
