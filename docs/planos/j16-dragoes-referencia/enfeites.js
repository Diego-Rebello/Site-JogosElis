// enfeites.js — modelos de referência dos 10 enfeites do Armário e do baú (Etapa B3).
// Presos aos nós da anatomia de dragao.js (cabeca, pescocoBase, corpoG, asas).

import * as THREE from 'three';

export const LISTA_ENFEITES = Object.freeze([
  Object.freeze({ id: 'lenco', nome: 'Lenço', estrelas: 10, no: 'pescoco' }),
  Object.freeze({ id: 'chapeu', nome: 'Chapéu de explorador', estrelas: 20, no: 'cabeca' }),
  Object.freeze({ id: 'oculos', nome: 'Óculos de aviador', estrelas: 30, no: 'cabeca' }),
  Object.freeze({ id: 'mochila', nome: 'Mochila', estrelas: 40, no: 'corpo' }),
  Object.freeze({ id: 'cachecol', nome: 'Cachecol listrado', estrelas: 50, no: 'pescoco' }),
  Object.freeze({ id: 'coroa-flores', nome: 'Coroa de flores', estrelas: 60, no: 'cabeca' }),
  Object.freeze({ id: 'rastro-asas', nome: 'Rastro de brilho nas asas', estrelas: 70, no: 'asas' }),
  Object.freeze({ id: 'pintas-brilho', nome: 'Pintas que brilham', estrelas: 80, no: 'corpo' }),
  Object.freeze({ id: 'asas-arco-iris', nome: 'Asas de arco-íris', estrelas: 90, no: 'asas' }),
  Object.freeze({ id: 'coroa-estrelas', nome: 'Coroa de estrelas', estrelas: 100, no: 'cabeca' }),
]);

const G = {
  esfera: new THREE.SphereGeometry(1, 14, 10),
  cil: new THREE.CylinderGeometry(1, 1, 1, 12),
  cone: new THREE.ConeGeometry(1, 1, 8),
  caixa: new THREE.BoxGeometry(1, 1, 1),
  toro: new THREE.TorusGeometry(1, 0.24, 8, 20),
  octa: new THREE.OctahedronGeometry(1, 0),
};

function mat(cor, extra = {}) {
  return new THREE.MeshStandardMaterial({ color: cor, roughness: 0.55, flatShading: true, ...extra });
}

function m(geo, material, { pos = [0, 0, 0], esc = [1, 1, 1], rot = [0, 0, 0], sombra = true } = {}) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(...pos);
  mesh.scale.set(...esc);
  mesh.rotation.set(...rot);
  mesh.castShadow = sombra;
  return mesh;
}

export function anexarEnfeite(dragao, id) {
  if (!dragao?.partes || !id) return [];
  const { cabeca, pescocoBase, corpoG, asas } = dragao.partes;
  const { P } = dragao.parametros;
  const Rc = P.cabeca;
  const W = P.corpoLarg;
  const H = P.corpoAlt;
  const L = P.corpoComp;
  const S = P.asa;
  const adicionados = [];

  const registrar = (pai, grupo) => {
    grupo.name = 'enfeite-dragao';
    pai.add(grupo);
    adicionados.push(grupo);
  };

  switch (id) {
    case 'lenco': {
      const g = new THREE.Group();
      const vermelho = mat(0xe64b3c);
      const borda = mat(0xffd24d);
      g.add(m(G.toro, vermelho, { pos: [0, 0.05, 0.02], esc: [0.33, 0.33, 0.42], rot: [Math.PI / 2 - 0.35, 0, 0] }));
      g.add(m(G.cone, vermelho, { pos: [0, -0.2, 0.26], esc: [0.22, 0.38, 0.09], rot: [Math.PI - 0.45, 0, 0] }));
      g.add(m(G.esfera, borda, { pos: [0, -0.02, 0.34], esc: [0.09, 0.08, 0.09] }));
      g.add(m(G.cone, vermelho, { pos: [0, -0.22, -0.26], esc: [0.22, 0.42, 0.08], rot: [1.85, 0, 0] }));
      registrar(pescocoBase, g);
      break;
    }
    case 'chapeu': {
      const g = new THREE.Group();
      const palha = mat(0xdec07a);
      const fita = mat(0x3f9142);
      g.position.set(0, Rc * 0.88, Rc * 0.05);
      g.rotation.x = -0.12;
      g.add(m(G.cil, palha, { esc: [Rc * 1.18, Rc * 0.1, Rc * 1.18] }));
      g.add(m(G.cil, palha, { pos: [0, Rc * 0.24, 0], esc: [Rc * 0.68, Rc * 0.45, Rc * 0.68] }));
      g.add(m(G.cil, fita, { pos: [0, Rc * 0.08, 0], esc: [Rc * 0.71, Rc * 0.12, Rc * 0.71] }));
      registrar(cabeca, g);
      break;
    }
    case 'oculos': {
      const g = new THREE.Group();
      const aro = mat(0xdba23b, { metalness: 0.35, roughness: 0.35 });
      const lente = mat(0x7fe3ff, { emissive: 0x3ba8d8, emissiveIntensity: 0.25, roughness: 0.18 });
      const tira = mat(0x6b472d);
      g.position.set(0, Rc * 0.42, Rc * 0.68);
      g.rotation.x = -0.45;
      g.add(m(G.toro, tira, { pos: [0, -0.02, -Rc * 0.62], esc: [Rc * 0.86, Rc * 0.86, 0.22], rot: [Math.PI / 2, 0, 0] }));
      for (const l of [1, -1]) {
        g.add(m(G.toro, aro, { pos: [l * Rc * 0.34, 0, 0.08], esc: [Rc * 0.26, Rc * 0.26, 0.22] }));
        g.add(m(G.cil, lente, { pos: [l * Rc * 0.34, 0, 0.09], esc: [Rc * 0.21, 0.06, Rc * 0.21], rot: [Math.PI / 2, 0, 0], sombra: false }));
      }
      g.add(m(G.caixa, aro, { pos: [0, 0, 0.09], esc: [Rc * 0.22, 0.05, 0.05] }));
      registrar(cabeca, g);
      break;
    }
    case 'mochila': {
      const g = new THREE.Group();
      const azul = mat(0x4b8fe2);
      const tampa = mat(0xffa947);
      const bolso = mat(0xffe082);
      g.position.set(0, H * 0.84, -L * 0.12);
      g.rotation.x = -0.15;
      g.add(m(G.caixa, azul, { esc: [W * 0.92, 0.42, 0.38] }));
      g.add(m(G.caixa, tampa, { pos: [0, 0.18, 0.02], esc: [W * 0.98, 0.14, 0.42] }));
      g.add(m(G.caixa, bolso, { pos: [0, -0.05, -0.19], esc: [W * 0.6, 0.22, 0.12] }));
      registrar(corpoG, g);
      break;
    }
    case 'cachecol': {
      const g = new THREE.Group();
      const c1 = mat(0x28998e);
      const c2 = mat(0xffcf4d);
      g.add(m(G.toro, c1, { pos: [0, 0.02, 0.04], esc: [0.35, 0.35, 0.46], rot: [Math.PI / 2 - 0.3, 0, 0] }));
      g.add(m(G.toro, c2, { pos: [0, 0.09, 0.03], esc: [0.32, 0.32, 0.38], rot: [Math.PI / 2 - 0.3, 0, 0] }));
      g.add(m(G.caixa, c1, { pos: [0.2, -0.16, -0.24], esc: [0.14, 0.46, 0.06], rot: [1.3, 0.25, -0.3] }));
      g.add(m(G.caixa, c2, { pos: [0.25, -0.28, -0.4], esc: [0.13, 0.18, 0.06], rot: [1.3, 0.25, -0.3] }));
      registrar(pescocoBase, g);
      break;
    }
    case 'coroa-flores': {
      const g = new THREE.Group();
      const caule = mat(0x4ca64a);
      const cores = [0xff7eb6, 0xffd84d, 0x72c8ff, 0xff8566, 0xd48cff];
      g.position.set(0, Rc * 0.8, Rc * 0.08);
      g.rotation.x = -0.18;
      g.add(m(G.toro, caule, { esc: [Rc * 0.68, Rc * 0.68, 0.2], rot: [Math.PI / 2, 0, 0] }));
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * Math.PI * 2;
        const fx = Math.cos(a) * Rc * 0.68;
        const fz = Math.sin(a) * Rc * 0.68;
        g.add(m(G.esfera, mat(cores[i % cores.length]), { pos: [fx, 0.07, fz], esc: [0.11, 0.08, 0.11], sombra: false }));
        g.add(m(G.esfera, mat(0xfff1a8), { pos: [fx, 0.12, fz], esc: [0.05, 0.04, 0.05], sombra: false }));
      }
      registrar(cabeca, g);
      break;
    }
    case 'rastro-asas': {
      const ouro = mat(0xffdc5e, { emissive: 0xffb830, emissiveIntensity: 0.7 });
      const brilho = mat(0x9ff2ff, { emissive: 0x5ce1ff, emissiveIntensity: 0.8 });
      for (const a of asas) {
        const g = new THREE.Group();
        g.add(m(G.octa, ouro, { pos: [S * 0.56, 0.04, -S * 0.06], esc: [0.1, 0.1, 0.1], sombra: false }));
        g.add(m(G.octa, brilho, { pos: [S * 0.48, 0.05, -S * 0.24], esc: [0.075, 0.075, 0.075], sombra: false }));
        g.add(m(G.esfera, ouro, { pos: [S * 0.36, 0.04, -S * 0.38], esc: [0.065, 0.065, 0.065], sombra: false }));
        registrar(a.antebraco, g);
      }
      break;
    }
    case 'pintas-brilho': {
      const g = new THREE.Group();
      const lum = mat(0xfff49c, { emissive: 0xffe45c, emissiveIntensity: 1.1 });
      for (const [x, y, z, r] of [
        [0.34, 0.3, 0.12, 0.09], [-0.34, 0.32, -0.1, 0.085],
        [0.2, 0.42, -0.35, 0.075], [-0.18, 0.4, 0.3, 0.075],
        [0.42, 0.1, -0.28, 0.07], [-0.4, 0.14, 0.26, 0.065],
      ]) {
        g.add(m(G.esfera, lum, { pos: [(x * W) / 0.5, (y * H) / 0.5, (z * L) / 0.8], esc: [r, r, r], sombra: false }));
      }
      registrar(corpoG, g);
      break;
    }
    case 'asas-arco-iris': {
      const faixas = [0xff5e5e, 0xffa63d, 0xffe047, 0x62cf5e, 0x4fb4f5, 0x9b72f2];
      for (const a of asas) {
        const g = new THREE.Group();
        faixas.forEach((cor, i) => {
          const matF = mat(cor, { side: THREE.DoubleSide, emissive: cor, emissiveIntensity: 0.18 });
          g.add(m(G.caixa, matF, {
            pos: [S * (0.08 + i * 0.075), 0.02, -S * 0.2],
            esc: [S * 0.072, 0.018, S * 0.36],
            rot: [0, -0.15 + i * 0.05, 0],
            sombra: false,
          }));
        });
        registrar(a.antebraco, g);
      }
      break;
    }
    case 'coroa-estrelas': {
      const g = new THREE.Group();
      const ouro = mat(0xffd247, { emissive: 0xffb324, emissiveIntensity: 0.45, metalness: 0.3, roughness: 0.3 });
      g.position.set(0, Rc * 0.86, Rc * 0.05);
      g.rotation.x = -0.1;
      g.add(m(G.cil, ouro, { esc: [Rc * 0.58, Rc * 0.14, Rc * 0.58] }));
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        g.add(m(G.octa, ouro, {
          pos: [Math.cos(a) * Rc * 0.54, Rc * 0.2, Math.sin(a) * Rc * 0.54],
          esc: [0.09, 0.14, 0.09],
          sombra: false,
        }));
      }
      registrar(cabeca, g);
      break;
    }
    default:
      break;
  }
  return adicionados;
}

export function criarBau() {
  const g = new THREE.Group();
  const madeira = mat(0x8e5630);
  const madeiraEsc = mat(0x6b3e20);
  const ouro = mat(0xf5c445, { metalness: 0.35, roughness: 0.35, emissive: 0x7a5410, emissiveIntensity: 0.2 });

  // Base
  g.add(m(G.caixa, madeira, { pos: [0, 0.45, 0], esc: [1.8, 0.9, 1.15] }));
  // Tampa curva
  g.add(m(G.cil, madeiraEsc, { pos: [0, 0.9, 0], esc: [0.57, 1.82, 0.57], rot: [0, 0, Math.PI / 2] }));
  // Faixas douradas e fecho
  for (const fx of [-0.72, 0.72]) {
    g.add(m(G.caixa, ouro, { pos: [fx, 0.46, 0], esc: [0.12, 0.94, 1.2] }));
    g.add(m(G.cil, ouro, { pos: [fx, 0.9, 0], esc: [0.6, 0.13, 0.6], rot: [0, 0, Math.PI / 2] }));
  }
  g.add(m(G.caixa, ouro, { pos: [0, 0.82, 0.6], esc: [0.34, 0.36, 0.1] }));
  g.add(m(G.octa, ouro, { pos: [0, 1.25, 0.56], esc: [0.18, 0.18, 0.08] }));
  return g;
}
