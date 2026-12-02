// dragao.js — o dragão paramétrico (montado só com primitivas do three.js) com juntarDragao().
// Mantém exatamente as formas, proporções, cores e aplicarPose da referência.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const ESPECIES = Object.freeze({
  elis: {
    nome: 'Seu dragão', corpo: 0x3fb7b0, barriga: 0xffe6b0, asa: 0xff8f7e, detalhe: 0xffcf4d,
    olho: 0xf2a23a, chifre: 'curvo', ponta: 'lanca', asaForma: 'morcego',
  },
  folha: {
    nome: 'Dragão-folha', corpo: 0x5fbf4f, barriga: 0xdaf2a4, asa: 0x2f9446, detalhe: 0x8a5a33,
    olho: 0xffd23f, chifre: 'galho', ponta: 'folha', asaForma: 'folha',
  },
  brasa: {
    nome: 'Dragão-brasa', corpo: 0xe5553a, barriga: 0xffc23d, asa: 0x9a2b2b, detalhe: 0x3a2a2a,
    olho: 0xfff07a, chifre: 'curvo', ponta: 'chama', asaForma: 'morcego', brilhoBarriga: 0.55,
  },
  gelo: {
    nome: 'Dragão-gelo', corpo: 0x9fd6fb, barriga: 0xf6fbff, asa: 0xd9f3ff, detalhe: 0xe9f8ff,
    olho: 0x3a7bd5, chifre: 'cristal', ponta: 'floco', asaForma: 'morcego',
  },
  agua: {
    nome: 'Dragão-d’água', corpo: 0x2b8fb9, barriga: 0xc3f0e6, asa: 0x5ad3d6, detalhe: 0x1d6f93,
    olho: 0xffe07a, chifre: 'bigode', ponta: 'nadadeira', asaForma: 'nadadeira',
  },
  cristal: {
    nome: 'Dragão-cristal', corpo: 0xa49bd8, barriga: 0xeee8ff, asa: 0x6e62b8, detalhe: 0xff8fd0,
    olho: 0x7a3cc2, chifre: 'cristal', ponta: 'cristal', asaForma: 'morcego', cristaisNasCostas: true,
  },
  nuvem: {
    nome: 'Dragão-nuvem', corpo: 0xf5f6ff, barriga: 0xe2dcff, asa: 0xffffff, detalhe: 0xb9b3f0,
    olho: 0x6aa8ff, chifre: 'curto', ponta: 'nuvem', asaForma: 'nuvem',
  },
  lua: {
    nome: 'Dragão-lua', corpo: 0x2c3f86, barriga: 0x8fa2e6, asa: 0x1c2658, detalhe: 0xdfe6ff,
    olho: 0xfff3a6, chifre: 'lua', ponta: 'estrela', asaForma: 'morcego', pintasQueBrilham: true,
  },
});

export const PALETA = Object.freeze([
  0x3fb7b0, 0x2b8fb9, 0x5b6ee1, 0x8e6cf0, 0xd45fd0, 0xff7aa8,
  0xe5553a, 0xff9f45, 0xffcf4d, 0x7ccf5a, 0xf5f6ff, 0x4a4f63,
]);

const mix = (a, b, t) => a + (b - a) * t;

export function proporcoes(idade = 0.5) {
  const a = Math.min(1, Math.max(0, idade));
  return {
    escala: mix(0.78, 1.35, a),
    cabeca: mix(0.6, 0.47, a),
    olho: mix(0.21, 0.15, a),
    corpoLarg: mix(0.5, 0.56, a),
    corpoAlt: mix(0.5, 0.54, a),
    corpoComp: mix(0.6, 0.95, a),
    pescoco: Math.round(mix(1, 3, a)),
    pescocoPasso: mix(0.26, 0.3, a),
    cauda: mix(1.15, 2.5, a),
    caudaRaio: mix(0.28, 0.34, a),
    asa: mix(1.2, 2.6, a),
    perna: mix(0.36, 0.55, a),
    chifre: mix(0.22, 0.62, a),
  };
}

const GEO = {
  esfera: new THREE.SphereGeometry(1, 24, 16),
  esferaMedia: new THREE.SphereGeometry(1, 18, 12),
  esferaBaixa: new THREE.SphereGeometry(1, 12, 8),
  cone: new THREE.ConeGeometry(1, 1, 10),
  cilindro: new THREE.CylinderGeometry(1, 1, 1, 10),
  octa: new THREE.OctahedronGeometry(1, 0),
  caixa: new THREE.BoxGeometry(1, 1, 1),
  toro: new THREE.TorusGeometry(1, 0.24, 8, 20),
};

function mat(cor, extra = {}) {
  return new THREE.MeshStandardMaterial({ color: cor, roughness: 0.62, metalness: 0, ...extra });
}

function malha(geo, material, { pos = [0, 0, 0], esc = [1, 1, 1], rot = [0, 0, 0], sombra = true } = {}) {
  let g = geo;
  if (geo === GEO.esfera) {
    const maior = Math.max(Math.abs(esc[0]), Math.abs(esc[1]), Math.abs(esc[2]));
    if (maior < 0.35) g = GEO.esferaBaixa;
    else if (maior < 0.56) g = GEO.esferaMedia;
  }
  const m = new THREE.Mesh(g, material);
  m.position.set(...pos);
  m.scale.set(...esc);
  m.rotation.set(...rot);
  m.castShadow = sombra;
  m.receiveShadow = false;
  return m;
}

function tuboAfinado(pontos, raioIni, raioFim, material, segmentos = 12, radial = 8) {
  const curva = new THREE.CatmullRomCurve3(pontos.map(p => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curva, segmentos, 1, radial, false);
  const pos = geo.attributes.position;
  const centro = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= segmentos; i += 1) {
    const t = i / segmentos;
    curva.getPointAt(t, centro);
    const r = mix(raioIni, raioFim, t);
    for (let j = 0; j <= radial; j += 1) {
      const k = i * (radial + 1) + j;
      v.fromBufferAttribute(pos, k).sub(centro).multiplyScalar(r).add(centro);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  const g = new THREE.Group();
  const m = new THREE.Mesh(geo, material);
  m.castShadow = true;
  g.add(m);
  const tampa = malha(GEO.esferaBaixa, material, { pos: pontos[0], esc: [raioIni, raioIni, raioIni] });
  g.add(tampa);
  return g;
}

function placa(pontosXZ, material) {
  const forma = new THREE.Shape(pontosXZ.map(([x, z]) => new THREE.Vector2(x, z)));
  const geo = new THREE.ShapeGeometry(forma, 6);
  geo.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(geo, material);
  m.castShadow = true;
  return m;
}

export function criarDragao({ especie = 'elis', cores = {}, idade = 0.5 } = {}) {
  const base = ESPECIES[especie] ?? ESPECIES.elis;
  const C = { ...base, ...cores };
  const P = proporcoes(idade);

  const M = {
    corpo: mat(C.corpo, C.pintasQueBrilham ? { emissive: 0x2a3c8f, emissiveIntensity: 0.55 } : {}),
    barriga: mat(C.barriga, C.brilhoBarriga ? { emissive: C.barriga, emissiveIntensity: C.brilhoBarriga } : {}),
    asa: mat(C.asa, { side: THREE.DoubleSide, roughness: 0.75 }),
    detalhe: mat(C.detalhe, { roughness: 0.45 }),
    olhoBranco: mat(0xffffff, { roughness: 0.25 }),
    iris: mat(C.olho, { roughness: 0.3 }),
    pupila: mat(0x15151c, { roughness: 0.2 }),
    brilho: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    garra: mat(0xfff7e8, { roughness: 0.4 }),
    narina: mat(0x2a1f24),
    bochecha: mat(0xff9fb0, { transparent: true, opacity: 0.55, roughness: 0.9 }),
    pinta: new THREE.MeshStandardMaterial({ color: 0xfff6c2, emissive: 0xfff0a0, emissiveIntensity: 1.2 }),
    cristal: new THREE.MeshStandardMaterial({
      color: C.detalhe, emissive: C.detalhe, emissiveIntensity: 0.35, roughness: 0.15, flatShading: true,
    }),
    chama: new THREE.MeshStandardMaterial({ color: 0xffb13b, emissive: 0xff6a1a, emissiveIntensity: 1.3, flatShading: true }),
  };

  M.corpo.userData.papel = 'corpo';
  M.barriga.userData.papel = 'barriga';
  M.asa.userData.papel = 'asa';
  M.detalhe.userData.papel = 'detalhe';
  M.brilho.userData.semLuz = true;

  const W = P.corpoLarg;
  const H = P.corpoAlt;
  const L = P.corpoComp;
  const alturaDoCorpo = P.perna + H * 0.55;

  const raiz = new THREE.Group();
  raiz.name = 'dragao';
  const escala = new THREE.Group();
  escala.scale.setScalar(P.escala);
  raiz.add(escala);

  const corpoG = new THREE.Group();
  corpoG.position.y = alturaDoCorpo;
  escala.add(corpoG);

  corpoG.add(malha(GEO.esfera, M.corpo, { esc: [W, H, L] }));
  corpoG.add(malha(GEO.esfera, M.barriga, { pos: [0, -H * 0.16, L * 0.1], esc: [W * 0.8, H * 0.84, L * 0.9] }));

  if (C.pintasQueBrilham) {
    for (const [x, y, z, r] of [[0.32, 0.3, 0.1, 0.09], [-0.3, 0.32, -0.15, 0.08], [0.18, 0.42, -0.4, 0.07], [-0.15, 0.4, 0.35, 0.07], [0.4, 0.1, -0.35, 0.07], [-0.38, 0.12, 0.3, 0.06], [0, 0.5, -0.1, 0.08]]) {
      corpoG.add(malha(GEO.esferaBaixa, M.pinta, { pos: [x * W / 0.5, y * H / 0.5, z * L / 0.8], esc: [r, r, r], sombra: false }));
    }
  }

  const pescocoBase = new THREE.Group();
  pescocoBase.position.set(0, H * 0.42, L * 0.72);
  corpoG.add(pescocoBase);

  let elo = pescocoBase;
  const elosDoPescoco = [];
  for (let i = 0; i < P.pescoco; i += 1) {
    const g = new THREE.Group();
    g.position.set(0, i === 0 ? 0 : P.pescocoPasso * 0.8, i === 0 ? 0 : P.pescocoPasso * 0.55);
    const r = mix(0.33, 0.27, i / Math.max(1, P.pescoco));
    g.add(malha(GEO.esfera, M.corpo, { esc: [r, r * 1.05, r * 1.1] }));
    g.add(malha(GEO.esfera, M.barriga, { pos: [0, -r * 0.18, r * 0.32], esc: [r * 0.74, r * 0.85, r * 0.8] }));
    elo.add(g);
    elosDoPescoco.push(g);
    elo = g;
  }

  const cabeca = new THREE.Group();
  const Rc = P.cabeca;
  cabeca.position.set(0, P.pescocoPasso * 0.85 + Rc * 0.45, P.pescocoPasso * 0.6 + Rc * 0.2);
  elo.add(cabeca);

  cabeca.add(malha(GEO.esfera, M.corpo, { esc: [Rc, Rc * 0.92, Rc * 0.98] }));
  cabeca.add(malha(GEO.esfera, M.corpo, { pos: [0, -Rc * 0.22, Rc * 0.72], esc: [Rc * 0.66, Rc * 0.5, Rc * 0.62] }));
  const queixo = malha(GEO.esfera, M.barriga, { pos: [0, -Rc * 0.45, Rc * 0.62], esc: [Rc * 0.56, Rc * 0.3, Rc * 0.56] });
  cabeca.add(queixo);
  for (const lado of [1, -1]) {
    cabeca.add(malha(GEO.esferaBaixa, M.narina, { pos: [lado * Rc * 0.2, -Rc * 0.06, Rc * 1.28], esc: [Rc * 0.06, Rc * 0.045, Rc * 0.05], sombra: false }));
  }

  const olhos = [];
  const Ro = P.olho;
  for (const lado of [1, -1]) {
    const olho = new THREE.Group();
    olho.position.set(lado * Rc * 0.5, Rc * 0.16, Rc * 0.6);
    olho.rotation.y = lado * 0.5;
    olho.add(malha(GEO.esfera, M.olhoBranco, { esc: [Ro, Ro * 1.08, Ro * 0.9], sombra: false }));
    olho.add(malha(GEO.esfera, M.iris, { pos: [0, -Ro * 0.02, Ro * 0.42], esc: [Ro * 0.74, Ro * 0.8, Ro * 0.6], sombra: false }));
    olho.add(malha(GEO.esfera, M.pupila, { pos: [0, -Ro * 0.02, Ro * 0.62], esc: [Ro * 0.46, Ro * 0.52, Ro * 0.42], sombra: false }));
    olho.add(malha(GEO.esferaBaixa, M.brilho, { pos: [lado * -Ro * 0.22, Ro * 0.26, Ro * 0.9], esc: [Ro * 0.2, Ro * 0.2, Ro * 0.12], sombra: false }));
    olho.add(malha(GEO.esferaBaixa, M.brilho, { pos: [lado * Ro * 0.18, -Ro * 0.22, Ro * 0.92], esc: [Ro * 0.09, Ro * 0.09, Ro * 0.06], sombra: false }));
    cabeca.add(olho);
    olhos.push(olho);
    if (idade < 0.7) {
      cabeca.add(malha(GEO.esferaBaixa, M.bochecha, { pos: [lado * Rc * 0.62, -Rc * 0.28, Rc * 0.46], esc: [Rc * 0.18, Rc * 0.1, Rc * 0.12], sombra: false }));
    }
  }

  const hc = P.chifre;
  for (const lado of [1, -1]) {
    const x = lado * Rc * 0.36;
    let chifre;
    switch (C.chifre) {
      case 'galho':
        chifre = tuboAfinado([[x, Rc * 0.6, -Rc * 0.1], [x * 1.3, Rc * 0.6 + hc * 0.6, -Rc * 0.3], [x * 1.9, Rc * 0.6 + hc, -Rc * 0.45]], 0.07, 0.025, M.detalhe);
        chifre.add(tuboAfinado([[x * 1.2, Rc * 0.6 + hc * 0.45, -Rc * 0.25], [x * 0.9, Rc * 0.6 + hc * 0.85, -Rc * 0.1]], 0.04, 0.02, M.detalhe, 6, 6));
        break;
      case 'cristal': {
        chifre = new THREE.Group();
        const c1 = malha(GEO.octa, M.cristal, { pos: [x * 1.1, Rc * 0.62 + hc * 0.35, -Rc * 0.25], esc: [0.07, hc * 0.55, 0.07], rot: [-0.55, 0, lado * -0.25] });
        const c2 = malha(GEO.octa, M.cristal, { pos: [x * 1.55, Rc * 0.5 + hc * 0.2, -Rc * 0.2], esc: [0.05, hc * 0.35, 0.05], rot: [-0.4, 0, lado * -0.7] });
        chifre.add(c1, c2);
        break;
      }
      case 'lua':
        chifre = tuboAfinado([[x, Rc * 0.6, -Rc * 0.05], [x * 1.6, Rc * 0.6 + hc * 0.55, -Rc * 0.35], [x * 1.2, Rc * 0.6 + hc * 0.95, -Rc * 0.15]], 0.075, 0.018, M.detalhe);
        break;
      case 'bigode':
        chifre = tuboAfinado([[x * 0.6, -Rc * 0.18, Rc * 1.15], [x * 2.0, -Rc * 0.28, Rc * 1.05], [x * 3.2, -Rc * 0.55, Rc * 0.7]], 0.03, 0.012, M.detalhe, 10, 6);
        chifre.add(tuboAfinado([[x, Rc * 0.62, -Rc * 0.1], [x * 1.2, Rc * 0.62 + hc * 0.4, -Rc * 0.45]], 0.06, 0.02, M.detalhe, 6, 6));
        break;
      case 'curto':
        chifre = tuboAfinado([[x, Rc * 0.62, -Rc * 0.1], [x * 1.15, Rc * 0.62 + hc * 0.45, -Rc * 0.35]], 0.07, 0.03, M.detalhe, 6, 8);
        break;
      default:
        chifre = tuboAfinado([[x, Rc * 0.58, -Rc * 0.05], [x * 1.15, Rc * 0.58 + hc * 0.55, -Rc * 0.35], [x * 1.05, Rc * 0.58 + hc * 0.7, -Rc * 0.75]], 0.085, 0.02, M.detalhe);
    }
    cabeca.add(chifre);
    const orelha = placa([[0, 0], [Rc * 0.55, -Rc * 0.18], [Rc * 0.42, -Rc * 0.38], [Rc * 0.6, -Rc * 0.55], [0, -Rc * 0.35]], M.asa);
    orelha.position.set(lado * Rc * 0.72, Rc * 0.05, -Rc * 0.05);
    orelha.rotation.set(0.25, lado > 0 ? 0.35 : Math.PI - 0.35, lado * 0.5);
    cabeca.add(orelha);
  }

  const caudaBase = new THREE.Group();
  caudaBase.position.set(0, H * 0.05, -L * 0.82);
  caudaBase.rotation.x = -0.18;
  corpoG.add(caudaBase);
  const N_CAUDA = 8;
  const passoCauda = P.cauda / N_CAUDA;
  const elosDaCauda = [];
  let eloCauda = caudaBase;
  for (let i = 0; i < N_CAUDA; i += 1) {
    const g = new THREE.Group();
    g.position.z = i === 0 ? 0 : -passoCauda;
    const r = mix(P.caudaRaio, 0.06, Math.pow(i / N_CAUDA, 0.9));
    g.add(malha(GEO.esfera, M.corpo, { pos: [0, 0, -passoCauda * 0.5], esc: [r, r * 0.95, passoCauda * 1.05] }));
    eloCauda.add(g);
    elosDaCauda.push(g);
    eloCauda = g;
  }
  const ponta = criarPontaDaCauda(C.ponta, M);
  ponta.position.z = -passoCauda * 0.9;
  eloCauda.add(ponta);

  const espinho = (pai, x, y, z, tam, incl = -0.5) => {
    if (C.cristaisNasCostas) {
      pai.add(malha(GEO.octa, M.cristal, { pos: [x, y + tam * 0.4, z], esc: [tam * 0.35, tam * 0.9, tam * 0.35], rot: [incl * 0.6, 0, 0] }));
    } else if (C.asaForma === 'nuvem') {
      pai.add(malha(GEO.esferaBaixa, M.asa, { pos: [x, y + tam * 0.1, z], esc: [tam * 0.55, tam * 0.45, tam * 0.55] }));
    } else {
      pai.add(malha(GEO.cone, M.detalhe, { pos: [x, y + tam * 0.35, z], esc: [tam * 0.32, tam, tam * 0.32], rot: [incl, 0, 0] }));
    }
  };
  espinho(cabeca, 0, Rc * 0.85, -Rc * 0.35, 0.2);
  espinho(corpoG, 0, H * 0.92, L * 0.35, 0.22);
  espinho(corpoG, 0, H * 0.98, 0, 0.26);
  espinho(corpoG, 0, H * 0.9, -L * 0.38, 0.22);
  for (const el of elosDoPescoco) espinho(el, 0, 0.27, -0.05, 0.17);
  elosDaCauda.forEach((el, i) => {
    if (i < 6) espinho(el, 0, mix(P.caudaRaio, 0.06, i / N_CAUDA) * 0.8, -passoCauda * 0.4, mix(0.2, 0.08, i / 6));
  });

  const pernas = [];
  const fazerPerna = (lado, frente) => {
    const quadril = new THREE.Group();
    quadril.position.set(lado * W * (frente ? 0.62 : 0.7), -H * (frente ? 0.3 : 0.28), (frente ? 0.45 : -0.42) * L);
    corpoG.add(quadril);
    const coxa = frente ? 0.17 : 0.24;
    quadril.add(malha(GEO.esfera, M.corpo, { esc: [coxa, coxa * 1.15, coxa * 1.1] }));
    const canela = new THREE.Group();
    canela.position.set(0, -coxa * 0.5, frente ? 0.02 : 0.04);
    quadril.add(canela);
    const comp = alturaDoCorpo - H * 0.3 - coxa * 0.5;
    canela.add(malha(GEO.esfera, M.corpo, { pos: [0, -comp * 0.45, 0], esc: [coxa * 0.55, comp * 0.55, coxa * 0.6] }));
    const pe = new THREE.Group();
    pe.position.set(0, -comp + 0.06, 0.05);
    canela.add(pe);
    pe.add(malha(GEO.esfera, M.corpo, { pos: [0, 0, 0.04], esc: [coxa * 0.62, 0.08, coxa * 0.85] }));
    for (const dx of [-1, 0, 1]) {
      pe.add(malha(GEO.cone, M.garra, { pos: [dx * coxa * 0.32, -0.01, coxa * 0.78], esc: [0.035, 0.1, 0.035], rot: [Math.PI / 2, 0, 0], sombra: false }));
    }
    pernas.push({ quadril, canela, pe, frente, lado });
  };
  fazerPerna(1, false); fazerPerna(-1, false); fazerPerna(1, true); fazerPerna(-1, true);

  const asas = [];
  const S = P.asa;
  for (const lado of [1, -1]) {
    const espelho = new THREE.Group();
    espelho.scale.x = lado;
    espelho.position.set(lado * W * 0.55, H * 0.55, L * 0.22);
    corpoG.add(espelho);
    const ombro = new THREE.Group();
    espelho.add(ombro);
    asas.push({ ombro, lado, ...criarAsa(ombro, S, C.asaForma, M) });
  }

  const boca = new THREE.Group();
  boca.position.set(0, -Rc * 0.3, Rc * 1.25);
  cabeca.add(boca);

  raiz.traverse((o) => {
    if (o.isMesh && o.castShadow === undefined) o.castShadow = true;
  });

  return {
    raiz,
    parametros: { especie, cores: C, idade, P, alturaDoCorpo },
    partes: {
      escala, corpoG, pescocoBase, elosDoPescoco, cabeca, olhos, elosDaCauda, pernas, asas, boca, materiais: M,
    },
  };
}

function criarAsa(ombro, S, forma, M) {
  const punho = [S * 0.46, 0.04 * S, S * 0.12];
  const ossoMat = M.corpo;
  const braco = tuboAfinado([[0, 0, 0], [punho[0] * 0.5, punho[1] + 0.04, punho[2] * 1.2], punho], 0.09, 0.06, ossoMat, 8, 8);
  ombro.add(braco);

  const antebraco = new THREE.Group();
  antebraco.position.set(...punho);
  ombro.add(antebraco);

  const pontas = forma === 'nadadeira'
    ? [[S * 0.42, 0, -S * 0.08], [S * 0.3, 0, -S * 0.36], [S * 0.06, 0, -S * 0.5]]
    : [[S * 0.56, 0, -S * 0.06], [S * 0.42, 0, -S * 0.42], [S * 0.12, 0, -S * 0.6]];
  if (forma !== 'nadadeira') {
    for (const p of pontas) {
      antebraco.add(tuboAfinado([[0, 0, 0], [p[0] * 0.5, 0.03, p[2] * 0.5], p], 0.05, 0.015, ossoMat, 6, 6));
    }
    antebraco.add(malha(GEO.cone, M.garra, { pos: [0.02, 0.06, 0.08], esc: [0.035, 0.12, 0.035], rot: [0.9, 0, 0], sombra: false }));
  }

  const recuo = (a, b, k = 0.3) => [mix(a[0], b[0], 0.5) * (1 - k), mix(a[2], b[2], 0.5) * (1 - k)];
  let externa;
  if (forma === 'folha') {
    externa = [[0, 0.05], [pontas[0][0], pontas[0][2]], [pontas[0][0] * 0.95, pontas[0][2] - 0.18 * S], recuo(pontas[0], pontas[1], 0.1),
      [pontas[1][0], pontas[1][2]], recuo(pontas[1], pontas[2], 0.12), [pontas[2][0], pontas[2][2]], [-0.02, -S * 0.32]];
  } else if (forma === 'nuvem' || forma === 'nadadeira') {
    externa = [[0, 0.05], [pontas[0][0], pontas[0][2]], recuo(pontas[0], pontas[1], 0.05), [pontas[1][0], pontas[1][2]],
      recuo(pontas[1], pontas[2], 0.05), [pontas[2][0], pontas[2][2]], [-0.02, -S * 0.32]];
  } else {
    externa = [[0, 0.05], [pontas[0][0], pontas[0][2]], recuo(pontas[0], pontas[1]), [pontas[1][0], pontas[1][2]],
      recuo(pontas[1], pontas[2]), [pontas[2][0], pontas[2][2]], [-0.02, -S * 0.32]];
  }
  const membranaExt = placa(externa, M.asa);
  membranaExt.position.y = -0.01;
  antebraco.add(membranaExt);

  const p3 = [punho[0] + pontas[2][0], punho[2] + pontas[2][2]];
  const interna = [[0, 0.12], [punho[0], punho[2]], [punho[0] - 0.02, punho[2] - S * 0.32], p3,
    [mix(p3[0], 0, 0.55), mix(p3[1], -S * 0.45, 0.55) + S * 0.08], [0, -S * 0.42]];
  const membranaInt = placa(interna, M.asa);
  membranaInt.position.y = -0.015;
  ombro.add(membranaInt);

  if (forma === 'nuvem') {
    for (const p of pontas) {
      antebraco.add(malha(GEO.esferaBaixa, M.asa, { pos: p, esc: [0.2 * S / 1.6, 0.14 * S / 1.6, 0.2 * S / 1.6] }));
    }
  }
  return { antebraco, punho };
}

function criarPontaDaCauda(tipo, M) {
  const g = new THREE.Group();
  switch (tipo) {
    case 'folha': {
      const folha = placa([[0, 0], [0.16, -0.12], [0.18, -0.32], [0, -0.55], [-0.18, -0.32], [-0.16, -0.12]], M.asa);
      g.add(folha);
      break;
    }
    case 'chama': {
      g.add(malha(GEO.cone, M.chama, { pos: [0, 0.05, -0.14], esc: [0.14, 0.42, 0.14], rot: [-1.2, 0, 0] }));
      g.add(malha(GEO.cone, M.chama, { pos: [0.08, 0.06, -0.08], esc: [0.07, 0.24, 0.07], rot: [-1.0, 0, -0.5] }));
      g.add(malha(GEO.cone, M.chama, { pos: [-0.08, 0.06, -0.08], esc: [0.07, 0.24, 0.07], rot: [-1.0, 0, 0.5] }));
      break;
    }
    case 'floco':
    case 'cristal': {
      g.add(malha(GEO.octa, M.cristal, { pos: [0, 0, -0.18], esc: [0.12, 0.12, 0.3] }));
      g.add(malha(GEO.octa, M.cristal, { pos: [0.12, 0, -0.08], esc: [0.05, 0.05, 0.16], rot: [0, 0.9, 0] }));
      g.add(malha(GEO.octa, M.cristal, { pos: [-0.12, 0, -0.08], esc: [0.05, 0.05, 0.16], rot: [0, -0.9, 0] }));
      break;
    }
    case 'nadadeira': {
      const n = placa([[0, 0.05], [0.04, -0.2], [0.02, -0.5], [0, -0.3], [-0.02, -0.5], [-0.04, -0.2]], M.asa);
      n.rotation.z = Math.PI / 2;
      g.add(n);
      const n2 = placa([[0, 0.05], [0.3, -0.35], [0.12, -0.28], [0, -0.42], [-0.12, -0.28], [-0.3, -0.35]], M.asa);
      g.add(n2);
      break;
    }
    case 'nuvem':
      for (const [x, y, z, r] of [[0, 0, -0.12, 0.16], [0.12, 0.04, -0.22, 0.12], [-0.11, 0.03, -0.24, 0.12], [0, 0.06, -0.32, 0.11]]) {
        g.add(malha(GEO.esferaBaixa, M.asa, { pos: [x, y, z], esc: [r, r * 0.85, r] }));
      }
      break;
    case 'estrela': {
      const forma = new THREE.Shape();
      for (let i = 0; i < 10; i += 1) {
        const r = i % 2 ? 0.08 : 0.2;
        const a = (i / 10) * Math.PI * 2;
        const p = [Math.sin(a) * r, Math.cos(a) * r];
        if (i === 0) forma.moveTo(...p); else forma.lineTo(...p);
      }
      const geo = new THREE.ExtrudeGeometry(forma, { depth: 0.06, bevelEnabled: false });
      const e = new THREE.Mesh(geo, M.pinta);
      e.position.set(0, 0, -0.22);
      g.add(e);
      break;
    }
    default: {
      const l = placa([[0, 0.02], [0.17, -0.18], [0, -0.42], [-0.17, -0.18]], M.detalhe);
      l.rotation.z = Math.PI / 2;
      g.add(l);
      const l2 = placa([[0, 0.02], [0.17, -0.18], [0, -0.42], [-0.17, -0.18]], M.detalhe);
      g.add(l2);
    }
  }
  return g;
}

// ---------------------------------------------------------------------------------------------
// Juntar malhas dentro de cada nó animado por aplicarPose (2.4, item 1)
// ---------------------------------------------------------------------------------------------

function duplicarVerso(geo) {
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const count = pos.count;
  const novoPos = new Float32Array(count * 6);
  const novoNrm = new Float32Array(count * 6);
  novoPos.set(pos.array, 0);
  novoNrm.set(nrm.array, 0);
  for (let i = 0; i < count; i += 3) {
    const base = (count + i) * 3;
    for (let v = 0; v < 3; v += 1) {
      const src = (i + (v === 0 ? 0 : (v === 1 ? 2 : 1))) * 3;
      const dst = base + v * 3;
      novoPos[dst] = pos.array[src];
      novoPos[dst + 1] = pos.array[src + 1];
      novoPos[dst + 2] = pos.array[src + 2];
      novoNrm[dst] = -nrm.array[src];
      novoNrm[dst + 1] = -nrm.array[src + 1];
      novoNrm[dst + 2] = -nrm.array[src + 2];
    }
  }
  const saida = new THREE.BufferGeometry();
  saida.setAttribute('position', new THREE.BufferAttribute(novoPos, 3));
  saida.setAttribute('normal', new THREE.BufferAttribute(novoNrm, 3));
  return saida;
}

function normaisPlanas(geo) {
  const pos = geo.attributes.position;
  const nrm = new Float32Array(pos.count * 3);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const cb = new THREE.Vector3();
  const ab = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i);
    b.fromBufferAttribute(pos, i + 1);
    c.fromBufferAttribute(pos, i + 2);
    cb.subVectors(c, b);
    ab.subVectors(a, b);
    cb.cross(ab).normalize();
    for (let v = 0; v < 3; v += 1) {
      const k = (i + v) * 3;
      nrm[k] = cb.x;
      nrm[k + 1] = cb.y;
      nrm[k + 2] = cb.z;
    }
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
}

function criarMaterialDragao() {
  const matCompartilhado = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.62,
    metalness: 0,
  });
  matCompartilhado.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aEmissive;\nvarying vec3 vEmissive;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEmissive = aEmissive;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vEmissive;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vEmissive;');
  };
  return matCompartilhado;
}

/**
 * Junta as malhas estáticas dentro de cada nó animado por aplicarPose,
 * reduzindo um dragão para <= 30 malhas e <= 20 mil triângulos mantendo todas as poses intactas.
 */
export function juntarDragao(dragao) {
  const { corpoG, elosDoPescoco, cabeca, olhos, elosDaCauda, pernas, asas } = dragao.partes;
  const nosAnimados = new Set([
    corpoG,
    ...elosDoPescoco,
    cabeca,
    ...olhos,
    ...elosDaCauda,
    ...pernas.map(p => p.quadril),
    ...pernas.map(p => p.canela),
    ...asas.map(a => a.ombro),
    ...asas.map(a => a.antebraco),
  ]);

  const nosProtegidos = new Set([...nosAnimados, dragao.partes.boca]);

  const temDescendenteProtegido = (obj) => {
    if (nosProtegidos.has(obj)) return true;
    for (const filho of obj.children) {
      if (temDescendenteProtegido(filho)) return true;
    }
    return false;
  };

  dragao.raiz.updateMatrixWorld(true);
  const materialUnico = criarMaterialDragao();
  const corTmp = new THREE.Color();
  const emTmp = new THREE.Color();

  const nosParaJuntar = [...nosAnimados];
  const meshesJuntadas = [];

  for (const no of nosParaJuntar) {
    const invNo = new THREE.Matrix4().copy(no.matrixWorld).invert();
    const coletadas = [];
    const transparentes = [];

    function percorrer(obj) {
      for (const filho of obj.children) {
        if (nosAnimados.has(filho)) continue;
        if (filho.isMesh) {
          if (filho.material.transparent) {
            transparentes.push(filho);
          } else {
            coletadas.push(filho);
          }
        }
        percorrer(filho);
      }
    }
    percorrer(no);

    // Remove apenas filhos puramente estáticos (nunca remove grupos que levam a nós animados ou à boca)
    for (const filho of [...no.children]) {
      if (!temDescendenteProtegido(filho)) no.remove(filho);
    }

    if (coletadas.length > 0) {
      const geos = [];
      const papeis = [];
      let temSombra = false;

      for (const m of coletadas) {
        const local = new THREE.Matrix4().multiplyMatrices(invNo, m.matrixWorld);
        let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
        for (const attr of Object.keys(g.attributes)) {
          if (attr !== 'position' && attr !== 'normal') g.deleteAttribute(attr);
        }
        g.applyMatrix4(local);
        if (!g.attributes.normal) g.computeVertexNormals();
        if (m.material.flatShading) normaisPlanas(g);
        if (m.material.side === THREE.DoubleSide) g = duplicarVerso(g);

        const count = g.attributes.position.count;
        const arrCor = new Float32Array(count * 3);
        const arrEm = new Float32Array(count * 3);
        const semLuz = Boolean(m.material.userData?.semLuz);

        if (semLuz) {
          corTmp.setRGB(0, 0, 0);
          emTmp.copy(m.material.color);
        } else {
          corTmp.copy(m.material.color);
          if (m.material.emissive) {
            emTmp.copy(m.material.emissive).multiplyScalar(m.material.emissiveIntensity ?? 1);
          } else {
            emTmp.setRGB(0, 0, 0);
          }
        }

        for (let i = 0; i < count; i += 1) {
          const k = i * 3;
          arrCor[k] = corTmp.r;
          arrCor[k + 1] = corTmp.g;
          arrCor[k + 2] = corTmp.b;
          arrEm[k] = emTmp.r;
          arrEm[k + 1] = emTmp.g;
          arrEm[k + 2] = emTmp.b;
        }
        g.setAttribute('color', new THREE.BufferAttribute(arrCor, 3));
        g.setAttribute('aEmissive', new THREE.BufferAttribute(arrEm, 3));

        papeis.push({
          papel: m.material.userData?.papel || null,
          inicio: geos.reduce((acc, prev) => acc + prev.attributes.position.count, 0),
          qtd: count,
        });
        if (m.castShadow) temSombra = true;
        geos.push(g);
      }

      const mesclada = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
      if (geos.length > 1) {
        for (const g of geos) g.dispose();
      }
      mesclada.computeBoundingSphere();

      const novaMesh = new THREE.Mesh(mesclada, materialUnico);
      novaMesh.castShadow = temSombra;
      novaMesh.receiveShadow = false;
      novaMesh.userData.papeis = papeis;
      no.add(novaMesh);
      meshesJuntadas.push(novaMesh);

      if (transparentes.length > 0) {
        const tGeos = [];
        for (const tm of transparentes) {
          const local = new THREE.Matrix4().multiplyMatrices(invNo, tm.matrixWorld);
          const tg = tm.geometry.index ? tm.geometry.toNonIndexed() : tm.geometry.clone();
          for (const attr of Object.keys(tg.attributes)) {
            if (attr !== 'position' && attr !== 'normal') tg.deleteAttribute(attr);
          }
          tg.applyMatrix4(local);
          if (!tg.attributes.normal) tg.computeVertexNormals();
          tGeos.push(tg);
        }
        const tMesclada = tGeos.length === 1 ? tGeos[0] : mergeGeometries(tGeos, false);
        if (tGeos.length > 1) tGeos.forEach(g => g.dispose());
        tMesclada.computeBoundingSphere();
        const tMesh = new THREE.Mesh(tMesclada, transparentes[0].material);
        tMesh.castShadow = false;
        no.add(tMesh);
      }
    }
  }

  dragao.partes.meshesJuntadas = meshesJuntadas;
  return dragao;
}

/** Atualiza as cores de corpo, barriga e asa em um dragão já juntado (sem recriar malhas). */
export function atualizarCoresDragao(dragao, { corpo, barriga, asa } = {}) {
  const cCor = new THREE.Color();
  const mapa = {};
  if (corpo !== undefined) mapa.corpo = corpo;
  if (barriga !== undefined) mapa.barriga = barriga;
  if (asa !== undefined) mapa.asa = asa;

  if (dragao.partes.materiais) {
    if (corpo !== undefined) dragao.partes.materiais.corpo.color.setHex(corpo);
    if (barriga !== undefined) dragao.partes.materiais.barriga.color.setHex(barriga);
    if (asa !== undefined) dragao.partes.materiais.asa.color.setHex(asa);
  }

  const meshes = dragao.partes.meshesJuntadas || [];
  for (const mesh of meshes) {
    const papeis = mesh.userData.papeis;
    const attrCor = mesh.geometry.attributes.color;
    if (!papeis || !attrCor) continue;
    let mudou = false;
    for (const seg of papeis) {
      if (!seg.papel || mapa[seg.papel] === undefined) continue;
      cCor.setHex(mapa[seg.papel]);
      for (let i = 0; i < seg.qtd; i += 1) {
        attrCor.setXYZ(seg.inicio + i, cCor.r, cCor.g, cCor.b);
      }
      mudou = true;
    }
    if (mudou) attrCor.needsUpdate = true;
  }
}

// ---------------------------------------------------------------------------------------------
// Poses e animação
// ---------------------------------------------------------------------------------------------

const Q_DOBRA = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, Math.PI / 2));
const Q_PARA_FORA = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.5);
const Q_ERGUE = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.38);
const Q_ASA_DOBRADA = Q_ERGUE.clone().multiply(Q_PARA_FORA).multiply(Q_DOBRA);

export function aplicarPose(dragao, pose, t, { inclinacao = 0, subida = 0 } = {}) {
  const { corpoG, elosDoPescoco, cabeca, olhos, elosDaCauda, pernas, asas } = dragao.partes;
  const { alturaDoCorpo, P } = dragao.parametros;
  const noAr = pose === 'voando' || pose === 'planando';

  const piscando = (t % 3.7) < 0.12;
  for (const o of olhos) o.scale.y = piscando ? 0.12 : 1;

  const resp = Math.sin(t * 2.4);
  corpoG.position.y = alturaDoCorpo + (noAr ? Math.sin(t * 5.2) * 0.06 : resp * 0.012);
  corpoG.scale.set(1 + resp * 0.012, 1 + resp * 0.018, 1);
  corpoG.rotation.set(noAr ? -0.12 - subida * 0.35 : 0, 0, noAr ? inclinacao : 0);

  elosDoPescoco.forEach((el, i) => {
    el.rotation.x = noAr ? -0.25 + i * 0.05 : (pose === 'sentado' ? 0.05 : -0.05);
  });
  cabeca.rotation.set(
    noAr ? 0.28 + subida * 0.2 : Math.sin(t * 0.9) * 0.05,
    pose === 'feliz' ? Math.sin(t * 9) * 0.25 : Math.sin(t * 0.6) * 0.12,
    0,
  );

  const ampCauda = noAr ? 0.11 : 0.16;
  elosDaCauda.forEach((el, i) => {
    el.rotation.y = Math.sin(t * (noAr ? 4 : 2.2) - i * 0.55) * ampCauda * (0.4 + i * 0.12);
    el.rotation.x = noAr ? 0.02 : (i < 3 ? 0.11 : -0.03);
  });

  for (const p of pernas) {
    if (noAr) {
      p.quadril.rotation.x = p.frente ? 0.9 : -0.85;
      p.canela.rotation.x = p.frente ? -1.1 : 0.6;
    } else if (pose === 'andando') {
      const fase = (p.lado > 0 ? 0 : Math.PI) + (p.frente ? Math.PI : 0);
      p.quadril.rotation.x = Math.sin(t * 7 + fase) * 0.45;
      p.canela.rotation.x = Math.max(0, -Math.sin(t * 7 + fase)) * 0.5;
    } else if (pose === 'sentado') {
      p.quadril.rotation.x = p.frente ? 0 : -1.2;
      p.canela.rotation.x = p.frente ? 0 : 1.2;
    } else {
      p.quadril.rotation.x = 0;
      p.canela.rotation.x = 0;
    }
  }
  if (pose === 'andando') corpoG.position.y += Math.abs(Math.sin(t * 7)) * 0.04;
  if (pose === 'sentado') {
    corpoG.position.y -= P.perna * 0.45;
    corpoG.rotation.x = -0.35;
  }

  for (const a of asas) {
    if (pose === 'voando') {
      const bate = Math.sin(t * 6.5);
      a.ombro.rotation.set(0, 0.12, 0.15 + bate * 0.62);
      a.antebraco.rotation.set(0, 0, Math.sin(t * 6.5 - 0.9) * 0.4);
    } else if (pose === 'planando') {
      a.ombro.rotation.set(0, 0.08, 0.12 + Math.sin(t * 1.4) * 0.05);
      a.antebraco.rotation.set(0, 0, -0.06);
    } else if (pose === 'feliz') {
      const bate = Math.sin(t * 9);
      a.ombro.rotation.set(0, 0.5, 0.7 + bate * 0.35);
      a.antebraco.rotation.set(0, 0.6, -0.4);
    } else {
      a.ombro.quaternion.copy(Q_ASA_DOBRADA);
      a.antebraco.rotation.set(0, -0.1, Math.PI - 0.18 + resp * 0.02);
    }
  }
}

/**
 * Remove o enfeite anterior do dragão e prende o enfeite pedido (ou nenhum) aos nós preservados.
 * Deve ser chamado depois de `juntarDragao()` para não interferir na malha unificada.
 */
export function aplicarEnfeiteDragao(dragao, enfeiteId) {
  if (!dragao?.partes) return;
  const { cabeca, pescocoBase, corpoG, asas } = dragao.partes;
  for (const pai of [cabeca, pescocoBase, corpoG, ...(asas || []).map(a => a.antebraco)]) {
    if (!pai) continue;
    for (const f of [...pai.children]) {
      if (f.name === 'enfeite-dragao') pai.remove(f);
    }
  }
  if (!enfeiteId) return;

  const { P } = dragao.parametros;
  const Rc = P.cabeca;
  const W = P.corpoLarg;
  const H = P.corpoAlt;
  const L = P.corpoComp;
  const S = P.asa;

  const matE = (cor, extra = {}) => new THREE.MeshStandardMaterial({
    color: cor, roughness: 0.55, flatShading: true, ...extra,
  });
  const prender = (pai, grupo) => {
    if (!pai) return;
    grupo.name = 'enfeite-dragao';
    pai.add(grupo);
  };

  switch (enfeiteId) {
    case 'lenco': {
      const g = new THREE.Group();
      const vermelho = matE(0xe64b3c);
      const borda = matE(0xffd24d);
      g.add(malha(GEO.toro, vermelho, { pos: [0, 0.05, 0.02], esc: [0.33, 0.33, 0.42], rot: [Math.PI / 2 - 0.35, 0, 0] }));
      g.add(malha(GEO.cone, vermelho, { pos: [0, -0.2, 0.26], esc: [0.22, 0.38, 0.09], rot: [Math.PI - 0.45, 0, 0] }));
      g.add(malha(GEO.esferaBaixa, borda, { pos: [0, -0.02, 0.34], esc: [0.09, 0.08, 0.09] }));
      g.add(malha(GEO.cone, vermelho, { pos: [0, -0.22, -0.26], esc: [0.22, 0.42, 0.08], rot: [1.85, 0, 0] }));
      prender(pescocoBase, g);
      break;
    }
    case 'chapeu': {
      const g = new THREE.Group();
      const palha = matE(0xdec07a);
      const fita = matE(0x3f9142);
      g.position.set(0, Rc * 0.88, Rc * 0.05);
      g.rotation.x = -0.12;
      g.add(malha(GEO.cilindro, palha, { esc: [Rc * 1.18, Rc * 0.1, Rc * 1.18] }));
      g.add(malha(GEO.cilindro, palha, { pos: [0, Rc * 0.24, 0], esc: [Rc * 0.68, Rc * 0.45, Rc * 0.68] }));
      g.add(malha(GEO.cilindro, fita, { pos: [0, Rc * 0.08, 0], esc: [Rc * 0.71, Rc * 0.12, Rc * 0.71] }));
      prender(cabeca, g);
      break;
    }
    case 'oculos': {
      const g = new THREE.Group();
      const aro = matE(0xdba23b, { metalness: 0.35, roughness: 0.35 });
      const lente = matE(0x7fe3ff, { emissive: 0x3ba8d8, emissiveIntensity: 0.25, roughness: 0.18 });
      const tira = matE(0x6b472d);
      g.position.set(0, Rc * 0.42, Rc * 0.68);
      g.rotation.x = -0.45;
      g.add(malha(GEO.toro, tira, { pos: [0, -0.02, -Rc * 0.62], esc: [Rc * 0.86, Rc * 0.86, 0.22], rot: [Math.PI / 2, 0, 0] }));
      for (const l of [1, -1]) {
        g.add(malha(GEO.toro, aro, { pos: [l * Rc * 0.34, 0, 0.08], esc: [Rc * 0.26, Rc * 0.26, 0.22] }));
        g.add(malha(GEO.cilindro, lente, { pos: [l * Rc * 0.34, 0, 0.09], esc: [Rc * 0.21, 0.06, Rc * 0.21], rot: [Math.PI / 2, 0, 0], sombra: false }));
      }
      g.add(malha(GEO.caixa, aro, { pos: [0, 0, 0.09], esc: [Rc * 0.22, 0.05, 0.05] }));
      prender(cabeca, g);
      break;
    }
    case 'mochila': {
      const g = new THREE.Group();
      const azul = matE(0x4b8fe2);
      const tampa = matE(0xffa947);
      const bolso = matE(0xffe082);
      g.position.set(0, H * 0.84, -L * 0.12);
      g.rotation.x = -0.15;
      g.add(malha(GEO.caixa, azul, { esc: [W * 0.92, 0.42, 0.38] }));
      g.add(malha(GEO.caixa, tampa, { pos: [0, 0.18, 0.02], esc: [W * 0.98, 0.14, 0.42] }));
      g.add(malha(GEO.caixa, bolso, { pos: [0, -0.05, -0.19], esc: [W * 0.6, 0.22, 0.12] }));
      prender(corpoG, g);
      break;
    }
    case 'cachecol': {
      const g = new THREE.Group();
      const c1 = matE(0x28998e);
      const c2 = matE(0xffcf4d);
      g.add(malha(GEO.toro, c1, { pos: [0, 0.02, 0.04], esc: [0.35, 0.35, 0.46], rot: [Math.PI / 2 - 0.3, 0, 0] }));
      g.add(malha(GEO.toro, c2, { pos: [0, 0.09, 0.03], esc: [0.32, 0.32, 0.38], rot: [Math.PI / 2 - 0.3, 0, 0] }));
      g.add(malha(GEO.caixa, c1, { pos: [0.2, -0.16, -0.24], esc: [0.14, 0.46, 0.06], rot: [1.3, 0.25, -0.3] }));
      g.add(malha(GEO.caixa, c2, { pos: [0.25, -0.28, -0.4], esc: [0.13, 0.18, 0.06], rot: [1.3, 0.25, -0.3] }));
      prender(pescocoBase, g);
      break;
    }
    case 'coroa-flores': {
      const g = new THREE.Group();
      const caule = matE(0x4ca64a);
      const cores = [0xff7eb6, 0xffd84d, 0x72c8ff, 0xff8566, 0xd48cff];
      g.position.set(0, Rc * 0.8, Rc * 0.08);
      g.rotation.x = -0.18;
      g.add(malha(GEO.toro, caule, { esc: [Rc * 0.68, Rc * 0.68, 0.2], rot: [Math.PI / 2, 0, 0] }));
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * Math.PI * 2;
        const fx = Math.cos(a) * Rc * 0.68;
        const fz = Math.sin(a) * Rc * 0.68;
        g.add(malha(GEO.esferaBaixa, matE(cores[i % cores.length]), { pos: [fx, 0.07, fz], esc: [0.11, 0.08, 0.11], sombra: false }));
        g.add(malha(GEO.esferaBaixa, matE(0xfff1a8), { pos: [fx, 0.12, fz], esc: [0.05, 0.04, 0.05], sombra: false }));
      }
      prender(cabeca, g);
      break;
    }
    case 'rastro-asas': {
      const ouro = matE(0xffdc5e, { emissive: 0xffb830, emissiveIntensity: 0.7 });
      const brilho = matE(0x9ff2ff, { emissive: 0x5ce1ff, emissiveIntensity: 0.8 });
      for (const a of asas || []) {
        const g = new THREE.Group();
        g.add(malha(GEO.octa, ouro, { pos: [S * 0.56, 0.04, -S * 0.06], esc: [0.1, 0.1, 0.1], sombra: false }));
        g.add(malha(GEO.octa, brilho, { pos: [S * 0.48, 0.05, -S * 0.24], esc: [0.075, 0.075, 0.075], sombra: false }));
        g.add(malha(GEO.esferaBaixa, ouro, { pos: [S * 0.36, 0.04, -S * 0.38], esc: [0.065, 0.065, 0.065], sombra: false }));
        prender(a.antebraco, g);
      }
      break;
    }
    case 'pintas-brilho': {
      const g = new THREE.Group();
      const lum = matE(0xfff49c, { emissive: 0xffe45c, emissiveIntensity: 1.1 });
      for (const [x, y, z, r] of [
        [0.34, 0.3, 0.12, 0.09], [-0.34, 0.32, -0.1, 0.085],
        [0.2, 0.42, -0.35, 0.075], [-0.18, 0.4, 0.3, 0.075],
        [0.42, 0.1, -0.28, 0.07], [-0.4, 0.14, 0.26, 0.065],
      ]) {
        g.add(malha(GEO.esferaBaixa, lum, { pos: [(x * W) / 0.5, (y * H) / 0.5, (z * L) / 0.8], esc: [r, r, r], sombra: false }));
      }
      prender(corpoG, g);
      break;
    }
    case 'asas-arco-iris': {
      const faixas = [0xff5e5e, 0xffa63d, 0xffe047, 0x62cf5e, 0x4fb4f5, 0x9b72f2];
      for (const a of asas || []) {
        const g = new THREE.Group();
        faixas.forEach((cor, i) => {
          const matF = matE(cor, { side: THREE.DoubleSide, emissive: cor, emissiveIntensity: 0.18 });
          g.add(malha(GEO.caixa, matF, {
            pos: [S * (0.08 + i * 0.075), 0.02, -S * 0.2],
            esc: [S * 0.072, 0.018, S * 0.36],
            rot: [0, -0.15 + i * 0.05, 0],
            sombra: false,
          }));
        });
        prender(a.antebraco, g);
      }
      break;
    }
    case 'coroa-estrelas': {
      const g = new THREE.Group();
      const ouro = matE(0xffd247, { emissive: 0xffb324, emissiveIntensity: 0.45, metalness: 0.3, roughness: 0.3 });
      g.position.set(0, Rc * 0.86, Rc * 0.05);
      g.rotation.x = -0.1;
      g.add(malha(GEO.cilindro, ouro, { esc: [Rc * 0.58, Rc * 0.14, Rc * 0.58] }));
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        g.add(malha(GEO.octa, ouro, {
          pos: [Math.cos(a) * Rc * 0.54, Rc * 0.2, Math.sin(a) * Rc * 0.54],
          esc: [0.09, 0.14, 0.09],
          sombra: false,
        }));
      }
      prender(cabeca, g);
      break;
    }
    default:
      break;
  }
}
