// pecas-azul.js — peças 3D do Buraco Azul (farol, borda, corais, placa, caverna, luzes, baleias, ondas, concha).
// Referência R7 do “Além da névoa”. O jogo copia este arquivo para Games/ilhas-dos-dragoes/cena/pecas-azul.js (N4A).

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  CAVERNA_AZUL, CORES_ABSORCAO, GRUPOS_LUZES_AZUL, GRUPOS_LUZES_PASSEIO, POCO_AZUL,
  corAbsorvidaHex, raioDaRocha,
} from './buraco-azul.js';
import { criarSorteio, ruido } from '../../../Games/ilhas-dos-dragoes/mundo.js';

const tmpObj = new THREE.Object3D();
const tmpCor = new THREE.Color();

/** Uma geometria solta, com uma cor só por vértice, pronta para `mergeGeometries`. */
function pintada(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.attributes.position.count;
  const cores = new Float32Array(n * 3);
  tmpCor.setHex(hex);
  for (let i = 0; i < n; i += 1) tmpCor.toArray(cores, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  g.deleteAttribute('uv');
  return g;
}

/** Junta triângulos soltos `[ax,ay,az, bx,…]` e uma cor por triângulo numa geometria. */
function geometriaDeTriangulos(pontos, coresTri) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pontos, 3));
  const cores = new Float32Array(pontos.length);
  coresTri.forEach((hex, t) => {
    tmpCor.setHex(hex);
    for (let v = 0; v < 3; v += 1) tmpCor.toArray(cores, (t * 3 + v) * 3);
  });
  g.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  g.computeVertexNormals();
  return g;
}

const materialDaRocha = () => new THREE.MeshStandardMaterial({
  vertexColors: true, roughness: 0.94, flatShading: true, side: THREE.DoubleSide,
});

/** Farol do Buraco Azul: torre listrada branco/azul-marinho (daymark), chama, feixe e fiapos no rumo 45°. */
export function farolDoBuracoAzul({ rumoRad = Math.PI / 4 } = {}) {
  const grupo = new THREE.Group();
  grupo.name = 'farol-buraco-azul';

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(4.6, 5.1, 2.2, 14),
    new THREE.MeshStandardMaterial({ color: 0xc9d2dc, roughness: 0.9 }),
  );
  base.position.y = 1.1;
  grupo.add(base);

  const faixas = [
    [2.2, 3.6, 4.1, 3.6, 0xf4f7fb],
    [5.8, 3.6, 3.6, 3.15, 0x1a3f6e],
    [9.4, 3.6, 3.15, 2.75, 0xf4f7fb],
    [13.0, 2.4, 2.75, 2.55, 0x1a3f6e],
  ];
  for (const [y, h, rTopo, rBase, cor] of faixas) {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(rBase, rTopo, h, 14),
      new THREE.MeshStandardMaterial({ color: cor, roughness: 0.8 }),
    );
    m.position.y = y + h / 2;
    m.castShadow = true;
    grupo.add(m);
  }

  const varanda = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.2, 0.7, 14),
    new THREE.MeshStandardMaterial({ color: 0x2a3b4e, roughness: 0.6 }),
  );
  varanda.position.y = 15.6;
  grupo.add(varanda);

  const vidro = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 2.1, 2.6, 12),
    new THREE.MeshBasicMaterial({ color: 0xffe8a0, transparent: true, opacity: 0.4 }),
  );
  vidro.position.y = 17.2;
  grupo.add(vidro);

  const cupola = new THREE.Mesh(
    new THREE.ConeGeometry(2.7, 2.4, 12),
    new THREE.MeshStandardMaterial({ color: 0x1a3f6e, roughness: 0.55 }),
  );
  cupola.position.y = 19.6;
  grupo.add(cupola);

  // Chama, brilho e feixe giratório (malhas, sem luz extra), como nos outros dois faróis
  const chama = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd56a }),
  );
  chama.position.y = 17.2;
  const brilho = new THREE.Mesh(
    new THREE.SphereGeometry(3, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.26, depthWrite: false }),
  );
  chama.add(brilho);
  grupo.add(chama);

  // O feixe nasce estreito na lâmpada, abre e se apaga na ponta: dois cones, um para cada lado
  const COMPRIMENTO = 95;
  const feixeGeo = new THREE.ConeGeometry(9, COMPRIMENTO, 14, 5, true);
  const pos = feixeGeo.attributes.position;
  const cores = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 1) {
    const l = (pos.getY(i) / COMPRIMENTO + 0.5) ** 2.2;
    cores.set([l, l, l], i * 3);
  }
  feixeGeo.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  const feixeMat = new THREE.MeshBasicMaterial({
    color: 0xffe9a8, transparent: true, opacity: 0.2, side: THREE.DoubleSide, vertexColors: true,
    depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const feixe = new THREE.Group();
  feixe.position.y = 17.2;
  for (const s of [1, -1]) {
    const c = new THREE.Mesh(feixeGeo, feixeMat);
    c.rotation.z = s * (Math.PI / 2);
    c.position.x = s * (COMPRIMENTO / 2 + 1);
    feixe.add(c);
  }
  grupo.add(feixe);

  // Fiapos de névoa correndo no rumo até a Ilha do Dragão-Névoa (45°)
  const fiapos = new THREE.Group();
  fiapos.position.y = 22;
  const dirX = Math.sin(rumoRad);
  const dirZ = -Math.cos(rumoRad);
  const fiapoGeo = new THREE.IcosahedronGeometry(1, 1);
  const corDeDia = new THREE.Color(0xffffff);
  const corDeNoite = new THREE.Color(0x8fa6c4);
  const itensFiapo = Array.from({ length: 9 }, (_, i) => {
    const mesh = new THREE.Mesh(fiapoGeo, new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, fog: false,
    }));
    mesh.scale.set(9 + (i % 3) * 3, 0.9 + (i % 2) * 0.4, 2.4 + (i % 3) * 0.6);
    mesh.rotation.y = -Math.atan2(dirZ, dirX);
    fiapos.add(mesh);
    return { mesh, fase: i / 9, lado: ((i * 2) % 5 - 2) * 2.6, alto: ((i * 3) % 4) * 1.1 };
  });
  grupo.add(fiapos);
  for (const o of [chama, feixe, fiapos]) o.visible = false;

  grupo.userData.atualizar = (t, aceso = false, { fatorNoite = 0 } = {}) => {
    chama.visible = aceso;
    feixe.visible = aceso;
    fiapos.visible = aceso;
    vidro.material.opacity = aceso ? 0.6 : 0.22;
    if (!aceso) return;
    brilho.scale.setScalar(1 + Math.sin(t * 4) * 0.05);
    feixe.rotation.y = t * 0.45;
    feixeMat.opacity = 0.16 + fatorNoite * 0.22;
    for (const it of itensFiapo) {
      const u = (it.fase + t * 0.12) % 1;
      const dist = 6 + u * 170;
      it.mesh.position.set(dirX * dist - dirZ * it.lado, it.alto + Math.sin(u * Math.PI) * 4, dirZ * dist + dirX * it.lado);
      it.mesh.material.color.copy(corDeDia).lerp(corDeNoite, fatorNoite);
      it.mesh.material.opacity = Math.sin(u * Math.PI) * 0.7;
    }
  };
  return grupo;
}

/** O raio da parede desenhada: a rocha do relevo, com prateleiras que avançam no máximo 1,3 m (ela para a 2,2 m). */
export function raioDaParede(ang, y) {
  const prateleira = (((-y / 6.4) % 1) + 1) % 1;
  return raioDaRocha(y) - 0.3 - prateleira * 0.55 - (ruido(Math.cos(ang) * 5 + 9, Math.sin(ang) * 5 + y / 9, 77) + 1) * 0.22;
}

const FAIXAS_DA_ROCHA = [0xb9c8bf, 0x8ea2a3, 0xa9bab4, 0x748a90];
/** As alturas da parede: a boca da caverna precisa de uma linha certa em cima e outra embaixo. */
const ALTURAS_DA_PAREDE = [-12, -15, -18, -20.9, -23.4, -26, -28.6, -31.1, -34, -37.2, -40.4, -43.6, -46.8, -50, -53.2, -56.4, -60];

/**
 * O poço inteiro numa malha só: chão de areia, parede em camadas (com a boca da caverna aberta) e a borda, que sobe
 * até a areia da lagoa. O relevo não é desenhado aqui dentro (`dentroDoPocoDesenhado`).
 */
export function criarParedeDoPoco(alturaFn) {
  const grupo = new THREE.Group();
  grupo.name = 'borda-buraco-azul';
  const meiaBoca = Math.asin((CAVERNA_AZUL.meiaLargura + 0.2) / raioDaRocha(CAVERNA_AZUL.y));
  const VOLTA = 54;
  const angulos = [-meiaBoca, 0, meiaBoca];
  for (let i = 1; i < VOLTA; i += 1) angulos.push(meiaBoca + ((Math.PI * 2 - meiaBoca * 2) * i) / VOLTA);
  angulos.push(Math.PI * 2 - meiaBoca);

  // de fora para dentro: borda, parede e chão. Cada linha devolve o ponto daquele ângulo.
  const linhas = [];
  for (const r of [52.5, 50, 48, 46.4]) {
    linhas.push({ faixa: 'borda', ponto: (a) => {
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      return [x, alturaFn(POCO_AZUL.x + x, POCO_AZUL.z + z) + (r > 51 ? -0.4 : 0.25), z];
    } });
  }
  for (const y of ALTURAS_DA_PAREDE) {
    linhas.push({ faixa: 'rocha', y, ponto: (a) => {
      const r = raioDaParede(a, y);
      return [Math.cos(a) * r, y, Math.sin(a) * r];
    } });
  }
  for (const r of [26, 14, 0]) {
    linhas.push({ faixa: 'chao', ponto: (a) => {
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      return [x, alturaFn(POCO_AZUL.x + x, POCO_AZUL.z + z) + 0.05, z];
    } });
  }

  const pontos = [];
  const cores = [];
  for (let l = 0; l < linhas.length - 1; l += 1) {
    const [fora, dentro] = [linhas[l], linhas[l + 1]];
    for (let k = 0; k < angulos.length - 1; k += 1) {
      const naBoca = k < 2 && fora.y <= CAVERNA_AZUL.yMax + 0.2 && dentro.y >= CAVERNA_AZUL.yMin - 0.2;
      if (naBoca) continue;
      const [a, b] = [angulos[k], angulos[k + 1]];
      const [p, q, r, s] = [fora.ponto(a), fora.ponto(b), dentro.ponto(a), dentro.ponto(b)];
      const mancha = ruido(k * 0.7, l * 1.3, 31);
      // a faixa dá a volta inteira; a mancha só clareia ou escurece um pouco, senão vira parede de tijolo
      let cor = tmpCor.setHex(FAIXAS_DA_ROCHA[l % FAIXAS_DA_ROCHA.length]).multiplyScalar(1 + mancha * 0.16).getHex();
      if (fora.faixa === 'borda') cor = mancha > 0 ? 0x7fcfc6 : 0x9ad8c4;
      if (fora.faixa === 'chao' || dentro.faixa === 'chao') cor = mancha > 0 ? 0xc3ccc2 : 0xaebbb6;
      pontos.push(...p, ...r, ...q, ...q, ...r, ...s);
      cores.push(cor, cor);
    }
  }
  const malha = new THREE.Mesh(geometriaDeTriangulos(pontos, cores), materialDaRocha());
  malha.position.set(POCO_AZUL.x, 0, POCO_AZUL.z);
  malha.receiveShadow = true;
  grupo.add(malha);
  return grupo;
}

/** Um coral de galhos, de 1,9 m: 5 galhos curtos com a ponta redonda, numa geometria só. */
function geometriaDeCoral() {
  const partes = [];
  const galhos = [[0, 0, 1.5], [0.62, 0.3, 1.15], [-0.55, 0.5, 1.2], [0.25, -0.66, 1.05], [-0.4, -0.55, 0.9]];
  for (const [ix, iz, alto] of galhos) {
    const galho = new THREE.CylinderGeometry(0.17, 0.27, alto, 5, 1, true);
    galho.translate(0, alto / 2, 0);
    const ponta = new THREE.IcosahedronGeometry(0.27, 0);
    ponta.translate(0, alto + 0.05, 0);
    for (const g of [galho.toNonIndexed(), ponta]) {
      g.rotateZ(-ix * 0.9);
      g.rotateX(iz * 0.9);
      g.deleteAttribute('uv');
      partes.push(g);
    }
  }
  const junto = mergeGeometries(partes);
  junto.computeVertexNormals();
  return junto;
}

/**
 * Corais coloridos na lagoa e na parede do poço (`InstancedMesh`), que perdem a cor de mentira
 * (R→O→Y→G) com a profundidade e recuperam a cor viva perto da lanterna.
 */
export function criarCoraisDoBuraco(alturaFn) {
  const grupo = new THREE.Group();
  grupo.name = 'corais-buraco-azul';
  const sorteio = criarSorteio(41903);
  const lista = [];
  const cima = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i < 65; i += 1) {
    const ang = (i / 65) * Math.PI * 2 + (sorteio() - 0.5) * 0.1;
    const r = POCO_AZUL.raio + 7 + sorteio() * 22;
    const x = POCO_AZUL.x + Math.cos(ang) * r;
    const z = POCO_AZUL.z + Math.sin(ang) * r;
    const y = alturaFn(x, z);
    if (y > -1.2 || y < -13) continue;
    const cor = CORES_ABSORCAO[i % CORES_ABSORCAO.length];
    lista.push({ x, y: y - 0.1, z, esc: 0.8 + sorteio() * 0.9, hex: cor.hex, dir: cima.clone() });
  }
  // Na parede do poço, uma escada de cores que desce em espiral, de 9 a 50 m. Nenhum tapa a boca da caverna.
  for (let i = 0; i < 60; i += 1) {
    const ang = 0.35 + (i / 60) * Math.PI * 4;
    const prof = 9 + (i / 60) * 41;
    if (Math.abs(Math.sin(ang) * 42) < 11 && Math.cos(ang) > 0 && prof > 17 && prof < 35) continue;
    const r = raioDaParede(ang, -prof) + 0.15;
    const cor = CORES_ABSORCAO[i % CORES_ABSORCAO.length];
    lista.push({
      x: POCO_AZUL.x + Math.cos(ang) * r,
      y: -prof,
      z: POCO_AZUL.z + Math.sin(ang) * r,
      esc: 1 + sorteio() * 0.7,
      hex: cor.hex,
      dir: new THREE.Vector3(-Math.cos(ang), 0.75, -Math.sin(ang)).normalize(),
    });
  }
  for (const c of lista) c.prof = Math.max(0, -c.y);

  const mat = new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true });
  const inst = new THREE.InstancedMesh(geometriaDeCoral(), mat, lista.length);
  const giro = new THREE.Quaternion();
  lista.forEach((c, idx) => {
    tmpObj.position.set(c.x, c.y, c.z);
    tmpObj.quaternion.setFromUnitVectors(cima, c.dir).multiply(giro.setFromAxisAngle(cima, sorteio() * 6.28));
    tmpObj.scale.setScalar(c.esc);
    tmpObj.updateMatrix();
    inst.setMatrixAt(idx, tmpObj.matrix);
    inst.setColorAt(idx, tmpCor.setHex(c.hex));
  });
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  grupo.add(inst);

  let chaveVista = '';
  grupo.userData.atualizarCores = (profAtual = 0, lanternaAcesa = false, lanternaPos = null) => {
    // só repinta quando ela mudou de lugar: a cor não depende do tempo
    const chave = lanternaAcesa && lanternaPos
      ? `${Math.round(lanternaPos.x)},${Math.round(lanternaPos.y)},${Math.round(lanternaPos.z)}`
      : `${Math.round(profAtual * 2)}`;
    if (chave === chaveVista) return;
    chaveVista = chave;
    for (let i = 0; i < lista.length; i += 1) {
      const c = lista[i];
      const pertoLanterna = lanternaAcesa && lanternaPos
        && Math.hypot(c.x - lanternaPos.x, c.y - lanternaPos.y, c.z - lanternaPos.z) <= 12;
      const profRef = Math.max(c.prof, profAtual * 0.85);
      inst.setColorAt(i, tmpCor.setHex(corAbsorvidaHex(c.hex, profRef, pertoLanterna)));
    }
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  };
  return grupo;
}

/** Placa com 5 corais (R, O, Y, G, B) que fica ao lado do dragão-d'água. */
export function placaDeCorais() {
  const grupo = new THREE.Group();
  grupo.name = 'placa-de-corais';
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 1.3, 0.2),
    new THREE.MeshStandardMaterial({ color: 0xe6d8b8, roughness: 0.85 }),
  );
  base.position.y = 1.0;
  grupo.add(base);
  CORES_ABSORCAO.forEach((c, i) => {
    const disco = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.16, 10),
      new THREE.MeshStandardMaterial({ color: c.hex, roughness: 0.7 }),
    );
    disco.rotation.x = Math.PI / 2;
    disco.position.set(-1.2 + i * 0.6, 1.0, 0.14);
    grupo.add(disco);
  });
  return grupo;
}

/** Pontas de pedra do teto: [distância da boca, lado, comprimento]. As compridas ficam junto das paredes. */
const ESTALACTITES = [
  [5, -4.9, 3.6], [6.5, 4.8, 4.2], [8.5, -5.2, 4.8], [10, 5.2, 3.4], [11.5, -4.4, 3.2], [13, 4.6, 4.6],
  [15, -5, 4.2], [16.5, 4.9, 3.8], [18, -4.2, 3.4], [7.5, 0.6, 1.5], [10.5, -1.4, 1.3], [12.5, 1.7, 1.6],
  [14.5, -0.6, 1.4], [16.8, 1.2, 1.7], [18.6, -1.2, 2.4], [18.8, 2.6, 2.8],
];

/** Caverna lateral a 26 m: um túnel de rocha que sai da parede do poço, com pedras na boca e estalactites no teto. */
export function criarCavernaAzul() {
  const grupo = new THREE.Group();
  grupo.name = 'caverna-buraco-azul';
  const C = CAVERNA_AZUL;
  const [meiaL, meiaA] = [C.meiaLargura + 0.2, (C.yMax - C.yMin) / 2 + 0.1];
  const LADOS = 20;
  const ANEIS = 9;
  // corte quase retangular: o dragão chega a 1 m das paredes da conta, e a rocha avança no máximo 0,6 m
  const corte = (k) => {
    const a = (k / LADOS) * Math.PI * 2;
    const forma = v => Math.sign(v) * Math.abs(v) ** 0.45;
    return [forma(Math.cos(a)) * meiaL, forma(Math.sin(a)) * meiaA];
  };
  const ponto = (anel, k) => {
    const [z, y] = corte(k % LADOS);
    const boca = POCO_AZUL.x + Math.sqrt(raioDaRocha(C.y + y) ** 2 - z * z) - 0.7;
    const u = anel / ANEIS;
    const aperto = anel === 0 ? 1.03 : 1 - 0.04 * (ruido(anel * 1.7, (k % LADOS) * 0.9, 53) + 1);
    return [boca + (C.fundoX + 0.6 - boca) * u, C.y + y * aperto, C.z + z * aperto];
  };
  const pontos = [];
  const cores = [];
  for (let anel = 0; anel < ANEIS; anel += 1) {
    for (let k = 0; k < LADOS; k += 1) {
      const [p, q, r, s] = [ponto(anel, k), ponto(anel, k + 1), ponto(anel + 1, k), ponto(anel + 1, k + 1)];
      const cor = [0x9fb0ae, 0x869a9c, 0x93a6a5][(anel + k * 2) % 3];
      pontos.push(...p, ...q, ...r, ...q, ...s, ...r);
      cores.push(cor, cor);
    }
  }
  for (let k = 0; k < LADOS; k += 1) {
    pontos.push(C.fundoX + 1.2, C.y, C.z, ...ponto(ANEIS, k), ...ponto(ANEIS, k + 1));
    cores.push(k % 2 ? 0x7f9396 : 0x8b9f9f);
  }
  const partes = [geometriaDeTriangulos(pontos, cores)];

  // Moldura de pedras claras: é ela que diz “aqui tem uma entrada” e cobre a emenda com a parede
  const sorteio = criarSorteio(5521);
  for (let k = 0; k < 16; k += 1) {
    const [z, y] = corte((k / 16) * LADOS);
    const x = POCO_AZUL.x + Math.sqrt(raioDaRocha(C.y + y) ** 2 - z * z) - 0.3;
    const pedra = new THREE.DodecahedronGeometry(1.35 + sorteio() * 0.55, 0);
    pedra.rotateX(sorteio() * 3);
    pedra.rotateY(sorteio() * 3);
    pedra.translate(x, C.y + y * 1.24, C.z + z * 1.17);
    partes.push(pintada(pedra, k % 2 ? 0xd3dccf : 0xbccac2));
  }
  for (const [dx, dz, comp] of ESTALACTITES) {
    const cone = new THREE.ConeGeometry(0.34 + comp * 0.1, comp + 0.8, 7);
    cone.rotateX(Math.PI);
    cone.translate(C.x + dx, C.yMax + 0.4 - (comp + 0.8) / 2 + 0.2, C.z + dz);
    partes.push(pintada(cone, comp > 3 ? 0xe6e2cf : 0xd6d8c8));
  }
  for (const g of partes) if (!g.attributes.normal) g.computeVertexNormals();
  grupo.add(new THREE.Mesh(mergeGeometries(partes), materialDaRocha()));
  return grupo;
}

/** Bolinha de luz macia, feita em números: funciona sem canvas (nos testes) e sem baixar imagem. */
function texturaDeBrilho() {
  const L = 32;
  const dados = new Uint8Array(L * L * 4);
  for (let i = 0; i < L * L; i += 1) {
    const d = Math.hypot((i % L) - 15.5, Math.floor(i / L) - 15.5) / 15.5;
    const a = Math.max(0, 1 - d);
    dados.set([255, 255, 255, Math.round(255 * Math.min(1, a * a * 0.75 + (d < 0.3 ? 0.6 : 0)))], i * 4);
  }
  const t = new THREE.DataTexture(dados, L, L);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/**
 * 6 cardumes de bichinhos que brilham. Eles fazem a própria luz: por isso a névoa da água não os apaga, e o
 * próximo grupo aparece de longe, como manda o caminho.
 */
export function criarCaminhoDeLuzes() {
  const grupo = new THREE.Group();
  grupo.name = 'luzes-buraco-azul';
  const textura = texturaDeBrilho();
  const sorteio = criarSorteio(9107);
  const paleta = [0x6ff6ff, 0x8effc8, 0x9fc4ff];
  const nos = Array.from({ length: 6 }, (_, idx) => {
    const pos = [];
    const cor = [];
    for (let i = 0; i < 34; i += 1) {
      const [a, b, r] = [sorteio() * Math.PI * 2, Math.acos(sorteio() * 2 - 1), 0.5 + sorteio() * 2.6];
      pos.push(Math.sin(b) * Math.cos(a) * r, Math.cos(b) * r * 0.8, Math.sin(b) * Math.sin(a) * r);
      cor.push(...tmpCor.setHex(paleta[(i + idx) % 3]).toArray());
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
    const g = new THREE.Points(geo, new THREE.PointsMaterial({
      map: textura, vertexColors: true, size: 1.5, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, fog: false,
    }));
    const p = GRUPOS_LUZES_AZUL[idx];
    g.position.set(p.x, p.y, p.z);
    grupo.add(g);
    return g;
  });

  // Um clarão no grupo da vez: de longe, os pontinhos sozinhos sumiam atrás do próprio dragão.
  const clarao = new THREE.Sprite(new THREE.SpriteMaterial({
    map: textura, color: 0x7ff3ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  }));
  grupo.add(clarao);

  grupo.userData.atualizar = (t, {
    ativos = 0, lanternaAcesa = false, piscarForte = false, passeio = false, visivel = true,
  } = {}) => {
    grupo.visible = visivel && !lanternaAcesa;
    if (!grupo.visible) return;
    const pontos = passeio ? GRUPOS_LUZES_PASSEIO : GRUPOS_LUZES_AZUL;
    nos.forEach((no, i) => {
      const p = pontos[i];
      no.visible = i <= ativos;
      if (!no.visible) return;
      no.position.set(p.x, p.y + Math.sin(t * 1.4 + i) * 0.4, p.z);
      no.rotation.y = t * 0.35 + i;
      const daVez = i === ativos;
      const pulso = daVez && piscarForte ? 0.45 + Math.abs(Math.sin(t * 4)) * 0.55 : 0.82 + Math.sin(t * 2.5 + i) * 0.18;
      no.material.opacity = daVez ? pulso : pulso * 0.45;
      no.material.size = daVez ? (piscarForte ? 2.4 : 1.8) : 1.1;
      if (daVez) {
        clarao.position.copy(no.position);
        clarao.scale.setScalar(piscarForte ? 13 : 9);
        clarao.material.opacity = pulso * 0.6;
      }
    });
  };
  return grupo;
}

/** Perfil da jubarte, do nariz (x = 4) à raiz da cauda: [x, altura do meio, meia altura, meia largura]. */
const PERFIL_DA_BALEIA = [
  [4.0, 0.0, 0.12, 0.2], [3.6, 0.02, 0.62, 0.75], [2.7, 0.0, 1.05, 1.2], [1.4, -0.05, 1.4, 1.5],
  [0.0, -0.05, 1.45, 1.5], [-1.4, 0.05, 1.15, 1.15], [-2.7, 0.2, 0.72, 0.66], [-3.7, 0.32, 0.38, 0.32],
];

function corpoDaBaleia(costas, barriga) {
  const LADOS = 12;
  const ponto = ([x, y, a, l], k) => {
    const ang = (k / LADOS) * Math.PI * 2;
    return [x, y + Math.cos(ang) * a, Math.sin(ang) * l];
  };
  const pontos = [];
  const cores = [];
  for (let i = 0; i < PERFIL_DA_BALEIA.length - 1; i += 1) {
    for (let k = 0; k < LADOS; k += 1) {
      const [a, b] = [ponto(PERFIL_DA_BALEIA[i], k), ponto(PERFIL_DA_BALEIA[i], k + 1)];
      const [c, d] = [ponto(PERFIL_DA_BALEIA[i + 1], k), ponto(PERFIL_DA_BALEIA[i + 1], k + 1)];
      pontos.push(...a, ...b, ...c, ...b, ...d, ...c);
      // a barriga clara, com as pregas da garganta, vai do queixo até o meio do corpo
      const embaixo = k >= 4 && k <= 7;
      const hex = embaixo && i < 5 ? (i < 4 && k % 2 ? 0xb9ccd8 : barriga) : costas;
      cores.push(hex, hex);
    }
  }
  return geometriaDeTriangulos(pontos, cores);
}

/** Uma nadadeira: placa fina e comprida que afina na ponta, com a frente em +x. */
function nadadeira(comprimento, largura, hex, lado) {
  const f = lado;
  const contorno = [[0.5, 0], [0.42, 0.55], [0.05, 1], [-0.32, 0.6], [-0.5, 0]]
    .map(([x, z]) => [x * largura - z * comprimento * 0.35, z * comprimento * f]);
  const pontos = [];
  const cores = [];
  for (let i = 1; i < contorno.length - 1; i += 1) {
    const tri = [contorno[0], contorno[i], contorno[i + 1]];
    for (const [y, ordem, cor] of [[0.1, [0, 2, 1], hex], [-0.1, [0, 1, 2], 0xcfe0ec]]) {
      for (const q of ordem) pontos.push(tri[q][0], y * (1 - Math.abs(tri[q][1]) / comprimento), tri[q][1]);
      cores.push(cor);
    }
  }
  return geometriaDeTriangulos(pontos, cores);
}

/**
 * A jubarte, com o nariz em +x: dorso escuro, barriga clara com pregas, nadadeiras compridas, calombo e a cauda que
 * bate. O filhote é o mesmo desenho, mais claro. Fica com as costas fora da água e de vez em quando solta o jato.
 */
export function modeloBaleia({ escala = 1, filhote = false } = {}) {
  const grupo = new THREE.Group();
  grupo.name = filhote ? 'filhote-baleia' : 'mae-baleia';
  const costas = filhote ? 0x86a9c6 : 0x557c9c;
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.6, flatShading: true, side: THREE.DoubleSide,
  });

  const partes = [corpoDaBaleia(costas, 0xe4eef4)];
  for (const s of [-1, 1]) {
    const nad = nadadeira(3.5, 1.15, costas, s);
    nad.rotateX(s * 0.32);
    nad.translate(1.7, -0.55, s * 1.05);
    partes.push(nad);
    const olho = pintada(new THREE.IcosahedronGeometry(0.13, 1), 0x101820);
    olho.translate(2.75, -0.12, s * 1.17);
    partes.push(olho);
  }
  const calombo = pintada(new THREE.ConeGeometry(0.42, 0.75, 5), costas);
  calombo.rotateZ(0.6);
  calombo.translate(-1.35, 1.32, 0);
  partes.push(calombo);
  const corpo = new THREE.Mesh(mergeGeometries(partes), mat);
  corpo.castShadow = true;
  grupo.add(corpo);

  const caudaPivot = new THREE.Group();
  caudaPivot.position.set(-3.55, 0.3, 0);
  const haste = pintada(new THREE.ConeGeometry(0.38, 1.7, 8), costas);
  haste.rotateZ(Math.PI / 2);
  haste.translate(-0.75, 0, 0);
  const abas = [-1, 1].map((s) => {
    const aba = nadadeira(2.1, 1.25, costas, s);
    aba.translate(-1.35, 0, 0);
    return aba;
  });
  caudaPivot.add(new THREE.Mesh(mergeGeometries([haste, ...abas]), mat));
  grupo.add(caudaPivot);

  const gotas = [[0, 0.6, 0.28], [0.05, 1.25, 0.4], [-0.1, 1.95, 0.52], [0.25, 2.3, 0.36], [-0.4, 2.35, 0.34]]
    .map(([x, y, r]) => {
      const g = new THREE.IcosahedronGeometry(r, 1);
      g.translate(x, y, 0);
      return g;
    });
  const jato = new THREE.Mesh(mergeGeometries(gotas), new THREE.MeshBasicMaterial({
    color: 0xf4fbff, transparent: true, opacity: 0, depthWrite: false,
  }));
  jato.position.set(2.0, 1.15, 0);
  jato.visible = false;
  grupo.add(jato);

  grupo.scale.setScalar(filhote ? escala * 0.56 : escala * 1.45);
  grupo.userData.atualizar = (t, { nadando = true } = {}) => {
    caudaPivot.rotation.z = nadando ? Math.sin(t * 2.2) * 0.3 : 0;
    const f = nadando ? (t % 7) / 1.5 : 2;
    jato.visible = f < 1;
    if (jato.visible) {
      jato.scale.set(0.6 + f * 0.7, 0.3 + f * 1.1, 0.6 + f * 0.7);
      jato.material.opacity = Math.sin(f * Math.PI) * 0.75;
    }
  };
  return grupo;
}

/** Os respingos do salto: até 4 coroas de gotas, cada uma `{ x, z, t, raio }`, com `t` em segundos (negativo = nada). */
export function criarRespingos() {
  const POR_COROA = 22;
  const malha = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.34, 1),
    new THREE.MeshBasicMaterial({ color: 0xf2fbff, transparent: true, opacity: 0.85 }),
    POR_COROA * 4,
  );
  malha.name = 'respingos-azul';
  malha.frustumCulled = false;
  const sorteio = criarSorteio(9431);
  const jeito = Array.from({ length: POR_COROA * 4 }, () => [sorteio(), sorteio(), sorteio()]);
  malha.userData.atualizar = (coroas) => {
    for (let c = 0; c < 4; c += 1) {
      const co = coroas[c];
      for (let i = 0; i < POR_COROA; i += 1) {
        const [a, b, k] = jeito[c * POR_COROA + i];
        const t = co ? co.t : -1;
        const y = t * (5 + b * 6) - 6.5 * t * t;
        const some = !co || t < 0 || y < -0.4;
        const r = co ? co.raio * (0.35 + t * (0.35 + k * 0.5)) : 0;
        tmpObj.position.set((co?.x ?? 0) + Math.cos(a * Math.PI * 2) * r, y, (co?.z ?? 0) + Math.sin(a * Math.PI * 2) * r);
        tmpObj.scale.setScalar(some ? 0 : 0.5 + k * 0.9);
        tmpObj.rotation.set(0, 0, 0);
        tmpObj.updateMatrix();
        malha.setMatrixAt(c * POR_COROA + i, tmpObj.matrix);
      }
    }
    malha.instanceMatrix.needsUpdate = true;
  };
  return malha;
}

/** Anéis visuais das ondas do Canto (mãe a oeste, canto grave a leste). */
export function criarOndasDeCanto() {
  const grupo = new THREE.Group();
  grupo.name = 'ondas-canto-azul';
  const matMae = new THREE.MeshBasicMaterial({
    color: 0x7ce8ff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide,
  });
  const matGrave = new THREE.MeshBasicMaterial({
    color: 0xc299ff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide,
  });
  const ringGeo = new THREE.RingGeometry(0.82, 1.0, 32);
  ringGeo.rotateX(-Math.PI / 2);
  const ondaMae = new THREE.Mesh(ringGeo, matMae);
  const ondaGrave = new THREE.Mesh(ringGeo, matGrave);
  ondaMae.visible = false;
  ondaGrave.visible = false;
  grupo.add(ondaMae, ondaGrave);

  grupo.userData.atualizar = ({ mae = null, grave = null } = {}) => {
    if (mae && mae.u >= 0 && mae.u <= 1) {
      ondaMae.visible = true;
      ondaMae.position.set(mae.x, mae.y ?? 0.6, mae.z);
      ondaMae.scale.setScalar(2 + mae.u * 90);
      matMae.opacity = (1 - mae.u) * 0.72;
    } else {
      ondaMae.visible = false;
    }
    if (grave && grave.u >= 0 && grave.u <= 1) {
      ondaGrave.visible = true;
      ondaGrave.position.set(grave.x, grave.y ?? 0.8, grave.z);
      ondaGrave.scale.setScalar(4 + grave.u * 140);
      matGrave.opacity = (1 - grave.u) * 0.68;
    } else {
      ondaGrave.visible = false;
    }
  };
  return grupo;
}

/** Moita onde o filhote d'água se esconde perto do farol. */
export function moitaDoFujaoAzul() {
  const grupo = new THREE.Group();
  grupo.name = 'moita-fujao-azul';
  const mat = new THREE.MeshStandardMaterial({ color: 0x3b9b6a, roughness: 0.9 });
  for (const [dx, dz, r] of [[0, 0, 1.5], [1.0, 0.5, 1.1], [-0.9, 0.6, 1.15], [0.2, -0.9, 1.05]]) {
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), mat);
    b.position.set(dx, r * 0.65, dz);
    b.castShadow = true;
    grupo.add(b);
  }
  return grupo;
}

/** Presente opcional “concha que brilha”, na entrada da caverna a 26 m. */
export function conchaPresenteMalha() {
  const grupo = new THREE.Group();
  grupo.name = 'presente-concha';
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffd7ea,
    emissive: 0x62f0ff,
    emissiveIntensity: 0.7,
    roughness: 0.35,
  });
  const concha = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), mat);
  concha.rotation.x = Math.PI * 0.3;
  concha.position.y = 0.8;
  const perola = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  perola.position.set(0, 0.95, 0.25);
  grupo.add(concha, perola);
  grupo.userData.atualizar = (t) => {
    grupo.rotation.y = t * 1.4;
    concha.position.y = 0.8 + Math.sin(t * 3) * 0.22;
    perola.position.y = 0.95 + Math.sin(t * 3) * 0.22;
  };
  return grupo;
}
