import * as THREE from 'three';
import { ILHAS } from '../mundo.js';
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

const eixoY = new THREE.Vector3(0, 1, 0);
function matrizDe(item) {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(item.x, item.y, item.z),
    new THREE.Quaternion().setFromAxisAngle(eixoY, item.giro),
    new THREE.Vector3(item.escala, item.escala, item.escala),
  );
}

const TIPOS_PEQUENOS = new Set(['denteLeao', 'samambaia', 'liquen', 'musgo', 'edelvais', 'alga']);

/**
 * Instancia árvores, pedras, plantas e corais por ilha.
 * Ilhas a mais de 1000 m da câmera são escondidas (exceto quando mostrarTudo = true).
 * Plantas rasteiras pequenas (< 1,5 m) somem além de 450 m para economizar chamadas de desenho.
 */
export function criarEspalhamento(cena, { qualidade = 'normal' } = {}) {
  const { porIlha, corais, algas } = espalharMundo();
  const gruposPorIlha = [];
  const instancias = [];

  for (const ilha of ILHAS) {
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

    for (const [tipo, matrizes] of porTipo.entries()) {
      const fabrica = FABRICAS[tipo];
      if (!fabrica) continue;
      const instGrupo = P.instanciar(fabrica(), matrizes);
      for (const child of instGrupo.children) {
        if (child.isInstancedMesh) {
          instancias.push(child);
        }
      }
      if (TIPOS_PEQUENOS.has(tipo)) {
        pequenas.add(instGrupo);
      } else {
        grupo.add(instGrupo);
      }
    }

    gruposPorIlha.push({ ilha, grupo, pequenas });
  }

  function aplicarQualidade(modo) {
    const fator = modo === 'leve' ? 0.5 : 1;
    for (const inst of instancias) {
      const total = inst.userData.totalInstancias ?? inst.count;
      inst.count = Math.max(1, Math.ceil(total * fator));
    }
  }

  function atualizar(posCam, { mostrarTudo = false } = {}) {
    for (const { ilha, grupo, pequenas } of gruposPorIlha) {
      if (mostrarTudo) {
        grupo.visible = true;
        pequenas.visible = true;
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
    aplicarQualidade,
  };
}
