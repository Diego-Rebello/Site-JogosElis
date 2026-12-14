// pecas-ilha.js — as peças novas da Ilha Misteriosa (só primitivas, como cena/pecas.js do jogo).
// O jogo copia este arquivo para Games/ilhas-dos-dragoes/cena/pecas-ilha.js trocando só os imports.
// Cada fábrica devolve um THREE.Group com a base em y = 0.

import * as THREE from 'three';
import { ESPECIES } from '../../../Games/ilhas-dos-dragoes/cena/dragao.js';
import {
  arvoreRedonda, mat, nuvem, ovo, palmeira, rocha, samambaia,
} from '../../../Games/ilhas-dos-dragoes/cena/pecas.js';

export const COR_PECAS = Object.freeze({
  vapor: 0xf4f1ee,
  pomes: 0xd9d2c3,
  espuma: 0xffffff,
  areiaMorna: 0x6b5a4e,
  bordaBercario: 0x2f2a2b,
  enxofre: 0xe8d25f,
  lago: 0x3fa9c9,
  placa: 0xfff3d1,
  terra: 0x5b4030, terraClara: 0x6e5038,
  folhaSeca: [0xb0763a, 0x8c5a2b, 0xc98f45, 0x9c6b2e, 0x7f9a3a],
  minhoca: 0xe58a9a,
  coco: 0x6b4423,
  fruta: 0xff7a3d,
});

/** Vapor: branco que não escurece do lado da sombra (emissive) e liso, para não parecer pedra. */
function vapor(opacidade = 0.55) {
  return new THREE.MeshStandardMaterial({
    color: COR_PECAS.vapor, emissive: 0xb8b4b0, emissiveIntensity: 0.55, roughness: 1,
    transparent: true, opacity: opacidade, depthWrite: false,
  });
}

/** Coluna de vapor: `n` nuvens empilhadas que alargam ao subir (erupção no mar, cratera, fumarola). */
export function colunaDeVapor({ altura = 40, largura = 6, n = 7, opacidade = 0.55, semente = 3 } = {}) {
  const g = new THREE.Group();
  g.name = 'coluna-de-vapor';
  const m = vapor(opacidade);
  for (let i = 0; i < n; i += 1) {
    const u = i / Math.max(1, n - 1);
    const f = nuvem(semente + i);
    // renderOrder: a água do jogo é transparente; sem isto ela é desenhada por cima do vapor
    // (que não escreve profundidade) e a coluna some abaixo da linha do horizonte.
    f.traverse((o) => { if (o.isMesh) { o.material = m; o.renderOrder = 5; } });
    const e = (largura / 8) * (0.55 + u * 1.1);
    f.scale.set(e, e * 0.8, e);
    f.position.set(Math.sin(i * 1.7) * largura * 0.15 + u * largura * 0.6, u * altura, Math.cos(i * 2.3) * largura * 0.12);
    f.rotation.y = i * 0.9;
    g.add(f);
  }
  return g;
}

/** O mar fervendo do prólogo: bolhas brancas, um anel de espuma e pedras-pomes boiando. */
export function marFervendo(raio = 26) {
  const g = new THREE.Group();
  g.name = 'mar-fervendo';
  const espuma = new THREE.MeshStandardMaterial({ color: COR_PECAS.espuma, roughness: 0.6, transparent: true, opacity: 0.85 });
  const bolha = new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  for (let i = 0; i < 70; i += 1) {
    const a = i * 2.399;
    const r = raio * Math.sqrt((i + 0.5) / 70);
    const b = new THREE.Mesh(bolha, espuma);
    const e = 0.5 + ((i * 37) % 10) / 10 * 1.3;
    b.scale.set(e, e * 0.55, e);
    b.position.set(Math.cos(a) * r, 0.05, Math.sin(a) * r);
    g.add(b);
  }
  const anel = new THREE.Mesh(new THREE.RingGeometry(raio * 0.92, raio * 1.12, 48), new THREE.MeshStandardMaterial({
    color: 0xcff6ff, roughness: 0.7, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false,
  }));
  anel.rotation.x = -Math.PI / 2;
  anel.position.y = 0.08;
  g.add(anel);
  for (let i = 0; i < 9; i += 1) {
    const a = i * 1.31 + 0.4;
    const r = raio * (1.15 + (i % 3) * 0.18);
    const p = rocha(COR_PECAS.pomes);
    p.scale.setScalar(0.5 + (i % 4) * 0.18);
    p.position.set(Math.cos(a) * r, -0.15, Math.sin(a) * r);
    p.rotation.y = i;
    g.add(p);
  }
  const coluna = colunaDeVapor({ altura: 46, largura: 14, n: 8, opacidade: 0.6 });
  g.add(coluna);
  return g;
}

/** Um disco irregular deitado no chão, que acompanha o relevo: relevo(dx, dz) → altura relativa ao centro. */
export function discoNoChao(raio, lados, cor, relevo, { acima = 0.06, irregular = 0, semente = 0 } = {}) {
  const geo = new THREE.CircleGeometry(raio, lados);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const k = i === 0 ? 1 : 1 - irregular + irregular * Math.abs(Math.sin(i * 2.7 + semente));
    const x = pos.getX(i) * k;
    const z = pos.getZ(i) * k;
    pos.setXYZ(i, x, relevo(x, z) + acima, z);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat(cor, { roughness: 1 }));
}

/**
 * Fumarola: crosta de enxofre, um buraco escuro e um fiapo de vapor.
 * A crosta fica aqui (e não na cor do chão): no chão ela viraria triângulos amarelos vistos de longe.
 * relevo(dx, dz): altura do chão em volta, relativa ao centro (a fumarola fica em encosta).
 */
export function fumarola(semente = 1, relevo = () => 0) {
  const g = new THREE.Group();
  g.name = 'fumarola';
  g.add(discoNoChao(1.9, 11, 0xeadf8f, relevo, { acima: 0.05, irregular: 0.3, semente }));
  g.add(discoNoChao(0.7, 12, 0x1c1819, relevo, { acima: 0.08 }));
  const borda = mat(0xd9cf9a, { flatShading: true, roughness: 0.9 });
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + semente;
    const x = Math.cos(a) * 0.95;
    const z = Math.sin(a) * 0.95;
    const p = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3, 0), borda);
    p.scale.set(1, 0.5, 0.8);
    p.position.set(x, relevo(x, z) + 0.06, z);
    p.rotation.y = a;
    g.add(p);
  }
  const fiapo = colunaDeVapor({ altura: 7, largura: 2.4, n: 7, opacidade: 0.38, semente: semente * 3 });
  fiapo.position.y = relevo(0, 0);
  g.add(fiapo);
  return g;
}

/** O ovo de cada amigo: a casca na cor da barriga da espécie e as pintas na cor do corpo. */
export function ovoDaEspecie(especie, tamanho = 1) {
  const e = ESPECIES[especie];
  const o = ovo(e.barriga, e.corpo, tamanho);
  o.name = `ovo-${especie}`;
  return o;
}

/** A ordem dos ovos no berçário: igual à dos poleiros do Santuário. */
export const ORDEM_DOS_OVOS = Object.freeze(['folha', 'brasa', 'gelo', 'agua', 'cristal', 'nuvem', 'lua']);

/**
 * O berçário: uma cova rasa de areia morna com borda de pedrinhas pretas e os ovos num arco.
 * `ovos`: ids das espécies cujos ovos ainda estão lá (os que chocaram saem). `pronto`: ids com o sinal aceso.
 * `giro`: para onde abre o arco (o lado do mar), em rotation.y. `relevo(dx, dz)`: o chão em volta,
 * relativo ao centro — a praia tem caimento, e uma cova chata ficaria meio enterrada.
 * O grupo NÃO deve ser girado: o giro já está nas posições (o relevo é medido com x e z do mundo).
 */
export const RAIO_DO_BERCARIO = 4.2;
export function bercario({ ovos = ORDEM_DOS_OVOS, pronto = [], giro = 0, relevo = () => 0 } = {}) {
  const g = new THREE.Group();
  g.name = 'bercario';
  const R = RAIO_DO_BERCARIO;
  const girar = (x, z) => [x * Math.cos(giro) + z * Math.sin(giro), -x * Math.sin(giro) + z * Math.cos(giro)];
  g.add(discoNoChao(R, 32, COR_PECAS.areiaMorna, relevo, { acima: 0.07 }));
  const pedra = mat(COR_PECAS.bordaBercario, { flatShading: true });
  for (let i = 0; i < 26; i += 1) {
    const a = (i / 26) * Math.PI * 2;
    const x = Math.cos(a) * (R + 0.15);
    const z = Math.sin(a) * (R + 0.15);
    const p = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26 + (i % 3) * 0.06, 0), pedra);
    p.position.set(x, relevo(x, z) + 0.1, z);
    p.rotation.set(i, i * 0.7, 0);
    g.add(p);
  }
  const brilho = new THREE.MeshBasicMaterial({ color: 0xfff6c0, transparent: true, opacity: 0.9, depthWrite: false });
  ORDEM_DOS_OVOS.forEach((especie, i) => {
    if (!ovos.includes(especie)) return;
    const a = Math.PI * (0.1 + (i / (ORDEM_DOS_OVOS.length - 1)) * 0.8);
    const [x, z] = girar(Math.cos(a) * R * 0.68, -Math.sin(a) * R * 0.68 + 0.5);
    const o = ovoDaEspecie(especie, 0.9);
    o.position.set(x, relevo(x, z) - 0.06, z); // meio enterrado na areia, como o maleo faz
    o.rotation.set(0.12 * Math.sin(i * 2), i * 0.8, 0.1 * Math.cos(i));
    g.add(o);
    if (pronto.includes(especie)) {
      const halo = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.8, 24), brilho);
      halo.rotation.x = -Math.PI / 2;
      halo.position.set(x, relevo(x, z) + 0.12, z);
      g.add(halo);
    }
  });
  return g;
}

/** O lago da cratera (fase 2): um disco de água com a borda clara. */
export function lagoDaCratera(raio) {
  const g = new THREE.Group();
  g.name = 'lago-da-cratera';
  const agua = new THREE.Mesh(new THREE.CircleGeometry(raio, 40), new THREE.MeshStandardMaterial({
    color: COR_PECAS.lago, roughness: 0.15, metalness: 0.05, transparent: true, opacity: 0.88,
  }));
  agua.rotation.x = -Math.PI / 2;
  g.add(agua);
  const beira = new THREE.Mesh(new THREE.RingGeometry(raio * 0.93, raio * 1.02, 40), new THREE.MeshBasicMaterial({
    color: 0xd9fbff, transparent: true, opacity: 0.6, depthWrite: false,
  }));
  beira.rotation.x = -Math.PI / 2;
  beira.position.y = 0.02;
  g.add(beira);
  return g;
}

/**
 * Nuvem de chuva (cap. 2): a nuvem do jogo em cinza, com riscos de chuva caindo `altura` metros.
 * Os riscos são uma só LineSegments (1 chamada). No jogo, eles descem com o tempo (uTempo no shader
 * ou a posição y do grupo de riscos em módulo de 3 m).
 */
export function nuvemDeChuva(semente = 0, { altura = 30, largura = 14, riscos = 260 } = {}) {
  const g = new THREE.Group();
  g.name = 'nuvem-de-chuva';
  const n = nuvem(semente + 4);
  const cinza = mat(0x9aa4b0, { flatShading: true, roughness: 1, emissive: 0x4a525c, emissiveIntensity: 0.35 });
  n.traverse((o) => { if (o.isMesh) o.material = cinza; });
  n.scale.setScalar(largura / 16);
  g.add(n);
  const pos = new Float32Array(riscos * 6);
  for (let i = 0; i < riscos; i += 1) {
    const a = i * 2.399;
    const r = largura * 0.55 * Math.sqrt((i + 0.5) / riscos);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = -2 - ((i * 7.31) % 1) * altura;
    pos.set([x, y, z, x - 0.15, y - 2.4, z], i * 6);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const chuva = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xd6ecff, transparent: true, opacity: 0.7 }));
  chuva.renderOrder = 5;
  g.add(chuva);
  return g;
}

// ---------------------------------------------------------------------------------------------
// Capítulo 3 (terra e sementes): as peças pequenas. Todas com a base em y = 0.
// ---------------------------------------------------------------------------------------------

/** O círculo de pedras que marca onde ela solta as folhas (2 no Passeio, 3 nos outros níveis). */
export function circuloDePedras(raio = 2.6, relevo = () => 0) {
  const g = new THREE.Group();
  g.name = 'circulo-de-pedras';
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2;
    const x = Math.cos(a) * raio;
    const z = Math.sin(a) * raio;
    const p = rocha(0x8a8584);
    p.scale.setScalar(0.12 + (i % 3) * 0.03);
    p.position.set(x, relevo(x, z), z);
    p.rotation.y = i * 1.3;
    g.add(p);
  }
  return g;
}

/** Um monte de folhas secas (o que ela carrega da Floresta e solta no círculo). */
export function monteDeFolhas(tamanho = 1) {
  const g = new THREE.Group();
  g.name = 'monte-de-folhas';
  for (let i = 0; i < 16; i += 1) {
    const a = i * 2.399;
    const r = 0.75 * Math.sqrt((i + 0.5) / 16) * tamanho;
    const f = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32 * tamanho, 0), mat(COR_PECAS.folhaSeca[i % 5], { flatShading: true }));
    f.scale.set(1, 0.32, 0.7);
    f.position.set(Math.cos(a) * r, (0.12 + (1 - r / tamanho) * 0.45) * tamanho, Math.sin(a) * r);
    f.rotation.set(i * 0.7, i, i * 0.3);
    g.add(f);
  }
  return g;
}

/** Minhoca: 5 bolinhas cor-de-rosa num arco, meio enterrada. */
export function minhoca() {
  const g = new THREE.Group();
  g.name = 'minhoca';
  const m = mat(COR_PECAS.minhoca, { roughness: 0.6 });
  for (let i = 0; i < 5; i += 1) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), m);
    b.position.set(i * 0.11 - 0.22, 0.03 + Math.sin(i * 0.9) * 0.06, Math.sin(i * 1.4) * 0.05);
    g.add(b);
  }
  return g;
}

/** Terra nova (na manhã depois das folhas): disco de terra escura que acompanha o chão, com minhocas. */
export function terraNova(raio = 2.8, relevo = () => 0) {
  const g = new THREE.Group();
  g.name = 'terra-nova';
  g.add(discoNoChao(raio, 18, COR_PECAS.terra, relevo, { acima: 0.06, irregular: 0.18, semente: 3 }));
  g.add(discoNoChao(raio * 0.55, 12, COR_PECAS.terraClara, relevo, { acima: 0.08, irregular: 0.25, semente: 7 }));
  [[0.9, 0.4], [-1.1, -0.6]].forEach(([x, z], i) => {
    const m = minhoca();
    m.position.set(x, relevo(x, z) + 0.06, z);
    m.rotation.y = i * 2.1;
    g.add(m);
  });
  return g;
}

/** A muda que ela planta (cap. 3): coqueiro, árvore ou samambaia, pequenininha. */
export function muda(tipo = 'arvore') {
  const g = new THREE.Group();
  g.name = `muda-${tipo}`;
  const p = tipo === 'coqueiro' ? palmeira() : tipo === 'samambaia' ? samambaia() : arvoreRedonda(0x78c95b);
  p.scale.multiplyScalar(tipo === 'samambaia' ? 0.55 : 0.16);
  g.add(p);
  return g;
}

/** O coco (semente que viaja pela água). */
/** O coco (semente que viaja pela água): 0,6 m, maior que o de verdade para ler de longe. `boiando` põe o anel de espuma. */
export function coco({ boiando = false } = {}) {
  const g = new THREE.Group();
  g.name = 'coco';
  const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 1), mat(COR_PECAS.coco, { flatShading: true, roughness: 0.9 }));
  c.scale.set(1.7, 1.45, 1.95);
  c.position.y = 0.45;
  g.add(c);
  if (boiando) {
    const anel = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.5, 20), new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false,
    }));
    anel.rotation.x = -Math.PI / 2;
    anel.position.y = 0.5;
    anel.renderOrder = 6;
    g.add(anel);
  }
  return g;
}

/** A fruta que o tucano segue (cap. 3, a semente que viaja dentro do bicho). */
export function fruta() {
  const g = new THREE.Group();
  g.name = 'fruta';
  const f = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 9), mat(COR_PECAS.fruta, { roughness: 0.45 }));
  f.position.y = 0.22;
  g.add(f);
  const folha = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 5), mat(0x4f9a46));
  folha.position.set(0.06, 0.48, 0);
  folha.rotation.z = -0.6;
  g.add(folha);
  return g;
}

/**
 * A correnteza de espuma que leva o coco até a praia: setinhas de espuma (em V) apontando para a
 * praia, ao longo de `comprimento` metros no eixo −z do grupo (gire o grupo para mirar a praia).
 */
export function correnteza(comprimento = 60, largura = 7) {
  const g = new THREE.Group();
  g.name = 'correnteza';
  // uma faixa de água mais clara e, em cima, setas de espuma em V apontando para a praia
  const faixa = new THREE.Mesh(new THREE.PlaneGeometry(largura, comprimento), new THREE.MeshBasicMaterial({
    color: 0x8fe3ea, transparent: true, opacity: 0.25, depthWrite: false,
  }));
  faixa.rotation.x = -Math.PI / 2;
  faixa.position.set(0, 0.4, -comprimento / 2); // acima das cristas das ondinhas (±0,3 m)
  faixa.renderOrder = 5;
  g.add(faixa);
  const espuma = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false });
  const traco = new THREE.PlaneGeometry(0.7, 3.6);
  for (let k = 0; k * 4.5 < comprimento - 2; k += 1) {
    for (const lado of [-1, 1]) {
      const t = new THREE.Mesh(traco, espuma);
      t.rotation.set(-Math.PI / 2, 0, lado * 0.7);
      t.position.set(lado * 1.1, 0.45, -k * 4.5 - 1.5);
      t.renderOrder = 6;
      g.add(t);
    }
  }
  return g;
}

/** Sementes de dente-de-leão voando (a nuvenzinha que ela sopra com a Rajada). */
export function sementesNoVento(n = 36, espalho = 3) {
  const g = new THREE.Group();
  g.name = 'sementes-no-vento';
  const pluma = mat(0xfffdf5, { emissive: 0xffffff, emissiveIntensity: 0.25 });
  const geo = new THREE.SphereGeometry(0.06, 6, 4);
  for (let i = 0; i < n; i += 1) {
    const s = new THREE.Mesh(geo, pluma);
    s.position.set(Math.sin(i * 2.1) * espalho, Math.cos(i * 1.3) * espalho * 0.4, Math.sin(i * 0.7 + 1) * espalho);
    g.add(s);
  }
  return g;
}
