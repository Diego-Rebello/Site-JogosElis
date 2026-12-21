// dinos.js — os 4 dinos do vale (Etapa 0C).
// Baseado em docs/planos/p21-referencia/dinos.js e na pele contínua de Games/ilhas-dos-dragoes/cena/dragao-pele.js.
//
// Tudo (pele, pernas, olhos, chifres, dentes) entra numa única SkinnedMesh com cor por vértice:
// um dino = 1 chamada de desenho, mais 1 na sombra. O dino nasce olhando para +z, com os pés em y = 0.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const mix = (a, b, t) => a + (b - a) * t;
const lin = hex => new THREE.Color(hex);

export const DINOS = Object.freeze({
  rex: { nome: 'Tiranossauro', poder: 'rugido', corpo: 0x56b04c, escuro: 0x2f7f3f, barriga: 0xf3e6a8, detalhe: 0xff9d3c, olho: 0xffb52e },
  tri: { nome: 'Tricerátops', poder: 'cabecada', corpo: 0x4a92dd, escuro: 0x2c63ad, barriga: 0xd6ecfb, detalhe: 0xff8a4c, olho: 0x6b3f1d },
  braq: { nome: 'Braquiossauro', poder: 'pescoco', corpo: 0x9a78d8, escuro: 0x6f50b5, barriga: 0xeadffb, detalhe: 0xffd257, olho: 0x3b2a63 },
  ptero: { nome: 'Pteranodonte', poder: 'voo', corpo: 0xf0713f, escuro: 0xb9432a, barriga: 0xffe7c2, detalhe: 0xffcf3f, olho: 0x2b2b33 },
});

const ESCALA_BEBE = Object.freeze({ rex: 0.42, tri: 0.42, braq: 0.28, ptero: 0.42 });

/** Fase da passada (rad) por metro andado: vem da altura do quadril × amplitude da perna (0,62 rad). */
export const PASSO_POR_METRO = Object.freeze({
  rex: 1 / (1.35 * 0.62),
  tri: 1 / (1.05 * 0.62),
  braq: 1 / (1.70 * 0.62),
  ptero: 1 / (0.75 * 0.62),
});

export function avancarPasso(passoAtual, especie, distancia, { bebe = false } = {}) {
  const base = PASSO_POR_METRO[especie] ?? PASSO_POR_METRO.rex;
  const fator = bebe ? base / (ESCALA_BEBE[especie] ?? 0.42) : base;
  return passoAtual + distancia * fator;
}

const DETALHES = Object.freeze({
  cheio: {
    nome: 'cheio',
    bolaSeg: [16, 12],
    bolinhaSeg: [10, 8],
    coneSeg: 10,
    calotaSeg: [20, 6],
    palpebraSeg: [16, 8],
    fatorLados: 1,
    fatorPassos: 1,
    fatorPontaSeg: 1,
    fatorPontaRad: 1,
    escudo: [40, 6],
    membrana: [12, 5],
  },
  leve: {
    nome: 'leve',
    bolaSeg: [10, 8],
    bolinhaSeg: [6, 5],
    coneSeg: 6,
    calotaSeg: [12, 3],
    palpebraSeg: [10, 4],
    fatorLados: 0.55,
    fatorPassos: 0.55,
    fatorPontaSeg: 0.6,
    fatorPontaRad: 0.65,
    escudo: [24, 4],
    membrana: [8, 3],
    minLados: 8,
    minPassos: 2,
    minPontaSeg: 4,
    minPontaRad: 5,
  },
  // Só para `ao-longe.js`: a mais de 48 m da câmera um amigo tem uns 60 px.
  longe: {
    nome: 'longe',
    bolaSeg: [6, 4],
    bolinhaSeg: [4, 3],
    coneSeg: 4,
    calotaSeg: [6, 1],
    palpebraSeg: [6, 2],
    fatorLados: 0.35,
    fatorPassos: 0.35,
    fatorPontaSeg: 0.2,
    fatorPontaRad: 0.4,
    escudo: [14, 2],
    membrana: [3, 1],
    minLados: 7,
    minPassos: 1,
    minPontaSeg: 2,
    minPontaRad: 3,
    menorPeca: 0.1, // dente, narina e brilho do olho não aparecem dessa distância
  },
});

const GEOS = {};
function geosDe(cfg) {
  if (!GEOS[cfg.nome]) {
    GEOS[cfg.nome] = {
      bola: new THREE.SphereGeometry(1, cfg.bolaSeg[0], cfg.bolaSeg[1]),
      bolinha: new THREE.SphereGeometry(1, cfg.bolinhaSeg[0], cfg.bolinhaSeg[1]),
      cone: new THREE.ConeGeometry(1, 1, cfg.coneSeg),
      calotas: new Map(),
      palpebra: new THREE.SphereGeometry(1.12, cfg.palpebraSeg[0], cfg.palpebraSeg[1], 0, Math.PI * 2, 0, 1.0),
    };
  }
  return GEOS[cfg.nome];
}

function calota(cfg, r, abre) {
  const cache = geosDe(cfg).calotas;
  const chave = `${r}|${abre}`;
  if (!cache.has(chave)) {
    cache.set(chave, new THREE.SphereGeometry(r, cfg.calotaSeg[0], cfg.calotaSeg[1], 0, Math.PI * 2, 0, abre).rotateX(Math.PI / 2));
  }
  return cache.get(chave);
}

/** Luz própria leve e contorno claro, como na pele do dragão: o lado da sombra não fica preto. */
export function criarMaterialDeDino() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0, side: THREE.DoubleSide });
  m.customProgramCacheKey = () => 'dino-do-vale';
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float contorno = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
      totalEmissiveRadiance += diffuseColor.rgb * 0.12 + (diffuseColor.rgb * 0.7 + vec3(0.05)) * contorno * 0.5;`);
  };
  return m;
}
let materialUnico = null;

function construtor(ossosDef, cfg) {
  const indice = {};
  const ossos = ossosDef.map((o, i) => {
    indice[o.nome] = i;
    const b = new THREE.Bone();
    b.name = o.nome;
    b.userData.repouso = new THREE.Vector3(...o.p);
    return b;
  });
  ossosDef.forEach((o, i) => {
    const pai = o.pai ? ossos[indice[o.pai]] : null;
    ossos[i].position.copy(ossos[i].userData.repouso);
    if (pai) { ossos[i].position.sub(pai.userData.repouso); pai.add(ossos[i]); }
    ossos[i].userData.posLocal = ossos[i].position.clone();
  });
  const partes = [];

  function fechar(pos, cor, idx, peso, tri) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(peso, 4));
    g.setIndex(tri);
    g.computeVertexNormals();
    return g;
  }

  /** Tubo de anéis `[y, z, rx, ry, osso, x?]`. `pintar(cor, { y, z, cos, u })` colore cada ponto. */
  function tubo(aneis, pintar, { lados = 20, passos = 5, quadrado = 2 } = {}) {
    const nl = cfg.minLados ? Math.max(cfg.minLados, Math.round(lados * cfg.fatorLados)) : lados;
    const np = cfg.minPassos ? Math.max(cfg.minPassos, Math.round(passos * cfg.fatorPassos)) : passos;
    const centro = new THREE.CatmullRomCurve3(aneis.map(a => new THREE.Vector3(a[5] ?? 0, a[0], a[1])), false, 'catmullrom', 0.5);
    const raio = new THREE.CatmullRomCurve3(aneis.map(a => new THREE.Vector3(a[2], a[3], 0)), false, 'catmullrom', 0.5);
    const total = (aneis.length - 1) * np + 1;
    const [pos, cor, idx, peso, tri] = [[], [], [], [], []];
    const c = new THREE.Vector3(); const t = new THREE.Vector3(); const r = new THREE.Vector3(); const k = new THREE.Color();
    for (let a = 0; a < total; a += 1) {
      const u = a / (total - 1);
      centro.getPoint(u, c); centro.getTangent(u, t); raio.getPoint(u, r);
      const s = u * (aneis.length - 1);
      const i0 = Math.min(aneis.length - 2, Math.floor(s));
      const f = s - i0;
      const [o0, o1] = [indice[aneis[i0][4]], indice[aneis[i0 + 1][4]]];
      for (let l = 0; l <= nl; l += 1) {
        const ang = Math.PI + (l / nl) * Math.PI * 2;
        const arred = v => Math.sign(v) * Math.abs(v) ** (2 / quadrado);
        const [sx, cy] = [arred(Math.sin(ang)), arred(Math.cos(ang))];
        const n = Math.hypot(t.y, t.z) || 1;
        const [ty, tz] = [t.y / n, t.z / n];
        const p = [c.x + sx * Math.max(0.001, r.x), c.y + tz * cy * Math.max(0.001, r.y), c.z - ty * cy * Math.max(0.001, r.y)];
        pos.push(...p);
        pintar(k, { y: p[1], z: p[2], x: p[0], cos: Math.cos(ang), u });
        cor.push(k.r, k.g, k.b);
        idx.push(o0, o1, 0, 0);
        peso.push(1 - f, f, 0, 0);
        if (a && l) {
          const v = a * (nl + 1) + l;
          const w = v - nl - 1;
          tri.push(w - 1, v - 1, w, w, v - 1, v);
        }
      }
    }
    const g = fechar(pos, cor, idx, peso, tri);
    const nrm = g.attributes.normal; // sem risco na emenda da barriga
    for (let a = 0; a < total; a += 1) {
      const i = a * (nl + 1); const j = i + nl;
      t.fromBufferAttribute(nrm, i).add(r.fromBufferAttribute(nrm, j)).normalize();
      nrm.setXYZ(i, t.x, t.y, t.z); nrm.setXYZ(j, t.x, t.y, t.z);
    }
    partes.push(g);
  }

  /** Qualquer geometria do three, presa a um osso só. */
  function solido(geo, hex, osso, { pos = [0, 0, 0], esc = [1, 1, 1], rot = [0, 0, 0], pintar = null } = {}) {
    const g = geo.index ? geo.clone() : geo.clone().setIndex([...Array(geo.attributes.position.count).keys()]);
    const e = Array.isArray(esc) ? esc : [esc, esc, esc];
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...e)));
    if (cfg.menorPeca) {
      g.computeBoundingSphere();
      if (g.boundingSphere.radius < cfg.menorPeca) { g.dispose(); return; }
    }
    const n = g.attributes.position.count;
    const k = lin(hex);
    const [cor, idx, peso] = [[], [], []];
    const v = new THREE.Vector3();
    for (let i = 0; i < n; i += 1) {
      if (pintar) { v.fromBufferAttribute(g.attributes.position, i); pintar(k, v); }
      cor.push(k.r, k.g, k.b); idx.push(indice[osso], 0, 0, 0); peso.push(1, 0, 0, 0);
    }
    for (const nome of Object.keys(g.attributes)) if (!['position', 'normal'].includes(nome)) g.deleteAttribute(nome);
    g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(peso, 4));
    partes.push(g);
  }

  /** Chifre, dedo ou garra: tubo afinado por pontos [x, y, z]. */
  function ponta(pontos, r0, r1, hex, osso, seg = 10, rad = 8) {
    const ns = cfg.minPontaSeg ? Math.max(cfg.minPontaSeg, Math.round(seg * cfg.fatorPontaSeg)) : seg;
    const nr = cfg.minPontaRad ? Math.max(cfg.minPontaRad, Math.round(rad * cfg.fatorPontaRad)) : rad;
    const curva = new THREE.CatmullRomCurve3(pontos.map(p => new THREE.Vector3(...p)));
    const g = new THREE.TubeGeometry(curva, ns, 1, nr, false);
    const p = g.attributes.position;
    const c = new THREE.Vector3(); const v = new THREE.Vector3();
    for (let i = 0; i <= ns; i += 1) {
      curva.getPointAt(i / ns, c);
      const r = mix(r0, r1, (i / ns) ** 1.2);
      for (let j = 0; j <= nr; j += 1) {
        const q = i * (nr + 1) + j;
        v.fromBufferAttribute(p, q).sub(c).multiplyScalar(r).add(c);
        p.setXYZ(q, v.x, v.y, v.z);
      }
    }
    g.computeVertexNormals();
    solido(g, hex, osso);
  }

  function terminar() {
    materialUnico ??= criarMaterialDeDino();
    const geo = mergeGeometries(partes, false);
    partes.forEach(p => p.dispose());
    const malha = new THREE.SkinnedMesh(geo, materialUnico);
    malha.castShadow = true;
    malha.frustumCulled = false;
    malha.add(ossos[0]);
    malha.updateMatrixWorld(true);
    malha.bind(new THREE.Skeleton(ossos));
    return { malha, ossos: Object.fromEntries(ossos.map(o => [o.name, o])), triangulos: geo.index.count / 3 };
  }
  return { tubo, solido, ponta, terminar, cfg, geo: geosDe(cfg) };
}

const MARFIM = 0xfff5dc;

/** Olho em calotas (o do dragão): círculos limpos, com brilho e pálpebra da cor da pele. */
function olho(k, osso, [x, y, z], r, C, { lado, fora = 0.42, cima = 0.06 } = {}) {
  const frente = [-cima, lado * fora, 0];
  k.solido(k.geo.bola, 0xffffff, osso, { pos: [x, y, z], esc: r });
  k.solido(calota(k.cfg, 1.02, 0.92), C.olho, osso, { pos: [x, y, z], esc: r, rot: frente });
  k.solido(calota(k.cfg, 1.035, 0.62), 0x17131c, osso, { pos: [x, y, z], esc: r, rot: frente });
  k.solido(calota(k.cfg, 1.05, 0.24), 0xffffff, osso, { pos: [x, y, z], esc: r, rot: [-cima - 0.34, lado * fora + 0.28, 0] });
  k.solido(calota(k.cfg, 1.05, 0.11), 0xffffff, osso, { pos: [x, y, z], esc: r, rot: [-cima + 0.32, lado * fora - 0.22, 0] });
  k.solido(k.geo.palpebra, C.corpo, osso, { pos: [x, y, z], esc: r, rot: [-0.62, 0, -lado * 0.2] });
}

/** Costas escuras com listras, lados na cor do corpo e barriga clara. */
function pintura(C, { listra = 5.2, manchas = false, bico = null } = {}) {
  const [corpo, escuro, barriga] = [lin(C.corpo), lin(C.escuro), lin(C.barriga)];
  const bicoCor = bico ? lin(bico.cor) : null;
  return (k, { x, y, z, cos }) => {
    if (bico && z > bico.z) { k.copy(bicoCor); return; }
    if (cos < -0.45) { k.copy(barriga); return; }
    k.copy(corpo);
    if (cos < -0.2) k.lerp(barriga, 0.35);
    if (cos > 0.8) k.lerp(escuro, 0.25);
    if (manchas) {
      const m = Math.sin(x * 5.1 + z * 2.3) * Math.sin(y * 4.3 - z * 3.1) * Math.sin(z * 4.7 + x * 3);
      if (m > 0.28 && cos > -0.1) k.lerp(escuro, 0.75);
    } else if (cos > 0.1 && listra && Math.sin((z + y * 0.25) * listra) > 0.35) k.lerp(escuro, 0.9);
  };
}

function perna(k, osso, lado, x, aneis, C, { garras = 3, pe = [0.2, 0.1, 0.3], z = 0 } = {}) {
  const pinta = pintura({ ...C, barriga: C.corpo }, { listra: 0 });
  k.tubo(aneis.map(a => [a[0], a[1], a[2], a[3], osso, x]), pinta, { lados: 12, passos: 4 });
  k.solido(k.geo.bola, C.corpo, osso, { pos: [x, pe[1] * 0.9, z], esc: pe });
  for (let i = 0; i < garras; i += 1) {
    const d = (i - (garras - 1) / 2) * pe[0] * 0.72;
    k.solido(k.geo.bolinha, MARFIM, osso, { pos: [x + d, pe[1] * 0.55, z + pe[2] * 0.88], esc: [pe[0] * 0.24, pe[1] * 0.5, pe[2] * 0.3] });
  }
}

function criarRex(C, cfg) {
  const k = construtor([
    { nome: 'quadril', p: [0, 1.35, -0.05] },
    { nome: 'peito', pai: 'quadril', p: [0, 1.6, 0.4] },
    { nome: 'pescoco', pai: 'peito', p: [0, 1.95, 0.72] },
    { nome: 'cabeca', pai: 'pescoco', p: [0, 2.38, 0.95] },
    { nome: 'boca', pai: 'cabeca', p: [0, 2.2, 1.1] },
    { nome: 'cauda1', pai: 'quadril', p: [0, 1.4, -0.6] },
    { nome: 'cauda2', pai: 'cauda1', p: [0, 1.45, -1.2] },
    { nome: 'cauda3', pai: 'cauda2', p: [0, 1.5, -1.8] },
    { nome: 'pernaE', pai: 'quadril', p: [0.36, 1.35, -0.05] },
    { nome: 'pernaD', pai: 'quadril', p: [-0.36, 1.35, -0.05] },
    { nome: 'bracoE', pai: 'peito', p: [0.4, 1.6, 0.66] },
    { nome: 'bracoD', pai: 'peito', p: [-0.4, 1.6, 0.66] },
  ], cfg);
  const pinta = pintura(C);
  k.tubo([
    [1.62, -2.5, 0, 0, 'cauda3'], [1.56, -2.1, 0.09, 0.09, 'cauda3'], [1.5, -1.6, 0.17, 0.18, 'cauda2'], [1.43, -1.05, 0.29, 0.31, 'cauda1'],
    [1.4, -0.5, 0.44, 0.47, 'quadril'], [1.42, 0.02, 0.54, 0.58, 'quadril'], [1.55, 0.46, 0.5, 0.54, 'peito'], [1.86, 0.74, 0.39, 0.4, 'pescoco'],
    [2.2, 0.86, 0.38, 0.37, 'pescoco'], [2.52, 1.06, 0.5, 0.42, 'cabeca'], [2.6, 1.42, 0.49, 0.42, 'cabeca'], [2.5, 1.82, 0.4, 0.29, 'cabeca'],
    [2.44, 2.1, 0.33, 0.23, 'cabeca'], [2.43, 2.26, 0.22, 0.15, 'cabeca'], [2.42, 2.31, 0.0, 0.0, 'cabeca'],
  ], pinta, { lados: 22, quadrado: 2.25 });
  // mandíbula, boca por dentro e dentinhos redondos
  k.solido(k.geo.bola, 0x8c2f3a, 'cabeca', { pos: [0, 2.3, 1.6], esc: [0.33, 0.1, 0.5] });
  k.tubo([[2.3, 0.98, 0.12, 0.1, 'boca'], [2.2, 1.22, 0.38, 0.17, 'boca'], [2.13, 1.62, 0.34, 0.13, 'boca'], [2.13, 2.0, 0.24, 0.09, 'boca'], [2.15, 2.13, 0, 0, 'boca']],
    (c) => c.set(C.barriga), { lados: 16, quadrado: 2.3 });
  k.solido(k.geo.bola, 0xff7f8e, 'boca', { pos: [0, 2.23, 1.62], esc: [0.19, 0.06, 0.34] });
  for (const lado of [1, -1]) {
    for (const [x, z] of [[0.31, 1.68], [0.28, 1.86], [0.23, 2.02], [0.11, 2.15]]) {
      k.solido(k.geo.cone, 0xffffff, 'cabeca', { pos: [lado * x, 2.27, z], esc: [0.045, 0.13, 0.045], rot: [Math.PI, 0, 0] });
    }
    k.solido(k.geo.bolinha, 0x24301f, 'cabeca', { pos: [lado * 0.13, 2.62, 2.17], esc: [0.035, 0.028, 0.035] });
    olho(k, 'cabeca', [lado * 0.32, 2.8, 1.5], 0.21, C, { lado });
    const osso = lado > 0 ? 'pernaE' : 'pernaD';
    perna(k, osso, lado, lado * 0.4, [[1.62, -0.12, 0.1, 0.12], [1.42, -0.06, 0.26, 0.36], [1.05, 0.08, 0.25, 0.34], [0.72, 0.08, 0.17, 0.2], [0.42, -0.12, 0.12, 0.13], [0.1, -0.02, 0.13, 0.13]], C, { pe: [0.22, 0.11, 0.33], z: 0.12 });
    const braco = lado > 0 ? 'bracoE' : 'bracoD';
    k.ponta([[lado * 0.38, 1.66, 0.6], [lado * 0.5, 1.5, 0.78], [lado * 0.44, 1.44, 1.0]], 0.11, 0.07, C.corpo, braco);
    for (const dx of [-0.045, 0.045]) k.solido(k.geo.bolinha, MARFIM, braco, { pos: [lado * 0.44 + dx, 1.42, 1.07], esc: [0.03, 0.03, 0.06] });
  }
  // crista de escamas redondas, da nuca ao rabo
  for (const [y, z, t, o] of [[2.93, 1.02, 0.12, 'cabeca'], [2.62, 0.66, 0.13, 'pescoco'], [2.2, 0.4, 0.14, 'peito'], [2.02, 0.08, 0.15, 'quadril'], [1.92, -0.3, 0.15, 'quadril'], [1.78, -0.72, 0.13, 'cauda1'], [1.72, -1.12, 0.11, 'cauda1'], [1.68, -1.5, 0.09, 'cauda2']]) {
    k.solido(k.geo.cone, C.detalhe, o, { pos: [0, y, z], esc: [t * 0.75, t * 2.9, t * 1.35], rot: [-0.55, 0, 0] });
  }
  return k.terminar();
}

function criarTri(C, cfg) {
  const k = construtor([
    { nome: 'quadril', p: [0, 1.2, -0.4] },
    { nome: 'peito', pai: 'quadril', p: [0, 1.25, 0.35] },
    { nome: 'pescoco', pai: 'peito', p: [0, 1.35, 0.85] },
    { nome: 'cabeca', pai: 'pescoco', p: [0, 1.42, 1.15] },
    { nome: 'boca', pai: 'cabeca', p: [0, 1.15, 1.6] },
    { nome: 'cauda1', pai: 'quadril', p: [0, 1.15, -1.1] },
    { nome: 'cauda2', pai: 'cauda1', p: [0, 1.02, -1.65] },
    { nome: 'pernaE', pai: 'quadril', p: [0.46, 1.05, -0.5] },
    { nome: 'pernaD', pai: 'quadril', p: [-0.46, 1.05, -0.5] },
    { nome: 'bracoE', pai: 'peito', p: [0.46, 1.05, 0.5] },
    { nome: 'bracoD', pai: 'peito', p: [-0.46, 1.05, 0.5] },
  ], cfg);
  k.tubo([
    [0.86, -2.25, 0, 0, 'cauda2'], [0.95, -1.8, 0.12, 0.13, 'cauda2'], [1.1, -1.25, 0.32, 0.34, 'cauda1'], [1.25, -0.6, 0.64, 0.62, 'quadril'],
    [1.32, 0.05, 0.74, 0.7, 'quadril'], [1.3, 0.55, 0.62, 0.6, 'peito'], [1.38, 0.95, 0.42, 0.44, 'pescoco'], [1.46, 1.3, 0.5, 0.48, 'cabeca'],
    [1.38, 1.72, 0.44, 0.38, 'cabeca'], [1.25, 2.1, 0.27, 0.27, 'cabeca'], [1.12, 2.38, 0.13, 0.18, 'cabeca'], [1.0, 2.47, 0.0, 0.0, 'cabeca'],
  ], pintura(C, { listra: 3.6, bico: { z: 2.16, cor: 0xf4c46a } }), { lados: 22 });
  // escudo: um prato com a beirada em ondas, de frente para +z e tombado para trás
  const [NA, NR] = cfg.escudo;
  const [pos, tri] = [[], []];
  for (let a = 0; a <= NA; a += 1) {
    const ang = -2.2 + (a / NA) * 4.4;
    for (let r = 0; r <= NR; r += 1) {
      const f = r / NR;
      const onda = 1 + (f > 0.9 ? 0.05 * Math.abs(Math.sin((a / NA) * Math.PI * 7)) : 0);
      const R = (0.26 + 0.74 * f) * onda;
      pos.push(Math.sin(ang) * R * 0.98, Math.cos(ang) * R * 0.92, 0.16 * f * f - 0.03);
      if (a && r) { const v = a * (NR + 1) + r; const w = v - NR - 1; tri.push(w - 1, w, v - 1, v - 1, w, v); }
    }
  }
  const escudo = new THREE.BufferGeometry();
  escudo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  escudo.setIndex(tri);
  escudo.computeVertexNormals();
  const [det, borda, meio] = [lin(C.detalhe), lin(0xffd98a), lin(C.corpo)];
  k.solido(escudo, C.detalhe, 'cabeca', {
    pos: [0, 1.62, 1.12], rot: [-0.5, 0, 0],
    pintar: (c, v) => {
      const d = Math.hypot(v.x / 0.98, (v.y - 1.62) / 0.82);
      c.copy(d > 0.88 ? borda : det);
      if (d < 0.5) c.copy(meio);
      else if (d < 0.86 && Math.sin(Math.atan2(v.x, v.y - 1.62) * 7) > 0.45 && d > 0.6) c.lerp(borda, 0.8);
    },
  });
  for (let i = 0; i < 9; i += 1) {
    const ang = -1.9 + (i / 8) * 3.8;
    k.solido(k.geo.bolinha, MARFIM, 'cabeca', { pos: [Math.sin(ang) * 0.99, 1.62 + Math.cos(ang) * 0.8, 1.12 + 0.13 - Math.cos(ang) * 0.42], esc: 0.085 });
  }
  k.solido(k.geo.bola, 0xf4c46a, 'boca', { pos: [0, 1.02, 2.0], esc: [0.2, 0.09, 0.3] });
  k.ponta([[0, 1.5, 2.02], [0, 1.68, 2.12], [0, 1.86, 2.13]], 0.11, 0.02, MARFIM, 'cabeca');
  for (const lado of [1, -1]) {
    k.ponta([[lado * 0.28, 1.78, 1.5], [lado * 0.36, 2.08, 1.8], [lado * 0.36, 2.2, 2.3]], 0.125, 0.02, MARFIM, 'cabeca');
    k.solido(k.geo.bolinha, 0x20314a, 'cabeca', { pos: [lado * 0.16, 1.36, 2.15], esc: [0.035, 0.03, 0.035] });
    olho(k, 'cabeca', [lado * 0.34, 1.62, 1.74], 0.185, C, { lado, fora: 0.5 });
    const tras = [[1.3, -0.5, 0.12, 0.14], [1.05, -0.48, 0.28, 0.34], [0.7, -0.44, 0.24, 0.27], [0.35, -0.5, 0.19, 0.2], [0.08, -0.48, 0.21, 0.21]];
    const frente = [[1.2, 0.5, 0.1, 0.12], [1.0, 0.52, 0.24, 0.27], [0.65, 0.56, 0.2, 0.22], [0.35, 0.54, 0.17, 0.18], [0.08, 0.55, 0.19, 0.19]];
    perna(k, lado > 0 ? 'pernaE' : 'pernaD', lado, lado * 0.46, tras, C, { pe: [0.24, 0.12, 0.27], z: -0.42 });
    perna(k, lado > 0 ? 'bracoE' : 'bracoD', lado, lado * 0.46, frente, C, { pe: [0.21, 0.11, 0.24], z: 0.6 });
  }
  return k.terminar();
}

function criarBraq(C, cfg) {
  const k = construtor([
    { nome: 'quadril', p: [0, 2.0, -0.5] },
    { nome: 'peito', pai: 'quadril', p: [0, 2.2, 0.5] },
    { nome: 'pescoco', pai: 'peito', p: [0, 2.7, 1.0] },
    { nome: 'pescoco2', pai: 'pescoco', p: [0, 3.5, 1.35] },
    { nome: 'pescoco3', pai: 'pescoco2', p: [0, 4.3, 1.6] },
    { nome: 'cabeca', pai: 'pescoco3', p: [0, 4.95, 1.82] },
    { nome: 'boca', pai: 'cabeca', p: [0, 4.86, 2.1] },
    { nome: 'cauda1', pai: 'quadril', p: [0, 1.85, -1.3] },
    { nome: 'cauda2', pai: 'cauda1', p: [0, 1.55, -2.1] },
    { nome: 'cauda3', pai: 'cauda2', p: [0, 1.3, -2.9] },
    { nome: 'pernaE', pai: 'quadril', p: [0.5, 1.7, -0.6] },
    { nome: 'pernaD', pai: 'quadril', p: [-0.5, 1.7, -0.6] },
    { nome: 'bracoE', pai: 'peito', p: [0.5, 1.9, 0.65] },
    { nome: 'bracoD', pai: 'peito', p: [-0.5, 1.9, 0.65] },
  ], cfg);
  k.tubo([
    [1.25, -3.6, 0, 0, 'cauda3'], [1.28, -3.0, 0.09, 0.09, 'cauda3'], [1.45, -2.3, 0.19, 0.2, 'cauda2'], [1.75, -1.55, 0.4, 0.42, 'cauda1'],
    [2.02, -0.75, 0.76, 0.76, 'quadril'], [2.12, 0.05, 0.86, 0.84, 'quadril'], [2.25, 0.7, 0.72, 0.74, 'peito'], [2.75, 1.12, 0.45, 0.47, 'pescoco'],
    [3.4, 1.35, 0.32, 0.33, 'pescoco2'], [4.1, 1.52, 0.27, 0.28, 'pescoco3'], [4.7, 1.66, 0.27, 0.28, 'pescoco3'], [5.06, 1.88, 0.36, 0.34, 'cabeca'],
    [5.08, 2.22, 0.36, 0.31, 'cabeca'], [4.97, 2.6, 0.31, 0.22, 'cabeca'], [4.94, 2.78, 0.2, 0.14, 'cabeca'], [4.93, 2.84, 0.0, 0.0, 'cabeca'],
  ], pintura(C, { manchas: true }), { lados: 22 });
  k.solido(k.geo.bola, C.corpo, 'cabeca', { pos: [0, 5.36, 2.12], esc: [0.17, 0.14, 0.24] });
  k.tubo([[4.86, 2.0, 0.1, 0.06, 'boca'], [4.8, 2.25, 0.27, 0.09, 'boca'], [4.79, 2.55, 0.23, 0.07, 'boca'], [4.81, 2.7, 0, 0, 'boca']], c => c.set(C.barriga), { lados: 14 });
  for (const lado of [1, -1]) {
    k.solido(k.geo.bolinha, 0x2b2140, 'cabeca', { pos: [lado * 0.12, 5.12, 2.74], esc: [0.035, 0.028, 0.03] });
    olho(k, 'cabeca', [lado * 0.25, 5.2, 2.32], 0.175, C, { lado, fora: 0.45 });
    k.solido(k.geo.bolinha, 0xff9fc0, 'cabeca', { pos: [lado * 0.31, 4.98, 2.38], esc: [0.05, 0.06, 0.08] });
    const tras = [[2.0, -0.62, 0.15, 0.2], [1.7, -0.6, 0.32, 0.4], [1.15, -0.56, 0.26, 0.29], [0.6, -0.62, 0.21, 0.22], [0.1, -0.6, 0.24, 0.24]];
    const frente = [[2.2, 0.66, 0.14, 0.18], [1.85, 0.68, 0.29, 0.34], [1.2, 0.72, 0.23, 0.25], [0.6, 0.7, 0.19, 0.2], [0.1, 0.7, 0.22, 0.22]];
    perna(k, lado > 0 ? 'pernaE' : 'pernaD', lado, lado * 0.52, tras, C, { pe: [0.27, 0.13, 0.3], z: -0.54 });
    perna(k, lado > 0 ? 'bracoE' : 'bracoD', lado, lado * 0.52, frente, C, { pe: [0.25, 0.12, 0.28], z: 0.76 });
  }
  return k.terminar();
}

/** Pele da asa: malha entre a beirada da frente (ombro → punho → ponta) e a de trás, em ondas. */
function membrana(k, lado, osso, frente, tras, C, xNoOsso) {
  const [NA, NB] = k.cfg.membrana;
  const cf = new THREE.CatmullRomCurve3(frente.map(p => new THREE.Vector3(lado * p[0], p[1], p[2])), false, 'catmullrom', 0.2);
  const ct = new THREE.CatmullRomCurve3(tras.map(p => new THREE.Vector3(lado * p[0], p[1], p[2])), false, 'catmullrom', 0.2);
  const [pos, tri] = [[], []];
  const a = new THREE.Vector3(); const b = new THREE.Vector3();
  for (let i = 0; i <= NA; i += 1) {
    cf.getPoint(i / NA, a); ct.getPoint(i / NA, b);
    for (let j = 0; j <= NB; j += 1) {
      const t = j / NB;
      const barriga = Math.sin(t * Math.PI) * 0.09;
      pos.push(mix(a.x, b.x, t), mix(a.y, b.y, t) + barriga, mix(a.z, b.z, t));
      if (i && j) { const v = i * (NB + 1) + j; const w = v - NB - 1; tri.push(w - 1, v - 1, w, w, v - 1, v); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(tri);
  g.computeVertexNormals();
  const [corpo, det] = [lin(C.corpo), lin(C.detalhe)];
  k.solido(g, C.detalhe, osso, { pintar: (c, v) => c.copy(det).lerp(corpo, Math.min(1, Math.max(0, (Math.abs(v.x) - xNoOsso) * 0.28))) });
}

function criarPtero(C, cfg) {
  const k = construtor([
    { nome: 'quadril', p: [0, 0.95, -0.05] },
    { nome: 'peito', pai: 'quadril', p: [0, 1.15, 0.3] },
    { nome: 'pescoco', pai: 'peito', p: [0, 1.42, 0.52] },
    { nome: 'cabeca', pai: 'pescoco', p: [0, 1.82, 0.72] },
    { nome: 'boca', pai: 'cabeca', p: [0, 1.76, 1.0] },
    { nome: 'cauda1', pai: 'quadril', p: [0, 0.85, -0.45] },
    { nome: 'pernaE', pai: 'quadril', p: [0.2, 0.75, -0.05] },
    { nome: 'pernaD', pai: 'quadril', p: [-0.2, 0.75, -0.05] },
    { nome: 'asaE', pai: 'peito', p: [0.27, 1.3, 0.3] },
    { nome: 'asaD', pai: 'peito', p: [-0.27, 1.3, 0.3] },
    { nome: 'pontaE', pai: 'asaE', p: [1.35, 1.42, 0.5] },
    { nome: 'pontaD', pai: 'asaD', p: [-1.35, 1.42, 0.5] },
  ], cfg);
  k.tubo([
    [0.72, -0.85, 0, 0, 'cauda1'], [0.8, -0.55, 0.13, 0.12, 'cauda1'], [0.96, -0.12, 0.33, 0.33, 'quadril'], [1.16, 0.26, 0.36, 0.37, 'peito'],
    [1.45, 0.5, 0.23, 0.23, 'pescoco'], [1.72, 0.62, 0.22, 0.22, 'pescoco'], [1.98, 0.82, 0.32, 0.29, 'cabeca'], [1.98, 1.1, 0.29, 0.26, 'cabeca'],
    [1.9, 1.42, 0.16, 0.14, 'cabeca'], [1.84, 1.8, 0.09, 0.08, 'cabeca'], [1.8, 2.12, 0.02, 0.02, 'cabeca'],
  ], pintura(C, { listra: 6, bico: { z: 1.34, cor: 0xffcf3f } }), { lados: 20 });
  k.tubo([[1.8, 0.95, 0.08, 0.05, 'boca'], [1.76, 1.2, 0.18, 0.08, 'boca'], [1.74, 1.6, 0.08, 0.05, 'boca'], [1.75, 1.98, 0.02, 0.02, 'boca']], c => c.set(0xf3ae2c), { lados: 12 });
  // crista comprida para trás
  k.tubo([[2.12, 0.95, 0.09, 0.2, 'cabeca'], [2.36, 0.62, 0.07, 0.17, 'cabeca'], [2.56, 0.2, 0.045, 0.1, 'cabeca'], [2.62, -0.1, 0.01, 0.02, 'cabeca']], (c, { u }) => c.set(C.detalhe).lerp(lin(C.escuro), u * 0.9), { lados: 12 });
  for (const lado of [1, -1]) {
    olho(k, 'cabeca', [lado * 0.2, 2.08, 1.12], 0.155, { ...C, olho: 0x7a3b12 }, { lado, fora: 0.5 });
    perna(k, lado > 0 ? 'pernaE' : 'pernaD', lado, lado * 0.2, [[0.95, -0.1, 0.08, 0.1], [0.75, -0.04, 0.14, 0.17], [0.45, 0.02, 0.08, 0.09], [0.08, -0.02, 0.06, 0.06]], C, { pe: [0.12, 0.06, 0.2], z: 0.07 });
    const [asa, pontaO] = lado > 0 ? ['asaE', 'pontaE'] : ['asaD', 'pontaD'];
    const L = v => [lado * v[0], v[1], v[2]];
    k.ponta([L([0.24, 1.3, 0.3]), L([0.8, 1.44, 0.24]), L([1.35, 1.42, 0.5])], 0.12, 0.08, C.corpo, asa);
    k.ponta([L([1.35, 1.42, 0.5]), L([2.0, 1.46, 0.3]), L([2.75, 1.4, -0.35])], 0.075, 0.015, C.corpo, pontaO);
    for (const d of [-0.08, 0, 0.08]) k.ponta([L([1.36 + d, 1.42, 0.5]), L([1.38 + d, 1.4, 0.66])], 0.035, 0.012, MARFIM, asa, 4, 6);
    membrana(k, lado, asa, [[0.24, 1.3, 0.3], [0.8, 1.44, 0.24], [1.35, 1.42, 0.5]], [[0.16, 0.98, -0.45], [0.75, 1.16, -0.42], [1.35, 1.28, -0.62]], C, 0.3);
    membrana(k, lado, pontaO, [[1.35, 1.42, 0.5], [2.0, 1.46, 0.3], [2.75, 1.4, -0.35]], [[1.35, 1.28, -0.62], [1.85, 1.34, -0.46], [2.75, 1.4, -0.36]], C, 0.3);
  }
  return k.terminar();
}

const FABRICAS = { rex: criarRex, tri: criarTri, braq: criarBraq, ptero: criarPtero };

/**
 * `bebe`: corpo pequeno, cabeça e olhos grandes (usa `detalhe: 'leve'` por padrão, ≤ 5 mil triângulos).
 * `cor` e `escuro` trocam a cor do corpo (filhotes da fila).
 */
export function criarDino(especie = 'rex', {
  bebe = false,
  cor = null,
  escuro = null,
  detalhe = bebe ? 'leve' : 'cheio',
} = {}) {
  const cfg = DETALHES[detalhe] ?? DETALHES.cheio;
  const C = { ...DINOS[especie], ...(cor ? { corpo: cor } : {}), ...(escuro ? { escuro } : {}) };
  const { malha, ossos, triangulos } = FABRICAS[especie](C, cfg);
  const raiz = new THREE.Group();
  raiz.name = `dino-${especie}`;
  raiz.add(malha);
  if (bebe) {
    raiz.scale.setScalar(ESCALA_BEBE[especie] ?? 0.42);
    ossos.cabeca.scale.setScalar(1.5);
    if (especie === 'braq') { ossos.pescoco2.scale.setScalar(0.8); ossos.cabeca.scale.setScalar(2.3); }
  }
  return { raiz, malha, ossos, especie, bebe, cor, escuro, detalhe: cfg.nome, triangulos };
}

/** Descarta a geometria e a textura de ossos de um dino (não descarta o material compartilhado). */
export function descartarDino(dino) {
  dino?.malha?.geometry?.dispose();
  dino?.malha?.skeleton?.dispose();
}

/**
 * Pose. `modo`: parado | andar | rugir | cabecada | esticar | escorregador | comer | voar. `t` em segundos; `passo` é a fase
 * da passada em radianos (vem da distância andada, para o pé não patinar); `forca` de 0 a 1. `pernas` faz as
 * pernas andarem junto com outro gesto (a corridinha da cabeçada). `olhar` vira o pescoço do Braquiossauro (rad).
 */
export function posar(dino, { modo = 'parado', t = 0, passo = 0, forca = 1, giro = 0, pernas = 0, olhar = 0, abre = 1 } = {}) {
  const o = dino.ossos;
  for (const b of Object.values(o)) {
    b.rotation.set(0, 0, 0);
    if (b.userData.posLocal) b.position.copy(b.userData.posLocal);
  }
  const anda = modo === 'andar' ? forca : pernas;
  const respira = Math.sin(t * 2.1);
  const s = Math.sin(passo);
  const bipede = dino.especie === 'rex' || dino.especie === 'ptero';
  o.quadril.position.y += anda * Math.abs(Math.cos(passo)) * 0.07 + respira * 0.012;
  o.pernaE.rotation.x = s * 0.62 * anda;
  o.pernaD.rotation.x = -s * 0.62 * anda;
  if (o.bracoE && !bipede) { o.bracoE.rotation.x = -s * 0.5 * anda; o.bracoD.rotation.x = s * 0.5 * anda; }
  else if (o.bracoE) { o.bracoE.rotation.x = -0.15 + respira * 0.08; o.bracoD.rotation.x = -0.15 - respira * 0.08; }
  if (bipede) o.quadril.rotation.z = s * 0.045 * anda;
  ['cauda1', 'cauda2', 'cauda3'].forEach((n, i) => {
    if (o[n]) { o[n].rotation.y = Math.sin(t * 1.7 - i * 0.7 + passo * 0.5 * anda) * (0.1 + anda * 0.07) - giro * 0.22; o[n].rotation.x = respira * 0.02; }
  });
  o.pescoco.rotation.x = respira * 0.025 + anda * Math.sin(passo * 2) * 0.03;
  o.cabeca.rotation.y = giro * 0.3;
  if (modo === 'rugir') {
    o.peito.rotation.x = 0.12 * forca; o.pescoco.rotation.x = -0.35 * forca; o.cabeca.rotation.x = -0.12 * forca;
    if (o.boca) o.boca.rotation.x = 0.62 * forca;
  } else if (modo === 'cabecada') {
    o.peito.rotation.x = 0.1 * forca; o.pescoco.rotation.x = 0.3 * forca; o.cabeca.rotation.x = 0.25 * forca;
  } else if (modo === 'esticar' && o.pescoco2 && o.pescoco3) {
    o.peito.rotation.x = -0.10 * forca;
    o.pescoco.rotation.x = -0.15 * forca;
    o.pescoco2.rotation.x = -0.08 * forca;
    o.pescoco3.rotation.x = -0.04 * forca;
    o.cabeca.rotation.x = 0.16 * forca;
    if (o.boca) o.boca.rotation.x = 0.22 * forca;
    o.pescoco.position.y += 0.14 * forca;
    o.pescoco2.position.y += 0.24 * forca;
    o.pescoco3.position.y += 0.24 * forca;
    o.cabeca.position.y += 0.22 * forca;
  } else if (modo === 'escorregador' && o.pescoco2 && o.pescoco3) {
    o.peito.rotation.x = 0.08 * forca;
    o.pescoco.rotation.x = 0.22 * forca;
    o.pescoco2.rotation.x = 0.18 * forca;
    o.cabeca.rotation.x = -0.3 * forca;
    if (o.cauda1) o.cauda1.rotation.x = -0.16 * forca;
    if (o.cauda2) o.cauda2.rotation.x = -0.22 * forca;
    if (o.cauda3) o.cauda3.rotation.x = -0.18 * forca;
  } else if (modo === 'comer' && o.boca) {
    o.boca.rotation.x = 0.16 + 0.14 * Math.sin(t * 9);
  } else if (o.boca) o.boca.rotation.x = 0.05;
  if (olhar && o.pescoco3) {
    o.pescoco.rotation.y = olhar * 0.25; o.pescoco2.rotation.y = olhar * 0.25;
    o.pescoco3.rotation.y = olhar * 0.25; o.cabeca.rotation.y = olhar * 0.25;
  }
  if (dino.especie === 'ptero') {
    if (modo === 'voar') {
      const bate = Math.sin(t * 5.2) * 0.42 * forca;
      o.quadril.rotation.x = 0.35; o.pescoco.rotation.x = -0.3; o.cabeca.rotation.x = 0.05;
      o.pernaE.rotation.x = 1.15; o.pernaD.rotation.x = 1.15;
      for (const [l, a, p] of [[1, o.asaE, o.pontaE], [-1, o.asaD, o.pontaD]]) { p.scale.setScalar(1); a.rotation.z = l * (0.12 + bate); p.rotation.z = l * (bate * 0.6 - 0.05); a.rotation.x = -0.2; }
      if (abre < 1) {
        // Abrindo ou fechando as asas (decolagem e pouso): do dobrado ao aberto, sem pulo.
        for (const b of [o.quadril, o.pescoco, o.pernaE, o.pernaD]) b.rotation.x *= abre;
        for (const [l, a, p] of [[1, o.asaE, o.pontaE], [-1, o.asaD, o.pontaD]]) {
          a.rotation.set(a.rotation.x * abre, l * 1.05 * (1 - abre), a.rotation.z * abre - l * 0.3 * (1 - abre));
          p.rotation.set(0, l * 0.1 * (1 - abre), p.rotation.z * abre + l * 0.55 * (1 - abre));
          p.scale.setScalar(0.5 + 0.5 * abre);
        }
      }
    } else {
      for (const [l, a, p] of [[1, o.asaE, o.pontaE], [-1, o.asaD, o.pontaD]]) { a.rotation.set(0, l * 1.05, -l * 0.3); p.rotation.set(0, l * 0.1, l * 0.55); p.scale.setScalar(0.5); }
    }
  }
}
