// enfeites.js — os 10 enfeites do Armário e o baú (Etapa B3), presos aos nós da anatomia de
// dragao.js (cabeca, pescoço, corpoG, asas).
//
// Este arquivo é igual na referência e no jogo (Games/ilhas-dos-dragoes/cena/enfeites.js). Mude
// aqui, tire a captura `?vista=enfeites` e copie.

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

/** Ponta da asa, no nó `antebraco`: é de onde sai o rastro de brilho (cena/efeitos.js). */
export const pontaDaAsa = S => [S * 0.56, 0.04, -S * 0.06];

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

// O pescoço sobe inclinado para a frente: `EIXO` é a direção dele e `FRENTE` aponta para o peito.
const EIXO = new THREE.Vector3(0, 0.82, 0.57).normalize();
const FRENTE = new THREE.Vector3(0, -0.57, 0.82).normalize();

/** Argola em volta do pescoço. `corDe(i)` pinta cada gomo (24 em volta). */
function gola(altura, raio, grossura, corDe) {
  const gomos = 24;
  const geo = new THREE.TorusGeometry(raio, grossura, 8, gomos).toNonIndexed();
  const n = geo.attributes.position.count;
  const cores = new Float32Array(n * 3);
  const porGomo = 6; // vértices por quadradinho
  const c = new THREE.Color();
  for (let i = 0; i < n; i += 1) {
    c.setHex(corDe(Math.floor(i / porGomo) % gomos));
    cores.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  const malhaGola = new THREE.Mesh(geo, mat(0xffffff, { vertexColors: true }));
  malhaGola.position.copy(EIXO).multiplyScalar(altura);
  malhaGola.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), EIXO);
  malhaGola.castShadow = true;
  return malhaGola;
}

/**
 * Pano deitado nas costas, rente ao corpo (um elipsoide W × H × L): vai de `z0` (perto do pescoço)
 * a `z1` (para o rabo). `meiaLargura(t)` e `corDe(linha)` dão a forma e as listras.
 */
function panoNasCostas({ W, H, L }, { z0, z1, centroX = 0, linhas, meiaLargura, corDe, folga = 0.05 }) {
  const ponto = (t, lado) => {
    const z = z0 + (z1 - z0) * t;
    const x = centroX + lado * meiaLargura(t);
    const resto = Math.max(0.04, 1 - (z / L) ** 2 - (x / W) ** 2);
    return [x, H * Math.sqrt(resto) + folga, z];
  };
  const pos = [];
  const cores = [];
  const c = new THREE.Color();
  for (let i = 0; i < linhas; i += 1) {
    const [t0, t1] = [i / linhas, (i + 1) / linhas];
    c.setHex(corDe(i));
    for (const [la, lb] of [[-1, -0.33], [-0.33, 0.33], [0.33, 1]]) {
      const [a, b, d, e] = [ponto(t0, la), ponto(t0, lb), ponto(t1, la), ponto(t1, lb)];
      pos.push(...a, ...b, ...e, ...a, ...e, ...d);
      for (let k = 0; k < 6; k += 1) cores.push(c.r, c.g, c.b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3));
  geo.computeVertexNormals();
  const malhaPano = new THREE.Mesh(geo, mat(0xffffff, { vertexColors: true, side: THREE.DoubleSide }));
  malhaPano.castShadow = true;
  return malhaPano;
}

const CORES_ARCO_IRIS = [0xff5e5e, 0xffa63d, 0xffe047, 0x62cf5e, 0x4fb4f5, 0x9b72f2];

function materialArcoIris(desvio, alcance) {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide });
  material.userData.separado = true;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uFaixas = { value: CORES_ARCO_IRIS.map(c => new THREE.Color(c)) };
    shader.uniforms.uDesvio = { value: new THREE.Vector2(desvio[0], desvio[1]) };
    shader.uniforms.uAlcance = { value: alcance };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec2 uDesvio;\nvarying vec2 vNaAsa;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvNaAsa = position.xz + uDesvio;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uFaixas[6];\nuniform float uAlcance;\nvarying vec2 vNaAsa;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        int faixa = int(clamp(floor((length(vNaAsa) / uAlcance - 0.16) / 0.84 * 6.0), 0.0, 5.0));
        diffuseColor.rgb = uFaixas[faixa];`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.16;');
  };
  material.customProgramCacheKey = () => 'asa-arco-iris';
  return material;
}

/**
 * Pinta a pele da asa em seis faixas, em arcos que abrem a partir do ombro. Recebe o mesmo
 * contorno da pele (de `criarAsa`), para as cores acabarem exatamente na beirada dela.
 */
function peleArcoIris(contorno, desvio, alcance, yMeio) {
  const chapa = new THREE.ShapeGeometry(new THREE.Shape(contorno.map(([x, z]) => new THREE.Vector2(x, z))), 6);
  chapa.rotateX(Math.PI / 2);
  const folha = chapa.toNonIndexed().attributes.position.array;
  // duas folhas, uma logo acima e outra logo abaixo da pele de verdade, para cobrir a cor dela
  const pos = new Float32Array(folha.length * 2);
  for (let i = 0; i < folha.length; i += 3) {
    pos.set([folha[i], yMeio + 0.022, folha[i + 2]], i);
    pos.set([folha[i], yMeio - 0.022, folha[i + 2]], folha.length + i);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, materialArcoIris(desvio, alcance));
}

/** Versão curva que acompanha exatamente as velas de `dragao-pele.js` (`velaDaAsa`). */
function peleArcoIrisVelas(velas, desvio, alcance) {
  const [NA, NB] = [5, 6];
  const mix = (a, b, t) => a + (b - a) * t;
  const pos = [];
  for (const [de, ate, origem, opts = {}] of velas) {
    const { fundo = 0.07, recorte = 0.16 } = opts;
    const larg = Math.hypot(de[0] - ate[0], de[1] - ate[1]);
    const grade = [];
    for (let i = 0; i <= NA; i += 1) {
      const linha = [];
      for (let j = 0; j <= NB; j += 1) {
        const b = j / NB;
        const arco = Math.sin(b * Math.PI);
        const a = (i / NA) * (1 - recorte * arco);
        const px = mix(de[0], ate[0], b) - origem[0];
        const pz = mix(de[1], ate[1], b) - origem[1];
        const y = -0.012 - fundo * larg * arco * Math.sin(Math.min(1, a) * 2.2);
        linha.push([origem[0] + px * a, y, origem[1] + pz * a]);
      }
      grade.push(linha);
    }
    for (const folga of [0.018, -0.018]) {
      for (let i = 1; i <= NA; i += 1) {
        for (let j = 1; j <= NB; j += 1) {
          const p00 = grade[i - 1][j - 1];
          const p01 = grade[i - 1][j];
          const p10 = grade[i][j - 1];
          const p11 = grade[i][j];
          if (folga > 0) {
            pos.push(
              p00[0], p00[1] + folga, p00[2], p10[0], p10[1] + folga, p10[2], p01[0], p01[1] + folga, p01[2],
              p01[0], p01[1] + folga, p01[2], p10[0], p10[1] + folga, p10[2], p11[0], p11[1] + folga, p11[2],
            );
          } else {
            pos.push(
              p00[0], p00[1] + folga, p00[2], p01[0], p01[1] + folga, p01[2], p10[0], p10[1] + folga, p10[2],
              p01[0], p01[1] + folga, p01[2], p11[0], p11[1] + folga, p11[2], p10[0], p10[1] + folga, p10[2],
            );
          }
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, materialArcoIris(desvio, alcance));
}

export function anexarEnfeite(dragao, id) {
  if (!dragao?.partes || !id) return [];
  const { cabeca, elosDoPescoco, corpoG, asas } = dragao.partes;
  const { P } = dragao.parametros;
  const Rc = P.cabeca;
  const W = P.corpoLarg;
  const H = P.corpoAlt;
  const L = P.corpoComp;
  const S = P.asa;
  const pescoco = elosDoPescoco[0];
  // o filhote quase não tem pescoço: a gola fica mais baixa e justa
  const alturaGola = P.pescoco > 1 ? 0.15 : 0.07;
  const adicionados = [];

  const registrar = (pai, grupo) => {
    grupo.name = 'enfeite-dragao';
    pai.add(grupo);
    adicionados.push(grupo);
  };

  switch (id) {
    case 'lenco': {
      const vermelho = 0xe64b3c;
      const bolinha = 0xffe9b8;
      const comPele = Boolean(dragao.partes.pele);
      const g = new THREE.Group();
      g.add(gola(alturaGola, comPele ? 0.395 : 0.335, 0.085, () => vermelho));
      // o nó no peito, com as duas pontinhas
      const no = new THREE.Group();
      no.position.copy(EIXO).multiplyScalar(alturaGola).addScaledVector(FRENTE, comPele ? 0.47 : 0.42);
      no.add(m(G.esfera, mat(vermelho), { esc: [0.1, 0.09, 0.09] }));
      for (const l of [1, -1]) {
        no.add(m(G.cone, mat(vermelho), { pos: [l * 0.1, -0.12, 0.02], esc: [0.07, 0.24, 0.05], rot: [0.2, 0, l * 0.65] }));
      }
      g.add(no);
      registrar(pescoco, g);
      // o bico do lenço deitado nas costas: é o lado que a criança vê voando
      const costas = new THREE.Group();
      const z0 = L * 0.44;
      const z1 = -L * 0.62;
      const meia = t => W * 0.82 * (1 - t) + 0.012;
      costas.add(panoNasCostas({ W, H, L }, { z0, z1, linhas: 6, meiaLargura: meia, corDe: () => vermelho }));
      for (const [t, l] of [[0.14, 0.5], [0.14, -0.5], [0.42, 0.45], [0.42, -0.45]]) {
        const x = l * meia(t);
        const z = z0 + (z1 - z0) * t;
        const y = H * Math.sqrt(Math.max(0.04, 1 - (z / L) ** 2 - (x / W) ** 2)) + 0.055;
        costas.add(m(G.esfera, mat(bolinha), { pos: [x, y, z], esc: [0.045, 0.018, 0.045], sombra: false }));
      }
      registrar(corpoG, costas);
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
      // A tira dá a volta na cabeça: sai dos óculos, na testa, e passa atrás, por baixo dos chifres.
      const tira = m(new THREE.TorusGeometry(1, 0.035, 6, 32), mat(0x6b472d), {
        pos: [0, Rc * 0.36, -Rc * 0.18], esc: [Rc * 0.94, Rc * 0.9, Rc * 2], rot: [1.122, 0, 0],
      });
      g.add(tira);
      const par = new THREE.Group();
      par.position.set(0, Rc * 0.78, Rc * 0.62);
      par.rotation.x = -0.88;
      for (const l of [1, -1]) {
        const lado = new THREE.Group();
        lado.position.set(l * Rc * 0.29, 0, 0.03);
        lado.rotation.y = l * 0.28;
        lado.add(m(G.toro, aro, { esc: [Rc * 0.23, Rc * 0.23, Rc * 0.3] }));
        lado.add(m(G.cil, lente, { esc: [Rc * 0.21, 0.07, Rc * 0.21], rot: [Math.PI / 2, 0, 0], sombra: false }));
        par.add(lado);
      }
      par.add(m(G.caixa, aro, { pos: [0, 0, 0.05], esc: [Rc * 0.16, 0.05, 0.05] }));
      g.add(par);
      registrar(cabeca, g);
      break;
    }
    case 'mochila': {
      const g = new THREE.Group();
      const azul = mat(0x4b8fe2);
      const tampa = mat(0xffa947);
      const bolso = mat(0xffe082);
      g.position.set(0, H * (dragao.partes.pele ? 0.95 : 0.84), -L * 0.12);
      g.rotation.x = -0.15;
      g.add(m(G.caixa, azul, { esc: [W * 0.92, 0.42, 0.38] }));
      g.add(m(G.caixa, tampa, { pos: [0, 0.18, 0.02], esc: [W * 0.98, 0.14, 0.42] }));
      g.add(m(G.caixa, bolso, { pos: [0, -0.05, -0.19], esc: [W * 0.6, 0.22, 0.12] }));
      registrar(corpoG, g);
      break;
    }
    case 'cachecol': {
      const roxo = 0x7a4fd6;
      const creme = 0xfff0cf;
      const comPele = Boolean(dragao.partes.pele);
      const listra = i => (Math.floor(i / 3) % 2 === 0 ? roxo : creme);
      const g = new THREE.Group();
      const raioBase = comPele ? (P.pescoco > 1 ? 0.415 : 0.385) : 0.35;
      g.add(gola(alturaGola - 0.02, raioBase, 0.11, listra));
      if (P.pescoco > 1) g.add(gola(alturaGola + 0.13, comPele ? 0.375 : 0.315, 0.09, i => listra(i + 3)));
      registrar(pescoco, g);
      const ponta = new THREE.Group();
      ponta.add(panoNasCostas({ W, H, L }, {
        z0: L * 0.55,
        z1: -L * 0.55,
        centroX: W * 0.3,
        linhas: 9,
        meiaLargura: t => W * 0.2 + t * 0.02,
        corDe: i => (i % 2 === 0 ? roxo : creme),
        folga: 0.06,
      }));
      registrar(corpoG, ponta);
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
      for (const a of asas) {
        const alcance = a.punho[0] + S * 0.56;
        const g1 = new THREE.Group();
        g1.add(a.velasExterna
          ? peleArcoIrisVelas(a.velasExterna, [a.punho[0], a.punho[2]], alcance)
          : peleArcoIris(a.externa, [a.punho[0], a.punho[2]], alcance, -0.01));
        registrar(a.antebraco, g1);
        const g2 = new THREE.Group();
        g2.add(a.velasInterna
          ? peleArcoIrisVelas(a.velasInterna, [0, 0], alcance)
          : peleArcoIris(a.interna, [0, 0], alcance, -0.015));
        registrar(a.ombro, g2);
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
