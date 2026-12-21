// pecas-azul.js — peças 3D do Buraco Azul (farol, borda, corais, placa, caverna, luzes, baleias, ondas, concha).
// Referência R7 do “Além da névoa”. O jogo copia este arquivo para Games/ilhas-dos-dragoes/cena/pecas-azul.js (N4A).

import * as THREE from 'three';
import {
  CAVERNA_AZUL, CORES_ABSORCAO, GRUPOS_LUZES_AZUL, GRUPOS_LUZES_PASSEIO, POCO_AZUL,
  corAbsorvidaHex,
} from './buraco-azul.js';
import { criarSorteio } from '../../../Games/ilhas-dos-dragoes/mundo.js';

const tmpObj = new THREE.Object3D();
const tmpCor = new THREE.Color();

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

  // Chama e feixe giratório (malha, sem luz extra)
  const chama = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd56a }),
  );
  chama.position.y = 17.2;
  chama.visible = false;
  grupo.add(chama);

  const feixePivot = new THREE.Group();
  feixePivot.position.y = 17.2;
  const coneGeo = new THREE.ConeGeometry(9, 46, 12, 1, true);
  coneGeo.rotateZ(-Math.PI / 2);
  coneGeo.translate(23, 0, 0);
  const feixeMat = new THREE.MeshBasicMaterial({
    color: 0xfff0b0,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const feixe = new THREE.Mesh(coneGeo, feixeMat);
  feixePivot.add(feixe);
  feixePivot.visible = false;
  grupo.add(feixePivot);

  // Fiapos de névoa correndo no rumo até a Ilha do Dragão-Névoa (45°)
  const fiapos = new THREE.Group();
  const dirX = Math.sin(rumoRad);
  const dirZ = -Math.cos(rumoRad);
  const fiapoMat = new THREE.MeshBasicMaterial({
    color: 0xe6f2ff,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const itensFiapo = [];
  for (let i = 0; i < 6; i += 1) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.7, 7), fiapoMat);
    f.rotation.y = Math.atan2(dirX, dirZ);
    fiapos.add(f);
    itensFiapo.push({ mesh: f, fase: i / 6 });
  }
  fiapos.visible = false;
  grupo.add(fiapos);

  grupo.userData.atualizar = (t, aceso = false, { fatorNoite = 0 } = {}) => {
    chama.visible = aceso;
    feixePivot.visible = aceso;
    fiapos.visible = aceso;
    vidro.material.opacity = aceso ? 0.78 : 0.22;
    if (!aceso) return;
    feixePivot.rotation.y = t * 0.55;
    feixeMat.opacity = 0.08 + fatorNoite * 0.22;
    for (const it of itensFiapo) {
      const u = (it.fase + t * 0.07) % 1;
      const dist = 12 + u * 95;
      it.mesh.position.set(dirX * dist, 19 + Math.sin(u * Math.PI) * 3, dirZ * dist);
    }
  };
  return grupo;
}

/** Anel calcário discreto ao redor da borda do poço para vedar e marcar a queda. */
export function criarBordaDoBuraco() {
  const grupo = new THREE.Group();
  grupo.name = 'borda-buraco-azul';
  const anelGeo = new THREE.RingGeometry(POCO_AZUL.raio - 2, POCO_AZUL.raio + 5.5, 48);
  anelGeo.rotateX(-Math.PI / 2);
  const anelMat = new THREE.MeshStandardMaterial({
    color: 0x3b6380,
    roughness: 0.95,
    side: THREE.DoubleSide,
  });
  const anel = new THREE.Mesh(anelGeo, anelMat);
  anel.position.set(POCO_AZUL.x, -11.4, POCO_AZUL.z);
  grupo.add(anel);

  const tuboGeo = new THREE.TorusGeometry(POCO_AZUL.raio - 0.5, 1.4, 7, 48);
  tuboGeo.rotateX(Math.PI / 2);
  const tubo = new THREE.Mesh(tuboGeo, anelMat);
  tubo.position.set(POCO_AZUL.x, -11.6, POCO_AZUL.z);
  grupo.add(tubo);
  return grupo;
}

/**
 * Corais coloridos no anel e na borda do poço (`InstancedMesh`), que perdem a cor de mentira
 * (R→O→Y→G) com a profundidade e recuperam a cor viva perto da lanterna.
 */
export function criarCoraisDoBuraco(alturaFn) {
  const grupo = new THREE.Group();
  grupo.name = 'corais-buraco-azul';
  const sorteio = criarSorteio(41903);
  const lista = [];

  for (let i = 0; i < 65; i += 1) {
    const ang = (i / 65) * Math.PI * 2 + (sorteio() - 0.5) * 0.1;
    const r = POCO_AZUL.raio + 1 + sorteio() * 28;
    const x = POCO_AZUL.x + Math.cos(ang) * r;
    const z = POCO_AZUL.z + Math.sin(ang) * r;
    const y = alturaFn(x, z);
    if (y > -1.2 || y < -13) continue;
    const cor = CORES_ABSORCAO[i % CORES_ABSORCAO.length];
    lista.push({ x, y, z, esc: 0.7 + sorteio() * 0.9, hex: cor.hex, prof: Math.max(0, -y) });
  }
  // Corais na parede do poço (de 10 m a 46 m) para mostrar o gradiente de cores descendo
  for (let i = 0; i < 36; i += 1) {
    const ang = (i / 36) * Math.PI * 2;
    const prof = 10 + (i % 6) * 7;
    const r = POCO_AZUL.raio - (prof - 10) * 0.22;
    const x = POCO_AZUL.x + Math.cos(ang) * r;
    const z = POCO_AZUL.z + Math.sin(ang) * r;
    const cor = CORES_ABSORCAO[i % CORES_ABSORCAO.length];
    lista.push({ x, y: -prof, z, esc: 0.9 + sorteio() * 0.7, hex: cor.hex, prof });
  }

  const geo = new THREE.DodecahedronGeometry(1.1, 0);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true });
  const inst = new THREE.InstancedMesh(geo, mat, lista.length);
  lista.forEach((c, idx) => {
    tmpObj.position.set(c.x, c.y + 0.5 * c.esc, c.z);
    tmpObj.rotation.set(sorteio() * 0.5, sorteio() * 6.28, sorteio() * 0.5);
    tmpObj.scale.set(c.esc, c.esc * 1.15, c.esc);
    tmpObj.updateMatrix();
    inst.setMatrixAt(idx, tmpObj.matrix);
    inst.setColorAt(idx, tmpCor.setHex(c.hex));
  });
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  grupo.add(inst);

  grupo.userData.atualizarCores = (profAtual = 0, lanternaAcesa = false, lanternaPos = null) => {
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

/** Caverna lateral submersa a 26 m, com casco fechado e estalactites penduradas no teto. */
export function criarCavernaAzul() {
  const grupo = new THREE.Group();
  grupo.name = 'caverna-buraco-azul';
  const comp = CAVERNA_AZUL.fundoX - CAVERNA_AZUL.x;
  const larg = CAVERNA_AZUL.meiaLargura * 2;
  const alt = CAVERNA_AZUL.yMax - CAVERNA_AZUL.yMin;
  grupo.position.set(CAVERNA_AZUL.x, CAVERNA_AZUL.y, CAVERNA_AZUL.z);

  const matRocha = new THREE.MeshStandardMaterial({
    color: 0x3b4d62,
    roughness: 0.96,
    side: THREE.DoubleSide,
  });
  const matPiso = new THREE.MeshStandardMaterial({
    color: 0x2c3c4f,
    roughness: 0.98,
    side: THREE.DoubleSide,
  });

  // Piso, teto, parede do fundo e laterais fechando a câmara
  const piso = new THREE.Mesh(new THREE.BoxGeometry(comp + 4, 1.2, larg + 2), matPiso);
  piso.position.set(comp / 2 - 1, -alt / 2 - 0.6, 0);
  grupo.add(piso);

  const teto = new THREE.Mesh(new THREE.BoxGeometry(comp + 4, 1.4, larg + 2), matRocha);
  teto.position.set(comp / 2 - 1, alt / 2 + 0.7, 0);
  grupo.add(teto);

  const fundo = new THREE.Mesh(new THREE.BoxGeometry(1.6, alt + 2.4, larg + 2), matRocha);
  fundo.position.set(comp + 0.8, 0, 0);
  grupo.add(fundo);

  for (const s of [-1, 1]) {
    const parede = new THREE.Mesh(new THREE.BoxGeometry(comp + 4, alt + 2.4, 1.4), matRocha);
    parede.position.set(comp / 2 - 1, 0, s * (CAVERNA_AZUL.meiaLargura + 0.7));
    grupo.add(parede);
  }

  // Arco da entrada para integrar com a parede do poço
  const arco = new THREE.Mesh(
    new THREE.TorusGeometry(alt / 2 + 0.8, 1.4, 7, 16, Math.PI),
    matRocha,
  );
  arco.rotation.y = Math.PI / 2;
  arco.position.set(-2.5, 0.5, 0);
  grupo.add(arco);

  // Estalactites penduradas no teto (ponto de observação da pergunta)
  const matEstal = new THREE.MeshStandardMaterial({ color: 0xaab4c2, roughness: 0.82 });
  const estalCoords = [
    [6, -3.2, 3.2], [9, 1.8, 4.1], [11.5, -1.0, 4.8], [13.5, 3.0, 3.4],
    [15.5, -2.5, 4.4], [17.5, 0.8, 3.8], [8, 3.4, 2.8], [12, -3.8, 3.5],
  ];
  for (const [dx, dz, len] of estalCoords) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.45 + len * 0.08, len, 7), matEstal);
    cone.rotation.x = Math.PI;
    cone.position.set(dx, alt / 2 - len / 2, dz);
    grupo.add(cone);
  }
  return grupo;
}

/** 6 grupos de bichos que brilham (com a lanterna apagada). */
export function criarCaminhoDeLuzes() {
  const grupo = new THREE.Group();
  grupo.name = 'luzes-buraco-azul';
  const matCorpo = new THREE.MeshBasicMaterial({
    color: 0x56f0ff,
    transparent: true,
    opacity: 0.9,
  });
  const matAro = new THREE.MeshBasicMaterial({
    color: 0x8effd6,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });

  const nos = Array.from({ length: 6 }, (_, idx) => {
    const g = new THREE.Group();
    const esf = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), matCorpo.clone());
    const halo = new THREE.Mesh(new THREE.SphereGeometry(1.7, 10, 8), matAro.clone());
    g.add(esf, halo);
    const p = GRUPOS_LUZES_AZUL[idx];
    g.position.set(p.x, p.y, p.z);
    grupo.add(g);
    return { g, esf, halo };
  });

  grupo.userData.atualizar = (t, {
    ativos = 0, lanternaAcesa = false, piscarForte = false, passeio = false, visivel = true,
  } = {}) => {
    grupo.visible = visivel;
    if (!visivel) return;
    const pontos = passeio ? GRUPOS_LUZES_PASSEIO : GRUPOS_LUZES_AZUL;
    for (let i = 0; i < nos.length; i += 1) {
      const no = nos[i];
      const p = pontos[i];
      no.g.position.set(p.x, p.y + Math.sin(t * 1.4 + i) * 0.4, p.z);
      const aceso = i <= ativos;
      no.g.visible = aceso && (!lanternaAcesa || i < ativos);
      if (!no.g.visible) continue;
      const ehAtual = i === ativos;
      const pulso = ehAtual && piscarForte
        ? 0.55 + Math.abs(Math.sin(t * 6.5)) * 0.45
        : 0.72 + Math.sin(t * 2.5 + i) * 0.25;
      no.esf.material.opacity = lanternaAcesa ? 0.25 : pulso;
      no.halo.material.opacity = lanternaAcesa ? 0.08 : pulso * 0.42;
      const esc = ehAtual && piscarForte ? 1.25 + Math.sin(t * 6.5) * 0.25 : 1.0;
      no.g.scale.setScalar(esc);
    }
  };
  return grupo;
}

/** Modelo da baleia-jubarte adulta (~13 m) e do filhote (~4,5 m). */
export function modeloBaleia({ escala = 1, filhote = false } = {}) {
  const grupo = new THREE.Group();
  grupo.name = filhote ? 'filhote-baleia' : 'mae-baleia';
  const matCorpo = new THREE.MeshStandardMaterial({
    color: filhote ? 0x456b8e : 0x2a4562,
    roughness: 0.65,
  });
  const matBarriga = new THREE.MeshStandardMaterial({ color: 0xcfe0ec, roughness: 0.75 });

  const corpo = new THREE.Mesh(new THREE.CapsuleGeometry(1.5, 4.4, 6, 12), matCorpo);
  corpo.rotation.z = Math.PI / 2;
  grupo.add(corpo);

  const barriga = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.9, 2.0), matBarriga);
  barriga.position.set(0.2, -1.0, 0);
  grupo.add(barriga);

  const nadadeiraGeo = new THREE.BoxGeometry(1.0, 0.22, 3.6);
  for (const s of [-1, 1]) {
    const nad = new THREE.Mesh(nadadeiraGeo, matCorpo);
    nad.position.set(0.8, -0.4, s * 2.1);
    nad.rotation.y = s * -0.45;
    grupo.add(nad);
  }

  const caudaPivot = new THREE.Group();
  caudaPivot.position.set(-3.3, 0, 0);
  const haste = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.6, 8), matCorpo);
  haste.rotation.z = Math.PI / 2;
  haste.position.set(-1.1, 0, 0);
  const aba = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.22, 3.8), matCorpo);
  aba.position.set(-2.2, 0, 0);
  caudaPivot.add(haste, aba);
  grupo.add(caudaPivot);

  grupo.scale.setScalar(filhote ? escala * 0.56 : escala * 1.45);
  grupo.userData.atualizar = (t, { nadando = true } = {}) => {
    caudaPivot.rotation.z = nadando ? Math.sin(t * 2.8) * 0.26 : 0;
  };
  return grupo;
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
