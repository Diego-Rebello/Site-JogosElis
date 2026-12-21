// pecas-pegadas.js — peças 3D e modelos dos 4 bichos da Ilha das Pegadas (R5 / N2A–N2E).
//
// Todos os modelos de bicho têm:
// - `vivo`: versão articulada (poucas malhas juntadas) para <= 40 m;
// - `estatua`: malha única (1 chamada de desenho) para > 40 m, com a mesma posição e tamanho.

import * as THREE from 'three';
import { juntarComCores, mat } from '../../../Games/ilhas-dos-dragoes/cena/pecas.js';

function cubo(cor, l, a, p, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(l, a, p), mat(cor, { flatShading: true }));
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  return m;
}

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

// ---------------------------------------------------------------------------------------------
// Farol da Ilha das Pegadas (apagado, aceso, feixe giratório e fiapos de névoa para 90°)
// ---------------------------------------------------------------------------------------------

const COR_FIAPO_NOITE = new THREE.Color(0x8fa6c4);

export function farolDasPegadas({ rumoRad = Math.PI / 2 } = {}) {
  const raiz = new THREE.Group();
  raiz.name = 'farol-pegadas';

  const torre = new THREE.Group();
  // Base de pedra clara
  torre.add(cil(0xc9b99c, 4.2, 4.9, 2.2, 10, 0, 1.1, 0));
  // Listras creme e vermelho-farol (daymark — como nos faróis de verdade)
  torre.add(cil(0xf3ebd9, 3.3, 4.0, 4.0, 10, 0, 4.2, 0));
  torre.add(cil(0xd9534f, 2.75, 3.3, 3.6, 10, 0, 8.0, 0));
  torre.add(cil(0xf3ebd9, 2.35, 2.75, 3.6, 10, 0, 11.6, 0));
  // Galeria e guarda-corpo
  torre.add(cil(0x4b5563, 3.2, 2.9, 0.7, 12, 0, 13.7, 0));
  torre.add(cil(0x374151, 3.1, 3.1, 0.9, 12, 0, 14.5, 0));
  // Telhado da lanterna
  torre.add(cone(0x9b2c2c, 2.6, 2.2, 10, 0, 18.0, 0));
  torre.add(esfera(0xd69e2e, 0.45, 0, 0, 19.2, 0));
  // Portinha de madeira virada para o oeste (quem chega do acampamento)
  torre.add(cubo(0x7c4a26, 0.6, 2.6, 1.7, -3.7, 2.3, 0));
  raiz.add(juntarComCores(torre));

  // Vidro apagado / aceso
  const vidroApagado = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 1.75, 2.6, 10),
    new THREE.MeshStandardMaterial({ color: 0x8ea4b5, roughness: 0.28, metalness: 0.2, flatShading: true }),
  );
  vidroApagado.position.y = 15.8;
  raiz.add(vidroApagado);

  const chama = new THREE.Group();
  chama.position.y = 15.8;
  const nucleo = new THREE.Mesh(
    new THREE.CylinderGeometry(1.82, 1.82, 2.65, 10),
    new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.95 }),
  );
  chama.add(nucleo);
  const brilho = new THREE.Mesh(
    new THREE.SphereGeometry(2.7, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.28, depthWrite: false }),
  );
  chama.add(brilho);
  chama.visible = false;
  raiz.add(chama);

  // Feixe de luz giratório (malha aditiva, sem luz real — orçamento de shaders). Fica fora da névoa: aditivo com
  // névoa vira um triângulo branco. A luz some aos poucos até a ponta, pela cor dos vértices.
  const feixe = new THREE.Group();
  feixe.position.y = 15.8;
  const matFeixe = new THREE.MeshBasicMaterial({
    color: 0xffe08a, transparent: true, opacity: 0.1, side: THREE.DoubleSide, vertexColors: true,
    depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const COMPRIMENTO_DO_FEIXE = 95;
  const geoFeixe = new THREE.ConeGeometry(9, COMPRIMENTO_DO_FEIXE, 14, 5, true);
  const alturas = geoFeixe.attributes.position;
  const coresFeixe = new Float32Array(alturas.count * 3);
  for (let i = 0; i < alturas.count; i += 1) {
    const luz = (alturas.getY(i) / COMPRIMENTO_DO_FEIXE + 0.5) ** 2.2; // 1 na lanterna, 0 na ponta
    coresFeixe.set([luz, luz, luz], i * 3);
  }
  geoFeixe.setAttribute('color', new THREE.BufferAttribute(coresFeixe, 3));
  for (const s of [1, -1]) {
    const coneLuz = new THREE.Mesh(geoFeixe, matFeixe);
    coneLuz.rotation.z = s * (Math.PI / 2);
    coneLuz.position.x = s * (COMPRIMENTO_DO_FEIXE / 2 + 1);
    feixe.add(coneLuz);
  }
  feixe.visible = false;
  raiz.add(feixe);

  // Fiapos de névoa correndo exatamente no rumo do farol (W6: o dia inteiro quando aceso)
  const fiapos = new THREE.Group();
  fiapos.position.y = 21;
  // Rumo de bússola: 0 = norte (-z), 90 = leste (+x)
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
      const pulse = 1 + Math.sin(t * 4) * 0.05;
      brilho.scale.setScalar(pulse);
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
// Moita do fujão, trilhas no chão, pegada de 4 m, ramo presente e pedrinhas do raso
// ---------------------------------------------------------------------------------------------

export function moitaDoFujao() {
  const g = new THREE.Group();
  const base = new THREE.Group();
  base.add(esfera(0x3f8f4c, 1.9, 1, 0, 1.2, 0, 1.15, 0.85, 1.05));
  base.add(esfera(0x57a04a, 1.4, 1, 1.2, 1.0, 0.6, 1.0, 0.8, 1.0));
  base.add(esfera(0x57a04a, 1.3, 1, -1.1, 0.95, -0.5, 1.0, 0.78, 0.95));
  base.add(esfera(0x9dd463, 0.95, 0, 0.3, 1.9, 0.3, 1.1, 0.7, 1.0));
  // Frutinhas laranjas
  for (const [fx, fy, fz] of [[0.9, 1.4, 1.5], [-0.8, 1.3, 1.2], [0.1, 2.2, -0.6]]) {
    base.add(esfera(0xf6ad55, 0.22, 0, fx, fy, fz));
  }
  g.add(juntarComCores(base));
  g.name = 'moita-fujao';
  return g;
}

/** Uma pegada individual no chão (3 dedos com/sem garra, ou bacia redonda). */
function malhaPegada(tipo, escala, cor = 0x9b825e) {
  const g = new THREE.Group();
  if (tipo === 'redonda') {
    g.add(cil(cor, 0.42 * escala, 0.46 * escala, 0.08, 10, 0, 0.04, 0));
    g.add(cil(0x7c6749, 0.32 * escala, 0.34 * escala, 0.05, 8, 0, 0.05, 0));
    for (let i = 0; i < 4; i += 1) {
      const a = -0.65 + i * 0.43;
      g.add(esfera(0x7c6749, 0.1 * escala, 0, Math.sin(a) * 0.36 * escala, 0.07, -Math.cos(a) * 0.36 * escala, 1, 0.4, 1));
    }
  } else {
    const fino = tipo === 'fina';
    const larg = fino ? 0.11 : 0.2;
    g.add(cil(cor, 0.22 * escala, 0.24 * escala, 0.06, 7, 0, 0.03, 0.16 * escala));
    for (const ang of [-0.55, 0, 0.55]) {
      const dx = Math.sin(ang) * 0.24 * escala;
      const dz = -Math.cos(ang) * 0.26 * escala;
      g.add(cubo(0x6e593e, larg * escala, 0.07, 0.48 * escala, dx, 0.04, dz, 0, -ang, 0));
      if (fino) {
        g.add(cone(0x4a3b28, 0.05 * escala, 0.16 * escala, 5, dx * 1.45, 0.05, dz * 1.55, -Math.PI / 2, 0, -ang));
      }
    }
  }
  return g;
}

export function criarTrilhaNoChao(trilha, alturaFn) {
  const g = new THREE.Group();
  g.name = `trilha-${trilha.id}`;
  const dx = trilha.fim.x - trilha.inicio.x;
  const dz = trilha.fim.z - trilha.inicio.z;
  const comp = Math.hypot(dx, dz);
  const giro = Math.atan2(dx, -dz);
  const passos = trilha.id === 'redonda' ? 6 : 9;
  const esc = trilha.id === 'fina' ? 1.55 : (trilha.id === 'gordinha' ? 1.9 : 2.35);

  const pegadas = new THREE.Group();
  const luzes = new THREE.Group();
  for (let i = 0; i < passos; i += 1) {
    const u = i / Math.max(1, passos - 1);
    const lado = (i % 2 === 0 ? -1 : 1) * (trilha.id === 'redonda' ? 1.4 : 0.7);
    const px = trilha.inicio.x + dx * u + Math.cos(giro) * lado;
    const pz = trilha.inicio.z + dz * u + Math.sin(giro) * lado;
    const py = Math.max(0, alturaFn(px, pz));
    const p = malhaPegada(trilha.id, esc);
    p.position.set(px, py + 0.04, pz);
    p.rotation.y = -giro;
    pegadas.add(p);

    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.45 * esc * 0.55, 0.45 * esc, 10),
      new THREE.MeshBasicMaterial({
        color: 0xffe066, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false,
      }),
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.set(px, py + 0.14, pz);
    luzes.add(halo);
  }
  g.add(juntarComCores(pegadas));
  luzes.visible = false;
  g.add(luzes);

  // Anel suave no início da trilha para indicar onde apertar E
  const inicioY = Math.max(0, alturaFn(trilha.inicio.x, trilha.inicio.z));
  const aro = new THREE.Mesh(
    new THREE.RingGeometry(1.5, 2.0, 16),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false }),
  );
  aro.rotation.x = -Math.PI / 2;
  aro.position.set(trilha.inicio.x, inicioY + 0.18, trilha.inicio.z);
  g.add(aro);

  g.userData = {
    comprimento: comp,
    atualizar(t, { acesa = false, faro = false } = {}) {
      luzes.visible = acesa || faro;
      if (luzes.visible) {
        const op = acesa ? 0.8 : 0.35 + Math.sin(t * 3) * 0.16;
        for (const h of luzes.children) h.material.opacity = op;
      }
      aro.visible = !acesa;
      if (aro.visible) aro.material.opacity = 0.45 + Math.sin(t * 3.5) * 0.25;
    },
  };
  return g;
}

/** 4 m do calcanhar à ponta das garras, com os 4 dedos para o leste (o lado da ilha dele). */
export function pegadaGigante4m() {
  const g = new THREE.Group();
  g.name = 'pegada-gigante-4m';
  const base = new THREE.Group();
  // Desenhada com os dedos para -z; a malha juntada gira no fim para o leste (+x).
  const palma = cil(0x8c7352, 1.24, 1.25, 0.2, 14, 0, 0.08, 0.75);
  const fundo = cil(0x5b4832, 1.0, 1.02, 0.2, 14, 0, 0.1, 0.78);
  palma.scale.x = 1.15;
  fundo.scale.x = 1.15;
  base.add(palma, fundo);
  for (const ang of [-0.62, -0.21, 0.21, 0.62]) {
    const [sx, sz] = [Math.sin(ang), -Math.cos(ang)];
    base.add(cil(0x8c7352, 0.44, 0.46, 0.2, 9, sx * 1.66, 0.08, 0.75 + sz * 1.66));
    base.add(cil(0x5b4832, 0.34, 0.35, 0.2, 9, sx * 1.66, 0.1, 0.75 + sz * 1.66));
    base.add(cone(0x4a3b28, 0.2, 0.7, 6, sx * 2.4, 0.14, 0.75 + sz * 2.4, -Math.PI / 2, 0, -ang));
  }
  const malha = juntarComCores(base);
  malha.rotation.y = -Math.PI / 2;
  malha.position.y = -0.1; // só a borda aparece: é uma marca no chão, não um degrau
  g.add(malha);
  const aro = new THREE.Mesh(
    new THREE.RingGeometry(2.75, 3.1, 28),
    new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }),
  );
  aro.rotation.x = -Math.PI / 2;
  aro.position.y = 0.12;
  g.add(aro);
  g.userData = {
    atualizar(t) {
      aro.material.opacity = 0.45 + Math.sin(t * 3) * 0.25;
    },
  };
  return g;
}

/** A régua dela largada no chão pelo caçador pequeno (só graça: volta sozinha em 5 s). */
export function reguaLargada() {
  const g = new THREE.Group();
  g.add(cubo(0xfbbf24, 1.7, 0.1, 0.34, 0, 0.1, 0));
  for (let i = 0; i < 8; i += 1) g.add(cubo(0x5c3b1b, 0.04, 0.02, i % 2 ? 0.12 : 0.2, -0.75 + i * 0.215, 0.16, -0.06));
  const malha = juntarComCores(g);
  malha.name = 'regua-largada';
  return malha;
}

export function ramoPresente() {
  const g = new THREE.Group();
  g.name = 'presente-ramo';
  const haste = new THREE.Group();
  haste.add(cil(0x6b4423, 0.08, 0.11, 2.0, 6, 0, 1.0, 0, 0, 0, 0.28));
  for (const [fx, fy, fz, rz] of [[-0.45, 1.4, 0.1, 0.9], [0.4, 1.6, -0.1, -0.8], [-0.1, 1.95, 0.15, 0.3]]) {
    haste.add(esfera(0x4ade80, 0.42, 0, fx, fy, fz, 1.2, 0.35, 0.7));
    haste.add(esfera(0xfde047, 0.18, 0, fx + rz * 0.18, fy + 0.15, fz));
  }
  const ramo = juntarComCores(haste);
  g.add(ramo);
  const brilho = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.28, depthWrite: false }),
  );
  brilho.position.y = 1.3;
  g.add(brilho);
  g.userData = {
    atualizar(t) {
      ramo.rotation.y = t * 0.9;
      brilho.scale.setScalar(1 + Math.sin(t * 4) * 0.12);
    },
  };
  return g;
}

/** Pedrinhas e anel de espuma marcando o raso por onde o filhote atravessa o rio. */
export function marcadoresDoRaso(raso, alturaFn) {
  const g = new THREE.Group();
  const pedras = new THREE.Group();
  for (let i = 0; i < 10; i += 1) {
    const lado = i % 2 === 0 ? -1 : 1;
    const t = -0.8 + (Math.floor(i / 2) / 4) * 1.6;
    const px = raso.x + t * 11;
    const pz = raso.z + lado * (7.5 + (i % 3) * 1.2);
    const py = alturaFn(px, pz);
    pedras.add(esfera(0xd8cbb0, 0.9 + (i % 3) * 0.25, 0, px, Math.max(-0.4, py) + 0.25, pz, 1.2, 0.6, 1.0));
  }
  g.add(juntarComCores(pedras));
  const espuma = new THREE.Mesh(
    new THREE.RingGeometry(4.5, 5.4, 18),
    new THREE.MeshBasicMaterial({ color: 0xe6fbff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }),
  );
  espuma.rotation.x = -Math.PI / 2;
  espuma.position.set(raso.x, 0.08, raso.z);
  g.add(espuma);
  g.name = 'raso-do-rio';
  return g;
}

// ---------------------------------------------------------------------------------------------
// Os 4 bichos do vale (com estátua de 1 chamada para > 40 m)
// ---------------------------------------------------------------------------------------------

function parVivoEEstatua(nome, montarPartes) {
  const raiz = new THREE.Group();
  raiz.name = nome;
  const vivo = new THREE.Group();
  const { partes, refEstatua } = montarPartes(vivo);
  raiz.add(vivo);
  const estatua = juntarComCores(refEstatua);
  estatua.visible = false;
  raiz.add(estatua);
  return {
    raiz,
    vivo,
    estatua,
    partes,
    definirLonge(longe) {
      vivo.visible = !longe;
      estatua.visible = longe;
    },
  };
}

/** Pescoçudo (~12 m de altura no adulto; `escala < 1` faz o filhote). */
export function modeloPescocudo({ escala = 1, corCorpo = 0x5c9ead, corMancha = 0x3b7280, corBarriga = 0xcfe8e0 } = {}) {
  const bicho = parVivoEEstatua('pescocudo', (vivo) => {
    const corpoG = new THREE.Group();
    corpoG.add(esfera(corCorpo, 2.5, 1, 0, 4.6, 0, 0.85, 0.8, 1.35));
    corpoG.add(esfera(corBarriga, 2.0, 0, 0, 3.9, 0.2, 0.72, 0.6, 1.1));
    for (const [lx, lz] of [[-1.3, 1.8], [1.3, 1.8], [-1.35, -1.7], [1.35, -1.7]]) {
      corpoG.add(cil(corCorpo, 0.55, 0.72, 4.4, 7, lx, 2.2, lz));
      corpoG.add(cil(corMancha, 0.74, 0.78, 0.5, 7, lx, 0.25, lz));
    }
    // Cauda comprida
    corpoG.add(cone(corCorpo, 1.25, 6.2, 7, 0, 4.1, -5.2, -Math.PI / 2 - 0.14, 0, 0));
    // Manchas no dorso
    for (const mz of [-1.2, 0.2, 1.4]) {
      corpoG.add(esfera(corMancha, 0.75, 0, 0.6, 6.1, mz, 0.9, 0.35, 0.9));
    }
    const corpoMalha = juntarComCores(corpoG);
    vivo.add(corpoMalha);

    const pescoco = new THREE.Group();
    pescoco.position.set(0, 5.2, 2.2);
    const pG = new THREE.Group();
    pG.add(cil(corCorpo, 0.62, 1.1, 6.6, 7, 0, 3.0, 1.4, 0.42, 0, 0));
    pG.add(esfera(corCorpo, 0.88, 0, 0, 6.1, 2.9, 0.88, 0.75, 1.3));
    pG.add(esfera(corMancha, 0.55, 0, 0, 6.65, 2.7, 0.6, 0.45, 0.7));
    pG.add(esfera(0x1f2937, 0.18, 0, -0.58, 6.25, 3.35));
    pG.add(esfera(0x1f2937, 0.18, 0, 0.58, 6.25, 3.35));
    const pescocoMalha = juntarComCores(pG);
    pescoco.add(pescocoMalha);
    vivo.add(pescoco);

    const refEstatua = new THREE.Group();
    refEstatua.add(corpoG.clone());
    const pClone = pG.clone();
    pClone.position.copy(pescoco.position);
    refEstatua.add(pClone);
    return { partes: { pescoco }, refEstatua };
  });
  bicho.raiz.scale.setScalar(escala);
  return bicho;
}

/** Três-dedos (~2,8 m, comedor de plantas que corre em volta). */
export function modeloTresDedos({ corCorpo = 0x7cb342, corCrista = 0xe08e45 } = {}) {
  return parVivoEEstatua('tres-dedos', (vivo) => {
    const g = new THREE.Group();
    g.add(esfera(corCorpo, 1.1, 1, 0, 2.1, 0, 0.72, 0.78, 1.2));
    g.add(esfera(0xdcedc8, 0.78, 0, 0, 1.8, 0.25, 0.62, 0.55, 0.85));
    g.add(cone(corCorpo, 0.5, 2.6, 6, 0, 2.0, -2.0, -Math.PI / 2 - 0.1, 0, 0));
    g.add(cil(corCorpo, 0.28, 0.36, 1.7, 6, -0.52, 0.9, -0.2));
    g.add(cil(corCorpo, 0.28, 0.36, 1.7, 6, 0.52, 0.9, -0.2));
    // Pés redondos
    g.add(cubo(corCrista, 0.5, 0.2, 0.7, -0.52, 0.1, 0.05));
    g.add(cubo(corCrista, 0.5, 0.2, 0.7, 0.52, 0.1, 0.05));
    vivo.add(juntarComCores(g));

    const cabeca = new THREE.Group();
    cabeca.position.set(0, 2.7, 1.0);
    const cG = new THREE.Group();
    cG.add(cil(corCorpo, 0.3, 0.42, 1.1, 6, 0, 0.5, 0.35, 0.45, 0, 0));
    cG.add(esfera(corCorpo, 0.55, 0, 0, 1.05, 0.95, 0.8, 0.72, 1.25));
    cG.add(esfera(corCrista, 0.38, 0, 0, 1.48, 0.75, 0.55, 0.42, 0.95));
    cG.add(esfera(0x1f2937, 0.11, 0, -0.35, 1.15, 1.25));
    cG.add(esfera(0x1f2937, 0.11, 0, 0.35, 1.15, 1.25));
    cabeca.add(juntarComCores(cG));
    vivo.add(cabeca);

    const refEstatua = new THREE.Group();
    refEstatua.add(g.clone());
    const cClone = cG.clone();
    cClone.position.copy(cabeca.position);
    refEstatua.add(cClone);
    return { partes: { cabeca }, refEstatua };
  });
}

/** Caçador pequeno (~1,8 m, curioso, rouba a régua por 5 s). */
export function modeloCacador() {
  return parVivoEEstatua('cacador-pequeno', (vivo) => {
    const corpo = 0xd97736;
    const faixa = 0x7c2d12;
    const g = new THREE.Group();
    g.add(esfera(corpo, 0.72, 1, 0, 1.45, 0, 0.65, 0.72, 1.25));
    g.add(cone(corpo, 0.36, 2.3, 6, 0, 1.48, -1.75, -Math.PI / 2, 0, 0));
    g.add(cubo(faixa, 0.65, 0.25, 1.0, 0, 1.9, -0.1));
    g.add(cil(corpo, 0.18, 0.22, 1.3, 6, -0.36, 0.68, -0.05));
    g.add(cil(corpo, 0.18, 0.22, 1.3, 6, 0.36, 0.68, -0.05));
    g.add(cubo(faixa, 0.26, 0.14, 0.45, -0.36, 0.08, 0.12));
    g.add(cubo(faixa, 0.26, 0.14, 0.45, 0.36, 0.08, 0.12));
    vivo.add(juntarComCores(g));

    const cabeca = new THREE.Group();
    cabeca.position.set(0, 1.85, 0.85);
    const cG = new THREE.Group();
    cG.add(esfera(corpo, 0.4, 0, 0, 0.35, 0.42, 0.75, 0.68, 1.4));
    cG.add(esfera(0x1f2937, 0.09, 0, -0.26, 0.45, 0.62));
    cG.add(esfera(0x1f2937, 0.09, 0, 0.26, 0.45, 0.62));
    // Régua roubada na boca (escondida até ele pegar)
    cabeca.add(juntarComCores(cG));
    const reguaNaBoca = cubo(0xfbbf24, 1.2, 0.08, 0.24, 0, 0.18, 0.9, 0, 0.15, 0);
    reguaNaBoca.visible = false;
    cabeca.add(reguaNaBoca);
    vivo.add(cabeca);

    const refEstatua = new THREE.Group();
    refEstatua.add(g.clone());
    const cClone = cG.clone();
    cClone.position.copy(cabeca.position);
    refEstatua.add(cClone);
    return { partes: { cabeca, reguaNaBoca }, refEstatua };
  });
}

/** Pterossauro (não é dinossauro: primo voador de ~8 m de asa a asa). */
export function modeloPterossauro() {
  return parVivoEEstatua('pterossauro', (vivo) => {
    const corpo = 0x7e57c2;
    const asaCor = 0xb39ddb;
    const bico = 0xf4a261;
    const g = new THREE.Group();
    g.add(esfera(corpo, 0.75, 1, 0, 0, 0, 0.72, 0.65, 1.4));
    g.add(cone(bico, 0.26, 1.8, 5, 0, 0.18, 1.65, Math.PI / 2, 0, 0));
    g.add(cone(bico, 0.24, 1.3, 5, 0, 0.7, 0.4, -0.9, 0, 0));
    vivo.add(juntarComCores(g));

    const asaE = new THREE.Group();
    asaE.position.set(0.4, 0.1, 0.1);
    asaE.add(juntarComCores(new THREE.Group().add(
      cubo(asaCor, 3.8, 0.08, 1.35, 1.9, 0, -0.15, 0, -0.12, 0),
      cubo(corpo, 3.9, 0.14, 0.2, 1.9, 0.05, 0.45, 0, -0.1, 0),
    )));
    const asaD = new THREE.Group();
    asaD.position.set(-0.4, 0.1, 0.1);
    asaD.add(juntarComCores(new THREE.Group().add(
      cubo(asaCor, 3.8, 0.08, 1.35, -1.9, 0, -0.15, 0, 0.12, 0),
      cubo(corpo, 3.9, 0.14, 0.2, -1.9, 0.05, 0.45, 0, 0.1, 0),
    )));
    vivo.add(asaE, asaD);

    const refEstatua = new THREE.Group();
    refEstatua.add(g.clone());
    refEstatua.add(cubo(asaCor, 8.2, 0.08, 1.35, 0, 0.1, -0.15));
    return { partes: { asaE, asaD }, refEstatua };
  });
}
