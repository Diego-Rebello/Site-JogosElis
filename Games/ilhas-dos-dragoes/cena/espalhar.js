import * as THREE from 'three';
import { ilhasDaFolha } from '../mundo.js';
import { espalharMundo } from '../espalhamento.js';
import * as P from './pecas.js';

const FABRICAS = {
  arvore: () => P.arvoreRedonda(P.COR.copa1),
  arvore2: () => P.arvoreRedonda(P.COR.copa2),
  arbusto: () => P.arbustoComFlores(P.COR.flor1),
  arbusto2: () => P.arbustoComFlores(P.COR.flor2),
  rocha: () => P.rocha(),
  arvoreF: () => P.arvoreRedonda(P.COR.copaFloresta),
  arvoreF2: () => P.arvoreRedonda(P.COR.copaFloresta2),
  pinheiro: () => P.pinheiro(),
  cogumelo1: () => P.cogumeloGigante(P.COR.cogumeloChapeu1, 6),
  cogumelo2: () => P.cogumeloGigante(P.COR.cogumeloChapeu2, 7.5),
  cogumelo3: () => P.cogumeloGigante(P.COR.cogumeloChapeu3, 5),
  arbusto3: () => P.arbustoComFlores(P.COR.flor4),
  seca: () => P.arvoreSeca(),
  basalto: () => P.rocha(P.COR.basalto),
  arvoreV: () => P.arvoreRedonda(P.COR.copa3),
  pinheiroN: () => P.pinheiro(true),
  espinhos: () => P.espinhosDeGelo(),
  rochaF: () => P.rocha(0x8b98a8),
  palmeira: () => P.palmeira(),
  arbustoR: () => P.arbustoComFlores(P.COR.flor3),
  cristalR: () => P.cristais(P.COR.cristalRosa),
  cristalL: () => P.cristais(P.COR.cristalLilas),
  rochaC: () => P.rocha(0xc0704a),
  rochaP: () => P.rocha(0xd9c6a2),
  secaC: () => P.arvoreSeca(),
  arvoreC: () => P.arvoreRedonda(P.COR.copa3),
  'coral0-0': () => P.coral(P.COR.coral1, 0),
  'coral0-1': () => P.coral(P.COR.coral1, 1),
  'coral0-2': () => P.coral(P.COR.coral1, 2),
  'coral1-0': () => P.coral(P.COR.coral2, 0),
  'coral1-1': () => P.coral(P.COR.coral2, 1),
  'coral1-2': () => P.coral(P.COR.coral2, 2),
  'coral2-0': () => P.coral(P.COR.coral3, 0),
  'coral2-1': () => P.coral(P.COR.coral3, 1),
  'coral2-2': () => P.coral(P.COR.coral3, 2),
  denteLeao: () => P.denteDeLeao(),
  samambaia: () => P.samambaia(),
  liquen: () => P.liquen(),
  musgo: () => P.musgo(),
  araucaria: () => P.araucaria(),
  edelvais: () => P.edelvais(),
  mandacaru: () => P.mandacaru(),
  alga: () => P.alga(),
};

const FOLHAS = new Set([
  P.COR.copa1, P.COR.copa2, P.COR.copa3, P.COR.copaFloresta, P.COR.copaFloresta2, P.COR.pinho, P.COR.palmeira,
]);

/**
 * Copas com luz de bola (não de faceta), mais escuras embaixo e balançando com o vento, sem nenhum
 * triângulo a mais. O material é uma cópia: o original é dividido com as peças dos lugares.
 */
function melhorarCopas(instancias, uTempo) {
  const materiais = new Map();
  const [v, n, meio] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (const inst of instancias) {
    const original = inst.material;
    if (!FOLHAS.has(original.color.getHex())) continue;

    const g = inst.geometry;
    g.computeBoundingBox();
    g.boundingBox.getCenter(meio);
    meio.y = THREE.MathUtils.lerp(g.boundingBox.min.y, g.boundingBox.max.y, 0.3);
    const [pos, nrm] = [g.attributes.position, g.attributes.normal];
    for (let i = 0; i < pos.count; i += 1) {
      v.fromBufferAttribute(pos, i).sub(meio).normalize();
      n.fromBufferAttribute(nrm, i).multiplyScalar(0.45).addScaledVector(v, 0.75).normalize();
      nrm.setXYZ(i, n.x, n.y, n.z);
    }

    if (!materiais.has(original)) {
      const m = original.clone();
      m.flatShading = false;
      m.onBeforeCompile = (shader) => {
        shader.uniforms.uTempo = uTempo;
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float uTempo;\nvarying float vCima;')
          .replace('#include <begin_vertex>', `#include <begin_vertex>
          vCima = normal.y * 0.5 + 0.5;
          vec3 pe = instanceMatrix[3].xyz;
          float forca = 0.035 * max(0.0, position.y - 1.0);
          transformed.x += forca * (sin(uTempo * 1.5 + pe.x * 0.11 + pe.z * 0.07) + 0.4 * sin(uTempo * 3.7 + pe.z + position.x));
          transformed.z += forca * 0.6 * sin(uTempo * 1.2 + pe.z * 0.13);`);
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying float vCima;')
          .replace('#include <color_fragment>', `#include <color_fragment>
          diffuseColor.rgb *= mix(vec3(0.62, 0.72, 0.78), vec3(1.2, 1.16, 0.94), smoothstep(0.05, 0.95, vCima));`);
      };
      materiais.set(original, m);
    }
    inst.material = materiais.get(original);
  }
}

const eixoY = new THREE.Vector3(0, 1, 0);
function matrizDe(item) {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(item.x, item.y, item.z),
    new THREE.Quaternion().setFromAxisAngle(eixoY, item.giro),
    new THREE.Vector3(item.escala, item.escala, item.escala),
  );
}

const TIPOS_PEQUENOS = new Set(['denteLeao', 'samambaia', 'liquen', 'musgo', 'edelvais', 'alga']);

/** Na folha 2 aparecem várias ilhas ao mesmo tempo: 80% das plantas rasteiras bastam, e o desenho cabe no teto. */
const RASTEIRAS_NO_ALEM = 0.8;

/**
 * Instancia árvores, pedras, plantas e corais das ilhas da folha.
 * Ilhas a mais de 1000 m da câmera são escondidas (exceto quando mostrarTudo = true).
 * Plantas rasteiras pequenas (< 1,5 m) somem além de 450 m para economizar chamadas de desenho.
 */
export function criarEspalhamento(cena, { qualidade = 'normal', mudas = [], folha = 1 } = {}) {
  const { porIlha, corais, algas } = espalharMundo(mudas, folha);
  const gruposPorIlha = [];
  const instancias = [];

  for (const ilha of ilhasDaFolha(folha)) {
    const grupo = new THREE.Group();
    grupo.name = `espalhamento-${ilha.id}`;
    cena.add(grupo);

    const pequenas = new THREE.Group();
    pequenas.name = `espalhamento-pequenas-${ilha.id}`;
    grupo.add(pequenas);

    const itens = [...(porIlha[ilha.id] || [])];
    if (ilha.id === 'lagoa') itens.push(...corais, ...algas);

    const porTipo = new Map();
    for (const item of itens) {
      if (!porTipo.has(item.tipo)) porTipo.set(item.tipo, []);
      porTipo.get(item.tipo).push(matrizDe(item));
    }

    const instanciasIlha = [];
    for (const [tipo, matrizes] of porTipo.entries()) {
      const fabrica = FABRICAS[tipo];
      if (!fabrica) continue;
      const instGrupo = P.instanciar(fabrica(), matrizes);
      for (const child of instGrupo.children) {
        if (child.isInstancedMesh) {
          child.userData.pequena = TIPOS_PEQUENOS.has(tipo);
          instancias.push(child);
          instanciasIlha.push(child);
        }
      }
      if (TIPOS_PEQUENOS.has(tipo)) {
        pequenas.add(instGrupo);
      } else {
        grupo.add(instGrupo);
      }
    }

    gruposPorIlha.push({ ilha, grupo, pequenas, instanciasIlha });
  }

  const uTempo = { value: 0 };
  let comVento = true;
  let fatorQualidade = 1;
  melhorarCopas(instancias, uTempo);

  /** O vento nas copas. No Leve elas ficam paradas; com movimento reduzido, quem chama não chama. */
  function balancar(t) {
    if (comVento) uTempo.value = t;
  }

  function aplicarQualidade(modo) {
    comVento = modo !== 'leve';
    fatorQualidade = modo === 'leve' ? 0.5 : 1;
    for (const inst of instancias) {
      const total = inst.userData.totalInstancias ?? inst.count;
      inst.count = Math.max(1, Math.ceil(total * fatorQualidade));
    }
  }

  function atualizar(posCam, { mostrarTudo = false, fimNevoa = null } = {}) {
    for (const { ilha, grupo, pequenas, instanciasIlha } of gruposPorIlha) {
      if (mostrarTudo) {
        grupo.visible = true;
        pequenas.visible = true;
        continue;
      }
      if (Number.isFinite(fimNevoa)) {
        const distBorda = Math.hypot(ilha.x - posCam.x, ilha.z - posCam.z) - (ilha.raio ?? 0);
        const vis = distBorda <= fimNevoa + 60;
        grupo.visible = vis;
        // Na folha 2 (com várias ilhas na névoa aberta), plantas rasteiras (< 1 m) só aparecem
        // até 90 m da ilha (com 15 m elas brotavam na frente dela na chegada). As sombras somem além de 60 m,
        // e as árvores e pedras da ilha vizinha caem pela metade além de 180 m.
        pequenas.visible = vis && distBorda <= 90;
        if (vis && instanciasIlha) {
          const fatorDist = distBorda > 180 ? 0.5 : 1;
          const f = fatorQualidade * fatorDist;
          for (const inst of instanciasIlha) {
            if (inst.userData.sombraOriginal === undefined) inst.userData.sombraOriginal = inst.castShadow;
            inst.castShadow = Boolean(inst.userData.sombraOriginal) && distBorda <= 60;
            const total = inst.userData.totalInstancias ?? inst.count;
            const alvo = Math.max(1, Math.ceil(total * f * (inst.userData.pequena ? RASTEIRAS_NO_ALEM : 1)));
            if (inst.count !== alvo) inst.count = alvo;
          }
        }
        continue;
      }
      const dist = Math.hypot(ilha.x - posCam.x, ilha.z - posCam.z);
      grupo.visible = dist <= 1000;
      pequenas.visible = dist <= 450;
    }
  }

  aplicarQualidade(qualidade);

  return {
    gruposPorIlha,
    instancias,
    atualizar,
    balancar,
    aplicarQualidade,
  };
}
