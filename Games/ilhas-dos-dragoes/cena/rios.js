// rios.js — o que desce a encosta: a geleira, o riacho e o rio de lava do Monte Brasa e a cachoeira
// dos Picos.
//
// Este arquivo é igual na referência e no jogo (Games/ilhas-dos-dragoes/cena/rios.js): por isso
// não importa mundo.js. Quem chama passa `alturaDoTerreno` e o caminho (`RIOS`, de mundo.js).

import * as THREE from 'three';

const LADO_DA_MALHA = 4;

/** Altura do chão como ele é desenhado (malha de 4 m), para a fita nunca afundar num triângulo. */
export function alturaDaMalha(alturaDoTerreno, x, z) {
  const x0 = Math.floor(x / LADO_DA_MALHA) * LADO_DA_MALHA;
  const z0 = Math.floor(z / LADO_DA_MALHA) * LADO_DA_MALHA;
  const u = (x - x0) / LADO_DA_MALHA;
  const v = (z - z0) / LADO_DA_MALHA;
  const a = alturaDoTerreno(x0, z0);
  const b = alturaDoTerreno(x0 + LADO_DA_MALHA, z0);
  const c = alturaDoTerreno(x0, z0 + LADO_DA_MALHA);
  const d = alturaDoTerreno(x0 + LADO_DA_MALHA, z0 + LADO_DA_MALHA);
  const diag1 = u > v ? a + (b - a) * u + (d - b) * v : a + (c - a) * v + (d - c) * u;
  const diag2 = u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  return Math.max(diag1, diag2);
}

/** Seções do caminho, de cima para baixo: centro, lado (vetor unitário) e meia largura. */
function secoesDoCaminho({ pontos, larguras }, passo) {
  const curva = new THREE.CatmullRomCurve3(
    pontos.map(([x, z], i) => new THREE.Vector3(x, larguras[i], z)),
    false,
    'centripetal',
  );
  const total = Math.max(2, Math.round(curva.getLength() / passo));
  const secoes = [];
  for (let i = 0; i <= total; i += 1) {
    const t = i / total;
    const p = curva.getPointAt(t);
    const d = curva.getTangentAt(t);
    const n = Math.hypot(d.x, d.z) || 1;
    secoes.push({ t, x: p.x, z: p.z, largura: p.y, ladoX: -d.z / n, ladoZ: d.x / n });
  }
  return secoes;
}

function malhaDeTriangulos(triangulos, material) {
  const pos = new Float32Array(triangulos.length * 9);
  const cor = new Float32Array(triangulos.length * 9);
  triangulos.forEach(({ pontos, cor: c }, i) => {
    pontos.forEach((p, k) => {
      pos.set(p, i * 9 + k * 3);
      cor.set([c.r, c.g, c.b], i * 9 + k * 3);
    });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(cor, 3));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return new THREE.Mesh(g, material);
}

/**
 * Monta a fita em coordenadas do mundo. `perfil(o, i)` devolve a altura acima do chão para
 * `o` em [−1, 1] (margem a margem) na seção `i`; `corDe(o, i, total)` devolve a cor da faixa.
 */
function montarFita(caminho, alturaDoTerreno, { passo, fatias, perfil, corDe, material }) {
  const secoes = secoesDoCaminho(caminho, passo);
  const grade = secoes.map((s, i) => Array.from({ length: fatias + 1 }, (_, k) => {
    const o = (k / fatias) * 2 - 1;
    const x = s.x + s.ladoX * o * s.largura;
    const z = s.z + s.ladoZ * o * s.largura;
    return [x, alturaDaMalha(alturaDoTerreno, x, z) + perfil(o, i, secoes.length - 1), z];
  }));
  const tris = [];
  for (let i = 0; i < secoes.length - 1; i += 1) {
    for (let k = 0; k < fatias; k += 1) {
      const o = ((k + 0.5) / fatias) * 2 - 1;
      const c = corDe(o, i, secoes.length - 1);
      const [a, b] = [grade[i][k], grade[i][k + 1]];
      const [d, e] = [grade[i + 1][k], grade[i + 1][k + 1]];
      // o lado cresce para a direita de quem desce: esta ordem deixa as faces viradas para cima
      tris.push({ pontos: [a, b, e], cor: c }, { pontos: [a, e, d], cor: c });
    }
  }
  return { malha: malhaDeTriangulos(tris, material), secoes };
}

/** A geleira: língua de gelo grossa, com gretas azuis atravessadas e a frente quebrada em blocos. */
export function criarGeleira(caminho, alturaDoTerreno) {
  const g = new THREE.Group();
  const claro = new THREE.Color(0xe6f6ff);
  const medio = new THREE.Color(0xb5e0fa);
  const greta = new THREE.Color(0x56a9e0);
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true, flatShading: true, roughness: 0.22, emissive: 0x3a86b8, emissiveIntensity: 0.12,
  });
  const ehGreta = i => i % 4 === 2;
  const { malha, secoes } = montarFita(caminho, alturaDoTerreno, {
    passo: 2.6,
    fatias: 8,
    material,
    perfil: (o, i, n) => {
      const ponta = Math.min(1, (i + 0.4) / 3) * Math.min(1, (n - i + 0.7) / 1.4);
      const domo = Math.sqrt(Math.max(0, 1 - o * o));
      const altura = 2.6 * domo * ponta - (ehGreta(i) ? 1.1 * domo : 0);
      return Math.abs(o) > 0.99 ? -0.7 : altura + Math.sin(i * 2.3 + o * 5) * 0.22 * domo;
    },
    corDe: (o, i) => {
      if (ehGreta(i) || ehGreta(i + 1)) return greta.clone().lerp(medio, Math.abs(o) * 0.6);
      // faixas compridas no sentido da descida, como as listras de uma geleira de verdade
      const faixa = Math.round((o + 1) * 4) % 3;
      return claro.clone().lerp(medio, faixa === 1 ? 0.9 : 0.15 + (i % 2) * 0.12);
    },
  });
  malha.castShadow = true;
  malha.receiveShadow = true;
  g.add(malha);

  // Blocos soltos na frente (a ponta de baixo, onde a geleira se quebra) e pontas de gelo na margem.
  const gelo = new THREE.MeshStandardMaterial({ color: 0xa9dcfa, flatShading: true, roughness: 0.2, emissive: 0x3a86b8, emissiveIntensity: 0.15 });
  const bloco = new THREE.DodecahedronGeometry(1, 0);
  const ponta = new THREE.ConeGeometry(1, 1, 6);
  const por = (geo, x, z, y, esc, rot) => {
    const m = new THREE.Mesh(geo, gelo);
    m.position.set(x, alturaDaMalha(alturaDoTerreno, x, z) + y, z);
    m.scale.set(...esc);
    m.rotation.set(...rot);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  };
  const fim = secoes[secoes.length - 1];
  for (const [o, frente, t] of [[-0.9, 1.6, 1.3], [-0.3, 2.6, 0.9], [0.35, 1.9, 1.5], [0.95, 3, 0.8], [0, 4.6, 0.6]]) {
    const x = fim.x + fim.ladoX * o * fim.largura + fim.ladoZ * frente;
    const z = fim.z + fim.ladoZ * o * fim.largura - fim.ladoX * frente;
    por(bloco, x, z, t * 0.4, [t * 1.2, t * 0.9, t], [o, t * 3, 0.2]);
  }
  for (let i = 5; i < secoes.length - 3; i += 5) {
    const s = secoes[i];
    const lado = i % 2 === 0 ? 1.04 : -1.04;
    const alto = 2.4 + (i % 3) * 0.8;
    por(ponta, s.x + s.ladoX * lado * s.largura, s.z + s.ladoZ * lado * s.largura, alto * 0.4, [0.8, alto, 0.8], [0.1, i, lado * 0.12]);
  }
  return g;
}

/** O riacho: água clara em degraus, pedras molhadas nas margens e uma poça no meio do caminho. */
export function criarRiacho(caminho, alturaDoTerreno) {
  const g = new THREE.Group();
  const agua = new THREE.Color(0x6fd0ee);
  const espuma = new THREE.Color(0xd9f6ff);
  const { malha, secoes } = montarFita(caminho, alturaDoTerreno, {
    passo: 1.5,
    fatias: 4,
    material: new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.12 }),
    perfil: o => (Math.abs(o) > 0.99 ? -0.15 : 0.16),
    corDe: (o, i) => ((i * 2 + Math.round(o * 2)) % 5 === 0 ? espuma : agua),
  });
  malha.receiveShadow = true;
  g.add(malha);

  const pedra = new THREE.MeshStandardMaterial({ color: 0x5d6468, flatShading: true, roughness: 0.6 });
  const geoPedra = new THREE.DodecahedronGeometry(1, 0);
  const meio = Math.round(secoes.length * 0.5);
  for (let i = 1; i < secoes.length - 2; i += 2) {
    const s = secoes[i];
    const lado = (i >> 1) % 2 === 0 ? 1.15 : -1.15;
    const t = 0.35 + ((i * 7) % 5) * 0.09;
    const x = s.x + s.ladoX * lado * s.largura;
    const z = s.z + s.ladoZ * lado * s.largura;
    const m = new THREE.Mesh(geoPedra, pedra);
    m.position.set(x, alturaDaMalha(alturaDoTerreno, x, z) + t * 0.25, z);
    m.scale.set(t * 1.2, t * 0.8, t);
    m.rotation.set(i, i * 1.3, 0);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }
  g.userData.meio = secoes[meio];
  return g;
}

/**
 * O rio de lava do Monte Brasa (D1). Com `ponte`, faz só o trecho esfriado: rocha escura e grossa,
 * mais larga que a lava, de margem a margem.
 */
export function criarRioDeLava(caminho, alturaDoTerreno, { ponte = false } = {}) {
  const tons = (ponte ? [0x4a434a, 0x5f575e, 0x3a343a] : [0xff5a10, 0xff8a1f, 0xffc23d]).map(c => new THREE.Color(c));
  const { malha } = montarFita(caminho, alturaDoTerreno, {
    passo: 1.5,
    fatias: 6,
    material: ponte
      ? new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 })
      : new THREE.MeshBasicMaterial({ vertexColors: true }),
    perfil: (o, i) => {
      if (Math.abs(o) > 0.99) return -0.6;
      return ponte ? 0.75 + ((i * 7 + Math.round(o * 3)) % 3) * 0.12 : 0.35 - o * o * 0.2;
    },
    corDe: (o, i) => {
      if (ponte) return tons[(i * 2 + Math.round(o * 3) + 6) % 3];
      // a lava é mais clara no meio e escurece na margem, onde já começa a esfriar
      return Math.abs(o) > 0.8 ? new THREE.Color(0x8c2a0c) : tons[(i * 2 + Math.round(o * 4) + 8) % 5 === 0 ? 2 : (i + Math.round(o * 2) + 4) % 2];
    },
  });
  return malha;
}

/** Listras verticais de água e espuma, feitas aqui mesmo: correndo, parecem a água caindo. */
function texturaDaQueda() {
  const L = 8;
  const A = 64;
  const tons = [0x57c1e8, 0x7fd6f2, 0xa9e8fa, 0xf2fcff].map(c => new THREE.Color(c));
  const dados = new Uint8Array(L * A * 4);
  for (let y = 0; y < A; y += 1) {
    for (let x = 0; x < L; x += 1) {
      const onda = (y + x * 23 + ((x * x * 7) % 11) * 5) % 32;
      const c = tons[onda < 10 ? 0 : (onda < 19 ? 1 : (onda < 27 ? 2 : 3))].clone().convertLinearToSRGB();
      dados.set([c.r * 255, c.g * 255, c.b * 255, 255], (y * L + x) * 4);
    }
  }
  const t = new THREE.DataTexture(dados, L, A);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/**
 * A cachoeira: água que cai pelo paredão e, congelada, uma escada de gelo. Devolve o grupo com
 * `userData.agua` e `userData.escada` (uma de cada vez aparece) e `userData.correr(t)`.
 */
export function criarCachoeira(caminho, alturaDoTerreno) {
  const g = new THREE.Group();
  const FATIAS = 6;
  const secoes = secoesDoCaminho(caminho, 0.9);
  const pos = [];
  const uv = [];
  const indices = [];
  let descida = 0;
  secoes.forEach((s, i) => {
    const yMeio = alturaDaMalha(alturaDoTerreno, s.x, s.z);
    if (i > 0) {
      const a = secoes[i - 1];
      descida += Math.hypot(s.x - a.x, s.z - a.z, yMeio - a.y);
    }
    s.y = yMeio;
    const yDe = o => alturaDaMalha(alturaDoTerreno, s.x + s.ladoX * o * s.largura, s.z + s.ladoZ * o * s.largura);
    const [yEsq, yDir] = [yDe(-1), yDe(1)];
    for (let k = 0; k <= FATIAS; k += 1) {
      const o = (k / FATIAS) * 2 - 1;
      const x = s.x + s.ladoX * o * s.largura;
      const z = s.z + s.ladoZ * o * s.largura;
      // o meio fica mais alto que a margem, como um lençol de água grosso
      // e nunca dobra para dentro de uma fenda da pedra
      const reto = yEsq + (yDir - yEsq) * (k / FATIAS);
      const grossura = i === secoes.length - 1 ? 0.1 : 1.15 - 0.9 * o * o;
      pos.push(x, Math.max(reto, yDe(o)) + grossura, z);
      uv.push(k / FATIAS, descida / 14);
    }
    if (i > 0) {
      for (let k = 0; k < FATIAS; k += 1) {
        const a = (i - 1) * (FATIAS + 1) + k;
        const d = a + FATIAS + 1;
        indices.push(a, a + 1, d + 1, a, d + 1, d);
      }
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mapa = texturaDaQueda();
  const agua = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    // o paredão fica na sombra quase o dia todo: a água traz um pouco de luz própria
    map: mapa, emissiveMap: mapa, emissive: 0xffffff, emissiveIntensity: 0.4, roughness: 0.25, side: THREE.DoubleSide,
  }));
  agua.receiveShadow = true;

  const cor = c => new THREE.MeshStandardMaterial({
    color: c, flatShading: true, roughness: 0.2, emissive: 0x5fa8d4, emissiveIntensity: 0.42,
  });
  const geloClaro = cor(0xe2f5ff);
  const geloAzul = cor(0xa4d9f7);
  const branco = cor(0xf4fcff);
  const caixa = new THREE.BoxGeometry(1, 1, 1);
  const escada = new THREE.Group();
  const degraus = secoesDoCaminho(caminho, 1.5);
  for (let i = 0; i < degraus.length - 1; i += 1) {
    const a = degraus[i];
    const b = degraus[i + 1];
    const yA = alturaDaMalha(alturaDoTerreno, a.x, a.z);
    const yB = alturaDaMalha(alturaDoTerreno, b.x, b.z);
    const alto = Math.max(0.5, yA - yB) + 1.4;
    const m = new THREE.Mesh(caixa, i % 2 ? geloAzul : geloClaro);
    m.scale.set(a.largura * 2.1, alto, Math.hypot(b.x - a.x, b.z - a.z) * 1.35);
    m.position.set((a.x + b.x) / 2, Math.max(yA, yB) + 0.9 - alto / 2, (a.z + b.z) / 2);
    m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    escada.add(m);
  }

  const espuma = new THREE.Group();
  const fim = secoes[secoes.length - 1];
  for (const [o, t] of [[-1, 0.8], [-0.55, 1.15], [-0.05, 1.35], [0.45, 1.1], [0.95, 0.85]]) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), branco);
    const x = fim.x + fim.ladoX * o * fim.largura;
    const z = fim.z + fim.ladoZ * o * fim.largura;
    m.position.set(x, alturaDaMalha(alturaDoTerreno, x, z) + t * 0.2, z);
    m.scale.set(t * 1.2, t * 0.7, t);
    m.rotation.set(o, t * 5, 0.2);
    espuma.add(m);
  }
  g.add(agua, escada, espuma);
  g.userData = {
    agua,
    escada,
    espuma,
    correr: (t) => { mapa.offset.y = -(t * 0.55) % 1; },
  };
  return g;
}
