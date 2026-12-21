// pecas-alem.js — as peças novas da Fase 1 do “Além da névoa” (só primitivas, como cena/pecas.js).
// Cada fábrica devolve um THREE.Group com a base em y = 0. O jogo copia este arquivo para
// Games/ilhas-dos-dragoes/cena/pecas-alem.js trocando só os imports.

import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { criarSorteio } from '../../../Games/ilhas-dos-dragoes/mundo.js';
import { COR, fogo, mat } from '../../../Games/ilhas-dos-dragoes/cena/pecas.js';

/** As cores da névoa. A mesma cor na parede, na névoa da cena, no fim do céu e na cortina da tela. */
export const COR_NEVOA = Object.freeze({
  branco: 0xeef4f6,    // a cortina e o miolo da travessia
  parede: 0xf4f8fa, paredeSombra: 0xbfd0d9,
  paredeNoite: 0x52637c, paredeSombraNoite: 0x2c3b54,
  horizonte: 0xd3e0e6, // a névoa da folha 2, de dia
  alto: 0x9dbccb, baixo: 0x7fa0b0,
  raso: 0x58b9b6, fundo: 0x1d5878, // o mar mais escuro do lado de lá
});
const COR_ALEM = Object.freeze({
  lona: 0xf08a4b, lonaClara: 0xffd9a0, madeira: 0x8a5f3c, madeiraClara: 0xb98653, corda: 0xe9d9b4,
  pedra: 0x9c948b, papel: 0xfff4d6, tinta: 0x6b4a2a, colcha: 0x4f9fd1, lampiao: 0xffd76a, bandeira: 0x2bb5a8,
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

function bolaFofa(detalhe = 2) {
  const g = new THREE.IcosahedronGeometry(1, detalhe);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  const macia = mergeVertices(g, 0.01);
  macia.computeVertexNormals();
  return macia;
}

/**
 * O tecido de toda a névoa: bolas que somem na própria beirada, então um monte delas vira um volume só, sem
 * contorno. Não usa as luzes da cena: as cores vêm de fora (`userData.pintar`), para a parede escurecer à
 * noite junto com a névoa, e o `fog: true` mistura a parede com a névoa da cena.
 */
function tecidoDeNevoa({ clara, sombra, forca }) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uClara: { value: new THREE.Color(clara) }, uSombra: { value: new THREE.Color(sombra) }, uForca: { value: forca },
    }]),
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vAlto;
      #include <fog_pars_vertex>
      void main() {
        vec4 mundo = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vec4 mvPosition = viewMatrix * mundo;
        mat3 e = mat3(modelMatrix * instanceMatrix);
        vN = normalize(mat3(viewMatrix) * (e * (normal / vec3(dot(e[0], e[0]), dot(e[1], e[1]), dot(e[2], e[2])))));
        vV = -mvPosition.xyz;
        vAlto = normal.y;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform vec3 uClara; uniform vec3 uSombra; uniform float uForca;
      varying vec3 vN; varying vec3 vV; varying float vAlto;
      #include <fog_pars_fragment>
      void main() {
        float frente = max(0.0, dot(normalize(vN), normalize(vV)));
        float a = uForca * smoothstep(0.02, 0.95, frente * frente);
        // perto da câmera ela some: senão a bola corta o dragão ao meio. Ali quem faz o branco é a névoa da cena
        a *= smoothstep(10.0, 46.0, length(vV));
        gl_FragColor = vec4(mix(uSombra, uClara, smoothstep(-0.7, 0.75, vAlto)), a);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  return m;
}

/**
 * A parede de névoa: um banco deitado no mar, 560 m de norte a sul e 130 m de fundo, reto em cima e com as pontas
 * baixas. 2 chamadas de desenho: as bolas (uma InstancedMesh) e a saia (um plano rente à água, que esconde o
 * encontro com o mar). `lado` é para onde ela olha: −1 na folha 1 (a frente é o oeste) e 1 na folha 2 (a frente é
 * o leste). O grupo vai em (x da passagem, 0, 0). `userData.atualizar(t)` move; `userData.pintar(clara, sombra)`
 * troca as cores quando a hora muda.
 */
export function paredeDeNevoa({ lado = -1, comprimento = 560, altura = 80, semente = 5231 } = {}) {
  const g = new THREE.Group();
  g.name = 'parede-de-nevoa';
  const sorte = criarSorteio(semente);
  const bolas = [];
  const fundo = -lado; // para dentro da névoa
  for (const [recuo, alto, raio, passo] of [[128, 1, 38, 30], [76, 0.86, 34, 27], [34, 0.5, 27, 22]]) {
    for (let z = -comprimento / 2; z <= comprimento / 2; z += passo) {
      const u = Math.abs(z) / (comprimento / 2);
      const ponta = 1 - Math.pow(u, 3.2) * 0.86;
      const teto = altura * alto * ponta * (0.86 + 0.28 * sorte());
      const andares = Math.max(1, Math.round(teto / (raio * 0.8)));
      for (let k = 0; k < andares; k += 1) {
        const r = raio * (0.95 + sorte() * 0.45) * (0.62 + 0.38 * ponta);
        bolas.push({
          x: fundo * (recuo + (sorte() - 0.5) * 18), y: r * 0.2 + (k / Math.max(1, andares)) * teto,
          z: z + (sorte() - 0.5) * passo * 1.2, r, fase: sorte() * 6.28,
        });
      }
    }
  }
  const tecido = tecidoDeNevoa({ clara: COR_NEVOA.parede, sombra: COR_NEVOA.paredeSombra, forca: 0.8 });
  const inst = new THREE.InstancedMesh(bolaFofa(2), tecido, bolas.length);
  inst.renderOrder = 3; // por cima do mar, que também é transparente
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const P = new THREE.Vector3();
  const E = new THREE.Vector3();
  function porBolas(t) {
    bolas.forEach((b, i) => {
      const s = 1 + 0.04 * Math.sin(t * 0.3 + b.fase);
      M.compose(P.set(b.x, b.y + Math.sin(t * 0.2 + b.fase) * 1.4, b.z + Math.sin(t * 0.11 + b.fase * 2) * 4), Q, E.set(b.r * s, b.r * 0.66 * s, b.r * 1.25 * s));
      inst.setMatrixAt(i, M);
    });
    inst.instanceMatrix.needsUpdate = true;
  }
  porBolas(0);
  inst.computeBoundingSphere();
  inst.boundingSphere.radius += 10;

  const uTempo = { value: 0 };
  const uCor = { value: new THREE.Color(COR_NEVOA.parede) };
  const saia = new THREE.Mesh(
    new THREE.PlaneGeometry(170, comprimento * 1.16),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uTempo, uCor },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTempo; uniform vec3 uCor; varying vec2 vUv;
        float acaso(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float manchas(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(acaso(i), acaso(i + vec2(1, 0)), f.x), mix(acaso(i + vec2(0, 1)), acaso(i + vec2(1, 1)), f.x), f.y);
        }
        void main() {
          float n = manchas(vec2(vUv.x * 5.0, vUv.y * 26.0 + uTempo * 0.1)) * 0.65 + manchas(vec2(vUv.x * 11.0, vUv.y * 60.0 - uTempo * 0.07)) * 0.35;
          float a = smoothstep(0.02, 0.5, vUv.x - (1.0 - n) * 0.22) * smoothstep(0.0, 0.14, vUv.y) * smoothstep(0.0, 0.14, 1.0 - vUv.y);
          gl_FragColor = vec4(uCor, a * 0.95);
          #include <colorspace_fragment>
        }`,
    }),
  );
  saia.rotation.set(-Math.PI / 2, 0, lado === -1 ? 0 : Math.PI); // a beira rala fica do lado de quem chega
  saia.position.set(fundo * 78, 1.1, 0); // começa 7 m antes do x da passagem
  saia.renderOrder = 2.5;
  g.add(saia, inst);

  g.userData.atualizar = (t) => { uTempo.value = t; porBolas(t); };
  g.userData.pintar = (clara, sombra) => {
    tecido.uniforms.uClara.value.set(clara);
    tecido.uniforms.uSombra.value.set(sombra);
    uCor.value.set(clara);
  };
  return g;
}

/**
 * Os vultos do meio da travessia: 10 nuvens moles que passam pelos lados, um pouco mais escuras que o branco.
 * Uma chamada. O grupo anda com a câmera, com +z para a frente; `userData.atualizar(t)` faz os vultos passarem.
 */
export function vultosDaNevoa({ n = 10, semente = 911 } = {}) {
  const g = new THREE.Group();
  g.name = 'vultos-da-nevoa';
  const sorte = criarSorteio(semente);
  const lista = Array.from({ length: n }, (_, i) => ({
    lado: (i % 2 ? 1 : -1) * (12 + sorte() * 22), y: -9 + sorte() * 22, frente: (i / n) * 80, r: 7 + sorte() * 8,
  }));
  const inst = new THREE.InstancedMesh(bolaFofa(2), tecidoDeNevoa({ clara: 0xd3e0e6, sombra: 0xa9bfca, forca: 0.75 }), n * 3);
  inst.frustumCulled = false;
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const P = new THREE.Vector3();
  const E = new THREE.Vector3();
  g.userData.atualizar = (t) => {
    lista.forEach((v, i) => {
      const frente = ((v.frente - t * 16) % 80 + 80) % 80 + 10;
      [[0, 0, 1], [0.9, -0.15, 0.72], [-0.85, -0.2, 0.66]].forEach(([dx, dy, e], k) => {
        M.compose(P.set(v.lado + dx * v.r, v.y + dy * v.r, frente), Q, E.set(v.r * e * 1.2, v.r * e * 0.62, v.r * e));
        inst.setMatrixAt(i * 3 + k, M);
      });
    });
    inst.instanceMatrix.needsUpdate = true;
  };
  g.userData.atualizar(0);
  g.add(inst);
  return g;
}

/** A barraca: lona laranja em “A”, com a boca em +z, colcha azul dentro e um lampião aceso na frente. */
export function barraca() {
  const g = new THREE.Group();
  g.name = 'barraca';
  const [L, H, C] = [3.1, 4.1, 6.4]; // meia largura, altura e comprimento
  const lona = mat(COR_ALEM.lona, { side: THREE.DoubleSide });
  const clara = mat(COR_ALEM.lonaClara, { side: THREE.DoubleSide });
  const pano = (pts, m) => {
    const geo = new THREE.BufferGeometry();
    const pos = [];
    for (const [a, b, c] of pts) pos.push(...a, ...b, ...c);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    g.add(malha(geo, m));
  };
  for (const s of [1, -1]) {
    // a lona de cada lado em 5 tiras, com as do meio claras: lê-se como barraca de longe
    for (let i = 0; i < 5; i += 1) {
      const z0 = -C / 2 + (C * i) / 5;
      const z1 = -C / 2 + (C * (i + 1)) / 5;
      const [p, q, r, u] = [[s * L, 0, z0], [s * L, 0, z1], [0, H, z0], [0, H, z1]];
      pano([[p, q, r], [q, u, r]], i % 2 ? clara : lona);
    }
    // as duas abas da frente, abertas para os lados
    pano([[[s * L, 0, C / 2], [s * 0.35, H * 0.93, C / 2], [s * (L + 0.5), 0.1, C / 2 + 1.5]]], clara);
  }
  pano([[[L, 0, -C / 2], [-L, 0, -C / 2], [0, H, -C / 2]]], lona);
  const pau = mat(COR_ALEM.madeira);
  g.add(malha(new THREE.CylinderGeometry(0.11, 0.11, C + 1.2, 6), pau, { pos: [0, H, 0], rot: [Math.PI / 2, 0, 0] }));
  for (const z of [C / 2 + 0.2, -C / 2 - 0.2]) {
    g.add(malha(new THREE.CylinderGeometry(0.12, 0.14, H + 0.4, 6), pau, { pos: [0, (H + 0.4) / 2, z] }));
  }
  // chão, colchão e travesseiro
  g.add(malha(new THREE.BoxGeometry(L * 1.8, 0.12, C * 0.96), mat(0xc9a46c), { pos: [0, 0.06, 0] }));
  g.add(malha(new THREE.BoxGeometry(2.6, 0.5, 4.2), mat(COR_ALEM.colcha), { pos: [0, 0.37, -0.3] }));
  g.add(malha(new THREE.BoxGeometry(2, 0.42, 0.9), mat(0xffffff), { pos: [0, 0.72, -1.9] }));
  // cordas e estacas
  for (const s of [1, -1]) {
    for (const z of [C / 2 - 0.3, -C / 2 + 0.3]) {
      g.add(malha(new THREE.CylinderGeometry(0.035, 0.035, 2.4, 5), mat(COR_ALEM.corda), { pos: [s * (L + 0.55), 0.75, z], rot: [0, 0, s * 0.82], sombra: false }));
      g.add(malha(new THREE.ConeGeometry(0.12, 0.6, 5), pau, { pos: [s * (L + 1.35), 0.15, z] }));
    }
  }
  // o lampião numa forquilha, à direita de quem entra
  g.add(malha(new THREE.CylinderGeometry(0.08, 0.1, 2.3, 6), pau, { pos: [L + 0.9, 1.15, C / 2 + 1.9] }));
  g.add(malha(new THREE.CylinderGeometry(0.26, 0.3, 0.55, 8), mat(COR_ALEM.lampiao, { emissive: 0xffb63a, emissiveIntensity: 1 }), { pos: [L + 0.9, 2.45, C / 2 + 1.9], sombra: false }));
  g.add(malha(new THREE.ConeGeometry(0.36, 0.3, 8), mat(0x5c4a3a), { pos: [L + 0.9, 2.87, C / 2 + 1.9] }));
  return g;
}

/** A fogueira: roda de pedras, três troncos cruzados e o fogo do jogo. Com 3 tocos para sentar em volta. */
export function fogueira({ acesa = true } = {}) {
  const g = new THREE.Group();
  g.name = 'fogueira';
  const pedra = mat(COR_ALEM.pedra, { flatShading: true });
  for (let i = 0; i < 11; i += 1) {
    const a = (i / 11) * Math.PI * 2;
    g.add(malha(new THREE.DodecahedronGeometry(0.42, 0), pedra, { pos: [Math.cos(a) * 1.55, 0.14, Math.sin(a) * 1.55], esc: [1, 0.75, 0.9], rot: [0, a * 2.3, 0] }));
  }
  const tronco = mat(COR_ALEM.madeira);
  for (let i = 0; i < 3; i += 1) {
    g.add(malha(new THREE.CylinderGeometry(0.2, 0.22, 2.5, 7), tronco, { pos: [0, 0.4, 0], rot: [Math.PI / 2 - 0.28, 0, (i / 3) * Math.PI * 2, 'ZXY'] }));
  }
  if (acesa) {
    const f = fogo(0.95);
    f.position.y = -1.95; // o fogo do jogo nasce a 2,45 m, na altura do braseiro
    g.add(f);
  }
  for (const a of [0.35, 1.9, 3.3]) {
    g.add(malha(new THREE.CylinderGeometry(0.55, 0.6, 0.8, 9), mat(COR_ALEM.madeiraClara), { pos: [Math.cos(a) * 4, 0.4, Math.sin(a) * 4] }));
  }
  return g;
}

/** A Mesa do Mapa: tampo inclinado para ela, com as duas folhas, a tinta, a pena e uma lupa. */
export function mesaDoMapa({ feito = 0 } = {}) {
  const g = new THREE.Group();
  g.name = 'mesa-do-mapa';
  const mad = mat(COR_ALEM.madeira);
  for (const [x, z, h] of [[-2, -1.1, 2.3], [2, -1.1, 2.3], [-2, 1.1, 1.75], [2, 1.1, 1.75]]) {
    g.add(malha(new THREE.CylinderGeometry(0.16, 0.2, h, 7), mad, { pos: [x, h / 2, z] }));
  }
  const tampo = new THREE.Group();
  tampo.position.set(0, 2.05, 0);
  tampo.rotation.x = 0.26;
  tampo.add(malha(new THREE.BoxGeometry(5, 0.2, 3), mat(COR_ALEM.madeiraClara)));
  const folha = (x, corMar, ilhas) => {
    tampo.add(malha(new THREE.BoxGeometry(2.05, 0.05, 2.05), mat(COR_ALEM.papel), { pos: [x, 0.13, 0], sombra: false }));
    if (corMar) tampo.add(malha(new THREE.BoxGeometry(1.85, 0.02, 1.85), mat(corMar), { pos: [x, 0.17, 0], sombra: false }));
    for (const [ix, iz, r, cor] of ilhas) tampo.add(malha(new THREE.CylinderGeometry(r, r, 0.03, 9), mat(cor), { pos: [x + ix, 0.19, iz], sombra: false }));
  };
  folha(-1.08, 0x6cb7cf, [[0, 0.3, 0.21, 0x86cc5c], [-0.48, 0.1, 0.22, 0x4f9e4b], [0.03, -0.42, 0.22, 0x5f5250], [0.52, -0.31, 0.23, 0xf5f9ff], [0.54, 0.29, 0.19, 0xfff3d1], [-0.5, -0.42, 0.22, 0xdb7a4c]]);
  folha(1.08, null, feito > 0 ? [[-0.45, 0.02, 0.22, 0x8fcb62]] : []);
  tampo.add(malha(new THREE.CylinderGeometry(0.15, 0.18, 0.28, 8), mat(0x33475a), { pos: [2.3, 0.24, -1.1] }));
  tampo.add(malha(new THREE.ConeGeometry(0.08, 0.95, 5), mat(0xffffff), { pos: [2.34, 0.75, -1.1], rot: [0, 0, -0.3] }));
  tampo.add(malha(new THREE.TorusGeometry(0.24, 0.045, 6, 16), mat(0xc79a3c), { pos: [0.05, 0.16, 1.15], rot: [Math.PI / 2, 0, 0], sombra: false }));
  g.add(tampo);
  return g;
}

/** A bandeira do acampamento: o ponto que ela enxerga de longe, chegando pela névoa. */
export function bandeiraDoAcampamento() {
  const g = new THREE.Group();
  g.name = 'bandeira-do-acampamento';
  g.add(malha(new THREE.CylinderGeometry(0.1, 0.14, 7.5, 7), mat(COR_ALEM.madeira), { pos: [0, 3.75, 0] }));
  g.add(malha(new THREE.SphereGeometry(0.24, 10, 8), mat(COR.ouro), { pos: [0, 7.6, 0] }));
  const geo = new THREE.PlaneGeometry(2.8, 1.7, 8, 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i += 1) p.setZ(i, Math.sin((p.getX(i) + 1.4) * 1.9) * 0.18);
  geo.computeVertexNormals();
  g.add(malha(geo, mat(COR_ALEM.bandeira, { side: THREE.DoubleSide, emissive: 0x0b4a45, emissiveIntensity: 0.35 }), { pos: [1.5, 6.5, 0] }));
  g.add(malha(new THREE.CircleGeometry(0.42, 16), mat(0xffffff, { side: THREE.DoubleSide }), { pos: [1.5, 6.5, 0.24], sombra: false }));
  return g;
}
