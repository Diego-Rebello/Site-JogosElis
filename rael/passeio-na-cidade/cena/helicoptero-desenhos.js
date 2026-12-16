/**
 * cena/helicoptero-desenhos.js — peças 3D das missões do helicóptero (P20, Etapas E3 a E5),
 * registradas em `registrarDesenhoDoHelicoptero`. A missão (pura) diz o quê e onde; aqui fica o
 * desenho.
 */
import * as THREE from 'three';
import { material } from './materiais.js';
import { caixa, criarAnelNoChao, juntarPorMaterial } from './pecas.js';
import { criarBichinho } from './pecas-cidade.js';
import { animarFumacaDoFogo, criarFogo, criarGuaxinim, definirFogo } from './pecas-missoes.js';
import { criarVeiculo, piscarLuzes } from './veiculos.js';
import { registrarDesenhoDoHelicoptero } from './helicoptero-visual.js';

const COR_GATINHO = 0xf2a03d;
const COR_GATO_CINZA = 0x9aa3ae;
const ESCALA_GATINHO = 1.0;
const ESCALA_GATINHO_NA_CESTA = 0.55;
const ALTURA_DO_PULO = 1.3;

const v = new THREE.Vector3();
const dirAgua = new THREE.Vector3();
const PARA_BAIXO = new THREE.Vector3(0, -1, 0);

/** Onde a cesta do guincho está agora (mundo), ou null se ela estiver recolhida. */
function posicaoDaCesta(heli) {
  const cesta = heli?.userData?.cesta;
  if (!cesta || !heli.userData.guincho?.visible) return null;
  cesta.updateWorldMatrix(true, false);
  return cesta.getWorldPosition(v).clone();
}

// Gatinho no telhado (E3): laranja, olha para o helicóptero e dá pulinhos chamando; no pulo vai
// do telhado para a cesta e depois viaja dentro dela.
registrarDesenhoDoHelicoptero('gatinho', {
  criar() {
    const g = criarBichinho('gato');
    // O gato de criarBichinho é cinza, com as cores nos vértices (juntarPorMaterial); o pelo
    // vira laranja trocando a cor dos vértices cinza (a geometria é só deste gatinho).
    const cinza = new THREE.Color(COR_GATO_CINZA);
    const laranja = new THREE.Color(COR_GATINHO);
    g.traverse(o => {
      const cores = o.isMesh ? o.geometry?.attributes?.color : null;
      if (!cores) return;
      for (let i = 0; i < cores.count; i += 1) {
        const perto = Math.abs(cores.getX(i) - cinza.r) < 0.01
          && Math.abs(cores.getY(i) - cinza.g) < 0.01
          && Math.abs(cores.getZ(i) - cinza.b) < 0.01;
        if (perto) cores.setXYZ(i, laranja.r, laranja.g, laranja.b);
      }
      cores.needsUpdate = true;
    });
    g.scale.setScalar(ESCALA_GATINHO);
    return g;
  },
  atualizar(obj, d, { tempo, heli, estado, reduzirMovimento }) {
    const c = estado.carro || {};
    const naCesta = Math.max(0, Math.min(1, d.naCesta || 0));
    const cesta = naCesta > 0 ? posicaoDaCesta(heli) : null;
    // Olha para o helicóptero (frente do bichinho em −z).
    const rumo = Math.atan2(-(c.x - d.x), -(c.z - d.z));
    if (!cesta) {
      const pulinho = d.chamando && !reduzirMovimento ? Math.max(0, Math.sin(tempo * 5)) * 0.18 : 0;
      obj.position.set(d.x, d.y + pulinho, d.z);
      obj.rotation.set(0, rumo, 0);
      obj.scale.setScalar(ESCALA_GATINHO);
      return;
    }
    const dentro = { x: cesta.x, y: cesta.y + 0.08, z: cesta.z };
    if (naCesta >= 1) {
      obj.position.set(dentro.x, dentro.y, dentro.z);
      obj.rotation.set(0, (c.rumo || 0) + Math.PI / 2, 0);
      obj.scale.setScalar(ESCALA_GATINHO_NA_CESTA);
      return;
    }
    // Pulo em arco do telhado para a cesta.
    const t = naCesta;
    obj.position.set(
      d.x + (dentro.x - d.x) * t,
      d.y + (dentro.y - d.y) * t + Math.sin(Math.PI * t) * ALTURA_DO_PULO,
      d.z + (dentro.z - d.z) * t,
    );
    obj.rotation.set(0, Math.atan2(-(dentro.x - d.x), -(dentro.z - d.z)), 0);
    obj.scale.setScalar(ESCALA_GATINHO + (ESCALA_GATINHO_NA_CESTA - ESCALA_GATINHO) * t);
  },
});

// Anel verde no lugar da missão (no telhado, no chão ou na água): mostra onde parar em cima.
registrarDesenhoDoHelicoptero('anelNoAlvo', {
  criar() {
    const anel = criarAnelNoChao({ cor: 0x22d36b, opacidade: 0.85 });
    anel.traverse(o => {
      if (o.material) o.material.userData.proprio = true;
    });
    anel.renderOrder = 3;
    return anel;
  },
  atualizar(obj, d, { tempo, reduzirMovimento }) {
    const pulso = reduzirMovimento ? 0 : Math.sin(tempo * 4) * 0.06;
    obj.position.set(d.x, d.y + 0.05, d.z);
    obj.scale.setScalar((d.raio || 2.5) * (1 + pulso));
    obj.visible = true;
  },
});

// Fogo no telhado (E4): o mesmo fogo da missão dos bombeiros, diminuindo a cada toque do balde.
registrarDesenhoDoHelicoptero('fogoNoAlto', {
  criar() {
    return criarFogo();
  },
  atualizar(obj, d, { tempo, reduzirMovimento, imediato }) {
    obj.position.set(d.x, d.y, d.z);
    definirFogo(obj, d.quanto ?? 1);
    animarFumacaDoFogo(obj, tempo, { parado: reduzirMovimento || imediato });
  },
});

// Água caindo do balde até o fogo (enquanto um toque anima).
registrarDesenhoDoHelicoptero('chuvaDoBalde', {
  criar() {
    const mat = new THREE.MeshBasicMaterial({ color: 0x5ec8ff, transparent: true, opacity: 0.55, depthWrite: false });
    mat.userData.proprio = true;
    const geo = new THREE.CylinderGeometry(0.35, 1.4, 1, 14, 1, true);
    geo.translate(0, -0.5, 0);
    const m = new THREE.Mesh(geo, mat);
    m.renderOrder = 4;
    return m;
  },
  atualizar(obj, d, { heli, tempo, reduzirMovimento }) {
    const balde = heli?.userData?.balde;
    if (!balde) return;
    balde.updateWorldMatrix(true, false);
    const p = balde.getWorldPosition(v);
    // A água sai do balde e vai até o fogo (de lado, se ele parou um pouco fora).
    dirAgua.set((d.ateX ?? p.x) - p.x, d.ateY - p.y, (d.ateZ ?? p.z) - p.z);
    const altura = Math.max(0.5, dirAgua.length());
    obj.position.set(p.x, p.y, p.z);
    obj.quaternion.setFromUnitVectors(PARA_BAIXO, dirAgua.normalize());
    obj.scale.set(1, altura, 1);
    obj.material.opacity = reduzirMovimento ? 0.5 : 0.45 + Math.sin(tempo * 18) * 0.08;
  },
});

const ALTURA_CAIXA = 1.1;

// Caixa de madeira da entrega (E4): em cima dos contêineres; presa, no gancho do guincho.
registrarDesenhoDoHelicoptero('caixa', {
  permanece: 6,
  criar() {
    const g = new THREE.Group();
    const bruto = new THREE.Group();
    const madeira = material(0xc98b4a, { roughness: 0.85 });
    const escura = material(0x8a5a2b, { roughness: 0.85 });
    const corpo = caixa(ALTURA_CAIXA, ALTURA_CAIXA, ALTURA_CAIXA, madeira);
    corpo.position.y = ALTURA_CAIXA / 2;
    bruto.add(corpo);
    // Ripas nas bordas e um X na frente e atrás (cara de caixa de entrega).
    const l = ALTURA_CAIXA + 0.04;
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const ripa = caixa(0.1, l, 0.1, escura);
      ripa.position.set(x * ALTURA_CAIXA / 2, ALTURA_CAIXA / 2, z * ALTURA_CAIXA / 2);
      bruto.add(ripa);
    }
    for (const lado of [-1, 1]) {
      for (const giro of [0.785, -0.785]) {
        const x = caixa(1.35, 0.1, 0.05, escura);
        x.position.set(0, ALTURA_CAIXA / 2, lado * (ALTURA_CAIXA / 2 + 0.02));
        x.rotation.z = giro;
        bruto.add(x);
      }
    }
    const fita = caixa(0.24, 0.02, ALTURA_CAIXA + 0.02, material(0xe8333a));
    fita.position.y = ALTURA_CAIXA + 0.01;
    bruto.add(fita);
    g.add(juntarPorMaterial(bruto));
    return g;
  },
  atualizar(obj, d, { heli, estado }) {
    const c = estado.carro || {};
    const gancho = d.presa ? posicaoDaCesta(heli) : null;
    if (gancho) {
      // A tampa encosta no gancho (onde a cesta ficaria).
      obj.position.set(gancho.x, gancho.y + 0.05 - ALTURA_CAIXA, gancho.z);
      obj.rotation.set(0, c.rumo || 0, 0);
      return;
    }
    obj.position.set(d.x, d.y, d.z);
    obj.rotation.set(0, 0, 0);
  },
});

// --- E5: polícia com o holofote -------------------------------------------------------------

// Moita redonda (o guaxinim pode estar atrás de qualquer uma); balança com a luz em cima.
registrarDesenhoDoHelicoptero('moita', {
  criar() {
    const g = new THREE.Group();
    const bruto = new THREE.Group();
    const verde = material(0x3f9e4f, { roughness: 0.85 });
    const claro = material(0x5cbf5a, { roughness: 0.85 });
    for (const [x, y, z, r, m] of [
      [0, 0.75, 0, 1.0, verde], [-0.75, 0.55, 0.2, 0.75, claro], [0.75, 0.55, -0.1, 0.8, claro],
      [0.1, 0.5, 0.7, 0.7, verde], [-0.2, 0.55, -0.7, 0.7, claro],
    ]) {
      const bola = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), m);
      bola.position.set(x, y, z);
      bola.castShadow = true;
      bruto.add(bola);
    }
    g.add(juntarPorMaterial(bruto));
    return g;
  },
  atualizar(obj, d, { tempo, reduzirMovimento }) {
    obj.position.set(d.x, d.y, d.z);
    const balanca = d.iluminada && !reduzirMovimento ? Math.sin(tempo * 14) * 0.08 : 0;
    obj.rotation.set(0, 0, balanca);
    obj.scale.setScalar(d.vazia ? 0.92 : 1);
  },
});

// Círculo de luz no chão, embaixo do helicóptero (o holofote).
registrarDesenhoDoHelicoptero('luzNoChao', {
  criar() {
    const mat = new THREE.MeshBasicMaterial({ color: 0xfff3a0, transparent: true, opacity: 0.42, depthWrite: false });
    mat.userData.proprio = true;
    const m = new THREE.Mesh(new THREE.CircleGeometry(3.6, 32), mat);
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = 3;
    return m;
  },
  atualizar(obj, d) {
    obj.position.set(d.x, d.y + 0.08, d.z);
  },
});

// O guaxinim achado: sai de trás da moita com o bolo e acena para a luz.
registrarDesenhoDoHelicoptero('guaxinimAchado', {
  permanece: 4,
  criar() {
    const g = criarGuaxinim({ bracosParaCima: true });
    g.scale.setScalar(1.15);
    return g;
  },
  atualizar(obj, d, { tempo, estado, reduzirMovimento }) {
    const c = estado.carro || {};
    obj.position.set(d.x + 1.2, d.y + (reduzirMovimento ? 0 : Math.abs(Math.sin(tempo * 4)) * 0.15), d.z);
    obj.rotation.set(0, Math.atan2(-(c.x - d.x), -(c.z - d.z)), 0);
  },
});

// O carro da polícia chegando (a sirene pisca).
registrarDesenhoDoHelicoptero('carroDaPolicia', {
  permanece: 4,
  criar() {
    return criarVeiculo('policia');
  },
  atualizar(obj, d, { tempo, reduzirMovimento }) {
    obj.position.set(d.x, 0.06, d.z);
    obj.rotation.set(0, d.rumo || 0, 0);
    piscarLuzes(obj, tempo, Boolean(d.sirene), { estatico: reduzirMovimento });
  },
});

// --- E5: argolas no céu ---------------------------------------------------------------------

// Argola colorida em pé, virada para o caminho; a próxima brilha e pulsa; as já passadas somem.
registrarDesenhoDoHelicoptero('argola', {
  criar(d) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: d.cor, emissive: d.cor, emissiveIntensity: 0.25, roughness: 0.4 });
    mat.userData.proprio = true;
    const aro = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.32, 10, 40), mat);
    g.add(aro);
    g.userData.aro = aro;
    return g;
  },
  atualizar(obj, d, { tempo, reduzirMovimento }) {
    obj.position.set(d.x, d.y, d.z);
    // O aro (plano xy) de frente para o caminho: girar pelo rumo deixa o furo na direção do voo.
    obj.rotation.set(0, d.rumo || 0, 0);
    const mat = obj.userData.aro.material;
    if (d.estado === 'passou') {
      obj.visible = false;
      return;
    }
    const proxima = d.estado === 'proxima';
    const pulso = proxima && !reduzirMovimento ? 1 + Math.sin(tempo * 5) * 0.06 : 1;
    obj.scale.setScalar(pulso);
    mat.emissiveIntensity = proxima ? 0.75 : 0.15;
    mat.transparent = !proxima;
    mat.opacity = proxima ? 1 : 0.55;
  },
});
