// dragao-pele.js — o dragão com uma pele contínua (SkinnedMesh), escamas, crista, olho em calota e asas curvas.
// Uso: const d = montarDragao({ especie, idade, cores });

import * as THREE from 'three';
import {
  aplicarPose,
  criarDragao,
  juntarDragao,
} from './dragao.js';
import { juntarComCores } from './pecas.js';

const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const LADOS = 16;
const PASSOS = 4; // anéis entre um ponto de controle e o próximo

/**
 * Quanto da luz própria e do contorno vale agora: 1 de dia, LUZ_DA_NOITE à noite. Um objeto só para todos
 * os dragões; quem muda é `definirLuzDoDia`. Sem isso o dragão ficava claro no escuro e o poder da Lua
 * (que acende o corpo à noite) quase não fazia diferença.
 */
const uLuzDoDia = { value: 1 };
const LUZ_DA_NOITE = 0.2;

let diaAtual = 1;

/** `dia` de 0 (noite) a 1 (dia), por exemplo `1 - fatorNoite` do céu. Devolve o valor de antes. */
export function definirLuzDoDia(dia = 1) {
  const antes = diaAtual;
  diaAtual = clamp(dia, 0, 1);
  uLuzDoDia.value = mix(LUZ_DA_NOITE, 1, diaAtual);
  return antes;
}

/** Brilho de contorno e um pouco de luz própria: o lado da sombra (o que a câmera mais vê) não fica preto. */
function luzDeContorno(shader) {
  shader.uniforms.uLuzDoDia = uLuzDoDia;
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform float uLuzDoDia;')
    .replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
    float contorno = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
    totalEmissiveRadiance += (diffuseColor.rgb * 0.10 + (diffuseColor.rgb * 0.7 + vec3(0.04, 0.06, 0.08)) * contorno * 0.6) * uLuzDoDia;`,
    );
}

function materialDaPele(corpo, barriga, { brilhoBarriga = 0, brilhoCorpo = null } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, metalness: 0 });
  const uCorpo = { value: new THREE.Color(corpo) };
  const uBarriga = { value: new THREE.Color(barriga) };
  const uBrilhoLua = { value: 0 };
  const uBrilhoBarriga = { value: brilhoBarriga };
  const uBrilhoCorpo = {
    value: brilhoCorpo
      ? new THREE.Color(brilhoCorpo.cor).multiplyScalar(brilhoCorpo.intensidade)
      : new THREE.Color(0, 0, 0),
  };
  m.userData.cores = { uCorpo, uBarriga };
  m.userData.uBrilhoLua = uBrilhoLua;
  m.userData.uBrilhoBarriga = uBrilhoBarriga;
  m.userData.uBrilhoCorpo = uBrilhoCorpo;
  m.customProgramCacheKey = () => 'dragao-pele';
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uCorpo = uCorpo;
    shader.uniforms.uBarriga = uBarriga;
    shader.uniforms.uBrilhoLua = uBrilhoLua;
    shader.uniforms.uBrilhoBarriga = uBrilhoBarriga;
    shader.uniforms.uBrilhoCorpo = uBrilhoCorpo;
    shader.uniforms.uLuzDoDia = uLuzDoDia;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aPele;\nvarying vec4 vPele;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPele = aPele;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec3 uCorpo;
        uniform vec3 uBarriga;
        uniform float uBrilhoLua;
        uniform float uBrilhoBarriga;
        uniform vec3 uBrilhoCorpo;
        uniform float uLuzDoDia;
        varying vec4 vPele;
        // Escamas em telha: cada uma cobre o começo da de trás. Devolve 0 (miolo) a 1 (beirada).
        float escama(vec2 p) {
          float fila = floor(p.y);
          vec2 f = vec2(fract(p.x + 0.5 * mod(fila, 2.0)) - 0.5, fract(p.y));
          float d = length(f * vec2(1.0, 0.92)) / 0.62;
          return d < 1.0 ? d * d * d : 0.15;
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        // vPele: x = ao longo do corpo em escamas, y = volta (0 a 1), z = cosseno (1 costas, -1 barriga), w = metros
        vec2 grade = vec2(vPele.y * 22.0, vPele.x);
        float perto = 1.0 - smoothstep(0.22, 0.6, fwidth(grade.y));
        float naBarriga = smoothstep(-0.38, -0.5, vPele.z);
        vec3 costas = uCorpo * mix(1.06, 0.66, smoothstep(0.35, 1.0, vPele.z));
        costas *= 1.0 - perto * 0.34 * (escama(grade) - 0.3);
        float placa = abs(fract(vPele.w / 0.13 + (1.0 + vPele.z) * 0.9) - 0.5) * 2.0;
        vec3 peito = uBarriga * (1.0 - 0.28 * smoothstep(0.72, 1.0, placa));
        diffuseColor.rgb = mix(costas, peito, naBarriga);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float contorno = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
        float naBarrigaEm = smoothstep(-0.38, -0.5, vPele.z);
        // a luz própria e o contorno seguem o dia (uLuzDoDia); a Lua, a barriga acesa e as pintas, não
        totalEmissiveRadiance += (diffuseColor.rgb * 0.10
          + (diffuseColor.rgb * 0.7 + vec3(0.04, 0.06, 0.08)) * contorno * 0.6) * uLuzDoDia
          + diffuseColor.rgb * uBrilhoLua
          + uBarriga * (uBrilhoBarriga * naBarrigaEm)
          + uBrilhoCorpo * (1.0 - naBarrigaEm);`);
  };
  return m;
}

/** Os anéis de controle, da ponta da cauda até a cabeça: centro, raios e ossos com seus pesos. */
function controles(dragao) {
  const { corpoG, elosDoPescoco, elosDaCauda, cabeca } = dragao.partes;
  const { P } = dragao.parametros;
  const [W, H, L] = [P.corpoLarg, P.corpoAlt, P.corpoComp];
  const inv = corpoG.matrixWorld.clone().invert();
  const onde = (no, x = 0, y = 0, z = 0) => no.localToWorld(new THREE.Vector3(x, y, z)).applyMatrix4(inv);
  const lista = [];
  const por = (c, rx, ry, ossos) => lista.push({ c, rx, ry, ossos });
  const n = elosDaCauda.length;
  const passo = P.cauda / n;
  por(onde(elosDaCauda[n - 1], 0, 0, -passo * 1.05), 0.025, 0.025, [[elosDaCauda[n - 1], 1]]);
  for (let i = n - 1; i >= 0; i -= 1) {
    const r = mix(P.caudaRaio * 1.12, 0.055, (i / n) ** 0.85);
    por(onde(elosDaCauda[i]), r, r * 0.96, [[elosDaCauda[i], 0.5], [i ? elosDaCauda[i - 1] : corpoG, 0.5]]);
  }
  for (const [y, z, rx, ry] of [[0, -0.48, 0.84, 0.86], [-0.03, -0.1, 1, 1], [0.05, 0.3, 0.94, 0.96]]) {
    por(new THREE.Vector3(0, y * H, z * L), rx * W, ry * H, [[corpoG, 1]]);
  }
  elosDoPescoco.forEach((elo, i) => {
    const r = mix(0.39, 0.27, i / Math.max(1, elosDoPescoco.length));
    por(onde(elo), r, r * 1.02, [[elo, 0.5], [i ? elosDoPescoco[i - 1] : corpoG, 0.5]]);
  });
  const ultimo = elosDoPescoco[elosDoPescoco.length - 1];
  por(onde(cabeca, 0, -P.cabeca * 0.25, -P.cabeca * 0.12), 0.26, 0.26, [[ultimo, 0.5], [cabeca, 0.5]]);
  return lista;
}

function fazerPele(dragao, material) {
  const pontos = controles(dragao);
  const ossos = [...new Set(pontos.flatMap(p => p.ossos.map(([o]) => o)))];
  const centro = new THREE.CatmullRomCurve3(pontos.map(p => p.c), false, 'catmullrom', 0.5);
  const raios = new THREE.CatmullRomCurve3(pontos.map(p => new THREE.Vector3(p.rx, p.ry, 0)), false, 'catmullrom', 0.5);
  const aneis = (pontos.length - 1) * PASSOS + 1;
  const pos = [];
  const pele = [];
  const idx = [];
  const peso = [];
  const tri = [];
  const c = new THREE.Vector3();
  const t = new THREE.Vector3();
  const r = new THREE.Vector3();
  const antes = new THREE.Vector3();
  let metros = 0;
  let filas = 0;
  for (let a = 0; a < aneis; a += 1) {
    const u = a / (aneis - 1);
    centro.getPoint(u, c);
    centro.getTangent(u, t);
    raios.getPoint(u, r);
    const raio = Math.max(0.02, (r.x + r.y) / 2);
    if (a) {
      const andou = c.distanceTo(antes);
      metros += andou;
      filas += andou / ((raio * Math.PI * 2) / 22);
    }
    antes.copy(c);
    const k = Math.min(pontos.length - 2, Math.floor(u * (pontos.length - 1)));
    const f = u * (pontos.length - 1) - k;
    const soma = new Map();
    for (const [p, w] of [[pontos[k], 1 - f], [pontos[k + 1], f]]) {
      for (const [osso, q] of p.ossos) soma.set(osso, (soma.get(osso) ?? 0) + q * w);
    }
    const quatro = [...soma].sort((x, y) => y[1] - x[1]).slice(0, 4);
    const total = quatro.reduce((s, [, w]) => s + w, 0);
    for (let l = 0; l <= LADOS; l += 1) {
      const ang = Math.PI + (l / LADOS) * Math.PI * 2; // a emenda fica na barriga
      const cos = Math.cos(ang);
      pos.push(c.x + Math.sin(ang) * r.x, c.y + t.z * cos * r.y, c.z - t.y * cos * r.y);
      pele.push(filas, l / LADOS, cos, metros);
      for (let q = 0; q < 4; q += 1) {
        idx.push(quatro[q] ? ossos.indexOf(quatro[q][0]) : 0);
        peso.push(quatro[q] ? quatro[q][1] / total : 0);
      }
      if (a && l) {
        const v = a * (LADOS + 1) + l;
        const w = v - LADOS - 1;
        tri.push(w - 1, v - 1, w, w, v - 1, v);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aPele', new THREE.Float32BufferAttribute(pele, 4));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(peso, 4));
  g.setIndex(tri);
  g.computeVertexNormals();
  const nrm = g.attributes.normal;
  for (let a = 0; a < aneis; a += 1) { // sem risco na emenda
    const i = a * (LADOS + 1);
    const j = i + LADOS;
    t.fromBufferAttribute(nrm, i).add(r.fromBufferAttribute(nrm, j)).normalize();
    nrm.setXYZ(i, t.x, t.y, t.z);
    nrm.setXYZ(j, t.x, t.y, t.z);
  }
  const malha = new THREE.SkinnedMesh(g, material);
  malha.name = 'pele';
  malha.castShadow = true;
  malha.frustumCulled = false;
  // a malha nasce na medida do corpoG: fica com a matriz dele e é presa aos ossos nessa posição
  dragao.partes.escala.add(malha);
  malha.position.copy(dragao.partes.corpoG.position);
  malha.updateMatrixWorld(true);
  malha.bind(new THREE.Skeleton(ossos), malha.matrixWorld);
  return { malha, centro, raios };
}

/** Barbatana fina, curvada para trás, com a base em y = 0. */
const geoBarbatana = (() => {
  const F = [0, -0.1, 0.5];
  const T = [0, 1, -0.75];
  const A = [0, -0.1, -0.5];
  const E = [0.17, -0.1, 0.02];
  const D = [-0.17, -0.1, 0.02];
  const M = [0, 0.62, 0.02];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([F, M, E, E, M, T, E, T, A, M, F, D, M, D, T, T, D, A].flat(), 3));
  g.computeVertexNormals();
  return g;
})();

function barbatana(pai, material, x, y, z, tam, rot = [0, 0, 0]) {
  const m = new THREE.Mesh(geoBarbatana, material);
  m.position.set(x, y, z);
  m.scale.setScalar(tam);
  m.rotation.set(...rot);
  m.castShadow = true;
  pai.add(m);
}

function chifre(pai, material, pontos, r0, r1) {
  const curva = new THREE.CatmullRomCurve3(pontos.map(p => new THREE.Vector3(...p)));
  const [seg, rad] = [14, 8];
  const g = new THREE.TubeGeometry(curva, seg, 1, rad, false);
  const pos = g.attributes.position;
  const c = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= seg; i += 1) {
    curva.getPointAt(i / seg, c);
    const r = mix(r0, r1, (i / seg) ** 0.9) * (i % 3 === 0 && i < seg - 2 ? 1.1 : 1); // anéis do chifre
    for (let j = 0; j <= rad; j += 1) {
      const k = i * (rad + 1) + j;
      v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, material);
  m.castShadow = true;
  pai.add(m);
}

/** Pele da asa entre dois dedos, com barriga de vela e a beirada recortada. */
export function velaDaAsa(de, ate, origem, material, { fundo = 0.07, recorte = 0.16 } = {}) {
  const [NA, NB] = [5, 6];
  const pos = [];
  const tri = [];
  for (let i = 0; i <= NA; i += 1) {
    for (let j = 0; j <= NB; j += 1) {
      const b = j / NB;
      const arco = Math.sin(b * Math.PI);
      const a = (i / NA) * (1 - recorte * arco);
      const px = mix(de[0], ate[0], b) - origem[0];
      const pz = mix(de[1], ate[1], b) - origem[1];
      const larg = Math.hypot(de[0] - ate[0], de[1] - ate[1]);
      pos.push(origem[0] + px * a, -0.012 - fundo * larg * arco * Math.sin(Math.min(1, a) * 2.2), origem[1] + pz * a);
      if (i && j) {
        const v = i * (NB + 1) + j;
        tri.push(v - NB - 2, v - 1, v - NB - 1, v - NB - 1, v - 1, v);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(tri);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, material);
  m.castShadow = true;
  return m;
}

/** Calota de esfera virada para +z: círculo limpo, sem a borda serrilhada de uma bola dentro da outra. */
const calota = (raio, abre, segW = 24, segH = 6) =>
  new THREE.SphereGeometry(raio, segW, segH, 0, Math.PI * 2, 0, abre).rotateX(Math.PI / 2);

function trocarOlho(olho, lado, Ro, M) {
  olho.children.slice().forEach(o => olho.remove(o));
  const por = (geo, material, rx = 0, ry = 0) => {
    const m = new THREE.Mesh(geo, material);
    m.scale.set(Ro, Ro * 1.08, Ro * 0.9);
    m.rotation.set(rx, ry, 0);
    m.castShadow = false;
    olho.add(m);
  };
  por(new THREE.SphereGeometry(1, 18, 12), M.olhoBranco);
  por(calota(1.012, 0.86, 24, 6), M.iris, 0, -lado * 0.12);
  por(calota(1.024, 0.52, 24, 6), M.pupila, 0, -lado * 0.12);
  por(calota(1.036, 0.2, 12, 4), M.brilho, -0.34, -lado * 0.12 - lado * 0.3);
  por(calota(1.036, 0.09, 12, 4), M.brilho, 0.3, lado * 0.16);
}

function trocarAsa(asa, S, M) {
  const tirar = no => [...no.children].filter(o => o.isMesh && o.material === M.asa).forEach(o => no.remove(o));
  tirar(asa.ombro);
  tirar(asa.antebraco);
  const p = asa.punho;
  const pontas = [[S * 0.56, -S * 0.06], [S * 0.42, -S * 0.42], [S * 0.12, -S * 0.6]];
  const velasExterna = [
    [pontas[0], pontas[1], [0, 0], {}],
    [pontas[1], pontas[2], [0, 0], {}],
  ];
  const p3 = [p[0] + pontas[2][0], p[2] + pontas[2][1]];
  const velasInterna = [
    [p3, [0.02, -S * 0.46], [p[0] * 0.55, p[2]], { fundo: 0.05, recorte: 0.12 }],
    [[p[0], p[2]], p3, [p[0] * 0.55, p[2]], { fundo: 0.02, recorte: 0 }],
    [[0.02, -S * 0.46], [0, 0.1], [p[0] * 0.55, p[2]], { fundo: 0.02, recorte: 0 }],
  ];
  for (const [de, ate, origem, opts] of velasExterna) {
    asa.antebraco.add(velaDaAsa(de, ate, origem, M.asa, opts));
  }
  for (const [de, ate, origem, opts] of velasInterna) {
    asa.ombro.add(velaDaAsa(de, ate, origem, M.asa, opts));
  }
  asa.velasExterna = velasExterna;
  asa.velasInterna = velasInterna;
}

/** Chame antes de juntarDragao(). */
export function vestirDragao(dragao) {
  const { corpoG, elosDoPescoco, elosDaCauda, cabeca, olhos, pernas, asas, materiais: M } = dragao.partes;
  const { P, cores: C } = dragao.parametros;
  const [H, L, Rc, hc] = [P.corpoAlt, P.corpoComp, P.cabeca, P.chifre];
  dragao.raiz.updateMatrixWorld(true);
  const { malha: pele, centro, raios } = fazerPele(dragao, materialDaPele(C.corpo, C.barriga, {
    brilhoBarriga: C.brilhoBarriga || 0,
    brilhoCorpo: C.pintasQueBrilham ? { cor: 0x2a3c8f, intensidade: 0.55 } : null,
  }));
  dragao.partes.pele = pele;

  // Garante que nenhuma pinta brilhante do dragão-lua fique enterrada dentro do tubo da pele
  if (C.pintasQueBrilham) {
    const cTmp = new THREE.Vector3();
    const rTmp = new THREE.Vector3();
    const cMelhor = new THREE.Vector3();
    const rMelhor = new THREE.Vector3();
    for (const m of corpoG.children) {
      if (!m.isMesh || m.material !== M.pinta) continue;
      let melhorDz = Infinity;
      for (let k = 0; k <= 80; k += 1) {
        const u = k / 80;
        centro.getPoint(u, cTmp);
        const dz = Math.abs(cTmp.z - m.position.z);
        if (dz < melhorDz) {
          melhorDz = dz;
          cMelhor.copy(cTmp);
          raios.getPoint(u, rMelhor);
        }
      }
      const dx = m.position.x - cMelhor.x;
      const dy = m.position.y - cMelhor.y;
      const norm = Math.hypot(dx / rMelhor.x, dy / rMelhor.y);
      if (norm > 1e-4 && norm < 0.98) {
        const fator = 0.98 / norm;
        m.position.x = cMelhor.x + dx * fator;
        m.position.y = cMelhor.y + dy * fator;
      }
      rTmp.copy(rMelhor);
    }
  }

  // saem as bolas do corpo, do pescoço e da cauda: agora é a pele que aparece
  const bolas = (no, n) => no.children.filter(o => o.isMesh).slice(0, n).forEach(o => no.remove(o));
  bolas(corpoG, 2);
  elosDoPescoco.forEach(e => bolas(e, 2));
  elosDaCauda.forEach(e => bolas(e, 1));

  olhos.forEach((o, i) => trocarOlho(o, i === 0 ? 1 : -1, P.olho, M));
  // coxa mais cheia em cima e afinando, em vez de uma bola no alto de um palito
  for (const p of pernas) {
    const [coxa, canela] = [p.quadril.children.find(o => o.isMesh), p.canela.children.find(o => o.isMesh)];
    coxa.scale.multiply(new THREE.Vector3(1.06, 1.5, 1.22));
    coxa.position.y -= coxa.scale.y * 0.25;
    canela.scale.multiply(new THREE.Vector3(1.22, 1, 1.28));
  }

  const temCone = no => no.children.filter(o => o.isMesh && o.geometry.type === 'ConeGeometry' && o.material === M.detalhe);
  if (temCone(corpoG).length) {
    for (const no of [corpoG, cabeca, ...elosDoPescoco, ...elosDaCauda]) temCone(no).forEach(o => no.remove(o));
    const k = mix(0.75, 1.2, dragao.parametros.idade);
    barbatana(cabeca, M.detalhe, 0, Rc * 0.8, -Rc * 0.28, 0.3 * k, [-0.35, 0, 0]);
    barbatana(cabeca, M.detalhe, 0, Rc * 0.48, -Rc * 0.74, 0.34 * k, [-0.95, 0, 0]);
    elosDoPescoco.forEach(e => barbatana(e, M.detalhe, 0, 0.17, -0.22, 0.25 * k, [-0.95, 0, 0]));
    for (const [y, z, t] of [[0.9, 0.36, 0.3], [0.99, 0.04, 0.34], [0.92, -0.32, 0.32], [0.76, -0.62, 0.28]]) {
      barbatana(corpoG, M.detalhe, 0, H * y, L * z, t * k, [z * 0.5, 0, 0]);
    }
    const n = elosDaCauda.length;
    elosDaCauda.forEach((e, i) => {
      if (i < n - 1) barbatana(e, M.detalhe, 0, mix(P.caudaRaio, 0.05, (i / n) ** 0.85) * 0.85, -P.cauda / n / 2, mix(0.25, 0.1, i / n) * k);
    });
  }

  if (C.chifre === 'curvo') {
    // os chifres antigos apontam para cima e somem por trás da cabeça, que é o que a câmera vê
    cabeca.children.filter(o => o.isGroup && o.children[0]?.geometry?.type === 'TubeGeometry').forEach(o => cabeca.remove(o));
    for (const lado of [1, -1]) {
      const x = lado * Rc * 0.42;
      chifre(cabeca, M.detalhe, [
        // abertos em V para cima: virados para trás, na câmera do voo as pontas pareciam dois olhos
        [x, Rc * 0.6, -Rc * 0.05], [x * 1.6, Rc * 0.92 + hc * 0.3, -Rc * 0.35], [x * 2.35, Rc * 0.95 + hc * 0.75, -Rc * 0.5 - hc * 0.2],
        [x * 2.3, Rc * 1.0 + hc * 1.25, -Rc * 0.4 - hc * 0.2],
      ], 0.07 + hc * 0.09, 0.016);
      // franja da bochecha
      for (const [y, z, t, abre] of [[0.02, -0.42, 0.2, 1.25], [-0.26, -0.3, 0.16, 1.5]]) {
        barbatana(cabeca, M.asa, lado * Rc * 0.84, Rc * y, Rc * z, t * mix(0.9, 1.5, dragao.parametros.idade), [-0.7, 0, -lado * abre]);
      }
    }
  }
  if (C.asaForma === 'morcego') for (const a of asas) trocarAsa(a, P.asa, M);
  // a luz que atravessa a pele da asa
  M.asa.emissive.set(C.asa);
  M.asa.emissiveIntensity = 0.16;
  return dragao;
}

/** A mesma luz de contorno na cabeça, pernas e asas. Chame depois de juntarDragao(). */
export function acabarDragao(dragao) {
  const m = dragao.partes.meshesJuntadas?.[0]?.material;
  if (!m) return dragao;
  const antes = m.onBeforeCompile;
  m.onBeforeCompile = (shader, r) => {
    antes?.(shader, r);
    luzDeContorno(shader);
  };
  m.customProgramCacheKey = () => 'dragao-junto-contorno';
  return dragao;
}

/** Cria, veste, junta e finaliza um dragão em uma única chamada. */
export function montarDragao(opcoes = {}) {
  return acabarDragao(juntarDragao(vestirDragao(criarDragao(opcoes))));
}

/** Descarta geometrias, materiais próprios e esqueleto de um dragão montado. */
export function descartarDragao(dragao) {
  if (!dragao?.partes) return;
  const { pele, meshesJuntadas } = dragao.partes;
  const materiais = new Set();
  if (pele) {
    pele.geometry?.dispose();
    if (pele.material) materiais.add(pele.material);
    pele.skeleton?.dispose();
  }
  for (const m of meshesJuntadas ?? []) {
    m.geometry?.dispose();
    if (m.material) materiais.add(m.material);
  }
  if (dragao.raiz) {
    dragao.raiz.traverse((o) => {
      if (!o.isMesh) return;
      if (o.name === 'enfeite-dragao' || o.parent?.name === 'enfeite-dragao' || o.material?.userData?.separado) {
        o.geometry?.dispose();
        if (o.material) materiais.add(o.material);
      }
    });
  }
  for (const mat of materiais) mat.dispose();
}

/**
 * Converte um dragão já na pose desejada (incluindo sua SkinnedMesh de pele) numa estátua
 * colorida por vértices para os poleiros distantes do Santuário, sem perder cores nem brilho.
 */
export function estatuaDoDragao(dragao) {
  const pele = dragao?.partes?.pele;
  if (!pele) return juntarComCores(dragao.raiz);

  dragao.raiz.updateMatrixWorld(true);
  pele.skeleton.update();

  // Fica com índice: as normais saem lisas, como na pele animada (sem índice elas viravam facetas).
  const geo = pele.geometry.clone();
  const posIdx = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < posIdx.count; i += 1) {
    v.fromBufferAttribute(posIdx, i);
    pele.applyBoneTransform(i, v);
    posIdx.setXYZ(i, v.x, v.y, v.z);
  }

  const pos = geo.attributes.position;
  const peleAttr = geo.attributes.aPele;
  const count = pos.count;
  const { uCorpo, uBarriga } = pele.material.userData.cores;
  const brilhoBarriga = pele.material.userData.uBrilhoBarriga?.value ?? 0;
  const brilhoCorpo = pele.material.userData.uBrilhoCorpo?.value ?? new THREE.Color(0, 0, 0);

  const cores = new Float32Array(count * 3);
  const em = new Float32Array(count * 3);
  const cor = new THREE.Color();
  const costas = new THREE.Color();
  const peito = new THREE.Color();
  const cCorpo = uCorpo.value;
  const cBarriga = uBarriga.value;

  for (let i = 0; i < count; i += 1) {
    const z = peleAttr.getZ(i);
    const naBarriga = smoothstep(-0.38, -0.5, z);
    const sombraCostas = mix(1.06, 0.66, smoothstep(0.35, 1.0, z));
    costas.copy(cCorpo).multiplyScalar(sombraCostas);
    peito.copy(cBarriga);
    cor.copy(costas).lerp(peito, naBarriga);
    cores[i * 3] = cor.r;
    cores[i * 3 + 1] = cor.g;
    cores[i * 3 + 2] = cor.b;

    const emCorpo = 1 - naBarriga;
    em[i * 3] = cor.r * 0.10 + cBarriga.r * (brilhoBarriga * naBarriga) + brilhoCorpo.r * emCorpo;
    em[i * 3 + 1] = cor.g * 0.10 + cBarriga.g * (brilhoBarriga * naBarriga) + brilhoCorpo.g * emCorpo;
    em[i * 3 + 2] = cor.b * 0.10 + cBarriga.b * (brilhoBarriga * naBarriga) + brilhoCorpo.b * emCorpo;
  }

  for (const attr of Object.keys(geo.attributes)) {
    if (attr !== 'position') geo.deleteAttribute(attr);
  }
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal;
  const n1 = new THREE.Vector3();
  const n2 = new THREE.Vector3();
  for (let i = 0; i < count; i += LADOS + 1) { // sem risco na emenda da barriga
    n1.fromBufferAttribute(nrm, i).add(n2.fromBufferAttribute(nrm, i + LADOS)).normalize();
    nrm.setXYZ(i, n1.x, n1.y, n1.z);
    nrm.setXYZ(i + LADOS, n1.x, n1.y, n1.z);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  geo.setAttribute('aEmissive', new THREE.BufferAttribute(em, 3));

  const matTemp = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, emissiveIntensity: 0 });
  const meshTemp = new THREE.Mesh(geo, matTemp);
  meshTemp.position.copy(pele.position);
  meshTemp.castShadow = true;

  const escala = dragao.partes.escala;
  escala.remove(pele);
  escala.add(meshTemp);
  let saida;
  try {
    saida = juntarComCores(dragao.raiz);
  } finally {
    escala.remove(meshTemp);
    escala.add(pele);
    geo.dispose();
    matTemp.dispose();
  }
  return saida;
}

export { aplicarPose };
