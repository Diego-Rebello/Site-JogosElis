// pecas-jardim.js — peças 3D do Jardim Gigante (R6 / N3A–N3E).
//
// Orçamento:
// - Todas as flores gigantes usam InstancedMesh (1 malha por parte: caule, folhas, botão, pétalas por cor).
// - Cada flor tem ~100–130 triângulos; ~75 flores ≈ 10k triângulos no total.
// - Farol com feixe aditivo sem névoa e fiapos correndo a 135° (W6).

import * as THREE from 'three';
import { juntarComCores, mat } from '../../../Games/ilhas-dos-dragoes/cena/pecas.js';
import {
  CORES_FLORES, CURVA_DO_RABO, FLORES_DO_JARDIM, FRUTOS_JARDIM, ORDEM_CORES_FLORES,
} from './jardim-gigante.js';

function cil(cor, rs, ri, a, seg, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rs, ri, a, seg), mat(cor, { flatShading: true }));
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  return m;
}

function cone(cor, r, a, seg, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, a, seg), mat(cor, { flatShading: true }));
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  return m;
}

function esfera(cor, r, seg, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, seg), mat(cor, { flatShading: true }));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  return m;
}

function cubo(cor, l, a, p, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(l, a, p), mat(cor, { flatShading: true }));
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  return m;
}

// ---------------------------------------------------------------------------------------------
// Flores gigantes instanciadas (4–8 m, botão e aberta, 4 cores)
// ---------------------------------------------------------------------------------------------

function geometriaBotao() {
  const g = new THREE.IcosahedronGeometry(1.45, 0);
  g.scale(0.88, 1.35, 0.88);
  return g;
}

function geometriaPetalaCorola() {
  const grupo = new THREE.Group();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const petala = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.15, 0),
      mat(0xffffff, { flatShading: true }),
    );
    petala.scale.set(1.25, 0.34, 0.78);
    petala.position.set(Math.cos(a) * 1.95, 0.15, Math.sin(a) * 1.95);
    petala.rotation.y = -a;
    petala.rotation.z = 0.22;
    grupo.add(petala);
  }
  // `juntarComCores` devolve um grupo com a malha dentro
  return juntarComCores(grupo).children[0].geometry;
}

export function criarFloresGigantes(alturaFn, flores = FLORES_DO_JARDIM) {
  const grupo = new THREE.Group();
  grupo.name = 'jardim-flores-gigantes';

  const geoCaule = new THREE.CylinderGeometry(0.42, 0.62, 1, 6);
  const matCaule = mat(0x4b9946, { flatShading: true });
  const meshCaules = new THREE.InstancedMesh(geoCaule, matCaule, flores.length);
  meshCaules.castShadow = false;
  meshCaules.receiveShadow = true;

  const geoFolha = new THREE.IcosahedronGeometry(1.2, 0);
  geoFolha.scale(1.6, 0.25, 0.85);
  const matFolha = mat(0x5eb84f, { flatShading: true });
  const meshFolhas = new THREE.InstancedMesh(geoFolha, matFolha, flores.length * 2);

  const porCor = {};
  for (const c of ORDEM_CORES_FLORES) {
    porCor[c] = flores.filter(f => f.cor === c);
  }

  const geoBotao = geometriaBotao();
  const geoCorola = geometriaPetalaCorola();
  const geoMiolo = new THREE.IcosahedronGeometry(1.05, 0);
  geoMiolo.scale(1, 0.45, 1);
  const matMiolo = mat(0xffe066, { flatShading: true });

  const instBotoes = {};
  const instCorolas = {};
  const instMiolos = {};

  for (const c of ORDEM_CORES_FLORES) {
    const lista = porCor[c];
    const corHex = CORES_FLORES[c].hex;
    // cor por instância: o botão da missão é bem colorido, e o que ainda não pode abrir, verdinho
    instBotoes[c] = new THREE.InstancedMesh(geoBotao, mat(0xffffff, { flatShading: true }), Math.max(1, lista.length));
    instCorolas[c] = new THREE.InstancedMesh(geoCorola, mat(corHex, { flatShading: true }), Math.max(1, lista.length));
    instMiolos[c] = new THREE.InstancedMesh(geoMiolo, matMiolo, Math.max(1, lista.length));
    instBotoes[c].count = lista.length;
    instCorolas[c].count = lista.length;
    instMiolos[c].count = lista.length;
    grupo.add(instBotoes[c], instCorolas[c], instMiolos[c]);
  }
  grupo.add(meshCaules, meshFolhas);

  // Anel de espinhos para os 4 botões altos do Desafio
  const floresEspinhos = flores.filter(f => f.espinhos);
  const grupoEspinhos = new THREE.Group();
  grupoEspinhos.name = 'jardim-espinhos';
  const matEspinho = mat(0x52463a, { flatShading: true });
  for (const f of floresEspinhos) {
    const yChao = Math.max(0, alturaFn(f.x, f.z));
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const esp = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.4, 5), matEspinho);
      esp.position.set(f.x + Math.cos(a) * 2.1, yChao + 1.0, f.z + Math.sin(a) * 2.1);
      esp.rotation.z = -Math.cos(a) * 0.45;
      esp.rotation.x = Math.sin(a) * 0.45;
      grupoEspinhos.add(esp);
    }
  }
  if (floresEspinhos.length > 0) {
    const malhaEspinhos = juntarComCores(grupoEspinhos);
    malhaEspinhos.name = 'jardim-espinhos';
    grupo.add(malhaEspinhos);
  }

  const dummy = new THREE.Object3D();
  const baseY = flores.map(f => Math.max(0, alturaFn(f.x, f.z)));
  let chaveUltima = '';
  // De longe só metade é desenhada: a mesma metade no caule, na folha e na flor, senão sobra flor sem caule.
  const metade = Math.ceil(flores.length / 2);
  const metadePorCor = Object.fromEntries(ORDEM_CORES_FLORES.map(c => [c, flores.slice(0, metade).filter(f => f.cor === c).length]));
  const VERDE = new THREE.Color(0x7fb65a);
  const corViva = Object.fromEntries(ORDEM_CORES_FLORES.map(c => [c, new THREE.Color(CORES_FLORES[c].hex)]));
  const corVerdinha = Object.fromEntries(ORDEM_CORES_FLORES.map(c => [c, corViva[c].clone().lerp(VERDE, 0.93)]));

  /** `daMissao`: ids dos botões que ela pode abrir neste nível. Sem ele, todo botão de missão conta. */
  function aplicarEstado({ abertasSet = new Set(), daMissao = null, jardimAberto = false, balancarId = null, tempoBalanco = 0, reduzido = false } = {}) {
    meshCaules.count = reduzido ? metade : flores.length;
    meshFolhas.count = meshCaules.count * 2;

    const chave = `${jardimAberto ? 1 : 0}|${reduzido ? 1 : 0}|${balancarId ?? ''}|${daMissao?.size ?? ''}|${[...abertasSet].sort().join(',')}`;
    if (!balancarId && chave === chaveUltima) return;
    chaveUltima = chave;

    const idxCor = { amarelo: 0, rosa: 0, roxo: 0, coral: 0 };
    flores.forEach((f, i) => {
      const y = baseY[i];
      const h = f.altura;
      const bal = balancarId === f.id ? Math.sin(tempoBalanco * 18) * 0.14 : 0;

      // Caule
      dummy.position.set(f.x, y + h / 2 - 0.15, f.z);
      dummy.rotation.set(0, f.giro ?? 0, bal);
      dummy.scale.set(1, h + 0.3, 1);
      dummy.updateMatrix();
      meshCaules.setMatrixAt(i, dummy.matrix);

      // 2 folhas no caule
      for (let l = 0; l < 2; l += 1) {
        const a = (f.giro ?? i * 1.1) + l * Math.PI + 0.4;
        dummy.position.set(f.x + Math.cos(a) * 1.25, y + h * (0.35 + l * 0.2), f.z + Math.sin(a) * 1.25);
        dummy.rotation.set(0, -a, 0.28);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        meshFolhas.setMatrixAt(i * 2 + l, dummy.matrix);
      }

      const aberta = jardimAberto || f.abertaInicial || abertasSet.has(f.id);
      const k = idxCor[f.cor];
      idxCor[f.cor] += 1;

      // Botão (encolhe a 0 quando aberto)
      dummy.position.set(f.x + Math.sin(bal) * 0.8, y + h + 0.55, f.z);
      dummy.rotation.set(0, f.giro ?? i * 0.7, bal);
      const missao = f.papel === 'botao' && (daMissao ? daMissao.has(f.id) : true);
      dummy.scale.setScalar(aberta ? 0.0001 : (missao ? 1.25 : 0.72));
      dummy.updateMatrix();
      instBotoes[f.cor].setMatrixAt(k, dummy.matrix);
      instBotoes[f.cor].setColorAt(k, missao ? corViva[f.cor] : corVerdinha[f.cor]);

      // Corola aberta + miolo amarelo
      const esc = aberta ? 1.0 : 0.0001;
      dummy.position.set(f.x + Math.sin(bal) * 0.8, y + h + 0.2, f.z);
      dummy.rotation.set(0, (f.giro ?? i * 0.7), bal);
      dummy.scale.setScalar(esc);
      dummy.updateMatrix();
      instCorolas[f.cor].setMatrixAt(k, dummy.matrix);

      dummy.position.set(f.x + Math.sin(bal) * 0.8, y + h + 0.52, f.z);
      dummy.rotation.set(0, 0, bal);
      dummy.scale.setScalar(esc);
      dummy.updateMatrix();
      instMiolos[f.cor].setMatrixAt(k, dummy.matrix);
    });

    meshCaules.instanceMatrix.needsUpdate = true;
    meshFolhas.instanceMatrix.needsUpdate = true;
    for (const c of ORDEM_CORES_FLORES) {
      const n = reduzido ? metadePorCor[c] : porCor[c].length;
      instBotoes[c].count = n;
      instCorolas[c].count = n;
      instMiolos[c].count = n;
      instBotoes[c].instanceMatrix.needsUpdate = true;
      if (instBotoes[c].instanceColor) instBotoes[c].instanceColor.needsUpdate = true;
      instCorolas[c].instanceMatrix.needsUpdate = true;
      instMiolos[c].instanceMatrix.needsUpdate = true;
    }
  }

  aplicarEstado();
  grupo.userData = { aplicarEstado };
  return grupo;
}

// ---------------------------------------------------------------------------------------------
// Colmeia e abelha gigante
// ---------------------------------------------------------------------------------------------

export function colmeiaGigante() {
  const g = new THREE.Group();
  g.name = 'jardim-colmeia';
  // Tronco-suporte
  const base = new THREE.Group();
  base.add(cil(0x8c5a32, 0.9, 1.3, 3.2, 8, 0, 1.6, 0));
  base.add(cil(0x6b4423, 2.2, 2.5, 0.5, 10, 0, 3.1, 0));
  // Cúpula em anéis dourados
  base.add(esfera(0xe9b44c, 2.6, 1, 0, 5.2, 0, 1.05, 1.25, 1.05));
  base.add(cil(0xcf8e2e, 2.75, 2.75, 0.45, 10, 0, 4.4, 0));
  base.add(cil(0xcf8e2e, 2.65, 2.65, 0.45, 10, 0, 5.8, 0));
  base.add(cil(0xcf8e2e, 2.1, 2.1, 0.4, 10, 0, 7.1, 0));
  // Entrada escura
  base.add(esfera(0x3a2612, 0.85, 0, 0, 4.8, 2.25, 0.95, 1.1, 0.5));
  g.add(juntarComCores(base));
  return g;
}

export function modeloAbelha() {
  const raiz = new THREE.Group();
  raiz.name = 'jardim-abelha';
  const corpo = new THREE.Group();
  corpo.add(esfera(0xffd166, 0.65, 0, 0, 0, 0, 0.9, 0.85, 1.4));
  corpo.add(cil(0x2b241c, 0.58, 0.58, 0.25, 8, 0, 0, -0.35, Math.PI / 2));
  corpo.add(cil(0x2b241c, 0.62, 0.62, 0.25, 8, 0, 0, 0.25, Math.PI / 2));
  corpo.add(esfera(0x2b241c, 0.38, 0, 0, 0.08, 0.95));
  raiz.add(juntarComCores(corpo));

  const asaGeo = new THREE.IcosahedronGeometry(0.6, 0);
  asaGeo.scale(1.2, 0.12, 0.65);
  const asaMat = new THREE.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
  const asaE = new THREE.Mesh(asaGeo, asaMat);
  asaE.position.set(-0.65, 0.45, 0.1);
  const asaD = new THREE.Mesh(asaGeo, asaMat);
  asaD.position.set(0.65, 0.45, 0.1);
  raiz.add(asaE, asaD);

  raiz.userData = {
    atualizar(t, dormindo = false) {
      if (dormindo) {
        raiz.visible = false;
        return;
      }
      raiz.visible = true;
      const b = Math.sin(t * 28) * 0.45;
      asaE.rotation.z = b;
      asaD.rotation.z = -b;
      // Dança em 8 suave diante da colmeia
      raiz.position.x = Math.sin(t * 2.1) * 1.9;
      raiz.position.y = 4.9 + Math.sin(t * 4.2) * 0.45;
      raiz.position.z = 4.0 + Math.cos(t * 2.1) * 0.7;
      raiz.rotation.y = Math.cos(t * 2.1) * 0.6;
    },
  };
  return raiz;
}

// ---------------------------------------------------------------------------------------------
// Flor da noite + mariposas
// ---------------------------------------------------------------------------------------------

/**
 * Uma asa de borboleta ou mariposa, presa ao corpo em x = 0 e aberta para +x: dois lobos com a beirada mais
 * escura, e meia faixa escura junto ao corpo. A outra asa é a mesma, espelhada (`scale.x = -1`).
 */
function geometriaDaAsa(largura, altura) {
  const beirada = [[0, 0.1], [0.3, 0.5], [0.85, 0.66], [1, 0.4], [0.62, 0.02], [0.8, -0.3], [0.52, -0.62], [0.12, -0.4], [0, -0.1]];
  const pos = [];
  const cor = [];
  const ponto = (x, y, z, luz) => { pos.push(x * largura, y * altura, z); cor.push(luz, luz, luz); };
  for (let i = 0; i < beirada.length - 1; i += 1) {
    ponto(0.16, 0, 0, 1);
    ponto(...beirada[i + 1], 0, 0.62);
    ponto(...beirada[i], 0, 0.62);
  }
  for (const z of [0.02, -0.02]) { // o corpo aparece dos dois lados
    for (const [x, y] of [[0, -0.5], [0.09, -0.3], [0.09, 0.4], [0, -0.5], [0.09, 0.4], [0, 0.55]]) ponto(x, y, z, 0.12);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
  return g;
}

export function florDaNoite() {
  const g = new THREE.Group();
  g.name = 'jardim-flor-da-noite';

  const caule = new THREE.Group();
  caule.add(cil(0x3a6b48, 0.45, 0.65, 4.6, 6, 0, 2.3, 0));
  caule.add(esfera(0x4c8a5c, 1.4, 0, -1.2, 1.6, 0.2, 1.2, 0.3, 0.7));
  caule.add(esfera(0x4c8a5c, 1.4, 0, 1.2, 1.8, -0.2, 1.2, 0.3, 0.7));
  g.add(juntarComCores(caule));

  const botao = esfera(0xdbe7e4, 1.35, 1, 0, 5.2, 0, 0.82, 1.25, 0.82);
  g.add(botao);

  const aberta = new THREE.Group();
  aberta.position.y = 4.9;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const pet = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.15, 0),
      new THREE.MeshStandardMaterial({ color: 0xf9fffd, emissive: 0xdff8f5, emissiveIntensity: 0.45, flatShading: true }),
    );
    pet.scale.set(1.35, 0.25, 0.62);
    pet.position.set(Math.cos(a) * 1.9, 0.2, Math.sin(a) * 1.9);
    pet.rotation.y = -a;
    pet.rotation.z = 0.16;
    aberta.add(pet);
  }
  const miolo = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff8c2 }),
  );
  aberta.add(miolo);
  aberta.visible = false;
  g.add(aberta);

  // Mariposas orbitando a flor quando a Luz da lua está perto
  const mariposas = new THREE.Group();
  mariposas.position.y = 5.6;
  const matMariposa = new THREE.MeshBasicMaterial({ color: 0xf3e3c6, side: THREE.DoubleSide, vertexColors: true });
  const geoMariposa = geometriaDaAsa(0.8, 0.75);
  const listaM = [];
  for (let i = 0; i < 6; i += 1) {
    const m = new THREE.Group();
    const asa = new THREE.Mesh(geoMariposa, matMariposa);
    const asa2 = new THREE.Mesh(geoMariposa, matMariposa);
    asa2.scale.x = -1;
    m.add(asa, asa2);
    mariposas.add(m);
    listaM.push({ g: m, asa, asa2, fase: (i / 6) * Math.PI * 2 });
  }
  mariposas.visible = false;
  g.add(mariposas);

  g.userData = {
    atualizar(t, { ehNoite = false, comMariposas = false } = {}) {
      botao.visible = !ehNoite;
      aberta.visible = ehNoite;
      mariposas.visible = ehNoite && comMariposas;
      if (!mariposas.visible) return;
      for (const item of listaM) {
        const a = t * 1.2 + item.fase;
        item.g.position.set(Math.cos(a) * 3.1, Math.sin(t * 2.5 + item.fase) * 0.9, Math.sin(a) * 3.1);
        item.g.rotation.y = -a;
        const b = Math.sin(t * 14 + item.fase) * 0.7;
        item.asa.rotation.y = b;
        item.asa2.rotation.y = -b;
      }
    },
  };
  return g;
}

// ---------------------------------------------------------------------------------------------
// Frutos gigantes (aparecem após o jardim abrir)
// ---------------------------------------------------------------------------------------------

export function criarFrutosGigantes(alturaFn, frutos = FRUTOS_JARDIM) {
  const g = new THREE.Group();
  g.name = 'jardim-frutos';
  for (const f of frutos) {
    const corHex = CORES_FLORES[f.cor]?.hex ?? 0xf4844b;
    const fruto = new THREE.Group();
    fruto.add(esfera(corHex, 2.2, 1, 0, 2.0, 0, 1.15, 0.92, 1.15));
    fruto.add(cil(0x5c3d24, 0.25, 0.35, 1.2, 6, 0, 4.1, 0, 0, 0, 0.15));
    fruto.add(esfera(0x4b9946, 0.9, 0, 0.7, 4.3, 0, 1.3, 0.28, 0.65));
    const malha = juntarComCores(fruto);
    malha.position.set(f.x, Math.max(0, alturaFn(f.x, f.z)), f.z);
    malha.scale.setScalar(f.escala);
    g.add(malha);
  }
  g.visible = false;
  return g;
}

// ---------------------------------------------------------------------------------------------
// Borboletas (sobem juntas quando o 2.º farol acende)
// ---------------------------------------------------------------------------------------------

export function criarBorboletasJardim(centro) {
  const g = new THREE.Group();
  g.name = 'jardim-borboletas';
  const cores = [0xf6c945, 0xf26b9a, 0x9b6be8, 0xf4844b, 0x6ec7bd];
  const qtd = 18;
  const geoAsa = geometriaDaAsa(0.9, 0.85);
  const matAsa = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, vertexColors: true });
  const inst = new THREE.InstancedMesh(geoAsa, matAsa, qtd * 2);
  const corTmp = new THREE.Color();
  const lista = [];
  for (let i = 0; i < qtd; i += 1) {
    corTmp.setHex(cores[i % cores.length]);
    inst.setColorAt(i * 2, corTmp);
    inst.setColorAt(i * 2 + 1, corTmp);
    lista.push({ ang: (i / qtd) * Math.PI * 2, raio: 10 + (i % 5) * 6, fase: i * 0.6 });
  }
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  g.add(inst);
  const dummy = new THREE.Object3D();
  const asaTmp = new THREE.Object3D();
  g.visible = false;
  g.userData = {
    atualizar(t, aceso = false) {
      g.visible = aceso;
      if (!aceso) return;
      lista.forEach((b, i) => {
        const a = b.ang + t * 0.4;
        const alt = 14 + ((t * 4.5 + b.fase * 5) % 28);
        dummy.position.set(centro.x + Math.cos(a) * b.raio, alt, centro.z + Math.sin(a) * b.raio);
        dummy.rotation.set(0, -a, 0);
        dummy.updateMatrix();
        const bat = Math.sin(t * 16 + b.fase) * 0.85;
        for (let s = 0; s < 2; s += 1) {
          asaTmp.scale.x = s === 0 ? -1 : 1;
          asaTmp.rotation.set(0, s === 0 ? bat : -bat, 0);
          asaTmp.updateMatrix();
          asaTmp.matrix.premultiply(dummy.matrix);
          inst.setMatrixAt(i * 2 + s, asaTmp.matrix);
        }
      });
      inst.instanceMatrix.needsUpdate = true;
    },
  };
  return g;
}

// ---------------------------------------------------------------------------------------------
// Desenho do rabo de 40 m (flores amassadas + gotas de orvalho — visto de cima)
// ---------------------------------------------------------------------------------------------

export function desenhoDoRabo(alturaFn) {
  const g = new THREE.Group();
  g.name = 'jardim-rabo';
  // As marcas se encostam: de cima, é uma cauda só, grossa no começo e fina na ponta.
  const PASSO = 1.7;
  const pontos = [];
  for (let i = 0; i < CURVA_DO_RABO.length - 1; i += 1) {
    const [ax, az] = CURVA_DO_RABO[i];
    const [bx, bz] = CURVA_DO_RABO[i + 1];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / PASSO));
    for (let k = 0; k < n; k += 1) pontos.push([ax + (bx - ax) * (k / n), az + (bz - az) * (k / n)]);
  }
  pontos.push(CURVA_DO_RABO.at(-1));
  const CORES_AMASSADAS = [0xd9c46a, 0xd98aa6, 0xb39ad6, 0xe0a277].map(c => new THREE.Color(c));
  const matOrvalho = new THREE.MeshBasicMaterial({ color: 0xe6f9ff, transparent: true, opacity: 0.8 });
  const geoMarca = new THREE.CylinderGeometry(0.92, 1, 0.28, 7);
  const geoGota = new THREE.SphereGeometry(0.3, 6, 4);
  const marcas = new THREE.InstancedMesh(geoMarca, mat(0xffffff, { flatShading: true }), pontos.length);
  const gotas = new THREE.InstancedMesh(geoGota, matOrvalho, pontos.length);
  const dummy = new THREE.Object3D();

  pontos.forEach(([x, z], i) => {
    const u = i / (pontos.length - 1);
    const raio = 4.4 * (1 - u) + 0.8 * u;
    const y = Math.max(0, alturaFn(x, z)) + 0.1 + (i % 3) * 0.05;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, i * 0.9, 0);
    dummy.scale.set(raio, 1, raio);
    dummy.updateMatrix();
    marcas.setMatrixAt(i, dummy.matrix);
    marcas.setColorAt(i, CORES_AMASSADAS[i % CORES_AMASSADAS.length]);

    dummy.position.set(x + Math.cos(i * 2.4) * raio * 0.6, y + 0.3, z + Math.sin(i * 2.4) * raio * 0.6);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    gotas.setMatrixAt(i, dummy.matrix);
  });
  marcas.instanceMatrix.needsUpdate = true;
  gotas.instanceMatrix.needsUpdate = true;
  g.add(marcas, gotas);
  return g;
}

// ---------------------------------------------------------------------------------------------
// Farol do Jardim (listras verde-esmeralda e creme, feixe sem névoa e fiapos a 135°)
// ---------------------------------------------------------------------------------------------

const COR_FIAPO_NOITE = new THREE.Color(0x8fa6c4);

export function farolDoJardim({ rumoRad = (135 * Math.PI) / 180 } = {}) {
  const raiz = new THREE.Group();
  raiz.name = 'farol-jardim';

  const torre = new THREE.Group();
  torre.add(cil(0xc9b99c, 4.2, 4.9, 2.2, 10, 0, 1.1, 0));
  torre.add(cil(0xf3ebd9, 3.3, 4.0, 4.0, 10, 0, 4.2, 0));
  torre.add(cil(0x2f855a, 2.75, 3.3, 3.6, 10, 0, 8.0, 0)); // verde-esmeralda do Jardim
  torre.add(cil(0xf3ebd9, 2.35, 2.75, 3.6, 10, 0, 11.6, 0));
  torre.add(cil(0x4b5563, 3.2, 2.9, 0.7, 12, 0, 13.7, 0));
  torre.add(cil(0x374151, 3.1, 3.1, 0.9, 12, 0, 14.5, 0));
  torre.add(cone(0x22543d, 2.6, 2.2, 10, 0, 18.0, 0));
  torre.add(esfera(0xe9c46a, 0.45, 0, 0, 19.2, 0));
  torre.add(cubo(0x7c4a26, 0.6, 2.6, 1.7, -3.7, 2.3, 0));
  raiz.add(juntarComCores(torre));

  const vidroApagado = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 1.75, 2.6, 10),
    new THREE.MeshStandardMaterial({ color: 0x8ea4b5, roughness: 0.28, metalness: 0.2, flatShading: true }),
  );
  vidroApagado.position.y = 15.8;
  raiz.add(vidroApagado);

  const chama = new THREE.Group();
  chama.position.y = 15.8;
  chama.add(new THREE.Mesh(
    new THREE.CylinderGeometry(1.82, 1.82, 2.65, 10),
    new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.95 }),
  ));
  const brilho = new THREE.Mesh(
    new THREE.SphereGeometry(2.7, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.28, depthWrite: false }),
  );
  chama.add(brilho);
  chama.visible = false;
  raiz.add(chama);

  const feixe = new THREE.Group();
  feixe.position.y = 15.8;
  const matFeixe = new THREE.MeshBasicMaterial({
    color: 0xffe08a, transparent: true, opacity: 0.1, side: THREE.DoubleSide, vertexColors: true,
    depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const COMPRIMENTO = 95;
  const geoFeixe = new THREE.ConeGeometry(9, COMPRIMENTO, 14, 5, true);
  const pos = geoFeixe.attributes.position;
  const cores = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 1) {
    const l = (pos.getY(i) / COMPRIMENTO + 0.5) ** 2.2;
    cores.set([l, l, l], i * 3);
  }
  geoFeixe.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  for (const s of [1, -1]) {
    const c = new THREE.Mesh(geoFeixe, matFeixe);
    c.rotation.z = s * (Math.PI / 2);
    c.position.x = s * (COMPRIMENTO / 2 + 1);
    feixe.add(c);
  }
  feixe.visible = false;
  raiz.add(feixe);

  const fiapos = new THREE.Group();
  fiapos.position.y = 21;
  const dirX = Math.sin(rumoRad);
  const dirZ = -Math.cos(rumoRad);
  const geoFiapo = new THREE.IcosahedronGeometry(1, 1);
  const matFiapo = new THREE.MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false, fog: false,
  });
  const listaFiapos = [];
  for (let i = 0; i < 9; i += 1) {
    const f = new THREE.Mesh(geoFiapo, matFiapo.clone());
    f.scale.set(9 + (i % 3) * 3, 0.9 + (i % 2) * 0.4, 2.4 + (i % 3) * 0.6);
    f.rotation.y = -Math.atan2(dirZ, dirX);
    fiapos.add(f);
    listaFiapos.push({ malha: f, fase: i / 9, lado: ((i * 2) % 5 - 2) * 2.6, alto: ((i * 3) % 4) * 1.1 });
  }
  fiapos.visible = false;
  raiz.add(fiapos);

  const mostrar = (aceso) => {
    vidroApagado.visible = !aceso;
    chama.visible = aceso;
    feixe.visible = aceso;
    fiapos.visible = aceso;
  };
  raiz.userData = {
    acender: mostrar,
    atualizar(t, aceso, { fatorNoite = 0 } = {}) {
      mostrar(aceso);
      if (!aceso) return;
      matFeixe.opacity = 0.16 + fatorNoite * 0.22;
      matFiapo.color.setHex(0xffffff).lerp(COR_FIAPO_NOITE, fatorNoite);
      feixe.rotation.y = t * 0.45;
      brilho.scale.setScalar(1 + Math.sin(t * 4) * 0.05);
      const perpX = -dirZ;
      const perpZ = dirX;
      for (const item of listaFiapos) {
        const u = (t * 0.12 + item.fase) % 1;
        const dist = 6 + u * 170;
        item.malha.position.set(dirX * dist + perpX * item.lado, item.alto + Math.sin(u * Math.PI) * 4, dirZ * dist + perpZ * item.lado);
        item.malha.material.color.copy(matFiapo.color);
        item.malha.material.opacity = Math.sin(u * Math.PI) * 0.7;
      }
    },
  };
  return raiz;
}

// ---------------------------------------------------------------------------------------------
// Moita do fujão folha e presente `flor` (flor caída inteira girando)
// ---------------------------------------------------------------------------------------------

export function moitaDoFujaoJardim() {
  const g = new THREE.Group();
  g.add(esfera(0x3b8444, 1.45, 0, 0, 1.0, 0, 1.2, 0.9, 1.1));
  g.add(esfera(0x5eb84f, 1.1, 0, 0.9, 0.85, 0.6));
  g.add(esfera(0x4b9946, 1.05, 0, -0.85, 0.8, -0.5));
  g.add(esfera(0xf26b9a, 0.28, 0, 0.5, 1.6, 0.7));
  return juntarComCores(g);
}

export function florPresenteMalha() {
  const g = new THREE.Group();
  g.name = 'jardim-presente-flor';
  const haste = new THREE.Group();
  haste.add(cil(0x4b9946, 0.14, 0.18, 2.0, 6, 0, 0.35, 0, 0, 0, 1.25));
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    haste.add(esfera(0xf26b9a, 0.48, 0, -0.9 + Math.cos(a) * 0.65, 0.72, Math.sin(a) * 0.65, 1.1, 0.32, 0.65));
  }
  haste.add(esfera(0xffe066, 0.4, 0, -0.9, 0.85, 0));
  const malha = juntarComCores(haste);
  g.add(malha);
  const brilho = new THREE.Mesh(
    new THREE.SphereGeometry(1.75, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.24, depthWrite: false }),
  );
  brilho.position.y = 0.85;
  g.add(brilho);
  g.userData = {
    atualizar(t) {
      malha.rotation.y = t * 1.1;
      malha.position.y = Math.sin(t * 2.2) * 0.16;
      brilho.scale.setScalar(1 + Math.sin(t * 3.1) * 0.08);
    },
  };
  return g;
}

/** Poeirinha de pólen em volta das asas do dragão da jogadora, na cor da flor. */
export function criarPolenNasAsas() {
  const g = new THREE.Group();
  g.name = 'jardim-polen-asas';
  const matP = new THREE.MeshBasicMaterial({ color: 0xf6c945 });
  const QTD = 34;
  const inst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.1, 0), matP, QTD);
  inst.frustumCulled = false; // os grãos se mexem, e a caixa é calculada uma vez só
  g.add(inst);
  const graos = Array.from({ length: QTD }, (_, i) => ({
    lado: i % 2 === 0 ? -1 : 1,
    longe: 0.7 + ((i * 0.618) % 1) * 2.6,
    alto: ((i * 0.377) % 1) * 1.3,
    tras: ((i * 0.733) % 1) * 1.8 - 0.9,
    escala: 0.7 + ((i * 0.271) % 1) * 0.8,
    fase: i * 1.7,
  }));
  const dummy = new THREE.Object3D();
  g.visible = false;
  g.userData = {
    atualizar(t, corId = null) {
      g.visible = Boolean(corId);
      if (!corId) return;
      matP.color.setHex(CORES_FLORES[corId]?.hex ?? 0xf6c945);
      graos.forEach((p, i) => {
        dummy.position.set(
          p.lado * (p.longe + Math.sin(t * 1.3 + p.fase) * 0.12),
          1.3 + p.longe * 0.35 + p.alto + Math.sin(t * 2.1 + p.fase) * 0.16,
          p.tras + Math.cos(t * 1.7 + p.fase) * 0.16,
        );
        dummy.scale.setScalar(p.escala);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
    },
  };
  return g;
}
