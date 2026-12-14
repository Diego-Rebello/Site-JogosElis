// cena/ilha-nova.js — peças da Ilha Misteriosa na cena 3D (fumarolas, cratera, lago, riacho, mar fervendo).

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  CHEGADA, CRATERA, FUMAROLAS, ILHA_MISTERIOSA, LAGO_DA_CRATERA, PRAIA_DO_BERCARIO, RIACHO_DA_ILHA,
} from '../ilha-misteriosa.js';
import { ORDEM_AMIGOS_PROLOGO } from '../ilha-nova.js';
import { alturaDoTerreno, ilhasExtras } from '../mundo.js';
import { aplicarPose } from './dragao.js';
import { estatuaDoDragao, montarDragao } from './dragao-pele.js';
import {
  colunaDeVapor, fumarola, lagoDaCratera, marFervendo,
} from './pecas-ilha.js';
import * as P from './pecas.js';
import { criarRiacho } from './rios.js';

const C = ILHA_MISTERIOSA;
const DISTANCIA_VISIVEL = 1050;
const chao = (x, z) => Math.max(0, alturaDoTerreno(x, z));

function juntarComOrdem(grupo, { sombra = false } = {}) {
  grupo.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(grupo.matrixWorld).invert();
  const grupos = new Map();

  grupo.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const local = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const nome of Object.keys(g.attributes)) {
      if (nome !== 'position' && nome !== 'normal') g.deleteAttribute(nome);
    }
    g.applyMatrix4(local);
    if (!g.attributes.normal) g.computeVertexNormals();

    const ehVapor = Boolean(o.material.transparent && o.material.depthWrite === false);
    const renderOrder = o.renderOrder || (ehVapor ? 5 : 0);
    const castShadow = sombra && !ehVapor && Boolean(o.castShadow);
    const receiveShadow = !ehVapor && Boolean(o.receiveShadow);
    const chave = `${o.material.uuid}|${renderOrder}|${castShadow ? 1 : 0}|${receiveShadow ? 1 : 0}`;
    if (!grupos.has(chave)) {
      grupos.set(chave, {
        material: o.material,
        renderOrder,
        castShadow,
        receiveShadow,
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
    mesclada.computeBoundingSphere();
    const mesh = new THREE.Mesh(mesclada, item.material);
    mesh.renderOrder = item.renderOrder;
    mesh.castShadow = item.castShadow;
    mesh.receiveShadow = item.receiveShadow;
    saida.add(mesh);
  }
  return saida;
}

/**
 * Monta e atualiza as peças da Ilha Misteriosa para a fase carregada e o estado em curso.
 * O relevo, água, obstáculos e espalhamento dependem de `ilhasExtras()` na carga (seção 3.2).
 */
export function criarIlhaNovaCena(cena, { qualidade = 'normal' } = {}) {
  const grupo = new THREE.Group();
  grupo.name = 'ilha-misteriosa';
  cena.add(grupo);

  const ilhaCarregada = ilhasExtras().find(i => i.id === 'misteriosa');
  const faseCarregada = ilhaCarregada?.fase ?? 0;

  let grupoMarFervendo = null;
  let grupoVaporCratera = null;
  let grupoFumarolas = null;
  let grupoAgua = null;

  function garantirMarFervendo() {
    if (grupoMarFervendo) return;
    const bruto = marFervendo(26);
    bruto.position.set(C.x, 0, C.z);
    grupoMarFervendo = juntarComOrdem(bruto, { sombra: false });
    grupoMarFervendo.name = 'mar-fervendo';
    grupoMarFervendo.position.set(C.x, 0, C.z);
    grupo.add(grupoMarFervendo);
  }

  if (faseCarregada >= 1) {
    const brutoFumarolas = new THREE.Group();
    for (const [i, f] of FUMAROLAS.entries()) {
      const y0 = chao(f.x, f.z);
      const p = fumarola(i + 1, (dx, dz) => chao(f.x + dx, f.z + dz) - y0);
      p.position.set(f.x, y0, f.z);
      brutoFumarolas.add(p);
    }
    grupoFumarolas = juntarComOrdem(brutoFumarolas, { sombra: false });
    grupoFumarolas.name = 'fumarolas-ilha';
    grupo.add(grupoFumarolas);

    if (faseCarregada === 1) {
      const brutoVapor = colunaDeVapor({ altura: 55, largura: 16, n: 8, opacidade: 0.5, semente: 11 });
      grupoVaporCratera = juntarComOrdem(brutoVapor, { sombra: false });
      grupoVaporCratera.name = 'vapor-cratera';
      grupoVaporCratera.position.set(CRATERA.x, CRATERA.fundo + 2, CRATERA.z);
      grupo.add(grupoVaporCratera);
    }
  }

  if (faseCarregada >= 2) {
    grupoAgua = new THREE.Group();
    grupoAgua.name = 'agua-ilha-nova';
    const lago = lagoDaCratera(LAGO_DA_CRATERA.raio);
    lago.position.set(LAGO_DA_CRATERA.x, LAGO_DA_CRATERA.nivel, LAGO_DA_CRATERA.z);
    grupoAgua.add(lago);
    const riacho = P.juntarComCores(criarRiacho(RIACHO_DA_ILHA, alturaDoTerreno), { sombra: false });
    riacho.name = 'riacho-ilha-nova';
    grupoAgua.add(riacho);
    grupo.add(grupoAgua);
  }

  let modoQualidade = qualidade;
  const modelosPrologo = new Map();
  const estatuasPrologo = new Map();
  const posTmpPrologo = new THREE.Vector3();

  function garantirPrologoDragoes() {
    if (modelosPrologo.size > 0) return;
    for (const id of ORDEM_AMIGOS_PROLOGO) {
      const d = montarDragao({ especie: id, idade: 1 });
      d.raiz.visible = false;
      cena.add(d.raiz);
      modelosPrologo.set(id, d);

      aplicarPose(d, 'sentado', 2);
      const est = estatuaDoDragao(d);
      est.visible = false;
      for (const m of est.children) m.receiveShadow = false;
      cena.add(est);
      estatuasPrologo.set(id, est);
    }
  }

  function atualizarCenaAmigos(t, tempo, duracao = 24, posCam = null, { ativo = false, amigoFalando = null } = {}) {
    if (!ativo) {
      for (const d of modelosPrologo.values()) d.raiz.visible = false;
      for (const e of estatuasPrologo.values()) e.visible = false;
      return;
    }
    garantirPrologoDragoes();

    const n = ORDEM_AMIGOS_PROLOGO.length;
    const states = [];
    for (let i = 0; i < n; i += 1) {
      const id = ORDEM_AMIGOS_PROLOGO[i];
      // Meia-lua na praia do berçário olhando para CHEGADA / mar a nordeste
      const frac = n > 1 ? i / (n - 1) : 0.5;
      const angArco = 0.72 * Math.PI + (frac - 0.5) * (Math.PI * 0.72);
      const raioArco = 11.5;
      const gx = PRAIA_DO_BERCARIO.x + Math.cos(angArco) * raioArco;
      const gz = PRAIA_DO_BERCARIO.z + Math.sin(angArco) * raioArco;
      const gy = Math.max(0, alturaDoTerreno(gx, gz));

      const origem = { x: PRAIA_DO_BERCARIO.x + 115 + i * 11, y: 38 + i * 2.5, z: PRAIA_DO_BERCARIO.z - 115 - i * 11 };
      const santuario = { x: -18 + (i - 3) * 14, y: 55 + (i % 2) * 5, z: 262 - 60 };

      let px = gx;
      let py = gy;
      let pz = gz;
      let rotY = Math.atan2(CHEGADA.x + 4 - gx, CHEGADA.z - 4 - gz);
      let pose = amigoFalando === id ? 'feliz' : 'parado';
      const tempoEntrada = 4.2 + i * 0.25;
      const inicioVolta = Math.max(tempoEntrada + 4, duracao - 4.0);

      if (tempo < tempoEntrada) {
        const u = Math.min(1, Math.max(0, tempo / tempoEntrada));
        const s = u * u * (3 - 2 * u);
        px = origem.x + (gx - origem.x) * s;
        py = origem.y + (gy - origem.y) * s;
        pz = origem.z + (gz - origem.z) * s;
        rotY = Math.atan2(gx - origem.x, gz - origem.z);
        pose = 'voando';
      } else if (tempo > inicioVolta) {
        const u = Math.min(1, Math.max(0, (tempo - inicioVolta) / Math.max(0.5, duracao - inicioVolta)));
        const s = u * u * (3 - 2 * u);
        px = gx + (santuario.x - gx) * s;
        py = gy + (santuario.y - gy) * s;
        pz = gz + (santuario.z - gz) * s;
        rotY = Math.atan2(santuario.x - gx, santuario.z - gz);
        pose = 'voando';
      }

      const distCam = posCam ? posTmpPrologo.set(px, py, pz).distanceTo(posCam) : i;
      states.push({ id, i, px, py, pz, rotY, pose, distCam });
    }

    // No máximo 2 dragões inteiros perto da câmera (e sempre o que está falando se possível); os demais em estátua.
    const ordenados = [...states].sort((a, b) => {
      if (a.id === amigoFalando) return -1;
      if (b.id === amigoFalando) return 1;
      return a.distCam - b.distCam;
    });
    const inteiros = new Set(ordenados.slice(0, 2).map(s => s.id));

    for (const s of states) {
      const d = modelosPrologo.get(s.id);
      const est = estatuasPrologo.get(s.id);
      const usarInteiro = inteiros.has(s.id) && modoQualidade !== 'leve';
      const sombra = usarInteiro && modoQualidade === 'bonito' && s.distCam <= 40;
      if (usarInteiro) {
        est.visible = false;
        d.raiz.visible = true;
        if (d.raiz.userData.castShadow !== sombra) {
          d.raiz.userData.castShadow = sombra;
          d.raiz.traverse((o) => { if (o.isMesh) o.castShadow = sombra; });
        }
        d.raiz.position.set(s.px, s.py, s.pz);
        d.raiz.rotation.y = s.rotY;
        aplicarPose(d, s.pose, t + s.i * 0.31, { noAr: s.pose === 'voando' });
      } else {
        d.raiz.visible = false;
        est.visible = true;
        for (const m of est.children) m.castShadow = false;
        est.position.set(s.px, s.py, s.pz);
        est.rotation.set(0, s.rotY, 0);
        est.scale.y = 1 + Math.sin(t * 2 + s.i) * 0.012;
      }
    }
  }

  function aplicarQualidade(modo) {
    modoQualidade = modo;
    if (grupoAgua) {
      grupoAgua.traverse((o) => {
        if (o.isMesh && o.material.transparent !== true) {
          o.receiveShadow = modoQualidade !== 'leve';
        }
      });
    }
  }
  aplicarQualidade(qualidade);

  function atualizar(t, estado, posCam, { mostrarTudo = false, movimentoReduzido = false } = {}) {
    const dist = posCam ? Math.hypot(C.x - posCam.x, C.z - posCam.z) : 0;
    const visivel = mostrarTudo || dist <= DISTANCIA_VISIVEL;
    grupo.visible = visivel;
    if (!visivel) return;

    const aberta = Boolean(estado?.ilhaNova?.aberta);
    const mostrarMarFervendo = faseCarregada === 0 && aberta && (estado?.ilhaNova?.fase ?? 0) === 0;
    if (mostrarMarFervendo) {
      garantirMarFervendo();
      grupoMarFervendo.visible = true;
      if (!movimentoReduzido) {
        grupoMarFervendo.position.y = Math.sin(t * 2.2) * 0.08;
      } else {
        grupoMarFervendo.position.y = 0;
      }
    } else if (grupoMarFervendo) {
      grupoMarFervendo.visible = false;
    }

    if (grupoVaporCratera) {
      grupoVaporCratera.position.y = CRATERA.fundo + 2 + (movimentoReduzido ? 0 : Math.sin(t * 0.9) * 0.4);
    }
  }

  return {
    grupo,
    atualizar,
    atualizarCenaAmigos,
    aplicarQualidade,
    get faseCarregada() {
      return faseCarregada;
    },
  };
}
