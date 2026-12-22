// relva.js — tufos de capim e florzinhas em volta do dragão (2 chamadas de desenho), com vento
// e geração incremental por quadras de 8 m (Etapa A4 do PLANO-J16-VISUAL.md).

import * as THREE from 'three';
import {
  COR_CHAO, ILHAS_DO_CEU, LUGARES, RIOS, alturaDoTerreno, corDoChao, criarSorteio,
  ilhasExtras, inclinacao, ruido, todasAsIlhas, topoDaIlhaDoCeu,
} from '../mundo.js';
import { FOLHAS, folhaDe } from '../folhas.js';
import { expansao } from '../expansao-ponte.js';
import { CAMINHO_CACHOEIRA } from '../amigos.js';
import { BICHOS_DADOS, posicaoDoBicho } from '../bichos.js';
import { ENTRADAS } from '../dados.js';
import { espalharMundo } from '../espalhamento.js';
import { ESTRELAS_DO_MUNDO } from '../estrelas.js';
import { circuloNaFaixa, obstaculosPerto } from '../obstaculos.js';
import { assinaturaDosPisos, pisosExtras } from '../pisos.js';
import { SEGREDOS_DADOS } from '../segredos.js';
import { alturaDaMalha } from './rios.js';

export const RAIO_DA_RELVA = 42;
export const QUADRA_DA_RELVA = 8;
const SUB = 7;
const MAX_TUFOS = 4600;
const MAX_FLORES = 420;
const MAX_CACHE = 600;
const ORCAMENTO_MS = 1.2;
const CORES_FLOR = [0xffffff, 0xffd84d, 0xff8fb8, 0xb79bff];
const VERDES = new Set([
  COR_CHAO.grama,
  COR_CHAO.gramaClara,
  COR_CHAO.gramaEscura,
  COR_CHAO.floresta,
  COR_CHAO.florestaEscura,
  COR_CHAO.musgo,
]);
const PLANTAS_DO_CADERNO_ESPALHADAS = new Set([
  'denteLeao', 'samambaia', 'liquen', 'musgo', 'edelvais',
  'arbusto', 'cogumelo1', 'cogumelo2', 'cogumelo3', 'araucaria', 'palmeira', 'mandacaru',
]);
const RAIOS_SEGREDOS = {
  'toca-sob-o-ninho': 4.5,
  'ossos-de-pedra': 4.5,
  'cogumelos-que-brilham': 3.5,
  'pegadas-de-pedra': 3.5,
  'ninho-do-dragao-folha': 3.3,
};
const VAZIO = new Float32Array(0);
const corTmp = new THREE.Color();

function tufo() {
  const pos = [];
  const alto = [];
  const folhas = 6;
  for (let i = 0; i < folhas; i += 1) {
    const a = (i / folhas) * Math.PI * 2 + 0.4 * (i % 2);
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const [r, h, larg, cai] = [0.1 + (i % 3) * 0.05, 0.42 + (i % 3) * 0.14, 0.055, 0.2 + (i % 2) * 0.1];
    const p = (lado, y, fora) => [c * (r + fora) - s * lado, y, s * (r + fora) + c * lado];
    const b0 = p(-larg, -0.08, 0);
    const b1 = p(larg, -0.08, 0);
    const m0 = p(-larg * 0.75, h * 0.6, cai * 0.4);
    const m1 = p(larg * 0.75, h * 0.6, cai * 0.4);
    const t = p(0, h, cai);
    pos.push(...b0, ...b1, ...m1, ...b0, ...m1, ...m0, ...m0, ...m1, ...t);
    alto.push(0, 0, 0.6, 0, 0.6, 0.6, 0.6, 0.6, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  // a luz do capim é a do chão: normal para cima, sem folhas pretas
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length / 3).fill([0, 1, 0]).flat(), 3));
  g.setAttribute('aAlto', new THREE.Float32BufferAttribute(alto, 1));
  return g;
}

function flor() {
  const pos = [];
  const alto = [];
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    const b = a + 0.62;
    const c = a - 0.62;
    pos.push(0, 0.46, 0, Math.cos(b) * 0.1, 0.5, Math.sin(b) * 0.1, Math.cos(a) * 0.19, 0.5, Math.sin(a) * 0.19);
    pos.push(0, 0.46, 0, Math.cos(a) * 0.19, 0.5, Math.sin(a) * 0.19, Math.cos(c) * 0.1, 0.5, Math.sin(c) * 0.1);
    alto.push(1, 1, 1, 1, 1, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length / 3).fill([0, 1, 0]).flat(), 3));
  g.setAttribute('aAlto', new THREE.Float32BufferAttribute(alto, 1));
  return g;
}

let gradesProibidas = {}; // uma por folha do mapa
let assinaturaGradeRelva = null;

function assinaturaIlhasExtras() {
  return `${ilhasExtras().map(i => `${i.id}:${i.fase ?? 0}:${(i.marcas ?? []).join('+')}`).join(',')}|${assinaturaDosPisos()}`;
}

const chaveGrade = (gx, gz) => gx * 4096 + gz;

function inserirItemGrade(grade, minX, minZ, maxX, maxZ, item) {
  const gx0 = Math.floor(minX / QUADRA_DA_RELVA);
  const gx1 = Math.floor(maxX / QUADRA_DA_RELVA);
  const gz0 = Math.floor(minZ / QUADRA_DA_RELVA);
  const gz1 = Math.floor(maxZ / QUADRA_DA_RELVA);
  for (let gx = gx0; gx <= gx1; gx += 1) {
    for (let gz = gz0; gz <= gz1; gz += 1) {
      const k = chaveGrade(gx, gz);
      let lista = grade.get(k);
      if (!lista) {
        lista = [];
        grade.set(k, lista);
      }
      lista.push(item);
    }
  }
}

function inserirDisco(grade, x, z, r, y = null) {
  inserirItemGrade(grade, x - r, z - r, x + r, z + r, { tipo: 'disco', x, z, y, r, rSq: r * r });
}

function inserirSegmento(grade, ax, az, bx, bz, r) {
  inserirItemGrade(
    grade,
    Math.min(ax, bx) - r,
    Math.min(az, bz) - r,
    Math.max(ax, bx) + r,
    Math.max(az, bz) + r,
    { tipo: 'seg', ax, az, bx, bz, rSq: r * r },
  );
}

function distSegSq(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq <= 1e-8) return (px - ax) ** 2 + (pz - az) ** 2;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  const cx = ax + dx * t;
  const cz = az + dz * t;
  return (px - cx) ** 2 + (pz - cz) ** 2;
}

/** Constrói uma única vez por folha o índice espacial do que não pode ter capim em cima. */
function garantirGradeProibida(folha = 1) {
  const assinatura = assinaturaIlhasExtras();
  if (assinaturaGradeRelva !== assinatura) {
    assinaturaGradeRelva = assinatura;
    gradesProibidas = {};
  }
  if (!gradesProibidas[folha]) {
    const grade = new Map();
    if (folha === 1) proibirLugaresDaFolha1(grade);
    proibirPlantasDoCaderno(grade, folha);
    // Aquece a grade de obstáculos para evitar trava no primeiro quadro de voo
    obstaculosPerto(FOLHAS[folha].x, FOLHAS[folha].z);
    gradesProibidas[folha] = grade;
  }
  return gradesProibidas[folha];
}

/** As plantas espalhadas que estão no caderno ficam com 1,5 m limpos em volta. */
function proibirPlantasDoCaderno(grade, folha) {
  const { porIlha } = espalharMundo([], folha);
  for (const itens of Object.values(porIlha)) {
    for (const item of itens) {
      if (PLANTAS_DO_CADERNO_ESPALHADAS.has(item.tipo)) {
        inserirDisco(grade, item.x, item.z, 1.5);
      }
    }
  }
}

/** Lugares planos, rios, segredos, bichos, plantas com ponto marcado e estrelas: tudo mora na folha 1. */
function proibirLugaresDaFolha1(grade) {
  const misteriosa = ilhasExtras().find(i => i.id === 'misteriosa');

  // 1. Lugares planos (Ninho, Relógio de Sol, Campo de Pouso, Lago, mirantes, etc.)
  for (const l of LUGARES) {
    if (l.plano) inserirDisco(grade, l.x, l.z, l.plano);
  }
  // A base das casas da Parte 4: sem a clareira, o capim fura o piso.
  for (const p of pisosExtras()) inserirDisco(grade, p.x, p.z, p.clareira);
  const fumarolas = misteriosa?.semCapim?.fumarolas ?? expansao()?.FUMAROLAS ?? [];
  if ((misteriosa?.fase ?? 0) >= 1) {
    for (const f of fumarolas) {
      inserirDisco(grade, f.x, f.z, 2.5);
    }
  }

  // 2. Fitas dos rios (geleira, riacho, cachoeira dos Picos e riacho da Ilha Misteriosa na fase >= 2)
  const rios = [RIOS.geleira, RIOS.riacho, CAMINHO_CACHOEIRA];
  const riachoIlha = misteriosa?.semCapim?.riacho ?? expansao()?.RIACHO_DA_ILHA ?? null;
  if ((misteriosa?.fase ?? 0) >= 2 && riachoIlha) {
    rios.push(riachoIlha);
  }
  for (const caminho of rios) {
    const curva = new THREE.CatmullRomCurve3(
      caminho.pontos.map(([x, z], i) => new THREE.Vector3(x, caminho.larguras[i], z)),
      false,
      'centripetal',
    );
    const total = Math.max(2, Math.round(curva.getLength() / 1.5));
    let ant = curva.getPointAt(0);
    for (let i = 1; i <= total; i += 1) {
      const atual = curva.getPointAt(i / total);
      inserirSegmento(grade, ant.x, ant.z, atual.x, atual.z, Math.max(ant.y, atual.y) + 1.0);
      ant = atual;
    }
  }

  // 3. Objetos de segredo
  for (const s of SEGREDOS_DADOS) {
    if (s.id === 'aurora-austral') continue;
    if (s.y !== null && s.y < 0) continue;
    inserirDisco(grade, s.x, s.z, RAIOS_SEGREDOS[s.id] ?? 2.5, s.y);
  }

  // 4. Bichos pequenos (1,5 m limpos na casa e em todo o trajeto pelo chão)
  for (const b of BICHOS_DADOS) {
    if (b.jeito !== 'andar' && b.jeito !== 'parado') continue;
    if (b.yFixo !== undefined && b.yFixo < 0) continue;
    inserirDisco(grade, b.x, b.z, 1.5);
    if (b.jeito === 'andar') {
      const passos = 24;
      let ant = posicaoDoBicho(b, 0);
      for (let k = 1; k <= passos; k += 1) {
        const atual = posicaoDoBicho(b, (k / passos) * 44);
        inserirSegmento(grade, ant.x, ant.z, atual.x, atual.z, 1.5);
        ant = atual;
      }
    }
  }

  // 5. Plantas do caderno com ponto marcado (1,5 m limpos)
  for (const e of ENTRADAS) {
    if (e.aba !== 'plantas') continue;
    if (e.onde?.tipo === 'ponto' && (e.onde.y === undefined || e.onde.y >= 0)) {
      inserirDisco(grade, e.onde.x, e.onde.z, 1.5, e.onde.y ?? null);
    } else if (e.onde?.tipo === 'pontos') {
      for (const p of e.onde.pontos) {
        inserirDisco(grade, p.x, p.z, 1.5);
      }
    }
  }

  // 6. Estrelas perto do chão e nas Ilhas do Céu (1,5 m limpos)
  for (const est of ESTRELAS_DO_MUNDO) {
    if (!est.submersa) inserirDisco(grade, est.x, est.z, 1.5, est.y);
  }
}

/** Confere se um ponto (x, z, y) cai dentro de alguma área proibida para capim e flores. */
export function estaProibidoNaRelva(x, z, y) {
  const grade = garantirGradeProibida(folhaDe(x));
  const lista = grade.get(chaveGrade(Math.floor(x / QUADRA_DA_RELVA), Math.floor(z / QUADRA_DA_RELVA)));
  if (lista) {
    for (const item of lista) {
      if (item.tipo === 'disco') {
        if (item.y !== null && Math.abs(y - item.y) > 5) continue;
        if ((x - item.x) ** 2 + (z - item.z) ** 2 < item.rSq) return true;
      } else if (distSegSq(x, z, item.ax, item.az, item.bx, item.bz) < item.rSq) {
        return true;
      }
    }
  }

  for (const o of obstaculosPerto(x, z)) {
    if (o.tipo === 'ilhaDoCeu') continue;
    const c = circuloNaFaixa(o, y - 0.4, y + 0.8);
    if (c && Math.hypot(x - c.x, z - c.z) < c.raio + 1) return true;
  }
  return false;
}

function ilhaDoCeuEm(x, z) {
  for (const ic of ILHAS_DO_CEU) {
    if (Math.hypot(x - ic.x, z - ic.z) <= ic.raio * 0.94) return ic;
  }
  return null;
}

function quadraTemTerra(cx, cz) {
  for (const ilha of todasAsIlhas()) {
    if (Math.hypot(cx - ilha.x, cz - ilha.z) <= ilha.raio * 1.15 + QUADRA_DA_RELVA) return true;
  }
  for (const ic of ILHAS_DO_CEU) {
    if (Math.hypot(cx - ic.x, cz - ic.z) <= ic.raio + QUADRA_DA_RELVA) return true;
  }
  return false;
}

function gravarInstancia(matOut, corOut, n, x, y, z, giro, sx, sy, sz, hex) {
  const mOff = n * 16;
  const c = Math.cos(giro);
  const s = Math.sin(giro);
  matOut[mOff] = c * sx;
  matOut[mOff + 1] = 0;
  matOut[mOff + 2] = -s * sx;
  matOut[mOff + 3] = 0;
  matOut[mOff + 4] = 0;
  matOut[mOff + 5] = sy;
  matOut[mOff + 6] = 0;
  matOut[mOff + 7] = 0;
  matOut[mOff + 8] = s * sz;
  matOut[mOff + 9] = 0;
  matOut[mOff + 10] = c * sz;
  matOut[mOff + 11] = 0;
  matOut[mOff + 12] = x;
  matOut[mOff + 13] = y;
  matOut[mOff + 14] = z;
  matOut[mOff + 15] = 1;

  corTmp.setHex(hex);
  const cOff = n * 3;
  corOut[cOff] = corTmp.r;
  corOut[cOff + 1] = corTmp.g;
  corOut[cOff + 2] = corTmp.b;
}

/** Gera deterministicamente os tufos e flores da quadra de 8×8 m `(qx, qz)`. */
export function gerarQuadra(qx, qz) {
  const cx = (qx + 0.5) * QUADRA_DA_RELVA;
  const cz = (qz + 0.5) * QUADRA_DA_RELVA;
  if (!quadraTemTerra(cx, cz)) {
    return { tufosMat: VAZIO, tufosCor: VAZIO, tufosN: 0, floresMat: VAZIO, floresCor: VAZIO, floresN: 0 };
  }

  const semente = (Math.imul(qx, 73856093) ^ Math.imul(qz, 19349663) ^ 0x9e3779b9) >>> 0;
  const sorte = criarSorteio(semente);
  sorte();

  const maxCelulas = SUB * SUB;
  const tufosMat = new Float32Array(maxCelulas * 16);
  const tufosCor = new Float32Array(maxCelulas * 3);
  const floresMat = new Float32Array(maxCelulas * 16);
  const floresCor = new Float32Array(maxCelulas * 3);
  let tufosN = 0;
  let floresN = 0;

  for (let sx = 0; sx < SUB; sx += 1) {
    for (let sz = 0; sz < SUB; sz += 1) {
      const rx = sorte();
      const rz = sorte();
      const rMancha = sorte();
      const rGiro = sorte();
      const rEsc1 = sorte();
      const rEsc2 = sorte();
      const rFlor = sorte();
      const rFlorEsc = sorte();
      const rFlorCor = sorte();

      const x = (qx + (sx + rx) / SUB) * QUADRA_DA_RELVA;
      const z = (qz + (sz + rz) / SUB) * QUADRA_DA_RELVA;
      const mancha = ruido(x / 11, z / 11, 91);
      if (rMancha > 0.72 + mancha * 0.5) continue;

      const ic = ilhaDoCeuEm(x, z);
      let y;
      let hex;
      if (ic) {
        y = topoDaIlhaDoCeu(ic, x, z);
        if (y === -Infinity) continue;
        hex = COR_CHAO.grama;
      } else {
        const h = alturaDoTerreno(x, z);
        if (h < 2.6) continue;
        const n = ruido(x / 9, z / 9, 5);
        hex = corDoChao(x, h, z, inclinacao(x, z), n);
        if (!VERDES.has(hex)) continue;
        y = alturaDaMalha(alturaDoTerreno, x, z);
      }

      if (estaProibidoNaRelva(x, z, y)) continue;
      const giro = rGiro * Math.PI * 2;
      const t = 0.6 + rEsc1 * 0.5 + Math.max(0, mancha) * 0.35;
      gravarInstancia(tufosMat, tufosCor, tufosN, x, y, z, giro, t, t * (0.8 + rEsc2 * 0.5), t, hex);
      tufosN += 1;

      if (ruido(x / 6, z / 6, 37) > 0.2 && rFlor < 0.5) {
        const fx = x + 0.3;
        const fz = z;
        let fy;
        let florPermitida = false;
        if (ic) {
          if (Math.hypot(fx - ic.x, fz - ic.z) <= ic.raio * 0.94) {
            fy = topoDaIlhaDoCeu(ic, fx, fz);
            florPermitida = fy !== -Infinity && !estaProibidoNaRelva(fx, fz, fy);
          }
        } else if (alturaDoTerreno(fx, fz) >= 2.6) {
          fy = alturaDaMalha(alturaDoTerreno, fx, fz);
          florPermitida = !estaProibidoNaRelva(fx, fz, fy);
        }
        if (florPermitida) {
          const tf = 0.62 + rFlorEsc * 0.35;
          const corFlor = CORES_FLOR[Math.floor(rFlorCor * 4)];
          gravarInstancia(floresMat, floresCor, floresN, fx, fy, fz, giro, tf, tf, tf, corFlor);
          floresN += 1;
        }
      }
    }
  }

  return {
    tufosMat: tufosN ? tufosMat.subarray(0, tufosN * 16) : VAZIO,
    tufosCor: tufosN ? tufosCor.subarray(0, tufosN * 3) : VAZIO,
    tufosN,
    floresMat: floresN ? floresMat.subarray(0, floresN * 16) : VAZIO,
    floresCor: floresN ? floresCor.subarray(0, floresN * 3) : VAZIO,
    floresN,
  };
}

function alturaDeReferencia(x, y, z) {
  let chao = Math.max(0, alturaDoTerreno(x, z));
  for (const ic of ILHAS_DO_CEU) {
    const topo = topoDaIlhaDoCeu(ic, x, z);
    if (topo > chao) {
      chao = topo;
    } else if (Math.hypot(x - ic.x, z - ic.z) <= ic.raio + RAIO_DA_RELVA && y >= ic.y - 10) {
      chao = Math.max(chao, ic.y);
    }
  }
  return chao;
}

export function criarRelva(cena, { qualidade = 'normal', folha = 1 } = {}) {
  const uTempo = { value: 0 };
  const uFoco = { value: new THREE.Vector3() };
  const uCorpo = { value: new THREE.Vector3(0, -1000, 0) };
  // Trilha das pegadas do Faro (x0, z0, x1, z1); uComTrilha = 0 quando não há pegadas.
  const uTrilha = { value: new THREE.Vector4() };
  const uComTrilha = { value: 0 };
  // Capim e flores usam o MESMO programa: o three escolhe o programa pelo texto do
  // onBeforeCompile, que é igual nos dois. Por isso o “clarear pela altura” vale para os
  // dois; nas flores aAlto = 1, então elas saem ×1,35, como na referência aprovada.
  const material = () => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide });
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { uTempo, uFoco, uCorpo, uTrilha, uComTrilha });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aAlto;\nuniform float uTempo;\nuniform vec3 uFoco;\nuniform vec3 uCorpo;\nuniform vec4 uTrilha;\nuniform float uComTrilha;\nvarying float vAlto;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vAlto = aAlto;
          vec3 pe = instanceMatrix[3].xyz;
          transformed *= 1.0 - smoothstep(${(RAIO_DA_RELVA * 0.7).toFixed(1)}, ${RAIO_DA_RELVA.toFixed(1)}, distance(pe.xz, uFoco.xz));
          float brisa = sin(uTempo * 1.7 + pe.x * 0.22 + pe.z * 0.16) * 0.10 + sin(uTempo * 3.9 + pe.x * 1.3) * 0.035;
          transformed.xz += vec2(brisa, brisa * 0.6) * aAlto;
          // o capim abre onde o dragão pisa ou passa rente
          vec2 fuga = pe.xz - uCorpo.xz;
          float pisa = (1.0 - smoothstep(0.4, 2.4, length(fuga))) * (1.0 - smoothstep(0.5, 4.0, abs(pe.y - uCorpo.y)));
          transformed.y *= 1.0 - 0.65 * pisa;
          // o capim abre caminho para as pegadas do Faro: sem isto, elas somem depois de 4 m
          vec2 ab = uTrilha.zw - uTrilha.xy;
          float k = clamp(dot(pe.xz - uTrilha.xy, ab) / max(dot(ab, ab), 0.0001), 0.0, 1.0);
          float naTrilha = uComTrilha * (1.0 - smoothstep(1.3, 2.1, distance(pe.xz, uTrilha.xy + ab * k)));
          transformed *= 1.0 - 0.85 * naTrilha;`)
        // a normal é sempre "para cima": sem isto a folha de costas fica preta
        .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalMatrix * vec3(0.0, 1.0, 0.0);');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vAlto;')
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(0.82, 1.35, vAlto);');
    };
    return m;
  };

  const capim = new THREE.InstancedMesh(tufo(), material(), MAX_TUFOS);
  const flores = new THREE.InstancedMesh(flor(), material(), MAX_FLORES);
  for (const inst of [capim, flores]) {
    inst.frustumCulled = false;
    inst.castShadow = false;
    inst.receiveShadow = true;
    inst.setColorAt(0, corTmp.setHex(0xffffff));
    inst.count = 0;
    cena.add(inst);
  }

  const cache = new Map();
  let ativo = qualidade !== 'leve';
  let ultimoX = Infinity;
  let ultimoZ = Infinity;
  let pendente = false;
  let pisosUsados = assinaturaDosPisos();

  if (ativo) garantirGradeProibida(folha);

  function guardarNoCache(k, q) {
    if (cache.size >= MAX_CACHE) {
      const maisAntiga = cache.keys().next().value;
      cache.delete(maisAntiga);
    }
    cache.set(k, q);
  }

  function reconstruirBuffers(lista) {
    const capMat = capim.instanceMatrix.array;
    const capCor = capim.instanceColor.array;
    const florMat = flores.instanceMatrix.array;
    const florCor = flores.instanceColor.array;
    let nt = 0;
    let nf = 0;

    for (const q of lista) {
      if (q.tufosN > 0 && nt < MAX_TUFOS) {
        const cabem = Math.min(q.tufosN, MAX_TUFOS - nt);
        capMat.set(cabem === q.tufosN ? q.tufosMat : q.tufosMat.subarray(0, cabem * 16), nt * 16);
        capCor.set(cabem === q.tufosN ? q.tufosCor : q.tufosCor.subarray(0, cabem * 3), nt * 3);
        nt += cabem;
      }
      if (q.floresN > 0 && nf < MAX_FLORES) {
        const cabem = Math.min(q.floresN, MAX_FLORES - nf);
        florMat.set(cabem === q.floresN ? q.floresMat : q.floresMat.subarray(0, cabem * 16), nf * 16);
        florCor.set(cabem === q.floresN ? q.floresCor : q.floresCor.subarray(0, cabem * 3), nf * 3);
        nf += cabem;
      }
      if (nt >= MAX_TUFOS && nf >= MAX_FLORES) break;
    }

    capim.count = nt;
    flores.count = nf;
    if (nt > 0) {
      capim.instanceMatrix.needsUpdate = true;
      capim.instanceColor.needsUpdate = true;
    }
    if (nf > 0) {
      flores.instanceMatrix.needsUpdate = true;
      flores.instanceColor.needsUpdate = true;
    }
  }

  /** `trilha`: o trecho das pegadas do Faro (`efeitos.trilhaDoFaro()`), ou `null`. */
  function atualizar(t, foco, { imediato = false, congelarVento = false, trilha = null } = {}) {
    if (!ativo || !foco) return;
    if (!congelarVento) uTempo.value = t;
    uFoco.value.copy(foco);
    uCorpo.value.copy(foco);
    uComTrilha.value = trilha ? 1 : 0;
    if (trilha) uTrilha.value.set(trilha.ax, trilha.az, trilha.bx, trilha.bz);

    const chao = alturaDeReferencia(foco.x, foco.y, foco.z);
    const alto = foco.y - chao > 34;
    capim.visible = !alto;
    flores.visible = !alto;
    if (alto) return;

    // As casas apareceram no meio do jogo: as quadras já plantadas ali são refeitas, sem capim.
    if (pisosUsados !== assinaturaDosPisos()) {
      pisosUsados = assinaturaDosPisos();
      cache.clear();
      ultimoX = Infinity;
      ultimoZ = Infinity;
    }

    const distMove = Math.hypot(foco.x - ultimoX, foco.z - ultimoZ);
    if (!imediato && !pendente && distMove < 3.5) return;

    const inicio = performance.now();
    const r = RAIO_DA_RELVA + 3.5;
    const rSq = r * r;
    const qx0 = Math.floor((foco.x - r) / QUADRA_DA_RELVA);
    const qx1 = Math.floor((foco.x + r) / QUADRA_DA_RELVA);
    const qz0 = Math.floor((foco.z - r) / QUADRA_DA_RELVA);
    const qz1 = Math.floor((foco.z + r) / QUADRA_DA_RELVA);

    const alvos = [];
    for (let qx = qx0; qx <= qx1; qx += 1) {
      const minX = qx * QUADRA_DA_RELVA;
      const maxX = minX + QUADRA_DA_RELVA;
      const cx = minX + QUADRA_DA_RELVA * 0.5;
      const dxB = foco.x < minX ? minX - foco.x : (foco.x > maxX ? foco.x - maxX : 0);
      for (let qz = qz0; qz <= qz1; qz += 1) {
        const minZ = qz * QUADRA_DA_RELVA;
        const maxZ = minZ + QUADRA_DA_RELVA;
        const dzB = foco.z < minZ ? minZ - foco.z : (foco.z > maxZ ? foco.z - maxZ : 0);
        if (dxB * dxB + dzB * dzB > rSq) continue;
        const cz = minZ + QUADRA_DA_RELVA * 0.5;
        alvos.push({
          qx,
          qz,
          chave: chaveGrade(qx, qz),
          distSq: (cx - foco.x) ** 2 + (cz - foco.z) ** 2,
        });
      }
    }
    alvos.sort((a, b) => a.distSq - b.distSq);

    let geradas = 0;
    let aindaFalta = false;
    const prontas = [];

    for (const alvo of alvos) {
      let q = cache.get(alvo.chave);
      if (q) {
        // vai para o fim da fila: o cache joga fora a quadra usada há mais tempo
        cache.delete(alvo.chave);
        cache.set(alvo.chave, q);
      } else {
        if (!imediato && geradas > 0 && performance.now() - inicio >= ORCAMENTO_MS) {
          aindaFalta = true;
          continue;
        }
        q = gerarQuadra(alvo.qx, alvo.qz);
        guardarNoCache(alvo.chave, q);
        geradas += 1;
      }
      prontas.push(q);
    }

    pendente = aindaFalta;
    if (geradas > 0 || distMove >= 3.5 || imediato) {
      reconstruirBuffers(prontas);
      ultimoX = foco.x;
      ultimoZ = foco.z;
    }
  }

  function aplicarQualidade(modo) {
    ativo = modo !== 'leve';
    if (!ativo) {
      capim.visible = false;
      flores.visible = false;
      capim.count = 0;
      flores.count = 0;
      ultimoX = Infinity;
      ultimoZ = Infinity;
      pendente = false;
      return;
    }
    garantirGradeProibida(folha);
    ultimoX = Infinity;
    ultimoZ = Infinity;
  }

  return {
    capim,
    flores,
    uTempo,
    uComTrilha,
    uTrilha,
    atualizar,
    aplicarQualidade,
  };
}
